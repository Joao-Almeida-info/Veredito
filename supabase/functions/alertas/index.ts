// Função "alertas": manda os avisos por push e por e-mail e cuida do "parar de receber".
// - POST com o cabeçalho x-dispatch-secret (chamado pelo banco a cada 5 minutos): processa a fila.
// - POST ?acao=descadastrar&u=...&t=... (link do e-mail ou botão do site): desliga o e-mail da pessoa.
// Envio de e-mail (segredos no painel do Supabase, nunca no repositório):
// - Brevo (preferido): BREVO_SMTP_LOGIN, BREVO_SMTP_KEY e, se quiser outro, MAIL_FROM (padrão alertas@vereditogame.com.br).
// - Gmail (reserva, usado enquanto a chave do Brevo não existir): GMAIL_APP_PASSWORD (e GMAIL_USER).
// As chaves do push ficam só no banco.
import { createClient } from "npm:@supabase/supabase-js@2";
import { runDispatch } from "./dispatch.js";
import { tokenDescadastrar, iguaisSemVazar } from "./mail.js";

const GMAIL_USER = Deno.env.get("GMAIL_USER") ?? "vereditoequipe@gmail.com";
const CONTATO = "vereditoequipe@gmail.com";
const limpa = (v: string | undefined) => (v ?? "").replace(/\s+/g, "");

// Escolhe o servidor de e-mail: Brevo quando login e chave estão no painel; senão, o Gmail.
function servidorDeEmail() {
  const brevoLogin = (Deno.env.get("BREVO_SMTP_LOGIN") ?? "").trim();
  const brevoChave = limpa(Deno.env.get("BREVO_SMTP_KEY"));
  if (brevoLogin && brevoChave) {
    const de = (Deno.env.get("MAIL_FROM") ?? "alertas@vereditogame.com.br").trim();
    return {
      via: "brevo",
      user: brevoLogin,
      pass: brevoChave,
      from: de,
      connectTls: () => Deno.connectTls({ hostname: "smtp-relay.brevo.com", port: 465 }),
    };
  }
  return {
    via: "gmail",
    user: GMAIL_USER,
    pass: limpa(Deno.env.get("GMAIL_APP_PASSWORD")),
    from: GMAIL_USER,
    connectTls: () => Deno.connectTls({ hostname: "smtp.gmail.com", port: 465 }),
  };
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-client-info, apikey, authorization",
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

function chaveDeServico(): string {
  const lista = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET") return json({ ok: true, servico: "alertas" });
  if (req.method !== "POST") return json({ erro: "metodo" }, 405);

  try {
    const url = new URL(req.url);
    let corpo: Record<string, unknown> = {};
    if ((req.headers.get("content-type") ?? "").includes("application/json")) {
      corpo = await req.json().catch(() => ({}));
    }
    const acao = url.searchParams.get("acao") ?? (corpo.acao as string | undefined);

    const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveDeServico(), { auth: { persistSession: false } });
    const { data: cfg, error } = await sb.rpc("alert_config");
    if (error || !cfg) { console.error("alert_config falhou"); return json({ erro: "interno" }, 500); }

    if (acao === "descadastrar") {
      const u = String(url.searchParams.get("u") ?? corpo.u ?? "");
      const t = String(url.searchParams.get("t") ?? corpo.t ?? "");
      if (!UUID.test(u)) return json({ erro: "link_invalido" }, 400);
      const esperado = await tokenDescadastrar(cfg.unsub_key, u);
      if (!iguaisSemVazar(t, esperado)) return json({ erro: "link_invalido" }, 400);
      const r = await sb.rpc("alert_unsubscribe_email", { p_user: u });
      if (r.error) { console.error("descadastrar falhou"); return json({ erro: "interno" }, 500); }
      return json({ ok: true });
    }

    const segredo = req.headers.get("x-dispatch-secret");
    if (!segredo || !iguaisSemVazar(segredo, cfg.dispatch_secret)) return json({ erro: "nao_autorizado" }, 401);

    const srv = servidorDeEmail();
    const r = await runDispatch({
      sb,
      cfg,
      smtpUser: srv.user,
      smtpPass: srv.pass,
      fromAddr: srv.from,
      responderPara: CONTATO,
      contato: CONTATO,
      connectTls: srv.connectTls,
    });
    return json({ ok: true, via: srv.via, ...r.resumo, senha_configurada: srv.pass.length > 0 });
  } catch (e) {
    console.error("alertas: erro", (e as Error)?.message);
    return json({ erro: "interno" }, 500);
  }
});
