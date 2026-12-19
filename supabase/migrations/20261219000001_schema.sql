-- =====================================================================
-- CENTRO PROFISSIONAL DE FORMAÇÃO DE HIGIENIZADORES DE ESTOFADOS
-- Esquema principal: tabelas, funções, gatilhos e políticas RLS.
-- Valores monetários em numeric(12,2) (R$).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- PLANOS E RECURSOS
-- ---------------------------------------------------------------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  is_free boolean not null default false,
  is_default boolean not null default false,        -- plano atribuído no cadastro
  price numeric(12,2),                               -- null = não definido / sob consulta
  billing_period text check (billing_period in ('monthly','quarterly','yearly','one_time')),
  benefits text[] not null default '{}',             -- texto livre exibido na comparação
  is_active boolean not null default true,
  highlight boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index plans_single_default on public.plans (is_default) where is_default;

-- Catálogo de recursos configuráveis
create table public.features (
  key text primary key,
  label text not null,
  description text,
  kind text not null check (kind in ('module','feature','limit')),
  sort_order int not null default 0
);

create table public.plan_features (
  plan_id uuid not null references public.plans(id) on delete cascade,
  feature_key text not null references public.features(key) on delete cascade,
  enabled boolean not null default true,
  limit_value int,                                   -- null = ilimitado (apenas kind = limit)
  primary key (plan_id, feature_key)
);

-- ---------------------------------------------------------------------
-- PERFIS
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  business_name text,
  city text,
  state text,
  role text not null default 'user' check (role in ('admin','support','user')),
  plan_id uuid references public.plans(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  status text not null default 'active' check (status in ('pending','trialing','active','past_due','canceled','expired')),
  source text not null default 'manual' check (source in ('manual','gateway')),
  provider text,                                     -- ex.: mercadopago, stripe, asaas (quando configurado)
  provider_customer_id text,
  provider_subscription_id text,
  started_at timestamptz not null default now(),
  current_period_end timestamptz,
  canceled_at timestamptz,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.subscriptions (user_id);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- FUNÇÕES DE PERMISSÃO (security definer para evitar recursão de RLS)
-- ---------------------------------------------------------------------
create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anon');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','support') and is_active);
$$;

create or replace function public.current_plan_id() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select plan_id from public.profiles where id = auth.uid()),
    (select id from public.plans where is_default limit 1)
  );
$$;

