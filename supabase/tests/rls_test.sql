-- Testes de RLS e regras de negócio. Executar após as migrações (ver README).
\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@teste.local','{"full_name":"Admin"}'),
 ('00000000-0000-0000-0000-00000000000b','b@teste.local','{"full_name":"Usuário B"}'),
 ('00000000-0000-0000-0000-00000000000c','c@teste.local','{"full_name":"Usuário C"}');
update public.profiles set role='admin' where email='admin@teste.local';

create or replace function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', p::text, false); execute 'set role authenticated'; end $$;
create or replace function pg_temp.check(cond boolean, msg text) returns void language plpgsql as $$
begin if not cond then raise exception 'FALHOU: %', msg; end if; raise notice 'ok - %', msg; end $$;

-- ===== Usuário B
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select plan_id from profiles where id=auth.uid()) = (select id from plans where slug='gratuito'), 'novo usuário recebe plano gratuito');
do $$ begin
  update profiles set role='admin' where id=auth.uid();
  raise exception 'FALHOU: usuário alterou o próprio papel';
exception when insufficient_privilege then raise notice 'ok - usuário não altera o próprio papel'; end $$;
select pg_temp.check(init_user_pricing() > 0, 'tabela de preços copiada para o usuário');
insert into clients (name, phone) values ('Maria', '11999990000');
insert into quotes (client_name, discount_type, discount_value, travel_fee) values ('Maria','percent',10,20);
insert into quote_items (quote_id, type_key, description, pricing_mode, quantity, unit_price, cushions, cushion_price)
  select id,'sofa','Sofá 3 lugares','unit',1,190,2,10 from quotes where client_name='Maria';
insert into quote_items (quote_id, type_key, description, pricing_mode, quantity, unit_price, width_m, length_m)
  select id,'carpete','Carpete sala','m2',1,10,4,5 from quotes where client_name='Maria';
-- subtotal = (190+20) + 200 = 410 ; desconto 10% = 41 ; total = 410-41+20 = 389
select pg_temp.check((select subtotal=410 and discount_amount=41 and total=389 from quotes where client_name='Maria'), 'cálculo automático do orçamento');
update quotes set discount_type='value', discount_value=50 where client_name='Maria';
select pg_temp.check((select total from quotes where client_name='Maria') = 380, 'recalcula ao mudar desconto');
do $$ begin perform convert_quote_to_service((select id from quotes where client_name='Maria'));
  raise exception 'FALHOU: converteu orçamento não aprovado';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - bloqueia conversão de orçamento não aprovado'; end $$;
update quotes set status='approved' where client_name='Maria';
select convert_quote_to_service((select id from quotes where client_name='Maria'));
select pg_temp.check((select count(*) from services) = 1 and (select amount from services) = 380, 'orçamento aprovado vira serviço');
select pg_temp.check(convert_quote_to_service((select id from quotes where client_name='Maria')) = (select id from services), 'conversão idempotente');
update services set status='completed', payment_method='pix';
select register_service_income((select id from services));
select register_service_income((select id from services));
select pg_temp.check((select count(*) from financial_entries) = 1, 'receita do serviço não é duplicada');
insert into financial_entries (kind, category, description, amount) values ('expense','combustivel','Gasolina',80);
do $$ begin insert into financial_entries (kind, category, description, amount) values ('expense','servico','errado',10);
  raise exception 'FALHOU: categoria incoerente aceita';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - valida categoria x tipo'; end $$;
select pg_temp.check((dashboard_summary(current_date - 30, current_date)->>'balance_all')::numeric = 300, 'saldo = entradas - saídas');
select pg_temp.check((select count(*) from finance_monthly_series(12)) = 12, 'série mensal com 12 meses');
-- limite do plano gratuito: 10 orçamentos/mês (já existe 1)
do $$ begin for i in 2..10 loop insert into quotes (client_name) values ('Cliente '||i); end loop; end $$;
do $$ begin insert into quotes (client_name) values ('Cliente 11');
  raise exception 'FALHOU: passou do limite';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - limite mensal de orçamentos: %', sqlerrm; end $$;
do $$ begin insert into reviews (rating, body, display_name, consent) values (5,'Plataforma excelente para meu negócio','B',true);
  raise exception 'FALHOU: plano gratuito enviou avaliação';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - gratuito não envia avaliação'; end $$;
insert into tickets (subject, category) values ('Dúvida','cursos');
insert into ticket_messages (ticket_id, body) select id, 'Olá, tenho uma dúvida' from tickets;
reset role;

-- ===== Usuário C não vê nada de B
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from clients)=0 and (select count(*) from quotes)=0 and (select count(*) from services)=0
  and (select count(*) from financial_entries)=0 and (select count(*) from tickets)=0 and (select count(*) from profiles)=1, 'isolamento total entre usuários');
update financial_entries set amount = 1;  -- não afeta linhas de B
do $$ begin perform admin_platform_stats(); raise exception 'FALHOU: usuário viu estatísticas';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - estatísticas restritas à equipe'; end $$;
reset role;
select pg_temp.check((select amount from financial_entries where kind='income') = 380, 'C não alterou dados de B');

