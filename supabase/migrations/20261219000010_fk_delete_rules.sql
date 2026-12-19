-- Etapa 6: regras de exclusão de contas da equipe.
-- Excluir a conta de um administrador ou atendente não pode falhar nem apagar
-- o histórico de outros usuários: o registro fica, apenas sem o autor.

-- Quem liberou uma assinatura manualmente.
alter table public.subscriptions drop constraint subscriptions_created_by_fkey,
  add constraint subscriptions_created_by_fkey foreign key (created_by) references public.profiles(id) on delete set null;

-- Quem moderou uma avaliação.
alter table public.reviews drop constraint reviews_reviewed_by_fkey,
  add constraint reviews_reviewed_by_fkey foreign key (reviewed_by) references public.profiles(id) on delete set null;

-- Autor de mensagens em chamados: as respostas da equipe continuam no chamado do aluno
-- (exibidas como "Equipe"). Mensagens do próprio aluno somem junto com o chamado dele.
alter table public.ticket_messages alter column author_id drop not null;
alter table public.ticket_messages drop constraint ticket_messages_author_id_fkey,
  add constraint ticket_messages_author_id_fkey foreign key (author_id) references public.profiles(id) on delete set null;

-- A limpeza automática de reviewed_by (conta do moderador excluída) é a única
-- alteração em avaliações permitida fora da equipe.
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
  elsif old.reviewed_by is not null and new.reviewed_by is null
        and (to_jsonb(new) - 'reviewed_by') = (to_jsonb(old) - 'reviewed_by') then
    return new;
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
revoke execute on function public.reviews_before() from public, anon, authenticated;
