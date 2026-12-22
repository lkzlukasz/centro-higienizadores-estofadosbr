-- Cobrança: cancelamento mantém o acesso até o fim do período pago, expiração automática,
-- e o admin não troca o plano de quem paga pelo pagamento on-line. Só adiciona/substitui (sem DROP).

-- 1) Cancelada pelo cliente: continua ativa (com canceled_at) até current_period_end.
create or replace function public.apply_gateway_subscription(p_provider text, p_user uuid, p_plan uuid, p_customer text,
  p_subscription text, p_status text, p_period_end timestamptz default null, p_canceled_at timestamptz default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text := p_status; v_end timestamptz; v_canceled timestamptz := p_canceled_at;
        v_old_end timestamptz; v_old_canceled timestamptz;
begin
  if p_status not in ('pending','trialing','active','past_due','canceled','expired') then
    raise exception 'Status inválido: %', p_status;
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'Usuário não encontrado.';
  end if;
  if not exists (select 1 from public.plans where id = p_plan) then
    raise exception 'Plano não encontrado.';
  end if;

  select current_period_end, canceled_at into v_old_end, v_old_canceled
    from public.subscriptions where provider = p_provider and provider_subscription_id = p_subscription;
  v_end := coalesce(p_period_end, v_old_end);
  if p_status = 'canceled' then
    v_canceled := coalesce(p_canceled_at, v_old_canceled, now());
    if v_end is not null and v_end > now() then v_status := 'active'; end if;  -- acesso até o fim do mês pago
  end if;

  insert into public.billing_customers (user_id, provider, customer_id)
  values (p_user, p_provider, p_customer)
  on conflict (user_id) do update set customer_id = excluded.customer_id, provider = excluded.provider;

  insert into public.subscriptions (user_id, plan_id, status, source, provider, provider_customer_id,
                                    provider_subscription_id, current_period_end, canceled_at, notes)
  values (p_user, p_plan, v_status, 'gateway', p_provider, p_customer, p_subscription,
          v_end, v_canceled, 'Assinatura on-line')
  on conflict (provider, provider_subscription_id) where provider_subscription_id is not null
  do update set status = excluded.status, plan_id = excluded.plan_id,
                provider_customer_id = excluded.provider_customer_id,
                current_period_end = excluded.current_period_end, canceled_at = excluded.canceled_at
  returning id into v_id;

  -- Assinatura paga ativa: encerra liberações manuais antigas do mesmo usuário.
  if p_status in ('active','trialing') then
    update public.subscriptions set status = 'canceled', canceled_at = now(),
           notes = coalesce(notes || ' · ', '') || 'substituída pela assinatura on-line'
     where user_id = p_user and id <> v_id and source = 'manual' and status in ('active','trialing');
  end if;
  return v_id;
end $$;

-- 2) Expiração: assinaturas canceladas cujo período pago acabou voltam ao plano padrão.
create or replace function public.expire_subscriptions() returns int
language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  update public.subscriptions set status = 'expired'
   where status in ('active','trialing','past_due') and canceled_at is not null
     and current_period_end is not null and current_period_end <= now();
  get diagnostics v_count = row_count;
  return v_count;
end $$;
revoke execute on function public.expire_subscriptions() from public, anon, authenticated;
grant execute on function public.expire_subscriptions() to service_role;

-- Roda de hora em hora onde houver pg_cron (Supabase).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('expirar-assinaturas', '7 * * * *', 'select public.expire_subscriptions()');
  end if;
end $$;

-- 3) Admin: não troca o plano de quem paga pelo pagamento on-line (a cobrança continuaria e o próximo
--    pagamento devolveria o plano). Encerra só liberações manuais.
create or replace function public.admin_set_user_plan(p_user uuid, p_plan uuid, p_notes text default null)
returns void
language plpgsql set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  if exists (select 1 from public.subscriptions
              where user_id = p_user and source = 'gateway' and status in ('active','trialing','past_due')
                and canceled_at is null and plan_id <> p_plan) then
    raise exception 'Este usuário paga a assinatura pelo Mercado Pago. Use "Cancelar cobrança" antes de trocar o plano.';
  end if;
  update public.subscriptions set status = 'canceled', canceled_at = now()
   where user_id = p_user and source = 'manual' and status in ('active','trialing') and plan_id <> p_plan;
  if (select is_default from public.plans where id = p_plan) then
    update public.profiles set plan_id = p_plan where id = p_user;
  elsif not exists (select 1 from public.subscriptions where user_id = p_user and plan_id = p_plan and status in ('active','trialing')) then
    insert into public.subscriptions (user_id, plan_id, status, source, notes, created_by)
    values (p_user, p_plan, 'active', 'manual', p_notes, auth.uid());
  end if;
end $$;
