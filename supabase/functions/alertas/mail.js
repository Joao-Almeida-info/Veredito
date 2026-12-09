// Monta o e-mail dos alertas (texto + HTML) e a mensagem MIME. Sem dependências.
const enc = new TextEncoder();

export function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function linhas76(s) { return s.replace(/(.{76})/g, "$1\r\n").replace(/\r\n$/, ""); }

// Cabeçalho com acento: =?UTF-8?B?...?= em pedaços de até 45 bytes (sem partir caracteres).
export function codificaCabecalho(texto) {
  if (/^[\x20-\x7e]*$/.test(texto)) return texto;
  const partes = [];
  let atual = "";
  for (const ch of texto) {
    if (enc.encode(atual + ch).length > 45) { partes.push(atual); atual = ""; }
    atual += ch;
  }
  if (atual) partes.push(atual);
  return partes.map((p) => "=?UTF-8?B?" + b64(enc.encode(p)) + "?=").join("\r\n ");
}

export async function hmacHex(chave, mensagem) {
  const k = await crypto.subtle.importKey("raw", enc.encode(chave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(mensagem)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
export const tokenDescadastrar = (chave, userId) => hmacHex(chave, "email:" + userId);

export function iguaisSemVazar(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

const AZUL = "#2D49F5";

// itens: [{kind,title,body,url}]; url é um trecho do site, como "#jogo-hades".
export function montaAlertaEmail({ itens, siteUrl, linkSair }) {
  const base = siteUrl.replace(/\/+$/, "");
  const abrir = (u) => base + "/" + (u || "");
  const teste = itens.length === 1 && itens[0].kind === "teste";
  const assunto = itens.length === 1 ? itens[0].title : itens.length + " novidades nos seus jogos";

  const txt = [];
  txt.push(teste ? "Este é um e-mail de teste do Veredito." : (itens.length === 1 ? "Novidade no Veredito:" : "Novidades nos seus jogos no Veredito:"), "");
  itens.forEach((it) => { txt.push("• " + it.title, "  " + it.body, "  " + abrir(it.url), ""); });
  txt.push("—", "Você recebe este e-mail porque ligou os alertas por e-mail no Veredito.", "Para parar de receber: " + linkSair, "Você também pode desligar em Alertas, no site.");
  const text = txt.join("\n");

  const blocos = itens.map((it) =>
    '<tr><td style="padding:14px 0;border-top:1px solid #e3e5ec">' +
    '<div style="font-size:16px;font-weight:700;color:#141824">' + esc(it.title) + "</div>" +
    '<div style="font-size:14px;line-height:1.5;color:#3d4357;margin-top:4px">' + esc(it.body) + "</div>" +
    '<div style="margin-top:10px"><a href="' + esc(abrir(it.url)) + '" style="display:inline-block;background:' + AZUL + ';color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:9px 16px;border-radius:8px">Abrir no Veredito</a></div>' +
    "</td></tr>").join("");
  const html =
    '<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f9"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:8px 24px 20px">' +
    '<tr><td style="padding:18px 0 12px;font-size:20px;font-weight:800;color:' + AZUL + '">Veredito</td></tr>' +
    '<tr><td style="font-size:14px;color:#3d4357;padding-bottom:10px">' + (teste ? "Este é um e-mail de teste. Se você está lendo, os alertas por e-mail estão funcionando." : (itens.length === 1 ? "Novidade nos seus jogos:" : "Novidades nos seus jogos:")) + "</td></tr>" +
    blocos +
    '<tr><td style="padding-top:16px;border-top:1px solid #e3e5ec;font-size:12px;line-height:1.5;color:#6b7186">Você recebe este e-mail porque ligou os alertas por e-mail no Veredito. ' +
    '<a href="' + esc(linkSair) + '" style="color:#6b7186">Parar de receber</a>. Você também pode desligar em Alertas, no site.</td></tr>' +
    "</table></td></tr></table></body></html>";
  return { assunto, text, html };
}

// Mensagem completa (cabeçalhos + corpo multipart), toda em ASCII.
export function compoeMime({ de, nomeDe, para, assunto, text, html, listaSair, responderPara, agora = Date.now() }) {
  const limite = "veredito_" + crypto.randomUUID().replace(/-/g, "");
  const nome = /^[\x20-\x7e]*$/.test(nomeDe) ? '"' + nomeDe.replace(/["\\]/g, "") + '"' : codificaCabecalho(nomeDe);
  const cab = [
    "Date: " + new Date(agora).toUTCString().replace("GMT", "+0000"),
    "From: " + nome + " <" + de + ">",
    "To: <" + para + ">",
    "Subject: " + codificaCabecalho(assunto),
    "Message-ID: <" + crypto.randomUUID() + "@" + (String(de).split("@")[1] || "veredito.app") + ">",
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
  ];
  if (responderPara) cab.push("Reply-To: <" + responderPara + ">");
  if (listaSair) {
    cab.push("List-Unsubscribe: <" + listaSair + ">", "List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  }
  cab.push('Content-Type: multipart/alternative; boundary="' + limite + '"');
  const parte = (tipo, conteudo) =>
    "--" + limite + "\r\nContent-Type: " + tipo + "; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" + linhas76(b64(enc.encode(conteudo))) + "\r\n";
  return cab.join("\r\n") + "\r\n\r\n" + parte("text/plain", text) + parte("text/html", html) + "--" + limite + "--\r\n";
}
