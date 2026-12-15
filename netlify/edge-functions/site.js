// Veredito: monta, no servidor, o título, a descrição, a prévia de compartilhamento (Open Graph), o endereço canônico
// e um resumo em HTML de cada página, e gera o sitemap.xml com os jogos que estão no banco.
// O app (index.html) continua sendo a mesma página para todos; esta função só preenche os marcadores
// <!--SEO-HEAD--> e <!--SEO-BODY--> e o <title>. Se algo falhar, quem visita recebe a página normal (onError: bypass).
// Só usa a chave pública (publishable) do Supabase, a mesma que já está no index.html. Não há segredo aqui.

const SITE = "https://vereditogame.com.br";
const REST = "https://gtcvzpzerpzlengywrwf.supabase.co/rest/v1/";
const KEY = "sb_publishable_D-y2kn5xR9uRhRRuk7hgVQ_2qycGEuV";

export const config = {
  path: ["/", "/ranking", "/promocoes", "/precos", "/comunidade", "/termos", "/privacidade", "/roda-no-meu-pc", "/jogo/*", "/sitemap.xml"],
  onError: "bypass",
};

// Mantenha igual ao PAGE_META de build/rotas_patch.py (o teste run8 confere os dois).
export const PAGINAS = {
  "/": ["Veredito: resenhas de jogos, ranking e promoções", "Resenhas de jogos escritas pela comunidade, ranking por nota, promoções da Steam e faixas de preço em reais."],
  "/ranking": ["Ranking de jogos por nota | Veredito", "Os jogos mais bem avaliados, com a nota dos jogadores, o preço em reais e a faixa etária. Filtre por gênero, preço e idade."],
  "/promocoes": ["Promoções de jogos na Steam | Veredito", "Promoções de jogos da Steam em reais, com o desconto, a nota dos jogadores e a faixa etária."],
  "/precos": ["Jogos por faixa de preço | Veredito", "Jogos organizados por faixa de preço em reais, para achar o que cabe no seu bolso, com a nota dos jogadores."],
  "/comunidade": ["Comunidade | Veredito", "Converse sobre jogos, peça recomendações e combine o que vale esperar a próxima promoção."],
  "/termos": ["Termos de Uso | Veredito", "Regras de uso do Veredito, site de resenhas de jogos."],
  "/privacidade": ["Política de Privacidade | Veredito", "Como o Veredito trata os dados da sua conta, das resenhas, dos alertas e das notificações."],
  "/roda-no-meu-pc": ["Roda no meu PC? Jogos para o seu PC, até PC fraco | Veredito", "Escolha a memória e a placa de vídeo do seu PC e veja os jogos que rodam nele, pelos requisitos mínimos da Steam, com preço em reais e nota dos jogadores."],
};
const TITULOS_H1 = { "/": "Resenhas de quem jogou", "/ranking": "Ranking de jogos", "/promocoes": "Promoções", "/precos": "Quanto você quer gastar?", "/comunidade": "Comunidade", "/termos": "Termos de Uso", "/privacidade": "Política de Privacidade", "/roda-no-meu-pc": "Roda no meu PC?" };
const COM_LISTA = new Set(["/", "/ranking"]); // páginas que levam também a lista de jogos (links para buscadores e leitores sem JavaScript)

export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ID_OK = /^[A-Za-z0-9_-]{1,40}$/;
const CAPA_OK = /^https:\/\/[A-Za-z0-9.-]*steamstatic\.com\/[\w\-./%?=&]*$/;

