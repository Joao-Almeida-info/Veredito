// Função "steam-jogos": lê na Steam (Web API, chave STEAM_API_KEY) os jogos e as horas de quem tem a Steam
// ligada, guarda só os que estão no catálogo (Migração 24) e devolve a lista para o "Você jogou, que tal resenhar?".
// Lê a Steam no máximo a cada 30 minutos por pessoa; no resto do tempo devolve o que já está guardado.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ORIGENS = ["https://vereditogame.com.br", "https://www.vereditogame.com.br"];
const CHAVE_STEAM = (Deno.env.get("STEAM_API_KEY") ?? "").trim();

function chaveDeServico(): string {
  const lista = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const admin = createClient(URL_SB, chaveDeServico(), { auth: { persistSession: false, autoRefreshToken: false } });

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    "access-control-allow-origin": ORIGENS.includes(o) ? o : ORIGENS[0],
    "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-veredito-aparelho",
    "access-control-allow-methods": "POST, OPTIONS",
    "vary": "origin",
  };
}
function resp(req: Request, status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { ...cors(req), "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return resp(req, 405, { erro: "metodo" });
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return resp(req, 401, { erro: "not_authenticated" });
  const { data: quem, error: eu } = await admin.auth.getUser(token);
  if (eu || !quem?.user) return resp(req, 401, { erro: "not_authenticated" });
  const uid = quem.user.id;

  const info = await admin.rpc("steam_info_de", { p_uid: uid });
  if (info.error) return resp(req, 500, { erro: "falhou" });
  const steamId: string | null = info.data?.steam_id ?? null;
  const atualizado = info.data?.atualizado ? Date.parse(info.data.atualizado) : 0;

  if (steamId && CHAVE_STEAM && Date.now() - atualizado > 30 * 60 * 1000) {
    try {
      const u = "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=" + encodeURIComponent(CHAVE_STEAM) +
        "&steamid=" + encodeURIComponent(steamId) + "&include_played_free_games=1&format=json";
      const r = await fetch(u, { signal: AbortSignal.timeout(12000) });
      if (r.ok) {
        const j = await r.json();
        const games = j?.response?.games;
        const privado = !Array.isArray(games);
        const lista = privado ? [] : games
          .filter((g: any) => Number.isInteger(g?.appid) && (g?.playtime_forever ?? 0) > 0)
          .map((g: any) => ({ appid: g.appid, minutos: Math.min(g.playtime_forever, 60_000_000) }));
        await admin.rpc("steam_horas_salvar", { p_uid: uid, p_privado: privado, p_jogos: lista });
      }
    } catch { /* Steam fora do ar: devolve o que já estava guardado */ }
  }
  const meus = await admin.rpc("steam_meus_de", { p_uid: uid });
  if (meus.error) return resp(req, 500, { erro: "falhou" });
  return resp(req, 200, meus.data);
});
