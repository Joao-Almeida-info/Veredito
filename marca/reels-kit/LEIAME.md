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

## O kit (e ele cresce toda semana)
Tudo abaixo é opcional: ferramentas, não estilo. `modelos/amostra-do-kit.html` mostra as fontes e os efeitos.

**Fontes** (`T(texto, X, Y, tam, {f:"Família", w:400})`; a maioria só tem peso 400). As da marca: `"B"` Bricolage, `"I"` Instrument Sans, `"M"` JetBrains Mono.
- `Press Start 2P`: pixel de fliperama 8-bit
- `Silkscreen`: pixel limpo, minúsculo
- `VT323`: terminal antigo / monitor de fósforo
- `Bangers`: balão de história em quadrinhos
- `Luckiest Guy`: cartoon gordinho
- `Bebas Neue`: pôster alto e estreito
- `Anton`: manchete condensada pesada
- `Archivo Black`: grotesca preta, outdoor
- `Permanent Marker`: caneta piloto
- `Caveat`: escrita à mão, caderno
- `Special Elite`: máquina de escrever gasta, dossiê
- `Playfair Display`: serifa elegante de revista
- `DM Serif Display`: serifa de jornal/título
- `Abril Fatface`: serifa gorda de cartaz antigo
- `Black Ops One`: estêncil militar
- `Orbitron`: ficção científica, HUD
- `Russo One`: esporte/automobilismo
- `Creepster`: terror escorrendo
- `Nosifer`: terror sangrento, larga
- `Monoton`: neon de linhas, anos 80
- `Pacifico`: letreiro surfista cursivo
- `Shrikhand`: display itálica gorda, retrô
- `Fredoka`: arredondada, fofa
- `Bungee`: letreiro urbano
- `Righteous`: geométrica anos 70
- `Rubik Mono One`: mono gorda de placar
- `Cinzel`: inscrição romana em maiúsculas (atlas de estrelas, mapa antigo, troféu); variável, aceita `w` de 400 a 900
- `Lilita One` (11/12): display gordinha e arredondada, cara de fliperama, brinquedo e placa de prêmio (só peso 400)
- `Racing Sans One` (12/12): itálica de corrida, de pôster de automobilismo/atletismo (só peso 400)
- `Teko` (12/12): condensada de placar e cronômetro, números altos e estreitos; variável, aceita `w` de 300 a 700 (em maiúsculas a letra tem ~0,62 do tamanho: use ≥ 80 para passar de 48 px)