-- ===== Admin
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into ticket_messages (ticket_id, body) select id, 'Resposta da equipe' from tickets;
select pg_temp.check((select status from tickets) = 'waiting_reply', 'resposta da equipe muda status do ticket');
insert into subscriptions (user_id, plan_id) values ('00000000-0000-0000-0000-00000000000b', (select id from plans where slug='profissional'));
select pg_temp.check((admin_platform_stats()->>'users_total')::int = 3, 'admin vê indicadores');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select plan_id from profiles where id=auth.uid()) = (select id from plans where slug='profissional'), 'assinatura ativa muda o plano');
insert into quotes (client_name) values ('Cliente 11');
select pg_temp.check(true, 'plano pago sem limite de orçamentos');
insert into reviews (rating, body, display_name, consent) values (5,'Plataforma excelente para meu negócio','B',true);
select pg_temp.check((select status from reviews) = 'pending' and (select plan_name from reviews)='Profissional', 'avaliação entra pendente com plano');
reset role;

-- ===== save_quote (atômico)
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check(
  (select total from quotes where id = save_quote('{"client_name":"Ana","discount_type":"value","discount_value":"0","travel_fee":"30"}',
    '[{"type_key":"poltrona","description":"Poltrona","pricing_mode":"unit","quantity":"2","unit_price":"80","cushions":"0","cushion_price":"0"}]')) = 190,
  'save_quote cria orçamento com itens e total');
do $$ begin perform save_quote('{"client_name":"Vazio"}', '[]'); raise exception 'FALHOU: aceitou orçamento vazio';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - orçamento sem itens é recusado'; end $$;
do $$ begin perform save_quote(jsonb_build_object('id',(select id from quotes where client_name='Maria'),'client_name','X'),
  '[{"type_key":"poltrona","description":"P","pricing_mode":"unit","quantity":"1","unit_price":"1"}]');
  raise exception 'FALHOU: alterou orçamento convertido';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - orçamento convertido não pode ser alterado'; end $$;
reset role;

-- ===== Escola: acesso por plano
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from lessons) = 4, 'gratuito lê só as 4 aulas de demonstração (boas-vindas + 1.1 a 1.3)');
select pg_temp.check((select count(*) from course_outline((select id from courses limit 1))) = 88, 'gratuito vê a grade completa (88 aulas)');
select pg_temp.check((select count(*) from course_outline((select id from courses limit 1)) where locked) = 84, '84 aulas aparecem bloqueadas no gratuito');
insert into lesson_progress (user_id, lesson_id, course_id, completed_at) select auth.uid(), id, course_id, now() from lessons where title like 'Aula 1.1:%';
select pg_temp.check((select count(*) from course_outline((select id from courses limit 1)) where completed) = 1, 'progresso registrado');
select pg_temp.check((select count(*) from storage.objects) = 0, 'storage sem objetos visíveis');
reset role;
insert into storage.objects (bucket_id, name) select 'course-media', 'courses/' || id || '/apostila.pdf' from courses;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from storage.objects) = 0, 'gratuito não baixa a apostila completa');
do $$ begin
  insert into mentorship_requests (mentorship_id, user_id) values (gen_random_uuid(), auth.uid());
  raise exception 'FALHOU: gratuito solicitou mentoria';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - gratuito não solicita mentoria'; end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from lessons) = 88, 'plano profissional lê todas as 88 aulas');
select pg_temp.check((select count(*) from storage.objects) = 1, 'plano profissional baixa a apostila');
reset role;

-- ===== Produtos e gestão de planos
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from products) = 2, 'vitrine mostra os produtos ativos');
do $$ begin update products set name = 'x'; if (select count(*) from products where name='x') > 0 then raise exception 'FALHOU: usuário editou produto'; end if; raise notice 'ok - usuário não edita produtos'; end $$;
select register_product_click((select id from products order by sort_order limit 1));
do $$ begin perform admin_set_user_plan(auth.uid(), (select id from plans where slug='profissional'));
  raise exception 'FALHOU: usuário mudou o próprio plano';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - usuário não muda o próprio plano'; end $$;
reset role;
select pg_temp.check((select sum(click_count) from products) = 1, 'clique no produto contabilizado');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select admin_set_user_plan('00000000-0000-0000-0000-00000000000c', (select id from plans where slug='profissional'), 'teste');
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-00000000000c') = (select id from plans where slug='profissional'), 'admin libera plano pago');
select admin_set_user_plan('00000000-0000-0000-0000-00000000000c', (select id from plans where slug='gratuito'));
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-00000000000c') = (select id from plans where slug='gratuito')
  and not exists (select 1 from subscriptions where user_id='00000000-0000-0000-0000-00000000000c' and status='active'), 'admin volta usuário ao gratuito');
do $$ begin update profiles set role = 'user' where id = auth.uid();
  raise exception 'FALHOU: último admin rebaixado';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - plataforma mantém ao menos um admin'; end $$;
select reorder_products(array(select id from products order by sort_order desc));
select pg_temp.check((select name from products order by sort_order limit 1) like 'Extratora%', 'admin reordena anúncios');
reset role;
-- ===== Cadastro desligado
update app_settings set value = jsonb_set(value, '{signup_enabled}', 'false') where key = 'feature_flags';
do $$ begin insert into auth.users (id, email) values (gen_random_uuid(), 'novo@teste.local');
  raise exception 'FALHOU: cadastro com flag desligada';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - cadastro bloqueado quando desligado'; end $$;