-- Recurso habilitado para o usuário atual (staff sempre tem acesso)
create or replace function public.has_feature(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff() or coalesce(
    (select pf.enabled from public.plan_features pf
      where pf.plan_id = public.current_plan_id() and pf.feature_key = p_key),
    false);
$$;

-- Limite numérico (null = ilimitado; 0 = bloqueado)
create or replace function public.feature_limit(p_key text) returns int
language sql stable security definer set search_path = public as $$
  select case
    when public.is_staff() then null
    else (select case when pf.enabled then pf.limit_value else 0 end
            from public.plan_features pf
           where pf.plan_id = public.current_plan_id() and pf.feature_key = p_key)
  end;
$$;

-- Lança erro amigável quando o limite do plano é atingido
create or replace function public.assert_limit(p_key text, p_current bigint) returns void
language plpgsql stable security definer set search_path = public as $$
declare v_limit int;
begin
  if public.is_staff() then return; end if;
  if not exists (select 1 from public.plan_features where plan_id = public.current_plan_id() and feature_key = p_key) then
    return; -- recurso não configurado no plano: sem limite
  end if;
  v_limit := public.feature_limit(p_key);
  if v_limit is not null and p_current >= v_limit then
    raise exception 'PLAN_LIMIT:%:%', p_key, v_limit using errcode = 'P0001';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- GATILHOS UTILITÁRIOS
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

-- Cria perfil no cadastro
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, plan_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    (select id from public.plans where is_default limit 1)
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuário comum não pode alterar o próprio papel, plano ou status
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    if new.role is distinct from old.role
       or new.plan_id is distinct from old.plan_id
       or new.is_active is distinct from old.is_active
       or new.email is distinct from old.email then
      raise exception 'Você não tem permissão para alterar estes campos.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger plans_touch before update on public.plans
  for each row execute function public.touch_updated_at();
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

-- Assinatura ativa atualiza o plano do perfil
create or replace function public.sync_profile_plan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('active','trialing') then
    update public.profiles set plan_id = new.plan_id where id = new.user_id;
  elsif new.status in ('canceled','expired') then
    if not exists (select 1 from public.subscriptions
                    where user_id = new.user_id and id <> new.id and status in ('active','trialing')) then
      update public.profiles set plan_id = (select id from public.plans where is_default limit 1)
       where id = new.user_id;
    end if;
  end if;
  return new;
end $$;

create trigger subscriptions_sync after insert or update of status, plan_id on public.subscriptions
  for each row execute function public.sync_profile_plan();

-- ---------------------------------------------------------------------
-- ESCOLA DIGITAL
-- ---------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  description text,
  cover_url text,
  level text,
  workload_hours numeric(6,1),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  is_free boolean not null default false,            -- liberado para todos os planos
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_courses (
  plan_id uuid not null references public.plans(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  primary key (plan_id, course_id)
);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.course_modules (course_id, sort_order);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid not null references public.course_modules(id) on delete cascade,
  title text not null,
  summary text,
  content_md text,                                   -- texto da aula (markdown)
  video_kind text check (video_kind in ('upload','youtube','vimeo','external')),
  video_url text,                                    -- URL externa ou caminho no Storage
  audio_path text,                                   -- MP3 no Storage (course-media)
  duration_minutes int,
  is_free_preview boolean not null default false,
  status text not null default 'published' check (status in ('draft','published')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lessons (module_id, sort_order);
create index on public.lessons (course_id);

create table public.lesson_assets (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade, -- null = material do curso
  kind text not null check (kind in ('pdf','audio','video','image','file','link')),
  title text not null,
  storage_path text,
  external_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (storage_path is not null or external_url is not null)
);
create index on public.lesson_assets (lesson_id);

create table public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  completed_at timestamptz,
  last_viewed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create trigger courses_touch before update on public.courses for each row execute function public.touch_updated_at();
create trigger lessons_touch before update on public.lessons for each row execute function public.touch_updated_at();

create or replace function public.can_access_course(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff() or exists (
    select 1 from public.courses c
     where c.id = p_course and c.status = 'published'
       and public.has_feature('module.courses')
       and (c.is_free or exists (select 1 from public.plan_courses pc
                                  where pc.course_id = c.id and pc.plan_id = public.current_plan_id()))
  );
$$;

create or replace function public.can_access_lesson(p_lesson uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lessons l join public.courses c on c.id = l.course_id
     where l.id = p_lesson
       and (public.is_staff()
            or (c.status = 'published' and l.status = 'published'
                and (l.is_free_preview or public.can_access_course(c.id))))
  );
$$;

-- Estrutura do curso (títulos visíveis mesmo para aulas bloqueadas)
create or replace function public.course_outline(p_course uuid)
returns table (module_id uuid, module_title text, module_order int, lesson_id uuid, lesson_title text,
               lesson_order int, duration_minutes int, has_video boolean, has_audio boolean,
               is_free_preview boolean, locked boolean, completed boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.title, m.sort_order, l.id, l.title, l.sort_order, l.duration_minutes,
         l.video_url is not null, l.audio_path is not null, l.is_free_preview,
         not public.can_access_lesson(l.id),
         exists (select 1 from public.lesson_progress p where p.lesson_id = l.id and p.user_id = auth.uid() and p.completed_at is not null)
    from public.course_modules m
    join public.courses c on c.id = m.course_id
    left join public.lessons l on l.module_id = m.id and (l.status = 'published' or public.is_staff())
   where m.course_id = p_course and (c.status = 'published' or public.is_staff())
   order by m.sort_order, l.sort_order;
$$;

-- ---------------------------------------------------------------------
-- MENTORIAS
-- ---------------------------------------------------------------------
create table public.mentorships (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  mentor_name text,
  mentor_bio text,
  mentor_photo_url text,
  format text,                                       -- ex.: individual online, em grupo
  duration_text text,
  conditions_text text,                              -- condições definidas pelo admin
  price numeric(12,2),                               -- null = não exibido
  cover_url text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger mentorships_touch before update on public.mentorships for each row execute function public.touch_updated_at();

create table public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  mentorship_id uuid not null references public.mentorships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  preferred_times text,
  message text,
  status text not null default 'pending' check (status in ('pending','scheduled','completed','canceled')),
  scheduled_at timestamptz,
  meeting_url text,
  staff_notes text,                                  -- visível ao aluno
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.mentorship_requests (user_id);
create trigger mentorship_requests_touch before update on public.mentorship_requests for each row execute function public.touch_updated_at();

create table public.mentorship_materials (
  id uuid primary key default gen_random_uuid(),
  mentorship_id uuid not null references public.mentorships(id) on delete cascade,
  title text not null,
  storage_path text,
  external_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (storage_path is not null or external_url is not null)
);

-- ---------------------------------------------------------------------
-- PRODUTOS E EQUIPAMENTOS (vitrine de recomendações)
-- ---------------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories(id) on delete set null,
  name text not null,
  description text,
  image_url text,
  price numeric(12,2),
  price_note text,                                   -- ex.: "preço consultado em 12/2026"
  store_name text,
  external_url text not null,
  is_affiliate boolean not null default false,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  click_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

create or replace function public.register_product_click(p_product uuid) returns void
language sql security definer set search_path = public as $$
  update public.products set click_count = click_count + 1 where id = p_product and is_active;
$$;

-- ---------------------------------------------------------------------
-- CLIENTES, PREÇOS E ORÇAMENTOS
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  city text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.clients (user_id, name);
create trigger clients_touch before update on public.clients for each row execute function public.touch_updated_at();

-- Categorias de estofado (configuradas pelo admin)
create table public.upholstery_types (
  key text primary key,
  label text not null,
  sort_order int not null default 0,
  is_active boolean not null default true
);

-- Tabela de preços-base do administrador
create table public.pricing_defaults (
  id uuid primary key default gen_random_uuid(),
  type_key text not null references public.upholstery_types(key) on update cascade,
  label text not null,
  pricing_mode text not null check (pricing_mode in ('unit','seat','m2')),
  base_price numeric(12,2) not null check (base_price >= 0),
  cushion_price numeric(12,2) not null default 0 check (cushion_price >= 0),
  notes text,
  sort_order int not null default 0,
  is_active boolean not null default true
);

-- Tabela de preços individual de cada usuário
create table public.user_pricing (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type_key text not null references public.upholstery_types(key) on update cascade,
  label text not null,
  pricing_mode text not null check (pricing_mode in ('unit','seat','m2')),
  base_price numeric(12,2) not null check (base_price >= 0),
  cushion_price numeric(12,2) not null default 0 check (cushion_price >= 0),
  notes text,
  sort_order int not null default 0,
  is_active boolean not null default true
);
create index on public.user_pricing (user_id);

-- Regras de deslocamento e orçamento por usuário
create table public.user_quote_settings (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  travel_included_km numeric(8,2) not null default 15,
  travel_price_per_km numeric(12,2) not null default 2.60,
  minimum_visit numeric(12,2) not null default 115,
  quote_validity_days int not null default 7,
  business_name text,
  business_phone text,
  business_document text,
  footer_text text,
  updated_at timestamptz not null default now()
);

-- Padrões do admin para regras de orçamento (copiados para o usuário)
insert into public.app_settings (key, value, is_public) values
  ('quote_defaults', '{"travel_included_km":15,"travel_price_per_km":2.60,"minimum_visit":115,"quote_validity_days":7}', false)
on conflict do nothing;

-- Copia a tabela padrão para o usuário (idempotente)
create or replace function public.init_user_pricing() returns int
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_count int; v_def jsonb;
begin
  if v_uid is null then raise exception 'Não autenticado'; end if;
  if exists (select 1 from public.user_pricing where user_id = v_uid) then
    return 0;
  end if;
  insert into public.user_pricing (user_id, type_key, label, pricing_mode, base_price, cushion_price, notes, sort_order)
  select v_uid, type_key, label, pricing_mode, base_price, cushion_price, notes, sort_order
    from public.pricing_defaults where is_active;
  get diagnostics v_count = row_count;
  select value into v_def from public.app_settings where key = 'quote_defaults';
  insert into public.user_quote_settings (user_id, travel_included_km, travel_price_per_km, minimum_visit, quote_validity_days)
  values (v_uid,
          coalesce((v_def->>'travel_included_km')::numeric, 15),
          coalesce((v_def->>'travel_price_per_km')::numeric, 2.60),
          coalesce((v_def->>'minimum_visit')::numeric, 115),
          coalesce((v_def->>'quote_validity_days')::int, 7))
  on conflict (user_id) do nothing;
  return v_count;
end $$;

-- Restaura a tabela do usuário a partir do padrão
create or replace function public.reset_user_pricing() returns int
language plpgsql security definer set search_path = public as $$
begin
  delete from public.user_pricing where user_id = auth.uid();
  return public.init_user_pricing();
end $$;

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  number int not null default 0,                     -- sequência por usuário
  client_id uuid references public.clients(id) on delete set null,
  client_name text not null,
  client_phone text,
  client_address text,
  status text not null default 'draft' check (status in ('draft','sent','approved','rejected','converted')),
  quote_date date not null default current_date,
  valid_until date,
  subtotal numeric(12,2) not null default 0,
  discount_type text not null default 'value' check (discount_type in ('value','percent')),
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  discount_amount numeric(12,2) not null default 0,
  travel_km numeric(8,2),
  travel_fee numeric(12,2) not null default 0 check (travel_fee >= 0),
  total numeric(12,2) not null default 0,
  notes text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, number)
);
create index on public.quotes (user_id, created_at desc);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type_key text not null references public.upholstery_types(key) on update cascade,
  description text not null,
  pricing_mode text not null check (pricing_mode in ('unit','seat','m2')),
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  size_label text,
  seats int check (seats is null or seats > 0),
  width_m numeric(8,2) check (width_m is null or width_m > 0),
  length_m numeric(8,2) check (length_m is null or length_m > 0),
  cushions int not null default 0 check (cushions >= 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  cushion_price numeric(12,2) not null default 0 check (cushion_price >= 0),
  line_total numeric(12,2) not null default 0,
  sort_order int not null default 0
);
create index on public.quote_items (quote_id);

-- Cálculo da linha no servidor (fonte da verdade)
create or replace function public.calc_quote_item() returns trigger
language plpgsql as $$
declare v_base numeric;
begin
  v_base := case new.pricing_mode
    when 'unit' then new.unit_price
    when 'seat' then new.unit_price * coalesce(new.seats, 1)
    when 'm2'   then new.unit_price * coalesce(new.width_m, 0) * coalesce(new.length_m, 0)
  end;
  if new.pricing_mode = 'm2' and (new.width_m is null or new.length_m is null) then
    raise exception 'Informe largura e comprimento para itens cobrados por m².';
  end if;
  new.line_total := round(new.quantity * (v_base + new.cushions * new.cushion_price), 2);
  return new;
end $$;
create trigger quote_items_calc before insert or update on public.quote_items
  for each row execute function public.calc_quote_item();

create or replace function public.recalc_quote(p_quote uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- o gatilho quotes_before recalcula subtotal, desconto e total
  update public.quotes set updated_at = now() where id = p_quote;
end $$;

create or replace function public.quote_items_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.recalc_quote(coalesce(new.quote_id, old.quote_id));
  return null;
end $$;
create trigger quote_items_recalc after insert or update or delete on public.quote_items
  for each row execute function public.quote_items_after();

create or replace function public.quotes_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_month_count bigint;
begin
  if tg_op = 'INSERT' then
    select count(*) into v_month_count from public.quotes
     where user_id = new.user_id and created_at >= date_trunc('month', now());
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
end $$;
create trigger quotes_before_write before insert or update on public.quotes
  for each row execute function public.quotes_before();

create or replace function public.clients_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_count bigint;
begin
  select count(*) into v_count from public.clients where user_id = new.user_id;
  perform public.assert_limit('limit.clients', v_count);
  return new;
end $$;
create trigger clients_limit before insert on public.clients
  for each row execute function public.clients_before_insert();

-- ---------------------------------------------------------------------
-- SERVIÇOS REALIZADOS
-- ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  quote_id uuid unique references public.quotes(id) on delete set null,
  client_name text not null,
  client_phone text,
  client_address text,
  service_type text not null,
  service_date date not null default current_date,
  amount numeric(12,2) not null default 0 check (amount >= 0),
  payment_method text check (payment_method in ('pix','dinheiro','cartao_credito','cartao_debito','transferencia','boleto','outro')),
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','canceled')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.services (user_id, service_date desc);

create or replace function public.services_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_count bigint;
begin
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.services
     where user_id = new.user_id and created_at >= date_trunc('month', now());
    perform public.assert_limit('limit.services_per_month', v_count);
  end if;
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    new.completed_at := now();
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger services_before_write before insert or update on public.services
  for each row execute function public.services_before();

-- ---------------------------------------------------------------------
-- FINANCEIRO
-- ---------------------------------------------------------------------
create table public.finance_categories (
  key text primary key,
  kind text not null check (kind in ('income','expense')),
  label text not null,
  sort_order int not null default 0
);

create table public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  category text not null references public.finance_categories(key) on update cascade,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  entry_date date not null default current_date,
  payment_method text check (payment_method in ('pix','dinheiro','cartao_credito','cartao_debito','transferencia','boleto','outro')),
  notes text,
  service_id uuid unique references public.services(id) on delete set null, -- impede receita duplicada
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.financial_entries (user_id, entry_date desc);
create trigger financial_entries_touch before update on public.financial_entries for each row execute function public.touch_updated_at();

create or replace function public.financial_entries_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_kind text; v_count bigint;
begin
  select kind into v_kind from public.finance_categories where key = new.category;
  if v_kind is distinct from new.kind then
    raise exception 'A categoria "%" não corresponde ao tipo de movimentação.', new.category;
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.financial_entries
     where user_id = new.user_id and created_at >= date_trunc('month', now());
    perform public.assert_limit('limit.finance_entries_per_month', v_count);
  end if;
  return new;
end $$;
create trigger financial_entries_validate before insert or update on public.financial_entries
  for each row execute function public.financial_entries_check();

-- Registra a receita de um serviço concluído (idempotente)
create or replace function public.register_service_income(p_service uuid, p_date date default null)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare s record; v_id uuid;
begin
  select * into s from public.services where id = p_service and user_id = auth.uid();
  if not found then raise exception 'Serviço não encontrado.'; end if;
  if s.status <> 'completed' then raise exception 'Somente serviços concluídos podem gerar receita.'; end if;
  if s.amount <= 0 then raise exception 'Informe o valor cobrado antes de registrar a receita.'; end if;
  select id into v_id from public.financial_entries where service_id = p_service;
  if v_id is not null then return v_id; end if;
  insert into public.financial_entries (user_id, kind, category, description, amount, entry_date, payment_method, service_id)
  values (auth.uid(), 'income', 'servico', s.service_type || ' - ' || s.client_name, s.amount,
          coalesce(p_date, s.service_date), s.payment_method, s.id)
  returning id into v_id;
  return v_id;
end $$;

-- Converte orçamento aprovado em serviço (idempotente)
create or replace function public.convert_quote_to_service(p_quote uuid, p_date date default current_date)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare q record; v_id uuid; v_desc text;
begin
  select * into q from public.quotes where id = p_quote and user_id = auth.uid();
  if not found then raise exception 'Orçamento não encontrado.'; end if;
  select id into v_id from public.services where quote_id = p_quote;
  if v_id is not null then return v_id; end if;
  if q.status not in ('approved','converted') then
    raise exception 'Aprove o orçamento antes de transformá-lo em serviço.';
  end if;
  select string_agg(description, ', ' order by sort_order) into v_desc from public.quote_items where quote_id = p_quote;
  insert into public.services (user_id, client_id, quote_id, client_name, client_phone, client_address,
                               service_type, service_date, amount, status, notes)
  values (auth.uid(), q.client_id, q.id, q.client_name, q.client_phone, q.client_address,
          coalesce(left(v_desc, 200), 'Higienização'), coalesce(p_date, current_date), q.total, 'scheduled',
          'Gerado a partir do orçamento nº ' || q.number)
  returning id into v_id;
  update public.quotes set status = 'converted' where id = p_quote;
  return v_id;
end $$;

-- Resumo para o dashboard (respeita RLS: security invoker)
create or replace function public.dashboard_summary(p_start date, p_end date)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'balance_all', coalesce((select sum(case when kind='income' then amount else -amount end) from public.financial_entries where user_id = auth.uid()), 0),
    'income', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='income' and entry_date between p_start and p_end), 0),
    'expense', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='expense' and entry_date between p_start and p_end), 0),
    'month_revenue', coalesce((select sum(amount) from public.financial_entries where user_id = auth.uid() and kind='income' and entry_date >= date_trunc('month', current_date)::date and entry_date <= current_date), 0),
    'services_completed', (select count(*) from public.services where user_id = auth.uid() and status='completed' and service_date between p_start and p_end),
    'services_revenue', coalesce((select sum(amount) from public.services where user_id = auth.uid() and status='completed' and service_date between p_start and p_end), 0),
    'quotes_count', (select count(*) from public.quotes where user_id = auth.uid() and quote_date between p_start and p_end),
    'quotes_approved', (select count(*) from public.quotes where user_id = auth.uid() and quote_date between p_start and p_end and status in ('approved','converted'))
  );
