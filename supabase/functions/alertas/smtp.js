// Cliente SMTP mínimo para conexão segura desde o início (porta 465, como a do Brevo e a do Gmail).
// `connect` devolve algo com read(buf) -> Promise<number|null>, write(bytes) e close() (igual ao Deno.Conn).
const enc = new TextEncoder();
const dec = new TextDecoder();

export class SmtpError extends Error {
  // kind: "auth" (senha recusada), "rcpt" (destinatário recusado), "proto" (resposta inesperada), "net" (rede/tempo)
  constructor(message, kind, code) { super(message); this.name = "SmtpError"; this.kind = kind; this.code = code; }
}

function comTempo(promessa, ms, o_que) {
  let t;
  const limite = new Promise((_, rej) => { t = setTimeout(() => rej(new SmtpError("tempo esgotado: " + o_que, "net")), ms); });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(t));
}

function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export async function smtpConnect({ connect, user, pass, ehlo = "vereditogame.com.br", timeoutMs = 20000 }) {
  let conn;
  try { conn = await comTempo(connect(), timeoutMs, "conectar"); }
  catch (e) { throw e instanceof SmtpError ? e : new SmtpError("não conectou: " + (e && e.message || e), "net"); }

  let buf = "";
  const chunk = new Uint8Array(4096);

  async function lerLinha() {
    for (;;) {
      const i = buf.indexOf("\r\n");
      if (i >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); return l; }
      const n = await comTempo(conn.read(chunk), timeoutMs, "ler resposta");
      if (n === null || n === 0) throw new SmtpError("conexão fechada pelo servidor", "net");
      buf += dec.decode(chunk.subarray(0, n), { stream: true });
    }
  }
  async function resposta() {
    const linhas = [];
    for (;;) {
      const l = await lerLinha();
      linhas.push(l);
      if (/^\d{3} /.test(l) || /^\d{3}$/.test(l)) return { code: Number(l.slice(0, 3)), texto: linhas.join(" | ") };
      if (!/^\d{3}-/.test(l)) throw new SmtpError("resposta fora do padrão: " + l.slice(0, 80), "proto");
    }
  }
  async function enviar(texto) {
    try { await comTempo(conn.write(typeof texto === "string" ? enc.encode(texto) : texto), timeoutMs, "enviar"); }
    catch (e) { throw e instanceof SmtpError ? e : new SmtpError("falha ao enviar: " + (e && e.message || e), "net"); }
  }
  async function cmd(linha, aceitos, kindErro = "proto") {
    await enviar(linha + "\r\n");
    const r = await resposta();
    if (!aceitos.includes(r.code)) throw new SmtpError("SMTP " + r.code + " (" + linha.split(" ")[0] + ")", kindErro, r.code);
    return r;
  }
  function fechar() { try { conn.close(); } catch { /* ok */ } }

  try {
    const saudacao = await resposta();
    if (saudacao.code !== 220) throw new SmtpError("saudação inesperada: " + saudacao.code, "proto", saudacao.code);
    await cmd("EHLO " + ehlo, [250]);
    const credenciais = b64(enc.encode("\0" + user + "\0" + pass));
    await enviar("AUTH PLAIN " + credenciais + "\r\n");
    const a = await resposta();
    if (a.code !== 235) throw new SmtpError("SMTP " + a.code + " (login recusado)", "auth", a.code);
  } catch (e) { fechar(); throw e; }

  return {
    // `dados` é a mensagem completa (cabeçalhos + corpo), já em ASCII.
    async enviarEmail({ de, para, dados }) {
      await cmd("MAIL FROM:<" + de + ">", [250]);
      try { await cmd("RCPT TO:<" + para + ">", [250, 251], "rcpt"); }
      catch (e) { try { await cmd("RSET", [250]); } catch { /* ok */ } throw e; }
      await cmd("DATA", [354]);
      let corpo = dados.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
      if (!corpo.endsWith("\r\n")) corpo += "\r\n";
      await enviar(corpo + ".\r\n");
      const r = await resposta();
      if (r.code !== 250) throw new SmtpError("SMTP " + r.code + " (mensagem recusada)", "rcpt", r.code);
    },
    async fechar() {
      try { await cmd("QUIT", [221]); } catch { /* ok */ }
      fechar();
    },
  };
}
