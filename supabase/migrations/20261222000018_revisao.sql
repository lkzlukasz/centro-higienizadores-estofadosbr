-- Correções da revisão: devolução da IA só pelo servidor, data de criação fixa (limites mensais),
-- mês no horário de Brasília, item sem configuração no plano = bloqueado, plano novo já configurado,
-- conta desativada sem IA e anexos de chamado só para quem tem o recurso. Só adiciona/substitui (sem DROP).

-- 1) Devolução de pergunta da IA: só o servidor (service_role), nunca o navegador.
revoke execute on function public.refund_ai_question() from authenticated;
create or replace function public.refund_ai_question_for(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_month date := date_trunc('month', public.local_today())::date; v_used int;
begin
  update public.ai_usage set questions = greatest(questions - 1, 0)
   where user_id = p_user and month = v_month returning questions into v_used;
  return jsonb_build_object('used', coalesce(v_used, 0));
end $$;
revoke execute on function public.refund_ai_question_for(uuid) from public, anon, authenticated;
grant execute on function public.refund_ai_question_for(uuid) to service_role;

-- 2) Início do mês no horário de Brasília
create or replace function public.local_month_start() returns timestamptz
language sql stable set search_path = public as $$
  select date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
$$;
grant execute on function public.local_month_start() to authenticated, service_role;

-- 3) Limites mensais: created_at definido pelo banco (não pelo usuário) e contado no mês de Brasília
CREATE OR REPLACE FUNCTION public.quotes_before()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_month_count bigint;
begin
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  if tg_op = 'INSERT' then
    select count(*) into v_month_count from public.quotes
     where user_id = new.user_id and created_at >= public.local_month_start();
    perform public.assert_limit('limit.quotes_per_month', v_month_count);
    select coalesce(max(number), 0) + 1 into new.number from public.quotes where user_id = new.user_id;
  end if;
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.approved_at := now();
  end if;
  -- totais recalculados também quando desconto/deslocamento mudam
  if tg_op = 'UPDATE' then
    declare v_sub numeric; v_disc numeric;
    begin
      select coalesce(sum(line_total), 0) into v_sub from public.quote_items where quote_id = new.id;
      v_disc := case new.discount_type when 'percent' then round(v_sub * least(new.discount_value, 100) / 100, 2)
                else least(new.discount_value, v_sub) end;
      new.subtotal := v_sub; new.discount_amount := v_disc;
      new.total := greatest(v_sub - v_disc + new.travel_fee, 0);
    end;
  else
    new.subtotal := 0; new.discount_amount := 0; new.total := new.travel_fee;
  end if;
  new.updated_at := now();
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.services_before()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_count bigint;
begin
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.services
     where user_id = new.user_id and created_at >= public.local_month_start();
    perform public.assert_limit('limit.services_per_month', v_count);
  end if;
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    new.completed_at := now();
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  new.updated_at := now();
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.financial_entries_check()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_kind text; v_count bigint;
begin
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  select kind into v_kind from public.finance_categories where key = new.category;
  if v_kind is distinct from new.kind then
    raise exception 'A categoria "%" não corresponde ao tipo de movimentação.', new.category;
  end if;
  if (new.service_id is not null
        and not exists (select 1 from public.services where id = new.service_id and user_id = new.user_id))
     or (new.deposit_service_id is not null
        and not exists (select 1 from public.services where id = new.deposit_service_id and user_id = new.user_id))
     or (new.refund_service_id is not null
        and not exists (select 1 from public.services where id = new.refund_service_id and user_id = new.user_id)) then
    raise exception 'Serviço não encontrado.' using errcode = '42501';
  end if;
  if new.deposit_service_id is not null and (new.kind <> 'income' or new.category <> 'sinal') then
    raise exception 'O lançamento do sinal deve continuar como entrada na categoria "Sinal de cliente".';
  end if;
  if new.refund_service_id is not null and (new.kind <> 'expense' or new.category <> 'devolucao_sinal') then
    raise exception 'O lançamento de devolução deve continuar como saída na categoria "Devolução de sinal".';
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.financial_entries
     where user_id = new.user_id and created_at >= public.local_month_start();
    perform public.assert_limit('limit.finance_entries_per_month', v_count);
  end if;
  return new;
end $function$;

