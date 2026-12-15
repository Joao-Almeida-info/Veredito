-- Veredito: esquema do banco (Supabase / Postgres).
-- JÁ FOI APLICADO no projeto "veredito" (migrações 1 a 11 abaixo). Este arquivo é o registro; só rode de novo em um projeto vazio.
-- Migração 1: tabelas, regras de acesso e gatilhos. Migração 2: excluir conta, denúncias e limite de publicações. Migração 3: aceite dos termos.
-- Migrações 4 a 7: preços e avaliações reais da Steam (as 4 e 5 foram reescritas a partir do que está no banco, com o mesmo efeito).
-- Migração 8: alertas por e-mail e push (fila, aparelhos, gatilhos, envio agendado). Foi aplicada em partes pelo executor de SQL; só `remove_push_subscription`, o trecho de limpeza de `alert_report` e o de `dispatch_alerts` ficaram para `supabase/pendente-alertas.sql`.
-- Migração 9: catálogo automático (jogos populares da Steam entram sozinhos, com capa, estúdio, ano e gêneros; sincronização de preços e avaliações em lotes).
-- Migração 10: monitoramento (conferência diária do conteúdo dos jogos, registro do que foi escondido e relatório da revisão semanal).
-- Migração 11: faixa etária (classificação indicativa do Brasil, informada pela Steam) em cada jogo; preenchida na entrada e na conferência diária.

-- ===== Tabelas =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);
create unique index profiles_username_lower_key on public.profiles (lower(username));

create table public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  lidos text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint lidos_max check (cardinality(lidos) <= 300)
);

create table public.wishlist (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 40),
  platform text not null check (char_length(platform) between 1 and 20),
  rating numeric(3,1) not null check (rating between 0 and 10),
  recommend boolean not null,
  hours integer not null default 0 check (hours between 0 and 20000),
  title text not null check (char_length(title) between 4 and 80),
  body text not null check (char_length(body) between 60 and 2000),
  pros text[] not null default '{}' check (cardinality(pros) <= 5 and char_length(array_to_string(pros, '|')) <= 204),
  cons text[] not null default '{}' check (cardinality(cons) <= 5 and char_length(array_to_string(cons, '|')) <= 204),
  created_at timestamptz not null default now(),
  unique (user_id, game_id)
);
create index reviews_game_idx on public.reviews (game_id, created_at desc);

create table public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  title text not null check (char_length(title) between 6 and 100),
  body text not null check (char_length(body) between 10 and 1500),
  created_at timestamptz not null default now()
);
create index threads_user_idx on public.threads (user_id);
create index threads_created_idx on public.threads (created_at desc);

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 1500),
  created_at timestamptz not null default now()
);
create index replies_thread_idx on public.replies (thread_id, created_at);
create index replies_user_idx on public.replies (user_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('reply')),
  thread_id uuid not null references public.threads(id) on delete cascade,
  reply_id uuid not null references public.replies(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_actor_idx on public.notifications (actor_id);
create index notifications_thread_idx on public.notifications (thread_id);
create index notifications_reply_idx on public.notifications (reply_id);

-- ===== Funções e gatilhos =====
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', ''));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.notify_thread_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  select user_id into owner from public.threads where id = new.thread_id;
  if owner is not null and owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, thread_id, reply_id)
    values (owner, new.user_id, 'reply', new.thread_id, new.id);
  end if;
  return new;
end $$;
revoke execute on function public.notify_thread_owner() from public, anon, authenticated;
create trigger on_reply_created after insert on public.replies
  for each row execute function public.notify_thread_owner();

create or replace function public.username_available(u text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(u));
$$;
revoke execute on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ===== Permissões de tabela (explícitas) =====
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.reviews, public.threads, public.replies to anon, authenticated;
grant insert, delete on public.reviews, public.threads, public.replies to authenticated;
grant select, insert, delete on public.wishlist to authenticated;
grant select, insert on public.user_settings to authenticated;
grant update (prefs, lidos, updated_at) on public.user_settings to authenticated;
grant select on public.notifications to authenticated;

-- ===== Segurança por linha (RLS) =====
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.wishlist enable row level security;
alter table public.reviews enable row level security;
alter table public.threads enable row level security;
alter table public.replies enable row level security;
alter table public.notifications enable row level security;

create policy profiles_select on public.profiles for select to anon, authenticated using (true);

create policy settings_select on public.user_settings for select to authenticated using (user_id = (select auth.uid()));
create policy settings_insert on public.user_settings for insert to authenticated with check (user_id = (select auth.uid()));
create policy settings_update on public.user_settings for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy wishlist_select on public.wishlist for select to authenticated using (user_id = (select auth.uid()));
create policy wishlist_insert on public.wishlist for insert to authenticated with check (user_id = (select auth.uid()));
create policy wishlist_delete on public.wishlist for delete to authenticated using (user_id = (select auth.uid()));

create policy reviews_select on public.reviews for select to anon, authenticated using (true);
create policy reviews_insert on public.reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy reviews_delete on public.reviews for delete to authenticated using (user_id = (select auth.uid()));

create policy threads_select on public.threads for select to anon, authenticated using (true);
create policy threads_insert on public.threads for insert to authenticated with check (user_id = (select auth.uid()));
create policy threads_delete on public.threads for delete to authenticated using (user_id = (select auth.uid()));

create policy replies_select on public.replies for select to anon, authenticated using (true);
create policy replies_insert on public.replies for insert to authenticated with check (user_id = (select auth.uid()));
create policy replies_delete on public.replies for delete to authenticated using (user_id = (select auth.uid()));

create policy notifications_select on public.notifications for select to authenticated using (user_id = (select auth.uid()));


-- =====================================================================
-- Migração 2: excluir a própria conta, denúncias e limite de publicações por hora
-- =====================================================================

-- A pessoa logada apaga a própria conta (e, em cascata, perfil, resenhas, tópicos, respostas, lista e alertas)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Denúncias: quem denuncia só enxerga as próprias; quem cuida do site lê tudo pelo Table Editor
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('review','thread','reply')),
  target_id uuid not null,
  reason text not null check (reason in ('ofensivo','spam','spoiler','outro')),
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (reporter_id, kind, target_id)
);
create index reports_target_idx on public.reports (kind, target_id);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant select, insert on public.reports to authenticated;
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy reports_select on public.reports for select to authenticated using (reporter_id = (select auth.uid()));

-- Limite por hora: 5 tópicos, 30 respostas, 10 resenhas e 20 denúncias por pessoa
create or replace function public.enforce_post_limit()
returns trigger language plpgsql set search_path = '' as $$
declare
  uid uuid;
  n int;
  lim int;
begin
  uid := coalesce((to_jsonb(new)->>'user_id')::uuid, (to_jsonb(new)->>'reporter_id')::uuid);
  lim := case tg_table_name when 'threads' then 5 when 'replies' then 30 when 'reviews' then 10 else 20 end;
  execute format(
    'select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 hour''',
    tg_table_name,
    case when tg_table_name = 'reports' then 'reporter_id' else 'user_id' end
  ) into n using uid;
  if n >= lim then
    raise exception 'limite_de_postagens' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger threads_limit before insert on public.threads for each row execute function public.enforce_post_limit();
create trigger replies_limit before insert on public.replies for each row execute function public.enforce_post_limit();
create trigger reviews_limit before insert on public.reviews for each row execute function public.enforce_post_limit();
create trigger reports_limit before insert on public.reports for each row execute function public.enforce_post_limit();


-- =====================================================================
-- Migração 3: registro do aceite dos Termos de Uso e da Política de Privacidade
-- =====================================================================

alter table public.profiles
  add column terms_version text,
  add column terms_accepted_at timestamptz;

-- A versão vem do site (metadado do cadastro); a data e hora são gravadas pelo servidor
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  tv text := nullif(new.raw_user_meta_data->>'terms_version', '');
begin
  insert into public.profiles (id, username, terms_version, terms_accepted_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', ''),
    tv,
    case when tv is null then null else now() end
  );
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;

-- O público só enxerga id, nome de usuário e data de criação do perfil (o aceite dos termos fica privado)
revoke select on public.profiles from anon, authenticated;
grant select (id, username, created_at) on public.profiles to anon, authenticated;


-- =====================================================================
-- Migração 4: extensões para buscar dados na internet (http) e agendar tarefas (pg_cron)
-- =====================================================================
create schema if not exists internal;   -- funções internas: não ficam expostas pela API do Supabase
revoke all on schema internal from public, anon, authenticated;
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;


-- =====================================================================
-- Migração 5: dados reais da Steam (preço em centavos de real, avaliações positivas e negativas)
-- =====================================================================
create table public.game_steam (
  game_id            text primary key check (char_length(game_id) between 1 and 40),  -- mesmo id do jogo no site
  appid              integer not null unique,                                          -- número do jogo na Steam
  name               text,
  is_free            boolean,
  currency           text,
  price_initial      integer check (price_initial >= 0),
  price_final        integer check (price_final >= 0),
  discount_percent   integer check (discount_percent between 0 and 100),
  positive           integer check (positive >= 0),
  negative           integer check (negative >= 0),
  prices_checked_at  timestamptz,
  reviews_checked_at timestamptz,
  last_error         text
);
create table public.price_history (
  game_id          text not null references public.game_steam (game_id) on delete cascade,
  observed_on      date not null,   -- um registro por dia (fuso America/Bahia)
  price_initial    integer not null check (price_initial >= 0),
  price_final      integer not null check (price_final >= 0),
  discount_percent integer not null check (discount_percent between 0 and 100),
  primary key (game_id, observed_on)
);
alter table public.game_steam enable row level security;
alter table public.price_history enable row level security;
create policy game_steam_select on public.game_steam for select to anon, authenticated using (true);
create policy price_history_select on public.price_history for select to anon, authenticated using (true);
revoke all on public.game_steam, public.price_history from anon, authenticated;
grant select on public.game_steam, public.price_history to anon, authenticated;   -- só leitura para o público

-- Os 22 jogos acompanhados (id do site, número na Steam)
insert into public.game_steam (game_id, appid) values
  ('balatro',2379780),('bg3',1086940),('celeste',504230),('cp',1091500),('cs2',730),('disco',632470),
  ('dota2',570),('elden',1245620),('fh5',1551360),('gow',1593500),('hades',1145360),('hollow',367520),
  ('lethal',1966720),('portal2',620),('rdr2',1174180),('stardew',413150),('sts',646570),('terraria',105600),
  ('undertale',391540),('vs',1794680),('w3',292030),('warframe',230410)
on conflict do nothing;

create or replace function internal.http_json(url text, ua text default 'Mozilla/5.0 (compatible; VereditoBot/1.0; +mailto:vereditoequipe@gmail.com)')
returns jsonb language plpgsql set search_path = '' as $$
declare r extensions.http_response;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '20');
  r := extensions.http(('GET', url, array[extensions.http_header('User-Agent', ua)], null, null)::extensions.http_request);
  if r.status <> 200 then return jsonb_build_object('_erro', 'http ' || r.status); end if;
  begin
    return r.content::jsonb;
  exception when others then
    return jsonb_build_object('_erro', 'resposta não é JSON');
  end;
exception when others then
  return jsonb_build_object('_erro', left(sqlerrm, 150));
end $$;

-- Preços: pergunta à Steam (loja do Brasil, em reais) e guarda o preço de hoje no histórico
create or replace function internal.sync_steam_prices()
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; x jsonb; po jsonb;
  fr boolean; ini int; fin int; pct int;
  ok int := 0; bad int := 0;
  hoje date := (now() at time zone 'America/Bahia')::date;
