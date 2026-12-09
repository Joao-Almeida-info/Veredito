// Entrar com a Steam (OpenID 2.0, o sistema de login que a Steam oferece a sites).
// Sem dependências: tudo o que fala com o mundo de fora entra por `deps`, para poder testar sem rede.
//
// Fluxo:
//   GET  /api/steam?acao=entrar          -> manda a pessoa para a Steam (cookie técnico de 10 minutos)
//   POST /api/steam?acao=ligar           -> (com a sessão do site) devolve o endereço da Steam para ligar à conta
//   GET  /api/steam?acao=volta&s=...     -> a Steam devolve aqui; conferimos com a própria Steam e
//                                           entramos (link mágico de uso único) ou ligamos a conta.
// O resultado volta para o site em /#steam-entrar-<código>, /#steam-ligado ou /#steam-erro-<motivo>.

export const OP = "https://steamcommunity.com/openid/login";
const NS = "http://specs.openid.net/auth/2.0";
const ID_SELECT = "http://specs.openid.net/auth/2.0/identifier_select";
const CLAIMED = /^https:\/\/steamcommunity\.com\/openid\/id\/([0-9]{17})$/;
export const DOMINIO_PROVISORIO = "steam.vereditogame.com.br";
const COOKIE = "veredito_steam";
const VALIDADE_MS = 10 * 60 * 1000;

