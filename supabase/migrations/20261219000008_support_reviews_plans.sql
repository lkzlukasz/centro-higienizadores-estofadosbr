-- Etapa 5: suporte, avaliações e planos

-- Avaliações: leitura direta só pelo autor e pela equipe (o público usa list_public_reviews, sem user_id)
drop policy if exists "reviews_public" on public.reviews;
create policy "reviews_read" on public.reviews for select using (user_id = auth.uid() or public.is_staff());

-- Anexos: o caminho precisa ficar na pasta do próprio ticket (<dono>/<ticket>/arquivo)
create or replace function public.ticket_message_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.tickets where id = new.ticket_id;
  new.is_staff := public.is_staff() and v_owner is distinct from auth.uid();
  if new.attachment_path is not null then
    if not new.is_staff and not public.has_feature('feature.support_attachments') then
      raise exception 'Seu plano não permite anexos no suporte.';
    end if;
    if new.attachment_path not like v_owner::text || '/' || new.ticket_id::text || '/%' then
      raise exception 'Anexo inválido.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- Abre o chamado com a primeira mensagem em uma única operação.
-- p_id permite enviar o anexo antes (para a pasta <usuário>/<p_id>/).
create or replace function public.open_ticket(p_subject text, p_category text, p_priority text, p_body text,
  p_id uuid default null, p_attachment_path text default null, p_attachment_name text default null)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if length(trim(coalesce(p_subject,''))) < 3 then raise exception 'Informe o assunto (mínimo 3 caracteres).'; end if;
  if length(trim(coalesce(p_body,''))) < 10 then raise exception 'Descreva a sua dúvida (mínimo 10 caracteres).'; end if;
  insert into public.tickets (id, subject, category, priority)
  values (v_id, left(trim(p_subject), 160), p_category, coalesce(p_priority, 'normal'));
  insert into public.ticket_messages (ticket_id, body, attachment_path, attachment_name)
  values (v_id, trim(p_body), p_attachment_path, p_attachment_name);
  return v_id;
end $$;

-- Pedido de assinatura: sem gateway configurado, vira um chamado de "assinatura" para a equipe ativar.
create or replace function public.request_plan_upgrade(p_plan uuid, p_message text default null)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_plan public.plans; v_id uuid; v_subject text;
begin
  select * into v_plan from public.plans where id = p_plan and is_active;
  if v_plan.id is null then raise exception 'Plano indisponível.'; end if;
  if v_plan.is_free then raise exception 'Este plano não exige assinatura.'; end if;
  if public.current_plan_id() = p_plan then raise exception 'Você já está neste plano.'; end if;
  v_subject := 'Quero assinar o plano ' || v_plan.name;
  select id into v_id from public.tickets
   where user_id = auth.uid() and category = 'assinatura' and status <> 'resolved' and subject = v_subject
   order by created_at desc limit 1;
  if v_id is not null then return v_id; end if;
  return public.open_ticket(v_subject, 'assinatura', 'normal',
    'Olá! Tenho interesse em assinar o plano ' || v_plan.name || '.' ||
    coalesce(E'\n\n' || nullif(trim(p_message), ''), ''));
end $$;

grant execute on function public.open_ticket(text, text, text, text, uuid, text, text),
  public.request_plan_upgrade(uuid, text) to authenticated;

-- Plano padrão (atribuído no cadastro): troca atômica, só admin
create or replace function public.admin_set_default_plan(p_plan uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  if not exists (select 1 from public.plans where id = p_plan and is_active) then raise exception 'Escolha um plano ativo.'; end if;
  update public.plans set is_default = false where is_default and id <> p_plan;
  update public.plans set is_default = true where id = p_plan;
end $$;
grant execute on function public.admin_set_default_plan(uuid) to authenticated;

-- Protege a exclusão de planos em uso
create or replace function public.plans_before_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.is_default then raise exception 'O plano padrão não pode ser excluído. Defina outro plano padrão antes.'; end if;
  if exists (select 1 from public.profiles where plan_id = old.id) or exists (select 1 from public.subscriptions where plan_id = old.id) then
    raise exception 'Este plano tem usuários ou assinaturas. Desative-o em vez de excluir.';
  end if;
  return old;
end $$;
revoke execute on function public.plans_before_delete() from public, anon, authenticated;
drop trigger if exists plans_before_delete on public.plans;
create trigger plans_before_delete before delete on public.plans for each row execute function public.plans_before_delete();
