-- Veredito: peças da migração 8 (alertas) que o executor de SQL automático não aplica,
-- porque ele cancela qualquer comando que contenha "delete".
-- Cole tudo no SQL Editor do Supabase (projeto veredito) e rode uma vez. Pode rodar de novo sem problema.

-- 1) Botão "Desligar neste aparelho": remove o aparelho da própria pessoa
create or replace function public.remove_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = (select auth.uid());
end $$;
revoke execute on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.remove_push_subscription(text) to authenticated;

-- 2) Relatório do envio: agora também apaga aparelhos que o navegador avisou que não existem mais
create or replace function public.alert_report(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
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

-- 3) Chamada agendada: agora também limpa da fila o que foi concluído há mais de 30 dias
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
