-- Pendências da agenda: serviço recebido por fora (lançado à mão) e trava contra corrida entre abas.
-- Só adiciona: uma coluna e create or replace com as mesmas assinaturas.

alter table public.services add column if not exists settled_outside boolean not null default false;

-- Receita do serviço concluído: lança só o saldo. Não lança se já foi quitado pelo sinal ou recebido por fora.
create or replace function public.register_service_income(p_service uuid, p_date date default null)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare s record; v_id uuid; v_paid numeric; v_balance numeric;
begin
  -- for update: espera um sinal sendo lançado em outra aba antes de calcular o saldo
  select * into s from public.services where id = p_service and user_id = auth.uid() for update;
  if not found then raise exception 'Serviço não encontrado.'; end if;
  if s.status <> 'completed' then raise exception 'Somente serviços concluídos podem gerar receita.'; end if;
  if s.amount <= 0 then raise exception 'Informe o valor cobrado antes de registrar a receita.'; end if;
  select id into v_id from public.financial_entries where service_id = p_service;
  if v_id is not null then return v_id; end if;
  if s.settled_outside then return null; end if; -- recebido e lançado à mão no financeiro
  v_paid := s.deposit_amount; -- espelho do financeiro: sinal menos devolução
  v_balance := s.amount - v_paid;
  if v_balance <= 0 then return null; end if;
  insert into public.financial_entries (user_id, kind, category, description, amount, entry_date, payment_method, service_id)
  values (auth.uid(), 'income', 'servico',
          s.service_type || ' - ' || s.client_name || case when v_paid > 0 then ' (saldo)' else '' end,
          v_balance, coalesce(p_date, s.service_date), s.payment_method, s.id)
  returning id into v_id;
  return v_id;
end $$;

-- Valores a receber: ignora serviços marcados como recebidos por fora.
create or replace function public.services_receivable()
returns table (id uuid, client_name text, service_date date, start_time time, amount numeric, paid numeric, balance numeric)
language sql stable security invoker set search_path = public as $$
  select s.id, s.client_name, s.service_date, s.start_time, s.amount,
         s.deposit_amount as paid, s.amount - s.deposit_amount as balance
    from public.services s
   where s.user_id = auth.uid()
     and s.status <> 'canceled'
     and not s.settled_outside
     and not exists (select 1 from public.financial_entries f where f.service_id = s.id)
     and s.amount - s.deposit_amount > 0
   order by s.service_date, s.start_time nulls last;
$$;
