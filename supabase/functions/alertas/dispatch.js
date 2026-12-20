// Lógica do envio: pega a fila no banco, manda push e e-mail, e relata o resultado.
// Tudo que fala com o mundo de fora entra por `deps`, para poder testar sem rede.
import { sendWebPush, isAllowedPushEndpoint, generateVapidKeys } from "./webpush.js";
import { smtpConnect } from "./smtp.js";
import { montaAlertaEmail, compoeMime, tokenDescadastrar } from "./mail.js";

export function montaPush(itens) {
  if (itens.length === 1) {
    const it = itens[0];
    return { title: it.title, body: it.body, url: "/" + (it.url || ""), tag: it.kind + ":" + it.id };
  }
  const todosPromo = itens.every((i) => i.kind === "promo" || i.kind === "alvo");
  return {
    title: itens.length + " novidades nos seus jogos",
    body: itens.slice(0, 3).map((i) => i.title).join(" • ") + (itens.length > 3 ? " …" : ""),
    url: todosPromo ? "/#promocoes" : "/",
    tag: "veredito-resumo",
  };
}

// Envio: smtpUser/smtpPass são o login do servidor de e-mail; fromAddr é o endereço que a pessoa vê como remetente;
// responderPara recebe as respostas; contato vai no aviso do push. Os nomes antigos (gmailUser/gmailPass) seguem valendo.
export async function runDispatch({ sb, cfg, gmailUser, gmailPass, smtpUser, smtpPass, fromAddr, responderPara, contato, connectTls, log = console.log, deps = {} }) {
  const loginSmtp = smtpUser ?? gmailUser;
  const senhaSmtp = smtpPass ?? gmailPass;
  const remetente = fromAddr ?? gmailUser ?? smtpUser;
  const push = deps.sendWebPush || sendWebPush;
  const genKeys = deps.generateVapidKeys || generateVapidKeys;
  const conectaSmtp = deps.smtpConnect || smtpConnect;
  const resumo = { usuarios: 0, itens: 0, push_enviados: 0, push_mortos: 0, emails_enviados: 0, emails_falhos: 0, email_adiado: 0, chaves_novas: false };

  // chaves do push: criadas uma única vez, aqui dentro, e guardadas só no banco
  if (!cfg.vapid_public || !cfg.vapid_private) {
    const k = await genKeys();
    for (const [chave, valor] of [["vapid_private", k.privateJwk], ["vapid_public", k.publicKey]]) {
      const { error } = await sb.rpc("alert_set_config", { k: chave, v: valor });
      if (error) throw new Error("não guardou " + chave + ": " + error.message);
    }
    cfg = { ...cfg, vapid_public: k.publicKey, vapid_private: k.privateJwk };
    resumo.chaves_novas = true;
  }
  const vapid = { publicKey: cfg.vapid_public, privateJwk: cfg.vapid_private, subject: "mailto:" + (contato ?? remetente) };

  const { data: usuarios, error } = await sb.rpc("alert_claim", { p_max: 100 });
  if (error) throw new Error("alert_claim: " + error.message);

  const rel = { push_ok: [], mail_ok: [], mail_fail: [], retry: [], finished: [], release: [], mail_users: [], dead_subs: [], ok_subs: [], backoff: false };
  let smtp = null, smtpQuebrado = false;

  async function garanteSmtp() {
    if (smtp) return smtp;
    smtp = await conectaSmtp({ connect: connectTls, user: loginSmtp, pass: senhaSmtp });
    return smtp;
  }

  for (const u of usuarios || []) {
    resumo.usuarios++;
    const itens = u.items || [];
    resumo.itens += itens.length;
    const subs = (u.subs || []).filter((s) => isAllowedPushEndpoint(s.endpoint));
    const paraPush = subs.length ? itens.filter((i) => i.push) : [];
    const paraEmail = u.email ? itens.filter((i) => i.mail) : [];

    // ---- push (todos os aparelhos da pessoa, juntos)
    let pushOk = false, pushTransitorio = false;
    if (paraPush.length) {
      const ttl = paraPush.every((i) => i.kind === "teste") ? 300 : 86400;
      const texto = JSON.stringify(montaPush(paraPush));
      const rs = await Promise.all(subs.map((s) => push(s, texto, vapid, { ttl }).then((r) => ({ s, r }))));
      for (const { s, r } of rs) {
        if (r.ok) { pushOk = true; rel.ok_subs.push(s.id); resumo.push_enviados++; }
        else if (r.gone) { rel.dead_subs.push(s.id); resumo.push_mortos++; }
        else if (r.transient) pushTransitorio = true;
        else log("push recusado " + r.status);
      }
      if (pushOk) paraPush.forEach((i) => rel.push_ok.push(i.id));
      else if (pushTransitorio) paraPush.forEach((i) => rel.retry.push(i.id));
    }
    const pushResolvido = (i) => !(subs.length && i.push) || pushOk || !pushTransitorio;

    // ---- e-mail (uma mensagem só, com tudo que estiver pendente)
    let email = "nada"; // nada | enviado | adiado | falhou
    if (paraEmail.length) {
      if (!u.mail_ready || !senhaSmtp || smtpQuebrado) { email = "adiado"; resumo.email_adiado++; }
      else {
        try {
          const cliente = await garanteSmtp();
          const token = await tokenDescadastrar(cfg.unsub_key, u.user_id);
          const linkSair = cfg.site_url.replace(/\/+$/, "") + "/#sair-email-" + u.user_id + "-" + token;
          const um = cfg.fn_url + "?acao=descadastrar&u=" + u.user_id + "&t=" + token;
          const m = montaAlertaEmail({ itens: paraEmail, siteUrl: cfg.site_url, linkSair });
          const dados = compoeMime({ de: remetente, nomeDe: "Veredito", para: u.email, assunto: m.assunto, text: m.text, html: m.html, listaSair: um, responderPara });
          await cliente.enviarEmail({ de: remetente, para: u.email, dados });
          email = "enviado"; resumo.emails_enviados++;
          paraEmail.forEach((i) => rel.mail_ok.push(i.id));
          rel.mail_users.push(u.user_id);
        } catch (e) {
          email = "falhou"; resumo.emails_falhos++;
          log("e-mail falhou: " + (e && e.kind) + " " + (e && e.code || "") + " " + (e && e.message));
          const geral = e && (e.kind === "auth" || e.kind === "net" || (e.code >= 400 && e.code < 500) || (e.kind === "proto" && !e.code));
          if (geral) {
            rel.backoff = true; smtpQuebrado = true; smtp = null; // problema geral: espera 1 hora, sem punir os itens
          } else {
            paraEmail.forEach((i) => rel.mail_fail.push(i.id)); // recusa só desta mensagem: conta uma falha
          }
        }
      }
    }

    // ---- fechamento de cada item
    for (const i of itens) {
      const precisaEmail = !!u.email && i.mail;
      const emailResolvido = !precisaEmail || email === "enviado";
      if (pushResolvido(i) && emailResolvido) rel.finished.push(i.id); else rel.release.push(i.id);
    }
  }

  if (smtp) { try { await smtp.fechar(); } catch { /* ok */ } }
  const { error: e2 } = await sb.rpc("alert_report", { p: rel });
  if (e2) throw new Error("alert_report: " + e2.message);
  log("alertas: " + JSON.stringify(resumo));
  return { resumo, relatorio: rel };
}