**Música** (`som.estilo`): `synthwave` (o antigo), `chiptune` (8-bit), `lofi` (piano e vinil), `trap` (808 e hi-hat), `funk`
(tamborzão), `epico` (metais e tímpanos), `suspense` (drone e batimento), `piano`, `silencio` (só efeitos).
`abismo` (dub submarino: drone grave que respira, acorde abafado com eco nos contratempos, sonar a cada compasso e bolhas; 84 bpm).
`astral` (céu noturno: caixinha de música/celesta em arpejo com eco, pad estelar, sub que respira por compasso, shaker leve se `energia` > 0,55; sem bateria; 76 bpm).
`forro` (baião, 10/12: zabumba no 1, no "a" do 1 e no 2, bacalhau nos contratempos, triângulo em semicolcheias abrindo no contratempo, sanfona sintetizada com palhetas desafinadas e vibrato: baixo/acorde na mão esquerda e uma frase por compasso; 116 bpm, use `bpm` 120 para cortes a cada 0,5 s).
Também: `bpm`, `energia` (0 a 1), `acordes` (4 pares `[baixo, [notas]]` em MIDI, ex.: `[[45,[57,60,64]],[41,[57,60,65]],[48,[55,60,64]],[43,[55,59,62]]]`).
`bossa` (bossa nova: violão de nylon dedilhado no baixo 1–3 e acordes sincopados, aro da caixa na clave, vassourinha e uma frase curta de piano; 128 bpm; combina com acordes de sétima, ex.: `[[50,[62,65,69,72]],[43,[59,62,65,69]],[48,[60,64,67,71]],[45,[61,64,67,70]]]`).
Efeitos clássicos: impact, whoosh, pop, ding, tick, riser, sino, pad (os de sempre: dão déjà vu se usados toda vez).
`metro` (11/12: trem à noite; o ritmo é o "ta-tac" do trilho, piano elétrico com trêmolo, sub macio, vassourinha nos contratempos e ronco de túnel; 92 bpm).
**Biblioteca de efeitos (`sfx.py`)**, cada um como `["nome", tempo, volume, tom, pan]` (tom 0,5 = mais grave, 2 = mais agudo; pan -1 a 1): `laser`, `moeda`, `vidro`, `gongo`, `sonar`, `estalo`, `carimbo`, `digital`, `sinos_vento`, `taiko`, `explosao`, `vento`, `coracao`, `zip`, `bloop`, `queda`, `subida`, `erro`, `acerto`, `tique_taque`, `caixa_registradora`, `papel`, `agua`. Novos (10/12): `fole` (um "fom!" de sanfona em acorde maior; `tom` 1,26 = terça acima, 0,5 = grave e triste), `sacola` (sacola plástica amassando), `porta_aco` (porta de enrolar descendo, chacoalha e bate no chão; ~1,3 s). Novos (10/12, 2ª leva): `obturador` (clique de câmera de filme), `pingo` (gota na água), `interruptor` (luz de parede), `gelo` (cubos tilintando), `vibra` (celular vibrando na mesa, 2 zumbidos), `derreter` (glissando molhado descendo). Novos (11/12, metrô): `chegada` (aviso de estação, 3 notas de vibrafone subindo), `portas` (porta pneumática abrindo/fechando), `freio` (chiado metálico do trem freando, ~1,8 s), `trilho` ("ta-tac" da roda na emenda do trilho). Novos (11/12, fliperama): `motor_garra` (zumbido de servo da garra andando/descendo, ~1,2 s), `ficha` (ficha caindo no moedeiro: tlim, rolamento e baque). Novos (12/12, atletismo): `largada` (tiro de largada com eco do estádio), `torcida` (multidão de estádio que cresce e respira, com assobios; ~3 s). Novos (14/12, aeroporto): `flap` (letreiro split-flap girando: rajada de "tec-tec" que desacelera e para num "tac", ~1,4 s; ponha o início 1,4 s antes da última plaquinha parar), `aviso_aeroporto` ("plim-plom" de aviso, duas notas de sino). Varie efeitos e tom de vídeo para vídeo; um efeito novo também conta como ampliação do kit.

**Câmera e efeitos** (`lib.js`, todos dependem só de `t`):
- `camera({zoom, rot, dx, dy, cx, cy, skew}, () => { ...desenho... })`: zoom, giro e movimento.
- `tremor(t, t0, dur, forca)` → `[dx, dy]` para tremer a câmera; `flash(t, t0, dur, cor)`.
- `glitch(t, t0, dur, forca)`, `pixelar(tam)`, `granulado(t, forca)`, `scanlines(alfa)`, `vinheta(forca)`.
- `transicao(t, t0, dur, tipo, cor)`: `"cortina"`, `"circulo"`, `"pixels"`, `"listras"`, `"diagonal"`.
- `Tpulso(texto, X, Y, tam, t, {vel, amp, ...})`: texto pulsando.
- Fundo do mar (10/12): `mar(t, prof)` pinta a água inteira (prof 0 = superfície turquesa, 1 = abismo quase preto);
  `raiosDeLuz(t, forca)` feixes de sol entrando pela superfície; `caustica(t, forca, y0, y1)` a rede de luz tremulando;
  `bolhas(t, n, seed, {x0, x1, vel, tam, al, t0})` bolhas subindo; `sonar(t, t0, X, Y, cor, periodo, raio)` anéis de sonar;
  `neveMarinha(t, n, seed, alfa)` pontinhos descendo (sensação de fundura). Dica: diminua `raiosDeLuz`/`caustica` conforme desce.
- Céu noturno (10/12): `ceu(t, {topo, meio, fundo})` pinta o céu; `nebulosa(t, cores, seed, al)` nuvens de cor lentas;
  `campoEstrelas(t, n, seed, {dx, dy, al, tam, cores})` estrelinhas cintilando com deriva; `estrela(t, X, Y, R, "#cor", {al, halo, pontas, fase, cintila})`
  estrela com halo e 4 pontas (R = núcleo; bom para "brilho = valor"); `estrelaCadente(t, t0, X0, Y0, ang, comp, dur, cor)`;
  `constelacao(pontos, u, {cor, larg, al, tracejado})` liga os pontos como caneta até a fração u (null levanta a caneta);
  `ocular(X, Y, R, () => {...}, {cor, ret, giro})` desenha dentro do círculo de um telescópio com retícula e anel graduado.