$$;

create or replace function public.finance_monthly_series(p_months int default 12)
returns table (month date, income numeric, expense numeric, services bigint, service_revenue numeric)
language sql stable security invoker set search_path = public as $$
  with m as (
    select (date_trunc('month', current_date) - (g || ' month')::interval)::date as month
      from generate_series(0, greatest(least(p_months, 36), 1) - 1) g
  )
  select m.month,
         coalesce((select sum(amount) from public.financial_entries f where f.user_id = auth.uid() and f.kind='income'  and date_trunc('month', f.entry_date) = m.month), 0),
         coalesce((select sum(amount) from public.financial_entries f where f.user_id = auth.uid() and f.kind='expense' and date_trunc('month', f.entry_date) = m.month), 0),
         (select count(*) from public.services s where s.user_id = auth.uid() and s.status='completed' and date_trunc('month', s.service_date) = m.month),
         coalesce((select sum(amount) from public.services s where s.user_id = auth.uid() and s.status='completed' and date_trunc('month', s.service_date) = m.month), 0)
    from m order by m.month;
$$;

-- ---------------------------------------------------------------------
-- SUPORTE
-- ---------------------------------------------------------------------
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject text not null,
  category text not null check (category in ('cursos','tecnico','financeiro','calculadora','assinatura','outros')),
  priority text not null default 'normal' check (priority in ('baixa','normal','alta','urgente')),
  status text not null default 'open' check (status in ('open','in_progress','waiting_reply','resolved')),
  assigned_to uuid references public.profiles(id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tickets (user_id, created_at desc);
create index on public.tickets (status);
create trigger tickets_touch before update on public.tickets for each row execute function public.touch_updated_at();

-- Usuário só pode alterar status (reabrir/resolver) dos próprios tickets
create or replace function public.protect_ticket_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() and auth.uid() is not null then
    if new.user_id <> old.user_id or new.assigned_to is distinct from old.assigned_to
       or new.priority <> old.priority or new.category <> old.category or new.subject <> old.subject
       or new.status not in ('open','resolved') then
      raise exception 'Alteração não permitida.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger tickets_protect before update on public.tickets for each row execute function public.protect_ticket_fields();

create table public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  is_staff boolean not null default false,
  body text not null check (length(trim(body)) > 0),
  attachment_path text,
  attachment_name text,
  created_at timestamptz not null default now()
);
create index on public.ticket_messages (ticket_id, created_at);

