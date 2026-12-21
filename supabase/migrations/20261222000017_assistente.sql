-- Assistente de IA: dúvidas frequentes, uso mensal da IA, limite por plano e busca na apostila.
-- Só adiciona (sem DROP).

-- Dúvidas frequentes (editáveis no painel admin)
create table if not exists public.faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 200),
  answer text not null check (char_length(answer) between 3 and 2000),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists faq_items_sort on public.faq_items (sort_order);
alter table public.faq_items enable row level security;
create or replace trigger faq_items_touch before update on public.faq_items
  for each row execute function public.touch_updated_at();
create policy "faq_read" on public.faq_items for select to authenticated
  using (is_active or (select public.is_staff()));
create policy "faq_admin_insert" on public.faq_items for insert to authenticated with check ((select public.is_admin()));
create policy "faq_admin_update" on public.faq_items for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "faq_admin_delete" on public.faq_items for delete to authenticated using ((select public.is_admin()));
grant select, insert, update, delete on public.faq_items to authenticated;

-- Perguntas feitas à IA por mês (sem escrita direta: só pela função)
create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month date not null,
  questions int not null default 0 check (questions >= 0),
  primary key (user_id, month)
);
alter table public.ai_usage enable row level security;
create policy "ai_usage_own" on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));
grant select on public.ai_usage to authenticated;

-- Limite por plano
insert into public.features (key, label, description, kind, sort_order) values
  ('limit.ai_questions_per_month', 'Perguntas à IA por mês', 'Perguntas ao assistente com IA no mês (as dúvidas frequentes não contam)', 'limit', 44)
on conflict (key) do nothing;
insert into public.plan_features (plan_id, feature_key, enabled, limit_value)
select p.id, 'limit.ai_questions_per_month', true, case when p.slug = 'profissional' then 100 else 10 end
  from public.plans p
on conflict do nothing;

create or replace function public.ai_questions_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'used', coalesce((select questions from public.ai_usage
                       where user_id = auth.uid() and month = date_trunc('month', public.local_today())::date), 0),
    'limit', public.feature_limit('limit.ai_questions_per_month'));
$$;

-- Consome uma pergunta; trava a linha do mês para que duas perguntas ao mesmo tempo não passem do limite.
create or replace function public.consume_ai_question() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_month date := date_trunc('month', public.local_today())::date; v_used int;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  insert into public.ai_usage (user_id, month) values (auth.uid(), v_month) on conflict do nothing;
  select questions into v_used from public.ai_usage where user_id = auth.uid() and month = v_month for update;
  perform public.assert_limit('limit.ai_questions_per_month', v_used);
  update public.ai_usage set questions = questions + 1
   where user_id = auth.uid() and month = v_month returning questions into v_used;
  return jsonb_build_object('used', v_used, 'limit', public.feature_limit('limit.ai_questions_per_month'));
end $$;

-- Devolve a pergunta quando a IA não chegou a responder nada (falha do serviço).
create or replace function public.refund_ai_question() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_month date := date_trunc('month', public.local_today())::date; v_used int;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  update public.ai_usage set questions = greatest(questions - 1, 0)
   where user_id = auth.uid() and month = v_month returning questions into v_used;
  return jsonb_build_object('used', coalesce(v_used, 0), 'limit', public.feature_limit('limit.ai_questions_per_month'));
end $$;

-- Busca na apostila: security invoker, então o RLS das aulas decide o que cada plano recebe.
create index if not exists lessons_fts on public.lessons
  using gin (to_tsvector('portuguese', title || ' ' || coalesce(content_md, '')));

create or replace function public.search_lessons(p_query text, p_limit int default 4)
returns table (title text, content text)
language plpgsql stable security invoker set search_path = public as $$
declare v_q text;
begin
  v_q := nullif(replace(websearch_to_tsquery('portuguese', coalesce(left(p_query, 2000), ''))::text, ' & ', ' | '), '');
  if v_q is null then return; end if;
  return query
    select l.title, left(coalesce(l.content_md, ''), 6000)
      from public.lessons l
     where to_tsvector('portuguese', l.title || ' ' || coalesce(l.content_md, '')) @@ v_q::tsquery
     order by ts_rank(to_tsvector('portuguese', l.title || ' ' || coalesce(l.content_md, '')), v_q::tsquery) desc
     limit least(greatest(coalesce(p_limit, 4), 1), 8);
