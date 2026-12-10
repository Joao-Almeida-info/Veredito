# Fábrica de reels do Veredito

Grava reels verticais (1080×1920, 30 fps) com trilha própria, sem ninguém abrir o computador.

## Como pedir um vídeo
1. Crie `marca/reels-kit/fila/<nome>.json` na branch `main` (pelo conector GitHub, `create_or_update_file`):
   ```json
   {"nome":"duelo-terror","segundos":11.5,
    "capas":["739630","381210"],
    "html":"<!doctype html><meta charset=\"utf-8\"><body><script src=\"lib.js\"></script><script>…</script>",
    "som":{"seed":41,"progressao":"P1","batida":0.44,"forte":true,"musica":[[0,11.5]],
           "efeitos":[["impact",0,0.5],["whoosh",1.7,0.3,0.3],["ding",9.9,0.3]]}}
   ```
2. O push dispara o GitHub Actions (`.github/workflows/reel.yml`), que leva de 3 a 6 minutos:
   baixa as capas da Steam pelo appid, grava, mistura o som e faz o commit de
   `marca/videos/veredito-auto-<nome>.mp4` + a linha em `marca/videos/publicar.txt`.
3. O commit do Actions dispara o deploy do site (mais 1–3 min). O vídeo fica em
   `https://vereditogame.com.br/marca/videos/veredito-auto-<nome>.mp4`.
4. Resultado em `marca/reels-kit/prontos/<nome>.json` (`status` "ok" ou "falhou", `erros`, `video`)
   e a folha de 6 quadros em `prontos/<nome>.jpg`.
5. Depois de agendar no Metricool (ele copia o arquivo para static.metricool.com), apague o mp4 e a
   linha dele em `publicar.txt`.

## Como escrever o `html`
A página carrega `lib.js` e define `function render(t)` (t em segundos) que desenha o quadro inteiro no
canvas `x` (contexto 2D). Opcional: `window.pronto = precarrega([...ids])` para esperar as capas.
Os vídeos em `modelos/` (escolhe, veredle, pacote, preco) são **só exemplos técnicos** de como usar `render(t)`,
`precarrega` e o som. **Não copie o formato nem o visual deles.** Cada vídeo novo deve ter conceito, cenário,
paleta, ritmo e tipografia próprios: o canvas é livre (dá para desenhar uma tela de chat, um terminal, um recibo,
um mapa, uma barra de carregamento, um placar, um quadro-negro, o que a ideia pedir). As funções do `lib.js` são
opcionais: use só as que servirem. Antes de escolher a ideia, leia `historico.md` e não repita o que já foi feito.

Funções do `lib.js`:
- `fundo(t, cor1, cor2)`: fundo escuro vivo (manchas de luz em rgba, ondas, poeira). Opcional.
- `T(texto, X, Y, tamanho, {c, w, f:"B"|"I"|"M", a, st, al})`: texto. B = Bricolage (títulos), I = Instrument Sans, M = mono.
- `tw(texto, tamanho, peso, fonte)`: largura do texto (para não estourar 1000 px).
- `pilula(texto, X, Y, tamanho, corBorda, {al})`: legenda em pílula.
- `desCapa(appid, X, Y, largura, {rot, s, al, glow, gb, borda, bw, blur})`: capa 2:3 do jogo.
- `estouro(t, t0, X, Y, cores, n, forca, seed)`, `raios(t, X, Y, cor, alfa)`: efeitos.
- `marca(alfa)`: "vereditogame.com.br" em y 1585 (só no final).
- Utilidades: `cl`, `sm(a,b,t)` (suave), `eo` (desacelera), `back` (passa e volta), `rnd(seed)`, `rr`, `dig` (texto digitado).
`capas` = appids da Steam (números) de todas as capas usadas; elas são baixadas antes de gravar.

## Regras que dão retenção (medidas no nosso Instagram)
- Gancho no quadro 0: a pergunta/promessa já aparece escrita no primeiro quadro. Nada de logo no começo.
- Ritmo rápido: algo muda a cada 1,2–1,8 s. Vídeo de 8 a 13 s, para assistirem mais de uma vez.
- Texto grande (60–110 px), no máximo 6 palavras por tela, contorno `st:10` para ler sem som.
- Tudo que importa entre y 180 e y 1500 (embaixo fica a legenda do Instagram; em cima, a interface).
- Final com chamada para comentar ou mandar para um amigo, e `marca()`.
- Determinístico: nada de `Math.random()` ou `Date`; use `rnd(seed)`. Sem rede, sem imagens de fora.
- Sem pessoas reais, logos de marcas, personagens protegidos ou músicas de terceiros.

## Som (`som.py`)
`progressao` "P1" (synthwave) ou "P2" (mais leve); `batida` em segundos por tempo (0,3–0,8; alinhe aos cortes);
`musica`: trechos com groove; `efeitos`: impact, whoosh, pop, ding, tick, riser, sino, pad com o tempo em segundos
(coloque um impact/whoosh em cada corte).

## Imagens paradas
Para posts de imagem ou cartões, adicione `"quadros":[0.5,1.5,...]` (tempos de `render(t)`) e `"soQuadros":true`
(sem vídeo). Saem PNGs 1080×1920 em `prontos/<nome>-<i>.png`.