- Feira (10/12; vitrine em `modelos/amostra-feira.html`): `mercadoFundo(t, dx, {topo, meio, fundo, cores})` barracas e luzes desfocadas em paralaxe;
  `toldo(t, {y, h, cores:[c1,c2], larg, dx, amp})` lona listrada com festão balançando; `bancada(y, dx)` tampo de madeira;
  `caixote(X, Ytopo, w, h, {rot, cor, seed})` frente de caixote; `cartolina(X, Y, w, h, cor, {rot, barbante: Ydoprego, fita, sx, linhas:[[texto, tam, {c, f, dy}]]})`
  placa fluorescente escrita a pincel (Permanent Marker), `sx` < 1 vira a placa; `sacola(X, Yboca, s, () => {conteúdo}, {amassa})` sacola plástica
  translúcida; `cedula(X, Y, w, {valor, cor, rot})` nota de dinheiro inventada (não copia cédula real); `poeiraDeSol(t, n, seed, {al, tam})`;
  `luzDeTarde(t, al, lado)` feixes quentes; `portaDeAco(t, u)` porta de enrolar fechando (u 0..1), ótima como transição de "fim".

- Câmara escura (10/12, 2ª leva; vitrine em `modelos/amostra-revelacao.html`, t < 6): `luzSegura(t, k, {X, Y})` tinge de vermelho tudo
  que já foi desenhado (k 0..1; tire para "acender a luz" e mostrar as cores); `bandeja(t, X, Y, w, h, {gotas})` bandeja de revelação vista de
  cima; `fotoRevela(X, Y, w, h, u, (iw, ih) => {imagem centrada}, {rot, legenda:[texto, tam, {f}], molhado, s})` papel que revela do
  branco para a imagem (u 0..1), com legenda impressa na margem; `aguaPorCima(t, X, Y, w, h, {gotas})` o líquido por cima do que está
  mergulhado; `varal(X0, Y0, X1, Y1, barriga)` devolve f(X) = altura do fio; `prendedor(X, Y, {s, rot})`; `pingo(t, t0, X, Y0, Y1, {dur, r, cor})`.
- Verão derretendo (10/12, 2ª leva; mesma vitrine, t ≥ 6): `ceuQuente(t, {X, Y, R})` céu de 40 graus com sol girando; `miragem(t, y0, y1, amp)`
  ar tremendo de calor; `termometro(X, Y, h, u)`; `picole(t, X, Ybase, w, appid, u)` picolé de gelo com a capa congelada dentro que
  derrete (achata e escorre) com u; `poca(t, X, Y, R, u)`; `celular(t, X, Y, w, (sw, sh) => {tela}, {rot, vibra})` aparelho genérico sem marca;
  `aviso(X, Y, w, {app, titulo, texto, hora, tamT, tam})` notificação desenhada pelo Veredito; `derreteEntre(t, t0, dur, cenaA, cenaB, seed)`
  transição em que a tela escorre em colunas revelando a cena seguinte.

- Metrô (11/12): `letreiroLED(t, texto, X, Y, w, h, {cor, ponto, fonte, al, rola, liga})` painel de LED de ponto (fonte Silkscreen, letra ≈ 80% da altura;
  com h 72 e ponto 8 a letra tem ~58 px; `liga` 0..1 acende da esquerda para a direita, `rola` faz rolar); `trilhosTunel(t, s, X, Y, w, h, {vel, cor, passo})`
  túnel visto da janela, com lâmpadas que passam pela posição `s` e esticam com a velocidade. Exemplo completo: o pedido `prontos/linha-raridade.json`.

- Fliperama (11/12; vitrine em `modelos/amostra-garra.html`): `fliperama(t, {c1, c2, chao})` salão à noite com neons desfocados que
  piscam e carpete em perspectiva (o chão começa em y 1380); `maquinaGarra(t, X, Y, w, h, (ix,iy,iw,ih) => {interior}, {cor, luz, titulo, fTitulo, buraco:[x0,larg]})`
  gabinete de máquina de pelúcia com lâmpadas que correm, letreiro, vidro com reflexo, joystick e moedeiro (devolve o retângulo do interior);
  `garra(t, X, Ytrilho, Y, abre, {cor, metal, bal, s})` garra no cabo (abre 0 = fechada, 1 = aberta; `bal` = balanço); `ficha(X, Y, r, {rot, cor})` ficha inventada.

