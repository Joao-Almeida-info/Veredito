// Função "avatar": recebe a foto de perfil (já reduzida no navegador para 256×256), passa pelo filtro de
// imagem da Sightengine e só então guarda no Storage (bucket "avatares") e liga ao perfil.
// Foto recusada nunca é guardada: só fica a anotação da recusa (aviso, suspensão de 7 dias ou permanente).
// Também copia as chaves da Sightengine dos segredos das Edge Functions para o Vault do banco, que usa
// as mesmas chaves para conferir os textos (Migração 23).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ORIGENS = ["https://vereditogame.com.br", "https://www.vereditogame.com.br"];

function chaveDeServico(): string {
  const lista = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
function chavePublica(): string {
  const lista = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}
const admin = createClient(URL_SB, chaveDeServico(), { auth: { persistSession: false, autoRefreshToken: false } });

const SE_USER = (Deno.env.get("SIGHTENGINE_USER") ?? "").trim();
const SE_SECRET = (Deno.env.get("SIGHTENGINE_SECRET") ?? "").trim();
let sincronizado: Promise<boolean> | null = null;
function sincronizar(): Promise<boolean> {
  if (!sincronizado) {
    sincronizado = (async () => {
      if (!SE_USER || !SE_SECRET) return false;
      const r = await admin.rpc("moderacao_guardar_chaves", { p_user: SE_USER, p_secret: SE_SECRET });
      return !r.error;
    })().catch(() => false);
  }
  return sincronizado;
}
sincronizar();

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    "access-control-allow-origin": ORIGENS.includes(o) ? o : ORIGENS[0],
    "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-veredito-aparelho",
    "access-control-allow-methods": "POST, DELETE, GET, OPTIONS",
    "vary": "origin",
  };
}
function resp(req: Request, status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { ...cors(req), "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
const ERROS = ["conta_suspensa", "cadastro_incompleto", "limite_de_fotos", "not_authenticated"];
function erroConhecido(msg: string): string {
  return ERROS.find((e) => msg.includes(e)) ?? "falhou";
}
function tipoDaImagem(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
function caminhoDaUrl(u: string | null): string | null {
  if (!u) return null;
  const i = u.indexOf("/avatares/");
  return i >= 0 ? u.slice(i + "/avatares/".length) : null;
}

// Regras da foto (valores de 0 a 1 que a Sightengine devolve).
function avaliar(j: Record<string, any>): string | null {
  const n = j.nudity ?? {};
  if (Math.max(n.sexual_activity ?? 0, n.sexual_display ?? 0, n.erotica ?? 0) >= 0.5) return "nudez ou conteúdo sexual";
  if ((n.very_suggestive ?? 0) >= 0.85) return "nudez ou conteúdo sexual";
  if ((j.gore?.prob ?? 0) >= 0.6) return "violência explícita";
  const o = j.offensive ?? {};
  if (Math.max(o.nazi ?? 0, o.supremacist ?? 0, o.terrorist ?? 0, o.confederate ?? 0) >= 0.6) return "símbolo de ódio ou extremismo";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method === "GET") return resp(req, 200, { chaves_no_banco: await sincronizar() });

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return resp(req, 401, { erro: "not_authenticated" });
  const { data: quem, error: eu } = await admin.auth.getUser(token);
  if (eu || !quem?.user) return resp(req, 401, { erro: "not_authenticated" });
  const uid = quem.user.id;
  const aparelho = req.headers.get("x-veredito-aparelho") ?? "";
  const comoPessoa = createClient(URL_SB, chavePublica(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: "Bearer " + token, ...(aparelho ? { "x-veredito-aparelho": aparelho } : {}) } },
  });

  if (req.method === "DELETE") {
    const r = await admin.rpc("foto_remover", { p_uid: uid });
    if (r.error) return resp(req, 500, { erro: "falhou" });
    const c = caminhoDaUrl(r.data as string | null);
    if (c) await admin.storage.from("avatares").remove([c]);
    return resp(req, 200, { ok: true });
  }
  if (req.method !== "POST") return resp(req, 405, { erro: "metodo" });

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length < 200 || bytes.length > 400000) return resp(req, 413, { erro: "tamanho" });
  const tipo = tipoDaImagem(bytes);
  if (!tipo) return resp(req, 415, { erro: "formato" });

  const pode = await comoPessoa.rpc("foto_pode_enviar");
  if (pode.error) {
    const e = erroConhecido(pode.error.message);
    return resp(req, e === "conta_suspensa" ? 403 : e === "limite_de_fotos" ? 429 : 400, { erro: e });
  }
  if (!SE_USER || !SE_SECRET) return resp(req, 503, { erro: "filtro_indisponivel" });

  let analise: Record<string, any>;
  try {
    const f = new FormData();
    f.append("media", new Blob([bytes], { type: tipo }), tipo === "image/webp" ? "foto.webp" : "foto.jpg");
    f.append("models", "nudity-2.1,offensive-2.0,gore-2.0");
    f.append("api_user", SE_USER);
    f.append("api_secret", SE_SECRET);
    const r = await fetch("https://api.sightengine.com/1.0/check.json", { method: "POST", body: f, signal: AbortSignal.timeout(15000) });
    analise = await r.json();
  } catch {
    return resp(req, 503, { erro: "filtro_indisponivel" });
  }
  if (analise.status !== "success") return resp(req, 503, { erro: "filtro_indisponivel" });

  const motivo = avaliar(analise);
  if (motivo) {
    const r = await admin.rpc("foto_resultado", { p_uid: uid, p_ok: false, p_url: null, p_motivo: motivo });
    return resp(req, 200, { ok: false, motivo, punicao: r.data?.punicao ?? null });
  }

  const caminho = uid + "/" + Date.now() + (tipo === "image/webp" ? ".webp" : ".jpg");
  const up = await admin.storage.from("avatares").upload(caminho, bytes, { contentType: tipo, cacheControl: "31536000", upsert: false });
  if (up.error) return resp(req, 500, { erro: "falhou" });
  const url = URL_SB + "/storage/v1/object/public/avatares/" + caminho;
  const r = await admin.rpc("foto_resultado", { p_uid: uid, p_ok: true, p_url: url, p_motivo: null });
  if (r.error) {
    await admin.storage.from("avatares").remove([caminho]);
    return resp(req, 500, { erro: "falhou" });
  }
  const antiga = caminhoDaUrl(r.data?.antiga ?? null);
  if (antiga && antiga !== caminho) await admin.storage.from("avatares").remove([antiga]);
  return resp(req, 200, { ok: true, url });
});