update app_settings set value = jsonb_set(value, '{signup_enabled}', 'true') where key = 'feature_flags';
set role anon;
select pg_temp.check((select count(*) from public.list_public_reviews(10)) = 0, 'avaliação pendente não é pública');
select pg_temp.check(has_function_privilege('public.list_public_reviews(int)', 'execute'), 'visitante lista avaliações aprovadas');
select pg_temp.check(not has_function_privilege('public.recalc_quote(uuid)', 'execute'), 'visitante não chama função interna de orçamento');
select pg_temp.check(not has_function_privilege('public.admin_platform_stats()', 'execute'), 'visitante não chama indicadores do admin');
reset role;
set role authenticated;
select pg_temp.check(not has_function_privilege('public.assert_limit(text, bigint)', 'execute'), 'usuário não chama verificação interna de limite');
select pg_temp.check(not has_function_privilege('public.handle_new_user()', 'execute'), 'usuário não chama função de gatilho');
select pg_temp.check(has_function_privilege('public.save_quote(jsonb, jsonb)', 'execute'), 'usuário salva orçamento');
reset role;
-- ===== Etapa 5: suporte, assinatura e avaliações
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check(open_ticket('Erro no PDF','tecnico','alta','Não consigo gerar o PDF do orçamento') is not null, 'abre chamado com mensagem');
select pg_temp.check((select count(*) from ticket_messages m join tickets t on t.id=m.ticket_id where t.subject='Erro no PDF') = 1, 'chamado nasce com a primeira mensagem');
do $$ begin perform open_ticket('Ok','tecnico','normal','curto');
  raise exception 'FALHOU: aceitou chamado sem descrição';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - valida assunto e descrição'; end $$;
do $$ begin perform open_ticket('Com anexo','tecnico','normal','Segue o print do erro', gen_random_uuid(), 'x/y/print.png', 'print.png');
  raise exception 'FALHOU: plano gratuito anexou arquivo';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - plano gratuito não anexa arquivos'; end $$;
select pg_temp.check(request_plan_upgrade((select id from plans where slug='profissional')) = request_plan_upgrade((select id from plans where slug='profissional')), 'pedido de assinatura não duplica chamado');
select pg_temp.check((select category from tickets where subject like 'Quero assinar%') = 'assinatura', 'pedido de assinatura vira chamado de assinatura');
do $$ begin perform request_plan_upgrade((select id from plans where slug='gratuito'));
  raise exception 'FALHOU: pediu assinatura do plano gratuito';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - plano gratuito não gera pedido'; end $$;
update tickets set status='resolved' where subject='Erro no PDF';
select pg_temp.check((select status from tickets where subject='Erro no PDF') = 'resolved', 'usuário encerra o próprio chamado');
do $$ begin update tickets set priority='urgente' where subject='Erro no PDF';
  raise exception 'FALHOU: usuário mudou a prioridade';
exception when insufficient_privilege then raise notice 'ok - usuário não muda prioridade'; end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin insert into ticket_messages (ticket_id, body, attachment_path) select id, 'arquivo', '00000000-0000-0000-0000-00000000000a/outro/x.png' from tickets where subject='Erro no PDF';
  raise exception 'FALHOU: anexo fora da pasta do ticket';
exception when insufficient_privilege then raise notice 'ok - anexo precisa ficar na pasta do ticket'; end $$;
insert into ticket_messages (ticket_id, body, attachment_path) select id, 'Veja o passo a passo', user_id||'/'||id||'/guia.pdf' from tickets where subject='Erro no PDF';
select pg_temp.check((select status from tickets where subject='Erro no PDF') = 'waiting_reply', 'equipe responde com anexo e reabre para o usuário');
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.check((select count(*) from reviews) = 0, 'visitante não lê a tabela de avaliações diretamente');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into plans (slug, name, sort_order) values ('teste-x', 'Teste X', 9);
select admin_set_default_plan((select id from plans where slug='teste-x'));
select pg_temp.check((select count(*) from plans where is_default) = 1 and (select is_default from plans where slug='teste-x'), 'troca do plano padrão é atômica');
do $$ begin delete from plans where slug='teste-x';
  raise exception 'FALHOU: excluiu o plano padrão';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - plano padrão não pode ser excluído'; end $$;
select admin_set_default_plan((select id from plans where slug='gratuito'));
do $$ begin delete from plans where slug='gratuito';
  raise exception 'FALHOU: excluiu plano em uso';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - plano em uso não pode ser excluído'; end $$;
delete from plans where slug='teste-x';
select pg_temp.check(not exists (select 1 from plans where slug='teste-x'), 'plano sem uso pode ser excluído');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin perform admin_set_default_plan((select id from plans where slug='profissional'));
  raise exception 'FALHOU: usuário trocou o plano padrão';
exception when insufficient_privilege then raise notice 'ok - usuário não troca o plano padrão'; end $$;
reset role;

-- ===== Etapa 6: excluir conta da equipe preserva o histórico dos outros
reset role;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'equipe-temp@teste.invalid');
update profiles set role = 'support' where id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
insert into ticket_messages (ticket_id, body) select id, 'Resposta de quem vai sair' from tickets where subject='Erro no PDF';
update reviews set status = 'rejected', rejection_reason = 'teste' where id = (select id from reviews limit 1);
reset role;
update subscriptions set created_by = '00000000-0000-0000-0000-0000000000e1' where id = (select id from subscriptions limit 1);
select set_config('request.jwt.claim.sub', '', false);
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.check(not exists (select 1 from profiles where id = '00000000-0000-0000-0000-0000000000e1'), 'conta da equipe pode ser excluída');
select pg_temp.check(exists (select 1 from ticket_messages where body = 'Resposta de quem vai sair' and author_id is null and is_staff), 'resposta da equipe continua no chamado do aluno');
select pg_temp.check(exists (select 1 from reviews where rejection_reason = 'teste' and reviewed_by is null), 'avaliação moderada continua, sem o moderador');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin update reviews set reviewed_by = null where reviewed_by is not null;
  if found then raise exception 'FALHOU: usuário alterou avaliação'; end if;
  raise notice 'ok - usuário continua sem alterar avaliações';
