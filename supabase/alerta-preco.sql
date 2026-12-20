-- Veredito: alerta de preço (preço-alvo).
-- A pessoa escolhe, para um jogo da lista de desejos, "me avise quando custar até R$ X".
-- O banco confere sozinho sempre que um preço muda (Steam, outras lojas de PC e lojas dos consoles)
-- e põe o aviso na mesma fila dos outros alertas (sininho do aparelho, e-mail e push).
--
-- Só ACRESCENTA coisas: o site que está no ar continua funcionando igual com ou sem este arquivo.
-- Cole tudo no SQL Editor do Supabase (projeto veredito) e rode uma vez. Pode rodar de novo sem problema.
-- Como desfazer: veja o fim do arquivo.

-- ---------------------------------------------------------------- 1) colunas na lista de desejos
alter table public.wishlist add column if not exists alvo_cents integer;
alter table public.wishlist add column if not exists alvo_avisado_cents integer;  -- último preço avisado (evita repetir)
alter table public.wishlist drop constraint if exists wishlist_alvo_faixa;
alter table public.wishlist add constraint wishlist_alvo_faixa
  check (alvo_cents is null or alvo_cents between 100 and 1000000);              -- de R$ 1 a R$ 10.000
create index if not exists wishlist_com_alvo on public.wishlist (game_id) where alvo_cents is not null;

-- a pessoa lê e muda só o próprio alvo (o resto da linha continua só leitura)
grant select (alvo_cents) on public.wishlist to authenticated;
grant update (alvo_cents) on public.wishlist to authenticated;
drop policy if exists wishlist_update on public.wishlist;
create policy wishlist_update on public.wishlist for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- 2) o novo tipo de alerta na fila
alter table internal.alert_queue drop constraint if exists alert_queue_kind_check;
alter table internal.alert_queue add constraint alert_queue_kind_check
  check (kind = any (array['promo','resenha','resp','teste','seguir','indica','alvo']));

-- ---------------------------------------------------------------- 3) menor preço de agora, em qualquer loja
-- As mesmas lojas que a página do jogo mostra. Preço de outra loja de PC só vale se foi conferido nos últimos 7 dias.
create or replace function internal.melhor_preco(p_game text)
returns table (cents integer, loja text)
language sql stable security definer set search_path = '' as $$
  select x.cents, x.loja from (
    select g.price_final as cents, 'Steam' as loja, 0 as ordem
      from public.game_steam g
     where g.game_id = p_game and not coalesce(g.hidden, false) and not coalesce(g.is_free, false) and g.price_final > 0
    union all
    select s.price_cents, case s.shop_id when 16 then 'Epic Games' when 35 then 'GOG' when 50 then 'Nuuvem'
             when 48 then 'Microsoft Store' when 37 then 'Humble Store' when 6 then 'Fanatical'
             when 36 then 'Green Man Gaming' when 52 then 'EA app' when 62 then 'Ubisoft Store' end, 1
      from public.game_store_prices s
     where s.game_id = p_game and s.shop_id in (16, 35, 50, 48, 37, 6, 36, 52, 62)
       and s.price_cents > 0 and s.url like 'https://%' and s.updated_at > now() - interval '7 days'
    union all
    select c.price_cents, case c.loja when 'ps' then 'PlayStation Store' when 'xbox' then 'Microsoft Store'
             when 'switch' then 'Nintendo eShop' else c.loja end, 2
      from public.console_prices c
      join public.game_console gc on gc.game_id = c.game_id and not coalesce(gc.hidden, false)
     where c.game_id = p_game and c.price_cents > 0
  ) x
  order by x.cents, x.ordem
  limit 1