async function rest(consulta, ms = 2500) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(REST + consulta, { headers: { apikey: KEY, accept: "application/json" }, signal: ac.signal });
    if (!r.ok) throw new Error("rest " + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const idadeTxt = (a) => (a === "L" ? "livre para todos os públicos" : a + " anos");

export function metaJogo(g) {
  const nome = String(g.name || "Jogo");
  const tot = (Number(g.positive) || 0) + (Number(g.negative) || 0);
  const pct = tot >= 10 ? Math.round(((Number(g.positive) || 0) / tot) * 100) : null;
  const idade = ["L", "6", "10", "12", "14", "16", "18"].includes(g.age_rating) ? g.age_rating : null;
  const generos = Array.isArray(g.genres) ? g.genres.filter((x) => typeof x === "string").slice(0, 6) : [];
  const desc =
    nome + (g.dev ? ", de " + g.dev : "") + (g.release_year ? " (" + g.release_year + ")" : "") + ". " +
    (pct != null ? pct + "% de avaliações positivas na Steam. " : "") +
    "Veja o preço em reais e as resenhas da comunidade." +
    (idade ? " Classificação indicativa: " + idadeTxt(idade) + "." : "");
  const url = SITE + "/jogo/" + g.game_id;
  // Prévia: primeiro a imagem horizontal da Steam (share_image), depois a capa, por fim a imagem do Veredito.
  const imagem = CAPA_OK.test(g.share_image || "") ? g.share_image : CAPA_OK.test(g.cover_url || "") ? g.cover_url : SITE + "/og.jpg";
  const ld = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: nome,
    url,
    image: imagem,
    description: desc,
    applicationCategory: "Game",
    gamePlatform: "Steam",
    inLanguage: "pt-BR",
  };
  if (generos.length) ld.genre = generos;
  if (g.dev) ld.author = { "@type": "Organization", name: g.dev };
  if (g.release_year) ld.datePublished = String(g.release_year);
  const corpo =
    "<article><h1>" + esc(nome) + "</h1><p>" + esc(desc) + "</p><ul>" +
    (g.dev ? "<li>Estúdio: " + esc(g.dev) + "</li>" : "") +
    (g.release_year ? "<li>Lançamento: " + esc(g.release_year) + "</li>" : "") +
    (generos.length ? "<li>Gêneros: " + esc(generos.join(", ")) + "</li>" : "") +
    (idade ? "<li>Classificação indicativa: " + esc(idadeTxt(idade)) + "</li>" : "") +
    '</ul><p><a href="/ranking">Ranking de jogos</a> · <a href="/promocoes">Promoções</a></p></article>';
  return { titulo: nome + ": nota, preço e resenhas | Veredito", desc, url, imagem, ld, corpo, robots: null };
}

function metaPagina(caminho, jogos) {
  const [titulo, desc] = PAGINAS[caminho];
  const url = SITE + (caminho === "/" ? "/" : caminho);
  const ld = caminho === "/" ? { "@context": "https://schema.org", "@type": "WebSite", name: "Veredito", url: SITE + "/", inLanguage: "pt-BR", description: desc } : null;
  let corpo = "<article><h1>" + esc(TITULOS_H1[caminho]) + "</h1><p>" + esc(desc) + "</p>";
  if (jogos && jogos.length) {
    corpo += "<ul>" + jogos.map((j) => '<li><a href="/jogo/' + esc(j.game_id) + '">' + esc(j.name) + "</a></li>").join("") + "</ul>";
  }
  corpo += '<p><a href="/">Resenhas</a> · <a href="/ranking">Ranking</a> · <a href="/promocoes">Promoções</a> · <a href="/precos">Faixas de preço</a> · <a href="/roda-no-meu-pc">Roda no meu PC?</a> · <a href="/comunidade">Comunidade</a></p></article>';
  return { titulo, desc, url, imagem: SITE + "/og.jpg", ld, corpo, robots: null };
}

const META_404 = {
  titulo: "Jogo não encontrado | Veredito",
  desc: "Não encontramos esse jogo no Veredito.",
  url: null,
  imagem: SITE + "/og.jpg",
  ld: null,
  corpo: '<article><h1>Jogo não encontrado</h1><p>Não encontramos esse jogo no Veredito.</p><p><a href="/ranking">Ver o ranking</a></p></article>',
  robots: "noindex",
};