exception when insufficient_privilege then raise notice 'ok - usuário continua sem alterar avaliações'; end $$;
reset role;

-- ===== Pagamento on-line (Stripe)
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'pagante@teste.local');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
do $$ begin perform apply_gateway_subscription('stripe', auth.uid(), (select id from plans where slug='profissional'), 'cus_x', 'sub_x', 'active');
  raise exception 'FALHOU: usuário ativou assinatura sozinho';
exception when insufficient_privilege then raise notice 'ok - usuário não ativa assinatura paga sozinho'; end $$;
do $$ begin insert into billing_customers (user_id, customer_id) values (auth.uid(), 'cus_fake');
  raise exception 'FALHOU: usuário gravou cliente de pagamento';
exception when insufficient_privilege then raise notice 'ok - usuário não grava cliente de pagamento'; end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role service_role;
select apply_gateway_subscription('stripe', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'cus_f1', 'sub_f1', 'pending');
reset role;
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='gratuito'), 'pagamento pendente não libera o plano');
set role service_role;
select apply_gateway_subscription('stripe', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'cus_f1', 'sub_f1', 'active', now() + interval '1 month');
reset role;
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='profissional'), 'pagamento aprovado libera o plano pago');
select pg_temp.check((select count(*) from subscriptions where provider_subscription_id='sub_f1') = 1, 'aviso repetido da Stripe não duplica a assinatura');
set role service_role;
select apply_gateway_subscription('stripe', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'cus_f1', 'sub_f1', 'past_due');
reset role;
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='profissional'), 'pagamento atrasado mantém o acesso durante as novas tentativas');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check((select customer_id from billing_customers) = 'cus_f1', 'usuário vê o próprio cliente de pagamento');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check((select count(*) from billing_customers) = 0, 'usuário não vê cliente de pagamento de outro');
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role service_role;
select apply_gateway_subscription('stripe', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'cus_f1', 'sub_f1', 'canceled', null, now());
reset role;
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='profissional'), 'cancelada mantém o acesso até o fim do mês pago');
select pg_temp.check((select status = 'active' and canceled_at is not null and current_period_end > now() from subscriptions where provider_subscription_id='sub_f1'), 'cancelada fica ativa com data de fim preservada');
do $$ begin perform expire_subscriptions(); end $$;
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='profissional'), 'antes do fim do período o acesso continua');
update subscriptions set current_period_end = now() - interval '1 hour' where provider_subscription_id='sub_f1';
set role service_role;
select expire_subscriptions();
reset role;
select pg_temp.check((select status from subscriptions where provider_subscription_id='sub_f1') = 'expired', 'fim do período encerra a assinatura cancelada');
select pg_temp.check((select plan_id from profiles where id='00000000-0000-0000-0000-0000000000f1') = (select id from plans where slug='gratuito'), 'assinatura cancelada volta ao plano gratuito no fim do período');
select pg_temp.check(not has_function_privilege('authenticated', 'public.expire_subscriptions()', 'execute'), 'aluno não roda a expiração');
set role service_role;
select apply_gateway_subscription('stripe', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'cus_f1', 'sub_f2', 'canceled', now() - interval '1 day', now());
reset role;
select pg_temp.check((select status from subscriptions where provider_subscription_id='sub_f2') = 'canceled', 'cancelada com período já vencido encerra na hora');
-- Admin não troca o plano de quem paga pelo gateway (a cobrança continuaria)
set role service_role;
select apply_gateway_subscription('mercadopago', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'mp:1', 'pre_f1', 'active', now() + interval '1 month');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
do $$ begin perform admin_set_user_plan('00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='gratuito'));
  raise exception 'FALHOU: admin trocou plano com cobrança ativa';
exception when others then if sqlerrm not like '%Mercado Pago%' then raise; end if; end $$;
select 'ok - admin não troca plano de quem paga pelo Mercado Pago';
reset role;
select pg_temp.check((select status from subscriptions where provider_subscription_id='pre_f1') = 'active', 'assinatura paga continua ativa após a recusa');
set role service_role;
select apply_gateway_subscription('mercadopago', '00000000-0000-0000-0000-0000000000f1', (select id from plans where slug='profissional'), 'mp:1', 'pre_f1', 'canceled', null, now());
update subscriptions set current_period_end = now() - interval '1 hour' where provider_subscription_id='pre_f1';
select expire_subscriptions();
reset role;
select set_config('request.jwt.claim.sub', '', false);
-- ===== Agenda
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'agenda@teste.local');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into quotes (client_name, client_phone, travel_fee, status) values ('Ana', '11988887777', 300, 'approved');
select schedule_quote((select id from quotes where client_name='Ana'), '2027-01-11', '09:00', 120, 60, 'pix');
select pg_temp.check((select start_time='09:00' and duration_minutes=120 and deposit_amount=60 and amount=300 and status='scheduled' from services where client_name='Ana')
  and (select count(*) from financial_entries where category='sinal' and kind='income' and amount=60 and payment_method='pix'
         and deposit_service_id=(select id from services where client_name='Ana')) = 1, 'agendar orçamento cria serviço com horário');
