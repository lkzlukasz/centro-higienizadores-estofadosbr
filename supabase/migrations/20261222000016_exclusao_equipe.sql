-- Excluir conta da equipe sem apagar o histórico de outros usuários.
-- Versão só-aditiva (sem DROP), válida tanto no banco que já tem a 0010 quanto
-- no que ainda tem as chaves estrangeiras originais: antes de apagar o perfil,
-- desliga as referências que apontam para ele.
alter table public.ticket_messages alter column author_id drop not null;

create or replace function public.profiles_detach_before_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.subscriptions set created_by = null where created_by = old.id;
  update public.reviews set reviewed_by = null where reviewed_by = old.id;
  update public.ticket_messages set author_id = null where author_id = old.id and is_staff;
  return old;
end $$;
revoke execute on function public.profiles_detach_before_delete() from public, anon, authenticated;

create or replace trigger profiles_detach_before_delete before delete on public.profiles
  for each row execute function public.profiles_detach_before_delete();
