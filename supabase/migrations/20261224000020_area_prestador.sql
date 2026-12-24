-- Área do prestador (Casa, Carro, Beleza, Saúde, Bem-estar): escolhida uma vez no primeiro acesso
-- e guardada na conta (raw_user_meta_data.service_area). Depois de escolhida, só a equipe troca.
-- Só adiciona (sem DROP).
create or replace function public.lock_service_area() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.raw_user_meta_data->>'service_area') is not null
     and (new.raw_user_meta_data->>'service_area') is distinct from (old.raw_user_meta_data->>'service_area')
     and not exists (select 1 from public.profiles where id = new.id and role in ('admin','support')) then
    raise exception 'AREA_LOCKED: a área de atuação não pode ser trocada. Fale com o suporte.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.lock_service_area() from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'lock_service_area' and tgrelid = 'auth.users'::regclass) then
    create trigger lock_service_area before update of raw_user_meta_data on auth.users
      for each row execute function public.lock_service_area();
  end if;
end $$;
