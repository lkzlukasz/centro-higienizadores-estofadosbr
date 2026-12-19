-- Etapa 6: desempenho do banco (avisos do Supabase Performance Advisor).
-- 1) Índices para chaves estrangeiras sem índice (joins e ON DELETE mais rápidos).
create index if not exists financial_entries_category_idx      on public.financial_entries (category);
create index if not exists lesson_assets_course_id_idx         on public.lesson_assets (course_id);
create index if not exists lesson_progress_course_id_idx       on public.lesson_progress (course_id);
create index if not exists lesson_progress_lesson_id_idx       on public.lesson_progress (lesson_id);
create index if not exists mentorship_materials_mentorship_idx on public.mentorship_materials (mentorship_id);
create index if not exists mentorship_requests_mentorship_idx  on public.mentorship_requests (mentorship_id);
create index if not exists plan_courses_course_id_idx          on public.plan_courses (course_id);
create index if not exists plan_features_feature_key_idx       on public.plan_features (feature_key);
create index if not exists pricing_defaults_type_key_idx       on public.pricing_defaults (type_key);
create index if not exists products_category_id_idx            on public.products (category_id);
create index if not exists profiles_plan_id_idx                on public.profiles (plan_id);
create index if not exists quote_items_type_key_idx            on public.quote_items (type_key);
create index if not exists quote_items_user_id_idx             on public.quote_items (user_id);
create index if not exists quotes_client_id_idx                on public.quotes (client_id);
create index if not exists reviews_reviewed_by_idx             on public.reviews (reviewed_by);
create index if not exists reviews_user_id_idx                 on public.reviews (user_id);
create index if not exists services_client_id_idx              on public.services (client_id);
create index if not exists subscriptions_created_by_idx        on public.subscriptions (created_by);
create index if not exists subscriptions_plan_id_idx           on public.subscriptions (plan_id);
create index if not exists ticket_messages_author_id_idx       on public.ticket_messages (author_id);
create index if not exists tickets_assigned_to_idx             on public.tickets (assigned_to);
create index if not exists user_pricing_type_key_idx           on public.user_pricing (type_key);

-- 2) RLS: auth.uid() passa a ser avaliado uma vez por consulta, não por linha.
--    Mesma regra de acesso; só troca auth.uid() por (select auth.uid()).
do $$
declare
  p record;
  q text;
  c text;
  sql text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
      from pg_policies
     where schemaname = 'public'
       and (coalesce(qual,'') ~ 'auth\.uid\(\)' or coalesce(with_check,'') ~ 'auth\.uid\(\)')
  loop
    q := regexp_replace(p.qual,       '(\(\s*SELECT\s+)?auth\.uid\(\)(\s+AS\s+uid\s*\))?', '(select auth.uid())', 'gi');
    c := regexp_replace(p.with_check, '(\(\s*SELECT\s+)?auth\.uid\(\)(\s+AS\s+uid\s*\))?', '(select auth.uid())', 'gi');
    sql := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then sql := sql || format(' using (%s)', q); end if;
    if c is not null then sql := sql || format(' with check (%s)', c); end if;
    execute sql;
  end loop;
end $$;
