-- Permissões da API (PostgREST) nas tabelas do schema public.
-- Projetos Supabase novos podem não conceder isso automaticamente. O acesso a cada linha
-- continua decidido pelas políticas de RLS, ativas em todas as tabelas.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
