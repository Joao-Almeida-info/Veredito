// Função "steam-login": entrar com a Steam e ligar a Steam a uma conta do Veredito.
// O site chama por /api/steam (o Netlify repassa para cá), assim a Steam mostra "vereditogame.com.br".
// Não precisa de segredo novo: a assinatura do estado usa a chave de serviço do próprio Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHandler } from "./steam.js";

const SITE = "https://vereditogame.com.br";

function chaveDeServico(): string {
  const lista = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (lista) { try { const o = JSON.parse(lista); if (o.default) return o.default; } catch { /* usa a antiga */ } }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

const chave = chaveDeServico();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const rpc = async (nome: string, args: Record<string, unknown>) => {
  const r = await sb.rpc(nome, args);
  if (r.error) throw new Error(nome + ": " + r.error.message);
  return r.data;
};

const handler = createHandler({
  site: SITE,
  apiPath: "/api/steam",
  secret: "steam-state:" + chave,
  log: (m: string) => console.log(m),
  db: {
    linkGet: (s: string) => rpc("steam_link_get", { p_steam: s }),
    linkSet: (s: string, u: string) => rpc("steam_link_set", { p_steam: s, p_user: u }),
    placeholderUser: (s: string) => rpc("steam_user_by_placeholder", { p_steam: s }),
  },
  auth: {
    userFromJwt: async (jwt: string) => {
      const r = await sb.auth.getUser(jwt);
      return r.error ? null : r.data.user;
    },
    getUser: async (id: string) => {
      const r = await sb.auth.admin.getUserById(id);
      return r.error ? null : r.data.user;
    },
    createSteamUser: async (steamId: string, email: string) => {
      const r = await sb.auth.admin.createUser({ email, email_confirm: true, user_metadata: { steam_id: steamId } });
      if (r.error) throw new Error("createUser: " + r.error.message);
      return r.data.user;
    },
    magicToken: async (email: string) => {
      const r = await sb.auth.admin.generateLink({ type: "magiclink", email });
      if (r.error) throw new Error("generateLink: " + r.error.message);
      return r.data.properties.hashed_token;
    },
  },
});

Deno.serve(handler);