create or replace function public.ticket_message_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.is_staff := public.is_staff() and not exists (select 1 from public.tickets where id = new.ticket_id and user_id = auth.uid());
  if new.attachment_path is not null and not new.is_staff and not public.has_feature('feature.support_attachments') then
    raise exception 'Seu plano não permite anexos no suporte.';
  end if;
  return new;
end $$;
create trigger ticket_messages_before before insert on public.ticket_messages
  for each row execute function public.ticket_message_before();

create or replace function public.ticket_message_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.tickets
     set last_message_at = new.created_at,
         status = case
           when new.is_staff then 'waiting_reply'
           when status in ('waiting_reply','resolved') then 'open'
           else status end
   where id = new.ticket_id;
  return null;
end $$;
create trigger ticket_messages_after after insert on public.ticket_messages
  for each row execute function public.ticket_message_after();

-- ---------------------------------------------------------------------
-- AVALIAÇÕES
-- ---------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null check (length(trim(body)) >= 20),
  display_name text not null,
  show_photo boolean not null default false,
  photo_url text,
  plan_name text,
  consent boolean not null check (consent),          -- autorização obrigatória de publicação
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_featured boolean not null default false,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now()
);
create index on public.reviews (status, is_featured);

create or replace function public.reviews_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.has_feature('feature.review_submit') then
      raise exception 'O envio de avaliações é exclusivo para assinantes de planos pagos.';
    end if;
    new.status := 'pending'; new.is_featured := false;
    new.plan_name := (select p.name from public.plans p where p.id = public.current_plan_id());
    new.photo_url := case when new.show_photo then (select avatar_url from public.profiles where id = new.user_id) end;
  elsif not public.is_staff() then
    raise exception 'Alteração não permitida.' using errcode = '42501';
  else
    if new.status is distinct from old.status then
      new.reviewed_by := auth.uid(); new.reviewed_at := now();
    end if;
    if new.status <> 'approved' then new.is_featured := false; end if;
  end if;
  return new;
