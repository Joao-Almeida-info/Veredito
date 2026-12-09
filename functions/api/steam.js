// Cloudflare Pages: /api/steam repassa para a função steam-login do Supabase (login com a Steam).
// Assim a Steam mostra "vereditogame.com.br" e o cookie técnico fica no próprio domínio.
const DESTINO = "https://gtcvzpzerpzlengywrwf.supabase.co/functions/v1/steam-login";

export async function onRequest({ request }) {
  const u = new URL(request.url);
  const h = new Headers();
  for (const k of ["cookie", "authorization", "content-type"]) {
    const v = request.headers.get(k);
    if (v) h.set(k, v);
  }
  const semCorpo = request.method === "GET" || request.method === "HEAD";
  const r = await fetch(DESTINO + u.search, {
    method: request.method,
    headers: h,
    body: semCorpo ? undefined : await request.arrayBuffer(),
    redirect: "manual",
  });
  const out = new Headers();
  for (const k of ["location", "content-type", "cache-control", "referrer-policy"]) {
    const v = r.headers.get(k);
    if (v) out.set(k, v);
  }
  // só o cookie técnico do login (o servidor do Supabase manda outros cookies, do domínio dele)
  const cookies = typeof r.headers.getSetCookie === "function"
    ? r.headers.getSetCookie()
    : typeof r.headers.getAll === "function" ? r.headers.getAll("set-cookie") : [r.headers.get("set-cookie") || ""];
  for (const c of cookies) if (/^veredito_steam=/.test(c)) out.append("set-cookie", c);
  return new Response(r.body, { status: r.status, headers: out });
}