begin
  for g in select game_id, appid from public.game_steam order by game_id loop
    j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || g.appid || '&cc=br&l=brazilian&filters=price_overview,basic');
    if j ? '_erro' then
      update public.game_steam set last_error = 'preço: ' || (j->>'_erro') where game_id = g.game_id;
      bad := bad + 1; perform pg_sleep(0.4); continue;
    end if;
    x := j -> (g.appid::text);
    if x is null or coalesce(x->>'success', 'false') <> 'true' then
      update public.game_steam set last_error = 'preço: a Steam não devolveu dados' where game_id = g.game_id;
      bad := bad + 1; perform pg_sleep(0.4); continue;
    end if;
    fr := coalesce((x #>> '{data,is_free}')::boolean, false);
    po := x #> '{data,price_overview}';
    if fr then
      ini := 0; fin := 0; pct := 0;
    elsif po is not null and jsonb_typeof(po) = 'object' then
      ini := (po->>'initial')::int; fin := (po->>'final')::int; pct := coalesce((po->>'discount_percent')::int, 0);
    else
      ini := null; fin := null; pct := null;
    end if;
    update public.game_steam set
      name = coalesce(x #>> '{data,name}', name),
      is_free = fr,
      currency = 'BRL',
      price_initial = ini, price_final = fin, discount_percent = pct,
      prices_checked_at = now(), last_error = null
    where game_id = g.game_id;
    if fin is not null then
      insert into public.price_history (game_id, observed_on, price_initial, price_final, discount_percent)
      values (g.game_id, hoje, ini, fin, pct)
      on conflict (game_id, observed_on) do update
        set price_initial = excluded.price_initial, price_final = excluded.price_final, discount_percent = excluded.discount_percent;
    end if;
    ok := ok + 1;
    perform pg_sleep(0.4);
  end loop;
  return ok || ' ok, ' || bad || ' com erro';
end $$;

-- Avaliações positivas e negativas: versão inicial, pelo SteamSpy (substituída pela API oficial da Steam na migração 7)
create or replace function internal.sync_steam_reviews()
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; ok int := 0; bad int := 0;
begin
  for g in select game_id, appid from public.game_steam order by game_id loop
    j := internal.http_json('https://steamspy.com/api.php?request=appdetails&appid=' || g.appid);
    if j ? '_erro' or j->>'positive' is null or j->>'negative' is null then
      update public.game_steam set last_error = 'avaliações: ' || coalesce(j->>'_erro', 'sem dados') where game_id = g.game_id;
      bad := bad + 1;
    else
      update public.game_steam set
        positive = (j->>'positive')::int, negative = (j->>'negative')::int,
        reviews_checked_at = now(), last_error = null
      where game_id = g.game_id;
      ok := ok + 1;
    end if;
    perform pg_sleep(1.2);
  end loop;
  return ok || ' ok, ' || bad || ' com erro';
end $$;

revoke all on function internal.http_json(text, text), internal.sync_steam_prices(), internal.sync_steam_reviews() from public, anon, authenticated;

-- Agenda: preços a cada 3 horas, avaliações todo dia às 06:30 (UTC)
select cron.schedule('veredito-precos',     '0 */3 * * *', $$select internal.sync_steam_prices()$$);
select cron.schedule('veredito-avaliacoes', '30 6 * * *',  $$select internal.sync_steam_reviews()$$);


-- =====================================================================
-- Migração 6: resumo do histórico de preços (menor preço registrado e há quantos dias o jogo é acompanhado)
-- =====================================================================
create view public.game_price_stats with (security_invoker = true) as
select game_id,
       min(price_final) as lowest_final,
       count(*)::int as days
from public.price_history
group by game_id;
revoke all on public.game_price_stats from anon, authenticated;
grant select on public.game_price_stats to anon, authenticated;


-- =====================================================================
-- Migração 7: avaliações pela API oficial da Steam (IUserReviewsService), sem chave, no lugar do SteamSpy
-- =====================================================================
-- Por padrão a API oficial conta só avaliações em inglês e de quem comprou na Steam.
-- Para bater com o número da loja: languages = ["all"] e purchase_type = 1 (todas as compras).
create or replace function internal.sync_steam_reviews()
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; qs jsonb; ok int := 0; bad int := 0;
begin
  for g in select game_id, appid from public.game_steam order by game_id loop
    j := internal.http_json('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=%7B%22appid%22%3A' || g.appid || '%2C%22num_per_page%22%3A1%2C%22languages%22%3A%5B%22all%22%5D%2C%22purchase_type%22%3A1%7D');
    qs := j #> '{response,query_summary}';
    if j ? '_erro' or qs is null or qs->>'total_positive' is null or qs->>'total_negative' is null then
      update public.game_steam set last_error = 'avaliações: ' || coalesce(j->>'_erro', 'sem dados') where game_id = g.game_id;
      bad := bad + 1;
    else
      update public.game_steam set
        positive = (qs->>'total_positive')::int, negative = (qs->>'total_negative')::int,
        reviews_checked_at = now(), last_error = null
      where game_id = g.game_id;
      ok := ok + 1;
    end if;
    perform pg_sleep(1.0);   -- o limite sem chave é menor: uma chamada por segundo
  end loop;
  return ok || ' ok, ' || bad || ' com erro';
end $$;
revoke all on function internal.sync_steam_reviews() from public, anon, authenticated;


-- =====================================================================
-- Migração 8: alertas por e-mail e push (fila, aparelhos, gatilhos, envio agendado)

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------- configuração interna (nunca exposta pela API)
create table if not exists internal.config (
  key   text primary key,
  value text not null
);
alter table internal.config enable row level security;
revoke all on internal.config from public, anon, authenticated;

insert into internal.config (key, value) values
  ('dispatch_secret', encode(extensions.gen_random_bytes(32), 'hex')),
  ('unsub_key',       encode(extensions.gen_random_bytes(32), 'hex')),
  ('site_url',        'https://vereditogame.com.br'),
  ('fn_url',          'https://gtcvzpzerpzlengywrwf.supabase.co/functions/v1/alertas')
on conflict (key) do nothing;

-- chave pública do push (a privada fica só em internal.config)
create table if not exists public.site_config (
  key   text primary key,
  value text not null
);
alter table public.site_config enable row level security;
revoke all on public.site_config from anon, authenticated;
grant select on public.site_config to authenticated;
create policy "ler chave publica do push" on public.site_config
  for select to authenticated using (key = 'vapid_public');

-- ---------------------------------------------------------------- fila de alertas
create table if not exists internal.alert_queue (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('promo', 'resenha', 'resp', 'teste')),
  dedupe     text not null,
  title      text not null,
  body       text not null,
  url        text not null,
  created_at timestamptz not null default now(),
  claim_id   uuid,
  claimed_at timestamptz,
  push_at    timestamptz,
  mail_at    timestamptz,
  mail_fail  int not null default 0,
  tries      int not null default 0,
  done       boolean not null default false,
  unique (user_id, dedupe)
);
create index if not exists alert_queue_pendentes on internal.alert_queue (created_at) where not done;
alter table internal.alert_queue enable row level security;
revoke all on internal.alert_queue from public, anon, authenticated;

create table if not exists internal.alert_state (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  last_mail_at timestamptz
);
alter table internal.alert_state enable row level security;
revoke all on internal.alert_state from public, anon, authenticated;

-- ---------------------------------------------------------------- aparelhos com push
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  endpoint   text not null unique check (length(endpoint) between 20 and 1000),
  p256dh     text not null check (length(p256dh) between 40 and 200),
  auth_key   text not null check (length(auth_key) between 10 and 100),
  user_agent text check (length(user_agent) <= 300),
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select (id, endpoint, created_at) on public.push_subscriptions to authenticated;
create policy "ver os proprios aparelhos" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  n int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_endpoint is null or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/[^\s]+$' then
    raise exception 'endpoint_invalido';
  end if;
  select count(*) into n from public.push_subscriptions where user_id = uid and endpoint <> p_endpoint;
  if n >= 8 then raise exception 'muitos_aparelhos'; end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth_key, user_agent)
  values (uid, p_endpoint, p_p256dh, p_auth, left(p_ua, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth_key = excluded.auth_key,
        user_agent = excluded.user_agent, created_at = now();
end $$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = (select auth.uid());
end $$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
revoke execute on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.remove_push_subscription(text) to authenticated;

-- ---------------------------------------------------------------- formatação
create or replace function internal.brl(c int)
returns text language sql immutable set search_path = '' as $$
  select 'R$ ' || translate(to_char(c / 100.0, 'FM999,999,990.00'), ',.', '.,');
$$;

-- ---------------------------------------------------------------- gatilhos que enfileiram
-- Promoção: só quando o desconto SOBE em relação à última checagem conhecida.
create or replace function internal.alert_promo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare hoje text := to_char((now() at time zone 'America/Bahia')::date, 'YYYY-MM-DD');
begin
  begin
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select w.user_id, 'promo',
           'promo:' || new.game_id || ':' || new.discount_percent || ':' || hoje,
           coalesce(new.name, new.game_id) || ' está com ' || new.discount_percent || '% de desconto',
           'Agora por ' || internal.brl(new.price_final) || ' na Steam (antes ' || internal.brl(new.price_initial) || ').',
           '#jogo-' || new.game_id
    from public.wishlist w
    left join public.user_settings s on s.user_id = w.user_id
    where w.game_id = new.game_id
      and coalesce(s.prefs -> 'promo', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
  exception when others then
    raise warning 'alert_promo: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists alert_promo on public.game_steam;
create trigger alert_promo after update of discount_percent on public.game_steam
  for each row
  when (old.discount_percent is not null and new.discount_percent is not null
        and new.discount_percent > old.discount_percent
        and new.price_final is not null and new.price_initial is not null
        and not coalesce(new.is_free, false))
  execute function internal.alert_promo();

-- Nova resenha de um jogo da lista de desejos (menos para o próprio autor).
create or replace function internal.alert_review()
returns trigger language plpgsql security definer set search_path = '' as $$
declare gname text; autor text;
begin
  begin
    select coalesce(gs.name, new.game_id) into gname
      from (select 1) x left join public.game_steam gs on gs.game_id = new.game_id;
    select coalesce(nullif(p.username, ''), 'Alguém') into autor
      from (select 1) x left join public.profiles p on p.id = new.user_id;
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select w.user_id, 'resenha', 'rev:' || new.id,
           'Nova resenha de ' || gname,
           autor || ' deu ' || to_char(new.rating, 'FM990.0') || ': ' || left(coalesce(new.title, ''), 100),
           '#jogo-' || new.game_id
    from public.wishlist w
    left join public.user_settings s on s.user_id = w.user_id
    where w.game_id = new.game_id
      and w.user_id <> new.user_id
      and coalesce(s.prefs -> 'resenha', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
  exception when others then
    raise warning 'alert_review: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists alert_review on public.reviews;
create trigger alert_review after insert on public.reviews
  for each row execute function internal.alert_review();

-- Resposta a um tópico (já vira linha em public.notifications).
create or replace function internal.alert_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare autor text; ttl text;
begin
  begin
    select coalesce(nullif(p.username, ''), 'Alguém') into autor
      from (select 1) x left join public.profiles p on p.id = new.actor_id;
    select t.title into ttl from public.threads t where t.id = new.thread_id;
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select new.user_id, 'resp', 'resp:' || new.id,
           'Responderam ao seu tópico',
           autor || ' respondeu no seu tópico: ' || left(coalesce(ttl, 'seu tópico'), 100),
           '#comunidade'
    from (select 1) x
    left join public.user_settings s on s.user_id = new.user_id
    where coalesce(s.prefs -> 'resp', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
  exception when others then
    raise warning 'alert_reply: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists alert_reply on public.notifications;
create trigger alert_reply after insert on public.notifications
  for each row execute function internal.alert_reply();

-- ---------------------------------------------------------------- aviso de teste (botão no sininho)
create or replace function public.request_test_alert()
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); n int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select count(*) into n from internal.alert_queue
   where user_id = uid and kind = 'teste' and created_at > now() - interval '1 hour';
  if n >= 5 then raise exception 'limite_de_testes'; end if;
  if exists (select 1 from internal.alert_queue where user_id = uid and kind = 'teste' and created_at > now() - interval '20 seconds') then
    raise exception 'aguarde';
  end if;
  insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
  values (uid, 'teste', 'teste:' || gen_random_uuid(),
          'Teste de alerta do Veredito',
          'Deu certo! É assim que os avisos vão chegar para você.',
          '#resenhas');
  perform internal.dispatch_alerts(true);
end $$;
revoke execute on function public.request_test_alert() from public, anon;
grant execute on function public.request_test_alert() to authenticated;

-- ---------------------------------------------------------------- funções só do servidor (service_role)
create or replace function public.alert_config()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from internal.config;
$$;

create or replace function public.alert_set_config(k text, v text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if k not in ('vapid_public', 'vapid_private', 'mail_backoff_until') then
    raise exception 'chave_nao_permitida';
  end if;
  insert into internal.config (key, value) values (k, v)
  on conflict (key) do update set value = excluded.value;
  if k = 'vapid_public' then
    insert into public.site_config (key, value) values ('vapid_public', v)
    on conflict (key) do update set value = excluded.value;
  end if;
end $$;

create or replace function public.alert_claim(p_max int default 100)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_claim uuid := gen_random_uuid(); r jsonb; backoff timestamptz;
begin
  update internal.alert_queue set done = true
   where not done and (created_at < now() - interval '3 days' or tries >= 5);

  update internal.alert_queue q set done = true
    from public.user_settings s
   where not q.done and s.user_id = q.user_id and q.kind <> 'teste'
     and (s.prefs -> q.kind) = 'false'::jsonb;

  with c as (
    select id from internal.alert_queue
     where not done and (claimed_at is null or claimed_at < now() - interval '10 minutes')
     order by created_at
     limit greatest(1, least(coalesce(p_max, 100), 200))
     for update skip locked)
  update internal.alert_queue q set claim_id = v_claim, claimed_at = now()
    from c where q.id = c.id;

  select nullif(value, '')::timestamptz into backoff from internal.config where key = 'mail_backoff_until';

  select coalesce(jsonb_agg(u), '[]'::jsonb) into r from (
    select x.user_id,
           x.email,
           (x.email is not null and (backoff is null or backoff < now())
              and (x.has_test or x.last_mail_at is null or x.last_mail_at < now() - interval '30 minutes')) as mail_ready,
           (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth_key)), '[]'::jsonb)
              from public.push_subscriptions p where p.user_id = x.user_id) as subs,
           x.items
      from (
        select q.user_id,
               case when coalesce(s.prefs -> 'email', 'false'::jsonb) = 'true'::jsonb
                         and au.email_confirmed_at is not null then au.email end as email,
               st.last_mail_at,
               bool_or(q.kind = 'teste') as has_test,
               jsonb_agg(jsonb_build_object(
                 'id', q.id, 'kind', q.kind, 'title', q.title, 'body', q.body, 'url', q.url,
                 'push', q.push_at is null,
                 'mail', (q.mail_at is null and q.mail_fail < 3)
               ) order by q.created_at) as items
          from internal.alert_queue q
          join auth.users au on au.id = q.user_id
          left join public.user_settings s on s.user_id = q.user_id
          left join internal.alert_state st on st.user_id = q.user_id
         where q.claim_id = v_claim
         group by q.user_id, s.prefs, au.email, au.email_confirmed_at, st.last_mail_at
      ) x
  ) u;
  return r;
end $$;

create or replace function public.alert_report(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare ids bigint[];
begin
  update internal.alert_queue set push_at = now()
   where id in (select jsonb_array_elements_text(coalesce(p -> 'push_ok', '[]'))::bigint);
  update internal.alert_queue set mail_at = now()
   where id in (select jsonb_array_elements_text(coalesce(p -> 'mail_ok', '[]'))::bigint);
  update internal.alert_queue set mail_fail = mail_fail + 1
   where id in (select jsonb_array_elements_text(coalesce(p -> 'mail_fail', '[]'))::bigint);
  update internal.alert_queue set tries = tries + 1
   where id in (select jsonb_array_elements_text(coalesce(p -> 'retry', '[]'))::bigint);
  update internal.alert_queue set done = true
   where id in (select jsonb_array_elements_text(coalesce(p -> 'finished', '[]'))::bigint);
  -- solta o que não terminou para a próxima rodada
  update internal.alert_queue set claim_id = null, claimed_at = null
   where not done and id in (select jsonb_array_elements_text(coalesce(p -> 'release', '[]'))::bigint);

  insert into internal.alert_state (user_id, last_mail_at)
  select (jsonb_array_elements_text(coalesce(p -> 'mail_users', '[]')))::uuid, now()
  on conflict (user_id) do update set last_mail_at = excluded.last_mail_at;

  delete from public.push_subscriptions
   where id in (select jsonb_array_elements_text(coalesce(p -> 'dead_subs', '[]'))::uuid);
  update public.push_subscriptions set last_ok_at = now()
   where id in (select jsonb_array_elements_text(coalesce(p -> 'ok_subs', '[]'))::uuid);

  if coalesce((p ->> 'backoff')::boolean, false) then
    insert into internal.config (key, value) values ('mail_backoff_until', (now() + interval '1 hour')::text)
    on conflict (key) do update set value = excluded.value;
  end if;
end $$;

create or replace function public.alert_unsubscribe_email(p_user uuid)
returns void language sql security definer set search_path = '' as $$
  update public.user_settings
     set prefs = coalesce(prefs, '{}'::jsonb) || '{"email": false}'::jsonb, updated_at = now()
   where user_id = p_user;
$$;

revoke execute on function public.alert_config() from public, anon, authenticated;
revoke execute on function public.alert_set_config(text, text) from public, anon, authenticated;
revoke execute on function public.alert_claim(int) from public, anon, authenticated;
revoke execute on function public.alert_report(jsonb) from public, anon, authenticated;
revoke execute on function public.alert_unsubscribe_email(uuid) from public, anon, authenticated;
grant execute on function public.alert_config() to service_role;
grant execute on function public.alert_set_config(text, text) to service_role;
grant execute on function public.alert_claim(int) to service_role;
grant execute on function public.alert_report(jsonb) to service_role;
grant execute on function public.alert_unsubscribe_email(uuid) to service_role;

-- ---------------------------------------------------------------- chamada agendada da função de envio
create or replace function internal.dispatch_alerts(p_force boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare n int; fn text; sec text; req bigint;
begin
  delete from internal.alert_queue where done and created_at < now() - interval '30 days';
  select count(*) into n from internal.alert_queue where not done;
  if n = 0 and not p_force then return 'nada pendente'; end if;
  select value into fn  from internal.config where key = 'fn_url';
  select value into sec from internal.config where key = 'dispatch_secret';
  select net.http_post(
           url := fn,
           headers := jsonb_build_object('Content-Type', 'application/json', 'x-dispatch-secret', sec),
           body := '{}'::jsonb,
           timeout_milliseconds := 120000
         ) into req;
  return 'chamado (' || n || ' pendentes, pedido ' || req || ')';
end $$;
revoke execute on function internal.dispatch_alerts(boolean) from public, anon, authenticated;

select cron.schedule('veredito-alertas', '*/5 * * * *', $$select internal.dispatch_alerts()$$);


-- =====================================================================
-- Consultas úteis para quem cuida do site (rode no SQL Editor do Supabase)
-- =====================================================================
-- Denúncias com o texto denunciado:
--   select r.created_at, r.reason, r.note, r.kind, r.target_id,
--          coalesce(rv.title, th.title, rp.body) as conteudo,
--          p.username as denunciante
--   from public.reports r
--   join public.profiles p on p.id = r.reporter_id
--   left join public.reviews rv on r.kind = 'review' and rv.id = r.target_id
--   left join public.threads th on r.kind = 'thread' and th.id = r.target_id
--   left join public.replies rp on r.kind = 'reply' and rp.id = r.target_id
--   order by r.created_at desc;
-- Apagar uma publicação denunciada (troque o id): delete from public.reviews where id = '...';  (idem threads, replies)
-- Rodar a atualização de preços agora (leva cerca de 20 segundos): select internal.sync_steam_prices();
-- Ver jogos com erro na última atualização: select game_id, last_error from public.game_steam where last_error is not null;
-- Acompanhar mais um jogo da Steam (precisa também entrar no catálogo CATALOG do index.html):
--   insert into public.game_steam (game_id, appid) values ('id-do-jogo', 123456);
-- Ver a fila de alertas: select kind, title, done, tries, mail_fail, created_at from internal.alert_queue order by created_at desc limit 20;
-- Rodar o envio agora: select internal.dispatch_alerts(true);  (e depois: select status_code, content from net._http_response order by id desc limit 3;)

-- =====================================================================
-- Migração 9 (código): catálogo automático. Jogos populares da Steam entram sozinhos, com capa, estúdio, ano e gêneros.
-- =====================================================================
-- ---------------------------------------------------------------- novas colunas em game_steam
alter table public.game_steam
  add column if not exists dev             text,
  add column if not exists release_year    integer check (release_year between 1970 and 2100),
  add column if not exists genres          text[],
  add column if not exists cover_url       text,
  add column if not exists source          text not null default 'manual',
  add column if not exists hidden          boolean not null default false,
  add column if not exists popularity_rank integer,
  add column if not exists added_at        timestamptz not null default now();

alter table public.game_steam
  add constraint game_steam_source_ok check (source in ('manual', 'auto')),
  add constraint game_steam_cover_url_ok check (
    cover_url is null or cover_url ~ '^https://(shared|cdn)\.(akamai|cloudflare|fastly)\.steamstatic\.com/[A-Za-z0-9/_.-]+$');

-- ---------------------------------------------------------------- jogos recusados pela busca (para não perguntar de novo todo dia)
create table if not exists internal.steam_rejected (
  appid      integer primary key,
  motivo     text not null,
  ate        timestamptz not null,     -- não tenta de novo antes disso ('infinity' = nunca mais)
  created_at timestamptz not null default now()
);
alter table internal.steam_rejected enable row level security;
revoke all on internal.steam_rejected from public, anon, authenticated;

-- ---------------------------------------------------------------- a busca diária
-- Junta "mais jogados agora" e "mais vendidos da semana no Brasil", pega os mais bem colocados que ainda não estão no
-- catálogo e só aceita: tipo "jogo", sem conteúdo sexual explícito (descritores 3 e 4 da Steam), já lançado, com preço
-- em reais (ou grátis) e pelo menos 500 avaliações. Para quando o catálogo chega em p_cap jogos.
create or replace function internal.discover_steam_games(p_max_new int default 10, p_cap int default 150, p_max_try int default 25)
returns text language plpgsql set search_path = '' as $$
declare
  total int; novos int := 0; tentados int := 0; recusados int := 0;
  charts jsonb; tops jsonb; c record; j jsonb; x jsonb; d jsonb; rv jsonb; qs jsonb;
  ids text[]; gens text[]; nomes text[] := '{}';
  nome text; dev text; ano int; cover text; capa text; hdr text; gid text;
  fr boolean; po jsonb; ini int; fin int; pct int; pos int; neg int;
  hd extensions.http_response;
  hoje date := (now() at time zone 'America/Bahia')::date;
  tops_url text := 'https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1/?input_json=%7B%22country_code%22%3A%22BR%22%2C%22context%22%3A%7B%22language%22%3A%22brazilian%22%2C%22country_code%22%3A%22BR%22%7D%2C%22page_start%22%3A0%2C%22page_size%22%3A100%7D';
  resumo text;
begin
  select count(*) into total from public.game_steam;
  if total >= p_cap then return 'catálogo cheio (' || total || ' jogos)'; end if;

  charts := internal.http_json('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
  tops   := internal.http_json(tops_url);
  if charts ? '_erro' and tops ? '_erro' then
    return 'sem listas da Steam: ' || coalesce(charts->>'_erro', '') || ' / ' || coalesce(tops->>'_erro', '');
  end if;

  for c in
    with l as (
      select (r->>'appid')::int as appid, (r->>'rank')::int as rk
        from jsonb_array_elements(case when charts ? '_erro' then '[]'::jsonb else coalesce(charts #> '{response,ranks}', '[]'::jsonb) end) r
      union all
      select (r #>> '{item,appid}')::int, o::int
        from jsonb_array_elements(case when tops ? '_erro' then '[]'::jsonb else coalesce(tops #> '{response,ranks}', '[]'::jsonb) end) with ordinality as t(r, o)
    )
    select l.appid, min(l.rk) as rk from l
     where l.appid is not null
       and not exists (select 1 from public.game_steam g where g.appid = l.appid)
       and not exists (select 1 from internal.steam_rejected s where s.appid = l.appid and s.ate > now())
     group by l.appid
     order by min(l.rk), l.appid
  loop
    exit when novos >= p_max_new or tentados >= p_max_try or total + novos >= p_cap;
    tentados := tentados + 1;
    begin
      j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || c.appid || '&cc=br&l=brazilian');
      perform pg_sleep(0.5);
      x := j -> (c.appid::text);
      if j ? '_erro' or x is null or coalesce(x->>'success', 'false') <> 'true' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem dados na Steam', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      d := x -> 'data';

      if coalesce(d->>'type', '') <> 'game' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'não é um jogo (' || coalesce(d->>'type', '?') || ')', 'infinity')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      ids := array(select jsonb_array_elements_text(coalesce(d #> '{content_descriptors,ids}', '[]'::jsonb)));
      if ids && array['3', '4'] then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'conteúdo sexual explícito', 'infinity')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      -- ferramentas (Wallpaper Engine, OBS...) a Steam marca como "jogo", mas com gêneros de software (ids 50 a 60)
      if exists (select 1 from jsonb_array_elements(coalesce(d->'genres', '[]'::jsonb)) g where (g->>'id') in ('50','51','52','53','54','55','56','57','58','59','60')) then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'programa, não é jogo', 'infinity')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      if coalesce((d #>> '{release_date,coming_soon}')::boolean, false) then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'ainda não lançado', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      fr := coalesce((d->>'is_free')::boolean, false);
      po := d -> 'price_overview';
      if fr then
        ini := 0; fin := 0; pct := 0;
      elsif po is not null and jsonb_typeof(po) = 'object' then
        ini := (po->>'initial')::int; fin := (po->>'final')::int; pct := coalesce((po->>'discount_percent')::int, 0);
      else
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem preço no Brasil', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      nome := left(btrim(regexp_replace(coalesce(d->>'name', ''), '[[:cntrl:]]', '', 'g')), 80);
      if nome = '' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem nome', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      rv := internal.http_json('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=%7B%22appid%22%3A' || c.appid || '%2C%22num_per_page%22%3A1%2C%22languages%22%3A%5B%22all%22%5D%2C%22purchase_type%22%3A1%7D');
      perform pg_sleep(1.0);
      qs := rv #> '{response,query_summary}';
      if rv ? '_erro' or qs is null or qs->>'total_positive' is null or qs->>'total_negative' is null then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem avaliações', now() + interval '2 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      pos := (qs->>'total_positive')::int; neg := (qs->>'total_negative')::int;
      if pos + neg < 500 then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'poucas avaliações (' || (pos + neg) || ')', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      -- capa: vertical (library_600x900) quando existe; senão a horizontal que a própria loja informa
      cover := null;
      capa := 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || c.appid || '/library_600x900.jpg';
      begin
        hd := extensions.http_head(capa);
        if hd.status = 200 and exists (select 1 from unnest(hd.headers) h where lower(h.field) = 'content-type' and h.value ilike 'image/%') then
          cover := capa;
        end if;
      exception when others then cover := null;
      end;
      if cover is null then
        hdr := regexp_replace(coalesce(d->>'header_image', ''), '\?.*$', '');
        if hdr ~ '^https://(shared|cdn)\.(akamai|cloudflare|fastly)\.steamstatic\.com/[A-Za-z0-9/_.-]+$' then cover := hdr; end if;
      end if;

      gens := array(select g->>'description' from jsonb_array_elements(coalesce(d->'genres', '[]'::jsonb)) g
                     where (g->>'id') not in ('37', '70', '29', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '71', '72', '73', '74') limit 2);
      if coalesce(array_length(gens, 1), 0) = 0 then gens := array['Jogo']; end if;
      ano := nullif(substring(coalesce(d #>> '{release_date,date}', '') from '(\d{4})'), '')::int;
      if ano is not null and (ano < 1970 or ano > 2100) then ano := null; end if;
      dev := left(coalesce(nullif(btrim(d #>> '{developers,0}'), ''), nullif(btrim(d #>> '{publishers,0}'), ''), 'Estúdio não informado'), 60);
      gid := 'app-' || c.appid;

      insert into public.game_steam (game_id, appid, name, is_free, currency, price_initial, price_final, discount_percent,
                                     positive, negative, prices_checked_at, reviews_checked_at,
                                     dev, release_year, genres, cover_url, source, popularity_rank)
      values (gid, c.appid, nome, fr, 'BRL', ini, fin, pct, pos, neg, now(), now(), dev, ano, gens, cover, 'auto', c.rk)
      on conflict do nothing;
      insert into public.price_history (game_id, observed_on, price_initial, price_final, discount_percent)
      values (gid, hoje, ini, fin, pct) on conflict (game_id, observed_on) do nothing;
      novos := novos + 1; nomes := nomes || nome;
    exception when others then
      insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'erro: ' || left(sqlerrm, 80), now() + interval '2 days')
        on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
      recusados := recusados + 1;
    end;
  end loop;

  resumo := novos || ' novos' || case when novos > 0 then ' (' || array_to_string(nomes, ', ') || ')' else '' end ||
            ', ' || tentados || ' conferidos, ' || recusados || ' recusados, ' || (total + novos) || ' no catálogo';
  insert into internal.config (key, value) values ('ultima_busca', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ': ' || resumo)
    on conflict (key) do update set value = excluded.value;
  return resumo;
end $$;
revoke all on function internal.discover_steam_games(int, int, int) from public, anon, authenticated;

-- ---------------------------------------------------------------- atualizações em lotes (mais antigos primeiro)
-- Com o catálogo crescendo, cada rodada cuida só de um lote (60 jogos nos preços, 40 nas avaliações), para nunca passar de cerca de um minuto.
create or replace function internal.sync_steam_prices()
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; x jsonb; po jsonb;
  fr boolean; ini int; fin int; pct int;
  ok int := 0; bad int := 0;
  hoje date := (now() at time zone 'America/Bahia')::date;
begin
  for g in select game_id, appid from public.game_steam order by prices_checked_at nulls first, game_id limit 60 loop
    j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || g.appid || '&cc=br&l=brazilian&filters=price_overview,basic');
    if j ? '_erro' then
      update public.game_steam set last_error = 'preço: ' || (j->>'_erro'), prices_checked_at = now() where game_id = g.game_id;
      bad := bad + 1; perform pg_sleep(0.4); continue;
    end if;
    x := j -> (g.appid::text);
    if x is null or coalesce(x->>'success', 'false') <> 'true' then
      update public.game_steam set last_error = 'preço: a Steam não devolveu dados', prices_checked_at = now() where game_id = g.game_id;
      bad := bad + 1; perform pg_sleep(0.4); continue;
    end if;
    fr := coalesce((x #>> '{data,is_free}')::boolean, false);
    po := x #> '{data,price_overview}';
    if fr then
      ini := 0; fin := 0; pct := 0;
    elsif po is not null and jsonb_typeof(po) = 'object' then
      ini := (po->>'initial')::int; fin := (po->>'final')::int; pct := coalesce((po->>'discount_percent')::int, 0);
    else
      ini := null; fin := null; pct := null;
    end if;
    update public.game_steam set
      name = case when source = 'manual' then coalesce(x #>> '{data,name}', name) else name end,
      is_free = fr,
      currency = 'BRL',
      price_initial = ini, price_final = fin, discount_percent = pct,
      prices_checked_at = now(), last_error = null
    where game_id = g.game_id;
    if fin is not null then
      insert into public.price_history (game_id, observed_on, price_initial, price_final, discount_percent)
      values (g.game_id, hoje, ini, fin, pct)
      on conflict (game_id, observed_on) do update
        set price_initial = excluded.price_initial, price_final = excluded.price_final, discount_percent = excluded.discount_percent;
    end if;
    ok := ok + 1;
    perform pg_sleep(0.4);
  end loop;
  return ok || ' ok, ' || bad || ' com erro';
end $$;

create or replace function internal.sync_steam_reviews()
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; qs jsonb; ok int := 0; bad int := 0;
begin
  for g in select game_id, appid from public.game_steam order by reviews_checked_at nulls first, game_id limit 40 loop
    j := internal.http_json('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=%7B%22appid%22%3A' || g.appid || '%2C%22num_per_page%22%3A1%2C%22languages%22%3A%5B%22all%22%5D%2C%22purchase_type%22%3A1%7D');
    qs := j #> '{response,query_summary}';
    if j ? '_erro' or qs is null or qs->>'total_positive' is null or qs->>'total_negative' is null then
      update public.game_steam set last_error = 'avaliações: ' || coalesce(j->>'_erro', 'sem dados'), reviews_checked_at = now() where game_id = g.game_id;
      bad := bad + 1;
    else
      update public.game_steam set
        positive = (qs->>'total_positive')::int, negative = (qs->>'total_negative')::int,
        reviews_checked_at = now(), last_error = null
      where game_id = g.game_id;
      ok := ok + 1;
    end if;
    perform pg_sleep(1.0);
  end loop;
  return ok || ' ok, ' || bad || ' com erro';
end $$;
revoke all on function internal.sync_steam_prices(), internal.sync_steam_reviews() from public, anon, authenticated;

-- ---------------------------------------------------------------- agenda
-- Preços: um lote por hora (no minuto 5). Avaliações: um lote por hora (no minuto 35). Busca de jogos novos: todo dia às 07:10 (UTC).
select cron.alter_job((select jobid from cron.job where jobname = 'veredito-precos'),     schedule := '5 * * * *',  command := $$select internal.sync_steam_prices()$$);
select cron.alter_job((select jobid from cron.job where jobname = 'veredito-avaliacoes'), schedule := '35 * * * *', command := $$select internal.sync_steam_reviews()$$);
select cron.schedule('veredito-novos-jogos', '10 7 * * *', $$select internal.discover_steam_games()$$);


-- jogos escondidos (hidden) não aparecem para o público
alter policy game_steam_select on public.game_steam using (not hidden);

-- capas verticais da Steam para três jogos fixos que tinham capa errada (conferidas uma a uma antes)
update public.game_steam
   set cover_url = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || appid || '/library_600x900.jpg'
 where game_id in ('hades', 'elden', 'cs2');

-- =====================================================================
-- Migração 10 (código): monitoramento. Confere o conteúdo dos jogos todo dia, esconde o que for explícito e gera o relatório da revisão semanal.
-- =====================================================================
alter table public.game_steam
  add column if not exists content_checked_at timestamptz,
  add column if not exists content_note       text;

-- registro do que o monitoramento fez sozinho (só o dono do banco lê)
create table if not exists internal.moderation_log (
  id     bigserial primary key,
  quando timestamptz not null default now(),
  tipo   text not null,
  alvo   text,
  motivo text
);
alter table internal.moderation_log enable row level security;
revoke all on internal.moderation_log from public, anon, authenticated;

-- motivo para um jogo NÃO entrar (ou sair) do catálogo, ou null se estiver tudo certo. Usado pela busca diária e pela conferência.
create or replace function internal.steam_motivo_recusa(d jsonb)
returns text language plpgsql immutable set search_path = '' as $$
declare ids text[]; gids text[];
begin
  if coalesce(d->>'type', '') <> 'game' then return 'não é um jogo (' || coalesce(d->>'type', '?') || ')'; end if;
  ids := array(select jsonb_array_elements_text(coalesce(d #> '{content_descriptors,ids}', '[]'::jsonb)));
  if ids && array['3', '4'] then return 'conteúdo sexual explícito'; end if;
  gids := array(select g->>'id' from jsonb_array_elements(coalesce(d->'genres', '[]'::jsonb)) g);
  if gids && array['71', '72'] then return 'conteúdo sexual ou nudez (gênero da Steam)'; end if;
  if gids && array['50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60'] then return 'programa, não é jogo'; end if;
  return null;
end $$;

-- busca diária, agora usando o auxiliar acima
create or replace function internal.discover_steam_games(p_max_new int default 10, p_cap int default 150, p_max_try int default 25)
returns text language plpgsql set search_path = '' as $$
declare
  total int; novos int := 0; tentados int := 0; recusados int := 0;
  charts jsonb; tops jsonb; c record; j jsonb; x jsonb; d jsonb; rv jsonb; qs jsonb;
  gens text[]; nomes text[] := '{}'; v_motivo text;
  nome text; dev text; ano int; cover text; capa text; hdr text; gid text;
  fr boolean; po jsonb; ini int; fin int; pct int; pos int; neg int;
  hd extensions.http_response;
  hoje date := (now() at time zone 'America/Bahia')::date;
  tops_url text := 'https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1/?input_json=%7B%22country_code%22%3A%22BR%22%2C%22context%22%3A%7B%22language%22%3A%22brazilian%22%2C%22country_code%22%3A%22BR%22%7D%2C%22page_start%22%3A0%2C%22page_size%22%3A100%7D';
  resumo text;
begin
  select count(*) into total from public.game_steam;
  if total >= p_cap then return 'catálogo cheio (' || total || ' jogos)'; end if;

  charts := internal.http_json('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
  tops   := internal.http_json(tops_url);
  if charts ? '_erro' and tops ? '_erro' then
    return 'sem listas da Steam: ' || coalesce(charts->>'_erro', '') || ' / ' || coalesce(tops->>'_erro', '');
  end if;

  for c in
    with l as (
      select (r->>'appid')::int as appid, (r->>'rank')::int as rk
        from jsonb_array_elements(case when charts ? '_erro' then '[]'::jsonb else coalesce(charts #> '{response,ranks}', '[]'::jsonb) end) r
      union all
      select (r #>> '{item,appid}')::int, o::int
        from jsonb_array_elements(case when tops ? '_erro' then '[]'::jsonb else coalesce(tops #> '{response,ranks}', '[]'::jsonb) end) with ordinality as t(r, o)
    )
    select l.appid, min(l.rk) as rk from l
     where l.appid is not null
       and not exists (select 1 from public.game_steam g where g.appid = l.appid)
       and not exists (select 1 from internal.steam_rejected s where s.appid = l.appid and s.ate > now())
     group by l.appid
     order by min(l.rk), l.appid
  loop
    exit when novos >= p_max_new or tentados >= p_max_try or total + novos >= p_cap;
    tentados := tentados + 1;
    begin
      j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || c.appid || '&cc=br&l=brazilian');
      perform pg_sleep(0.5);
      x := j -> (c.appid::text);
      if j ? '_erro' or x is null or coalesce(x->>'success', 'false') <> 'true' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem dados na Steam', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      d := x -> 'data';

      v_motivo := internal.steam_motivo_recusa(d);
      if v_motivo is not null then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, v_motivo, 'infinity')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      if coalesce((d #>> '{release_date,coming_soon}')::boolean, false) then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'ainda não lançado', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      fr := coalesce((d->>'is_free')::boolean, false);
      po := d -> 'price_overview';
      if fr then
        ini := 0; fin := 0; pct := 0;
      elsif po is not null and jsonb_typeof(po) = 'object' then
        ini := (po->>'initial')::int; fin := (po->>'final')::int; pct := coalesce((po->>'discount_percent')::int, 0);
      else
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem preço no Brasil', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      nome := left(btrim(regexp_replace(coalesce(d->>'name', ''), '[[:cntrl:]]', '', 'g')), 80);
      if nome = '' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem nome', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      rv := internal.http_json('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=%7B%22appid%22%3A' || c.appid || '%2C%22num_per_page%22%3A1%2C%22languages%22%3A%5B%22all%22%5D%2C%22purchase_type%22%3A1%7D');
      perform pg_sleep(1.0);
      qs := rv #> '{response,query_summary}';
      if rv ? '_erro' or qs is null or qs->>'total_positive' is null or qs->>'total_negative' is null then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem avaliações', now() + interval '2 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      pos := (qs->>'total_positive')::int; neg := (qs->>'total_negative')::int;
      if pos + neg < 500 then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'poucas avaliações (' || (pos + neg) || ')', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      cover := null;
      capa := 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || c.appid || '/library_600x900.jpg';
      begin
        hd := extensions.http_head(capa);
        if hd.status = 200 and exists (select 1 from unnest(hd.headers) h where lower(h.field) = 'content-type' and h.value ilike 'image/%') then
          cover := capa;
        end if;
      exception when others then cover := null;
      end;
      if cover is null then
        hdr := regexp_replace(coalesce(d->>'header_image', ''), '\?.*$', '');
        if hdr ~ '^https://(shared|cdn)\.(akamai|cloudflare|fastly)\.steamstatic\.com/[A-Za-z0-9/_.-]+$' then cover := hdr; end if;
      end if;

      gens := array(select g->>'description' from jsonb_array_elements(coalesce(d->'genres', '[]'::jsonb)) g
                     where (g->>'id') not in ('37', '70', '29', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '71', '72', '73', '74') limit 2);
      if coalesce(array_length(gens, 1), 0) = 0 then gens := array['Jogo']; end if;
      ano := nullif(substring(coalesce(d #>> '{release_date,date}', '') from '(\d{4})'), '')::int;
      if ano is not null and (ano < 1970 or ano > 2100) then ano := null; end if;
      dev := left(coalesce(nullif(btrim(d #>> '{developers,0}'), ''), nullif(btrim(d #>> '{publishers,0}'), ''), 'Estúdio não informado'), 60);
      gid := 'app-' || c.appid;

      insert into public.game_steam (game_id, appid, name, is_free, currency, price_initial, price_final, discount_percent,
                                     positive, negative, prices_checked_at, reviews_checked_at,
                                     dev, release_year, genres, cover_url, source, popularity_rank)
      values (gid, c.appid, nome, fr, 'BRL', ini, fin, pct, pos, neg, now(), now(), dev, ano, gens, cover, 'auto', c.rk)
      on conflict do nothing;
      insert into public.price_history (game_id, observed_on, price_initial, price_final, discount_percent)
      values (gid, hoje, ini, fin, pct) on conflict (game_id, observed_on) do nothing;
      novos := novos + 1; nomes := nomes || nome;
    exception when others then
      insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'erro: ' || left(sqlerrm, 80), now() + interval '2 days')
        on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
      recusados := recusados + 1;
    end;
  end loop;

  resumo := novos || ' novos' || case when novos > 0 then ' (' || array_to_string(nomes, ', ') || ')' else '' end ||
            ', ' || tentados || ' conferidos, ' || recusados || ' recusados, ' || (total + novos) || ' no catálogo';
  insert into internal.config (key, value) values ('ultima_busca', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ': ' || resumo)
    on conflict (key) do update set value = excluded.value;
  return resumo;
end $$;

-- conferência diária do conteúdo dos jogos já no catálogo (os desenvolvedores podem mudar a classificação depois).
-- Jogo automático com conteúdo explícito é escondido (hidden = true) e registrado em moderation_log; jogo fixo só é registrado para revisão.
-- p_aplicar = false só mostra o que seria feito.
create or replace function internal.audit_steam_content(p_limit int default 40, p_aplicar boolean default true)
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; x jsonb; d jsonb; v_motivo text; ids text[]; nota text;
  conf int := 0; esc int := 0; err int := 0; achados text[] := '{}';
begin
  for g in select game_id, appid, name, source from public.game_steam where not hidden order by content_checked_at nulls first, game_id limit p_limit loop
    j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || g.appid || '&cc=br&l=brazilian');
    perform pg_sleep(0.5);
    x := j -> (g.appid::text);
    if j ? '_erro' or x is null or coalesce(x->>'success', 'false') <> 'true' then
      err := err + 1;
      if p_aplicar then update public.game_steam set content_checked_at = now() where game_id = g.game_id; end if;
      continue;
    end if;
    d := x -> 'data';
    conf := conf + 1;
    ids := array(select jsonb_array_elements_text(coalesce(d #> '{content_descriptors,ids}', '[]'::jsonb)));
    nota := case when cardinality(ids) > 0 then 'descritores ' || array_to_string(ids, ',') else null end;
    v_motivo := internal.steam_motivo_recusa(d);
    if v_motivo is not null then
      achados := achados || (g.name || ' [' || g.game_id || ', ' || g.source || ']: ' || v_motivo);
      if p_aplicar then
        if g.source = 'auto' then
          update public.game_steam set hidden = true where game_id = g.game_id;
          esc := esc + 1;
        end if;
        insert into internal.moderation_log (tipo, alvo, motivo)
          values (case when g.source = 'auto' then 'jogo escondido' else 'jogo para revisar' end, g.game_id || ' ' || g.name, v_motivo);
      end if;
    end if;
    if p_aplicar then update public.game_steam set content_checked_at = now(), content_note = nota where game_id = g.game_id; end if;
  end loop;
  return conf || ' conferidos, ' || err || ' sem resposta, ' || esc || ' escondidos' ||
         case when cardinality(achados) > 0 then '. Achados: ' || array_to_string(achados, '; ') else '' end;
end $$;

-- relatório que a revisão semanal lê: catálogo, agendamentos, alertas e o que a comunidade publicou nos últimos 7 dias
create or replace function internal.revisao_semanal()
returns jsonb language plpgsql set search_path = '' as $$
begin
  return jsonb_build_object(
   'gerado_em', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ' (Bahia)',
   'catalogo', jsonb_build_object(
     'total', (select count(*) from public.game_steam),
     'visiveis', (select count(*) from public.game_steam where not hidden),
     'escondidos', (select coalesce(jsonb_agg(game_id || ' ' || coalesce(name, '') || coalesce(' (' || content_note || ')', '')), '[]') from public.game_steam where hidden),
     'novos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'nome', name, 'estudio', dev, 'ano', release_year, 'generos', genres, 'descritores', content_note, 'tem_capa', cover_url is not null) order by added_at), '[]') from public.game_steam where source = 'auto' and added_at > now() - interval '7 days'),
     'sem_capa', (select count(*) from public.game_steam where not hidden and source = 'auto' and cover_url is null),
     'com_erro', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'erro', last_error)), '[]') from public.game_steam where last_error is not null),
     'precos_defasados_6h', (select count(*) from public.game_steam where prices_checked_at is null or prices_checked_at < now() - interval '6 hours'),
     'avaliacoes_defasadas_12h', (select count(*) from public.game_steam where reviews_checked_at is null or reviews_checked_at < now() - interval '12 hours'),
     'conteudo_sem_conferir_7_dias', (select count(*) from public.game_steam where not hidden and (content_checked_at is null or content_checked_at < now() - interval '7 days')),
     'ultima_busca', (select value from internal.config where key = 'ultima_busca'),
     'recusados_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('motivo', m, 'n', n)), '[]') from (select regexp_replace(motivo, ' \(\d+\)', '') as m, count(*) as n from internal.steam_rejected where created_at > now() - interval '7 days' group by 1 order by 2 desc limit 15) q)),
   'monitoramento_automatico_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('quando', quando, 'tipo', tipo, 'alvo', alvo, 'motivo', motivo) order by quando), '[]') from internal.moderation_log where quando > now() - interval '7 days'),
   'agendamentos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('job', j.jobname, 'ativo', j.active, 'execucoes', x.n, 'falhas', x.f, 'ultima_falha', x.msg)), '[]')
       from cron.job j left join lateral (
         select count(*) as n, count(*) filter (where d.status <> 'succeeded') as f,
                (array_agg(left(d.return_message, 200) order by d.start_time desc) filter (where d.status <> 'succeeded'))[1] as msg
           from cron.job_run_details d where d.jobid = j.jobid and d.start_time > now() - interval '7 days') x on true),
   'alertas', jsonb_build_object(
     'fila_parada_mais_de_30_min', (select count(*) from internal.alert_queue where not done and created_at < now() - interval '30 minutes'),
     'com_falha_de_email_7_dias', (select count(*) from internal.alert_queue where mail_fail > 0 and created_at > now() - interval '7 days')),
   'comunidade', jsonb_build_object(
     'contas_novas', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
     'resenhas_novas', (select count(*) from public.reviews where created_at > now() - interval '7 days'),
     'topicos_novos', (select count(*) from public.threads where created_at > now() - interval '7 days'),
     'respostas_novas', (select count(*) from public.replies where created_at > now() - interval '7 days'),
     'denuncias', (select coalesce(jsonb_agg(jsonb_build_object('quando', rp.created_at, 'tipo', rp.kind, 'motivo', rp.reason, 'observacao', left(rp.note, 300), 'id_alvo', rp.target_id,
          'autor', pf.username, 'texto_denunciado', left(coalesce(rv.title || ': ' || rv.body, th.title || ': ' || th.body, re.body), 500)) order by rp.created_at desc), '[]')
        from public.reports rp
        left join public.reviews rv on rp.kind = 'review' and rv.id = rp.target_id
        left join public.threads th on rp.kind = 'thread' and th.id = rp.target_id
        left join public.replies re on rp.kind = 'reply' and re.id = rp.target_id
        left join public.profiles pf on pf.id = coalesce(rv.user_id, th.user_id, re.user_id)
        where rp.created_at > now() - interval '7 days'),
     'resenhas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'jogo', game_id, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.reviews r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 40) q),
     'topicos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'categoria', category, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select t.*, p.username as u from public.threads t left join public.profiles p on p.id = t.user_id where t.created_at > now() - interval '7 days' order by t.created_at desc limit 30) q),
     'respostas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'texto', left(body, 400)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.replies r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 60) q))
  );
end $$;

revoke all on function internal.steam_motivo_recusa(jsonb), internal.audit_steam_content(int, boolean), internal.revisao_semanal(), internal.discover_steam_games(int, int, int) from public, anon, authenticated;

-- conferência diária do conteúdo (40 jogos por dia, os conferidos há mais tempo primeiro)
select cron.schedule('veredito-conferir-conteudo', '25 7 * * *', $$select internal.audit_steam_content(40)$$);

-- ===== Migração 11 (código) =====
-- Migração 11: faixa etária (classificação indicativa do Brasil, informada pela Steam) em cada jogo.

alter table public.game_steam
  add column if not exists age_rating text check (age_rating in ('L', '6', '10', '12', '14', '16', '18')),
  add column if not exists age_notes  text[];

-- lê a classificação do Brasil (dejus) que a Steam devolve no appdetails: {"rating": "16" | null, "notes": ["Violência", ...]}
create or replace function internal.steam_faixa(d jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare r text; notas text[];
begin
  r := lower(btrim(coalesce(d #>> '{ratings,dejus,rating}', '')));
  r := case when r in ('l', '0') then 'L' when r in ('6', '10', '12', '14', '16', '18') then r else null end;
  notas := array(select left(btrim(x), 70) from unnest(regexp_split_to_array(coalesce(d #>> '{ratings,dejus,descriptors}', ''), '[\r\n]+')) x where btrim(x) <> '' limit 5);
  return jsonb_build_object('rating', r, 'notes', to_jsonb(notas));
end $$;

-- as três funções abaixo passam a gravar/ler a faixa etária (busca diária, conferência diária e relatório semanal)
create or replace function internal.discover_steam_games(p_max_new int default 10, p_cap int default 150, p_max_try int default 25)
returns text language plpgsql set search_path = '' as $$
declare
  total int; novos int := 0; tentados int := 0; recusados int := 0;
  charts jsonb; tops jsonb; c record; j jsonb; x jsonb; d jsonb; rv jsonb; qs jsonb;
  gens text[]; nomes text[] := '{}'; v_motivo text; faixa jsonb;
  nome text; dev text; ano int; cover text; capa text; hdr text; gid text;
  fr boolean; po jsonb; ini int; fin int; pct int; pos int; neg int;
  hd extensions.http_response;
  hoje date := (now() at time zone 'America/Bahia')::date;
  tops_url text := 'https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1/?input_json=%7B%22country_code%22%3A%22BR%22%2C%22context%22%3A%7B%22language%22%3A%22brazilian%22%2C%22country_code%22%3A%22BR%22%7D%2C%22page_start%22%3A0%2C%22page_size%22%3A100%7D';
  resumo text;
begin
  select count(*) into total from public.game_steam;
  if total >= p_cap then return 'catálogo cheio (' || total || ' jogos)'; end if;

  charts := internal.http_json('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
  tops   := internal.http_json(tops_url);
  if charts ? '_erro' and tops ? '_erro' then
    return 'sem listas da Steam: ' || coalesce(charts->>'_erro', '') || ' / ' || coalesce(tops->>'_erro', '');
  end if;

  for c in
    with l as (
      select (r->>'appid')::int as appid, (r->>'rank')::int as rk
        from jsonb_array_elements(case when charts ? '_erro' then '[]'::jsonb else coalesce(charts #> '{response,ranks}', '[]'::jsonb) end) r
      union all
      select (r #>> '{item,appid}')::int, o::int
        from jsonb_array_elements(case when tops ? '_erro' then '[]'::jsonb else coalesce(tops #> '{response,ranks}', '[]'::jsonb) end) with ordinality as t(r, o)
    )
    select l.appid, min(l.rk) as rk from l
     where l.appid is not null
       and not exists (select 1 from public.game_steam g where g.appid = l.appid)
       and not exists (select 1 from internal.steam_rejected s where s.appid = l.appid and s.ate > now())
     group by l.appid
     order by min(l.rk), l.appid
  loop
    exit when novos >= p_max_new or tentados >= p_max_try or total + novos >= p_cap;
    tentados := tentados + 1;
    begin
      j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || c.appid || '&cc=br&l=brazilian');
      perform pg_sleep(0.5);
      x := j -> (c.appid::text);
      if j ? '_erro' or x is null or coalesce(x->>'success', 'false') <> 'true' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem dados na Steam', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      d := x -> 'data';

      v_motivo := internal.steam_motivo_recusa(d);
      if v_motivo is not null then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, v_motivo, 'infinity')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      if coalesce((d #>> '{release_date,coming_soon}')::boolean, false) then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'ainda não lançado', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      fr := coalesce((d->>'is_free')::boolean, false);
      po := d -> 'price_overview';
      if fr then
        ini := 0; fin := 0; pct := 0;
      elsif po is not null and jsonb_typeof(po) = 'object' then
        ini := (po->>'initial')::int; fin := (po->>'final')::int; pct := coalesce((po->>'discount_percent')::int, 0);
      else
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem preço no Brasil', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      nome := left(btrim(regexp_replace(coalesce(d->>'name', ''), '[[:cntrl:]]', '', 'g')), 80);
      if nome = '' then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem nome', now() + interval '3 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      rv := internal.http_json('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=%7B%22appid%22%3A' || c.appid || '%2C%22num_per_page%22%3A1%2C%22languages%22%3A%5B%22all%22%5D%2C%22purchase_type%22%3A1%7D');
      perform pg_sleep(1.0);
      qs := rv #> '{response,query_summary}';
      if rv ? '_erro' or qs is null or qs->>'total_positive' is null or qs->>'total_negative' is null then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'sem avaliações', now() + interval '2 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;
      pos := (qs->>'total_positive')::int; neg := (qs->>'total_negative')::int;
      if pos + neg < 500 then
        insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'poucas avaliações (' || (pos + neg) || ')', now() + interval '14 days')
          on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
        recusados := recusados + 1; continue;
      end if;

      cover := null;
      capa := 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || c.appid || '/library_600x900.jpg';
      begin
        hd := extensions.http_head(capa);
        if hd.status = 200 and exists (select 1 from unnest(hd.headers) h where lower(h.field) = 'content-type' and h.value ilike 'image/%') then
          cover := capa;
        end if;
      exception when others then cover := null;
      end;
      if cover is null then
        hdr := regexp_replace(coalesce(d->>'header_image', ''), '\?.*$', '');
        if hdr ~ '^https://(shared|cdn)\.(akamai|cloudflare|fastly)\.steamstatic\.com/[A-Za-z0-9/_.-]+$' then cover := hdr; end if;
      end if;

      gens := array(select g->>'description' from jsonb_array_elements(coalesce(d->'genres', '[]'::jsonb)) g
                     where (g->>'id') not in ('37', '70', '29', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '71', '72', '73', '74') limit 2);
      if coalesce(array_length(gens, 1), 0) = 0 then gens := array['Jogo']; end if;
      ano := nullif(substring(coalesce(d #>> '{release_date,date}', '') from '(\d{4})'), '')::int;
      if ano is not null and (ano < 1970 or ano > 2100) then ano := null; end if;
      dev := left(coalesce(nullif(btrim(d #>> '{developers,0}'), ''), nullif(btrim(d #>> '{publishers,0}'), ''), 'Estúdio não informado'), 60);
      gid := 'app-' || c.appid;
      faixa := internal.steam_faixa(d);

      insert into public.game_steam (game_id, appid, name, is_free, currency, price_initial, price_final, discount_percent,
                                     positive, negative, prices_checked_at, reviews_checked_at,
                                     dev, release_year, genres, cover_url, source, popularity_rank, age_rating, age_notes)
      values (gid, c.appid, nome, fr, 'BRL', ini, fin, pct, pos, neg, now(), now(), dev, ano, gens, cover, 'auto', c.rk, faixa->>'rating', array(select jsonb_array_elements_text(faixa->'notes')))
      on conflict do nothing;
      insert into public.price_history (game_id, observed_on, price_initial, price_final, discount_percent)
      values (gid, hoje, ini, fin, pct) on conflict (game_id, observed_on) do nothing;
      novos := novos + 1; nomes := nomes || nome;
    exception when others then
      insert into internal.steam_rejected (appid, motivo, ate) values (c.appid, 'erro: ' || left(sqlerrm, 80), now() + interval '2 days')
        on conflict (appid) do update set motivo = excluded.motivo, ate = excluded.ate;
      recusados := recusados + 1;
    end;
  end loop;

  resumo := novos || ' novos' || case when novos > 0 then ' (' || array_to_string(nomes, ', ') || ')' else '' end ||
            ', ' || tentados || ' conferidos, ' || recusados || ' recusados, ' || (total + novos) || ' no catálogo';
  insert into internal.config (key, value) values ('ultima_busca', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ': ' || resumo)
    on conflict (key) do update set value = excluded.value;
  return resumo;
end $$;

create or replace function internal.audit_steam_content(p_limit int default 40, p_aplicar boolean default true)
returns text language plpgsql set search_path = '' as $$
declare
  g record; j jsonb; x jsonb; d jsonb; v_motivo text; ids text[]; nota text; faixa jsonb;
  conf int := 0; esc int := 0; err int := 0; achados text[] := '{}';
begin
  for g in select game_id, appid, name, source from public.game_steam where not hidden order by content_checked_at nulls first, game_id limit p_limit loop
    j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || g.appid || '&cc=br&l=brazilian');
    perform pg_sleep(0.5);
    x := j -> (g.appid::text);
    if j ? '_erro' or x is null or coalesce(x->>'success', 'false') <> 'true' then
      err := err + 1;
      if p_aplicar then update public.game_steam set content_checked_at = now() where game_id = g.game_id; end if;
      continue;
    end if;
    d := x -> 'data';
    conf := conf + 1;
    ids := array(select jsonb_array_elements_text(coalesce(d #> '{content_descriptors,ids}', '[]'::jsonb)));
    nota := case when cardinality(ids) > 0 then 'descritores ' || array_to_string(ids, ',') else null end;
    v_motivo := internal.steam_motivo_recusa(d);
    faixa := internal.steam_faixa(d);
    if v_motivo is not null then
      achados := achados || (g.name || ' [' || g.game_id || ', ' || g.source || ']: ' || v_motivo);
      if p_aplicar then
        if g.source = 'auto' then
          update public.game_steam set hidden = true where game_id = g.game_id;
          esc := esc + 1;
        end if;
        insert into internal.moderation_log (tipo, alvo, motivo)
          values (case when g.source = 'auto' then 'jogo escondido' else 'jogo para revisar' end, g.game_id || ' ' || g.name, v_motivo);
      end if;
    end if;
    if p_aplicar then
      update public.game_steam set content_checked_at = now(), content_note = nota,
        age_rating = coalesce(faixa->>'rating', age_rating),
        age_notes = case when faixa->>'rating' is not null then array(select jsonb_array_elements_text(faixa->'notes')) else age_notes end
      where game_id = g.game_id;
    end if;
  end loop;
  return conf || ' conferidos, ' || err || ' sem resposta, ' || esc || ' escondidos' ||
         case when cardinality(achados) > 0 then '. Achados: ' || array_to_string(achados, '; ') else '' end;
end $$;

create or replace function internal.revisao_semanal()
returns jsonb language plpgsql set search_path = '' as $$
begin
  return jsonb_build_object(
   'gerado_em', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ' (Bahia)',
   'catalogo', jsonb_build_object(
     'total', (select count(*) from public.game_steam),
     'visiveis', (select count(*) from public.game_steam where not hidden),
     'escondidos', (select coalesce(jsonb_agg(game_id || ' ' || coalesce(name, '') || coalesce(' (' || content_note || ')', '')), '[]') from public.game_steam where hidden),
     'novos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'nome', name, 'estudio', dev, 'ano', release_year, 'generos', genres, 'descritores', content_note, 'faixa_etaria', age_rating, 'tem_capa', cover_url is not null) order by added_at), '[]') from public.game_steam where source = 'auto' and added_at > now() - interval '7 days'),
     'sem_capa', (select count(*) from public.game_steam where not hidden and source = 'auto' and cover_url is null),
     'sem_faixa_etaria', (select count(*) from public.game_steam where not hidden and age_rating is null),
     'com_erro', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'erro', last_error)), '[]') from public.game_steam where last_error is not null),
     'precos_defasados_6h', (select count(*) from public.game_steam where prices_checked_at is null or prices_checked_at < now() - interval '6 hours'),
     'avaliacoes_defasadas_12h', (select count(*) from public.game_steam where reviews_checked_at is null or reviews_checked_at < now() - interval '12 hours'),
     'conteudo_sem_conferir_7_dias', (select count(*) from public.game_steam where not hidden and (content_checked_at is null or content_checked_at < now() - interval '7 days')),
     'ultima_busca', (select value from internal.config where key = 'ultima_busca'),
     'recusados_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('motivo', m, 'n', n)), '[]') from (select regexp_replace(motivo, ' \(\d+\)', '') as m, count(*) as n from internal.steam_rejected where created_at > now() - interval '7 days' group by 1 order by 2 desc limit 15) q)),
   'monitoramento_automatico_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('quando', quando, 'tipo', tipo, 'alvo', alvo, 'motivo', motivo) order by quando), '[]') from internal.moderation_log where quando > now() - interval '7 days'),
   'agendamentos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('job', j.jobname, 'ativo', j.active, 'execucoes', x.n, 'falhas', x.f, 'ultima_falha', x.msg)), '[]')
       from cron.job j left join lateral (
         select count(*) as n, count(*) filter (where d.status <> 'succeeded') as f,
                (array_agg(left(d.return_message, 200) order by d.start_time desc) filter (where d.status <> 'succeeded'))[1] as msg
           from cron.job_run_details d where d.jobid = j.jobid and d.start_time > now() - interval '7 days') x on true),
   'alertas', jsonb_build_object(
     'fila_parada_mais_de_30_min', (select count(*) from internal.alert_queue where not done and created_at < now() - interval '30 minutes'),
     'com_falha_de_email_7_dias', (select count(*) from internal.alert_queue where mail_fail > 0 and created_at > now() - interval '7 days')),
   'comunidade', jsonb_build_object(
     'contas_novas', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
     'resenhas_novas', (select count(*) from public.reviews where created_at > now() - interval '7 days'),
     'topicos_novos', (select count(*) from public.threads where created_at > now() - interval '7 days'),
     'respostas_novas', (select count(*) from public.replies where created_at > now() - interval '7 days'),
     'denuncias', (select coalesce(jsonb_agg(jsonb_build_object('quando', rp.created_at, 'tipo', rp.kind, 'motivo', rp.reason, 'observacao', left(rp.note, 300), 'id_alvo', rp.target_id,
          'autor', pf.username, 'texto_denunciado', left(coalesce(rv.title || ': ' || rv.body, th.title || ': ' || th.body, re.body), 500)) order by rp.created_at desc), '[]')
        from public.reports rp
        left join public.reviews rv on rp.kind = 'review' and rv.id = rp.target_id
        left join public.threads th on rp.kind = 'thread' and th.id = rp.target_id
        left join public.replies re on rp.kind = 'reply' and re.id = rp.target_id
        left join public.profiles pf on pf.id = coalesce(rv.user_id, th.user_id, re.user_id)
        where rp.created_at > now() - interval '7 days'),
     'resenhas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'jogo', game_id, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.reviews r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 40) q),
     'topicos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'categoria', category, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select t.*, p.username as u from public.threads t left join public.profiles p on p.id = t.user_id where t.created_at > now() - interval '7 days' order by t.created_at desc limit 30) q),
     'respostas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'texto', left(body, 400)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.replies r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 60) q))
  );
end $$;

revoke all on function internal.steam_faixa(jsonb), internal.discover_steam_games(int, int, int), internal.audit_steam_content(int, boolean), internal.revisao_semanal() from public, anon, authenticated;

-- ===== Migração 12 (código) =====
-- Migração 12: preenche dev, ano e gêneros dos 22 jogos fixos (antes só existiam no front-end), para a página de cada jogo poder ser montada no servidor.
update public.game_steam set dev='Supergiant Games', release_year=2020, genres=array['Roguelike','Ação']::text[] where game_id='hades' and source='manual' and dev is null;
update public.game_steam set dev='FromSoftware', release_year=2022, genres=array['Ação','RPG']::text[] where game_id='elden' and source='manual' and dev is null;
update public.game_steam set dev='Larian Studios', release_year=2023, genres=array['RPG','Turnos']::text[] where game_id='bg3' and source='manual' and dev is null;
update public.game_steam set dev='ConcernedApe', release_year=2016, genres=array['Simulação','Indie']::text[] where game_id='stardew' and source='manual' and dev is null;
update public.game_steam set dev='Team Cherry', release_year=2017, genres=array['Metroidvania','Ação']::text[] where game_id='hollow' and source='manual' and dev is null;
update public.game_steam set dev='Maddy Makes Games', release_year=2018, genres=array['Plataforma','Indie']::text[] where game_id='celeste' and source='manual' and dev is null;
update public.game_steam set dev='ZA/UM', release_year=2019, genres=array['RPG','Narrativo']::text[] where game_id='disco' and source='manual' and dev is null;
update public.game_steam set dev='CD Projekt RED', release_year=2020, genres=array['RPG','Mundo aberto']::text[] where game_id='cp' and source='manual' and dev is null;
update public.game_steam set dev='CD Projekt RED', release_year=2015, genres=array['RPG','Mundo aberto']::text[] where game_id='w3' and source='manual' and dev is null;
update public.game_steam set dev='LocalThunk', release_year=2024, genres=array['Roguelike','Cartas']::text[] where game_id='balatro' and source='manual' and dev is null;
update public.game_steam set dev='Valve', release_year=2011, genres=array['Puzzle','Primeira pessoa']::text[] where game_id='portal2' and source='manual' and dev is null;
update public.game_steam set dev='Valve', release_year=2023, genres=array['FPS','Competitivo']::text[] where game_id='cs2' and source='manual' and dev is null;
update public.game_steam set dev='Valve', release_year=2013, genres=array['MOBA','Competitivo']::text[] where game_id='dota2' and source='manual' and dev is null;
update public.game_steam set dev='Digital Extremes', release_year=2013, genres=array['Ação','Cooperativo']::text[] where game_id='warframe' and source='manual' and dev is null;
update public.game_steam set dev='Epic Games', release_year=2017, genres=array['Battle royale','Cooperativo']::text[] where game_id='fortnite' and source='manual' and dev is null;
update public.game_steam set dev='Mega Crit', release_year=2019, genres=array['Roguelike','Cartas']::text[] where game_id='sts' and source='manual' and dev is null;
update public.game_steam set dev='Re-Logic', release_year=2011, genres=array['Sandbox','Aventura']::text[] where game_id='terraria' and source='manual' and dev is null;
update public.game_steam set dev='poncle', release_year=2022, genres=array['Roguelike','Ação']::text[] where game_id='vs' and source='manual' and dev is null;
update public.game_steam set dev='Rockstar Games', release_year=2018, genres=array['Ação','Mundo aberto']::text[] where game_id='rdr2' and source='manual' and dev is null;
update public.game_steam set dev='Santa Monica Studio', release_year=2018, genres=array['Ação','Aventura']::text[] where game_id='gow' and source='manual' and dev is null;
update public.game_steam set dev='Toby Fox', release_year=2015, genres=array['RPG','Indie']::text[] where game_id='undertale' and source='manual' and dev is null;
update public.game_steam set dev='Nintendo', release_year=2023, genres=array['Aventura','Mundo aberto']::text[] where game_id='totk' and source='manual' and dev is null;
update public.game_steam set dev='Playground Games', release_year=2021, genres=array['Corrida','Mundo aberto']::text[] where game_id='fh5' and source='manual' and dev is null;
update public.game_steam set dev='Zeekerss', release_year=2023, genres=array['Terror','Cooperativo']::text[] where game_id='lethal' and source='manual' and dev is null;

-- ===== Migração 13 (código) =====
-- Migração 13: contagem de visitas sem cookies e sem dados pessoais.
-- Só guarda contadores por dia (página, jogo, origem, aparelho, clique para loja). Não guarda IP, nem identificador, nem conta.
create table if not exists public.visit_stats (
  day  date    not null default ((now() at time zone 'America/Bahia')::date),
  kind text    not null check (kind in ('pv', 'game', 'visit', 'ref', 'src', 'disp', 'out')),
  key  text    not null check (char_length(key) between 1 and 80),
  n    integer not null default 0,
  primary key (day, kind, key)
);
alter table public.visit_stats enable row level security;
revoke all on public.visit_stats from anon, authenticated;
-- Sem política de leitura ou escrita: ninguém mexe pela API. Só a função abaixo grava, e a leitura é feita no SQL Editor
-- ou pelo relatório semanal (internal.revisao_semanal).

create or replace function public.track_visit(p_kind text, p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text := left(coalesce(btrim(p_key), ''), 80);
  d date := (now() at time zone 'America/Bahia')::date;
begin
  if p_kind is null or p_kind not in ('pv', 'game', 'visit', 'ref', 'src', 'disp', 'out') then return; end if;
  if k = '' then return; end if;
  if p_kind = 'pv' and k not in ('home', 'ranking', 'promocoes', 'precos', 'comunidade', 'termos', 'privacidade', 'jogo', 'outro') then return; end if;
  if p_kind = 'disp' and k not in ('celular', 'computador') then return; end if;
  if p_kind = 'visit' then k := 'acesso'; end if;
  if p_kind = 'game' and not exists (select 1 from public.game_steam g where g.game_id = k) then return; end if;
  if p_kind in ('ref', 'src', 'out') then
    k := lower(k);
    if k !~ '^[a-z0-9_.:|-]{1,80}$' then return; end if;
    -- teto de chaves diferentes por dia e por tipo, para ninguém encher a tabela com texto aleatório
    if not exists (select 1 from public.visit_stats v where v.day = d and v.kind = p_kind and v.key = k)
       and (select count(*) from public.visit_stats v where v.day = d and v.kind = p_kind) >= 200 then
      k := 'outros';
    end if;
  end if;
  insert into public.visit_stats as v (day, kind, key, n) values (d, p_kind, k, 1)
  on conflict (day, kind, key) do update set n = v.n + 1;
end $$;

revoke all on function public.track_visit(text, text) from public;
grant execute on function public.track_visit(text, text) to anon, authenticated;

-- Relatório semanal ganha o resumo de visitas dos últimos 7 dias.
create or replace function internal.revisao_semanal()
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  return jsonb_build_object(
   'gerado_em', to_char(now() at time zone 'America/Bahia', 'YYYY-MM-DD HH24:MI') || ' (Bahia)',
   'catalogo', jsonb_build_object(
     'total', (select count(*) from public.game_steam),
     'visiveis', (select count(*) from public.game_steam where not hidden),
     'escondidos', (select coalesce(jsonb_agg(game_id || ' ' || coalesce(name, '') || coalesce(' (' || content_note || ')', '')), '[]') from public.game_steam where hidden),
     'novos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'nome', name, 'estudio', dev, 'ano', release_year, 'generos', genres, 'descritores', content_note, 'faixa_etaria', age_rating, 'tem_capa', cover_url is not null) order by added_at), '[]') from public.game_steam where source = 'auto' and added_at > now() - interval '7 days'),
     'sem_capa', (select count(*) from public.game_steam where not hidden and source = 'auto' and cover_url is null),
     'sem_faixa_etaria', (select count(*) from public.game_steam where not hidden and age_rating is null),
     'com_erro', (select coalesce(jsonb_agg(jsonb_build_object('id', game_id, 'erro', last_error)), '[]') from public.game_steam where last_error is not null),
     'precos_defasados_6h', (select count(*) from public.game_steam where prices_checked_at is null or prices_checked_at < now() - interval '6 hours'),
     'avaliacoes_defasadas_12h', (select count(*) from public.game_steam where reviews_checked_at is null or reviews_checked_at < now() - interval '12 hours'),
     'conteudo_sem_conferir_7_dias', (select count(*) from public.game_steam where not hidden and (content_checked_at is null or content_checked_at < now() - interval '7 days')),
     'ultima_busca', (select value from internal.config where key = 'ultima_busca'),
     'recusados_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('motivo', m, 'n', n)), '[]') from (select regexp_replace(motivo, ' \(\d+\)', '') as m, count(*) as n from internal.steam_rejected where created_at > now() - interval '7 days' group by 1 order by 2 desc limit 15) q)),
   'monitoramento_automatico_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('quando', quando, 'tipo', tipo, 'alvo', alvo, 'motivo', motivo) order by quando), '[]') from internal.moderation_log where quando > now() - interval '7 days'),
   'agendamentos_7_dias', (select coalesce(jsonb_agg(jsonb_build_object('job', j.jobname, 'ativo', j.active, 'execucoes', x.n, 'falhas', x.f, 'ultima_falha', x.msg)), '[]')
       from cron.job j left join lateral (
         select count(*) as n, count(*) filter (where d.status <> 'succeeded') as f,
                (array_agg(left(d.return_message, 200) order by d.start_time desc) filter (where d.status <> 'succeeded'))[1] as msg
           from cron.job_run_details d where d.jobid = j.jobid and d.start_time > now() - interval '7 days') x on true),
   'alertas', jsonb_build_object(
     'fila_parada_mais_de_30_min', (select count(*) from internal.alert_queue where not done and created_at < now() - interval '30 minutes'),
     'com_falha_de_email_7_dias', (select count(*) from internal.alert_queue where mail_fail > 0 and created_at > now() - interval '7 days')),
   'visitas_7_dias', jsonb_build_object(
     'acessos', (select coalesce(sum(n), 0) from public.visit_stats where kind = 'visit' and day >= (now() at time zone 'America/Bahia')::date - 6),
     'acessos_por_dia', (select coalesce(jsonb_object_agg(day, n order by day), '{}') from (select day, sum(n) as n from public.visit_stats where kind = 'visit' and day >= (now() at time zone 'America/Bahia')::date - 6 group by day) q),
     'paginas_abertas', (select coalesce(jsonb_object_agg(key, n order by n desc), '{}') from (select key, sum(n) as n from public.visit_stats where kind = 'pv' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key) q),
     'aparelhos', (select coalesce(jsonb_object_agg(key, n), '{}') from (select key, sum(n) as n from public.visit_stats where kind = 'disp' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key) q),
     'jogos_mais_vistos', (select coalesce(jsonb_agg(jsonb_build_object('jogo', key, 'nome', nome, 'vistas', n) order by n desc), '[]') from (select s.key, g.name as nome, s.n from (select key, sum(n) as n from public.visit_stats where kind = 'game' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key order by 2 desc limit 10) s left join public.game_steam g on g.game_id = s.key) q),
     'de_onde_vieram', (select coalesce(jsonb_agg(jsonb_build_object('origem', key, 'acessos', n) order by n desc), '[]') from (select key, sum(n) as n from public.visit_stats where kind = 'ref' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key order by 2 desc limit 10) q),
     'campanhas', (select coalesce(jsonb_agg(jsonb_build_object('campanha', key, 'acessos', n) order by n desc), '[]') from (select key, sum(n) as n from public.visit_stats where kind = 'src' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key order by 2 desc limit 10) q),
     'cliques_para_lojas', (select coalesce(jsonb_agg(jsonb_build_object('destino', key, 'cliques', n) order by n desc), '[]') from (select key, sum(n) as n from public.visit_stats where kind = 'out' and day >= (now() at time zone 'America/Bahia')::date - 6 group by key order by 2 desc limit 10) q)),
   'comunidade', jsonb_build_object(
     'contas_novas', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
     'resenhas_novas', (select count(*) from public.reviews where created_at > now() - interval '7 days'),
     'topicos_novos', (select count(*) from public.threads where created_at > now() - interval '7 days'),
     'respostas_novas', (select count(*) from public.replies where created_at > now() - interval '7 days'),
     'denuncias', (select coalesce(jsonb_agg(jsonb_build_object('quando', rp.created_at, 'tipo', rp.kind, 'motivo', rp.reason, 'observacao', left(rp.note, 300), 'id_alvo', rp.target_id,
          'autor', pf.username, 'texto_denunciado', left(coalesce(rv.title || ': ' || rv.body, th.title || ': ' || th.body, re.body), 500)) order by rp.created_at desc), '[]')
        from public.reports rp
        left join public.reviews rv on rp.kind = 'review' and rv.id = rp.target_id
        left join public.threads th on rp.kind = 'thread' and th.id = rp.target_id
        left join public.replies re on rp.kind = 'reply' and re.id = rp.target_id
        left join public.profiles pf on pf.id = coalesce(rv.user_id, th.user_id, re.user_id)
        where rp.created_at > now() - interval '7 days'),
     'resenhas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'jogo', game_id, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.reviews r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 40) q),
     'topicos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'categoria', category, 'titulo', title, 'texto', left(body, 500)) order by created_at desc), '[]')
        from (select t.*, p.username as u from public.threads t left join public.profiles p on p.id = t.user_id where t.created_at > now() - interval '7 days' order by t.created_at desc limit 30) q),
     'respostas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', u, 'texto', left(body, 400)) order by created_at desc), '[]')
        from (select r.*, p.username as u from public.replies r left join public.profiles p on p.id = r.user_id where r.created_at > now() - interval '7 days' order by r.created_at desc limit 60) q))
  );
end $$;

revoke all on function internal.revisao_semanal() from public, anon, authenticated;


-- =====================================================================
-- Migração 14: data de publicação sempre do servidor
-- =====================================================================
-- Sem isto, alguém podia mandar uma data no passado (para escapar do limite por hora)
-- ou no futuro (para ficar sempre no topo de "Mais recentes").

create or replace function public.enforce_post_limit()
returns trigger language plpgsql set search_path = '' as $$
declare
  uid uuid;
  n int;
  lim int;
begin
  new.created_at := now();
  uid := coalesce((to_jsonb(new)->>'user_id')::uuid, (to_jsonb(new)->>'reporter_id')::uuid);
  lim := case tg_table_name when 'threads' then 5 when 'replies' then 30 when 'reviews' then 10 else 20 end;
  execute format(
    'select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 hour''',
    tg_table_name,
    case when tg_table_name = 'reports' then 'reporter_id' else 'user_id' end
  ) into n using uid;
  if n >= lim then
    raise exception 'limite_de_postagens' using errcode = 'P0001';
  end if;
  return new;
end $$;


-- =====================================================================
-- Migração 15: imagem horizontal da Steam para a prévia de compartilhamento
-- =====================================================================
-- Não muda a capa do site (que segue usando cover_url ou a capa embutida);
-- só a imagem que aparece quando alguém compartilha /jogo/<id> no WhatsApp ou nas redes.

alter table public.game_steam add column if not exists share_image text;

create or replace function internal.fill_share_images(p_max int default 30)
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  j jsonb;
  u text;
  n int := 0;
begin
  for r in
    select game_id, appid from public.game_steam
    where share_image is null and appid is not null and not hidden
    order by popularity_rank nulls last, game_id
    limit greatest(1, least(p_max, 60))
  loop
    j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || r.appid || '&filters=basic&cc=br&l=portuguese');
    u := j #>> array[r.appid::text, 'data', 'header_image'];
    if u ~ '^https://[A-Za-z0-9.-]*steamstatic\.com/[A-Za-z0-9_./%?=&-]*$' then
      update public.game_steam set share_image = u where game_id = r.game_id;
      n := n + 1;
    end if;
    perform pg_sleep(0.3);
  end loop;
  return n;
end $$;

revoke all on function internal.fill_share_images(int) from public, anon, authenticated;

-- O job diário de jogos novos também preenche a imagem dos que entrarem.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'veredito-novos-jogos'),
  command := 'select internal.discover_steam_games(); select internal.fill_share_images(30);'
);


-- =====================================================================
-- Migração 16: entrar com Google, Discord e Steam
-- =====================================================================
-- Quem entra por uma conta externa ganha um nome provisório (jogador_xxxxxxxxxx) e só publica
-- depois de completar o cadastro: nome de usuário, 14 anos ou mais e aceite dos Termos.
-- A Steam usa a função steam-login (supabase/functions/steam-login) e a tabela internal.steam_links.
-- Contas criadas só com a Steam têm e-mail provisório <steamid>@steam.vereditogame.com.br (não recebe e-mail).

alter table public.profiles add column if not exists setup_done boolean not null default true;
alter table public.profiles add column if not exists age_confirmed_at timestamptz;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  tv text := nullif(new.raw_user_meta_data->>'terms_version', '');
  un text := nullif(new.raw_user_meta_data->>'username', '');
  ida text := coalesce(new.raw_user_meta_data->>'age_min', '');
  idade boolean := ida ~ '^[0-9]{1,3}$' and ida::int >= 14;
  pronto boolean;
begin
  -- pelo formulário do site vêm nome, versão dos termos e idade; por Google, Discord ou Steam, não
  pronto := un is not null and tv is not null and idade;
  if un is null then
    un := 'jogador_' || left(replace(new.id::text, '-', ''), 10);
  end if;
  insert into public.profiles (id, username, terms_version, terms_accepted_at, setup_done, age_confirmed_at)
  values (new.id, un,
          case when pronto then tv end,
          case when pronto then now() end,
          pronto,
          case when pronto then now() end);
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;

create or replace function public.complete_profile(p_username text, p_age_ok boolean, p_terms_version text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  feito boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select setup_done into feito from public.profiles where id = uid;
  if feito is null then raise exception 'sem_perfil'; end if;
  if feito then return 'ja_feito'; end if;
  if not coalesce(p_age_ok, false) then raise exception 'idade_minima'; end if;
  if coalesce(p_terms_version, '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}([.][0-9]{1,3})?$' then raise exception 'termos'; end if;
  if coalesce(p_username, '') !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'nome_invalido'; end if;
  if exists (select 1 from public.profiles where lower(username) = lower(p_username) and id <> uid) then
    raise exception 'nome_em_uso';
  end if;
  update public.profiles
     set username = p_username, terms_version = p_terms_version, terms_accepted_at = now(),
         age_confirmed_at = now(), setup_done = true
   where id = uid;
  return 'ok';
end $$;
revoke all on function public.complete_profile(text, boolean, text) from public, anon;
grant execute on function public.complete_profile(text, boolean, text) to authenticated;

create or replace function public.enforce_post_limit()
returns trigger language plpgsql set search_path = '' as $$
declare
  uid uuid;
  n int;
  lim int;
begin
  new.created_at := now();
  uid := coalesce((to_jsonb(new)->>'user_id')::uuid, (to_jsonb(new)->>'reporter_id')::uuid);
  if exists (select 1 from public.profiles where id = uid and not setup_done) then
    raise exception 'cadastro_incompleto' using errcode = 'P0001';
  end if;
  lim := case tg_table_name when 'threads' then 5 when 'replies' then 30 when 'reviews' then 10 else 20 end;
  execute format(
    'select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 hour''',
    tg_table_name,
    case when tg_table_name = 'reports' then 'reporter_id' else 'user_id' end
  ) into n using uid;
  if n >= lim then
    raise exception 'limite_de_postagens' using errcode = 'P0001';
  end if;
  return new;
end $$;

create table if not exists internal.steam_links (
  steam_id text primary key check (steam_id ~ '^[0-9]{17}$'),
  user_id uuid unique references auth.users(id) on delete cascade,
  linked_at timestamptz not null default now()
);
alter table internal.steam_links enable row level security;

create or replace function public.steam_link_get(p_steam text)
returns uuid language sql security definer set search_path = '' as $$
  select user_id from internal.steam_links where steam_id = p_steam and user_id is not null;
$$;

create or replace function public.steam_link_set(p_steam text, p_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
begin
  if p_steam !~ '^[0-9]{17}$' or p_user is null then raise exception 'dados'; end if;
  select user_id into dono from internal.steam_links where steam_id = p_steam;
  if dono is not null and dono <> p_user then return 'steam_de_outra_conta'; end if;
  if exists (select 1 from internal.steam_links where user_id = p_user and steam_id <> p_steam) then
    return 'conta_ja_tem_steam';
  end if;
  insert into internal.steam_links (steam_id, user_id) values (p_steam, p_user)
  on conflict (steam_id) do update set user_id = excluded.user_id, linked_at = now();
  return 'ok';
end $$;

create or replace function public.steam_user_by_placeholder(p_steam text)
returns uuid language sql security definer set search_path = '' as $$
  select id from auth.users
  where p_steam ~ '^[0-9]{17}$' and email = p_steam || '@steam.vereditogame.com.br';
$$;

revoke all on function public.steam_link_get(text) from public, anon, authenticated;
revoke all on function public.steam_link_set(text, uuid) from public, anon, authenticated;
revoke all on function public.steam_user_by_placeholder(text) from public, anon, authenticated;
grant execute on function public.steam_link_get(text) to service_role;
grant execute on function public.steam_link_set(text, uuid) to service_role;
grant execute on function public.steam_user_by_placeholder(text) to service_role;

create or replace function public.my_account()
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username,
    'setup_done', p.setup_done,
    'steam', (select l.steam_id from internal.steam_links l where l.user_id = p.id),
    'sem_email', coalesce(u.email, '') like '%@steam.vereditogame.com.br' or u.email is null
  )
  from public.profiles p join auth.users u on u.id = p.id
  where p.id = (select auth.uid());
$$;
revoke all on function public.my_account() from public, anon;
grant execute on function public.my_account() to authenticated;

create or replace function public.unlink_my_steam()
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  outro boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select (u.email is not null and u.email not like '%@steam.vereditogame.com.br')
         or exists (select 1 from auth.identities i where i.user_id = u.id and i.provider in ('google', 'discord'))
    into outro
    from auth.users u where u.id = uid;
  if not coalesce(outro, false) then raise exception 'unica_forma_de_entrar'; end if;
  update internal.steam_links set user_id = null where user_id = uid;
  return 'ok';
end $$;
revoke all on function public.unlink_my_steam() from public, anon;
grant execute on function public.unlink_my_steam() to authenticated;

-- Alertas nunca vão para o e-mail provisório das contas só-Steam.
do $$
declare
  d text := pg_get_functiondef('public.alert_claim'::regproc);
  velho text := 'and au.email_confirmed_at is not null then au.email end';
  novo text := 'and au.email_confirmed_at is not null and au.email not like ''%@steam.vereditogame.com.br'' then au.email end';
begin
  if position('steam.vereditogame' in d) > 0 then return; end if;
  if position(velho in d) = 0 then raise exception 'trecho do alert_claim não encontrado'; end if;
  execute replace(d, velho, novo);
end $$;

-- =====================================================================
-- Migração 17: personalização de perfil (avatar com cor e ícone, frase, jogo favorito e onde joga).
alter table public.profiles
  add column if not exists avatar_cor text not null default 'azul',
  add column if not exists avatar_icone text not null default 'controle',
  add column if not exists frase text,
  add column if not exists jogo_favorito text,
  add column if not exists plataforma text,
  add column if not exists perfil_em timestamptz;

alter table public.profiles
  add constraint profiles_avatar_cor_ok check (avatar_cor in ('azul','dourado','verde','roxo','vermelho','turquesa','branco','amarelo')),
  add constraint profiles_avatar_icone_ok check (avatar_icone in ('controle','espada','escudo','estrela','raio','coroa','dado','coracao')),
  add constraint profiles_frase_ok check (frase is null or char_length(frase) between 1 and 80),
  add constraint profiles_plataforma_ok check (plataforma is null or plataforma in ('pc','playstation','xbox','switch','celular')),
  add constraint profiles_favorito_ok check (jogo_favorito is null or jogo_favorito ~ '^[a-z0-9-]{1,60}$');

-- quem visita pode ver o visual do perfil (não há dado pessoal aqui); perfil_em fica só para a moderação
grant select (avatar_cor, avatar_icone, frase, jogo_favorito, plataforma) on public.profiles to anon, authenticated;

-- a pessoa só muda o próprio perfil, por esta função (não há permissão de update direto na tabela)
create or replace function public.update_profile_look(p_cor text, p_icone text, p_frase text, p_favorito text, p_plataforma text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  uid uuid := (select auth.uid());
  f text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = uid and setup_done) then raise exception 'cadastro_incompleto'; end if;
  if coalesce(p_cor, '') not in ('azul','dourado','verde','roxo','vermelho','turquesa','branco','amarelo') then raise exception 'cor_invalida'; end if;
  if coalesce(p_icone, '') not in ('controle','espada','escudo','estrela','raio','coroa','dado','coracao') then raise exception 'icone_invalido'; end if;
  f := nullif(btrim(regexp_replace(coalesce(p_frase, ''), '[[:space:]]+', ' ', 'g')), '');
  if f is not null and char_length(f) > 80 then raise exception 'frase_longa'; end if;
  if f is not null and f ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$)|@[a-z0-9_.-]+[.][a-z])' then raise exception 'frase_link'; end if;
  if p_favorito is not null and p_favorito <> '' and not exists (select 1 from public.game_steam where game_id = p_favorito and not hidden) then raise exception 'jogo_invalido'; end if;
  if p_plataforma is not null and p_plataforma <> '' and p_plataforma not in ('pc','playstation','xbox','switch','celular') then raise exception 'plataforma_invalida'; end if;
  update public.profiles
     set avatar_cor = p_cor, avatar_icone = p_icone, frase = f,
         jogo_favorito = nullif(p_favorito, ''), plataforma = nullif(p_plataforma, ''), perfil_em = now()
   where id = uid;
  return 'ok';
end $function$;
revoke all on function public.update_profile_look(text, text, text, text, text) from public, anon;
grant execute on function public.update_profile_look(text, text, text, text, text) to authenticated;

-- "minha conta" passa a devolver também o visual do perfil
create or replace function public.my_account()
returns jsonb
language sql
security definer
set search_path to ''
as $function$
  select jsonb_build_object(
    'username', p.username,
    'setup_done', p.setup_done,
    'steam', (select l.steam_id from internal.steam_links l where l.user_id = p.id),
    'sem_email', coalesce(u.email, '') like '%@steam.vereditogame.com.br' or u.email is null,
    'avatar_cor', p.avatar_cor,
    'avatar_icone', p.avatar_icone,
    'frase', p.frase,
    'jogo_favorito', p.jogo_favorito,
    'plataforma', p.plataforma,
    'desde', p.created_at
  )
  from public.profiles p join auth.users u on u.id = p.id
  where p.id = (select auth.uid());
$function$;

-- revisão semanal: frases de perfil mudadas na semana entram na moderação
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('internal.revisao_semanal()'::regprocedure);
  n := replace(d, $a$'contas_novas', (select count(*) from public.profiles where created_at > now() - interval '7 days'),$a$,
    $b$'contas_novas', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
     'frases_perfil', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'autor', username, 'frase', frase) order by perfil_em desc), '[]')
        from (select id, username, frase, perfil_em from public.profiles where frase is not null and perfil_em > now() - interval '7 days' order by perfil_em desc limit 60) q),$b$);
  if n = d then raise exception 'revisao_semanal: trecho não encontrado'; end if;
  execute n;
end $$;

-- =====================================================================
-- Migração 18: voto "Útil" de verdade, conquistas e molduras do perfil
-- =====================================================================
-- Até aqui o botão "Útil" só ficava guardado no aparelho. Agora o voto vai para a conta:
-- uma vez por resenha, nunca na própria, e a resenha guarda o total (coluna uteis).
-- Conquistas (selos) e molduras do avatar:
--   primeira  Primeira resenha        1 resenha
--   critico   Crítico                 10 resenhas
--   cem       Cem votos úteis         100 votos úteis válidos
--   cacador   Caçador de promoções    5 avisos de promoção recebidos
--   conversa  Conversador             10 respostas na comunidade
--   moldura_rara / moldura_epica / moldura_lendaria: 25 / 100 / 500 votos úteis válidos
-- Voto válido: dado por outra pessoa cuja conta tinha pelo menos 7 dias no momento do voto.
-- Uma conquista ganha fica guardada em internal.conquistas, mesmo que os números caiam depois.
-- Para retirar uma conquista (trapaça): delete from internal.conquistas where user_id = '...' and codigo = '...';
-- (se for uma moldura em uso, o perfil volta para "sem moldura" sozinho).

-- ---------------------------------------------------------------- votos úteis
alter table public.reviews add column if not exists uteis integer not null default 0;

create table if not exists public.review_votes (
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index if not exists review_votes_user_idx on public.review_votes (user_id);
alter table public.review_votes enable row level security;
revoke all on public.review_votes from public, anon, authenticated;
grant select, delete on public.review_votes to authenticated;
grant insert (review_id, user_id) on public.review_votes to authenticated;

drop policy if exists review_votes_select on public.review_votes;
create policy review_votes_select on public.review_votes for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists review_votes_insert on public.review_votes;
create policy review_votes_insert on public.review_votes for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists review_votes_delete on public.review_votes;
create policy review_votes_delete on public.review_votes for delete to authenticated
  using (user_id = (select auth.uid()));

-- Antes de gravar: cadastro completo, não votar na própria resenha, no máximo 60 votos por hora.
create or replace function internal.voto_antes()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  new.created_at := now();
  if not exists (select 1 from public.profiles where id = new.user_id and setup_done) then
    raise exception 'cadastro_incompleto' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.reviews where id = new.review_id and user_id = new.user_id) then
    raise exception 'voto_proprio' using errcode = 'P0001';
  end if;
  select count(*) into n from public.review_votes where user_id = new.user_id and created_at > now() - interval '1 hour';
  if n >= 60 then raise exception 'limite_de_votos' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists review_votes_antes on public.review_votes;
create trigger review_votes_antes before insert on public.review_votes
  for each row execute function internal.voto_antes();

-- ---------------------------------------------------------------- contador de avisos de promoção
create table if not exists internal.contador_promos (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  n integer not null default 0,
  atualizado timestamptz not null default now()
);
alter table internal.contador_promos enable row level security;
revoke all on internal.contador_promos from public, anon, authenticated;

-- ---------------------------------------------------------------- conquistas
create table if not exists internal.conquistas (
  user_id uuid not null references public.profiles(id) on delete cascade,
  codigo text not null check (codigo in ('primeira','critico','cem','cacador','conversa','moldura_rara','moldura_epica','moldura_lendaria')),
  em timestamptz not null default now(),
  primary key (user_id, codigo)
);
alter table internal.conquistas enable row level security;
revoke all on internal.conquistas from public, anon, authenticated;

alter table public.profiles add column if not exists moldura text not null default 'nenhuma';
alter table public.profiles drop constraint if exists profiles_moldura_check;
alter table public.profiles add constraint profiles_moldura_check check (moldura in ('nenhuma','rara','epica','lendaria'));
grant select (moldura) on public.profiles to anon, authenticated;

-- Números do perfil (os mesmos usados para as conquistas).
create or replace function internal.numeros_perfil(uid uuid, out resenhas int, out uteis int, out respostas int, out promos int)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.reviews where user_id = uid),
    (select count(*)::int from public.review_votes v
       join public.reviews r on r.id = v.review_id
       join public.profiles p on p.id = v.user_id
      where r.user_id = uid and v.user_id <> uid and p.created_at <= v.created_at - interval '7 days'),
    (select count(*)::int from public.replies where user_id = uid),
    coalesce((select n from internal.contador_promos where user_id = uid), 0);
$$;

-- Códigos que os números de hoje já liberam.
create or replace function internal.codigos_liberados(resenhas int, uteis int, respostas int, promos int)
returns text[] language sql immutable set search_path = '' as $$
  select array_remove(array[
    case when resenhas >= 1 then 'primeira' end,
    case when resenhas >= 10 then 'critico' end,
    case when uteis >= 100 then 'cem' end,
    case when promos >= 5 then 'cacador' end,
    case when respostas >= 10 then 'conversa' end,
    case when uteis >= 25 then 'moldura_rara' end,
    case when uteis >= 100 then 'moldura_epica' end,
    case when uteis >= 500 then 'moldura_lendaria' end
  ], null);
$$;

create or replace function internal.conferir_conquistas(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  if uid is null then return; end if;
  select * into s from internal.numeros_perfil(uid);
  insert into internal.conquistas (user_id, codigo)
  select uid, c from unnest(internal.codigos_liberados(s.resenhas, s.uteis, s.respostas, s.promos)) c
  where exists (select 1 from public.profiles where id = uid)
  on conflict do nothing;
end $$;

-- Gatilhos: contam o voto na resenha e conferem conquistas (nunca impedem a publicação).
create or replace function internal.voto_depois()
returns trigger language plpgsql security definer set search_path = '' as $$
declare autor uuid;
begin
  if tg_op = 'INSERT' then
    update public.reviews set uteis = uteis + 1 where id = new.review_id returning user_id into autor;
    begin perform internal.conferir_conquistas(autor);
    exception when others then raise warning 'conquistas (voto): %', sqlerrm; end;
    return new;
  else
    update public.reviews set uteis = greatest(uteis - 1, 0) where id = old.review_id;
    return old;
  end if;
end $$;
drop trigger if exists review_votes_depois on public.review_votes;
create trigger review_votes_depois after insert or delete on public.review_votes
  for each row execute function internal.voto_depois();

create or replace function internal.conquista_publicacao()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin perform internal.conferir_conquistas(new.user_id);
  exception when others then raise warning 'conquistas (%): %', tg_table_name, sqlerrm; end;
  return new;
end $$;
drop trigger if exists conquista_resenha on public.reviews;
create trigger conquista_resenha after insert on public.reviews
  for each row execute function internal.conquista_publicacao();
drop trigger if exists conquista_resposta on public.replies;
create trigger conquista_resposta after insert on public.replies
  for each row execute function internal.conquista_publicacao();
drop trigger if exists conquista_promos on internal.contador_promos;
create trigger conquista_promos after insert or update on internal.contador_promos
  for each row execute function internal.conquista_publicacao();

-- Se o dono retirar a moldura que a pessoa usa, o perfil volta para "sem moldura".
create or replace function internal.conquista_retirada()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.codigo like 'moldura_%' then
    update public.profiles set moldura = 'nenhuma'
     where id = old.user_id and moldura = substr(old.codigo, 9);
  end if;
  return old;
end $$;
drop trigger if exists conquista_retirada on internal.conquistas;
create trigger conquista_retirada after delete on internal.conquistas
  for each row execute function internal.conquista_retirada();

-- Avisos de promoção: o mesmo gatilho de antes, agora somando no contador de cada pessoa.
create or replace function internal.alert_promo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare hoje text := to_char((now() at time zone 'America/Bahia')::date, 'YYYY-MM-DD');
begin
  begin
    with ins as (
      insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
      select w.user_id, 'promo',
             'promo:' || new.game_id || ':' || new.discount_percent || ':' || hoje,
             coalesce(new.name, new.game_id) || ' está com ' || new.discount_percent || '% de desconto',
             'Agora por ' || internal.brl(new.price_final) || ' na Steam (antes ' || internal.brl(new.price_initial) || ').',
             '#jogo-' || new.game_id
      from public.wishlist w
      left join public.user_settings s on s.user_id = w.user_id
      where w.game_id = new.game_id
        and coalesce(s.prefs -> 'promo', 'true'::jsonb) <> 'false'::jsonb
      on conflict (user_id, dedupe) do nothing
      returning user_id
    )
    insert into internal.contador_promos (user_id, n)
    select user_id, count(*) from ins group by user_id
    on conflict (user_id) do update set n = internal.contador_promos.n + excluded.n, atualizado = now();
  exception when others then
    raise warning 'alert_promo: %', sqlerrm;
  end;
  return new;
end $$;

-- Avisos de promoção que já estão na fila (últimos 30 dias) entram no contador.
insert into internal.contador_promos (user_id, n)
select q.user_id, count(*) from internal.alert_queue q
 where q.kind = 'promo' and exists (select 1 from public.profiles p where p.id = q.user_id)
 group by q.user_id
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------- leitura pública das conquistas
-- Números de resenhas, votos e respostas vêm de conteúdo público. O de avisos de promoção
-- só aparece para a própria pessoa (para os outros, só o selo, se ganhou).
create or replace function public.perfil_conquistas(p_nome text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid; s record; eu boolean; ganhas text[];
begin
  select id into uid from public.profiles where lower(username) = lower(btrim(coalesce(p_nome, '')));
  if uid is null then return null; end if;
  select * into s from internal.numeros_perfil(uid);
  eu := uid = (select auth.uid());
  select array(select distinct c from (
      select codigo c from internal.conquistas where user_id = uid
      union all
      select unnest(internal.codigos_liberados(s.resenhas, s.uteis, s.respostas, s.promos))) x order by 1)
    into ganhas;
  return jsonb_build_object(
    'resenhas', s.resenhas, 'uteis', s.uteis, 'respostas', s.respostas,
    'promos', case when eu then s.promos end,
    'ganhas', to_jsonb(ganhas));
end $$;
revoke execute on function public.perfil_conquistas(text) from public;
grant execute on function public.perfil_conquistas(text) to anon, authenticated;

-- ---------------------------------------------------------------- personalizar: agora com moldura
drop function if exists public.update_profile_look(text, text, text, text, text);
create or replace function public.update_profile_look(p_cor text, p_icone text, p_frase text, p_favorito text, p_plataforma text, p_moldura text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  f text;
  m text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = uid and setup_done) then raise exception 'cadastro_incompleto'; end if;
  if coalesce(p_cor, '') not in ('azul','dourado','verde','roxo','vermelho','turquesa','branco','amarelo') then raise exception 'cor_invalida'; end if;
  if coalesce(p_icone, '') not in ('controle','espada','escudo','estrela','raio','coroa','dado','coracao') then raise exception 'icone_invalido'; end if;
  f := nullif(btrim(regexp_replace(coalesce(p_frase, ''), '[[:space:]]+', ' ', 'g')), '');
  if f is not null and char_length(f) > 80 then raise exception 'frase_longa'; end if;
  if f is not null and f ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$)|@[a-z0-9_.-]+[.][a-z])' then raise exception 'frase_link'; end if;
  if p_favorito is not null and p_favorito <> '' and not exists (select 1 from public.game_steam where game_id = p_favorito and not hidden) then raise exception 'jogo_invalido'; end if;
  if p_plataforma is not null and p_plataforma <> '' and p_plataforma not in ('pc','playstation','xbox','switch','celular') then raise exception 'plataforma_invalida'; end if;
  m := nullif(p_moldura, '');
  if m is not null then
    if m not in ('nenhuma','rara','epica','lendaria') then raise exception 'moldura_invalida'; end if;
    if m <> 'nenhuma' then
      perform internal.conferir_conquistas(uid);
      if not exists (select 1 from internal.conquistas where user_id = uid and codigo = 'moldura_' || m) then
        raise exception 'moldura_bloqueada';
      end if;
    end if;
  end if;
  update public.profiles
     set avatar_cor = p_cor, avatar_icone = p_icone, frase = f,
         jogo_favorito = nullif(p_favorito, ''), plataforma = nullif(p_plataforma, ''),
         moldura = coalesce(m, moldura), perfil_em = now()
   where id = uid;
  return 'ok';
end $$;
revoke execute on function public.update_profile_look(text, text, text, text, text, text) from public, anon;
grant execute on function public.update_profile_look(text, text, text, text, text, text) to authenticated;

create or replace function public.my_account()
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username,
    'setup_done', p.setup_done,
    'steam', (select l.steam_id from internal.steam_links l where l.user_id = p.id),
    'sem_email', coalesce(u.email, '') like '%@steam.vereditogame.com.br' or u.email is null,
    'avatar_cor', p.avatar_cor,
    'avatar_icone', p.avatar_icone,
    'frase', p.frase,
    'jogo_favorito', p.jogo_favorito,
    'plataforma', p.plataforma,
    'moldura', p.moldura,
    'desde', p.created_at
  )
  from public.profiles p join auth.users u on u.id = p.id
  where p.id = (select auth.uid());
$$;

-- Conquistas de quem já publicou antes desta migração.
select internal.conferir_conquistas(id) from public.profiles
 where exists (select 1 from public.reviews r where r.user_id = profiles.id)
    or exists (select 1 from public.replies r where r.user_id = profiles.id)
    or exists (select 1 from internal.contador_promos c where c.user_id = profiles.id);

-- ---------------------------------------------------------------- correção: publicar voltou a funcionar
-- A conferência de "cadastro completo" (Migração 16) lia profiles.setup_done com as permissões de quem publica,
-- e essa coluna não é visível para o público (Migração 3). Resultado: publicar resenha, tópico, resposta ou
-- denúncia dava "permission denied". A função passa a rodar com as permissões do dono do banco
-- (só lê o próprio perfil e conta as próprias publicações).
alter function public.enforce_post_limit() security definer;
revoke execute on function public.enforce_post_limit() from public, anon, authenticated;

-- =====================================================================
-- Migração 19: 👍 e 👎 nas resenhas ("Essa resenha ajudou?")
-- =====================================================================
-- O voto ganha um lado: positivo = útil (👍), falso = não útil (👎). Cada pessoa tem um voto por resenha
-- e pode trocar de lado. A resenha guarda os dois totais (uteis e nao_uteis), públicos.
-- Conquistas e molduras continuam contando só os 👍 (votos de 👎 não descontam nada).

alter table public.review_votes add column if not exists positivo boolean not null default true;
alter table public.reviews add column if not exists nao_uteis integer not null default 0;

grant insert (review_id, user_id, positivo) on public.review_votes to authenticated;
grant update (positivo) on public.review_votes to authenticated;
drop policy if exists review_votes_update on public.review_votes;
create policy review_votes_update on public.review_votes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Ao trocar de lado: a data do voto passa a ser a da troca (vale para a regra dos 7 dias e para o limite por hora).
create or replace function internal.voto_troca()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.review_id := old.review_id;
  new.user_id := old.user_id;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists review_votes_troca on public.review_votes;
create trigger review_votes_troca before update on public.review_votes
  for each row execute function internal.voto_troca();

create or replace function internal.voto_depois()
returns trigger language plpgsql security definer set search_path = '' as $$
declare autor uuid;
begin
  if tg_op = 'INSERT' then
    if new.positivo then
      update public.reviews set uteis = uteis + 1 where id = new.review_id returning user_id into autor;
      begin perform internal.conferir_conquistas(autor);
      exception when others then raise warning 'conquistas (voto): %', sqlerrm; end;
    else
      update public.reviews set nao_uteis = nao_uteis + 1 where id = new.review_id;
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    if new.positivo is distinct from old.positivo then
      if new.positivo then
        update public.reviews set uteis = uteis + 1, nao_uteis = greatest(nao_uteis - 1, 0)
         where id = new.review_id returning user_id into autor;
        begin perform internal.conferir_conquistas(autor);
        exception when others then raise warning 'conquistas (voto): %', sqlerrm; end;
      else
        update public.reviews set uteis = greatest(uteis - 1, 0), nao_uteis = nao_uteis + 1 where id = new.review_id;
      end if;
    end if;
    return new;
  else
    if old.positivo then
      update public.reviews set uteis = greatest(uteis - 1, 0) where id = old.review_id;
    else
      update public.reviews set nao_uteis = greatest(nao_uteis - 1, 0) where id = old.review_id;
    end if;
    return old;
  end if;
end $$;
drop trigger if exists review_votes_depois on public.review_votes;
create trigger review_votes_depois after insert or update or delete on public.review_votes
  for each row execute function internal.voto_depois();

-- Só 👍 contam para conquistas e molduras.
create or replace function internal.numeros_perfil(uid uuid, out resenhas int, out uteis int, out respostas int, out promos int)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.reviews where user_id = uid),
    (select count(*)::int from public.review_votes v
       join public.reviews r on r.id = v.review_id
       join public.profiles p on p.id = v.user_id
      where r.user_id = uid and v.positivo and v.user_id <> uid and p.created_at <= v.created_at - interval '7 days'),
    (select count(*)::int from public.replies where user_id = uid),
    coalesce((select n from internal.contador_promos where user_id = uid), 0);
$$;

-- =====================================================================
-- Migração 20: capas atualizadas dos jogos automáticos
-- =====================================================================
-- O endereço antigo da capa vertical (.../apps/<id>/library_600x900.jpg) às vezes guarda uma imagem velha ou
-- um quadro vazio (foi o caso do Battlefield 6: 1,6 KB de 2024). A loja da Steam informa o arquivo atual
-- (com um código no caminho) pela API IStoreBrowseService/GetItems, sem chave.
-- Esta função pergunta à Steam, de uma vez, a capa atual de até 100 jogos automáticos (os conferidos há
-- mais tempo primeiro) e atualiza cover_url. Roda todo dia, logo depois da busca de jogos novos.

alter table public.game_steam add column if not exists cover_checked_at timestamptz;

create or replace function internal.atualizar_capas(p_max int default 100)
returns int language plpgsql security definer set search_path = '' as $$
declare apps int[]; ids jsonb; j jsonb; it jsonb; f text; url text; n int := 0;
begin
  select array_agg(appid) into apps from (
    select appid from public.game_steam
     where source = 'auto' and not hidden and appid is not null
     order by cover_checked_at nulls first, appid
     limit greatest(1, least(coalesce(p_max, 100), 200))) x;
  if apps is null then return 0; end if;
  select jsonb_agg(jsonb_build_object('appid', a)) into ids from unnest(apps) a;
  j := internal.http_json('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' ||
         extensions.urlencode(jsonb_build_object('ids', ids,
           'context', jsonb_build_object('language', 'brazilian', 'country_code', 'BR'),
           'data_request', jsonb_build_object('include_assets', true))::text));
  if j ? '_erro' then raise warning 'atualizar_capas: %', j->>'_erro'; return 0; end if;
  for it in select x from jsonb_array_elements(coalesce(j #> '{response,store_items}', '[]'::jsonb)) x loop
    f := it #>> '{assets,library_capsule}';
    if f is not null and f ~ '^[A-Za-z0-9/_.-]+[.](jpg|png)$' and coalesce(it->>'appid', '') ~ '^[0-9]{1,9}$' then
      url := 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || (it->>'appid') || '/' || f;
      update public.game_steam set cover_url = url
       where appid = (it->>'appid')::int and source = 'auto' and cover_url is distinct from url;
      if found then n := n + 1; end if;
    end if;
  end loop;
  update public.game_steam set cover_checked_at = now() where appid = any(apps);
  return n;
end $$;
revoke all on function internal.atualizar_capas(int) from public, anon, authenticated;

select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'veredito-novos-jogos'),
  command := 'select internal.discover_steam_games(); select internal.atualizar_capas(100); select internal.fill_share_images(30);'
);

-- Primeira passada: todas as capas automáticas.
select internal.atualizar_capas(100);

-- =====================================================================
-- Migração 21: contas só para maiores de 18 anos (decisão de 21/11/2026 para a abertura)
-- =====================================================================
-- Ler o site continua livre para qualquer idade. O cadastro pelo formulário precisa trazer age_min >= 18;
-- se vier menos (por exemplo, de uma página antiga em cache), a conta nasce com o cadastro incompleto e a
-- pessoa precisa confirmar os 18 anos na tela de concluir cadastro antes de publicar ou votar.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  tv text := nullif(new.raw_user_meta_data->>'terms_version', '');
  un text := nullif(new.raw_user_meta_data->>'username', '');
  ida text := coalesce(new.raw_user_meta_data->>'age_min', '');
  idade boolean := ida ~ '^[0-9]{1,3}$' and ida::int >= 18;
  pronto boolean;
begin
  -- pelo formulário do site vêm nome, versão dos termos e idade; por Google, Discord ou Steam, não
  pronto := un is not null and tv is not null and idade;
  if un is null then
    un := 'jogador_' || left(replace(new.id::text, '-', ''), 10);
  end if;
  insert into public.profiles (id, username, terms_version, terms_accepted_at, setup_done, age_confirmed_at)
  values (new.id, un,
          case when pronto then tv end,
          case when pronto then now() end,
          pronto,
          case when pronto then now() end);
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;

-- =====================================================================
-- Migração 22: selo e moldura "Fundador" para as 100 primeiras contas (decisão de 21/11/2026)
-- =====================================================================
-- Cada conta que conclui o cadastro (setup_done) recebe um número de 1 a 100, por ordem de chegada.
-- Quem tem número ganha a conquista "fundador" e a moldura "fundador". O número nunca é reaproveitado:
-- se a conta for apagada, a vaga fica vazia (user_id = null) e continua contando.

create table if not exists internal.fundadores (
  n integer primary key check (n between 1 and 100),
  user_id uuid unique references public.profiles(id) on delete set null,
  em timestamptz not null default now()
);
alter table internal.fundadores enable row level security;
revoke all on internal.fundadores from public, anon, authenticated;

alter table internal.conquistas drop constraint if exists conquistas_codigo_check;
alter table internal.conquistas add constraint conquistas_codigo_check check (codigo in
  ('primeira','critico','cem','cacador','conversa','fundador','moldura_rara','moldura_epica','moldura_lendaria','moldura_fundador'));
alter table public.profiles drop constraint if exists profiles_moldura_check;
alter table public.profiles add constraint profiles_moldura_check check (moldura in ('nenhuma','rara','epica','lendaria','fundador'));

create or replace function internal.virar_fundador(uid uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare num integer;
begin
  if uid is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('veredito-fundadores'));
  select n into num from internal.fundadores where user_id = uid;
  if num is null then
    select count(*) + 1 into num from internal.fundadores;
    if num > 100 then return null; end if;
    insert into internal.fundadores (n, user_id) values (num, uid);
  end if;
  insert into internal.conquistas (user_id, codigo) values (uid, 'fundador'), (uid, 'moldura_fundador')
  on conflict do nothing;
  return num;
end $$;
revoke all on function internal.virar_fundador(uuid) from public, anon, authenticated;

create or replace function internal.fundador_cadastro()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.setup_done and (tg_op = 'INSERT' or not coalesce(old.setup_done, false)) then
    begin perform internal.virar_fundador(new.id);
    exception when others then raise warning 'fundador: %', sqlerrm; end;
  end if;
  return new;
end $$;
drop trigger if exists fundador_cadastro on public.profiles;
create trigger fundador_cadastro after insert or update of setup_done on public.profiles
  for each row execute function internal.fundador_cadastro();

-- Quem já concluiu o cadastro antes da abertura entra primeiro, por ordem de criação.
do $$ declare r record; begin
  for r in select id from public.profiles where setup_done order by created_at, id loop
    perform internal.virar_fundador(r.id);
  end loop;
end $$;

-- Vagas restantes (público: aparece no cadastro e nos posts).
create or replace function public.fundador_vagas()
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, 100 - (select count(*)::int from internal.fundadores));
$$;
revoke all on function public.fundador_vagas() from public;
grant execute on function public.fundador_vagas() to anon, authenticated;

-- Perfil público: agora também traz o número de Fundador.
create or replace function public.perfil_conquistas(p_nome text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid; s record; eu boolean; ganhas text[];
begin
  select id into uid from public.profiles where lower(username) = lower(btrim(coalesce(p_nome, '')));
  if uid is null then return null; end if;
  select * into s from internal.numeros_perfil(uid);
  eu := uid = (select auth.uid());
  select array(select distinct c from (
      select codigo c from internal.conquistas where user_id = uid
      union all
      select unnest(internal.codigos_liberados(s.resenhas, s.uteis, s.respostas, s.promos))) x order by 1)
    into ganhas;
  return jsonb_build_object(
    'resenhas', s.resenhas, 'uteis', s.uteis, 'respostas', s.respostas,
    'promos', case when eu then s.promos end,
    'fundador', (select n from internal.fundadores where user_id = uid),
    'ganhas', to_jsonb(ganhas));
end $$;
revoke execute on function public.perfil_conquistas(text) from public;
grant execute on function public.perfil_conquistas(text) to anon, authenticated;

-- Personalizar: aceita a moldura "fundador" para quem tem a conquista.
create or replace function public.update_profile_look(p_cor text, p_icone text, p_frase text, p_favorito text, p_plataforma text, p_moldura text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  f text;
  m text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = uid and setup_done) then raise exception 'cadastro_incompleto'; end if;
  if coalesce(p_cor, '') not in ('azul','dourado','verde','roxo','vermelho','turquesa','branco','amarelo') then raise exception 'cor_invalida'; end if;
  if coalesce(p_icone, '') not in ('controle','espada','escudo','estrela','raio','coroa','dado','coracao') then raise exception 'icone_invalido'; end if;
  f := nullif(btrim(regexp_replace(coalesce(p_frase, ''), '[[:space:]]+', ' ', 'g')), '');
  if f is not null and char_length(f) > 80 then raise exception 'frase_longa'; end if;
  if f is not null and f ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$)|@[a-z0-9_.-]+[.][a-z])' then raise exception 'frase_link'; end if;
  if p_favorito is not null and p_favorito <> '' and not exists (select 1 from public.game_steam where game_id = p_favorito and not hidden) then raise exception 'jogo_invalido'; end if;
  if p_plataforma is not null and p_plataforma <> '' and p_plataforma not in ('pc','playstation','xbox','switch','celular') then raise exception 'plataforma_invalida'; end if;
  m := nullif(p_moldura, '');
  if m is not null then
    if m not in ('nenhuma','rara','epica','lendaria','fundador') then raise exception 'moldura_invalida'; end if;
    if m <> 'nenhuma' then
      perform internal.conferir_conquistas(uid);
      if not exists (select 1 from internal.conquistas where user_id = uid and codigo = 'moldura_' || m) then
        raise exception 'moldura_bloqueada';
      end if;
    end if;
  end if;
  update public.profiles
     set avatar_cor = p_cor, avatar_icone = p_icone, frase = f,
         jogo_favorito = nullif(p_favorito, ''), plataforma = nullif(p_plataforma, ''),
         moldura = coalesce(m, moldura), perfil_em = now()
   where id = uid;
  return 'ok';
end $$;
revoke execute on function public.update_profile_look(text, text, text, text, text, text) from public, anon;
grant execute on function public.update_profile_look(text, text, text, text, text, text) to authenticated;

-- =====================================================================
-- Migração 23: moderação automática, foto de perfil e suspensões (aprovado em 21/11/2026)
-- =====================================================================
-- Filtro (Sightengine, plano grátis): resenhas, tópicos, respostas e a frase do perfil passam por um
-- filtro de texto antes de publicar; a foto de perfil passa por um filtro de imagem (função "avatar").
-- Conteúdo sexual explícito ou discriminatório é recusado (foto: também violência explícita e símbolos de ódio) e conta como recusa:
--   1ª recusa = aviso · 2ª em 30 dias = 7 dias de suspensão · 3ª em 180 dias = suspensão permanente.
-- A suspensão pega a conta, o e-mail, a Steam ligada e os aparelhos usados (identificador aleatório do
-- navegador, guardado só como hash). O IP (também só hash) trava contas novas por 6 horas depois da suspensão.
-- As chaves da Sightengine ficam no Vault (copiadas pela função "avatar" a partir dos segredos das Edge Functions).
-- Se a Sightengine estiver fora do ar, o texto passa (nunca trava o site) e fica anotado em internal.moderacao_log.

-- ---------------------------------------------------------------- segredos e hash
create or replace function internal.segredo(p_nome text)
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_nome order by created_at desc limit 1;
$$;
revoke all on function internal.segredo(text) from public, anon, authenticated;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'veredito_sal') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'veredito_sal', 'Sal dos hashes de aparelho, IP e e-mail (moderação)');
  end if;
end $$;

create or replace function internal.hash_id(p text)
returns text language sql stable security definer set search_path = '' as $$
  select case when coalesce(p, '') = '' then null
    else encode(extensions.digest(coalesce(internal.segredo('veredito_sal'), '') || ':' || lower(btrim(p)), 'sha256'), 'hex') end;
$$;
revoke all on function internal.hash_id(text) from public, anon, authenticated;

-- A função "avatar" chama isto com a chave de serviço para copiar as chaves da Sightengine para o Vault.
create or replace function public.moderacao_guardar_chaves(p_user text, p_secret text)
returns text language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if coalesce(p_user, '') !~ '^[0-9]{3,20}$' or char_length(coalesce(p_secret, '')) < 8 then raise exception 'chaves_invalidas'; end if;
  select id into i from vault.secrets where name = 'sightengine_user';
  if i is null then perform vault.create_secret(p_user, 'sightengine_user'); else perform vault.update_secret(i, p_user); end if;
  i := null;
  select id into i from vault.secrets where name = 'sightengine_secret';
  if i is null then perform vault.create_secret(p_secret, 'sightengine_secret'); else perform vault.update_secret(i, p_secret); end if;
  return 'ok';
end $$;
revoke all on function public.moderacao_guardar_chaves(text, text) from public, anon, authenticated;
grant execute on function public.moderacao_guardar_chaves(text, text) to service_role;

-- ---------------------------------------------------------------- aparelhos e IPs (só hash)
create table if not exists internal.aparelhos (
  user_id uuid not null references public.profiles(id) on delete cascade,
  aparelho text not null,
  visto timestamptz not null default now(),
  primary key (user_id, aparelho)
);
create table if not exists internal.ips (
  user_id uuid not null references public.profiles(id) on delete cascade,
  ip text not null,
  visto timestamptz not null default now(),
  primary key (user_id, ip)
);
alter table internal.aparelhos enable row level security;
alter table internal.ips enable row level security;
revoke all on internal.aparelhos, internal.ips from public, anon, authenticated;

-- Aparelho e IP do pedido atual (cabeçalhos repassados pelo PostgREST), já em hash.
create or replace function internal.pedido_aparelho()
returns text language sql stable security definer set search_path = '' as $$
  select case when x ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then internal.hash_id('ap:' || x) end
  from (select lower(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-veredito-aparelho', '')) x) h;
$$;
create or replace function internal.pedido_ip()
returns text language sql stable security definer set search_path = '' as $$
  select internal.hash_id('ip:' || nullif(btrim(coalesce(h ->> 'cf-connecting-ip', split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1))), ''))
  from (select nullif(current_setting('request.headers', true), '')::json h) x;
$$;
revoke all on function internal.pedido_aparelho(), internal.pedido_ip() from public, anon, authenticated;

create or replace function internal.anotar_aparelho(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare a text := internal.pedido_aparelho(); i text := internal.pedido_ip();
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return; end if;
  if a is not null then
    insert into internal.aparelhos (user_id, aparelho) values (uid, a)
    on conflict (user_id, aparelho) do update set visto = now();
  end if;
  if i is not null then
    insert into internal.ips (user_id, ip) values (uid, i)
    on conflict (user_id, ip) do update set visto = now();
  end if;
end $$;
revoke all on function internal.anotar_aparelho(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- recusas e suspensões
create table if not exists internal.recusas (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tipo text not null check (tipo in ('resenha','topico','resposta','frase','foto','denuncia')),
  motivo text not null,
  em timestamptz not null default now()
);
create index if not exists recusas_user_idx on internal.recusas (user_id, em desc);

-- Sem chave estrangeira de propósito: apagar a conta não apaga a suspensão (e-mail, Steam e aparelhos continuam barrados).
create table if not exists internal.suspensoes (
  id bigserial primary key,
  user_id uuid not null,
  username text,
  email_hash text,
  steam_hash text,
  aparelhos text[] not null default '{}',
  ips text[] not null default '{}',
  motivo text not null,
  ate timestamptz,              -- null = permanente
  em timestamptz not null default now(),
  revogada boolean not null default false
);
create index if not exists suspensoes_user_idx on internal.suspensoes (user_id);
alter table internal.recusas enable row level security;
alter table internal.suspensoes enable row level security;
revoke all on internal.recusas, internal.suspensoes from public, anon, authenticated;

create table if not exists internal.moderacao_log (
  id bigserial primary key,
  em timestamptz not null default now(),
  user_id uuid,
  tipo text not null,
  resultado text not null,
  detalhe jsonb
);
alter table internal.moderacao_log enable row level security;
revoke all on internal.moderacao_log from public, anon, authenticated;

-- Suspensão ativa que pega esta conta (pela conta, e-mail, Steam, aparelho do pedido ou IP recente).
create or replace function internal.suspensao_ativa(uid uuid)
returns internal.suspensoes language plpgsql stable security definer set search_path = '' as $$
declare
  s internal.suspensoes;
  e text; st text; a text := internal.pedido_aparelho(); i text := internal.pedido_ip();
  criada timestamptz;
begin
  if uid is null then return null; end if;
  select internal.hash_id('em:' || u.email), p.created_at into e, criada
    from auth.users u join public.profiles p on p.id = u.id where u.id = uid;
  select internal.hash_id('st:' || l.steam_id) into st from internal.steam_links l where l.user_id = uid;
  select * into s from internal.suspensoes x
   where not x.revogada and (x.ate is null or x.ate > now())
     and (x.user_id = uid
          or (e is not null and x.email_hash = e)
          or (st is not null and x.steam_hash = st)
          or (a is not null and a = any(x.aparelhos))
          or (i is not null and i = any(x.ips) and x.em > now() - interval '6 hours' and criada >= x.em))
   order by (x.ate is null) desc, x.ate desc limit 1;
  return s;
end $$;
revoke all on function internal.suspensao_ativa(uuid) from public, anon, authenticated;

create or replace function internal.checar_bloqueio(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s internal.suspensoes;
begin
  perform internal.anotar_aparelho(uid);
  s := internal.suspensao_ativa(uid);
  if s.id is not null then raise exception 'conta_suspensa' using errcode = 'P0001'; end if;
end $$;
revoke all on function internal.checar_bloqueio(uuid) from public, anon, authenticated;

-- Registra uma recusa e aplica a escada de punição. Devolve {nivel: aviso|suspensa|banida, ate}.
create or replace function internal.punir(uid uuid, p_tipo text, p_motivo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n30 int; n180 int; nivel text := 'aviso'; fim timestamptz; nome text; e text; st text;
begin
  insert into internal.recusas (user_id, tipo, motivo) values (uid, p_tipo, left(coalesce(p_motivo, ''), 200));
  select count(*) filter (where em > now() - interval '30 days'), count(*) filter (where em > now() - interval '180 days')
    into n30, n180 from internal.recusas where user_id = uid;
  if n180 >= 3 then nivel := 'banida'; fim := null;
  elsif n30 >= 2 then nivel := 'suspensa'; fim := now() + interval '7 days';
  end if;
  if nivel <> 'aviso' then
    select p.username, internal.hash_id('em:' || u.email) into nome, e from public.profiles p join auth.users u on u.id = p.id where p.id = uid;
    select internal.hash_id('st:' || l.steam_id) into st from internal.steam_links l where l.user_id = uid;
    insert into internal.suspensoes (user_id, username, email_hash, steam_hash, aparelhos, ips, motivo, ate)
    values (uid, nome, e, st,
            coalesce((select array_agg(aparelho) from internal.aparelhos where user_id = uid), '{}'),
            coalesce((select array_agg(ip) from internal.ips where user_id = uid and visto > now() - interval '1 day'), '{}'),
            case nivel when 'banida' then 'Terceira recusa em 180 dias: ' else 'Segunda recusa em 30 dias: ' end || left(coalesce(p_motivo, ''), 150),
            fim);
  end if;
  return jsonb_build_object('nivel', nivel, 'ate', fim, 'recusas_30_dias', n30);
end $$;
revoke all on function internal.punir(uuid, text, text) from public, anon, authenticated;

-- O que a própria pessoa vê (tela "Conta suspensa").
create or replace function public.minha_suspensao()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); s internal.suspensoes; outra boolean;
begin
  if uid is null then return null; end if;
  s := internal.suspensao_ativa(uid);
  if s.id is null then return jsonb_build_object('suspensa', false); end if;
  outra := s.user_id <> uid;
  return jsonb_build_object('suspensa', true, 'permanente', s.ate is null, 'ate', s.ate,
    'motivo', case when outra then 'Este aparelho, e-mail ou Steam está ligado a uma conta suspensa.' else s.motivo end,
    'por_outra_conta', outra);
end $$;
revoke all on function public.minha_suspensao() from public, anon;
grant execute on function public.minha_suspensao() to authenticated;

-- ---------------------------------------------------------------- filtro de texto (Sightengine, modo "rules")
create or replace function internal.texto_sightengine(p_texto text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
-- Modo "ml" da Sightengine (entende o contexto; o modo "rules" recusava palavrão comum como conteúdo sexual).
-- Recusa conteúdo sexual (>= 0,8) e discriminação (>= 0,7).
declare
  u text := internal.segredo('sightengine_user');
  s text := internal.segredo('sightengine_secret');
  r extensions.http_response;
  j jsonb; c jsonb; ruim text[] := '{}';
begin
  if coalesce(btrim(p_texto), '') = '' then return jsonb_build_object('ok', true); end if;
  if u is null or s is null then return jsonb_build_object('ok', true, 'falhou', 'sem_chaves'); end if;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '6000');
    r := extensions.http((
      'POST', 'https://api.sightengine.com/1.0/text/check.json', null,
      'application/x-www-form-urlencoded',
      extensions.urlencode(jsonb_build_object('text', left(p_texto, 5000), 'lang', 'pt', 'mode', 'ml',
                                              'models', 'general', 'api_user', u, 'api_secret', s))
    )::extensions.http_request);
    j := r.content::jsonb;
  exception when others then
    return jsonb_build_object('ok', true, 'falhou', left(sqlerrm, 120));
  end;
  if coalesce(j ->> 'status', '') <> 'success' then
    return jsonb_build_object('ok', true, 'falhou', coalesce(j #>> '{error,message}', 'status ' || coalesce(r.status::text, '?')));
  end if;
  c := coalesce(j -> 'moderation_classes', '{}');
  if coalesce((c ->> 'sexual')::numeric, 0) >= 0.8 then ruim := array_append(ruim, 'conteúdo sexual explícito'); end if;
  if coalesce((c ->> 'discriminatory')::numeric, 0) >= 0.7 then ruim := array_append(ruim, 'discriminação'); end if;
  if cardinality(ruim) > 0 then
    return jsonb_build_object('ok', false, 'motivo', array_to_string(ruim, ', '),
      'notas', jsonb_build_object('sexual', c -> 'sexual', 'discriminatory', c -> 'discriminatory'));
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function internal.texto_sightengine(text) from public, anon, authenticated;

create or replace function internal.texto_normal(p text)
returns text language sql immutable set search_path = '' as $$
  select lower(btrim(regexp_replace(coalesce(p, ''), '[[:space:]]+', ' ', 'g')));
$$;

create table if not exists internal.textos_aprovados (
  user_id uuid not null references public.profiles(id) on delete cascade,
  hash text not null,
  em timestamptz not null default now(),
  primary key (user_id, hash)
);
create table if not exists internal.conferencias (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  em timestamptz not null default now()
);
create index if not exists conferencias_user_idx on internal.conferencias (user_id, em desc);
alter table internal.textos_aprovados enable row level security;
alter table internal.conferencias enable row level security;
revoke all on internal.textos_aprovados, internal.conferencias from public, anon, authenticated;

-- O site chama antes de publicar: se o texto for recusado, a recusa fica registrada (aviso ou suspensão).
create or replace function public.conferir_texto(p_tipo text, p_texto text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); r jsonb; p jsonb; n int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_tipo not in ('resenha','topico','resposta') then raise exception 'tipo_invalido'; end if;
  perform internal.checar_bloqueio(uid);
  select count(*) into n from internal.conferencias where user_id = uid and em > now() - interval '1 hour';
  if n >= 40 then raise exception 'limite_de_postagens' using errcode = 'P0001'; end if;
  insert into internal.conferencias (user_id) values (uid);
  r := internal.texto_sightengine(p_texto);
  if r ? 'falhou' then insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (uid, p_tipo, 'falhou', r); end if;
  if not (r ->> 'ok')::boolean then
    p := internal.punir(uid, p_tipo, r ->> 'motivo');
    insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (uid, p_tipo, 'recusado', r || p);
    return jsonb_build_object('ok', false, 'motivo', r ->> 'motivo', 'punicao', p);
  end if;
  insert into internal.textos_aprovados (user_id, hash) values (uid, md5(internal.texto_normal(p_texto)))
  on conflict (user_id, hash) do update set em = now();
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.conferir_texto(text, text) from public, anon;
grant execute on function public.conferir_texto(text, text) to authenticated;

-- Texto de cada publicação, montado do mesmo jeito que o site manda para conferir_texto.
create or replace function internal.texto_da_linha(p_tabela text, r jsonb)
returns text language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'reviews' then concat_ws(E'\n', r ->> 'title', r ->> 'body',
                          (select string_agg(x, E'\n') from jsonb_array_elements_text(coalesce(r -> 'pros', '[]')) x),
                          (select string_agg(x, E'\n') from jsonb_array_elements_text(coalesce(r -> 'cons', '[]')) x))
    when 'threads' then concat_ws(E'\n', r ->> 'title', r ->> 'body')
    else r ->> 'body' end;
$$;

-- Gatilho na publicação: conta suspensa não publica; texto já conferido passa; senão confere aqui (sem registrar recusa).
create or replace function internal.moderar_publicacao()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := new.user_id; t text; h text; r jsonb;
begin
  perform internal.checar_bloqueio(uid);
  t := internal.texto_da_linha(tg_table_name, to_jsonb(new));
  h := md5(internal.texto_normal(t));
  delete from internal.textos_aprovados where user_id = uid and hash = h and em > now() - interval '30 minutes' returning hash into h;
  if h is not null then return new; end if;
  r := internal.texto_sightengine(t);
  if not (r ->> 'ok')::boolean then
    raise exception 'texto_recusado' using errcode = 'P0001', detail = r ->> 'motivo';
  end if;
  return new;
end $$;
revoke all on function internal.moderar_publicacao() from public, anon, authenticated;
create or replace trigger zz_moderar before insert on public.reviews for each row execute function internal.moderar_publicacao();
create or replace trigger zz_moderar before insert on public.threads for each row execute function internal.moderar_publicacao();
create or replace trigger zz_moderar before insert on public.replies for each row execute function internal.moderar_publicacao();

-- Votar e denunciar também param durante a suspensão.
create or replace function internal.bloqueio_simples()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform internal.checar_bloqueio(coalesce((to_jsonb(new) ->> 'user_id')::uuid, (to_jsonb(new) ->> 'reporter_id')::uuid));
  return new;
end $$;
revoke all on function internal.bloqueio_simples() from public, anon, authenticated;
create or replace trigger zz_bloqueio before insert or update on public.review_votes for each row execute function internal.bloqueio_simples();
create or replace trigger zz_bloqueio before insert on public.reports for each row execute function internal.bloqueio_simples();

-- ---------------------------------------------------------------- foto de perfil
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists avatar_em timestamptz;
alter table public.profiles drop constraint if exists profiles_avatar_url_ok;
alter table public.profiles add constraint profiles_avatar_url_ok check (
  avatar_url is null or avatar_url ~ '^https://gtcvzpzerpzlengywrwf\.supabase\.co/storage/v1/object/public/avatares/[0-9a-f-]{36}/[0-9]{10,16}\.(jpg|webp)$');
grant select (avatar_url) on public.profiles to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 400000, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 400000, allowed_mime_types = array['image/jpeg', 'image/webp'];

create table if not exists internal.envios_foto (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  em timestamptz not null default now()
);
alter table internal.envios_foto enable row level security;
revoke all on internal.envios_foto from public, anon, authenticated;

-- A função "avatar" chama com o token da pessoa antes de mandar a foto para o filtro.
create or replace function public.foto_pode_enviar()
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); n int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = uid and setup_done) then raise exception 'cadastro_incompleto'; end if;
  perform internal.checar_bloqueio(uid);
  select count(*) into n from internal.envios_foto where user_id = uid and em > now() - interval '1 day';
  if n >= 10 then raise exception 'limite_de_fotos' using errcode = 'P0001'; end if;
  insert into internal.envios_foto (user_id) values (uid);
  return 'ok';
end $$;
revoke all on function public.foto_pode_enviar() from public, anon;
grant execute on function public.foto_pode_enviar() to authenticated;

-- Resultado do filtro (só a função "avatar", com a chave de serviço).
create or replace function public.foto_resultado(p_uid uuid, p_ok boolean, p_url text, p_motivo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p jsonb; antiga text;
begin
  if not exists (select 1 from public.profiles where id = p_uid) then raise exception 'sem_perfil'; end if;
  if p_ok then
    select avatar_url into antiga from public.profiles where id = p_uid;
    update public.profiles set avatar_url = p_url, avatar_em = now(), perfil_em = now() where id = p_uid;
    insert into internal.moderacao_log (user_id, tipo, resultado) values (p_uid, 'foto', 'aprovada');
    return jsonb_build_object('ok', true, 'antiga', antiga);
  end if;
  p := internal.punir(p_uid, 'foto', p_motivo);
  insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (p_uid, 'foto', 'recusada', jsonb_build_object('motivo', p_motivo) || p);
  return jsonb_build_object('ok', false, 'punicao', p);
end $$;
revoke all on function public.foto_resultado(uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function public.foto_resultado(uuid, boolean, text, text) to service_role;

create or replace function public.foto_remover(p_uid uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare antiga text;
begin
  select avatar_url into antiga from public.profiles where id = p_uid;
  update public.profiles set avatar_url = null, avatar_em = null, perfil_em = now() where id = p_uid;
  return antiga;
end $$;
revoke all on function public.foto_remover(uuid) from public, anon, authenticated;
grant execute on function public.foto_remover(uuid) to service_role;

-- Denúncia de foto ou frase de perfil, e o motivo "conteúdo explícito".
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('review','thread','reply','perfil'));
alter table public.reports drop constraint if exists reports_reason_check;
alter table public.reports add constraint reports_reason_check check (reason in ('ofensivo','spam','spoiler','explicito','outro'));

-- Quem cuida do site confirma uma denúncia (conta como recusa) pelo SQL Editor:
--   select internal.punir((select id from public.profiles where username = 'NOME'), 'denuncia', 'Denúncia confirmada: ...');
-- Tirar uma suspensão: update internal.suspensoes set revogada = true where username = 'NOME';
-- Apagar a foto de alguém: select public.foto_remover((select id from public.profiles where username = 'NOME'));

-- ---------------------------------------------------------------- frase do perfil passa pelo filtro
create or replace function public.update_profile_look(p_cor text, p_icone text, p_frase text, p_favorito text, p_plataforma text, p_moldura text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  f text;
  m text;
  r jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = uid and setup_done) then raise exception 'cadastro_incompleto'; end if;
  perform internal.checar_bloqueio(uid);
  if coalesce(p_cor, '') not in ('azul','dourado','verde','roxo','vermelho','turquesa','branco','amarelo') then raise exception 'cor_invalida'; end if;
  if coalesce(p_icone, '') not in ('controle','espada','escudo','estrela','raio','coroa','dado','coracao') then raise exception 'icone_invalido'; end if;
  f := nullif(btrim(regexp_replace(coalesce(p_frase, ''), '[[:space:]]+', ' ', 'g')), '');
  if f is not null and char_length(f) > 80 then raise exception 'frase_longa'; end if;
  if f is not null and f ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$)|@[a-z0-9_.-]+[.][a-z])' then raise exception 'frase_link'; end if;
  if p_favorito is not null and p_favorito <> '' and not exists (select 1 from public.game_steam where game_id = p_favorito and not hidden) then raise exception 'jogo_invalido'; end if;
  if p_plataforma is not null and p_plataforma <> '' and p_plataforma not in ('pc','playstation','xbox','switch','celular') then raise exception 'plataforma_invalida'; end if;
  m := nullif(p_moldura, '');
  if m is not null then
    if m not in ('nenhuma','rara','epica','lendaria','fundador') then raise exception 'moldura_invalida'; end if;
    if m <> 'nenhuma' then
      perform internal.conferir_conquistas(uid);
      if not exists (select 1 from internal.conquistas where user_id = uid and codigo = 'moldura_' || m) then
        raise exception 'moldura_bloqueada';
      end if;
    end if;
  end if;
  if f is not null and f is distinct from (select frase from public.profiles where id = uid) then
    r := internal.texto_sightengine(f);
    if not (r ->> 'ok')::boolean then
      perform internal.punir(uid, 'frase', r ->> 'motivo');
      insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (uid, 'frase', 'recusado', r);
      return 'frase_recusada';
    end if;
  end if;
  update public.profiles
     set avatar_cor = p_cor, avatar_icone = p_icone, frase = f,
         jogo_favorito = nullif(p_favorito, ''), plataforma = nullif(p_plataforma, ''),
         moldura = coalesce(m, moldura), perfil_em = now()
   where id = uid;
  return 'ok';
end $$;
revoke execute on function public.update_profile_look(text, text, text, text, text, text) from public, anon;
grant execute on function public.update_profile_look(text, text, text, text, text, text) to authenticated;

-- my_account passa a trazer a foto.
create or replace function public.my_account()
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username,
    'setup_done', p.setup_done,
    'steam', (select l.steam_id from internal.steam_links l where l.user_id = p.id),
    'sem_email', coalesce(u.email, '') like '%@steam.vereditogame.com.br' or u.email is null,
    'avatar_cor', p.avatar_cor,
    'avatar_icone', p.avatar_icone,
    'avatar_url', p.avatar_url,
    'frase', p.frase,
    'jogo_favorito', p.jogo_favorito,
    'plataforma', p.plataforma,
    'moldura', p.moldura,
    'desde', p.created_at
  )
  from public.profiles p join auth.users u on u.id = p.id
  where p.id = (select auth.uid());
$$;

-- ---------------------------------------------------------------- limpeza (LGPD: guardar só o necessário)
-- Aparelhos e IPs sem uso há 180 dias, conferências e envios antigos e o log com mais de 1 ano somem sozinhos.
create or replace function internal.limpar_moderacao()
returns void language sql security definer set search_path = '' as $$
  delete from internal.aparelhos where visto < now() - interval '180 days';
  delete from internal.ips where visto < now() - interval '180 days';
  delete from internal.conferencias where em < now() - interval '2 days';
  delete from internal.textos_aprovados where em < now() - interval '1 day';
  delete from internal.envios_foto where em < now() - interval '7 days';
  delete from internal.moderacao_log where em < now() - interval '1 year';
  update internal.suspensoes set ips = '{}' where em < now() - interval '1 day' and ips <> '{}';
$$;
revoke all on function internal.limpar_moderacao() from public, anon, authenticated;
select cron.schedule('veredito-limpar-moderacao', '40 7 * * *', 'select internal.limpar_moderacao();');

-- =====================================================================
-- Migração 24: horas jogadas conferidas na Steam e "Você jogou, que tal resenhar?" (aprovado em 21/11/2026)
-- =====================================================================
-- Quem tem a Steam ligada (e "Detalhes dos jogos" público na Steam) tem a biblioteca lida pela função
-- "steam-jogos" (Steam Web API, chave STEAM_API_KEY nos segredos das Edge Functions). Guardamos só os jogos
-- que estão no catálogo e os minutos jogados. A resenha ganha horas_steam, preenchida pelo banco na hora de
-- publicar (o que o navegador mandar nesse campo é ignorado) e atualizada quando a biblioteca é lida de novo.

alter table public.reviews add column if not exists horas_steam integer
  check (horas_steam is null or horas_steam between 0 and 1000000);

create table if not exists internal.steam_horas (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null,
  minutos integer not null check (minutos > 0),
  primary key (user_id, game_id)
);
create table if not exists internal.steam_biblioteca (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  atualizado timestamptz not null default now(),
  privado boolean not null default false,
  total integer not null default 0
);
alter table internal.steam_horas enable row level security;
alter table internal.steam_biblioteca enable row level security;
revoke all on internal.steam_horas, internal.steam_biblioteca from public, anon, authenticated;

-- Só a função "steam-jogos" (chave de serviço): SteamID ligado e idade da última leitura.
create or replace function public.steam_info_de(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'steam_id', (select steam_id from internal.steam_links where user_id = p_uid),
    'atualizado', (select atualizado from internal.steam_biblioteca where user_id = p_uid));
$$;
revoke all on function public.steam_info_de(uuid) from public, anon, authenticated;
grant execute on function public.steam_info_de(uuid) to service_role;

-- Só a função "steam-jogos": grava a biblioteca lida ([{appid, minutos}]) e atualiza as horas das resenhas.
create or replace function public.steam_horas_salvar(p_uid uuid, p_privado boolean, p_jogos jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_uid) then return; end if;
  if not p_privado then
    delete from internal.steam_horas where user_id = p_uid;
    insert into internal.steam_horas (user_id, game_id, minutos)
    select p_uid, g.game_id, max((j ->> 'minutos')::int)
      from jsonb_array_elements(coalesce(p_jogos, '[]')) j
      join public.game_steam g on g.appid = (j ->> 'appid')::int and not g.hidden
     where coalesce((j ->> 'minutos')::int, 0) > 0
     group by g.game_id
    on conflict (user_id, game_id) do update set minutos = excluded.minutos;
    update public.reviews r set horas_steam = round(h.minutos / 60.0)::int
      from internal.steam_horas h
     where r.user_id = p_uid and h.user_id = p_uid and h.game_id = r.game_id;
  end if;
  insert into internal.steam_biblioteca (user_id, atualizado, privado, total)
  values (p_uid, now(), p_privado, jsonb_array_length(coalesce(p_jogos, '[]')))
  on conflict (user_id) do update set atualizado = now(), privado = excluded.privado, total = excluded.total;
end $$;
revoke all on function public.steam_horas_salvar(uuid, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.steam_horas_salvar(uuid, boolean, jsonb) to service_role;

-- O que a pessoa vê: os jogos do catálogo que ela jogou, mais jogados primeiro.
create or replace function public.steam_meus_de(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ligada', exists (select 1 from internal.steam_links where user_id = p_uid),
    'atualizado', b.atualizado,
    'privado', coalesce(b.privado, false),
    'jogos', coalesce((select jsonb_agg(jsonb_build_object('game_id', h.game_id, 'horas', round(h.minutos / 60.0)::int,
                                                           'resenhado', exists (select 1 from public.reviews r where r.user_id = p_uid and r.game_id = h.game_id))
                                        order by h.minutos desc)
                         from (select * from internal.steam_horas where user_id = p_uid order by minutos desc limit 60) h), '[]'))
  from (select 1) x left join internal.steam_biblioteca b on b.user_id = p_uid;
$$;
revoke all on function public.steam_meus_de(uuid) from public, anon, authenticated;
grant execute on function public.steam_meus_de(uuid) to service_role;

create or replace function public.meus_jogos_steam()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then null else public.steam_meus_de((select auth.uid())) end;
$$;
revoke all on function public.meus_jogos_steam() from public, anon;
grant execute on function public.meus_jogos_steam() to authenticated;

-- Na publicação: horas_steam vem do banco (nunca do navegador) e, se existir, vira as horas da resenha.
create or replace function internal.resenha_horas_steam()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m int;
begin
  select minutos into m from internal.steam_horas where user_id = new.user_id and game_id = new.game_id;
  new.horas_steam := case when m is null then null else round(m / 60.0)::int end;
  if new.horas_steam is not null then new.hours := least(new.horas_steam, 20000); end if;
  return new;
end $$;
revoke all on function internal.resenha_horas_steam() from public, anon, authenticated;
create or replace trigger aa_horas_steam before insert or update of horas_steam, hours on public.reviews
  for each row execute function internal.resenha_horas_steam();

-- Desligar a Steam apaga a biblioteca guardada e o selo das resenhas.
create or replace function internal.steam_desligada()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.user_id is not null and (tg_op = 'DELETE' or new.user_id is distinct from old.user_id) then
    delete from internal.steam_horas where user_id = old.user_id;
    delete from internal.steam_biblioteca where user_id = old.user_id;
    update public.reviews set horas_steam = null where user_id = old.user_id and horas_steam is not null;
  end if;
  return coalesce(new, old);
end $$;
revoke all on function internal.steam_desligada() from public, anon, authenticated;
create or replace trigger steam_desligada after update or delete on internal.steam_links
  for each row execute function internal.steam_desligada();
-- =====================================================================
-- Migração 25: português do Brasil nos jogos (selo e filtro "Em português", aprovado em 21/11/2026)
-- =====================================================================
-- ptbr: null = ainda não conferido; 0 = sem português do Brasil; 1 = textos/legendas em PT-BR; 2 = também dublado.
-- Vem de supported_languages da Steam (appdetails, filtro basic). Um agendamento confere 25 jogos por hora
-- e reconfere cada jogo a cada 30 dias (jogos ganham tradução depois do lançamento).

alter table public.game_steam add column if not exists ptbr smallint check (ptbr is null or ptbr between 0 and 2);
alter table public.game_steam add column if not exists ptbr_em timestamptz;

create or replace function internal.steam_ptbr(t text)
returns smallint language sql immutable set search_path = '' as $$
  select case when t is null then null
              when t ~ 'Português \(Brasil\)\s*<strong>\*</strong>' then 2
              when t ~ 'Português \(Brasil\)' then 1
              else 0 end::smallint;
$$;

create or replace function internal.atualizar_idiomas(p_max int default 25)
returns int language plpgsql security definer set search_path = '' as $$
declare g record; j jsonb; x jsonb; n int := 0;
begin
  for g in select game_id, appid from public.game_steam
            where appid is not null and (ptbr_em is null or ptbr_em < now() - interval '30 days')
            order by ptbr_em nulls first, game_id limit greatest(1, least(p_max, 60))
  loop
    begin
      j := internal.http_json('https://store.steampowered.com/api/appdetails?appids=' || g.appid || '&cc=br&l=brazilian&filters=basic');
      perform pg_sleep(0.4);
      x := j -> (g.appid::text);
      if x is not null and coalesce(x->>'success', 'false') = 'true' and (x #>> '{data,supported_languages}') is not null then
        update public.game_steam set ptbr = internal.steam_ptbr(x #>> '{data,supported_languages}'), ptbr_em = now() where game_id = g.game_id;
        n := n + 1;
      else
        -- sem resposta agora: tenta de novo amanhã
        update public.game_steam set ptbr_em = now() - interval '29 days' where game_id = g.game_id;
      end if;
    exception when others then
      update public.game_steam set ptbr_em = now() - interval '29 days' where game_id = g.game_id;
    end;
  end loop;
  return n;
end $$;
revoke all on function internal.atualizar_idiomas(int) from public, anon, authenticated;

select cron.schedule('veredito-idiomas', '17 * * * *', $$select internal.atualizar_idiomas(25)$$);

-- =====================================================================
-- Migração 26: reservar um número de Fundador para um nome de usuário (21/11/2026)
-- =====================================================================
-- internal.fundador_reservas guarda n -> username (minúsculo). A vaga reservada fica em internal.fundadores
-- com user_id nulo; quando a conta com esse nome termina o cadastro, internal.virar_fundador dá esse número.
-- Reserva feita: #2 para el_fivee. Para trocar o nome: update internal.fundador_reservas set username = '...' where n = 2;
create table if not exists internal.fundador_reservas (
  n integer primary key check (n between 1 and 100),
  username text not null unique check (username = lower(username)),
  criado timestamptz not null default now()
);
alter table internal.fundador_reservas enable row level security;
revoke all on internal.fundador_reservas from public, anon, authenticated;

create or replace function internal.virar_fundador(uid uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare num integer; nome text;
begin
  if uid is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('veredito-fundadores'));
  select n into num from internal.fundadores where user_id = uid;
  if num is null then
    select lower(username) into nome from public.profiles where id = uid;
    select r.n into num from internal.fundador_reservas r where r.username = nome;
    if num is not null then
      update internal.fundadores set user_id = uid where n = num and user_id is null;
      if not found then num := null; end if;
    end if;
    if num is null then
      select count(*) + 1 into num from internal.fundadores;
      if num > 100 then return null; end if;
      insert into internal.fundadores (n, user_id) values (num, uid);
    end if;
  end if;
  insert into internal.conquistas (user_id, codigo) values (uid, 'fundador'), (uid, 'moldura_fundador')
  on conflict do nothing;
  return num;
end $$;
revoke all on function internal.virar_fundador(uuid) from public, anon, authenticated;

insert into internal.fundador_reservas (n, username) values (2, 'el_fivee') on conflict do nothing;
insert into internal.fundadores (n, user_id) values (2, null) on conflict do nothing;

-- =====================================================================
-- Migração 27: seguir pessoas (21/11/2026)
-- =====================================================================
-- Quem segue e quem é seguido é público (como num perfil de rede social), mas só a própria pessoa segue ou deixa
-- de seguir. Seguir avisa a pessoa seguida (sininho, e-mail e push, se ela deixou ligado "Novos seguidores").
-- Contas suspensas não seguem. Limite: 300 por dia e 3.000 no total.

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create index if not exists follows_followed_idx on public.follows (followed_id, created_at desc);
alter table public.follows enable row level security;
revoke all on public.follows from public, anon, authenticated;
grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;
drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows for select to anon, authenticated using (true);
drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows for insert to authenticated with check (follower_id = (select auth.uid()));
drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows for delete to authenticated using (follower_id = (select auth.uid()));

create or replace function internal.follow_antes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform internal.checar_bloqueio(new.follower_id);
  if (select count(*) from public.follows where follower_id = new.follower_id and created_at > now() - interval '1 day') >= 300 then
    raise exception 'limite_seguir' using errcode = 'P0001';
  end if;
  if (select count(*) from public.follows where follower_id = new.follower_id) >= 3000 then
    raise exception 'limite_seguir' using errcode = 'P0001';
  end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function internal.follow_antes() from public, anon, authenticated;
drop trigger if exists aa_follow_antes on public.follows;
create trigger aa_follow_antes before insert on public.follows for each row execute function internal.follow_antes();

-- aviso de novo seguidor (no máximo um por pessoa a cada 30 dias, para seguir e desseguir não virar spam)
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('reply', 'follow'));

create or replace function internal.follow_avisa()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.notifications where user_id = new.followed_id and actor_id = new.follower_id
                 and kind = 'follow' and created_at > now() - interval '30 days') then
    insert into public.notifications (user_id, actor_id, kind) values (new.followed_id, new.follower_id, 'follow');
  end if;
  return new;
end $$;
revoke all on function internal.follow_avisa() from public, anon, authenticated;
drop trigger if exists follow_avisa on public.follows;
create trigger follow_avisa after insert on public.follows for each row execute function internal.follow_avisa();

alter table internal.alert_queue drop constraint if exists alert_queue_kind_check;
alter table internal.alert_queue add constraint alert_queue_kind_check check (kind = any (array['promo', 'resenha', 'resp', 'teste', 'seguir']));

-- e-mail/push: resposta continua igual; novo seguidor tem a sua própria mensagem e a sua própria chave de preferência
create or replace function internal.alert_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare autor text; ttl text;
begin
  begin
    select coalesce(nullif(p.username, ''), 'Alguém') into autor
      from (select 1) x left join public.profiles p on p.id = new.actor_id;
    if new.kind = 'follow' then
      insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
      select new.user_id, 'seguir', 'seguir:' || new.id,
             'Novo seguidor',
             autor || ' começou a seguir você no Veredito.',
             '#resenhas'
      from (select 1) x
      left join public.user_settings s on s.user_id = new.user_id
      where coalesce(s.prefs -> 'seguir', 'true'::jsonb) <> 'false'::jsonb
      on conflict (user_id, dedupe) do nothing;
      return new;
    end if;
    select t.title into ttl from public.threads t where t.id = new.thread_id;
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select new.user_id, 'resp', 'resp:' || new.id,
           'Responderam ao seu tópico',
           autor || ' respondeu no seu tópico: ' || left(coalesce(ttl, 'seu tópico'), 100),
           '#comunidade'
    from (select 1) x
    left join public.user_settings s on s.user_id = new.user_id
    where coalesce(s.prefs -> 'resp', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
  exception when others then
    raise warning 'alert_reply: %', sqlerrm;
  end;
  return new;
end $$;

-- números do perfil e se eu sigo
create or replace function public.perfil_social(p_username text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with p as (select id from public.profiles where lower(username) = lower(p_username) limit 1)
  select case when not exists (select 1 from p) then null else jsonb_build_object(
    'seguidores', (select count(*) from public.follows f, p where f.followed_id = p.id),
    'seguindo', (select count(*) from public.follows f, p where f.follower_id = p.id),
    'eu_sigo', (select auth.uid()) is not null and exists (select 1 from public.follows f, p where f.follower_id = (select auth.uid()) and f.followed_id = p.id),
    'me_segue', (select auth.uid()) is not null and exists (select 1 from public.follows f, p where f.followed_id = (select auth.uid()) and f.follower_id = p.id)) end;
$$;
grant execute on function public.perfil_social(text) to anon, authenticated;

-- nomes de quem eu sigo (para o filtro "Seguindo" nas resenhas)
create or replace function public.meus_seguidos()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.username order by f.created_at desc), '{}')
    from public.follows f join public.profiles p on p.id = f.followed_id
   where f.follower_id = (select auth.uid());
$$;
revoke all on function public.meus_seguidos() from public, anon;
grant execute on function public.meus_seguidos() to authenticated;
-- (ajuste aplicado junto) avisos de novo seguidor não têm tópico:
alter table public.notifications alter column thread_id drop not null;
alter table public.notifications alter column reply_id drop not null;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check ((kind = 'reply' and thread_id is not null) or (kind = 'follow'));

-- 21/11/2026: busca diária de jogos novos com teto de 250 jogos e até 12 novos por dia
select cron.alter_job((select jobid from cron.job where jobname='veredito-novos-jogos'), command := $$select internal.discover_steam_games(12, 250, 30); select internal.atualizar_capas(100); select internal.fill_share_images(30);$$);

-- =====================================================================
-- Migração 28: preços em outras lojas de PC (22/11/2026)
-- =====================================================================
-- A função "lojas" (Edge Function, chave ITAD_API_KEY) busca no IsThereAnyDeal, com country=BR, os preços das lojas
-- de PC e grava em public.game_store_prices. O banco chama a função a cada hora (minuto 47), 40 jogos por vez;
-- cada jogo é conferido de novo a cada 5 horas. A Steam continua vindo da própria Steam.
-- O site mostra só lojas conhecidas: Epic, GOG, Nuuvem, Microsoft Store, Humble, Fanatical, Green Man Gaming, EA e Ubisoft.
alter table public.game_steam add column if not exists itad_id text check (itad_id is null or itad_id ~ '^[0-9a-f-]{36}$');
alter table public.game_steam add column if not exists itad_low integer;
alter table public.game_steam add column if not exists lojas_em timestamptz;
create table if not exists public.game_store_prices (
  game_id text not null references public.game_steam(game_id) on delete cascade,
  shop_id integer not null, shop text not null,
  price_cents integer not null check (price_cents >= 0), regular_cents integer, cut integer not null default 0,
  store_low_cents integer, url text check (url is null or url ~ '^https://'),
  updated_at timestamptz not null default now(), primary key (game_id, shop_id)
);
alter table public.game_store_prices enable row level security;
revoke all on public.game_store_prices from public, anon, authenticated;
grant select on public.game_store_prices to anon, authenticated;
create policy game_store_prices_select on public.game_store_prices for select to anon, authenticated
  using (exists (select 1 from public.game_steam g where g.game_id = game_store_prices.game_id and not g.hidden));
-- funções public.lojas_pendentes(int), public.lojas_salvar(jsonb) (só service_role) e internal.sync_lojas(),
-- e o agendamento: select cron.schedule('veredito-lojas', '47 * * * *', $$select internal.sync_lojas()$$);
-- (texto completo aplicado no projeto; ver supabase/functions/lojas/index.ts para o formato de p)

-- =====================================================================
-- Migração 29: online e "visto há…" (22/11/2026)
-- =====================================================================
-- internal.presenca guarda só a última vez que a pessoa foi vista (o site chama public.estou_aqui() a cada minuto
-- com a aba visível) e se ela escondeu. public.status_online(nomes) devolve online (últimos 3 min) ou há quantos
-- minutos foi vista (até 30 dias), nunca a hora exata; quem escondeu (public.definir_online(false)) não aparece.
create table if not exists internal.presenca (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  visto_em timestamptz not null default now(),
  oculto boolean not null default false
);
alter table internal.presenca enable row level security;
revoke all on internal.presenca from public, anon, authenticated;
create or replace function public.estou_aqui()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); o boolean;
begin
  if u is null or not exists (select 1 from public.profiles where id = u) then return null; end if;
  insert into internal.presenca (user_id, visto_em) values (u, now())
  on conflict (user_id) do update set visto_em = now() where internal.presenca.visto_em < now() - interval '45 seconds';
  select oculto into o from internal.presenca where user_id = u;
  return jsonb_build_object('mostrar', not coalesce(o, false));
end $$;
revoke all on function public.estou_aqui() from public, anon;
grant execute on function public.estou_aqui() to authenticated;
create or replace function public.definir_online(p_mostrar boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid());
begin
  if u is null then return null; end if;
  insert into internal.presenca (user_id, oculto) values (u, not coalesce(p_mostrar, true))
  on conflict (user_id) do update set oculto = not coalesce(p_mostrar, true);
  return jsonb_build_object('mostrar', coalesce(p_mostrar, true));
end $$;
revoke all on function public.definir_online(boolean) from public, anon;
grant execute on function public.definir_online(boolean) to authenticated;
create or replace function public.status_online(p_nomes text[])
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(lower(p.username), case when pr.visto_em > now() - interval '3 minutes'
            then jsonb_build_object('on', true)
            else jsonb_build_object('on', false, 'min', floor(extract(epoch from now() - pr.visto_em) / 60)::int) end), '{}'::jsonb)
    from public.profiles p join internal.presenca pr on pr.user_id = p.id
   where lower(p.username) = any (select lower(x) from unnest(p_nomes[1:100]) x)
     and not pr.oculto and pr.visto_em > now() - interval '30 days';
$$;
grant execute on function public.status_online(text[]) to anon, authenticated;

-- =====================================================================
-- Migração 30: editar a própria resenha (22/11/2026)
-- =====================================================================
-- Só o autor edita e só estas colunas: onde jogou, nota, recomenda, horas, título, texto e pontos. Jogo, autor,
-- data e votos não mudam. A edição passa pelo mesmo filtro de conteúdo e marca editada_em (aparece "editada").
alter table public.reviews add column if not exists editada_em timestamptz;
grant select (editada_em) on public.reviews to anon, authenticated;
grant update (platform, rating, recommend, hours, title, body, pros, cons) on public.reviews to authenticated;
drop policy if exists reviews_update on public.reviews;
create policy reviews_update on public.reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create or replace function internal.resenha_editada()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (old.platform, old.rating, old.recommend, old.hours, old.title, old.body, old.pros, old.cons)
     is not distinct from (new.platform, new.rating, new.recommend, new.hours, new.title, new.body, new.pros, new.cons) then
    return new;
  end if;
  perform internal.checar_bloqueio(new.user_id);
  if old.editada_em > now() - interval '20 seconds' then
    raise exception 'limite_de_postagens' using errcode = 'P0001';
  end if;
  new.editada_em := now();
  return new;
end $$;
revoke all on function internal.resenha_editada() from public, anon, authenticated;
drop trigger if exists ab_resenha_editada on public.reviews;
create trigger ab_resenha_editada before update of platform, rating, recommend, hours, title, body, pros, cons on public.reviews
  for each row execute function internal.resenha_editada();
drop trigger if exists zz_moderar_edicao on public.reviews;
create trigger zz_moderar_edicao before update of title, body, pros, cons on public.reviews
  for each row when (old.title is distinct from new.title or old.body is distinct from new.body or old.pros is distinct from new.pros or old.cons is distinct from new.cons)
  execute function internal.moderar_publicacao();

-- =====================================================================
-- Migração 31: desafio de abertura. Quem resenhar o jogo do desafio dentro do prazo ganha a conquista "Estreia".
-- Para criar o desafio: insert into public.desafios (game_id, convidado, inicio, fim)
--   values ('<game_id>', 'el_fivee', '2026-12-08 00:00-03', '2026-12-16 00:00-03');
create table if not exists public.desafios (
  id smallint generated always as identity primary key,
  game_id text not null,
  titulo text not null default 'Desafio de abertura',
  convidado text,
  inicio timestamptz not null,
  fim timestamptz not null,
  conquista text not null default 'estreia' check (conquista in ('estreia')),
  check (fim > inicio)
);
alter table public.desafios enable row level security;
revoke all on public.desafios from public, anon, authenticated;
grant select on public.desafios to anon, authenticated;
drop policy if exists "desafios publicos" on public.desafios;
create policy "desafios publicos" on public.desafios for select to anon, authenticated using (true);

alter table internal.conquistas drop constraint if exists conquistas_codigo_check;
alter table internal.conquistas add constraint conquistas_codigo_check check (codigo in
  ('primeira','critico','cem','cacador','conversa','fundador','moldura_rara','moldura_epica','moldura_lendaria','moldura_fundador','estreia'));

create or replace function internal.desafio_resenha()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    insert into internal.conquistas (user_id, codigo)
    select new.user_id, d.conquista from public.desafios d
     where d.game_id = new.game_id and now() >= d.inicio and now() < d.fim
     limit 1
    on conflict do nothing;
  exception when others then raise warning 'desafio: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function internal.desafio_resenha() from public, anon, authenticated;
drop trigger if exists desafio_resenha on public.reviews;
create trigger desafio_resenha after insert on public.reviews
  for each row execute function internal.desafio_resenha();

-- =====================================================================
-- Migração 32: jogo da semana. Toda segunda, 9h07 (Bahia), escolhe um jogo bem avaliado em promoção na Steam
-- (20% ou mais, 85% de avaliações positivas, sem jogos 18+, sem repetir em 8 semanas).
-- Trocar à mão: select internal.escolher_jogo_semana(true);  ou  update public.jogo_semana set game_id = '...' where semana = ...;
create table if not exists public.jogo_semana (
  semana date primary key,
  game_id text not null,
  desconto int,
  preco int,
  escolhido_em timestamptz not null default now()
);
alter table public.jogo_semana enable row level security;
revoke all on public.jogo_semana from public, anon, authenticated;
grant select on public.jogo_semana to anon, authenticated;
drop policy if exists "jogo da semana publico" on public.jogo_semana;
create policy "jogo da semana publico" on public.jogo_semana for select to anon, authenticated using (true);

create or replace function internal.escolher_jogo_semana(p_forcar boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare sem date := (date_trunc('week', now() at time zone 'America/Bahia'))::date; g record;
begin
  if not p_forcar and exists (select 1 from public.jogo_semana where semana = sem) then
    return (select game_id from public.jogo_semana where semana = sem);
  end if;
  select gs.game_id, gs.discount_percent, gs.price_final into g
    from public.game_steam gs
    left join lateral (select avg(r.rating) m, count(*) n from public.reviews r where r.game_id = gs.game_id) cv on true
   where not gs.hidden and not gs.is_free and gs.discount_percent >= 20 and gs.price_final > 0
     and coalesce(gs.age_rating, 'L') <> '18'
     and gs.positive + gs.negative >= 500
     and gs.positive::numeric / nullif(gs.positive + gs.negative, 0) >= 0.85
     and gs.prices_checked_at > now() - interval '2 days'
     and not exists (select 1 from public.jogo_semana j where j.game_id = gs.game_id and j.semana > sem - 56)
   order by (gs.positive::numeric / (gs.positive + gs.negative)) * 10 * 0.6
            + coalesce(cv.m, gs.positive::numeric / (gs.positive + gs.negative) * 10) * 0.4
            + least(gs.discount_percent, 80) / 40.0 desc,
            gs.positive desc
   limit 1;
  if g.game_id is null then return null; end if;
  insert into public.jogo_semana (semana, game_id, desconto, preco) values (sem, g.game_id, g.discount_percent, g.price_final)
  on conflict (semana) do update set game_id = excluded.game_id, desconto = excluded.desconto, preco = excluded.preco, escolhido_em = now();
  return g.game_id;
end $$;
revoke all on function internal.escolher_jogo_semana(boolean) from public, anon, authenticated;

select cron.unschedule('veredito-jogo-semana') where exists (select 1 from cron.job where jobname = 'veredito-jogo-semana');
select cron.schedule('veredito-jogo-semana', '7 12 * * 1', $c$select internal.escolher_jogo_semana(false)$c$);
select internal.escolher_jogo_semana(false);

-- =====================================================================
-- Migração 33: selo e moldura de Criador (streamers e criadores de conteúdo). Só a equipe dá, por SQL.
-- Dar:     select internal.dar_criador('nome_de_usuario');   (se a conta ainda não existe, fica reservado e entra no cadastro)
-- Tirar:   select internal.tirar_criador('nome_de_usuario');
create table if not exists internal.criadores (
  username text primary key check (username = lower(username)),
  desde timestamptz not null default now()
);
alter table internal.criadores enable row level security;
revoke all on internal.criadores from public, anon, authenticated;

alter table internal.conquistas drop constraint if exists conquistas_codigo_check;
alter table internal.conquistas add constraint conquistas_codigo_check check (codigo in
  ('primeira','critico','cem','cacador','conversa','fundador','moldura_rara','moldura_epica','moldura_lendaria','moldura_fundador','estreia','criador','moldura_criador'));
alter table public.profiles drop constraint if exists profiles_moldura_check;
alter table public.profiles add constraint profiles_moldura_check check (moldura in ('nenhuma','rara','epica','lendaria','fundador','criador'));

create or replace function internal.aplicar_criador(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if uid is null then return; end if;
  if exists (select 1 from internal.criadores c join public.profiles p on lower(p.username) = c.username where p.id = uid) then
    insert into internal.conquistas (user_id, codigo) values (uid, 'criador'), (uid, 'moldura_criador') on conflict do nothing;
  end if;
end $$;
revoke all on function internal.aplicar_criador(uuid) from public, anon, authenticated;

create or replace function internal.dar_criador(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  insert into internal.criadores (username) values (lower(btrim(p_username))) on conflict do nothing;
  select id into uid from public.profiles where lower(username) = lower(btrim(p_username));
  if uid is null then return 'reservado (a conta ainda não existe)'; end if;
  perform internal.aplicar_criador(uid);
  return 'dado';
end $$;
revoke all on function internal.dar_criador(text) from public, anon, authenticated;

create or replace function internal.tirar_criador(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  delete from internal.criadores where username = lower(btrim(p_username));
  select id into uid from public.profiles where lower(username) = lower(btrim(p_username));
  if uid is not null then delete from internal.conquistas where user_id = uid and codigo in ('criador','moldura_criador'); end if;
  return 'tirado';
end $$;
revoke all on function internal.tirar_criador(text) from public, anon, authenticated;

create or replace function internal.criador_no_cadastro()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin perform internal.aplicar_criador(new.id);
  exception when others then raise warning 'criador: %', sqlerrm; end;
  return null;
end $$;
revoke all on function internal.criador_no_cadastro() from public, anon, authenticated;
drop trigger if exists criador_no_cadastro on public.profiles;
create trigger criador_no_cadastro after insert or update of username on public.profiles
  for each row execute function internal.criador_no_cadastro();

-- Personalizar (update_profile_look) passa a aceitar a moldura 'criador'
do $d$
declare src text;
begin
  select pg_get_functiondef('public.update_profile_look(text,text,text,text,text,text)'::regprocedure) into src;
  src := replace(src, $q$('nenhuma','rara','epica','lendaria','fundador')$q$, $q$('nenhuma','rara','epica','lendaria','fundador','criador')$q$);
  execute src;
end $d$;

select internal.dar_criador('el_fivee');

-- =====================================================================
-- Migração 34 (22/11): a busca diária de jogos também confere as listas do SteamSpy (top 100 das últimas
-- 2 semanas e top 100 de todos os tempos) e a lista internal.jogos_pedidos (jogos que a equipe quer no catálogo).
-- Pedir um jogo:  insert into internal.jogos_pedidos (appid, nome) values (<appid da Steam>, '<nome>');
-- A função internal.discover_steam_games foi alterada no banco com replace() (fontes spy2/spyf e jogos_pedidos);
-- o cron 'veredito-novos-jogos' roda discover_steam_games(20, 600, 30) todo dia às 4h10 (Bahia).
create table if not exists internal.jogos_pedidos (appid int primary key, nome text, pedido_em timestamptz not null default now());
alter table internal.jogos_pedidos enable row level security;
revoke all on internal.jogos_pedidos from public, anon, authenticated;

-- =====================================================================
-- Migração 35 (22/11): jogos de console (PlayStation, Xbox, Switch).
-- game_console: o jogo (id 'con-...'); console_prices: preço por loja e edição.
-- Xbox atualiza sozinho (catálogo público da Microsoft Store, cron 'veredito-consoles' a cada 3 h);
-- PlayStation é conferido à mão: update public.console_prices set price_cents=..., regular_cents=..., updated_at=now() where ...;
create table if not exists public.game_console (
  game_id text primary key check (game_id ~ '^con-[a-z0-9-]{2,30}$'),
  name text not null check (char_length(name) between 1 and 80),
  dev text, release_year int, genres text[] not null default '{}',
  cover_url text, age_rating text, age_notes text[] not null default '{}',
  plataformas text[] not null check (plataformas <@ array['PS5','PS4','Xbox Series','Xbox One','Switch','Switch 2']::text[] and cardinality(plataformas) > 0),
  pc_info text, xbox_capa_id text, hidden boolean not null default false,
  added_at timestamptz not null default now()
);
alter table public.game_console enable row level security;
revoke all on public.game_console from public, anon, authenticated;
grant select on public.game_console to anon, authenticated;
drop policy if exists "consoles visiveis" on public.game_console;
create policy "consoles visiveis" on public.game_console for select to anon, authenticated using (not hidden);

create table if not exists public.console_prices (
  game_id text not null,
  loja text not null check (loja in ('ps','xbox','switch')),
  edicao text not null default 'Padrão',
  price_cents int check (price_cents >= 0),
  regular_cents int check (regular_cents >= 0),
  url text check (url ~ '^https://(store\.playstation\.com|www\.xbox\.com|www\.nintendo\.com)/'),
  fonte_id text, auto boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (game_id, loja, edicao)
);
alter table public.console_prices enable row level security;
revoke all on public.console_prices from public, anon, authenticated;
grant select on public.console_prices to anon, authenticated;
drop policy if exists "precos console publicos" on public.console_prices;
create policy "precos console publicos" on public.console_prices for select to anon, authenticated
  using (not exists (select 1 from public.game_console c where c.game_id = console_prices.game_id and c.hidden));

create table if not exists internal.console_price_history (
  game_id text not null, loja text not null, edicao text not null, observed_on date not null,
  price_cents int, primary key (game_id, loja, edicao, observed_on));
alter table internal.console_price_history enable row level security;
revoke all on internal.console_price_history from public, anon, authenticated;

create or replace function internal.sync_console_prices()
returns text language plpgsql security definer set search_path = '' as $$
declare r record; j jsonb; lst numeric; msrp numeric; ok int := 0; falhas int := 0; img text;
  hoje date := (now() at time zone 'America/Bahia')::date;
begin
  for r in select * from public.console_prices where auto and loja = 'xbox' and fonte_id ~ '^[0-9A-Z]{12}$' loop
    begin
      j := internal.http_json('https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=' || r.fonte_id || '&market=BR&languages=pt-br');
      select (av #>> '{OrderManagementData,Price,ListPrice}')::numeric, (av #>> '{OrderManagementData,Price,MSRP}')::numeric into lst, msrp
        from jsonb_array_elements(j #> '{Products,0,DisplaySkuAvailabilities}') sa, jsonb_array_elements(sa->'Availabilities') av
       where av->'Actions' ? 'Purchase' and (av #>> '{OrderManagementData,Price,CurrencyCode}') = 'BRL'
         and (av #>> '{OrderManagementData,Price,ListPrice}')::numeric > 0
       order by (av #>> '{OrderManagementData,Price,ListPrice}')::numeric limit 1;
      if lst is null then falhas := falhas + 1; continue; end if;
      update public.console_prices set price_cents = round(lst * 100), regular_cents = round(greatest(coalesce(msrp, 0), lst) * 100), updated_at = now()
       where game_id = r.game_id and loja = r.loja and edicao = r.edicao;
      insert into internal.console_price_history values (r.game_id, r.loja, r.edicao, hoje, round(lst * 100))
        on conflict (game_id, loja, edicao, observed_on) do update set price_cents = excluded.price_cents;
      ok := ok + 1;
      perform pg_sleep(0.3);
    exception when others then falhas := falhas + 1;
    end;
  end loop;
  for r in select * from public.game_console where cover_url is null and xbox_capa_id ~ '^[0-9A-Z]{12}$' loop
    begin
      j := internal.http_json('https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=' || r.xbox_capa_id || '&market=BR&languages=pt-br');
      select i->>'Uri' into img from jsonb_array_elements(j #> '{Products,0,LocalizedProperties,0,Images}') i where i->>'ImagePurpose' = 'Poster' limit 1;
      if img ~ '^//store-images\.s-microsoft\.com/image/[A-Za-z0-9._-]+$' then
        update public.game_console set cover_url = 'https:' || img where game_id = r.game_id;
      end if;
    exception when others then null;
    end;
  end loop;
  return ok || ' preços atualizados, ' || falhas || ' falhas';
end $$;
revoke all on function internal.sync_console_prices() from public, anon, authenticated;
select cron.unschedule('veredito-consoles') where exists (select 1 from cron.job where jobname = 'veredito-consoles');
select cron.schedule('veredito-consoles', '27 */3 * * *', $c$select internal.sync_console_prices()$c$);

insert into public.game_console (game_id, name, dev, release_year, genres, age_rating, plataformas, pc_info, xbox_capa_id)
values ('con-gta6', 'Grand Theft Auto VI', 'Rockstar Games', 2026, '{Ação,Mundo aberto}', '18', '{PS5,Xbox Series}', 'Sem data anunciada para PC', '9NL3WWNZLZZN')
on conflict (game_id) do nothing;
insert into public.console_prices (game_id, loja, edicao, price_cents, regular_cents, url, fonte_id, auto) values
 ('con-gta6', 'xbox', 'Padrão', 44990, 44990, 'https://www.xbox.com/pt-BR/games/store/a/9NP019G7NZXT', '9NP019G7NZXT', true),
 ('con-gta6', 'xbox', 'Ultimate', 54990, 54990, 'https://www.xbox.com/pt-BR/games/store/a/9PN8DW2WTFF8', '9PN8DW2WTFF8', true),
 ('con-gta6', 'ps', 'Padrão', 44990, 44990, null, null, false),
 ('con-gta6', 'ps', 'Ultimate', 54990, 54990, null, null, false)
on conflict do nothing;

-- =====================================================================
-- Migrações 36 e 37 (22/11): segunda etapa dos consoles.
-- 36: preço automático da PlayStation Store (página do produto pt-br, "basePrice"/"discountedPrice") e do
--     Nintendo eShop (api.ec.nintendo.com/v1/price?country=BR); capas da PlayStation e da Nintendo;
--     colunas game_console.ps_capa e ns_slug; função internal.brl_cents; GTA VI na PS Store automático;
--     13 jogos iniciais de PS5 e Switch.
-- 37: busca diária de jogos de console (internal.discover_console_games, fonte: "Mais vendidos" do eShop Brasil).
--     Jogo que já está no catálogo da Steam ganha o preço do Switch na mesma página; o resto vira jogo de console.
--     Funções internal.nome_norm e internal.nintendo_ficha (lê o JSON-LD da página do eShop: nome, editora,
--     classificação indicativa, capa e preço). Cron 'veredito-novos-jogos' passou a chamar discover_console_games(10).
-- O SQL completo está nas migrações aplicadas no Supabase (consoles_etapa2 e consoles_busca_diaria).
alter table public.game_console add column if not exists ps_capa text, add column if not exists ns_slug text;
create or replace function internal.brl_cents(t text) returns int language sql immutable set search_path = '' as $$
  select case when t ~ '^R\$ ?[0-9.]+,[0-9]{2}$' then (replace(replace(regexp_replace(t, '^R\$ ?', ''), '.', ''), ',', '.')::numeric * 100)::int end
$$;
create or replace function internal.nome_norm(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(
    translate(lower(coalesce(t, '')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
    '(™|®|©|nintendo switch 2 edition|nintendo switch edition|standard edition|edição padrão|edicao padrao)', '', 'g'),
    '[^a-z0-9]+', ' ', 'g'))
$$;

-- Migração 38 (22/11): interação entre usuários (aprovado no quadro, página "Interação").
-- Indicar jogo, compatibilidade de gosto, feed "Seguindo", listas públicas, duelo da semana, desafio do mês e resenhista da semana.

------------------------------------------------------------------ indicar
alter table public.notifications add column if not exists game_id text, add column if not exists msg text;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (
  (kind = 'reply' and thread_id is not null) or kind = 'follow' or (kind = 'indica' and game_id is not null));
alter table internal.alert_queue drop constraint if exists alert_queue_kind_check;
alter table internal.alert_queue add constraint alert_queue_kind_check check (kind = any (array['promo','resenha','resp','teste','seguir','indica']));

create or replace function public.indicar(p_para text, p_jogo text, p_msg text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); alvo uuid; m text; r jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform internal.checar_bloqueio(uid);
  select id into alvo from public.profiles where lower(username) = lower(btrim(p_para));
  if alvo is null or alvo = uid then return 'pessoa_invalida'; end if;
  if not exists (select 1 from public.follows where follower_id = uid and followed_id = alvo) then return 'nao_segue'; end if;
  if not exists (select 1 from public.game_steam where game_id = p_jogo and not hidden)
     and not exists (select 1 from public.game_console where game_id = p_jogo and not hidden) then return 'jogo_invalido'; end if;
  if (select count(*) from public.notifications where actor_id = uid and kind = 'indica' and created_at > now() - interval '1 day') >= 10 then return 'limite'; end if;
  if exists (select 1 from public.notifications where actor_id = uid and user_id = alvo and kind = 'indica' and game_id = p_jogo and created_at > now() - interval '30 days') then return 'ja_indicado'; end if;
  m := nullif(btrim(regexp_replace(coalesce(p_msg, ''), '[[:space:]]+', ' ', 'g')), '');
  if m is not null then
    if char_length(m) > 120 then return 'msg_longa'; end if;
    if m ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$))' then return 'msg_link'; end if;
    r := internal.texto_sightengine(m);
    if not (r ->> 'ok')::boolean then
      perform internal.punir(uid, 'indicacao', r ->> 'motivo');
      insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (uid, 'indicacao', 'recusado', r);
      return 'recusado';
    end if;
  end if;
  insert into public.notifications (user_id, actor_id, kind, game_id, msg) values (alvo, uid, 'indica', p_jogo, m);
  return 'ok';
end $$;
revoke all on function public.indicar(text, text, text) from public, anon;
grant execute on function public.indicar(text, text, text) to authenticated;

create or replace function internal.alert_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare autor text; ttl text; jogo text;
begin
  begin
    select coalesce(nullif(p.username, ''), 'Alguém') into autor from (select 1) x left join public.profiles p on p.id = new.actor_id;
    if new.kind = 'follow' then
      insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
      select new.user_id, 'seguir', 'seguir:' || new.id, 'Novo seguidor', autor || ' começou a seguir você no Veredito.', '#resenhas'
      from (select 1) x left join public.user_settings s on s.user_id = new.user_id
      where coalesce(s.prefs -> 'seguir', 'true'::jsonb) <> 'false'::jsonb
      on conflict (user_id, dedupe) do nothing;
      return new;
    end if;
    if new.kind = 'indica' then
      select coalesce((select name from public.game_steam where game_id = new.game_id), (select name from public.game_console where game_id = new.game_id), 'um jogo') into jogo;
      insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
      select new.user_id, 'indica', 'indica:' || new.id, autor || ' te indicou um jogo', autor || ' te indicou ' || left(jogo, 80) || coalesce(': "' || new.msg || '"', '.'), '#jogo-' || new.game_id
      from (select 1) x left join public.user_settings s on s.user_id = new.user_id
      where coalesce(s.prefs -> 'indica', 'true'::jsonb) <> 'false'::jsonb
      on conflict (user_id, dedupe) do nothing;
      return new;
    end if;
    select t.title into ttl from public.threads t where t.id = new.thread_id;
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select new.user_id, 'resp', 'resp:' || new.id, 'Responderam ao seu tópico', autor || ' respondeu no seu tópico: ' || left(coalesce(ttl, 'seu tópico'), 100), '#comunidade'
    from (select 1) x left join public.user_settings s on s.user_id = new.user_id
    where coalesce(s.prefs -> 'resp', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
  exception when others then raise warning 'alert_reply: %', sqlerrm;
  end;
  return new;
end $$;

------------------------------------------------------------------ compatibilidade
create or replace function public.compatibilidade(p_nome text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with eu as (select (select auth.uid()) id), ela as (select id from public.profiles where lower(username) = lower(btrim(p_nome))),
  c as (select a.game_id, a.rating ma, b.rating mb from public.reviews a join public.reviews b on b.game_id = a.game_id
         where a.user_id = (select id from eu) and b.user_id = (select id from ela) and a.user_id <> b.user_id),
  amou as (select b.game_id, b.rating from public.reviews b where b.user_id = (select id from ela) and b.rating >= 8.5
           and not exists (select 1 from public.reviews a where a.user_id = (select id from eu) and a.game_id = b.game_id)
           order by b.rating desc, b.created_at desc limit 3)
  select case when (select id from eu) is null or (select id from ela) is null then null else jsonb_build_object(
    'comum', (select count(*) from c),
    'pct', case when (select count(*) from c) >= 3 then greatest(0, least(100, round(100 - (select avg(abs(ma - mb)) from c) * 20)))::int end,
    'concordam', coalesce((select jsonb_agg(jsonb_build_object('jogo', game_id, 'eu', ma, 'ela', mb)) from (select * from c order by abs(ma - mb), greatest(ma, mb) desc limit 3) x), '[]'),
    'amou', coalesce((select jsonb_agg(jsonb_build_object('jogo', game_id, 'nota', rating)) from amou), '[]')) end
$$;
revoke all on function public.compatibilidade(text) from public, anon;
grant execute on function public.compatibilidade(text) to authenticated;

------------------------------------------------------------------ listas públicas
create table if not exists public.listas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  nome text not null check (char_length(nome) between 3 and 60),
  descricao text check (char_length(descricao) <= 200),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.lista_itens (
  lista_id uuid not null references public.listas(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 40),
  comentario text check (char_length(comentario) <= 80),
  pos int not null default 0, created_at timestamptz not null default now(),
  primary key (lista_id, game_id));
create table if not exists public.lista_curtidas (
  lista_id uuid not null references public.listas(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (lista_id, user_id));
alter table public.listas enable row level security;
alter table public.lista_itens enable row level security;
alter table public.lista_curtidas enable row level security;
revoke all on public.listas, public.lista_itens, public.lista_curtidas from public, anon, authenticated;
grant select on public.listas, public.lista_itens, public.lista_curtidas to anon, authenticated;
grant insert, delete on public.listas, public.lista_itens, public.lista_curtidas to authenticated;
grant update (nome, descricao) on public.listas to authenticated;
grant update (comentario, pos) on public.lista_itens to authenticated;
create policy listas_ler on public.listas for select to anon, authenticated using (true);
create policy listas_criar on public.listas for insert to authenticated with check (user_id = (select auth.uid()));
create policy listas_mudar on public.listas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy listas_apagar on public.listas for delete to authenticated using (user_id = (select auth.uid()));
create policy itens_ler on public.lista_itens for select to anon, authenticated using (true);
create policy itens_criar on public.lista_itens for insert to authenticated with check (exists (select 1 from public.listas l where l.id = lista_id and l.user_id = (select auth.uid())));
create policy itens_mudar on public.lista_itens for update to authenticated using (exists (select 1 from public.listas l where l.id = lista_id and l.user_id = (select auth.uid())));
create policy itens_apagar on public.lista_itens for delete to authenticated using (exists (select 1 from public.listas l where l.id = lista_id and l.user_id = (select auth.uid())));
create policy curt_ler on public.lista_curtidas for select to anon, authenticated using (true);
create policy curt_criar on public.lista_curtidas for insert to authenticated with check (user_id = (select auth.uid()));
create policy curt_apagar on public.lista_curtidas for delete to authenticated using (user_id = (select auth.uid()));

create or replace function internal.lista_antes() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb; t text; dono uuid;
begin
  if tg_table_name = 'listas' then
    dono := new.user_id;
    perform internal.checar_bloqueio(dono);
    if tg_op = 'INSERT' and (select count(*) from public.listas where user_id = dono) >= 20 then raise exception 'limite_listas'; end if;
    if tg_op = 'INSERT' and exists (select 1 from public.listas where user_id = dono and created_at > now() - interval '20 seconds') then raise exception 'devagar'; end if;
    new.nome := btrim(regexp_replace(new.nome, '[[:space:]]+', ' ', 'g'));
    new.descricao := nullif(btrim(regexp_replace(coalesce(new.descricao, ''), '[[:space:]]+', ' ', 'g')), '');
    new.updated_at := now();
    t := new.nome || ' ' || coalesce(new.descricao, '');
  else
    select l.user_id into dono from public.listas l where l.id = new.lista_id;
    perform internal.checar_bloqueio(dono);
    if tg_op = 'INSERT' and (select count(*) from public.lista_itens where lista_id = new.lista_id) >= 50 then raise exception 'limite_itens'; end if;
    if not exists (select 1 from public.game_steam where game_id = new.game_id and not hidden)
       and not exists (select 1 from public.game_console where game_id = new.game_id and not hidden) then raise exception 'jogo_invalido'; end if;
    new.comentario := nullif(btrim(regexp_replace(coalesce(new.comentario, ''), '[[:space:]]+', ' ', 'g')), '');
    t := coalesce(new.comentario, '');
    update public.listas set updated_at = now() where id = new.lista_id;
  end if;
  if t ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$))' then raise exception 'texto_link'; end if;
  if btrim(t) <> '' then
    r := internal.texto_sightengine(t);
    if not (r ->> 'ok')::boolean then
      perform internal.punir(dono, 'lista', r ->> 'motivo');
      insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (dono, 'lista', 'recusado', r);
      raise exception 'texto_recusado';
    end if;
  end if;
  return new;
end $$;
revoke all on function internal.lista_antes() from public, anon, authenticated;
create trigger lista_antes before insert or update on public.listas for each row execute function internal.lista_antes();
create trigger item_antes before insert or update on public.lista_itens for each row execute function internal.lista_antes();

------------------------------------------------------------------ feed "Seguindo"
create or replace function public.feed_seguindo(p_limite int default 40)
returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select followed_id id from public.follows where follower_id = (select auth.uid())),
  ev as (
    select 'resenha' tipo, r.user_id, r.created_at em, jsonb_build_object('id', r.id, 'jogo', r.game_id, 'titulo', r.title, 'nota', r.rating) d
      from public.reviews r where r.user_id in (select id from s) and r.created_at > now() - interval '60 days'
    union all
    select 'conquista', c.user_id, c.em, jsonb_build_object('codigo', c.codigo)
      from internal.conquistas c where c.user_id in (select id from s) and c.em > now() - interval '60 days' and c.codigo not like 'moldura_%'
    union all
    select 'lista', l.user_id, l.created_at, jsonb_build_object('id', l.id, 'nome', l.nome, 'n', (select count(*) from public.lista_itens i where i.lista_id = l.id))
      from public.listas l where l.user_id in (select id from s) and l.created_at > now() - interval '60 days'
  )
  select coalesce(jsonb_agg(jsonb_build_object('tipo', tipo, 'nome', p.username, 'em', em, 'd', d) order by em desc), '[]')
  from (select * from ev order by em desc limit least(greatest(coalesce(p_limite, 40), 1), 80)) e join public.profiles p on p.id = e.user_id
$$;
revoke all on function public.feed_seguindo(int) from public, anon;
grant execute on function public.feed_seguindo(int) to authenticated;

------------------------------------------------------------------ duelo da semana
create table if not exists public.duelos (
  id smallint generated always as identity primary key,
  game_a text not null, game_b text not null check (game_a <> game_b),
  inicio timestamptz not null, fim timestamptz not null check (fim > inicio));
create table if not exists internal.duelo_votos (
  duelo_id smallint not null references public.duelos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  escolha char(1) not null check (escolha in ('a','b')), em timestamptz not null default now(),
  primary key (duelo_id, user_id));
alter table public.duelos enable row level security;
alter table internal.duelo_votos enable row level security;
revoke all on public.duelos from public, anon, authenticated;
grant select on public.duelos to anon, authenticated;
create policy duelos_ler on public.duelos for select to anon, authenticated using (true);
revoke all on internal.duelo_votos from public, anon, authenticated;

create or replace function public.duelo_atual()
returns jsonb language sql stable security definer set search_path = '' as $$
  with d as (select * from public.duelos where inicio <= now() order by inicio desc limit 1),
  v as (select escolha, count(*) n from internal.duelo_votos where duelo_id = (select id from d) group by 1),
  meu as (select escolha from internal.duelo_votos where duelo_id = (select id from d) and user_id = (select auth.uid())),
  ant as (select x.*, (select count(*) from internal.duelo_votos where duelo_id = x.id and escolha = 'a') va,
                      (select count(*) from internal.duelo_votos where duelo_id = x.id and escolha = 'b') vb
          from public.duelos x where x.fim <= now() order by x.fim desc limit 1)
  select case when (select id from d) is null then null else jsonb_build_object(
    'id', (select id from d), 'a', (select game_a from d), 'b', (select game_b from d), 'fim', (select fim from d),
    'aberto', (select fim > now() from d), 'meu', (select escolha from meu),
    'va', case when exists (select 1 from meu) or (select fim <= now() from d) then coalesce((select n from v where escolha = 'a'), 0) end,
    'vb', case when exists (select 1 from meu) or (select fim <= now() from d) then coalesce((select n from v where escolha = 'b'), 0) end,
    'anterior', (select jsonb_build_object('a', game_a, 'b', game_b, 'va', va, 'vb', vb) from ant)) end
$$;
grant execute on function public.duelo_atual() to anon, authenticated;

create or replace function public.votar_duelo(p_duelo smallint, p_escolha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform internal.checar_bloqueio(uid);
  if p_escolha not in ('a','b') then raise exception 'escolha_invalida'; end if;
  if not exists (select 1 from public.duelos where id = p_duelo and inicio <= now() and fim > now()) then raise exception 'duelo_fechado'; end if;
  insert into internal.duelo_votos (duelo_id, user_id, escolha) values (p_duelo, uid, p_escolha) on conflict do nothing;
  return public.duelo_atual();
end $$;
revoke all on function public.votar_duelo(smallint, text) from public, anon;
grant execute on function public.votar_duelo(smallint, text) to authenticated;

create or replace function internal.criar_duelo() returns text language plpgsql security definer set search_path = '' as $$
declare ini timestamptz := date_trunc('week', now() at time zone 'America/Bahia') at time zone 'America/Bahia';
  a record; b record;
begin
  if exists (select 1 from public.duelos where inicio = ini) then return 'já existe'; end if;
  select g.game_id, g.genres[1] gen into a from public.game_steam g
   where not g.hidden and coalesce(g.age_rating, 'L') <> '18' and g.positive + g.negative >= 5000 and g.positive::numeric / (g.positive + g.negative) >= 0.9
     and coalesce(array_length(g.genres, 1), 0) > 0
     and not exists (select 1 from public.duelos d where (d.game_a = g.game_id or d.game_b = g.game_id) and d.inicio > now() - interval '12 weeks')
   order by random() limit 1;
  if a.game_id is null then return 'sem jogos'; end if;
  select g.game_id into b from public.game_steam g
   where not g.hidden and g.game_id <> a.game_id and coalesce(g.age_rating, 'L') <> '18' and g.positive + g.negative >= 5000
     and g.positive::numeric / (g.positive + g.negative) >= 0.9 and a.gen = any (g.genres)
     and not exists (select 1 from public.duelos d where (d.game_a = g.game_id or d.game_b = g.game_id) and d.inicio > now() - interval '12 weeks')
   order by random() limit 1;
  if b.game_id is null then return 'sem par'; end if;
  insert into public.duelos (game_a, game_b, inicio, fim) values (a.game_id, b.game_id, ini, ini + interval '7 days' - interval '1 second');
  return a.game_id || ' x ' || b.game_id;
end $$;
revoke all on function internal.criar_duelo() from public, anon, authenticated;

------------------------------------------------------------------ desafio do mês
create table if not exists public.desafios_mes (
  mes date primary key check (extract(day from mes) = 1),
  titulo text not null, descricao text not null, meta int not null check (meta between 1 and 20),
  genero text, emoji text not null default '🎯');
create table if not exists internal.desafio_mes_feitos (
  mes date not null, user_id uuid not null references public.profiles(id) on delete cascade, em timestamptz not null default now(),
  primary key (mes, user_id));
alter table public.desafios_mes enable row level security;
alter table internal.desafio_mes_feitos enable row level security;
revoke all on public.desafios_mes from public, anon, authenticated;
grant select on public.desafios_mes to anon, authenticated;
create policy dm_ler on public.desafios_mes for select to anon, authenticated using (true);
revoke all on internal.desafio_mes_feitos from public, anon, authenticated;

alter table internal.conquistas drop constraint if exists conquistas_codigo_check;
alter table internal.conquistas add constraint conquistas_codigo_check check (codigo in
  ('primeira','critico','cem','cacador','conversa','fundador','moldura_rara','moldura_epica','moldura_lendaria','moldura_fundador','estreia','criador','moldura_criador')
  or codigo ~ '^mes_[0-9]{4}_[0-9]{2}$');

create or replace function internal.desafio_mes_progresso(uid uuid, m date) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.reviews r, public.desafios_mes d
   where d.mes = m and r.user_id = uid
     and (r.created_at at time zone 'America/Bahia') >= m and (r.created_at at time zone 'America/Bahia') < m + interval '1 month'
     and (d.genero is null
          or exists (select 1 from public.game_steam g where g.game_id = r.game_id and d.genero = any (g.genres))
          or exists (select 1 from public.game_console g where g.game_id = r.game_id and d.genero = any (g.genres)))
$$;
revoke all on function internal.desafio_mes_progresso(uuid, date) from public, anon, authenticated;

create or replace function internal.desafio_mes_resenha() returns trigger language plpgsql security definer set search_path = '' as $$
declare m date := date_trunc('month', now() at time zone 'America/Bahia')::date; d record;
begin
  begin
    select * into d from public.desafios_mes where mes = m;
    if d.mes is null or exists (select 1 from internal.desafio_mes_feitos where mes = m and user_id = new.user_id) then return null; end if;
    if internal.desafio_mes_progresso(new.user_id, m) >= d.meta then
      insert into internal.desafio_mes_feitos (mes, user_id) values (m, new.user_id) on conflict do nothing;
      insert into internal.conquistas (user_id, codigo) values (new.user_id, 'mes_' || to_char(m, 'YYYY_MM')) on conflict do nothing;
    end if;
  exception when others then raise warning 'desafio_mes: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function internal.desafio_mes_resenha() from public, anon, authenticated;
create trigger desafio_mes_resenha after insert on public.reviews for each row execute function internal.desafio_mes_resenha();

create or replace function public.desafio_mes_atual() returns jsonb language sql stable security definer set search_path = '' as $$
  with d as (select * from public.desafios_mes where mes = date_trunc('month', now() at time zone 'America/Bahia')::date)
  select case when (select mes from d) is null then null else jsonb_build_object(
    'mes', (select mes from d), 'titulo', (select titulo from d), 'descricao', (select descricao from d), 'meta', (select meta from d),
    'emoji', (select emoji from d), 'fim', ((select mes from d) + interval '1 month') at time zone 'America/Bahia',
    'progresso', case when (select auth.uid()) is null then null else internal.desafio_mes_progresso((select auth.uid()), (select mes from d)) end,
    'feitos', (select count(*) from internal.desafio_mes_feitos f where f.mes = (select mes from d)),
    'primeiros', coalesce((select jsonb_agg(jsonb_build_object('nome', p.username, 'em', f.em) order by f.em)
       from (select * from internal.desafio_mes_feitos f where f.mes = (select mes from d) order by f.em limit 5) f join public.profiles p on p.id = f.user_id), '[]')) end
$$;
grant execute on function public.desafio_mes_atual() to anon, authenticated;

create or replace function internal.criar_desafio_mes() returns text language plpgsql security definer set search_path = '' as $$
declare m date := date_trunc('month', now() at time zone 'America/Bahia')::date;
  nomes text[] := array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
begin
  insert into public.desafios_mes (mes, titulo, descricao, meta, emoji)
  values (m, 'Desafio de ' || nomes[extract(month from m)::int], 'Resenhe 3 jogos em ' || nomes[extract(month from m)::int], 3, '🎯')
  on conflict do nothing;
  return 'ok';
end $$;
revoke all on function internal.criar_desafio_mes() from public, anon, authenticated;

insert into public.desafios_mes (mes, titulo, descricao, meta, emoji) values
 ('2026-11-01', 'Aquecimento de novembro', 'Resenhe 2 jogos antes da abertura', 2, '🔥'),
 ('2026-12-01', 'Maratona de Inverno', 'Resenhe 3 jogos em dezembro', 3, '❄️')
on conflict do nothing;

------------------------------------------------------------------ resenhista da semana
create or replace function public.destaque_semana() returns jsonb language sql stable security definer set search_path = '' as $$
  with v as (
    select r.user_id autor, r.id rid, count(*) n
      from public.review_votes rv join public.reviews r on r.id = rv.review_id
      join public.profiles pv on pv.id = rv.user_id
     where rv.positivo and rv.created_at > now() - interval '7 days' and rv.user_id <> r.user_id
       and pv.created_at < now() - interval '3 days'
     group by 1, 2),
  t as (select autor, sum(n) uteis, count(distinct rid) resenhas from v group by 1 having sum(n) >= 3 order by sum(n) desc, max(n) desc limit 3)
  select coalesce(jsonb_agg(jsonb_build_object('nome', p.username, 'uteis', t.uteis, 'resenhas', t.resenhas,
      'melhor', (select jsonb_build_object('id', r.id, 'jogo', r.game_id, 'titulo', r.title, 'n', v.n) from v join public.reviews r on r.id = v.rid where v.autor = t.autor order by v.n desc limit 1))
    order by t.uteis desc), '[]')
  from t join public.profiles p on p.id = t.autor
$$;
grant execute on function public.destaque_semana() to anon, authenticated;

------------------------------------------------------------------ crons e primeiros dados
select internal.criar_duelo();
select cron.unschedule('veredito-duelo') where exists (select 1 from cron.job where jobname = 'veredito-duelo');
select cron.schedule('veredito-duelo', '5 3 * * 1', $c$select internal.criar_duelo()$c$);
select cron.unschedule('veredito-desafio-mes') where exists (select 1 from cron.job where jobname = 'veredito-desafio-mes');
select cron.schedule('veredito-desafio-mes', '10 3 1 * *', $c$select internal.criar_desafio_mes()$c$);

-- Migração 39 (23/11): capas verticais de verdade para os jogos de console.
-- Nintendo entrega arte horizontal (16:9) e a PS Store quadrada; no site todo cartão é vertical.
-- Ordem: PS Store (PORTRAIT_BANNER) -> mesma obra na Steam (capa da biblioteca 600x900) -> SteamGridDB (se a chave estiver no Vault).
alter table public.game_console add column if not exists cover_vertical boolean not null default false;

create or replace function internal.nome_norm(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(translate(lower(coalesce(t,'')),'áàâãäéèêëíìîïóòôõöúùûüçñ’®™©','aaaaaeeeeiiiiooooouuuucn'''),'[^a-z0-9]+',' ','g'))
$$;

create or replace function internal.http_txt(p_url text, p_auth text default null) returns text language plpgsql security definer set search_path = '' as $$
declare r extensions.http_response;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '8');
  select * into r from extensions.http(('GET', p_url,
    case when p_auth is null then array[extensions.http_header('User-Agent','Mozilla/5.0 (compatible; VereditoBot/1.0)')]
         else array[extensions.http_header('User-Agent','Mozilla/5.0 (compatible; VereditoBot/1.0)'), extensions.http_header('Authorization','Bearer '||p_auth)] end,
    null, null)::extensions.http_request);
  if r.status <> 200 then return null; end if;
  return r.content;
exception when others then return null;
end $$;
revoke all on function internal.http_txt(text,text) from public, anon, authenticated;

create or replace function internal.capa_console(p_id text) returns text language plpgsql security definer set search_path = '' as $$
declare g record; u text; c text; j jsonb; it jsonb; app int; chave text; sid text;
begin
  select * into g from public.game_console where game_id = p_id;
  if g.game_id is null then return 'jogo?'; end if;
  -- 1) PS Store: arte "retrato"
  select url into u from public.console_prices where game_id = p_id and loja = 'ps' and url ~ '^https://store\.playstation\.com/' limit 1;
  if u is not null then
    c := internal.http_txt(u);
    u := substring(c from '"role":"PORTRAIT_BANNER","type":"IMAGE","url":"(https://image\.api\.playstation\.com/[A-Za-z0-9/_.-]+)"');
    if u is not null then
      update public.game_console set cover_url = u, cover_vertical = true where game_id = p_id;
      return 'ps';
    end if;
  end if;
  -- 2) a mesma obra na Steam
  c := internal.http_txt('https://store.steampowered.com/api/storesearch/?cc=BR&l=portuguese&term=' || extensions.urlencode(g.name));
  begin j := c::jsonb; exception when others then j := null; end;
  for it in select x from jsonb_array_elements(coalesce(j->'items','[]'::jsonb)) x loop
    if internal.nome_norm(it->>'name') = internal.nome_norm(g.name) then app := (it->>'id')::int; exit; end if;
  end loop;
  if app is not null then
    c := internal.http_txt('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' ||
      extensions.urlencode(jsonb_build_object('ids', jsonb_build_array(jsonb_build_object('appid', app)),
        'context', jsonb_build_object('language','brazilian','country_code','BR'),
        'data_request', jsonb_build_object('include_assets', true))::text));
    begin j := c::jsonb; exception when others then j := null; end;
    u := j #>> '{response,store_items,0,assets,library_capsule}';
    if u ~ '^[A-Za-z0-9/_.-]+[.](jpg|png)$' then
      update public.game_console set cover_url = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || app || '/' || u, cover_vertical = true where game_id = p_id;
      return 'steam';
    end if;
  end if;
  -- 3) SteamGridDB (só com a chave guardada no Vault com o nome steamgriddb_key)
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'steamgriddb_key';
  if chave is not null then
    c := internal.http_txt('https://www.steamgriddb.com/api/v2/search/autocomplete/' || extensions.urlencode(regexp_replace(g.name,'[™®©]','','g')), chave);
    begin j := c::jsonb; exception when others then j := null; end;
    for it in select x from jsonb_array_elements(coalesce(j->'data','[]'::jsonb)) x loop
      if internal.nome_norm(it->>'name') = internal.nome_norm(g.name) then sid := it->>'id'; exit; end if;
    end loop;
    if sid is null then sid := j #>> '{data,0,id}'; end if;
    if sid ~ '^[0-9]+$' then
      c := internal.http_txt('https://www.steamgriddb.com/api/v2/grids/game/' || sid || '?dimensions=600x900&types=static&nsfw=false&humor=false&epilepsy=false', chave);
      begin j := c::jsonb; exception when others then j := null; end;
      u := j #>> '{data,0,url}';
      if u ~ '^https://cdn2\.steamgriddb\.com/[A-Za-z0-9/_.-]+[.](jpg|png|webp)$' then
        update public.game_console set cover_url = u, cover_vertical = true where game_id = p_id;
        return 'steamgriddb';
      end if;
    end if;
  end if;
  return 'nao_achou';
end $$;
revoke all on function internal.capa_console(text) from public, anon, authenticated;

create or replace function internal.capas_console(p_max int default 40) returns text language plpgsql security definer set search_path = '' as $$
declare r record; s text; out text := '';
begin
  for r in select game_id from public.game_console where not hidden and not cover_vertical order by game_id limit greatest(1, least(p_max, 80)) loop
    s := internal.capa_console(r.game_id); out := out || r.game_id || '=' || s || ' ';
  end loop;
  return out;
end $$;
revoke all on function internal.capas_console(int) from public, anon, authenticated;

update public.game_console set cover_vertical = true where cover_url ~ '^https://store-images\.s-microsoft\.com/';
select cron.unschedule('veredito-capas-console') where exists (select 1 from cron.job where jobname = 'veredito-capas-console');
select cron.schedule('veredito-capas-console', '41 5 * * *', $c$select internal.capas_console(40)$c$);

-- Migração 40 (23/11): capas de console mais leves e busca no SteamGridDB separada (internal.capa_sgdb).
-- A chave do SteamGridDB fica no Vault com o nome steamgriddb_key (colocada pelo dono, nunca no repositório).
-- PS Store: usa a miniatura (?w=440, ~70 KB em vez de ~500 KB). SteamGridDB: usa o campo "thumb" (~90 KB em vez de ~1 MB).
create or replace function internal.capa_sgdb(p_term text) returns text language plpgsql security definer set search_path = '' as $$
declare chave text; c text; j jsonb; it jsonb; sid text; u text;
begin
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'steamgriddb_key';
  if chave is null then return null; end if;
  c := internal.http_txt('https://www.steamgriddb.com/api/v2/search/autocomplete/' || extensions.urlencode(regexp_replace(p_term,'[™®©]','','g')), chave);
  begin j := c::jsonb; exception when others then j := null; end;
  for it in select x from jsonb_array_elements(coalesce(j->'data','[]'::jsonb)) x loop
    if internal.nome_norm(it->>'name') = internal.nome_norm(p_term) then sid := it->>'id'; exit; end if;
  end loop;
  if sid is null then sid := j #>> '{data,0,id}'; end if;
  if sid !~ '^[0-9]+$' then return null; end if;
  c := internal.http_txt('https://www.steamgriddb.com/api/v2/grids/game/' || sid || '?dimensions=600x900&types=static&nsfw=false&humor=false&epilepsy=false', chave);
  begin j := c::jsonb; exception when others then j := null; end;
  u := coalesce(j #>> '{data,0,thumb}', j #>> '{data,0,url}');
  if u ~ '^https://cdn2\.steamgriddb\.com/[A-Za-z0-9/_.-]+[.](jpg|png|webp)$' then return u; end if;
  return null;
end $$;
revoke all on function internal.capa_sgdb(text) from public, anon, authenticated;
-- internal.capa_console passou a: PS Store -> cover_url || '?w=440'; Steam igual; SteamGridDB via internal.capa_sgdb(g.name).
update public.game_console set cover_url = replace(regexp_replace(cover_url,'[.](png|webp)$','.jpg'),'/grid/','/thumb/') where cover_url like 'https://cdn2.steamgriddb.com/grid/%';
update public.game_console set cover_url = coalesce(internal.capa_sgdb('LEGO Star Wars: The Skywalker Saga'), cover_url) where game_id = 'con-lego-star-wars-a-saga-skyw';
update public.game_console set cover_url = cover_url || '?w=440' where cover_url ~ '^https://image\.api\.playstation\.com/.*[.](png|jpg)$';

-- Migração 41 (23/11): segurança. Quem publica não escolhe contadores nem datas.
-- Antes dava para criar uma resenha já com "uteis" alto (moldura sem votos) ou com data antiga (furar limites por dia).
create or replace function internal.forcar_campos() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'reviews' then new.uteis := 0; new.nao_uteis := 0; new.editada_em := null; end if;
  if tg_table_name = 'listas' then new.updated_at := now(); end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function internal.forcar_campos() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['reviews','follows','wishlist','lista_curtidas','lista_itens','listas','replies','threads','reports'] loop
    execute format('drop trigger if exists a0_forcar on public.%I', t);
    execute format('create trigger a0_forcar before insert on public.%I for each row execute function internal.forcar_campos()', t);
  end loop;
end $$;

-- Migração 42 (23/11): INSERT só nas colunas que o site realmente envia.
revoke insert on public.reviews, public.threads, public.replies, public.follows, public.wishlist, public.listas, public.lista_itens, public.lista_curtidas, public.reports from authenticated;
grant insert (user_id, game_id, platform, rating, recommend, hours, title, body, pros, cons) on public.reviews to authenticated;
grant insert (user_id, category, title, body) on public.threads to authenticated;
grant insert (user_id, thread_id, body) on public.replies to authenticated;
grant insert (follower_id, followed_id) on public.follows to authenticated;
grant insert (user_id, game_id) on public.wishlist to authenticated;
grant insert (user_id, nome, descricao) on public.listas to authenticated;
grant insert (lista_id, game_id, comentario, pos) on public.lista_itens to authenticated;
grant insert (lista_id, user_id) on public.lista_curtidas to authenticated;
grant insert (reporter_id, kind, target_id, reason, note) on public.reports to authenticated;

-- Migração 43 (23/11): tier lists (aprovado no quadro, página "Tier list"). Cada pessoa monta as suas.
create table if not exists public.tierlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 80),
  fileiras jsonb not null default '["Lendário","Épico","Raro","Incomum","Comum"]'::jsonb
    check (jsonb_typeof(fileiras) = 'array' and jsonb_array_length(fileiras) between 2 and 6),
  estilo text not null default 'raridade' check (estilo in ('raridade','letras','livre')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.tierlist_itens (
  tierlist_id uuid not null references public.tierlists(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 40),
  fileira smallint not null check (fileira between 0 and 5),
  pos int not null default 0,
  primary key (tierlist_id, game_id));
create table if not exists public.tierlist_curtidas (
  tierlist_id uuid not null references public.tierlists(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (tierlist_id, user_id));
create index if not exists tierlists_user on public.tierlists(user_id, created_at desc);
create index if not exists tierlist_curtidas_data on public.tierlist_curtidas(created_at);
alter table public.tierlists enable row level security;
alter table public.tierlist_itens enable row level security;
alter table public.tierlist_curtidas enable row level security;
revoke all on public.tierlists, public.tierlist_itens, public.tierlist_curtidas from public, anon, authenticated;
grant select on public.tierlists, public.tierlist_itens, public.tierlist_curtidas to anon, authenticated;
grant insert (user_id, titulo, fileiras, estilo) on public.tierlists to authenticated;
grant update (titulo, fileiras, estilo) on public.tierlists to authenticated;
grant delete on public.tierlists to authenticated;
grant insert (tierlist_id, game_id, fileira, pos) on public.tierlist_itens to authenticated;
grant update (fileira, pos) on public.tierlist_itens to authenticated;
grant delete on public.tierlist_itens to authenticated;
grant insert (tierlist_id, user_id) on public.tierlist_curtidas to authenticated;
grant delete on public.tierlist_curtidas to authenticated;
create policy tl_ler on public.tierlists for select to anon, authenticated using (true);
create policy tl_criar on public.tierlists for insert to authenticated with check (user_id = (select auth.uid()));
create policy tl_mudar on public.tierlists for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tl_apagar on public.tierlists for delete to authenticated using (user_id = (select auth.uid()));
create policy tli_ler on public.tierlist_itens for select to anon, authenticated using (true);
create policy tli_criar on public.tierlist_itens for insert to authenticated with check (exists (select 1 from public.tierlists t where t.id = tierlist_id and t.user_id = (select auth.uid())));
create policy tli_mudar on public.tierlist_itens for update to authenticated using (exists (select 1 from public.tierlists t where t.id = tierlist_id and t.user_id = (select auth.uid())));
create policy tli_apagar on public.tierlist_itens for delete to authenticated using (exists (select 1 from public.tierlists t where t.id = tierlist_id and t.user_id = (select auth.uid())));
create policy tlc_ler on public.tierlist_curtidas for select to anon, authenticated using (true);
create policy tlc_criar on public.tierlist_curtidas for insert to authenticated with check (user_id = (select auth.uid()));
create policy tlc_apagar on public.tierlist_curtidas for delete to authenticated using (user_id = (select auth.uid()));

create or replace function internal.tierlist_antes() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb; t text; dono uuid; x jsonb;
begin
  if tg_table_name = 'tierlists' then
    dono := new.user_id;
    perform internal.checar_bloqueio(dono);
    if tg_op = 'INSERT' then
      new.created_at := now();
      if (select count(*) from public.tierlists where user_id = dono) >= 30 then raise exception 'limite_tierlists'; end if;
      if exists (select 1 from public.tierlists where user_id = dono and created_at > now() - interval '20 seconds') then raise exception 'devagar'; end if;
    end if;
    new.updated_at := now();
    new.titulo := btrim(regexp_replace(new.titulo, '[[:space:]]+', ' ', 'g'));
    for x in select v from jsonb_array_elements(new.fileiras) v loop
      if jsonb_typeof(x) <> 'string' or char_length(btrim(x #>> '{}')) not between 1 and 16 then raise exception 'fileira_invalida'; end if;
    end loop;
    t := new.titulo || ' ' || (select string_agg(v #>> '{}', ' ') from jsonb_array_elements(new.fileiras) v);
  else
    select l.user_id into dono from public.tierlists l where l.id = new.tierlist_id;
    perform internal.checar_bloqueio(dono);
    if tg_op = 'INSERT' and (select count(*) from public.tierlist_itens where tierlist_id = new.tierlist_id) >= 30 then raise exception 'limite_itens'; end if;
    if new.fileira >= (select jsonb_array_length(fileiras) from public.tierlists where id = new.tierlist_id) then raise exception 'fileira_invalida'; end if;
    if not exists (select 1 from public.game_steam where game_id = new.game_id and not hidden)
       and not exists (select 1 from public.game_console where game_id = new.game_id and not hidden) then raise exception 'jogo_invalido'; end if;
    return new;
  end if;
  if t ~* '(https?:|www[.]|[a-z0-9-]+[.](com|net|org|br|io|gg|me|xyz|ly)([^a-z]|$))' then raise exception 'texto_link'; end if;
  if tg_op = 'INSERT' or new.titulo is distinct from old.titulo or new.fileiras is distinct from old.fileiras then
    r := internal.texto_sightengine(t);
    if not (r ->> 'ok')::boolean then
      perform internal.punir(dono, 'tierlist', r ->> 'motivo');
      insert into internal.moderacao_log (user_id, tipo, resultado, detalhe) values (dono, 'tierlist', 'recusado', r);
      raise exception 'texto_recusado';
    end if;
  end if;
  return new;
end $$;
revoke all on function internal.tierlist_antes() from public, anon, authenticated;
create trigger tierlist_antes before insert or update on public.tierlists for each row execute function internal.tierlist_antes();
create trigger tierlist_item_antes before insert or update on public.tierlist_itens for each row execute function internal.tierlist_antes();
create trigger a0_forcar before insert on public.tierlist_curtidas for each row execute function internal.forcar_campos();

-- destaques: mais curtidas nos últimos 7 dias (com pelo menos 3 jogos); sem curtidas, as mais recentes
create or replace function public.tierlists_destaque(p_limite int default 6) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by x.c desc, x.em desc), '[]') from (
    select t.id, t.titulo, p.username nome, t.created_at em,
      (select count(*) from public.tierlist_curtidas c where c.tierlist_id = t.id and c.created_at > now() - interval '7 days') c,
      (select count(*) from public.tierlist_curtidas c where c.tierlist_id = t.id) total,
      (select jsonb_agg(i.game_id order by i.fileira, i.pos) from (select * from public.tierlist_itens i where i.tierlist_id = t.id order by i.fileira, i.pos limit 4) i) capas,
      (select count(*) from public.tierlist_itens i where i.tierlist_id = t.id) n
    from public.tierlists t join public.profiles p on p.id = t.user_id
    where (select count(*) from public.tierlist_itens i where i.tierlist_id = t.id) >= 3
    order by c desc, t.created_at desc limit least(greatest(coalesce(p_limite, 6), 1), 20)) x
$$;
grant execute on function public.tierlists_destaque(int) to anon, authenticated;

-- feed "Seguindo" ganha tier lists
create or replace function public.feed_seguindo(p_limite int default 40)
returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select followed_id id from public.follows where follower_id = (select auth.uid())),
  ev as (
    select 'resenha' tipo, r.user_id, r.created_at em, jsonb_build_object('id', r.id, 'jogo', r.game_id, 'titulo', r.title, 'nota', r.rating) d
      from public.reviews r where r.user_id in (select id from s) and r.created_at > now() - interval '60 days'
    union all
    select 'conquista', c.user_id, c.em, jsonb_build_object('codigo', c.codigo)
      from internal.conquistas c where c.user_id in (select id from s) and c.em > now() - interval '60 days' and c.codigo not like 'moldura_%'
    union all
    select 'lista', l.user_id, l.created_at, jsonb_build_object('id', l.id, 'nome', l.nome, 'n', (select count(*) from public.lista_itens i where i.lista_id = l.id))
      from public.listas l where l.user_id in (select id from s) and l.created_at > now() - interval '60 days'
    union all
    select 'tierlist', t.user_id, t.created_at, jsonb_build_object('id', t.id, 'titulo', t.titulo, 'n', (select count(*) from public.tierlist_itens i where i.tierlist_id = t.id))
      from public.tierlists t where t.user_id in (select id from s) and t.created_at > now() - interval '60 days'
  )
  select coalesce(jsonb_agg(jsonb_build_object('tipo', tipo, 'nome', p.username, 'em', em, 'd', d) order by em desc), '[]')
  from (select * from ev order by em desc limit least(greatest(coalesce(p_limite, 40), 1), 80)) e join public.profiles p on p.id = e.user_id
$$;

-- Migração 44 (24/11): Veredle, o jogo do dia (adivinhe pela capa borrada). Um jogo por dia (fuso da Bahia), sorteado entre os populares, sem repetir em 90 dias.
create table if not exists public.veredle_dias (dia date primary key, game_id text not null);
alter table public.veredle_dias enable row level security;
revoke all on public.veredle_dias from public, anon, authenticated;
create table if not exists internal.veredle_jogadas (
  dia date not null, user_id uuid not null references public.profiles(id) on delete cascade,
  tentativas smallint not null check (tentativas between 1 and 6), acertou boolean not null, em timestamptz not null default now(),
  primary key (dia, user_id));
alter table internal.veredle_jogadas enable row level security;
revoke all on internal.veredle_jogadas from public, anon, authenticated;

create or replace function internal.veredle_dia() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Bahia')::date $$;

create or replace function public.veredle_hoje() returns jsonb language plpgsql security definer set search_path = '' as $$
declare d date := internal.veredle_dia(); g text; me uuid := (select auth.uid());
begin
  select game_id into g from public.veredle_dias where dia = d;
  if g is null then
    select s.game_id into g from public.game_steam s
     where not s.hidden and s.positive + s.negative >= 20000
       and not exists (select 1 from public.veredle_dias v where v.game_id = s.game_id and v.dia > d - 90)
     order by random() limit 1;
    if g is null then return null; end if;
    insert into public.veredle_dias (dia, game_id) values (d, g) on conflict (dia) do nothing;
    select game_id into g from public.veredle_dias where dia = d;
  end if;
  return jsonb_build_object('dia', d, 'n', d - date '2026-11-23', 'jogo', g,
    'jogadas', (select count(*) from internal.veredle_jogadas where dia = d),
    'acertos', (select count(*) from internal.veredle_jogadas where dia = d and acertou),
    'dist', (select coalesce(jsonb_object_agg(t, c), '{}') from (select tentativas t, count(*) c from internal.veredle_jogadas where dia = d and acertou group by 1) x),
    'meu', (select jsonb_build_object('t', tentativas, 'ok', acertou) from internal.veredle_jogadas where dia = d and user_id = me));
end $$;
grant execute on function public.veredle_hoje() to anon, authenticated;

create or replace function public.veredle_registrar(p_tentativas int, p_acertou boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_tentativas not between 1 and 6 then raise exception 'invalido'; end if;
  insert into internal.veredle_jogadas (dia, user_id, tentativas, acertou) values (internal.veredle_dia(), me, p_tentativas, coalesce(p_acertou, false)) on conflict do nothing;
  return public.veredle_hoje();
end $$;
revoke all on function public.veredle_registrar(int, boolean) from public, anon;
grant execute on function public.veredle_registrar(int, boolean) to authenticated;

-- Migração 45 (24/11): catálogo maior. Pedidos (jogos_pedidos) passam na frente das listas da Steam,
-- teto do catálogo sobe para 1000 e entram ~250 clássicos e queridinhos (a busca diária confere cada um na Steam:
-- preço no Brasil, 500+ avaliações, sem conteúdo sexual, é jogo de verdade).
do $$
declare f text;
begin
  f := pg_get_functiondef('internal.discover_steam_games'::regproc);
  if position('select p.appid, 50 from internal.jogos_pedidos p' in f) > 0 then
    execute replace(f, 'select p.appid, 50 from internal.jogos_pedidos p', 'select p.appid, 0 from internal.jogos_pedidos p');
  end if;
end $$;

select cron.unschedule('veredito-novos-jogos') where exists (select 1 from cron.job where jobname = 'veredito-novos-jogos');
select cron.schedule('veredito-novos-jogos', '10 7 * * *', $c$select internal.discover_steam_games(20, 1000, 30); select internal.discover_console_games(10); select internal.atualizar_capas(100); select internal.fill_share_images(30);$c$);

-- lote rápido enquanto houver pedido pendente; desliga sozinho quando a fila acaba
create or replace function internal.pedidos_lote() returns text language plpgsql set search_path = '' as $$
declare r text; pend int;
begin
  select count(*) into pend from internal.jogos_pedidos p
   where not exists (select 1 from public.game_steam g where g.appid = p.appid)
     and not exists (select 1 from internal.steam_rejected s where s.appid = p.appid and s.ate > now());
  if pend = 0 then
    perform cron.unschedule('veredito-pedidos-lote');
    return 'fila vazia';
  end if;
  r := internal.discover_steam_games(12, 1000, 15);
  return pend || ' pendentes; ' || r;
end $$;
revoke all on function internal.pedidos_lote() from public, anon, authenticated;
select cron.unschedule('veredito-pedidos-lote') where exists (select 1 from cron.job where jobname = 'veredito-pedidos-lote');
select cron.schedule('veredito-pedidos-lote', '*/3 * * * *', $c$select internal.pedidos_lote()$c$);
insert into internal.jogos_pedidos (appid, nome) select v.a, v.n from (values (10,'Counter-Strike'),(240,'Counter-Strike: Source'),(70,'Half-Life'),(220,'Half-Life 2'),(380,'Half-Life 2: Episode One'),(420,'Half-Life 2: Episode Two'),(400,'Portal'),(550,'Left 4 Dead 2'),(500,'Left 4 Dead'),(440,'Team Fortress 2'),(4000,'Garry''s Mod'),(546560,'Half-Life: Alyx'),(12210,'Grand Theft Auto IV'),(204100,'Max Payne 3'),(12150,'Max Payne 2'),(12140,'Max Payne'),(1174180,'Red Dead Redemption 2'),(110800,'L.A. Noire'),(489830,'The Elder Scrolls V: Skyrim Special Edition'),(377160,'Fallout 4'),(22380,'Fallout: New Vegas'),(22300,'Fallout 3'),(22330,'The Elder Scrolls IV: Oblivion'),(22320,'The Elder Scrolls III: Morrowind'),(379720,'DOOM'),(782330,'DOOM Eternal'),(2280,'Ultimate Doom'),(2300,'DOOM II'),(201810,'Wolfenstein: The New Order'),(205100,'Dishonored'),(403640,'Dishonored 2'),(480490,'Prey'),(20900,'The Witcher: Enhanced Edition'),(20920,'The Witcher 2'),(8930,'Sid Meier''s Civilization V'),(289070,'Sid Meier''s Civilization VI'),(3900,'Sid Meier''s Civilization IV'),(35140,'Batman: Arkham Asylum'),(200260,'Batman: Arkham City'),(208650,'Batman: Arkham Knight'),(7670,'BioShock'),(409710,'BioShock Remastered'),(8850,'BioShock 2'),(409720,'BioShock 2 Remastered'),(8870,'BioShock Infinite'),(1328670,'Mass Effect Legendary Edition'),(47810,'Dragon Age: Origins'),(570940,'DARK SOULS: REMASTERED'),(335300,'DARK SOULS II: Scholar of the First Sin'),(374320,'DARK SOULS III'),(814380,'Sekiro: Shadows Die Twice'),(254700,'Resident Evil 4'),(2050650,'Resident Evil 4'),(883710,'Resident Evil 2'),(952060,'Resident Evil 3'),(418370,'Resident Evil 7'),(1196590,'Resident Evil Village'),(304240,'Resident Evil'),(601150,'Devil May Cry 5'),(631510,'Devil May Cry HD Collection'),(203160,'Tomb Raider'),(391220,'Rise of the Tomb Raider'),(750920,'Shadow of the Tomb Raider'),(33230,'Assassin''s Creed II'),(48190,'Assassin''s Creed Brotherhood'),(242050,'Assassin''s Creed IV Black Flag'),(582160,'Assassin''s Creed Origins'),(812140,'Assassin''s Creed Odyssey'),(220240,'Far Cry 3'),(552520,'Far Cry 5'),(1659040,'HITMAN World of Assassination'),(287700,'METAL GEAR SOLID V: THE PHANTOM PAIN'),(235460,'METAL GEAR RISING: REVENGEANCE'),(584400,'Sonic Mania'),(71340,'Sonic Generations'),(268910,'Cuphead'),(391540,'Undertale'),(588650,'Dead Cells'),(590380,'Into the Breach'),(212680,'FTL: Faster Than Light'),(250900,'The Binding of Isaac: Rebirth'),(311690,'Enter the Gungeon'),(632360,'Risk of Rain 2'),(322330,'Don''t Starve Together'),(219740,'Don''t Starve'),(48000,'LIMBO'),(304430,'INSIDE'),(26800,'Braid'),(40800,'Super Meat Boy'),(387290,'Ori and the Blind Forest'),(1057090,'Ori and the Will of the Wisps'),(250760,'Shovel Knight'),(418530,'Spelunky 2'),(460950,'Katana ZERO'),(219150,'Hotline Miami'),(274170,'Hotline Miami 2'),(239030,'Papers, Please'),(753640,'Outer Wilds'),(264710,'Subnautica'),(242760,'The Forest'),(1326470,'Sons Of The Forest'),(892970,'Valheim'),(294100,'RimWorld'),(427520,'Factorio'),(255710,'Cities: Skylines'),(493340,'Planet Coaster'),(220200,'Kerbal Space Program'),(227300,'Euro Truck Simulator 2'),(270880,'American Truck Simulator'),(1158310,'Crusader Kings III'),(236850,'Europa Universalis IV'),(281990,'Stellaris'),(394360,'Hearts of Iron IV'),(813780,'Age of Empires II: Definitive Edition'),(1466860,'Age of Empires IV'),(1017900,'Age of Empires: Definitive Edition'),(933110,'Age of Empires III: Definitive Edition'),(1934680,'Age of Mythology: Retold'),(1142710,'Total War: WARHAMMER III'),(214950,'Total War: ROME II'),(34330,'Total War: SHOGUN 2'),(779340,'Total War: THREE KINGDOMS'),(4700,'Medieval II: Total War'),(268500,'XCOM 2'),(200510,'XCOM: Enemy Unknown'),(49520,'Borderlands 2'),(729040,'Borderlands GOTY Enhanced'),(397540,'Borderlands 3'),(261640,'Borderlands: The Pre-Sequel'),(239140,'Dying Light'),(383150,'Dead Island Definitive Edition'),(17470,'Dead Space'),(47780,'Dead Space 2'),(1693980,'Dead Space'),(976310,'Mortal Kombat 11'),(1364780,'Street Fighter 6'),(389730,'TEKKEN 7'),(1778820,'TEKKEN 8'),(291550,'Brawlhalla'),(238960,'Path of Exile'),(1172470,'Apex Legends'),(578080,'PUBG: BATTLEGROUNDS'),(1085660,'Destiny 2'),(236390,'War Thunder'),(945360,'Among Us'),(739630,'Phasmophobia'),(381210,'Dead by Daylight'),(252490,'Rust'),(346110,'ARK: Survival Evolved'),(251570,'7 Days to Die'),(221100,'DayZ'),(648800,'Raft'),(962130,'Grounded'),(548430,'Deep Rock Galactic'),(218620,'PAYDAY 2'),(1172620,'Sea of Thieves'),(553850,'HELLDIVERS 2'),(582010,'Monster Hunter: World'),(1446780,'Monster Hunter Rise'),(435150,'Divinity: Original Sin 2'),(291650,'Pillars of Eternity'),(1687950,'Persona 5 Royal'),(1113000,'Persona 4 Golden'),(2161700,'Persona 3 Reload'),(638970,'Yakuza 0'),(834530,'Yakuza Kiwami'),(1235140,'Yakuza: Like a Dragon'),(1462040,'FINAL FANTASY VII REMAKE INTERGRADE'),(359870,'FINAL FANTASY X/X-2 HD Remaster'),(637650,'FINAL FANTASY XV'),(39140,'FINAL FANTASY VII'),(377840,'FINAL FANTASY IX'),(524220,'NieR:Automata'),(1295510,'DRAGON QUEST XI S'),(921570,'OCTOPATH TRAVELER'),(613830,'CHRONO TRIGGER'),(740130,'Tales of Arise'),(1627720,'Lies of P'),(485510,'Nioh: Complete Edition'),(1325200,'Nioh 2'),(1817070,'Marvel''s Spider-Man Remastered'),(1817190,'Marvel''s Spider-Man: Miles Morales'),(1151640,'Horizon Zero Dawn'),(1259420,'Days Gone'),(2215430,'Ghost of Tsushima'),(1659420,'UNCHARTED: Legacy of Thieves Collection'),(1888930,'The Last of Us Part I'),(1190460,'DEATH STRANDING'),(1649240,'Returnal'),(976730,'Halo: The Master Chief Collection'),(1240440,'Halo Infinite'),(1097840,'Gears 5'),(1030840,'Mafia: Definitive Edition'),(1030830,'Mafia II: Definitive Edition'),(360430,'Mafia III: Definitive Edition'),(307690,'Sleeping Dogs: Definitive Edition'),(225540,'Just Cause 3'),(8190,'Just Cause 2'),(1238840,'Battlefield 1'),(1238810,'Battlefield V'),(1238860,'Battlefield 4'),(1517290,'Battlefield 2042'),(1237970,'Titanfall 2'),(1172380,'STAR WARS Jedi: Fallen Order'),(1774580,'STAR WARS Jedi: Survivor'),(1237950,'STAR WARS Battlefront II'),(32370,'STAR WARS: Knights of the Old Republic'),(208580,'STAR WARS: Knights of the Old Republic II'),(241930,'Middle-earth: Shadow of Mordor'),(356190,'Middle-earth: Shadow of War'),(870780,'Control'),(474960,'Quantum Break'),(1222140,'Detroit: Become Human'),(960910,'Heavy Rain'),(960990,'Beyond: Two Souls'),(319630,'Life is Strange'),(532210,'Life is Strange 2'),(2172010,'Until Dawn'),(1449690,'The Walking Dead: The Telltale Definitive Series'),(250320,'The Wolf Among Us'),(1426210,'It Takes Two'),(1222700,'A Way Out'),(1225570,'Unravel Two'),(424840,'Little Nightmares'),(860510,'Little Nightmares II'),(683320,'GRIS'),(638230,'Journey'),(384190,'ABZU'),(383870,'Firewatch'),(501300,'What Remains of Edith Finch'),(1703340,'The Stanley Parable: Ultra Deluxe'),(3590,'Plants vs. Zombies'),(242550,'Rayman Legends'),(17390,'SPORE'),(535930,'Two Point Hospital'),(492720,'Tropico 6'),(916440,'Anno 1800'),(323190,'Frostpunk'),(282070,'This War of Mine'),(262060,'Darkest Dungeon'),(247080,'Crypt of the NecroDancer'),(1942280,'Brotato'),(1868140,'DAVE THE DIVER'),(2231450,'Pizza Tower'),(1817230,'Hi-Fi RUSH'),(1313140,'Cult of the Lamb'),(2138710,'Sifu'),(553420,'TUNIC'),(1145350,'Hades II'),(813230,'ANIMAL WELL'),(1623730,'Palworld'),(526870,'Satisfactory'),(1332010,'Stray'),(990080,'Hogwarts Legacy'),(1888160,'ARMORED CORE VI'),(1562430,'DREDGE'),(1244090,'Sea of Stars'),(1229240,'Chained Echoes'),(1092790,'Inscryption'),(1671210,'DELTARUNE'),(420530,'OneShot'),(206440,'To the Moon'),(48700,'Mount & Blade: Warband'),(261550,'Mount & Blade II: Bannerlord'),(233860,'Kenshi'),(316790,'Grim Fandango Remastered'),(388210,'Day of the Tentacle Remastered'),(32360,'The Secret of Monkey Island: Special Edition'),(1213210,'Command & Conquer Remastered Collection'),(200710,'Torchlight II'),(219990,'Grim Dawn'),(475150,'Titan Quest Anniversary Edition'),(2344520,'Diablo IV'),(71250,'Sonic Adventure DX'),(213610,'Sonic Adventure 2'),(731490,'Crash Bandicoot N. Sane Trilogy'),(996580,'Spyro Reignited Trilogy'),(250180,'METAL SLUG 3'),(985890,'Streets of Rage 4'),(1361510,'Teenage Mutant Ninja Turtles: Shredder''s Revenge'),(587620,'Okami HD'),(363440,'Mega Man Legacy Collection'),(742300,'Mega Man 11'),(3830,'Psychonauts'),(607080,'Psychonauts 2'),(107100,'Bastion'),(237930,'Transistor'),(288470,'Fable Anniversary'),(6910,'Deus Ex'),(238010,'Deus Ex: Human Revolution'),(337000,'Deus Ex: Mankind Divided'),(238210,'System Shock 2'),(2310,'Quake'),(2320,'Quake II'),(2200,'Quake III Arena'),(434050,'Duke Nukem 3D'),(2270,'Wolfenstein 3D'),(1148590,'DOOM 64'),(41070,'Serious Sam 3'),(1030300,'Hollow Knight: Silksong'),(1794680,'Vampire Survivors'),(1086940,'Baldur''s Gate 3'),(1245620,'ELDEN RING'),(2379780,'Balatro'),(367520,'Hollow Knight'),(413150,'Stardew Valley'),(105600,'Terraria'),(504230,'Celeste'),(1145360,'Hades'),(646570,'Slay the Spire'),(620,'Portal 2'),(292030,'The Witcher 3'),(1091500,'Cyberpunk 2077'),(1593500,'God of War'),(1551360,'Forza Horizon 5'),(252950,'Rocket League'),(230410,'Warframe'),(570,'Dota 2'),(730,'Counter-Strike 2'),(1966720,'Lethal Company'),(632470,'Disco Elysium')) v(a,n) where not exists (select 1 from internal.jogos_pedidos p where p.appid=v.a) and not exists (select 1 from public.game_steam g where g.appid=v.a);

-- 24/11 (lote 2): + até 350 pedidos dos jogos mais jogados da Steam (SteamSpy "all", páginas 0 e 1),
-- com 3000+ avaliações e 75%+ positivas. O lote rápido passou a rodar a cada minuto até a fila acabar.
-- select cron.alter_job((select jobid from cron.job where jobname='veredito-pedidos-lote'), schedule := '* * * * *');

-- 24/11 (lote 3): catálogo até 3000 jogos; pedidos por gênero do SteamSpy (internal.pedidos_steamspy) e preços em lote.
create or replace function internal.pedidos_steamspy(p_url text, p_min int, p_pct numeric, p_lim int) returns int language plpgsql set search_path = '' as $$
declare d jsonb; n int;
begin
  d := internal.http_json(p_url);
  if d is null or jsonb_typeof(d) <> 'object' or d ? '_erro' then return 0; end if;
  with c as (select (v->>'appid')::int appid, left(v->>'name',80) nome, coalesce((v->>'positive')::int,0) pos, coalesce((v->>'negative')::int,0) neg
               from jsonb_each(d) e(k,v) where v->>'appid' ~ '^[0-9]+$'),
  ins as (insert into internal.jogos_pedidos (appid, nome)
    select appid, nome from c
     where pos+neg >= p_min and pos::numeric/greatest(pos+neg,1) >= p_pct
       and not exists (select 1 from public.game_steam g where g.appid=c.appid)
       and not exists (select 1 from internal.jogos_pedidos p where p.appid=c.appid)
       and not exists (select 1 from internal.steam_rejected s where s.appid=c.appid and s.ate='infinity')
     order by pos desc limit p_lim returning 1)
  select count(*) into n from ins;
  return n;
end $$;
revoke all on function internal.pedidos_steamspy(text,int,numeric,int) from public, anon, authenticated;
-- pedidos_lote e a busca diária passam a usar teto 3000: internal.discover_steam_games(12, 3000, 15) / (20, 3000, 30).
-- sync_steam_prices: 400 jogos por hora em pedidos de 50 appids (filters=price_overview) — ver migração precos_em_lote.

-- 24/11 (busca recheada): ver migrações busca_recheada, console_mais_paginas, console_sem_edicoes_repetidas, capas_console_fila.
-- * internal.reabastecer_pedidos() toda hora (:52): +mais vendidos BR, +mais avaliados, +lançamentos populares (busca JSON da Steam,
--   100 por página, página muda a cada hora) e um gênero do SteamSpy. internal.pedidos_lote() roda todo minuto (12 jogos) e não desliga mais.
-- * teto do catálogo Steam: 5000. Busca de console olha mais vendidos, todos os jogos de Switch e lançamentos da eShop,
--   sem repetir edições (Definitiva, Lendária, Switch 2 Edition...) de jogos que já existem.
-- * game_console.capa_tentada_em: as capas verticais de console tentam cada jogo uma vez antes de repetir.

-- 24/11 (catálogo na Cloudflare + preços com prioridade): ver migração catalogo_cache_e_precos_prioridade.
-- * game_steam.preco_alterado_em (gatilho marca_preco_alterado): o site baixa /api/catalogo (cópia de até 6 h na Cloudflare)
--   e pede ao banco só as linhas com preco_alterado_em depois da cópia.
-- * sync_steam_prices a cada 10 min, 500 jogos por vez; primeiro lista de desejos, promoções ativas e os 300 mais populares.
-- * teto do catálogo de PC: 10000.

-- 25/11: aviso de promoção também para jogos de console (preços das lojas, tabela console_prices).
-- Dispara quando o preço cai abaixo do normal (>= 5% de desconto) para quem tem o jogo na lista.
-- Função: internal.alert_promo_console(); trigger alerta_promo_console em public.console_prices
-- (after insert or update of price_cents, regular_cents). Mesmo formato de internal.alert_promo.

-- 25/11: vigia de PC para jogos de console. Colunas game_console.pc_checado_em e pc_appid.
-- internal.vigiar_pc_console(p_max): procura cada jogo só de console na Steam (api/storesearch, nome igual por nome_norm);
-- achou: guarda pc_appid, pc_info = 'na Steam' e põe o appid na fila internal.jogos_pedidos (mesmo caminho dos lotes).
-- Quando o jogo entra em game_steam, internal.ligar_console_steam copia os preços de console e a lista de desejos
-- para a página da Steam e esconde a página só de console (só se ela não tiver resenha; resenha nunca é apagada).
-- Cron veredito-vigia-pc: 23 * * * *, 8 jogos por vez (cada jogo conferido mais ou menos a cada 14 horas).

-- 27/11: Veredle sem nome na imagem. veredle_dias.img guarda a arte da biblioteca da Steam (library_hero, sem logo)
-- ou o primeiro print da página (internal.veredle_img). veredle_hoje() preenche na primeira chamada do dia e devolve 'img'.

-- 27/11: os 19 jogos manuais sem capa (Cyberpunk 2077, Hollow Knight, Stardew Valley...) ganharam a capa vertical da Steam
-- (IStoreBrowseService/GetItems, asset library_capsule). Antes o site usava a imagem deitada embutida.

-- ============================================================================================================
-- 10/12/2026 · migração precos_fila_sem_fome
-- A fila de preços dava as 500 vagas de cada rodada só aos jogos prioritários (promoção, lista de desejos, 300 mais
-- populares). Eles passavam de 500, então os outros ~5.800 jogos ficaram até 16 dias sem conferir preço e promoções
-- novas (ex.: Blasphemous a -90%) não apareciam. Agora a fila é:
--   até 200 prioritários conferidos há mais de 9 min  +  os 300 conferidos há mais tempo (o catálogo todo dá a volta em ~4 h).
-- (corpo igual ao anterior; só o trecho "fila as (...)" mudou)
--    fila as (
--      (select appid, game_id from cand
--        where prio and (prices_checked_at is null or prices_checked_at < now() - interval '9 minutes')
--        order by prices_checked_at nulls first, game_id limit 200)
--      union
--      (select appid, game_id from cand order by prices_checked_at nulls first, game_id limit 300))

-- 13/12/2026: clipe da resenha de mais redes (TikTok, Instagram, X, Facebook, Vimeo, Streamable, Dailymotion). Migração clip_mais_redes.
ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_clip_formato;
ALTER TABLE public.reviews ADD CONSTRAINT reviews_clip_formato CHECK ((clip IS NULL) OR (clip ~ '^(yt:[A-Za-z0-9_-]{11}:[0-9]{1,6}|tw:[A-Za-z0-9_-]{3,100}|md:[A-Za-z0-9_-]{3,64}|tk:[0-9]{15,22}|ig:[A-Za-z0-9_-]{5,40}|xt:[0-9]{5,22}|fb:[0-9]{5,22}|vm:[0-9]{5,12}|st:[A-Za-z0-9]{4,12}|dm:[A-Za-z0-9]{5,12})$'));

-- 13/12/2026: canal de promoções no Telegram (migração telegram_promos). Função internal.telegram_promo(), crons
-- veredito-telegram-almoco (12h13) e veredito-telegram-noite (19h13, horário da Bahia). O token do bot fica SÓ no Vault
-- (segredo telegram_bot_token), nunca aqui. Para ligar: update internal.telegram_cfg set canal='@nomedocanal', ligado=true;

-- 13/12/2026 (madrugada): promoção "na hora". Migrações promo_na_hora e telegram_promo_modo_ambiguo.
--  * game_steam.promo_desde: marcada pelo gatilho marca_preco_alterado quando o desconto começa ou aumenta (nula sem desconto).
--  * sync_steam_prices: até 1.500 jogos a cada 10 min (30 pedidos de 50). Prioridade 1: jogos SEM desconto com 500+ avaliações,
--    lista de desejos ou top 300 (são os que podem ENTRAR em promoção); depois 300 em promoção; depois 300 mais antigos.
--  * telegram_promo('agora') a cada 10 min (minuto 4): posta na hora jogo bom que entrou em promoção nas últimas 3 h
--    (até 3 por rodada, 30 por dia). telegram_promo('destaque') às 12h13 e 19h13, se não postou nos últimos 90 min.

-- 15/12/2026: "Roda no meu PC?" (migrações roda_no_meu_pc e gpu_nivel_intel_arc).
--  * public.game_req: requisitos de PC de cada jogo (memória, espaço, nível da placa 1-5, texto mínimo e recomendado), leitura pública.
--  * internal.gpu_nivel(texto): 1 integrada · 2 básica (GTX 750 Ti/1050, RX 550/560) · 3 intermediária (GTX 970/1060/1650/1660, RX 570/580, Intel Arc)
--    · 4 boa (RTX 2060/3060/4060, RX 5600/6600) · 5 topo. Vale a placa mais fraca citada.
--  * internal.atualizar_requisitos(40) a cada 10 min (cron veredito-requisitos): os nunca vistos primeiro, refaz a cada 60 dias.