- Atletismo (12/12; vitrine em `modelos/amostra-atletismo.html`): a pista corre de baixo para cima e usa o vertical como distância.
  `pistaAtletismo(t, {n, x0, x1, cam, largada, chegada, marcas, cores, grama, pista, nums})` grama listrada, pista terracota com n raias,
  números pintados, linha de largada e de chegada quadriculada (Y do mundo; a tela mostra Y − cam); `arquibancada(t, X, w, cam, {seed, lado, pula})`
  faixa de torcida com flashes de câmera; `corredorCapa(t, appid, X, Y, w, vel, {bib, cor, fase})` capa "correndo" com balanço, rastro de velocidade e
  número de peito; `placarEstadio(t, X, Y, w, h, (ix,iy,iw,ih) => {...}, {luz, moldura})` placar de estádio com lâmpadas que correm;
  `cronometro(X, Y, segundos, tam, {casas, c})`; `fotoChegada(t, X, Y, w, h, (w,h) => {cena}, {u, linhaY, rotulo, marcas, rot})` a "foto de chegada":
  o que for desenhado vira papel sépia com régua de tempo e linha vermelha (u revela de cima para baixo). Exemplo completo: o pedido `corrida-raridade`.

**Animações, partículas, luz e transições** (`lib.js`; vitrine em `modelos/amostra-animacoes.html`):
- Curvas de movimento `EZ`: `lin`, `sai`, `entra`, `suave`, `volta`, `elastico`, `quica`, `mola`, `degrau`; `prog(t, t0, dur)` dá 0..1.
- Entrada/saída de qualquer desenho: `anima(t, t0, dur, tipo, () => {...}, {X, Y, sai})` com `escala`, `quica`, `mola`, `cai`, `sobe`,
  `esquerda`, `direita`, `gira`, `desfoca`, `pisca`, `estica`, `porta`.
- Texto: `Tmaquina` (digitando com cursor), `Tletras` (letra por letra: `cai`, `sobe`, `gira`, `escala`, `onda`, `embaralha`),
  `Tcontador` (número rolando), `Tneon` (neon que pisca), `T3D` (texto com profundidade), `Tcontorno` (contorno se desenhando),
  `Testilhaca` (letras explodindo).
- Partículas: `confete`, `faiscas`, `chuva`, `neve`, `fumaca`, `brasas`.
- Luz: `holofote`, `lensFlare`, `aberracao` (separação de cor).
- Distorções da tela: `onda`, `espelho`, `zoomBlur`, `estatica` (TV fora do ar).
- Transição entre duas cenas: `transEntre(t, t0, dur, tipo, cenaA, cenaB)` com `empurra`, `desliza`, `zoom`, `giro`, `cubo`,
  `persiana`, `vidro` (estilhaça), `tinta`, `pagina`, `glitch`, `dissolve`.
- Fundos animados: `fundoGradiente`, `fundoPontos`, `fundoListras`, `quadroNegro`, `chuvaCodigo`.
Para testar uma página que está em `modelos/`, `node quadros.js modelos/arquivo.html 0.5,2 /tmp/x` funciona direto.

**Ampliar o kit** é parte do trabalho do estúdio: toda semana, acrescentar pelo menos uma ferramenta nova
(uma fonte de licença livre do repositório google/fonts com a licença em `fontes/licencas/`, um estilo em `estilos.py`,
um efeito ou cenário em `lib.js`), testar e anotar aqui. Regras: só acrescentar (não mudar o que já existe),
tudo determinístico e sem rede, e testar antes (`node quadros.js modelos/amostra-do-kit.html 0.5,3.45 /tmp/x`).
Obs.: como a página usa `lib.js` relativo, rode o teste com uma cópia na pasta do kit
(`cp modelos/amostra-do-kit.html _a.html && node quadros.js _a.html 0.5,1.5,2.5,3.45,5.5 /tmp/a; rm _a.html`); t ≥ 5 mostra o céu noturno.

