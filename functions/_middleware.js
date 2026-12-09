// Cloudflare Pages: (1) porteiro da prévia, enquanto o site não abre ao público;
// (2) as mesmas páginas com título, descrição, prévia e sitemap que a função do Netlify montava
//     (o código é o mesmo: netlify/edge-functions/site.js).
// Abre sozinho em 8/12/2026 00:00 (ABERTURA, mais abaixo). Antes disso, abrir na mão: SITE_ABERTO = sim. Senha da prévia: variável PREVIA_SENHA.
import site, { config, SEGURANCA } from "../netlify/edge-functions/site.js";

const COOKIE = "veredito_previa";
const enc = new TextEncoder();

async function hmacHex(chave, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(chave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
  return Array.from(s, (b) => b.toString(16).padStart(2, "0")).join("");
}
function iguais(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
function lerCookie(req, nome) {
  for (const parte of (req.headers.get("cookie") || "").split(/;\s*/)) {
    const i = parte.indexOf("=");
    if (i > 0 && parte.slice(0, i) === nome) return parte.slice(i + 1);
  }
  return null;
}
export function casaSite(path) {
  return config.path.some((p) => (p.endsWith("/*") ? path.startsWith(p.slice(0, -1)) && path.length > p.length - 1 : path === p));
}

export function emBreve(erro) {
  // Página de espera: o que o público vê até a abertura. A senha da prévia fica escondida em "Tenho acesso à prévia".
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><title>Veredito: abre em 8 de dezembro</title>
<meta name="description" content="Resenhas de quem jogou, nota da comunidade e preço da Steam em reais no mesmo lugar. Abre em 8 de dezembro.">
<meta property="og:title" content="Veredito: abre em 8 de dezembro"><meta property="og:description" content="Antes de comprar, leia o veredito. As 100 primeiras contas viram Fundadores.">
<meta property="og:image" content="https://vereditogame.com.br/og.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E1016"><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@700&display=swap">
<style>
:root{--bg:#0E1016;--card:rgb(255 255 255/.05);--line:rgb(255 255 255/.10);--fg:#F2F3F5;--mut:#A8ADB8;--ac:#4C8DFF;--ac2:#1F63E6;
  --l:#FFB547;--e:#B98CFF;--r:#5AA9FF;--i:#6BD88A;--c:#C3C7CF;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(900px 520px at 50% -10%,rgb(31 99 230/.35),transparent 70%),var(--bg);color:var(--fg);
  font:16px/1.55 "Instrument Sans",system-ui,-apple-system,"Segoe UI",sans-serif;
  padding:max(28px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(36px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left))}
main{max-width:560px;margin:0 auto;text-align:center}
.marca{display:inline-flex;align-items:center;gap:10px;font:800 22px "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.01em}
.marca img{width:36px;height:36px;border-radius:10px}
h1{font:800 clamp(34px,9vw,54px)/1.02 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.025em;margin:34px 0 14px;text-wrap:balance}
h1 em{font-style:normal;background:linear-gradient(90deg,var(--ac),#8FB6FF);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--mut);margin:0 auto 26px;max-width:440px;text-wrap:pretty}
.conta{display:inline-grid;grid-auto-flow:column;gap:10px;margin:4px 0 8px}
.conta div{min-width:76px;padding:12px 10px 8px;border-radius:16px;background:var(--card);border:1px solid var(--line);
  box-shadow:inset 0 1px 0 rgb(255 255 255/.12)}
.conta b{display:block;font:700 30px/1 "JetBrains Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
.conta small{color:var(--mut);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.data{color:var(--mut);font-size:14px;margin:0 0 30px}
.itens{display:grid;gap:10px;text-align:left;margin:0 0 30px;padding:0;list-style:none}
.itens li{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:var(--card);border:1px solid var(--line)}
.itens li span{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:10px;background:rgb(76 141 255/.15);font-size:18px}
.itens strong{display:block}.itens p{margin:2px 0 0;color:var(--mut);font-size:14.5px}
.raros{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.raros i{font:700 12px "Instrument Sans",sans-serif;font-style:normal;padding:2px 9px;border-radius:999px;color:#111214}
.fund{display:flex;gap:16px;align-items:center;text-align:left;padding:18px;border-radius:20px;margin:0 0 28px;
  background:linear-gradient(135deg,rgb(138 92 255/.16),rgb(34 199 255/.10));border:1px solid rgb(185 140 255/.35)}
.anel{--T:4px;flex:none;position:relative;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:#1B1D21;
  font:800 18px "Bricolage Grotesque",sans-serif;box-shadow:0 0 22px rgb(138 92 255/.45)}
.anel::after{content:"";position:absolute;inset:calc(-1*var(--T));border-radius:50%;
  background:conic-gradient(from var(--g,0deg),#FF4D5E,#FFB020,#F2F53B,#35E07A,#22C7FF,#6A6BFF,#D94DFF,#FF4D5E);
  -webkit-mask:radial-gradient(closest-side,transparent calc(100% - var(--T)),#000 calc(100% - var(--T) + .6px));mask:radial-gradient(closest-side,transparent calc(100% - var(--T)),#000 calc(100% - var(--T) + .6px))}
@property --g{syntax:"<angle>";inherits:false;initial-value:0deg}
@media (prefers-reduced-motion:no-preference){.anel::after{animation:gira 4s linear infinite}}
@keyframes gira{to{--g:360deg}}
.fund strong{display:block;font-size:17px}.fund p{margin:2px 0 0;color:var(--mut);font-size:14.5px}
.seg{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:0 0 34px}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 22px;border-radius:999px;font:600 16px "Instrument Sans",sans-serif;text-decoration:none;color:#fff;
  background:linear-gradient(135deg,#5C97FF,#1F63E6);border:1px solid rgb(255 255 255/.25);box-shadow:inset 0 1px 0 rgb(255 255 255/.4),0 8px 24px rgb(31 99 230/.35)}
.btn.vid{background:rgb(255 255 255/.08);box-shadow:inset 0 1px 0 rgb(255 255 255/.15)}
.btn svg{width:20px;height:20px}
details{margin:0 auto;max-width:360px;color:var(--mut);font-size:14px}
summary{cursor:pointer;list-style:none;padding:10px;display:inline-block;border-radius:8px}
summary::-webkit-details-marker{display:none}
summary:hover,summary:focus-visible{color:var(--fg)}
form{display:flex;gap:8px;margin-top:6px}
input{flex:1;min-width:0;height:44px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:rgb(0 0 0/.25);color:var(--fg);font:inherit}
button{height:44px;border:0;border-radius:12px;padding:0 16px;background:var(--ac2);color:#fff;font:600 15px "Instrument Sans",sans-serif;cursor:pointer}
.err{color:#FF8A95;margin:8px 0 0;text-align:left}
footer{margin-top:24px;color:#6E7480;font-size:12.5px}
</style></head><body><main>
<div class="marca"><img src="/icon-192.png" alt="" width="36" height="36">Veredito</div>
<h1>Antes de comprar, <em>leia o veredito.</em></h1>
<p class="sub">Resenhas de quem jogou, a nota da comunidade e o preço da Steam em reais, tudo no mesmo lugar. E quando o jogo da sua lista baixar, a gente avisa.</p>
<div class="conta" id="conta" aria-live="polite"><div><b id="cd-d">–</b><small>dias</small></div><div><b id="cd-h">–</b><small>horas</small></div><div><b id="cd-m">–</b><small>min</small></div></div>
<p class="data">Abre em <strong>8 de dezembro</strong>, antes da Promoção de Inverno da Steam.</p>
<ul class="itens">
<li><span aria-hidden="true">💎</span><div><strong>Toda nota tem raridade</strong><p>Bateu o olho, já sabe se o jogo é lenda.</p><div class="raros"><i style="background:var(--l)">Lendário</i><i style="background:var(--e)">Épico</i><i style="background:var(--r)">Raro</i><i style="background:var(--i)">Incomum</i><i style="background:var(--c)">Comum</i></div></div></li>
<li><span aria-hidden="true">💸</span><div><strong>Comprar agora ou esperar?</strong><p>Preço da Steam, Epic, GOG e Nuuvem em reais, o menor preço que o jogo já teve e quanto custa cada hora de jogo.</p></div></li>
<li><span aria-hidden="true">🔔</span><div><strong>Aviso quando baixar</strong><p>Coloque na lista de desejos e receba o aviso no celular ou por e-mail.</p></div></li>
</ul>
<div class="fund"><div class="anel" aria-hidden="true">#1</div><div><strong>Só 100 vão ser Fundadores</strong><p>As 100 primeiras contas ganham a moldura RGB e um selo com o número de chegada, do #1 ao #100. Depois disso, nunca mais.</p></div></div>
<div class="seg">
<a class="btn" href="https://www.instagram.com/vereditogame_/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>Seguir no Instagram</a>
<a class="btn vid" href="https://www.tiktok.com/@vereditogame" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.2a6.3 6.3 0 1 0 5.3 6.2V8.6a8 8 0 0 0 4.4 1.3V6.6a4.5 4.5 0 0 1-4.4-4.6z"/></svg>Seguir no TikTok</a>
</div>
<details${erro ? " open" : ""}><summary>Tenho acesso à prévia</summary>
<form method="post" action="/"><label for="s" style="position:absolute;left:-9999px">Senha da prévia</label><input id="s" name="previa" type="password" autocomplete="current-password" placeholder="Senha da prévia"${erro ? " autofocus" : ""}><button type="submit">Entrar</button></form>${erro ? '<p class="err" role="alert">Senha incorreta.</p>' : ""}
</details>
<footer>© 2026 Equipe Veredito · vereditogame.com.br</footer>
</main>
<script>
(function(){var alvo=Date.parse("2026-12-08T00:00:00-03:00"),d=document.getElementById("cd-d"),h=document.getElementById("cd-h"),m=document.getElementById("cd-m");
function t(){var r=Math.max(0,alvo-Date.now()),mm=Math.floor(r/60000);d.textContent=Math.floor(mm/1440);h.textContent=String(Math.floor(mm/60)%24).padStart(2,"0");m.textContent=String(mm%60).padStart(2,"0")}
t();setInterval(t,15000)})();
</script></body></html>`;
  return new Response(html, {
    status: erro ? 401 : 200,
    headers: { ...SEGURANCA, "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

// Devolve uma resposta quando a pessoa ainda não pode ver o site; null quando pode.
// Abertura programada: terça, 8/12/2026, 00:00 de Brasília (03:00 UTC). A partir daí o site abre sozinho.
// Para adiar, troque a data aqui (ou apague a linha do ABERTURA e use só SITE_ABERTO).
export const ABERTURA = Date.parse("2026-12-08T03:00:00Z");
export async function porteiro(request, env, agora = Date.now()) {
  if (agora >= ABERTURA) return null;
  if (String((env && env.SITE_ABERTO) || "").trim().toLowerCase() === "sim") return null;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return null;
  const senha = String((env && env.PREVIA_SENHA) || "");
  const marca = senha.length >= 8 ? await hmacHex(senha, "veredito-previa") : null;
  if (request.method === "POST" && url.pathname === "/") {
    let tentativa = "";
    try { tentativa = String((await request.formData()).get("previa") || ""); } catch { /* corpo inválido */ }
    if (marca && iguais(tentativa, senha)) {
      return new Response(null, {
        status: 303,
        headers: { location: "/", "cache-control": "no-store", "set-cookie": `${COOKIE}=${marca}; Path=/; Max-Age=5184000; HttpOnly; Secure; SameSite=Lax` },
      });
    }
    return emBreve(true);
  }
  const c = lerCookie(request, COOKIE);
  const dono = !!(marca && c && iguais(c, marca));
  // Convites pessoais: link próprio para cada pessoa, sem precisar da senha. Assinado com a própria senha da prévia
  // (nada novo para guardar). Só quem já entrou com a senha cria convites, em /convite/criar?nome=...
  // Para cancelar um convite: variável PREVIA_REVOGADOS com os nomes separados por vírgula.
  const revogados = String((env && env.PREVIA_REVOGADOS) || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  const assinatura = async (nome) => (await hmacHex(senha, "convite:" + nome)).slice(0, 32);
  const marcaConvite = async (nome) => "c." + nome + "." + (await hmacHex(senha, "previa-convite:" + nome)).slice(0, 40);
  if (marca && request.method === "GET" && url.pathname === "/convite/criar") {
    if (!dono) return emBreve(false);
    const nome = String(url.searchParams.get("nome") || "").trim().toLowerCase();
    if (!/^[a-z0-9_.-]{2,30}$/.test(nome)) return paginaConvite("Use um nome com 2 a 30 letras, números, ponto, traço ou _. Exemplo: /convite/criar?nome=el_fivee", null);
    const link = url.origin + "/convite/" + nome + "." + (await assinatura(nome));
    return paginaConvite("Convite de " + nome, link);
  }
  const m = url.pathname.match(/^\/convite\/([a-z0-9_.-]{2,30})\.([0-9a-f]{32})$/);
  if (marca && request.method === "GET" && m) {
    const nome = m[1];
    if (!revogados.includes(nome) && iguais(m[2], await assinatura(nome))) {
      return new Response(null, {
        status: 303,
        headers: { location: "/", "cache-control": "no-store", "set-cookie": `${COOKIE}=${await marcaConvite(nome)}; Path=/; Max-Age=5184000; HttpOnly; Secure; SameSite=Lax` },
      });
    }
    return emBreve(false);
  }
  if (dono) return null;
  const mc = c ? c.match(/^c\.([a-z0-9_.-]{2,30})\.[0-9a-f]{40}$/) : null;
  if (marca && mc && !revogados.includes(mc[1]) && iguais(c, await marcaConvite(mc[1]))) return null;
  return emBreve(false);
}

function paginaConvite(titulo, link) {
  const e = (t) => String(t).replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]);
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Convite da prévia</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0E1016;color:#F2F3F5;font:16px/1.5 system-ui,sans-serif;padding:20px}
main{max-width:520px;width:100%}h1{font-size:22px}code{display:block;word-break:break-all;padding:14px;border-radius:12px;background:#1B1D21;border:1px solid #2C2F36;margin:12px 0}
button{height:44px;border:0;border-radius:999px;padding:0 20px;background:#1F63E6;color:#fff;font-weight:700;font-size:15px}p{color:#A8ADB8}</style></head><body><main>
<h1>${e(titulo)}</h1>${link ? `<p>Mande este link só para essa pessoa. Ao abrir, ela entra na prévia sem precisar da sua senha (vale por 60 dias). Para cancelar depois, coloque o nome na variável PREVIA_REVOGADOS.</p><code id="l">${e(link)}</code><button type="button" onclick="navigator.clipboard.writeText(document.getElementById('l').textContent).then(()=>{this.textContent='Copiado!'}).catch(()=>{})">Copiar link</button>` : ""}
</main></body></html>`;
  return new Response(html, { status: 200, headers: { ...SEGURANCA, "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

// No Cloudflare, o arquivo _redirects não vale para os caminhos que passam por aqui (está na documentação),
// então as páginas do app (/jogo/..., /ranking...) buscam o index.html direto, e /resenhas é redirecionado aqui.
function comSeguranca(r) {
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(SEGURANCA)) if (!h.has(k)) h.set(k, v);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export async function onRequest(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return ctx.next();
  const bloqueio = await porteiro(request, env);
  if (bloqueio) return bloqueio;
  if (url.pathname === "/resenhas") {
    return comSeguranca(new Response(null, { status: 301, headers: { location: "/" + url.search } }));
  }
  const ehApp = casaSite(url.pathname) && url.pathname !== "/sitemap.xml";
  const pagina = () => (ehApp && env && env.ASSETS ? env.ASSETS.fetch(new URL("/", url)) : ctx.next());
  let r;
  if (request.method === "GET" && casaSite(url.pathname)) {
    try {
      r = await site(request, { next: pagina });
    } catch {
      r = await pagina(); // se algo falhar, a página normal
    }
  } else if (request.method === "HEAD" && ehApp) {
    const p = await pagina();
    r = new Response(null, { status: p.status, headers: p.headers });
  } else {
    r = await ctx.next();
  }
  return comSeguranca(r);
}
