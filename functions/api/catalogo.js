// /api/catalogo: cópia do catálogo guardada na Cloudflare (até 6 h). Assim cada visita não baixa o catálogo inteiro do Supabase.
// O site pede ao banco só o que mudou de preço depois de "em" (coluna preco_alterado_em), então desconto novo aparece na hora.
// A chave abaixo é a chave pública (publishable) do Supabase, a mesma que já está no index.html.
const SB = "https://gtcvzpzerpzlengywrwf.supabase.co/rest/v1/";
const KEY = "sb_publishable_D-y2kn5xR9uRhRRuk7hgVQ_2qycGEuV";
const STEAM = "game_id,appid,name,dev,release_year,genres,cover_url,age_rating,age_notes,is_free,price_initial,price_final,discount_percent,positive,negative,prices_checked_at,ptbr,promo_desde";
const CONSOLE = "game_id,name,dev,release_year,genres,cover_url,cover_vertical,age_rating,age_notes,plataformas,pc_info";
const PRECOS = "game_id,loja,edicao,price_cents,regular_cents,url,auto,updated_at";
const IDADE = 6 * 3600;

async function paginas(tabela, cols, max) {
  const partes = [];
  for (let i = 0; i < max; i++) {
    const r = await fetch(SB + tabela + "?select=" + cols + "&order=game_id&limit=1000&offset=" + i * 1000, { headers: { apikey: KEY, authorization: "Bearer " + KEY } });
    if (!r.ok) throw new Error(tabela + " " + r.status);
    const t = (await r.text()).trim();
    const meio = t.slice(1, -1).trim();
    if (meio) partes.push(meio);
    if (!meio || t.split('"game_id"').length - 1 < 1000) break;
  }
  return "[" + partes.join(",") + "]";
}

async function montar() {
  const em = new Date(Date.now() - 60000).toISOString(); // 1 min de folga: o que mudar durante a montagem vem pelo banco
  const [s, st, c, p] = await Promise.all([
    paginas("game_steam", STEAM, 12),
    paginas("game_price_stats", "game_id,lowest_final,days", 12),
    paginas("game_console", CONSOLE, 3),
    paginas("console_prices", PRECOS, 4),
  ]);
  return '{"em":"' + em + '","steam":' + s + ',"stats":' + st + ',"console":' + c + ',"precos":' + p + "}";
}

export async function onRequest({ request, ctx }) {
  if (request.method !== "GET") return new Response("Método não aceito", { status: 405 });
  const cache = caches.default;
  const chave = new Request(new URL("/api/catalogo?v=3", request.url).toString());
  let r = await cache.match(chave);
  if (!r) {
    let corpo;
    try { corpo = await montar(); } catch (e) { return new Response('{"erro":"catalogo indisponivel"}', { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
    r = new Response(corpo, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=" + IDADE } });
    const salvar = cache.put(chave, r.clone());
    if (ctx && ctx.waitUntil) ctx.waitUntil(salvar); else await salvar;
  }
  const out = new Response(r.body, r);
  out.headers.set("cache-control", "public, max-age=600"); // no navegador: 10 min (os preços novos vêm do banco)
  out.headers.set("access-control-allow-origin", "*");
  return out;
}