select pg_temp.check(schedule_quote((select id from quotes where client_name='Ana'), '2027-01-11', '09:00', 120, 60, 'pix') = (select id from services where client_name='Ana')
  and (select count(*) from financial_entries where category='sinal') = 1 and (select count(*) from services) = 1, 'agendar duas vezes não duplica');
select pg_temp.check((select count(*) from service_conflicts('2027-01-11','10:30',60)) = 1, 'conflito detectado');
select pg_temp.check((select count(*) from service_conflicts('2027-01-11','11:00',60)) = 0, 'horário encostado não conflita');
select pg_temp.check((select count(*) from service_conflicts('2027-01-11','09:30',60,(select id from services where client_name='Ana'))) = 0, 'remarcar ignora o próprio serviço');
insert into services (client_name, service_type, service_date, amount) values ('Sem Hora','Sofá','2027-01-11',100);
select pg_temp.check((select count(*) from service_conflicts('2027-01-11','07:00',720) where client_name='Sem Hora') = 0, 'serviço sem horário não conflita');
select pg_temp.check((select paid=60 and balance=240 from services_receivable() where client_name='Ana'), 'a receber');
do $$ begin perform register_service_deposit((select id from services where client_name='Ana'), 1000, 'pix');
  raise exception 'FALHOU: sinal maior que o valor aceito';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - sinal maior que o valor é recusado'; end $$;
update services set status='completed', payment_method='pix' where client_name='Ana';
select register_service_income((select id from services where client_name='Ana'));
select register_service_income((select id from services where client_name='Ana'));
select pg_temp.check((select count(*) = 1 and min(amount) = 240 and bool_and(description like '%(saldo)') from financial_entries
  where service_id=(select id from services where client_name='Ana')), 'conclusão lança só o saldo');
select pg_temp.check((select count(*) from services_receivable() where client_name='Ana') = 0, 'serviço quitado sai do a receber');
insert into services (client_name, service_type, service_date, start_time, amount) values ('Quitado','Sofá','2027-01-12','10:00',100);
select register_service_deposit((select id from services where client_name='Quitado'), 100, 'pix');
update services set status='completed' where client_name='Quitado';
select pg_temp.check(register_service_income((select id from services where client_name='Quitado')) is null
  and (select count(*) from financial_entries where service_id=(select id from services where client_name='Quitado')) = 0, 'saldo zero não lança receita');
insert into services (client_name, service_type, service_date, start_time, amount) values ('Cancela','Sofá','2027-01-13','10:00',200);
select register_service_deposit((select id from services where client_name='Cancela'), 50, 'pix');
do $$ begin perform resolve_service_deposit((select id from services where client_name='Cancela'), 'refund');
  raise exception 'FALHOU: devolveu sinal de serviço não cancelado';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - devolução só para serviço cancelado'; end $$;
update services set status='canceled' where client_name='Cancela';
select pg_temp.check(resolve_service_deposit((select id from services where client_name='Cancela'), 'keep') is null
  and (select count(*) from financial_entries where category='devolucao_sinal') = 0, 'manter o sinal não lança nada');
select resolve_service_deposit((select id from services where client_name='Cancela'), 'refund');
select resolve_service_deposit((select id from services where client_name='Cancela'), 'refund');
select pg_temp.check((select count(*) from financial_entries where category='devolucao_sinal' and kind='expense' and amount=50
  and refund_service_id=(select id from services where client_name='Cancela')) = 1, 'devolução não duplica');
select pg_temp.check((select count(*) from services_receivable() where client_name='Cancela') = 0, 'cancelado não entra no a receber');
select pg_temp.check((select deposit_amount from services where client_name='Cancela') = 0, 'devolução zera o sinal do serviço');
do $$ begin perform register_service_deposit((select id from services where client_name='Cancela'), 10, 'pix');
  raise exception 'FALHOU: sinal novo após devolução aceito';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - sinal devolvido não é registrado de novo'; end $$;
update services set status='scheduled' where client_name='Cancela';
select pg_temp.check((select balance from services_receivable() where client_name='Cancela') = 200, 'sinal devolvido não conta como pago ao reativar');
update services set status='completed' where client_name='Cancela';
select pg_temp.check((select amount from financial_entries where id = register_service_income((select id from services where client_name='Cancela'))) = 200, 'reativado e concluído lança o valor cheio');
insert into services (client_name, service_type, service_date, start_time, amount) values ('Espelho','Sofá','2027-01-14','10:00',100);
select register_service_deposit((select id from services where client_name='Espelho'), 30, 'pix', '2027-01-10');
select pg_temp.check((select entry_date from financial_entries where deposit_service_id=(select id from services where client_name='Espelho')) = '2027-01-10', 'sinal usa a data informada');
update financial_entries set amount = 20 where deposit_service_id=(select id from services where client_name='Espelho');
select pg_temp.check((select deposit_amount from services where client_name='Espelho') = 20, 'sinal editado no financeiro atualiza o serviço');
do $$ begin update financial_entries set kind='expense', category='combustivel' where deposit_service_id=(select id from services where client_name='Espelho');
  raise exception 'FALHOU: sinal virou saída';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - lançamento de sinal não muda de tipo'; end $$;