## Liberdade
Não existe formato, estilo ou fórmula a seguir: a ideia, o visual, o ritmo e o tom são de quem cria.
Só o que é obrigatório por motivo técnico ou legal:
- Tamanho 1080×1920, `render(t)` determinístico (sem `Math.random()` ou `Date`; use `rnd(seed)`), sem rede e sem imagens de fora (capas da Steam só pelo appid em `capas`).
- No Instagram a legenda cobre a parte de baixo do vídeo: o que precisa ser lido fica acima de y ≈ 1500.
- **Tempo de leitura:** todo texto que precisa ser lido fica parado e inteiro na tela por pelo menos
  `tempoLeitura(texto)` segundos (lib.js: 0,6 s + 0,3 s por palavra; números e preços contam como palavra), e com
  letra de pelo menos 48 px. O olho precisa de ~0,3 s só para achar o texto depois de um corte, e lê ~200 palavras por
  minuto no celular. Se a ideia pede ritmo rápido, use menos palavras por tela, não menos tempo.
- Números sobre jogos (nota, preço, desconto, %) vêm do banco do Veredito, nunca inventados.
- Sem pessoas reais, logos ou interfaces reconhecíveis de outras marcas, personagens protegidos ou músicas de terceiros.
- **Tem que dar pra ver que é do Veredito** (pedido do dono, 11/12): todo vídeo mostra, dentro do próprio vídeo, pelo
  menos UM ponto característico nosso. Qual e como é escolha sua: o mascote (quadradinho azul com check), o check azul,
  a escala de raridade com as cores e nomes (Comum → Lendário), o nome "Veredito", o endereço do site, o Veredle, o selo
  de Fundador... Pode ser discreto ou parte da ideia, mas tem que estar lá. Não precisa virar anúncio nem pedir nada.

Nada mais é obrigatório: nem pedir comentário no final, nem o endereço do site no rodapé (ele pode aparecer do jeito
que a ideia pedir, ou ficar só na legenda do post).

O `historico.md` é o caderno de quem cria: palpites, resultados e aprendizados. É a única memória entre uma
semana e outra. Ele informa, mas nunca obriga: aprender com os testes também é uma forma de liberdade.

## Som (`som.py`)
`progressao` "P1" (synthwave) ou "P2" (mais leve); `batida` em segundos por tempo (0,3–0,8; alinhe aos cortes);
`musica`: trechos com groove; `efeitos`: impact, whoosh, pop, ding, tick, riser, sino, pad com o tempo em segundos
(coloque um impact/whoosh em cada corte).

## Imagens paradas
Para posts de imagem ou cartões, adicione `"quadros":[0.5,1.5,...]` (tempos de `render(t)`) e `"soQuadros":true`
(sem vídeo). Saem PNGs 1080×1920 em `prontos/<nome>-<i>.png`.

## Painel de letreiro (split-flap, 14/12)
`painelFlap(t,{texto,n,w,h,gap,X,Y,t0,t1,f,tam,c,cAntes,seed,branco})` desenha uma fileira de plaquinhas de aeroporto: de `t0` a `t1`
as letras giram (uma virada a cada 0,055 s, com a metade de cima dobrando por cima da de baixo) e cada plaquinha para no seu caractere
em `t1 + i*0,06` (dominó); devolve o tempo da última parada. `cAntes` = cor enquanto gira, `c` = cor depois de parar (ex.: a cor da
raridade). `flapCelula(X,Y,w,h,atual,anterior,u,o)` é uma plaquinha só. Letras com acento (Á, É, Ç…), números, % e ? estão no rolo.
Vitrine: `modelos/amostra-painel.html` (o reel painel-raridade). Som que combina: `flap` e `aviso_aeroporto`.

## Mascote (lib.js)

`mascote(t,{X,Y,s,pose})` desenha o quadradinho azul do Veredito. 15 poses prontas em `MASC_POSES`
(parado, acena, aponta, comemora, pensa, surpreso, triste, joinha, bravo, sentado, corre, danca, dorme, timido, paz),
e qualquer parte pode ser trocada: braços (`bE`/`bD` com ângulos e `mao`: punho, aberta, aponta, joinha, paz),
`pernas`, `olhos`, `boca`, `olhar`, `inclina`, `pulo`, `estica`, `vira`.
A luva sempre nasce no pulso e aponta na direção do antebraço (polegar, palma, dedos e a bainha do lado certo).
`mascoteMix(t,A,B,u)` passa de uma pose para outra; com `u={corpo,bracos,rosto}` cada camada chega num tempo — movimento menos robótico.
Vitrine: `modelos/amostra-mascote.html` (render(0) = folha com todas as poses).

## 3D de verdade (kit3d.js)

three.js (r188, licença MIT em `3d/LICENSE-three.txt`) fica dentro do kit — nada vem da internet na hora de gravar.
O `render.js` e o `quadros.js` servem a pasta por http e ligam o WebGL (SwiftShader), então páginas com `<script type="module">` funcionam.

