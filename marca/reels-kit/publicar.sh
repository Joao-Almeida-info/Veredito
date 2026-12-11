#!/bin/bash
# Publica o que a fábrica acabou de gravar (chamado pelo fazer.js depois de CADA vídeo, só no GitHub Actions).
cd "$(dirname "$0")/../.." || exit 1
rm -rf marca/reels-kit/node_modules marca/reels-kit/package*.json 2>/dev/null
git add -A marca/videos marca/reels-kit/prontos marca/reels-kit/fila
git commit -q -m "Reel automático gravado: $1" || exit 0
for i in 1 2 3 4 5; do git pull -q --rebase -X theirs origin main && git push -q && exit 0; sleep $((i*5)); done
echo "não consegui publicar $1"; exit 1
