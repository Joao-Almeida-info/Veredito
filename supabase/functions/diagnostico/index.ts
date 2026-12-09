// Diagnóstico: diz SÓ se os segredos existem e se funcionam. Nunca devolve o valor de nenhum segredo.
let ultimoTeste = 0;
let ultimo: unknown = null;
Deno.serve(async (req) => {
  if (req.method !== "GET") return new Response("Método não permitido", { status: 405 });
  const u = Deno.env.get("SIGHTENGINE_USER") || "";
  const s = Deno.env.get("SIGHTENGINE_SECRET") || "";
  const k = Deno.env.get("STEAM_API_KEY") || "";
  const out: Record<string, unknown> = {
    sightengine_user: u.length > 0,
    sightengine_user_so_numeros: /^[0-9]+$/.test(u),
    sightengine_secret: s.length > 0,
    steam_api_key: k.length > 0,
    steam_api_key_formato: /^[0-9A-F]{32}$/i.test(k),
  };
  // Testa as chaves no máximo a cada 10 minutos (cada teste gasta 1 análise do plano grátis).
  if (new URL(req.url).searchParams.get("testar") === "1") {
    if (Date.now() - ultimoTeste < 600000 && ultimo) { out.teste = ultimo; out.teste_cache = true; }
    else {
      ultimoTeste = Date.now();
      const t: Record<string, unknown> = {};
      if (u && s) {
        try {
          const f = new FormData();
          f.append("text", "Jogo muito bom, recomendo."); f.append("lang", "pt"); f.append("mode", "rules");
          f.append("api_user", u); f.append("api_secret", s);
          const r = await fetch("https://api.sightengine.com/1.0/text/check.json", { method: "POST", body: f });
          const j = await r.json();
          t.sightengine = j.status === "success" ? "ok" : (j.error && (j.error.type + ": " + j.error.message)) || "falhou";
        } catch (e) { t.sightengine = "erro de rede"; }
      }
      if (k) {
        try {
          const r = await fetch("https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/?key=" + encodeURIComponent(k));
          t.steam = r.status === 200 ? "ok" : "status " + r.status;
        } catch (e) { t.steam = "erro de rede"; }
      }
      ultimo = t; out.teste = t;
    }
  }
  return new Response(JSON.stringify(out), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
});
