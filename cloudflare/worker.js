// Cloudflare Workers (com arquivos estáticos): o mesmo comportamento das Functions do Cloudflare Pages.
// O Worker só roda nos caminhos listados em run_worker_first (wrangler.jsonc); o resto (imagens, sw.js...)
// sai direto dos arquivos, sem contar no limite de pedidos do plano grátis.
import { onRequest as paginas } from "../functions/_middleware.js";
import { onRequest as steam } from "../functions/api/steam.js";
import { onRequest as catalogo } from "../functions/api/catalogo.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.")) {
      // www.vereditogame.com.br -> vereditogame.com.br (um endereço só, melhor para os buscadores)
      return new Response(null, { status: 301, headers: { location: "https://" + url.hostname.slice(4) + url.pathname + url.search } });
    }
    if (url.pathname === "/api/steam") return steam({ request, env });
    if (url.pathname === "/api/catalogo") return catalogo({ request, env, ctx });
    if (url.pathname.startsWith("/api/")) return new Response("Não encontrado", { status: 404 });
    return paginas({ request, env, next: () => env.ASSETS.fetch(request) });
  },
};
