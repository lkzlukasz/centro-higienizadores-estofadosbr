-- Pagamento on-line com Stripe (assinatura recorrente).
-- O navegador nunca escreve aqui: quem grava é o servidor (rotas /api) com a chave de serviço,
-- a partir dos avisos (webhooks) assinados pela Stripe.

-- Cliente Stripe de cada usuário (reaproveitado em novas assinaturas e no portal).
create table if not exists public.billing_customers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  provider text not null default 'stripe',
  customer_id text not null unique,
  created_at timestamptz not null default now()
);
alter table public.billing_customers enable row level security;
drop policy if exists billing_customers_read on public.billing_customers;
create policy billing_customers_read on public.billing_customers for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Uma linha por assinatura do provedor.
create unique index if not exists subscriptions_provider_sub_idx
  on public.subscriptions (provider, provider_subscription_id) where provider_subscription_id is not null;

-- Grava/atualiza a assinatura vinda da Stripe. O gatilho subscriptions_sync libera ou
-- retira o plano do perfil conforme o status.
create or replace function public.apply_gateway_subscription(
  p_provider text, p_user uuid, p_plan uuid, p_customer text, p_subscription text,
  p_status text, p_period_end timestamptz default null, p_canceled_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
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

  insert into public.billing_customers (user_id, provider, customer_id)
  values (p_user, p_provider, p_customer)
  on conflict (user_id) do update set customer_id = excluded.customer_id, provider = excluded.provider;

  insert into public.subscriptions (user_id, plan_id, status, source, provider, provider_customer_id,
                                    provider_subscription_id, current_period_end, canceled_at, notes)
  values (p_user, p_plan, p_status, 'gateway', p_provider, p_customer, p_subscription,
          p_period_end, p_canceled_at, 'Assinatura on-line')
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

revoke execute on function public.apply_gateway_subscription(text, uuid, uuid, text, text, text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_gateway_subscription(text, uuid, uuid, text, text, text, timestamptz, timestamptz) to service_role;
grant select, insert, update, delete on public.billing_customers to service_role;
grant select on public.billing_customers to authenticated;

-- Liga o checkout on-line pela Stripe (o admin pode desligar em Configurações).
update public.app_settings
   set value = jsonb_set(jsonb_set(value, '{provider}', '"stripe"'), '{checkout_enabled}', 'true')
 where key = 'payments';
