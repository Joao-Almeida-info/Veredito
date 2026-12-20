<p align="center">
  <a href="https://vereditogame.com.br"><img src=".github/assets/capa.jpg" alt="Veredito: resenhas de quem jogou, preço de quem procura" width="100%"></a>
</p>

<p align="center">
  <a href="https://vereditogame.com.br"><b>vereditogame.com.br</b></a> ·
  <a href="https://www.instagram.com/vereditogame_/">Instagram</a> ·
  <a href="https://www.youtube.com/channel/UCzjOd5TIzL3NadgkUxqPpvA">YouTube</a>
</p>

<p align="center">
  <img alt="No ar" src="https://img.shields.io/badge/status-no%20ar-35E07A?style=flat-square">
  <img alt="Jogos" src="https://img.shields.io/badge/jogos-6.600%2B-1F63E6?style=flat-square">
  <img alt="Idioma" src="https://img.shields.io/badge/feito%20em-portugu%C3%AAs-FFB020?style=flat-square">
  <img alt="App" src="https://img.shields.io/badge/instal%C3%A1vel-PWA-B98CFF?style=flat-square">
</p>

# Veredito

**A comunidade brasileira de jogos de PC.** Antes de comprar, leia o veredito: resenhas de quem jogou de verdade (com horas conferidas na Steam), uma nota que vira **raridade** e o preço em reais, com aviso quando o jogo da sua lista entra em promoção.

Aberto ao público desde **8 de dezembro de 2026**.

<p align="center"><img src=".github/assets/telas.jpg" alt="Telas do Veredito no celular: início, ranking, página do jogo, promoções e comunidade" width="100%"></p>

## O que dá para fazer

| | |
|---|---|
| 🃏 **Nota em raridade** | A % de quem recomenda o jogo na Steam vira Comum, Incomum, Raro, Épico ou Lendário. Jogo com poucas avaliações não fura o ranking. |
| ✍️ **Resenhas de quem jogou** | Cada resenha mostra as horas jogadas, conferidas na Steam. Dá para anexar um clipe do YouTube. |
| 💸 **Preço e promoção** | Preço da Steam e de outras lojas de PC em reais, o menor preço que o jogo já teve e faixas de preço (até R$ 10, R$ 20…). |
| 🔔 **Avisar quando baixar** | Salve na lista de desejos e receba notificação no celular (ou e-mail) quando o desconto aumentar. |
| 🖼️ **Imagens e trailers** | Capturas e vídeos de cada jogo direto na página, como numa loja de apps. |
| ❓ **Veredle** | Um jogo por dia: adivinhe pela capa borrada em 6 chances. |
| 🏆 **Tier list, duelos e quiz** | Monte e compartilhe sua tier list, vote nos duelos "só pode escolher um" e descubra o que jogar. |
| 💬 **Comunidade** | Tópicos de recomendação, dúvidas, promoções e debate, com moderação automática. |
| 🌈 **Perfil gamer** | Avatar, moldura, banner animado com arte de jogo, conquistas, seguidores e cartões para os stories. As 100 primeiras contas são **Fundadores**. |
| 🎁 **Retrospectiva** | No fim do ano, suas horas, seu top 5 e sua "idade gamer" em cartões para compartilhar. |

## Feito com

