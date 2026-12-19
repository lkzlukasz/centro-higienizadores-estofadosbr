-- Endurecimento de segurança (recomendações do Security Advisor do Supabase)

-- 1) search_path fixo em todas as funções
alter function public.touch_updated_at() set search_path = public;
alter function public.calc_quote_item() set search_path = public;

-- 2) Avaliações públicas: função com colunas limitadas no lugar da view SECURITY DEFINER
drop view if exists public.public_reviews;
create or replace function public.list_public_reviews(p_limit int default 6)
returns table (id uuid, rating int, body text, display_name text, photo_url text,
               plan_name text, is_featured boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.rating::int, r.body, r.display_name, case when r.show_photo then r.photo_url end,
         r.plan_name, r.is_featured, r.created_at
    from public.reviews r
   where r.status = 'approved'
   order by r.is_featured desc, r.created_at desc
   limit least(greatest(coalesce(p_limit, 6), 1), 100);
$$;

-- 3) EXECUTE só para quem precisa. Funções de gatilho e internas deixam de ser chamáveis pela API.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
            where p.pronamespace = 'public'::regnamespace and pg_get_userbyid(p.proowner) = current_user
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Auxiliares usadas nas políticas de RLS (avaliadas também para visitantes nas tabelas públicas)
grant execute on function public.is_admin(), public.is_staff(), public.has_feature(text),
  public.can_access_course(uuid), public.can_access_lesson(uuid) to anon, authenticated;
grant execute on function public.list_public_reviews(int) to anon, authenticated;

-- Auxiliares e RPCs usadas pela aplicação logada
grant execute on function public.current_plan_id(), public.current_role_name(), public.feature_limit(text),
  public.course_outline(uuid), public.admin_platform_stats(), public.admin_set_user_plan(uuid, uuid, text),
  public.reorder_products(uuid[]), public.register_product_click(uuid), public.save_quote(jsonb, jsonb),
  public.init_user_pricing(), public.reset_user_pricing(),
  public.register_service_income(uuid, date), public.convert_quote_to_service(uuid, date),
  public.dashboard_summary(date, date), public.finance_monthly_series(int)
  to authenticated;