const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64url(str) {
  const p = String(str).replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (String(str).length % 4)) % 4);
  const bin = atob(p);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function iguais(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

// Estado assinado (sem guardar nada no banco): modo, conta (quando é para ligar), número de uso único e hora.
export async function makeState(secret, { mode, user = null, now = Date.now() }) {
  const n = b64url(crypto.getRandomValues(new Uint8Array(18)));
  const payload = b64url(enc.encode(JSON.stringify({ m: mode, u: user, n, t: now })));
  return { state: payload + "." + b64url(await hmac(secret, payload)), nonce: n };
}
export async function readState(secret, state, now = Date.now()) {
  const m = /^([A-Za-z0-9_-]{10,600})\.([A-Za-z0-9_-]{43})$/.exec(String(state || ""));
  if (!m) return null;
  if (!iguais(m[2], b64url(await hmac(secret, m[1])))) return null;
  let o;
  try { o = JSON.parse(new TextDecoder().decode(deB64url(m[1]))); } catch { return null; }
  if (!o || (o.m !== "entrar" && o.m !== "ligar") || typeof o.n !== "string" || typeof o.t !== "number") return null;
  if (now - o.t > VALIDADE_MS || o.t - now > 60000) return null;
  if (o.m === "ligar" && typeof o.u !== "string") return null;
  return o;
}

export function steamAuthUrl({ returnTo, realm }) {
  const q = new URLSearchParams({
    "openid.ns": NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": realm,
    "openid.identity": ID_SELECT,
    "openid.claimed_id": ID_SELECT,
  });
  return OP + "?" + q.toString();
}

// Confere o que a Steam devolveu (antes de perguntar à própria Steam se é válido).
export function parseReturn(params, expectedReturnTo) {
  const g = (k) => params.get("openid." + k);
  if (g("mode") === "cancel") return { ok: false, erro: "cancelado" };
  if (g("ns") !== NS || g("mode") !== "id_res") return { ok: false, erro: "resposta" };
  if (g("op_endpoint") !== OP) return { ok: false, erro: "resposta" };
  if (g("return_to") !== expectedReturnTo) return { ok: false, erro: "resposta" };
  const claimed = g("claimed_id") || "";
  const m = CLAIMED.exec(claimed);
  if (!m || g("identity") !== claimed) return { ok: false, erro: "resposta" };
  const assinados = (g("signed") || "").split(",");
  for (const k of ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce", "assoc_handle"]) {
    if (!assinados.includes(k)) return { ok: false, erro: "resposta" };
  }
  return { ok: true, steamId: m[1] };
}

// Pergunta à Steam se a resposta é dela mesma (a Steam só confirma cada resposta uma vez).
export async function checkWithSteam(params, fetchImpl) {
  const body = new URLSearchParams();
  for (const [k, v] of params) if (k.startsWith("openid.")) body.set(k, v);
  body.set("openid.mode", "check_authentication");
  const r = await fetchImpl(OP, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) return false;
  const t = await r.text();
  return /(^|\n)is_valid:true(\n|$)/.test(t);
}

function lerCookie(req, nome) {
  const c = req.headers.get("cookie") || "";
  for (const parte of c.split(/;\s*/)) {
    const i = parte.indexOf("=");
    if (i > 0 && parte.slice(0, i) === nome) return parte.slice(i + 1);
  }
  return null;
}

export function createHandler(deps) {
  const { site, apiPath, secret, db, auth } = deps;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now || (() => Date.now());
  const log = deps.log || (() => {});
  const base = site.replace(/\/+$/, "");
  const cookie = (valor, maxAge) =>
    COOKIE + "=" + valor + "; Path=" + apiPath + "; Max-Age=" + maxAge + "; HttpOnly; Secure; SameSite=Lax";
  const semCache = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
  const paraSite = (frag, extra = {}) =>
    new Response(null, { status: 302, headers: { ...semCache, Location: base + "/#" + frag, ...extra } });
  const json = (obj, status = 200, extra = {}) =>
    new Response(JSON.stringify(obj), { status, headers: { ...semCache, "Content-Type": "application/json; charset=utf-8", ...extra } });
  const voltaPara = (state) => base + apiPath + "?acao=volta&s=" + state;

  return async function handler(req) {
    const url = new URL(req.url);
    const acao = url.searchParams.get("acao");
    try {
      if (req.method === "GET" && acao === "entrar") {
        const { state, nonce } = await makeState(secret, { mode: "entrar", now: now() });
        return new Response(null, {
          status: 302,
          headers: { ...semCache, Location: steamAuthUrl({ returnTo: voltaPara(state), realm: base }), "Set-Cookie": cookie(nonce, 600) },
        });
      }

      if (req.method === "POST" && acao === "ligar") {
        const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
        const user = m ? await auth.userFromJwt(m[1]) : null;
        if (!user || !user.id) return json({ erro: "sessao" }, 401);
        const { state, nonce } = await makeState(secret, { mode: "ligar", user: user.id, now: now() });
        return json({ url: steamAuthUrl({ returnTo: voltaPara(state), realm: base }) }, 200, { "Set-Cookie": cookie(nonce, 600) });
      }

      if (req.method === "GET" && acao === "volta") {
        const limpa = { "Set-Cookie": cookie("", 0) };
        const s = url.searchParams.get("s") || "";
        const st = await readState(secret, s, now());
        const n = lerCookie(req, COOKIE);
        if (!st || !n || !iguais(n, st.n)) return paraSite("steam-erro-expirado", limpa);
        const p = parseReturn(url.searchParams, voltaPara(s));
        if (!p.ok) return paraSite("steam-erro-" + p.erro, limpa);
        if (!(await checkWithSteam(url.searchParams, fetchImpl))) return paraSite("steam-erro-resposta", limpa);

        if (st.m === "ligar") {
          const r = await db.linkSet(p.steamId, st.u);
          if (r === "ok") return paraSite("steam-ligado", limpa);
          return paraSite(r === "steam_de_outra_conta" ? "steam-erro-outra-conta" : r === "conta_ja_tem_steam" ? "steam-erro-ja-tem" : "steam-erro-falhou", limpa);
        }

        // entrar: conta ligada a esta Steam, ou a conta criada antes só com a Steam, ou uma conta nova
        let uid = await db.linkGet(p.steamId);
        let user = uid ? await auth.getUser(uid) : null;
        if (!user) {
          uid = await db.placeholderUser(p.steamId);
          user = uid ? await auth.getUser(uid) : null;
        }
        if (!user) user = await auth.createSteamUser(p.steamId, p.steamId + "@" + DOMINIO_PROVISORIO);
        const r = await db.linkSet(p.steamId, user.id);
        if (r !== "ok") return paraSite("steam-erro-falhou", limpa);
        const token = await auth.magicToken(user.email);
        if (!/^[A-Za-z0-9_-]{10,200}$/.test(String(token || ""))) return paraSite("steam-erro-falhou", limpa);
        return paraSite("steam-entrar-" + token, limpa);
      }

      if (req.method === "GET" && !acao) return json({ ok: true, servico: "steam-login" });
      return json({ erro: "acao" }, 400);
    } catch (e) {
      log("steam-login: erro " + ((e && e.message) || e));
      if (acao === "ligar") return json({ erro: "interno" }, 500);
      return paraSite("steam-erro-falhou", { "Set-Cookie": cookie("", 0) });
    }
  };
}