$$;
revoke execute on function internal.melhor_preco(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 4) conferir os alvos de um jogo
-- Avisa quem tem alvo quando o menor preço chega nele. Avisa de novo só se baixar mais ainda,
-- ou se o preço subir acima do alvo e depois voltar.
create or replace function internal.checar_alvos(p_game text)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_preco int; v_loja text; v_nome text; n int := 0; r record;
begin
  if p_game is null or not exists (select 1 from public.wishlist where game_id = p_game and alvo_cents is not null) then
    return 0;
  end if;
  select m.cents, m.loja into v_preco, v_loja from internal.melhor_preco(p_game) m;
  if v_preco is null then return 0; end if;

  update public.wishlist set alvo_avisado_cents = null
   where game_id = p_game and alvo_cents is not null and alvo_avisado_cents is not null and v_preco > alvo_cents;

  select coalesce((select name from public.game_steam where game_id = p_game),
                  (select name from public.game_console where game_id = p_game), p_game) into v_nome;

  for r in
    update public.wishlist w set alvo_avisado_cents = v_preco
     where w.game_id = p_game and w.alvo_cents is not null and v_preco <= w.alvo_cents
       and (w.alvo_avisado_cents is null or v_preco < w.alvo_avisado_cents)
    returning w.user_id, w.alvo_cents
  loop
    insert into internal.alert_queue (user_id, kind, dedupe, title, body, url)
    select r.user_id, 'alvo', 'alvo:' || p_game || ':' || v_preco,
           left(v_nome, 80) || ' chegou no seu preço',
           'Agora por ' || internal.brl(v_preco) || ' na ' || v_loja || ' (você pediu aviso até ' || internal.brl(r.alvo_cents) || ').',
           '#jogo-' || p_game
      from (select 1) x left join public.user_settings s on s.user_id = r.user_id
     where coalesce(s.prefs -> 'alvo', 'true'::jsonb) <> 'false'::jsonb
    on conflict (user_id, dedupe) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function internal.checar_alvos(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 5) quando um preço muda, confere os alvos
-- Nunca atrapalha a atualização de preços: qualquer erro vira só um aviso no log.
create or replace function internal.alvo_gatilho()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform internal.checar_alvos(new.game_id);
  exception when others then
    raise warning 'alvo_gatilho: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists alvo_steam on public.game_steam;
create trigger alvo_steam after update of price_final, is_free, hidden on public.game_steam
  for each row when (new.price_final is distinct from old.price_final or new.is_free is distinct from old.is_free
                     or new.hidden is distinct from old.hidden)
  execute function internal.alvo_gatilho();

drop trigger if exists alvo_lojas on public.game_store_prices;
create trigger alvo_lojas after insert or update of price_cents on public.game_store_prices
  for each row execute function internal.alvo_gatilho();

drop trigger if exists alvo_consoles on public.console_prices;
create trigger alvo_consoles after insert or update of price_cents on public.console_prices
  for each row execute function internal.alvo_gatilho();

-- ---------------------------------------------------------------- 6) quando a pessoa escolhe ou troca o alvo
-- Se o jogo já está nesse preço, o site mostra na hora; o e-mail e o push ficam para quando baixar mais.
create or replace function internal.alvo_mudou()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_preco int;
begin
  if new.alvo_cents is distinct from old.alvo_cents then
    new.alvo_avisado_cents := null;
    if new.alvo_cents is not null then
      begin
        select m.cents into v_preco from internal.melhor_preco(new.game_id) m;
        if v_preco is not null and v_preco <= new.alvo_cents then new.alvo_avisado_cents := v_preco; end if;
      exception when others then raise warning 'alvo_mudou: %', sqlerrm;
      end;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists alvo_mudou on public.wishlist;
create trigger alvo_mudou before update of alvo_cents on public.wishlist
  for each row execute function internal.alvo_mudou();

-- ---------------------------------------------------------------- 7) quem tem alvo não recebe o aviso de "qualquer promoção"
create or replace function internal.alert_promo()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
        and w.alvo_cents is null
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
end $function$;

-- Para conferir: select game_id, alvo_cents, alvo_avisado_cents from public.wishlist where alvo_cents is not null;
--                select * from internal.melhor_preco('hades');
--                select kind, title, body, done from internal.alert_queue where kind = 'alvo' order by created_at desc limit 20;
--
-- Como desfazer (o site volta a avisar só de promoção da Steam):
--   drop trigger if exists alvo_steam on public.game_steam;
--   drop trigger if exists alvo_lojas on public.game_store_prices;
--   drop trigger if exists alvo_consoles on public.console_prices;
--   drop trigger if exists alvo_mudou on public.wishlist;
--   update public.wishlist set alvo_cents = null, alvo_avisado_cents = null;   (e, se quiser, as colunas podem ficar)
