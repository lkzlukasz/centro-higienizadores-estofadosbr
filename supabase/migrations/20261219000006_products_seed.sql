-- Produtos de referência indicados pelo proprietário (sem preço/foto: completar no painel).
insert into public.products (category_id, name, description, store_name, external_url, is_featured, sort_order)
select c.id, v.name, v.description, v.store, v.url, true, v.ord
  from (values
    ('kits-profissionais', 'Kit limpeza de estofados Premium (Zbac, Float, Oxy2, Easytech 5L)',
     'Kit de produtos para higienização de estofados.', 'Cris Car Care',
     'https://www.criscarcare.com.br/kits/kit-limpeza-estofados-premium-zbac-float-oxy2-easytech-5l', 1),
    ('extratoras', 'Extratora e aspirador profissional IPC Lava Pro Lite EP127 (1200W)',
     'Extratora para carpetes e estofados.', 'Mercado Livre',
     'https://www.mercadolivre.com.br/extrator-aspirador-profissional-carpetes-estofados-1200w-ipc-lava-pro-lite-ep127-lite/', 2)
  ) as v(cat, name, description, store, url, ord)
  join public.product_categories c on c.slug = v.cat
 where not exists (select 1 from public.products p where p.external_url = v.url);

-- Ordenação em lote (admin) para reorganizar anúncios
create or replace function public.reorder_products(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  update public.products p set sort_order = x.ord from unnest(p_ids) with ordinality as x(id, ord) where p.id = x.id;
end $$;

-- Gestão de planos de usuários pelo admin: troca o plano registrando a assinatura manual
create or replace function public.admin_set_user_plan(p_user uuid, p_plan uuid, p_notes text default null) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  update public.subscriptions set status = 'canceled', canceled_at = now()
   where user_id = p_user and status in ('active','trialing') and plan_id <> p_plan;
  if (select is_default from public.plans where id = p_plan) then
    update public.profiles set plan_id = p_plan where id = p_user;
  elsif not exists (select 1 from public.subscriptions where user_id = p_user and plan_id = p_plan and status in ('active','trialing')) then
    insert into public.subscriptions (user_id, plan_id, status, source, notes, created_by)
    values (p_user, p_plan, 'active', 'manual', p_notes, auth.uid());
  end if;
end $$;

-- Impede que a plataforma fique sem nenhum administrador ativo
create or replace function public.keep_one_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'admin' and old.is_active
     and (tg_op = 'DELETE' or new.role <> 'admin' or not new.is_active)
     and not exists (select 1 from public.profiles where role = 'admin' and is_active and id <> old.id) then
    raise exception 'A plataforma precisa de pelo menos um administrador ativo.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists profiles_keep_admin on public.profiles;
create trigger profiles_keep_admin before update or delete on public.profiles
  for each row execute function public.keep_one_admin();

-- Cadastro desligado pelo admin: bloqueia a criação de contas no próprio banco
create or replace function public.enforce_signup_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select (value->>'signup_enabled')::boolean from public.app_settings where key = 'feature_flags'), true) = false then
    raise exception 'SIGNUP_DISABLED' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists enforce_signup_flag on auth.users;
create trigger enforce_signup_flag before insert on auth.users
  for each row execute function public.enforce_signup_flag();