function blocoHead(m) {
  const t = esc(m.titulo), d = esc(m.desc);
  return (
    '<meta name="description" content="' + d + '">\n' +
    (m.url ? '<link rel="canonical" href="' + esc(m.url) + '">\n' : "") +
    (m.robots ? '<meta name="robots" content="' + m.robots + '">\n' : "") +
    '<meta property="og:site_name" content="Veredito"><meta property="og:type" content="website"><meta property="og:locale" content="pt_BR">\n' +
    '<meta property="og:title" content="' + t + '"><meta property="og:description" content="' + d + '">\n' +
    (m.url ? '<meta property="og:url" content="' + esc(m.url) + '">\n' : "") +
    '<meta property="og:image" content="' + esc(m.imagem) + '"><meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + t + '"><meta name="twitter:description" content="' + d + '"><meta name="twitter:image" content="' + esc(m.imagem) + '">' +
    (m.ld ? '\n<script type="application/ld+json">' + JSON.stringify(m.ld).replace(/</g, "\\u003c") + "</script>" : "")
  );
}

export function aplicar(html, m) {
  return html
    .replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(m.titulo) + "</title>")
    .replace(/<!--SEO-HEAD-->[\s\S]*?<!--\/SEO-HEAD-->/, () => blocoHead(m))
    .replace("<!--SEO-BODY-->", () => "<noscript>" + m.corpo + "</noscript>");
}

export async function sitemap() {
  const jogos = await rest("game_steam?select=game_id&order=game_id.asc&limit=1000");
  const urls = Object.keys(PAGINAS).map((p) => SITE + (p === "/" ? "/" : p));
  for (const j of jogos) if (ID_OK.test(j.game_id)) urls.push(SITE + "/jogo/" + j.game_id);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url><loc>" + esc(u) + "</loc></url>").join("\n") + "\n</urlset>\n";
  return new Response(xml, { headers: { ...SEGURANCA, "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}

// Cabeçalhos de segurança (iguais aos do arquivo _headers, que vale para os arquivos estáticos):
// o site não pode ser aberto dentro de outro site, o navegador não "adivinha" o tipo dos arquivos
// e as outras lojas recebem só o domínio de onde a pessoa veio.
export const SEGURANCA = {
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "content-security-policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
};

export default async (request, context) => {
  const url = new URL(request.url);
  if (url.pathname === "/sitemap.xml") return sitemap(); // se falhar, vale o sitemap.xml estático do repositório (onError: bypass)
  const caminho = url.pathname.replace(/\/+$/, "") || "/";
  const res = await context.next();
  const tipo = res.headers.get("content-type") || "";
  if (res.status !== 200 || !/text\/html/i.test(tipo)) return res;
  const html = await res.text();
  const cabecalhos = { ...SEGURANCA, "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" };
  const normal = () => new Response(html, { status: 200, headers: cabecalhos });
  try {
    let meta, status = 200;
    if (caminho.startsWith("/jogo/")) {
      let id = "";
      try { id = decodeURIComponent(caminho.slice(6)); } catch (e) { id = ""; }
      if (!ID_OK.test(id)) {
        meta = META_404; status = 404;
      } else {
        const linhas = await rest("game_steam?select=game_id,name,dev,release_year,genres,cover_url,share_image,age_rating,positive,negative&game_id=eq." + encodeURIComponent(id) + "&limit=1");
        if (!linhas.length) { meta = META_404; status = 404; } else meta = metaJogo(linhas[0]);
      }
    } else if (PAGINAS[caminho]) {
      let jogos = [];
      if (COM_LISTA.has(caminho)) {
        try { jogos = await rest("game_steam?select=game_id,name&order=popularity_rank.asc.nullslast,name.asc&limit=40", 1500); } catch (e) { jogos = []; }
      }
      meta = metaPagina(caminho, jogos);
    } else {
      return normal();
    }
    return new Response(aplicar(html, meta), { status, headers: cabecalhos });
  } catch (e) {
    return normal(); // falha ao falar com o banco: entrega a página normal, sem mudar nada
  }
};