- `palco3d()` — cena com luz principal, luz de recorte, reflexos e um chão que só recebe sombra. `P.orbita(ang,alt,dist)` move a câmera.
  `P.desenha()` cola o 3D no canvas do kit: dá para fazer **fundo 2D → 3D → texto 2D**.
- `mascote3d(P)` — o mesmo mascote, com volume. Usa as mesmas poses e o mesmo rosto do 2D:
  `m.pose(t,{pose:"acena",giro:.4,pos:[x,y,z],s})` e `m.mix(t,A,B,{corpo,bracos,rosto})` (transição em camadas).
- `capa3d(P,id)` — a capa do jogo (`c/<id>.jpg`) como um cartucho com espessura e brilho, para girar, cair, empilhar.
- Vitrine: `modelos/amostra-3d.html`. Exemplo mínimo no topo de `kit3d.js`.
- Custa ~0,4 s por quadro (um reel de 20 s grava em uns 5–10 min no Actions). Use quando o volume fizer diferença, não em tudo.

## Capas de jogos novos
Jogos recentes têm a capa num endereço embaralhado. Em "capas", passe ["appid","<cover_url do banco>"] (public.game_steam.cover_url).
Se a fábrica precisar usar a imagem horizontal, ela avisa em prontos/<nome>.json.

## Narração (voz.py, Piper)

Um pedido pode ter voz: `"voz":{"falas":["E se a nota virasse *raridade?*",{"texto":"Lendário.","t":6}],"velocidade":1.05,"pausa":0.3}`.
- Vozes do Piper (instaladas pelo workflow; nada de conta nem chave): "faber" (CC0, a mais natural) e "edresson" (CC BY 4.0:
  se usar, ponha "Voz: Edresson Casanova, CC BY 4.0" na descrição do post).
- A VOZ É O NARRADOR: o dono ouviu 8 personagens (mascote agudo, trailer, rádio, robô, telefone, sussurro, TV) e aprovou só o
  narrador (faber, um pouco grave, calmo, com som de sala). Ele é o padrão de toda fala. Varie pelo ROTEIRO (ritmo, pausas,
  frases curtas, perguntas), não pela voz. Ainda dá para ajustar "emocao" (calmo, normal, animado, tenso) ou "velocidade" numa fala.
- NOMES EM INGLÊS: o narrador lê tudo "em português". pronuncia.json ensina como falar (Hollow Knight → "Rólou Náit",
  Counter-Strike → "Cáunter Stráique"); a legenda continua certa. Para um caso só: {Nome|como fala}. Saiu errado? acrescente lá.
- PAUSAS no roteiro: "..." ou "…" = 0,6 s; "[pausa 1.2]" = o tempo que quiser; ". " no meio da fala = 0,3 s. A legenda espera junto.
- A fábrica gera a fala ANTES de gravar e entrega à página `window.FALA` (início e fim de cada frase e de cada palavra).
  Assim a página monta as cenas no ritmo da voz: `falaEm(t)` diz qual frase está sendo dita; `palavraEm(t)`, a palavra.
- `legendaFala(t,{Y,sz,destaque})` faz a legenda karaokê: cada palavra surge quando é dita; `*palavras*` marcadas ficam maiores.
- A música abaixa sozinha quando a voz fala (sidechain). Escreva como se fala: frases curtas, vírgulas onde respira.
- Tempo de leitura com voz: a frase fica na tela até a próxima começar (ou 0,9 s depois do fim); a voz já guia o olho.
- Se a narração passar do fim do vídeo, o prontos/<nome>.json avisa: aumente "segundos" ou corte texto.
- Para testar quadros localmente sem voz, ponha uma FALA de mentira na página (veja modelos/amostra-motion.html).

## Motion (acabamento de editor)

`cenaZ` (câmera atravessando camadas com profundidade e desfoque), `hud` (cantoneiras, rótulo, contador, grade, mira),
`brilho`/`Tbrilho` (neon), `anelLuz` (arco de luz que se desenha soltando partículas), `varredura` (faixa de luz para emendar cenas),
`Tpalavras` (texto palavra por palavra, sem voz). Vitrine: `modelos/amostra-motion.html`.
O que faz parecer "de editor": UMA cor principal levada a sério, cenas que se emendam sem corte seco, texto no ritmo da fala,
e detalhes pequenos de painel que ninguém lê mas que dão acabamento.