end $$;

revoke execute on function public.ai_questions_status() from public, anon;
revoke execute on function public.consume_ai_question() from public, anon;
revoke execute on function public.refund_ai_question() from public, anon;
revoke execute on function public.search_lessons(text, int) from public, anon;
grant execute on function public.ai_questions_status() to authenticated;
grant execute on function public.consume_ai_question() to authenticated;
grant execute on function public.refund_ai_question() to authenticated;
grant execute on function public.search_lessons(text, int) to authenticated;

-- Dúvidas frequentes iniciais (o administrador edita no painel)
insert into public.faq_items (question, answer, sort_order)
select q, a, o from (values
  ('Como agendar um serviço a partir de um orçamento?',
   'Abra o orçamento em **Calculadora de orçamentos**, marque como **Aprovado** e clique em **Agendar serviço**. Escolha o dia, o horário e a duração e, se o cliente pagou um sinal, informe o valor. O serviço aparece na **Agenda** e o sinal entra sozinho na **Gestão financeira**.', 1),
  ('Como funciona o sinal?',
   'O sinal é o valor que o cliente paga antes do serviço. Ele entra na Gestão financeira como "Sinal" na hora em que você registra. Quando você conclui o serviço, a plataforma lança só o **saldo** (total menos o sinal). Se o serviço for cancelado, ela pergunta se você mantém o sinal ou registra a devolução.', 2),
  ('Como gerar o orçamento em PDF e enviar pelo WhatsApp?',
   'Dentro do orçamento, use o botão **PDF** para baixar o arquivo e o botão de **WhatsApp** para abrir a conversa com o cliente já com o resumo do orçamento. O envio pelo WhatsApp usa o telefone cadastrado no cliente.', 3),
  ('Como registrar entradas e saídas no financeiro?',
   'Em **Gestão financeira**, clique em **Novo lançamento**, escolha se é entrada ou saída, a categoria, o valor, a data e a forma de pagamento. Saldo, totais e gráficos são calculados automaticamente. Receitas de serviços concluídos e sinais entram sozinhos.', 4),
  ('O que é o "A receber" do dashboard?',
   'É a soma do que ainda falta receber dos seus serviços: o valor total menos o sinal, de serviços que não foram cancelados e ainda não tiveram a receita lançada. Clique no cartão para ver a lista. Se você já lançou um recebimento à mão na Gestão financeira, use **Recebido** para tirá-lo da lista.', 5),
  ('Como assistir às aulas e ouvir os áudios?',
   'Em **Cursos**, abra o curso e escolha a aula. Quando a aula tiver vídeo ou áudio em MP3, o player aparece no topo. Clique em **Marcar como concluída** ao terminar para acompanhar seu progresso. A apostila em PDF fica em **Materiais do curso**.', 6),
  ('Qual a diferença entre o plano gratuito e o Profissional?',
   'O plano gratuito dá acesso às ferramentas principais com limites mensais e às aulas de demonstração. O Profissional libera o curso completo, a apostila, recursos extras e limites maiores. Veja a comparação completa e o valor atual em **Planos e assinaturas**.', 7),
  ('Como assinar ou cancelar o plano Profissional?',
   'Em **Planos e assinaturas**, clique em **Assinar agora** e conclua o pagamento no Mercado Pago. Para cancelar, use **Cancelar assinatura** na mesma página. Dúvidas sobre cobranças devem ir para o Suporte.', 8),
  ('Como falar com o suporte?',
   'Em **Central de suporte**, clique em **Novo chamado**, escolha a categoria, descreva a dúvida e envie. Você acompanha as respostas da equipe no próprio chamado.', 9),
  ('Como trocar minha senha ou foto de perfil?',
   'Em **Minha conta** você atualiza seus dados, troca a foto de perfil e usa **Alterar senha** para definir uma nova senha.', 10)
) as v(q, a, o)
where not exists (select 1 from public.faq_items);