end $$;
create trigger reviews_before_write before insert or update on public.reviews
  for each row execute function public.reviews_before();

-- ---------------------------------------------------------------------
-- MENTORIA: regra de plano para solicitação
-- ---------------------------------------------------------------------
create or replace function public.mentorship_requests_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.has_feature('feature.mentorship_request') then
      raise exception 'A solicitação de mentoria não está disponível no seu plano.';
    end if;
    new.status := 'pending'; new.scheduled_at := null; new.meeting_url := null; new.staff_notes := null;
  elsif not public.is_staff() then
    -- aluno só pode cancelar
    if new.status <> 'canceled' or new.scheduled_at is distinct from old.scheduled_at
       or new.meeting_url is distinct from old.meeting_url or new.staff_notes is distinct from old.staff_notes then
      raise exception 'Alteração não permitida.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger mentorship_requests_before_write before insert or update on public.mentorship_requests
  for each row execute function public.mentorship_requests_before();

-- ---------------------------------------------------------------------
-- INDICADORES DA PLATAFORMA (admin/suporte)
-- ---------------------------------------------------------------------
create or replace function public.admin_platform_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_30d', (select count(*) from public.profiles where created_at >= now() - interval '30 days'),
    'users_by_plan', (select coalesce(jsonb_agg(x), '[]') from (
        select coalesce(p.name, 'Sem plano') as plan, count(*) as total
          from public.profiles pr left join public.plans p on p.id = pr.plan_id group by p.name order by 2 desc) x),
    'active_subscriptions', (select count(*) from public.subscriptions where status in ('active','trialing')),
    'tickets_open', (select count(*) from public.tickets where status <> 'resolved'),
    'reviews_pending', (select count(*) from public.reviews where status = 'pending'),
    'mentorship_pending', (select count(*) from public.mentorship_requests where status = 'pending'),
    'lessons_completed_30d', (select count(*) from public.lesson_progress where completed_at >= now() - interval '30 days'),
    'quotes_30d', (select count(*) from public.quotes where created_at >= now() - interval '30 days'),
    'services_30d', (select count(*) from public.services where created_at >= now() - interval '30 days'),
    'product_clicks', (select coalesce(sum(click_count), 0) from public.products),
    'signups_series', (select coalesce(jsonb_agg(x order by x.month), '[]') from (
        select to_char(date_trunc('month', created_at), 'YYYY-MM') as month, count(*) as total
          from public.profiles where created_at >= date_trunc('month', now()) - interval '11 months'
         group by 1) x)
  );