-- 4) Dashboard no dia de Brasília
CREATE OR REPLACE FUNCTION public.dashboard_summary(p_start date, p_end date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'balance_all', coalesce((select sum(case when kind='income' then amount else -amount end) from public.financial_entries where user_id = auth.uid()), 0),
    'income', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='income' and entry_date between p_start and p_end), 0),
    'expense', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='expense' and entry_date between p_start and p_end), 0),
    'month_revenue', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='income' and entry_date >= date_trunc('month', public.local_today())::date and entry_date <= public.local_today()), 0),
    'services_completed', (select count(*) from public.services where user_id = auth.uid() and status='completed' and service_date between p_start and p_end),
    'services_revenue', coalesce((select sum(amount) from public.services where user_id = auth.uid() and status='completed' and service_date between p_start and p_end), 0),
    'quotes_count', (select count(*) from public.quotes where user_id = auth.uid() and quote_date between p_start and p_end),
    'quotes_approved', (select count(*) from public.quotes where user_id = auth.uid() and quote_date between p_start and p_end and status in ('approved','converted'))
  );
$function$;

CREATE OR REPLACE FUNCTION public.finance_monthly_series(p_months integer DEFAULT 12)
 RETURNS TABLE(month date, income numeric, expense numeric, services bigint, service_revenue numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with m as (
    select (date_trunc('month', public.local_today()) - (g || ' month')::interval)::date as month
      from generate_series(0, greatest(least(p_months, 36), 1) - 1) g
  )
  select m.month,
         coalesce((select sum(amount) from public.financial_entries f where f.user_id = auth.uid() and f.kind='income'  and date_trunc('month', f.entry_date) = m.month), 0),
         coalesce((select sum(amount) from public.financial_entries f where f.user_id = auth.uid() and f.kind='expense' and date_trunc('month', f.entry_date) = m.month), 0),
         (select count(*) from public.services s where s.user_id = auth.uid() and s.status='completed' and date_trunc('month', s.service_date) = m.month),
         coalesce((select sum(amount) from public.services s where s.user_id = auth.uid() and s.status='completed' and date_trunc('month', s.service_date) = m.month), 0)
    from m order by m.month;
$function$;

-- 5) Item sem configuração no plano = bloqueado (antes era "sem limite")
create or replace function public.feature_limit(p_key text) returns int
language sql stable security definer set search_path = public as $$
  select case
    when public.is_staff() then null
    when not exists (select 1 from public.plan_features pf
                      where pf.plan_id = public.current_plan_id() and pf.feature_key = p_key) then 0
    else (select case when pf.enabled then pf.limit_value else 0 end   -- limite vazio = ilimitado
            from public.plan_features pf
           where pf.plan_id = public.current_plan_id() and pf.feature_key = p_key)
  end;
$$;

create or replace function public.assert_limit(p_key text, p_current bigint) returns void
language plpgsql stable security definer set search_path = public as $$
declare v_limit int;
begin
  if public.is_staff() then return; end if;
  v_limit := public.feature_limit(p_key);
  if v_limit is not null and p_current >= v_limit then
    raise exception 'PLAN_LIMIT:%:%', p_key, v_limit using errcode = 'P0001';
  end if;
end $$;

-- 6) Plano novo já nasce com todos os itens, copiados do plano padrão (o resto bloqueado)
create or replace function public.plans_seed_features() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.plan_features (plan_id, feature_key, enabled, limit_value)
  select new.id, f.key, coalesce(d.enabled, false), case when d.enabled then d.limit_value else 0 end
    from public.features f
    left join public.plan_features d
      on d.feature_key = f.key
     and d.plan_id = (select id from public.plans where is_default and id <> new.id limit 1)
  on conflict do nothing;
  return new;
end $$;
create or replace trigger plans_seed_features after insert on public.plans
  for each row execute function public.plans_seed_features();

-- 7) Conta desativada não usa a IA
create or replace function public.consume_ai_question() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_month date := date_trunc('month', public.local_today())::date; v_used int;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and not is_active) then
    raise exception 'Conta desativada.' using errcode = '42501';
  end if;
  insert into public.ai_usage (user_id, month) values (auth.uid(), v_month) on conflict do nothing;
  select questions into v_used from public.ai_usage where user_id = auth.uid() and month = v_month for update;
  perform public.assert_limit('limit.ai_questions_per_month', v_used);
  update public.ai_usage set questions = questions + 1
   where user_id = auth.uid() and month = v_month returning questions into v_used;
  return jsonb_build_object('used', v_used, 'limit', public.feature_limit('limit.ai_questions_per_month'));
end $$;

-- 8) Anexo de chamado: só quem tem o recurso no plano (ou a equipe)
alter policy "ticket_files_insert" on storage.objects
  with check (bucket_id = 'ticket-attachments' and (
    ((storage.foldername(name))[1] = auth.uid()::text and public.has_feature('feature.support_attachments'))
    or public.is_staff()));
