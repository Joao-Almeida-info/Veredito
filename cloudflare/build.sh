#!/bin/sh
# Monta a pasta publicada no Cloudflare (comando de build: sh cloudflare/build.sh, saída: dist).
# Serve para os dois jeitos: Workers (wrangler.jsonc + cloudflare/worker.js) e Pages (pasta functions/).
# Só entram os arquivos do site: banco.sql, README, supabase/ e netlify/ ficam de fora.
# As Functions (porteiro da prévia, títulos e prévias das páginas, /api/steam) ficam em functions/.
set -e
rm -rf dist
mkdir -p dist
cp index.html capas.js 404.html sw.js manifest.webmanifest robots.txt sitemap.xml og.jpg icon-192.png icon-512.png icon-512-maskable.png apple-touch-icon.png badge-96.png _headers dist/
cp cloudflare/_routes.json cloudflare/.assetsignore dist/
# Marca e imagens dos posts (públicas: o agendador das redes sociais busca as imagens por endereço).
mkdir -p dist/marca/posts
cp marca/*.png marca/*.svg dist/marca/
cp marca/posts/*.png marca/posts/*.jpg dist/marca/posts/
mkdir -p dist/vendor && cp -r vendor/. dist/vendor/
mkdir -p dist/marca/videos
# Só os vídeos listados em marca/videos/publicar.txt (os já agendados ficam guardados no Metricool).
while read -r v; do [ -n "$v" ] && cp "marca/videos/$v" dist/marca/videos/; done < marca/videos/publicar.txt
# Sem _redirects: o Cloudflare recusa as regras de "mesmo index.html" (laço infinito); o Worker/Functions fazem isso.
echo "ok: $(ls dist | wc -l) arquivos em dist/"