## Chamada para comentar
Pedir comentário funciona ("comenta X"), mas só prometa o que alguém vai cumprir de verdade: ninguém responde DMs automaticamente.
Pergunta aberta ("qual jogo te fez virar a noite?") é sempre honesta.

## Mascote que fala + modelo "apresentador"

- Com narração no vídeo, o mascote (2D e 3D) mexe a boca sozinho no ritmo das sílabas (`bocaFala(t)`); `{fala:false}` deixa calado.
- `legendaFala(t,{caixa:true,destaque,corCaixa})`: a palavra dita ganha um marcador colorido atrás (estilo legenda de criador).
- `modelos/apresentador.html`: tela dividida — em cima o assunto (claro, limpo, uma cena por frase da narração),
  no meio a legenda com marcador, embaixo o mascote 3D apresentando (aponta quando a frase tem *ênfase*).
  É um ponto de partida, não um formato obrigatório.

## Ganchos, legendas e o que o Instagram empurra
Resumo, com as nossas palavras, do pacote aberto "instagram-skills" (Sergey Bulaev, licença MIT). Informa, não obriga.
- O Reel se decide nos primeiros 1–3 s: texto na tela + primeira frase já no assunto (nada de "olá, pessoal").
  Quebra de padrão e pergunta aberta seguram; a promessa precisa ser paga até o fim, senão a pessoa pula e o algoritmo pune.
- O que mais espalha: ENVIOS (mandar para um amigo) e SALVAMENTOS. Depois, comentários e tempo assistido. Curtida pesa pouco.
  Pergunta útil antes de postar: alguém mandaria isso para um amigo específico, ou salvaria para ver depois?
- Um número específico no gancho (947, R$ 13,39, 90%) vale mais que "barato" ou "muitos". Nunca inventar o número.
- "Comenta SIM", "marca 3 amigos", "dá dois toques" são isca de engajamento: o Instagram rebaixa. Pergunta de verdade, sim.
- Final que emenda no começo (o último quadro "volta" para o primeiro) aumenta quem assiste de novo.
- Legenda: o que importa são os ~125 primeiros caracteres (antes do "mais"). 3 a 5 hashtags no fim, não 30 no topo.
- Texto com "cara de IA": travessão em excesso, trio de adjetivos, "não é só X, é Y", "mergulhar", "no mundo de hoje",
  vulnerabilidade fabricada e emojis em fila. Escreva como gente: frase curta, concreta, um detalhe real.
- Responder os comentários na primeira hora ajuda (isso é com o dono; vale lembrar na resposta final).

## Nota de gancho (o nosso "preditor", de graça)
Antes de agendar, dê ao vídeo uma NOTA DE GANCHO de 0 a 100 olhando só os primeiros 2 segundos
(gere quadros em 0; 0,5; 1; 1,5; 2 s com node quadros.js e olhe com Read). Critérios iniciais, 0 a 20 pontos cada:
1. Movimento ou mudança já no primeiro quadro (nada de tela parada, logo ou fundo vazio abrindo).
2. Texto legível (≥ 48 px) que já diz do que se trata em até 1 s.
3. Promessa ou pergunta que só se resolve se a pessoa ficar (curiosidade aberta).
4. Algo concreto e específico: um número real, um jogo conhecido, um preço.
5. A primeira frase da narração (se houver) entra no assunto direto, sem "olá" nem apresentação.
Ajuste 14/12 (garra levou 80 e pulou 68,6%, igual aos vídeos sem nota): o critério 3 só passa de 10 se a promessa for um
DESAFIO para quem assiste (chutar, escolher, adivinhar antes de algo acontecer), como nos dois únicos vídeos abaixo de 50%
("só pode um", "só 100"); pergunta deixada para o fim não conta. O critério 1 perde metade se o 1º quadro for escuro ou quase
vazio (vira-noite, 81–85%). Pouca amostra ainda: rever quando houver 5 vídeos com nota e resultado.
Anote no caderno: nota de gancho, o critério mais fraco e o que você mudaria. Depois que o vídeo sair, compare com o real
(Instagram: % que pulou, IGRE30, e tempo médio, IGRE24). Quando a nota e o real discordarem, AJUSTE os critérios e os pesos
aqui nesta seção (com a data e o motivo). Com o tempo a régua fica calibrada para a NOSSA audiência.