- **Site:** um único `index.html` em HTML, CSS e JavaScript puro (sem framework), instalável como app (PWA), com tema escuro e vidro.
- **Banco e contas:** [Supabase](https://supabase.com) (Postgres com RLS, Auth com e-mail, Google, Discord e Steam, Edge Functions, Storage e pg_cron).
- **Hospedagem:** Cloudflare Workers, com páginas prontas para buscadores e prévia de compartilhamento.
- **Dados:** Steam (preços, notas, horas, imagens e trailers) e IsThereAnyDeal (outras lojas).
- **E-mail e avisos:** Brevo e Web Push.
- **Redes:** reels gravados pela nossa própria fábrica de vídeos (`marca/reels-kit`, roda no GitHub Actions) com trilha própria, e agendados pelo Metricool.

## Equipe

Feito por **Equipe Veredito** · vereditoequipe@gmail.com

O código está aberto para leitura, mas **todos os direitos são reservados**: veja a [LICENSE](LICENSE). Achou uma falha de segurança? Escreva para o e-mail acima antes de divulgar.

---

## Documentação técnica

### O que tem aqui

| Arquivo | Para que serve |
|---|---|
| `index.html` | O site inteiro (um arquivo só). Fala com o Supabase para login, resenhas, tópicos, respostas, lista de desejos e alertas. |
| `banco.sql` | O esquema do banco (45 migrações), já aplicado no projeto Supabase `veredito`. Fica aqui como registro e para recriar o banco se precisar. |
| `sw.js`, `manifest.webmanifest`, `icon-*.png`, `badge-96.png` | O que faz o aviso aparecer no celular com o site fechado (service worker do push, nome e ícones do app). |
| `_redirects` | Faz cada endereço (`/jogo/hades`, `/ranking`...) entregar o `index.html`, manda `/resenhas` para `/` e esconde do público os arquivos que não são do site (`banco.sql`, `supabase/`, `README.md`). |
| `netlify/edge-functions/site.js` | Função do Netlify que, para cada endereço, escreve no `<head>` o título, a descrição, o endereço canônico e a prévia de compartilhamento (e um resumo em `<noscript>`), e gera o `/sitemap.xml` com os jogos do banco. Se falhar, a página sai normal. |
| `robots.txt`, `sitemap.xml`, `og.jpg`, `404.html` | Para os buscadores (o `sitemap.xml` do repositório é só o plano B), imagem de prévia 1200x630 e página de endereço inexistente. |
| `_headers` | Cabeçalhos de segurança e pedido para nunca guardar em cache o `sw.js` e o manifesto, para as atualizações chegarem na hora. |
| `functions/_middleware.js` | (Cloudflare Pages) Porteiro da prévia enquanto o site não abre ao público, e as mesmas páginas com título, prévia e sitemap que a função do Netlify monta (usa o mesmo `site.js`). |
| `functions/api/steam.js` | (Cloudflare Pages) Repassa `/api/steam` para a função `steam-login` do Supabase, para a Steam mostrar o nosso endereço. |
| `cloudflare/`, `wrangler.jsonc` | `build.sh` monta a pasta `dist/` só com os arquivos do site. No Cloudflare Workers (jeito atual), `wrangler.jsonc` liga essa pasta ao `cloudflare/worker.js`, que usa as mesmas Functions; `_routes.json` serve ao Cloudflare Pages. Não há `_redirects` no Cloudflare: o Worker entrega as páginas do app e redireciona `/resenhas`. |
| `supabase/functions/alertas/` | Código da função do Supabase (Edge Function `alertas`) que envia os e-mails e os avisos push. |
| `supabase/alerta-preco.sql` | Preço-alvo: colunas na lista de desejos, gatilhos que conferem o preço e o novo tipo de alerta (veja Preço-alvo). |
| `supabase/pendente-alertas.sql` | Três funções do banco que só podem ser coladas à mão no SQL Editor (veja Alertas por e-mail e push). |
| `.gitignore` | Impede que arquivos com chaves (`.env`) sejam enviados ao GitHub. |

### Como funciona

- **Visitante** lê tudo e pode montar a lista de desejos (guardada no próprio aparelho).
- **Quem tem conta** (e-mail + senha + nome de usuário) escreve resenhas, abre tópicos e responde. A lista de desejos e os alertas passam a acompanhar a conta em qualquer aparelho.
- Cada pessoa pode escrever **uma resenha por jogo**.
- Quando alguém responde ao tópico de outra pessoa, o banco cria um alerta para ela (aparece no sininho).
- As regras de acesso ficam no banco (RLS): ninguém altera o que é dos outros e visitante só lê.
- Cada pessoa pode **apagar as próprias** resenhas, tópicos e respostas (botão Excluir, com confirmação) e **excluir a conta** inteira em Minha conta.
- Qualquer pessoa com conta pode **denunciar** uma resenha, tópico ou resposta (botão Denunciar). A denúncia vai para a tabela `reports`.
- Há limite por hora para evitar abuso: 5 tópicos, 30 respostas, 10 resenhas e 20 denúncias por pessoa.
- Ao criar a conta é obrigatório aceitar os **Termos de Uso** e a **Política de Privacidade** (páginas `#termos` e `#privacidade`). A versão aceita e a data ficam gravadas no perfil, em colunas que só o dono do site enxerga.

### Endereços e buscadores

- **Endereços reais:** `/` (resenhas), `/ranking`, `/promocoes`, `/precos`, `/comunidade`, `/termos`, `/privacidade` e `/jogo/<id>` (por exemplo `/jogo/hades` ou `/jogo/app-1245620`). O app troca de página sem recarregar (`history.pushState`). Links antigos com `#` (`/#jogo-hades`) continuam funcionando e viram o endereço novo sozinhos. O link de "parar de receber e-mails" segue com `#`, de propósito.
- **O que o servidor escreve:** a função `netlify/edge-functions/site.js` pega o jogo no Supabase (só chave pública, sem login) e troca o `<title>`, o bloco entre `<!--SEO-HEAD-->` e `<!--/SEO-HEAD-->` e o marcador `<!--SEO-BODY-->` do `index.html`. Jogo que não existe ou está escondido responde **404** com `noindex`. Se o banco não responder em 2,5 s, o visitante recebe a página normal.
- **Textos das páginas fixas** (título e descrição) existem em dois lugares, que precisam ficar iguais: `PAGINAS` em `site.js` e `PAGE_META` no app (`build/rotas_patch.py`).
- **Sitemap:** `/sitemap.xml` é gerado na hora com todos os jogos visíveis (até 1000). Depois de abrir ao público, cadastre `https://vereditogame.com.br/sitemap.xml` no Google Search Console e no Bing Webmaster.
- **Abertura programada:** o site abre sozinho em 8/12/2026 às 00:00 (Brasília): a senha da prévia sai (`ABERTURA` em `functions/_middleware.js`) e os exemplos somem (`examples` no `index.html` compara com a mesma data). Para adiar, troque a data nos dois lugares.

### Entrar com Google, Discord e Steam

- **Google e Discord** usam o login social do Supabase (Authentication > Sign In / Providers). O endereço de retorno nos dois é `https://gtcvzpzerpzlengywrwf.supabase.co/auth/v1/callback`. O app do Google fica no Google Cloud (projeto Veredito, Google Auth Platform): enquanto estiver "Em teste", só os usuários de teste entram; na abertura, toque em **Publicar app**. O app do Discord fica em discord.com/developers.
- **Ligar contas** (Minha conta > Contas ligadas) exige "Allow manual linking" ligado no Supabase.
- **Steam** não tem login pronto no Supabase: a função `steam-login` (em `supabase/functions/steam-login`) faz o login OpenID 2.0 da Steam e o site a chama por `/api/steam` (redirecionamento no `_redirects`). Ela confere a resposta com a própria Steam, usa um estado assinado e um cookie técnico de 10 minutos, e entra na conta com um link mágico de uso único. Contas criadas só com a Steam têm e-mail provisório `<steamid>@steam.vereditogame.com.br` e não recebem alertas por e-mail (só no aparelho).
- Quem entra pela primeira vez por uma conta externa ganha um nome provisório (`jogador_...`) e precisa **completar o cadastro** (nome de usuário, 18 anos ou mais, Termos) antes de publicar. O banco barra a publicação com `cadastro_incompleto`.

### Métricas de visita (sem cookies)

- **O que conta:** cada vez que o site abre (acesso, aparelho celular ou computador, de qual site veio e a campanha do link), cada página e jogo aberto e cada clique que sai para uma loja. Tudo vira só um **contador por dia** na tabela `public.visit_stats`. Não guarda IP, identificador, conta nem o endereço completo, e não grava nada no aparelho.
- **Quando não conta:** com "Não rastrear" (DNT) ou Global Privacy Control ligados, em navegador automatizado e na tela de cancelar e-mails (que tem um código na URL).
- **Como medir uma divulgação:** use links com `?utm_source=nome` (ou `?origem=nome`), por exemplo `https://vereditogame.com.br/?utm_source=canal_do_fulano`. Só letras, números, `_`, `.` e `-`.
- **Onde ver:** no relatório semanal (`internal.revisao_semanal()`, chave `visitas_7_dias`) ou no SQL Editor: `select kind, key, sum(n) from public.visit_stats where day >= current_date - 6 group by 1, 2 order by 1, 3 desc;` (`visit` = acessos, `pv` = páginas, `game` = jogos, `ref` = origem, `src` = campanha, `disp` = aparelho, `out` = cliques para lojas).
- **Limites:** a função `public.track_visit` aceita só tipos e valores conhecidos e guarda no máximo 200 origens, campanhas e destinos diferentes por dia (o resto vai para `outros`). É uma contagem indicativa: qualquer pessoa pode chamá-la, então não serve para cobrar de ninguém.
- **Se um dia entrarem anúncios de terceiros:** isso muda a Política de Privacidade e exige aviso de cookies.

### Dados reais da Steam

- O banco busca sozinho (pg_cron, sem chave nem serviço de terceiros): **preços e promoções** na loja da Steam do Brasil, em reais, **a cada 3 horas**; e **avaliações positivas e negativas** pela API oficial de avaliações da Steam (todos os idiomas e todos os tipos de compra, como na página da loja), **uma vez por dia**. Tudo cai nas tabelas `game_steam` e `price_history`.
- A **nota** de cada jogo é a porcentagem de avaliações positivas da Steam dividida por 10, somada às resenhas escritas no site (com 800 mil avaliações da Steam, uma resenha nova pesa muito pouco; a página do jogo mostra a média das resenhas do Veredito à parte quando houver).
- A Steam **não informa quando a promoção termina**, por isso não há mais contagem de "dias para acabar". O selo e o filtro **Menor preço registrado** só aparecem depois de 30 dias de histórico.
- Jogos sem dados da Steam (Fortnite, Zelda: Tears of the Kingdom) ficam fora do catálogo. Epic, GOG, PlayStation, Xbox e Switch não têm preço por enquanto.
- Se o servidor não responde, o site mostra os últimos dados guardados no aparelho; sem nenhum dado guardado, aparece "Tentar de novo".
- Os 22 jogos fixos estão no `CATALOG` do `index.html`. Todos os outros vêm do banco (veja Catálogo automático).

### Catálogo automático

O catálogo cresce sozinho, sem ninguém mexer no código (migração 9, tabela `game_steam`).

Capas: todo dia, logo depois da busca de jogos novos, `internal.atualizar_capas(100)` pergunta à Steam (API IStoreBrowseService/GetItems, sem chave) qual é a capa vertical atual de cada jogo automático e troca o endereço se mudou (migração 20). O endereço antigo `library_600x900.jpg` às vezes guarda arte velha ou vazia.

- **Busca diária** (pg_cron `veredito-novos-jogos`, 07:10 UTC): junta a lista dos **mais jogados agora** com a dos **mais vendidos da semana no Brasil** (APIs públicas da Steam, sem chave), pega os mais bem colocados que ainda não estão no catálogo e confere cada um na loja. Entram até **10 jogos novos por dia**, até um total de **150** jogos.
- **O que é aceito:** só tipo "jogo" (fora DLC, trilha sonora, ferramenta e mod), já lançado, com preço no Brasil (ou gratuito), com pelo menos **500 avaliações** e sem conteúdo sexual explícito (descritores da Steam 3 e 4). Programas que a Steam chama de jogo (gêneros de software, como Wallpaper Engine e OBS) também ficam de fora. O que foi recusado vai para `internal.steam_rejected`, com o motivo, e só é conferido de novo depois de alguns dias (ou nunca, no caso de DLC, mod, programa e conteúdo adulto).
- **O que cada jogo traz:** nome, estúdio, ano, até 2 gêneros (em português), preço, avaliações e **capa**. A capa é a vertical da Steam (`library_600x900`) quando existe; se não, a imagem de cabeçalho da loja. As imagens são carregadas direto dos servidores da Steam (sem copiar para cá); se uma imagem falhar, o site mostra a capa gerada com as iniciais.
- **Faixa etária:** cada jogo traz a **classificação indicativa do Brasil** que a Steam informa (`ratings.dejus`: L, 6, 10, 12, 14, 16 ou 18, mais os motivos, como "violência" ou "nudez parcial"), guardada em `age_rating` e `age_notes` (migração 11). Ela é preenchida quando o jogo entra e atualizada pela conferência diária. O site mostra um selo colorido no Ranking, nas Promoções e na página do jogo, e tem o filtro **Idade** no Ranking e nas Promoções (jogo sem faixa informada some quando o filtro está ligado). É a faixa que a Steam informa, não a consulta direta ao Ministério da Justiça; os Termos avisam disso. Para corrigir uma faixa à mão: `update public.game_steam set age_rating = '16' where game_id = 'app-123456';`.
- **Atualização:** a cada hora o banco confere os **60 jogos com preço mais antigo** (`veredito-precos`, minuto 5) e os **40 com avaliações mais antigas** (`veredito-avaliacoes`, minuto 35), em rodízio. Com 150 jogos, cada preço é conferido a cada ~2,5 horas e cada avaliação a cada ~4 horas.
- **Listas longas:** Ranking, Promoções e Faixas de preço mostram 30 jogos por vez, com o botão "Ver mais jogos".
- **Esconder um jogo** (some do site para o público): `update public.game_steam set hidden = true where game_id = 'app-123456';` (o id é `app-` mais o número da Steam). Ele continua na tabela, por isso não volta a ser adicionado.
- **Pausar a busca de jogos novos:** `select cron.alter_job((select jobid from cron.job where jobname = 'veredito-novos-jogos'), active := false);`. Para mudar o limite de jogos ou de novos por dia, ajuste os números em `internal.discover_steam_games(p_max_new, p_cap, p_max_try)` (o cron chama com os valores padrão 10, 150 e 25).
- **Ver o que aconteceu na última busca:** `select value from internal.config where key = 'ultima_busca';`
- **Rodar a busca agora:** `select internal.discover_steam_games(10, 150, 12);` no SQL Editor (cada chamada leva cerca de 30 a 60 segundos).

### Monitoramento

Duas camadas cuidam para não aparecer conteúdo inadequado nem coisa quebrada (migração 10):

- **Automática, no banco.** Todo dia (pg_cron `veredito-conferir-conteudo`, 07:25 UTC) o banco reconfere na Steam o conteúdo de 40 jogos do catálogo, os conferidos há mais tempo primeiro (todos passam por isso pelo menos a cada ~4 dias). Se um jogo automático passar a ter conteúdo sexual explícito (descritores 3 e 4 da Steam, gêneros Sexual Content e Nudity) ou deixar de ser jogo, ele é **escondido sozinho** e anotado em `internal.moderation_log`. Jogo fixo (os 22 do `CATALOG`) só é anotado para você revisar. A busca de jogos novos usa a mesma regra para recusar na entrada. Jogos com classificação comum de maturidade (violência, "alguma nudez", como Witcher 3 ou Baldur's Gate 3) continuam permitidos e aparecem com o selo da faixa etária (16 ou 18).
- **Revisão semanal feita pelo Claude** (tarefa agendada "Revisão semanal do Veredito", domingo 09:43, horário da Bahia). Ela roda `select internal.revisao_semanal();`, que junta num JSON: saúde dos agendamentos, alertas, jogos novos e escondidos, denúncias e tudo o que a comunidade publicou nos últimos 7 dias. O Claude avalia, esconde sozinho só jogo claramente inadequado e manda um resumo curto por notificação no celular. Resenhas, tópicos, respostas e contas **nunca** são apagados por ele: se achar algo, ele lista o caso e o comando SQL pronto para você decidir.
- Para pausar a tarefa semanal, use a lista de tarefas agendadas do Claude. Para ver o que o monitoramento fez: `select * from internal.moderation_log order by quando desc;`.
- **Votos 👍/👎, conquistas e molduras (Migrações 18 e 19).** "Essa resenha ajudou?": útil ou não útil, os dois totais públicos (`reviews.uteis` e `reviews.nao_uteis`); dá para trocar de lado. Só os 👍 contam para conquistas e molduras. O voto fica na conta (`public.review_votes`, um por pessoa e resenha, nunca na própria, até 60 por hora) e o total fica em `reviews.uteis`. Conquistas: Primeira resenha (1), Crítico (10 resenhas), Cem votos úteis (100), Caçador de promoções (5 avisos de promoção) e Conversador (10 respostas). Molduras do avatar: Rara 25, Épica 100 e Lendária 500 votos úteis. Só contam votos de outras pessoas cuja conta tinha pelo menos 7 dias na hora do voto. Conquista ganha fica guardada em `internal.conquistas`. Se descobrir trapaça (contas combinadas votando), retire com `delete from internal.conquistas where user_id = '...' and codigo = 'moldura_lendaria';` (se a moldura estiver em uso, o perfil volta para "sem moldura" sozinho).
- Jogo escondido por engano: `update public.game_steam set hidden = false where game_id = 'app-123456';`. A conferência diária o esconde de novo se ele realmente violar a regra.

### Preço-alvo ("Avisar no meu preço")

Na página de um jogo, a pessoa escolhe "me avise quando custar até R$ X" (com sugestões: menor preço já visto, −25% e −50%). O jogo entra na lista de desejos e o valor fica em `wishlist.alvo_cents`.

- O banco confere sozinho sempre que um preço muda: Steam (`game_steam`), outras lojas de PC (`game_store_prices`, as mesmas da tabela "Onde comprar", conferidas nos últimos 7 dias) e lojas dos consoles (`console_prices`). Quem fez isso: os gatilhos `alvo_steam`, `alvo_lojas` e `alvo_consoles`, que chamam `internal.checar_alvos`.
- Quando o menor preço chega no alvo, entra um alerta `alvo` na fila (sininho, e-mail e push). Avisa de novo só se baixar mais ainda, ou se subir acima do alvo e voltar. Quem tem alvo num jogo não recebe o aviso de "qualquer promoção" desse jogo.
- Sem conta, o alvo fica só no aparelho e aparece só no sininho do site.
- Para instalar: cole `supabase/alerta-preco.sql` no SQL Editor e rode (pode rodar de novo). O fim do arquivo explica como desfazer. O site funciona igual com ou sem esse arquivo aplicado; sem ele, o preço escolhido fica só no aparelho.

### Alertas por e-mail e push

Além do sininho dentro do site, cada pessoa pode ligar, em **Alertas > Receber fora do site**, o **e-mail** e/ou o **push neste aparelho**. Os avisos são: promoção nos jogos da lista de desejos (só quando o desconto sobe), **preço-alvo** (o jogo chegou no preço que a pessoa escolheu), nova resenha de um jogo da lista e resposta a um tópico seu. As mesmas preferências (promoções, meu preço, respostas, resenhas) valem para o sininho, o e-mail e o push. O e-mail começa **desligado** e só é enviado para endereço confirmado; todo e-mail tem o link "Parar de receber".

Como funciona:

- Gatilhos no banco colocam o aviso numa fila (`internal.alert_queue`), sem repetir o mesmo aviso.
- A cada 5 minutos o `pg_cron` chama `internal.dispatch_alerts()`, que chama a função `alertas` do Supabase (Edge Function, código em `supabase/functions/alertas/`), com um segredo que só existe no banco e na função.
- A função manda o push (Web Push com chaves VAPID, criadas por ela mesma na primeira vez e guardadas só no banco) e **um e-mail por pessoa** com tudo que estiver pendente, pelo **Brevo** (SMTP na porta 465, remetente `alertas@vereditogame.com.br`) ou, enquanto o Brevo não estiver configurado, pelo Gmail (SMTP na porta 465), no máximo um a cada 30 minutos por pessoa.
- Se o servidor de e-mail recusar o login ou ficar fora do ar, a função espera 1 hora antes de tentar de novo, sem perder os avisos (eles valem por 3 dias).
- No iPhone o push só funciona com o site instalado na tela inicial (Compartilhar > Adicionar à Tela de Início).

Configuração (uma vez só):

1. E-mail de envio. Nunca coloque senhas ou chaves no repositório; elas ficam em **Edge Functions > Secrets**, no Supabase.
   - **Brevo (recomendado, remetente no domínio do site):** no Brevo, autentique o domínio `vereditogame.com.br` (registros TXT `brevo-code`, DKIM `brevo1._domainkey` e `brevo2._domainkey`, no DNS), crie o remetente `alertas@vereditogame.com.br` e gere uma **chave SMTP**. Guarde `BREVO_SMTP_LOGIN` (o login mostrado na página SMTP do Brevo) e `BREVO_SMTP_KEY` (a chave). Para usar outro remetente, defina também `MAIL_FROM`.
   - **E-mails de conta** (confirmação e recuperação de senha) também saem pelo Brevo: Supabase > Authentication > Emails > SMTP Settings, com host `smtp-relay.brevo.com`, porta `587`, o mesmo login e a mesma chave SMTP, remetente `alertas@vereditogame.com.br`.
   - **Receber e-mails no domínio:** mensagens para qualquer endereço `@vereditogame.com.br` são encaminhadas ao Gmail da equipe pelo Forward Email (registros MX `mx1/mx2.forwardemail.net` e TXT `forward-email=vereditoequipe@gmail.com` no Registro.br). Foi assim que o remetente `alertas@` foi verificado no Brevo.
   - No Brevo, o rastreamento de aberturas e cliques fica desligado (Configurações > Contatos > consentimento de rastreamento por contato: ativado, e "consentimento desconhecido" = Não).
   - **Gmail (reserva):** no Gmail da equipe, crie uma **senha de app** (exige verificação em duas etapas) e guarde com o nome `GMAIL_APP_PASSWORD`. É usada só quando `BREVO_SMTP_LOGIN` e `BREVO_SMTP_KEY` não existem.
2. Publique a função `alertas` com **verify_jwt desligado** (ela mesma confere o segredo ou o token do link).
3. Cole `supabase/pendente-alertas.sql` no SQL Editor e rode.
4. Para conferir: entre no site, abra o sininho, ligue "Neste aparelho" e use "Enviar um aviso de teste". Para olhar o que aconteceu: `select kind, title, done, tries, mail_fail from internal.alert_queue order by created_at desc limit 20;`

Pontos de atenção: o Gmail grátis limita cerca de 500 e-mails por dia e o plano grátis do Brevo, cerca de 300 por dia. As respostas aos e-mails dos alertas vão para `vereditoequipe@gmail.com` (cabeçalho Reply-To). O remetente do Gmail (reserva) é o `GMAIL_USER` (padrão `vereditoequipe@gmail.com`).

### Horas jogadas na Steam

- Quem tem a Steam ligada à conta (e "Detalhes dos jogos" público na Steam) tem a biblioteca lida pela função `steam-jogos` (Steam Web API, segredo `STEAM_API_KEY`). A Steam é consultada no máximo a cada 30 minutos por pessoa, e o site só pede de novo depois de 6 horas.
- Guardamos só os jogos do catálogo e os minutos jogados (`internal.steam_horas`). Ao publicar, o banco preenche `reviews.horas_steam` (o que vier do navegador é ignorado) e usa esse valor como horas da resenha. A resenha mostra o selo "Jogou X h ✓"; sem Steam, as horas aparecem como "(informado)".
- No Início, quem entrou vê "Você jogou. Que tal resenhar?" com os jogos mais jogados, o aviso de perfil privado ou o convite para ligar a Steam.
- Desligar a Steam apaga as horas guardadas e o selo das resenhas (gatilho em `internal.steam_links`).

### Moderação, foto de perfil e suspensões

- **Filtro automático (Sightengine, plano grátis: 2.000 análises por mês, até 500 por dia):** antes de publicar, o site chama `conferir_texto`, e o banco manda o texto ao modo "ml" da Sightengine. Recusa conteúdo sexual (nota 0,8 ou mais) e discriminação (0,7 ou mais). Palavrão comum passa. Um gatilho (`zz_moderar`) confere de novo quem tentar publicar sem passar pelo site. A frase do perfil passa pelo mesmo filtro. Se a Sightengine cair, o texto passa e fica anotado em `internal.moderacao_log`.
- **Foto de perfil:** o navegador reduz para 256×256 em JPEG e manda para a função `avatar`, que confere na Sightengine (nudez, violência explícita e símbolos de ódio) e só então guarda no bucket público `avatares`. Foto recusada nunca é guardada. Até 10 envios por dia.
- **Chaves:** `SIGHTENGINE_USER` e `SIGHTENGINE_SECRET` ficam nos segredos das Edge Functions. A função `avatar` copia as duas para o Vault do banco (`sightengine_user`, `sightengine_secret`), que é de onde o filtro de texto lê. Trocou as chaves? Abra `https://gtcvzpzerpzlengywrwf.supabase.co/functions/v1/avatar` uma vez para copiar de novo. A função `diagnostico` diz só se as chaves existem e funcionam (`?testar=1`), nunca o valor.
- **Escada de punição:** cada recusa fica em `internal.recusas`. 1ª = aviso; 2ª em 30 dias = 7 dias de suspensão; 3ª em 180 dias = permanente. A suspensão (`internal.suspensoes`) pega a conta, o e-mail, a Steam ligada e os aparelhos (identificador aleatório que o navegador manda no cabeçalho `x-veredito-aparelho`), tudo em hash com sal do Vault. O IP (hash) só trava contas novas por 6 horas. Apagar a conta não apaga a suspensão.
- **Comandos (SQL Editor):**
  - confirmar uma denúncia (conta como recusa): `select internal.punir((select id from public.profiles where username = 'NOME'), 'denuncia', 'Denúncia confirmada: motivo');`
  - tirar uma suspensão: `update internal.suspensoes set revogada = true where username = 'NOME';`
  - apagar a foto de alguém: `select public.foto_remover((select id from public.profiles where username = 'NOME'));` (o arquivo fica no bucket; apague em Storage › avatares se quiser)
  - ver o que o filtro fez: `select * from internal.moderacao_log order by em desc limit 50;`
- **Limpeza (LGPD):** todo dia às 07:40 UTC (`veredito-limpar-moderacao`) somem aparelhos e IPs sem uso há 180 dias, o IP das suspensões depois de 1 dia e o log com mais de 1 ano.

### Publicar

1. Suba estes arquivos na raiz de um repositório do GitHub.
2. **Cloudflare Workers (atual):** Worker ligado a este repositório, comando de build `cloudflare/build.sh`, comando de deploy `npx wrangler deploy` (lê o `wrangler.jsonc`). Em Configurações > Variáveis e segredos do Worker, crie o **segredo** `PREVIA_SENHA` (8 caracteres ou mais). (No Cloudflare Pages vale o mesmo, com pasta de saída `dist`.) enquanto `SITE_ABERTO` não for `sim`, só quem digita essa senha vê o site (os outros veem a página "em breve", fora dos buscadores). No dia da abertura, crie `SITE_ABERTO` = `sim` e publique de novo. O domínio próprio exige que o DNS do domínio esteja no Cloudflare; os registros de e-mail (MX, TXT e os CNAME do Brevo) ficam como "somente DNS" (nuvem cinza).
   **Netlify (anterior):** não há etapa de build: comando vazio e pasta de publicação na raiz (usa `_redirects` e `netlify/` da raiz).
3. No painel do Supabase, em **Authentication > URL Configuration**, coloque o endereço do site em **Site URL** e também em **Redirect URLs**. O endereço atual é `https://vereditogame.com.br` (o antigo `vereditogame.netlify.app` redireciona para ele). Os links dos e-mails de alerta usam o `site_url` da tabela `internal.config`; se o endereço mudar, atualize também lá: `update internal.config set value = 'https://novo-endereco' where key = 'site_url';` Sem isso, os links de confirmar e-mail e de recuperar senha não voltam para o site certo.
4. Em **Authentication**, confira se a confirmação de e-mail está ligada (recomendado).

### Antes de abrir ao público

- **Idade mínima: 18 anos para criar conta** (decisão de 21/11/2026, Migração 21). Ler o site é livre para qualquer idade. O ECA Digital (Lei 15.211/2025) está em vigor desde 17/03/2026; antes de aceitar contas de 14 a 17 anos, peça a avaliação de um advogado (verificação de idade, supervisão dos pais, conquistas e avisos).

- **E-mail de confirmação de conta:** o envio padrão do Supabase tem limite baixo de mensagens por hora. Para abrir ao público, configure um serviço de e-mail próprio (SMTP) em Authentication.
- **Moderação:** as denúncias chegam na tabela `reports` (Table Editor do Supabase). No fim do `banco.sql` há uma consulta que mostra cada denúncia junto com o texto denunciado, e o comando para apagar a publicação.
- **Termos e privacidade:** os textos estão no site, em linguagem simples, mas são um ponto de partida: peça a revisão de um advogado antes de divulgar. Preencha `owner` (nome do responsável) e `contact` (e-mail) no começo do script do `index.html`; enquanto estiverem vazios, os textos mostram um aviso amarelo de "preencher". Se mudar os textos, troque `termsVersion` e `termsDate`.
- **Dados de exemplo:** só as resenhas e tópicos marcados como "exemplo" são inventados. Para esconder os exemplos, troque `examples:true` por `examples:false` no começo do script do `index.html` (isso também tira a primeira frase do aviso no topo e do item 5 dos Termos). Preços e notas dos jogos já são reais, da Steam.

### Segurança

- A chave que está no `index.html` é a chave **pública** (`sb_publishable_...`) do Supabase. Ela foi feita para ficar no site.
- **Nunca** coloque no repositório uma chave `secret`, `service_role` ou a senha do banco.