end $$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.plans enable row level security;
alter table public.features enable row level security;
alter table public.plan_features enable row level security;
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.app_settings enable row level security;
alter table public.courses enable row level security;
alter table public.plan_courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_assets enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.mentorships enable row level security;
alter table public.mentorship_requests enable row level security;
alter table public.mentorship_materials enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.clients enable row level security;
alter table public.upholstery_types enable row level security;
alter table public.pricing_defaults enable row level security;
alter table public.user_pricing enable row level security;
alter table public.user_quote_settings enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.services enable row level security;
alter table public.finance_categories enable row level security;
alter table public.financial_entries enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.reviews enable row level security;

-- Catálogos públicos (leitura) / escrita só admin
create policy "plans_read" on public.plans for select using (is_active or public.is_admin());
create policy "plans_admin" on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy "features_read" on public.features for select using (true);
create policy "features_admin" on public.features for all using (public.is_admin()) with check (public.is_admin());
create policy "plan_features_read" on public.plan_features for select using (true);
create policy "plan_features_admin" on public.plan_features for all using (public.is_admin()) with check (public.is_admin());
create policy "plan_courses_read" on public.plan_courses for select using (true);
create policy "plan_courses_admin" on public.plan_courses for all using (public.is_admin()) with check (public.is_admin());
create policy "upholstery_read" on public.upholstery_types for select to authenticated using (true);
create policy "upholstery_admin" on public.upholstery_types for all using (public.is_admin()) with check (public.is_admin());
create policy "pricing_defaults_read" on public.pricing_defaults for select to authenticated using (true);
create policy "pricing_defaults_admin" on public.pricing_defaults for all using (public.is_admin()) with check (public.is_admin());
create policy "finance_categories_read" on public.finance_categories for select to authenticated using (true);
create policy "finance_categories_admin" on public.finance_categories for all using (public.is_admin()) with check (public.is_admin());
create policy "product_categories_read" on public.product_categories for select using (true);
create policy "product_categories_admin" on public.product_categories for all using (public.is_admin()) with check (public.is_admin());
create policy "products_read" on public.products for select using (is_active or public.is_admin());
create policy "products_admin" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "settings_read" on public.app_settings for select using (is_public or public.is_staff());
create policy "settings_admin" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- Perfis
create policy "profiles_self_read" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "profiles_self_update" on public.profiles for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy "profiles_admin_delete" on public.profiles for delete using (public.is_admin());