delete from financial_entries where deposit_service_id=(select id from services where client_name='Espelho');
select pg_temp.check((select deposit_amount from services where client_name='Espelho') = 0, 'sinal excluído no financeiro zera o serviço');
select register_service_deposit((select id from services where client_name='Espelho'), 40, 'dinheiro');
select pg_temp.check((select entry_date from financial_entries where deposit_service_id=(select id from services where client_name='Espelho')) = local_today(), 'sinal sem data usa a data de Brasília');
select register_service_deposit((select id from services where client_name='Espelho'), 0, null);
select pg_temp.check((select count(*) from financial_entries where deposit_service_id=(select id from services where client_name='Espelho')) = 0
  and (select deposit_amount from services where client_name='Espelho') = 0, 'sinal zero remove o sinal');
select pg_temp.check(local_today() = (now() at time zone 'America/Sao_Paulo')::date, 'data local é a de Brasília');
insert into services (client_name, service_type, service_date, amount) values ('Reduzido','Sofá','2027-01-15',100);
select register_service_deposit((select id from services where client_name='Reduzido'), 80, 'pix');
update services set amount = 50, status = 'completed' where client_name='Reduzido';
select pg_temp.check(register_service_income((select id from services where client_name='Reduzido')) is null
  and (select count(*) from services_receivable() where client_name='Reduzido') = 0, 'valor reduzido abaixo do sinal não lança receita');
reset role;
select set_config('test.svc_ana', (select id::text from services where client_name='Ana'), false);
select set_config('test.svc_sem', (select id::text from services where client_name='Sem Hora'), false);
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin insert into financial_entries (kind, category, description, amount, deposit_service_id)
    values ('income','sinal','sinal alheio',10, current_setting('test.svc_ana')::uuid);
  raise exception 'FALHOU: ligou lançamento a serviço de outro usuário';
exception when insufficient_privilege then raise notice 'ok - lançamento não liga a serviço de outro usuário'; end $$;
do $$ begin insert into financial_entries (kind, category, description, amount, service_id)
    values ('income','servico','receita alheia',10, current_setting('test.svc_sem')::uuid);
  raise exception 'FALHOU: ligou receita a serviço de outro usuário';
exception when insufficient_privilege then raise notice 'ok - receita não liga a serviço de outro usuário'; end $$;
do $$ begin perform register_service_deposit(current_setting('test.svc_sem')::uuid, 10, 'pix');
  raise exception 'FALHOU: registrou sinal em serviço de outro usuário';
exception when others then if sqlerrm like 'FALHOU%' then raise; end if; raise notice 'ok - sinal não vai para serviço de outro usuário'; end $$;
do $$ begin insert into financial_entries (kind, category, description, amount, refund_service_id)
    values ('expense','devolucao_sinal','devolução alheia',10, current_setting('test.svc_ana')::uuid);
  raise exception 'FALHOU: ligou devolução a serviço de outro usuário';
exception when insufficient_privilege then raise notice 'ok - devolução não liga a serviço de outro usuário'; end $$;
select pg_temp.check((select count(*) from services_receivable()) = 0, 'a receber mostra só os próprios serviços');
reset role;
select set_config('request.jwt.claim.sub', '', false);
-- ===== Agenda: recebido por fora e corrida entre abas
reset role;
create extension if not exists dblink;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into services (client_name, service_type, service_date, amount, status) values ('Antigo','Sofá','2026-11-02',150,'completed');
update services set settled_outside = true where client_name='Antigo';
select pg_temp.check((select count(*) from services_receivable() where client_name='Antigo') = 0, 'recebido por fora sai do a receber');
select pg_temp.check(register_service_income((select id from services where client_name='Antigo')) is null
  and (select count(*) from financial_entries where service_id=(select id from services where client_name='Antigo')) = 0, 'recebido por fora não lança receita de novo');
insert into services (client_name, service_type, service_date, amount, status) values ('Corrida','Sofá','2027-01-16',100,'completed');
reset role;
select set_config('test.svc_corrida', (select id::text from services where client_name='Corrida'), false);
select dblink_connect('outra_aba', 'dbname=' || current_database() || ' host=/tmp port=' || current_setting('port') || ' user=postgres');
select dblink_exec('outra_aba', 'set role authenticated');
select * from dblink('outra_aba', $$select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false)$$) as t(x text);
begin;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select register_service_deposit(current_setting('test.svc_corrida')::uuid, 30, 'pix');
select dblink_send_query('outra_aba', format('select register_service_income(%L::uuid)::text', current_setting('test.svc_corrida')));
select pg_sleep(1);
commit;
reset role;
select * from dblink_get_result('outra_aba') as t(r text);
select dblink_disconnect('outra_aba');
select pg_temp.check((select coalesce(sum(amount), 0) from financial_entries
  where service_id = current_setting('test.svc_corrida')::uuid or deposit_service_id = current_setting('test.svc_corrida')::uuid) = 100,
  'sinal e conclusão ao mesmo tempo não duplicam a receita');
select set_config('request.jwt.claim.sub', '', false);
-- ===== Exclusão da equipe no banco com as chaves originais (sem a 0010)
reset role;
select set_config('request.jwt.claim.sub', '', false);
alter table subscriptions drop constraint subscriptions_created_by_fkey,
  add constraint subscriptions_created_by_fkey foreign key (created_by) references profiles(id);
