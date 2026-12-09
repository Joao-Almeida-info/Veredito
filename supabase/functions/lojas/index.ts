// Função "lojas": busca no IsThereAnyDeal (API oficial, chave ITAD_API_KEY nos segredos das Edge Functions)
// os preços em reais dos jogos do catálogo em outras lojas de PC (Epic, GOG, Nuuvem, Humble, Fanatical...).
// Chamada pelo banco (cabeçalho x-dispatch-secret, o mesmo dos alertas). A Steam continua vindo da própria Steam.
import { createClient } from "npm:@supabase/supabase-js@2";

const API = "https://api.isthereanydeal.com";
const STEAM = 61;
const CHAVE = (Deno.env.get("ITAD_API_KEY") ?? "").trim();

function chaveDeServico(): string {
  const lista = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveDeServico(), { auth: { persistSession: false, autoRefreshToken: false } });
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
function iguais(a: string, b: string) { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
const cents = (p: any) => (p && Number.isFinite(p.amountInt) ? p.amountInt : p && Number.isFinite(p.amount) ? Math.round(p.amount * 100) : null);
const urlOk = (u: unknown) => (typeof u === "string" && /^https:\/\/[A-Za-z0-9.-]+\/\S{0,400}$/.test(u) ? u : null);

async function api(path: string, body?: unknown) {
  const u = API + path + (path.includes("?") ? "&" : "?") + "key=" + encodeURIComponent(CHAVE);
  const r = await fetch(u, { method: body ? "POST" : "GET", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("itad " + r.status);
  return await r.json();
}

Deno.serve(async (req) => {
  if (req.method === "GET") return json({ ok: true, servico: "lojas", chave: CHAVE.length > 0 });
  if (req.method !== "POST") return json({ erro: "metodo" }, 405);
  const { data: cfg } = await sb.rpc("alert_config");
  const seg = req.headers.get("x-dispatch-secret") ?? "";
  if (!cfg || !seg || !iguais(seg, String(cfg.dispatch_secret ?? ""))) return json({ erro: "nao_autorizado" }, 401);
  if (!CHAVE) return json({ erro: "sem_chave" }, 200);

  const { data: pend, error } = await sb.rpc("lojas_pendentes", { p_max: 40 });
  if (error || !Array.isArray(pend)) return json({ erro: "pendentes" }, 500);
  if (!pend.length) return json({ ok: true, jogos: 0 });

  // 1) ids do IsThereAnyDeal para quem ainda não tem
  const semId = pend.filter((g: any) => !g.itad_id && g.appid);
  const ids: Record<string, string> = {};
  if (semId.length) {
    try {
      const m = await api("/lookup/id/shop/" + STEAM + "/v1", semId.map((g: any) => "app/" + g.appid));
      for (const g of semId) { const v = m?.["app/" + g.appid]; if (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v)) ids[g.game_id] = v; }
    } catch (e) { return json({ erro: "lookup", detalhe: String(e).slice(0, 80) }, 200); }
  }
  const lista = pend.map((g: any) => ({ ...g, itad_id: g.itad_id || ids[g.game_id] || null }));
  const comId = lista.filter((g: any) => g.itad_id);

  // 2) preços no Brasil em todas as lojas
  let precos: any[] = [];
  if (comId.length) {
    try { precos = await api("/games/prices/v3?country=BR&vouchers=false", comId.map((g: any) => g.itad_id)); }
    catch (e) { return json({ erro: "precos", detalhe: String(e).slice(0, 80) }, 200); }
  }
  const porId: Record<string, any> = {};
  for (const p of Array.isArray(precos) ? precos : []) if (p?.id) porId[p.id] = p;

  const saida = lista.map((g: any) => {
    const p = g.itad_id ? porId[g.itad_id] : null;
    const deals = (p?.deals ?? []).filter((d: any) => d?.shop?.id && d.shop.id !== STEAM && d?.price?.currency === "BRL")
      .map((d: any) => ({ shop_id: Number(d.shop.id), shop: String(d.shop.name ?? "").slice(0, 40), price: cents(d.price), regular: cents(d.regular), cut: Number(d.cut) || 0, low: cents(d.storeLow), url: urlOk(d.url) }))
      .filter((d: any) => d.price != null && d.price >= 0 && d.shop);
    const hl = p?.historyLow?.all?.currency === "BRL" ? cents(p.historyLow.all) : null;
    return { game_id: g.game_id, itad_id: g.itad_id, low: hl, deals };
  });
  const s = await sb.rpc("lojas_salvar", { p: saida });
  if (s.error) return json({ erro: "salvar", detalhe: String(s.error.message ?? "").slice(0, 160) }, 500);
  return json({ ok: true, jogos: saida.length, com_id: comId.length, ofertas: saida.reduce((a: number, x: any) => a + x.deals.length, 0) });
});