-- Assinaturas
create policy "subscriptions_read" on public.subscriptions for select using (user_id = auth.uid() or public.is_staff());
create policy "subscriptions_admin" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());

-- Escola
create policy "courses_read" on public.courses for select using (status = 'published' or public.is_staff());
create policy "courses_admin" on public.courses for all using (public.is_admin()) with check (public.is_admin());
create policy "modules_read" on public.course_modules for select using (
  exists (select 1 from public.courses c where c.id = course_id and (c.status = 'published' or public.is_staff())));
create policy "modules_admin" on public.course_modules for all using (public.is_admin()) with check (public.is_admin());
create policy "lessons_read" on public.lessons for select using (public.can_access_lesson(id));
create policy "lessons_admin" on public.lessons for all using (public.is_admin()) with check (public.is_admin());
create policy "assets_read" on public.lesson_assets for select using (
  case when lesson_id is null then public.can_access_course(course_id) else public.can_access_lesson(lesson_id) end);
create policy "assets_admin" on public.lesson_assets for all using (public.is_admin()) with check (public.is_admin());
create policy "progress_own" on public.lesson_progress for select using (user_id = auth.uid() or public.is_staff());
create policy "progress_insert" on public.lesson_progress for insert with check (user_id = auth.uid() and public.can_access_lesson(lesson_id));
create policy "progress_update" on public.lesson_progress for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "progress_delete" on public.lesson_progress for delete using (user_id = auth.uid());