alter table reviews drop constraint reviews_reviewed_by_fkey,
  add constraint reviews_reviewed_by_fkey foreign key (reviewed_by) references profiles(id);
alter table ticket_messages drop constraint ticket_messages_author_id_fkey,
  add constraint ticket_messages_author_id_fkey foreign key (author_id) references profiles(id) on delete cascade;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e2', 'equipe-temp2@teste.invalid');
update profiles set role = 'support' where id = '00000000-0000-0000-0000-0000000000e2';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2');
insert into ticket_messages (ticket_id, body) select id, 'Resposta antiga da equipe' from tickets where subject='Erro no PDF';
update reviews set status = 'rejected', rejection_reason = 'teste2' where id = (select id from reviews limit 1);
reset role;
update subscriptions set created_by = '00000000-0000-0000-0000-0000000000e2' where id = (select id from subscriptions limit 1);
select set_config('request.jwt.claim.sub', '', false);
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e2';
select pg_temp.check(not exists (select 1 from profiles where id = '00000000-0000-0000-0000-0000000000e2'), 'equipe excluída mesmo com as chaves originais');
select pg_temp.check(exists (select 1 from ticket_messages where body = 'Resposta antiga da equipe' and author_id is null), 'resposta da equipe sobrevive com as chaves originais');
select pg_temp.check(exists (select 1 from reviews where rejection_reason = 'teste2' and reviewed_by is null), 'moderação sobrevive com as chaves originais');

-- ===== Assistente de IA: FAQ, limite mensal e busca na apostila
reset role;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'ia@teste.invalid');
insert into faq_items (question, answer, sort_order, is_active) values ('Pergunta ativa teste', 'Resposta', 900, true), ('Pergunta inativa teste', 'Resposta', 901, false);
insert into lessons (course_id, module_id, title, content_md, is_free_preview, status, sort_order)
  select c.id, m.id, 'Xilofonia demonstrativa', 'Texto de demonstração sobre xilofonia.', true, 'published', 999
    from courses c join course_modules m on m.course_id = c.id order by c.sort_order, m.sort_order limit 1;
insert into lessons (course_id, module_id, title, content_md, is_free_preview, status, sort_order)
  select c.id, m.id, 'Zigurateria avançada', 'Conteúdo pago sobre zigurateria.', false, 'published', 1000
    from courses c join course_modules m on m.course_id = c.id order by c.sort_order, m.sort_order limit 1;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(exists (select 1 from faq_items where question = 'Pergunta ativa teste'), 'faq ativa visível ao aluno');
select pg_temp.check(not exists (select 1 from faq_items where question = 'Pergunta inativa teste'), 'faq inativa escondida do aluno');
do $$ begin update faq_items set answer = 'x' where question = 'Pergunta ativa teste';
  if found then raise exception 'FALHOU: aluno editou faq'; end if; raise notice 'ok - aluno não edita faq';
exception when insufficient_privilege then raise notice 'ok - aluno não edita faq'; end $$;
select consume_ai_question(); select consume_ai_question();
select pg_temp.check(ai_questions_status()->>'used' = '2' and ai_questions_status()->>'limit' = '10', 'consumo conta perguntas');
reset role;
update ai_usage set questions = 10 where user_id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin perform consume_ai_question(); raise exception 'FALHOU: passou do limite';
exception when others then
  if sqlerrm like 'PLAN_LIMIT:limit.ai_questions_per_month%' then raise notice 'ok - limite do gratuito bloqueia a 11ª';
  else raise; end if; end $$;
-- duas perguntas ao mesmo tempo com 9 de 10
reset role;
update ai_usage set questions = 9 where user_id = '00000000-0000-0000-0000-0000000000a1';
select dblink_connect('outra_aba_ia', 'dbname=' || current_database() || ' host=/tmp port=' || current_setting('port') || ' user=postgres');
select dblink_exec('outra_aba_ia', 'set role authenticated');
select * from dblink('outra_aba_ia', $$select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false)$$) as t(x text);
begin;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select consume_ai_question();
select dblink_send_query('outra_aba_ia', $$select coalesce((select consume_ai_question())::text, 'x')$$);
select pg_sleep(1);
commit;
reset role;
select set_config('test.ia_outra', coalesce((select r from dblink_get_result('outra_aba_ia', false) as t(r text)), 'erro'), false);
select dblink_disconnect('outra_aba_ia');
select pg_temp.check((select questions from ai_usage where user_id = '00000000-0000-0000-0000-0000000000a1') = 10, 'perguntas simultâneas no limite');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check(ai_questions_status()->>'limit' is null, 'equipe sem limite');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from ai_usage where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'ai_usage é privado');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from search_lessons('como funciona a xilofonia?')) >= 1, 'busca encontra aula de demonstração');
select pg_temp.check((select count(*) from search_lessons('zigurateria')) = 0, 'gratuito não recebe aula paga na busca');
select pg_temp.check((select count(*) from search_lessons('')) = 0 and (select count(*) from search_lessons('oi a o')) = 0, 'busca sem termos não falha');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select count(*) from search_lessons('zigurateria')) >= 1, 'equipe recebe aula paga na busca');
reset role;
select pg_temp.check(not has_function_privilege('anon', 'public.consume_ai_question()', 'execute'), 'anon não consome');
select pg_temp.check(not has_function_privilege('authenticated', 'public.refund_ai_question()', 'execute'), 'aluno não devolve pergunta sozinho');
select pg_temp.check(not has_function_privilege('authenticated', 'public.refund_ai_question_for(uuid)', 'execute'), 'aluno não usa a devolução do servidor');
select pg_temp.check(not has_function_privilege('anon', 'public.refund_ai_question_for(uuid)', 'execute'), 'anon não devolve');
set role service_role;
select pg_temp.check((refund_ai_question_for('00000000-0000-0000-0000-0000000000a1')->>'used')::int = 9, 'falha da IA devolve a pergunta (servidor)');
reset role;
update ai_usage set questions = 0 where user_id = '00000000-0000-0000-0000-0000000000a1';
set role service_role;
select pg_temp.check((refund_ai_question_for('00000000-0000-0000-0000-0000000000a1')->>'used')::int = 0, 'devolução não fica negativa');
reset role;

-- ===== Revisão: data de criação, plano sem configuração, fuso, conta bloqueada e anexos
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into quotes (client_name, created_at) values ('Data forjada', '2000-01-01');
select pg_temp.check((select created_at::date from quotes where client_name = 'Data forjada') = current_date, 'orçamento ignora data de criação enviada');
update quotes set created_at = '2000-01-01' where client_name = 'Data forjada';
select pg_temp.check((select created_at::date from quotes where client_name = 'Data forjada') = current_date, 'data de criação do orçamento não muda');
insert into services (client_name, service_type, service_date, amount, created_at) values ('Data forjada', 'Sofá', current_date, 10, '2000-01-01');
select pg_temp.check((select created_at::date from services where client_name = 'Data forjada') = current_date, 'serviço ignora data de criação enviada');
insert into financial_entries (kind, category, description, amount, created_at) values ('expense', 'combustivel', 'Data forjada', 5, '2000-01-01');
select pg_temp.check((select created_at::date from financial_entries where description = 'Data forjada') = current_date, 'lançamento ignora data de criação enviada');
reset role;
select pg_temp.check(local_month_start() = (date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'), 'mês começa no horário de Brasília');
delete from plan_features where feature_key = 'limit.ai_questions_per_month' and plan_id = (select plan_id from profiles where id = '00000000-0000-0000-0000-0000000000a1');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(feature_limit('limit.ai_questions_per_month') = 0, 'item não configurado no plano vale zero');
do $$ begin perform consume_ai_question(); raise exception 'deveria bloquear'; exception when others then
  if sqlerrm not like 'PLAN_LIMIT:%' then raise; end if; end $$;
select 'ok - item não configurado no plano bloqueia';
reset role;
insert into plan_features (plan_id, feature_key, enabled, limit_value)
  select plan_id, 'limit.ai_questions_per_month', true, 10 from profiles where id = '00000000-0000-0000-0000-0000000000a1';
insert into plans (slug, name) values ('teste-novo', 'Plano novo de teste');
select pg_temp.check((select count(*) from plan_features where plan_id = (select id from plans where slug = 'teste-novo'))
  = (select count(*) from features), 'plano novo nasce com todos os itens configurados');
select set_config('request.jwt.claim.sub', '', false);
update profiles set is_active = false where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin perform consume_ai_question(); raise exception 'deveria bloquear'; exception when others then
  if sqlerrm not like '%desativada%' then raise; end if; end $$;
select 'ok - conta bloqueada não usa a IA';
reset role;
select set_config('request.jwt.claim.sub', '', false);
update profiles set is_active = true where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin insert into storage.objects (bucket_id, name) values ('ticket-attachments', '00000000-0000-0000-0000-0000000000a1/x/arquivo.pdf');
  raise exception 'deveria bloquear'; exception when insufficient_privilege then null; end $$;
select 'ok - gratuito não envia anexo de chamado';
reset role;
select set_config('request.jwt.claim.sub', '', false);

-- ===== Área do prestador: escolhida uma vez, travada no banco (equipe pode trocar)
reset role;
select set_config('request.jwt.claim.sub', '', false);
update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}') || '{"service_area":"beleza"}' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select raw_user_meta_data->>'service_area' from auth.users where id = '00000000-0000-0000-0000-00000000000b') = 'beleza', 'prestador escolhe a área a primeira vez');
do $$ begin
  update auth.users set raw_user_meta_data = raw_user_meta_data || '{"service_area":"carro"}' where id = '00000000-0000-0000-0000-00000000000b';
  raise exception 'FALHOU: prestador trocou de área';
exception when others then if sqlerrm not like '%AREA_LOCKED%' then raise; end if; end $$;
select 'ok - prestador não troca de área depois de escolher';
do $$ begin
  update auth.users set raw_user_meta_data = raw_user_meta_data - 'service_area' where id = '00000000-0000-0000-0000-00000000000b';
  raise exception 'FALHOU: prestador apagou a área';
exception when others then if sqlerrm not like '%AREA_LOCKED%' then raise; end if; end $$;
select 'ok - prestador não apaga a área';
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"full_name":"Outro nome"}' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select raw_user_meta_data->>'service_area' from auth.users where id = '00000000-0000-0000-0000-00000000000b') = 'beleza', 'outras mudanças na conta continuam funcionando');
update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}') || '{"service_area":"casa"}' where id = '00000000-0000-0000-0000-00000000000a';
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"service_area":"saude"}' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.check((select raw_user_meta_data->>'service_area' from auth.users where id = '00000000-0000-0000-0000-00000000000a') = 'saude', 'equipe pode trocar de área');

select 'TODOS OS TESTES PASSARAM' as resultado;