-- Mentorias
create policy "mentorships_read" on public.mentorships for select using ((is_active and public.has_feature('module.mentorships')) or public.is_staff());
create policy "mentorships_admin" on public.mentorships for all using (public.is_admin()) with check (public.is_admin());
create policy "mreq_read" on public.mentorship_requests for select using (user_id = auth.uid() or public.is_staff());
create policy "mreq_insert" on public.mentorship_requests for insert with check (user_id = auth.uid());
create policy "mreq_update" on public.mentorship_requests for update using (user_id = auth.uid() or public.is_staff())
  with check (user_id = auth.uid() or public.is_staff());
create policy "mmat_read" on public.mentorship_materials for select using (
  public.is_staff() or exists (select 1 from public.mentorship_requests r
     where r.mentorship_id = mentorship_materials.mentorship_id and r.user_id = auth.uid() and r.status in ('scheduled','completed')));
create policy "mmat_admin" on public.mentorship_materials for all using (public.is_admin()) with check (public.is_admin());

-- Dados privados do usuário (somente o dono)
create policy "clients_own" on public.clients for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_pricing_own" on public.user_pricing for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "quote_settings_own" on public.user_quote_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "quotes_own" on public.quotes for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.has_feature('module.calculator'));
create policy "quote_items_own" on public.quote_items for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.quotes q where q.id = quote_id and q.user_id = auth.uid()));
create policy "services_own" on public.services for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.has_feature('module.services'));
create policy "finance_own" on public.financial_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.has_feature('module.finance'));

-- Suporte
create policy "tickets_read" on public.tickets for select using (user_id = auth.uid() or public.is_staff());
create policy "tickets_insert" on public.tickets for insert with check (user_id = auth.uid() and public.has_feature('module.support'));
create policy "tickets_update" on public.tickets for update using (user_id = auth.uid() or public.is_staff())
  with check (user_id = auth.uid() or public.is_staff());
create policy "tickets_delete" on public.tickets for delete using (public.is_admin());
create policy "tmsg_read" on public.ticket_messages for select using (
  public.is_staff() or exists (select 1 from public.tickets t where t.id = ticket_id and t.user_id = auth.uid()));
create policy "tmsg_insert" on public.ticket_messages for insert with check (
  author_id = auth.uid() and (public.is_staff() or exists (select 1 from public.tickets t where t.id = ticket_id and t.user_id = auth.uid())));

-- Avaliações
create policy "reviews_public" on public.reviews for select using (status = 'approved' or user_id = auth.uid() or public.is_staff());
create policy "reviews_insert" on public.reviews for insert with check (user_id = auth.uid());
create policy "reviews_staff_update" on public.reviews for update using (public.is_staff()) with check (public.is_staff());
create policy "reviews_delete" on public.reviews for delete using (user_id = auth.uid() or public.is_admin());

-- Visão pública das avaliações aprovadas (sem user_id)
create view public.public_reviews with (security_invoker = false) as
  select id, rating, body, display_name, case when show_photo then photo_url end as photo_url,
         plan_name, is_featured, created_at
    from public.reviews where status = 'approved';
grant select on public.public_reviews to anon, authenticated;

-- Permissões de execução das funções
revoke execute on function public.admin_platform_stats() from public, anon;
grant execute on function public.admin_platform_stats() to authenticated;
