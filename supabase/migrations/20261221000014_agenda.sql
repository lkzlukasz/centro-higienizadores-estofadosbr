-- Agenda conectada: horário e duração do serviço, sinal, saldo, devolução e choque de horário.
-- Esta migração só ADICIONA (colunas, categoria, funções); nada é removido.

alter table public.services
  add column if not exists start_time time,
  add column if not exists duration_minutes int not null default 120 check (duration_minutes between 15 and 720),
  add column if not exists deposit_amount numeric(12,2) not null default 0 check (deposit_amount >= 0);

alter table public.financial_entries
  add column if not exists deposit_service_id uuid unique references public.services(id) on delete set null,
  add column if not exists refund_service_id uuid unique references public.services(id) on delete set null;

insert into public.finance_categories (key, kind, label, sort_order)
values ('devolucao_sinal', 'expense', 'Devolução de sinal', 18)
on conflict (key) do nothing;

-- Data de hoje no horário de Brasília (o banco roda em UTC).
create or replace function public.local_today() returns date
language sql stable set search_path = public as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Validação dos lançamentos: categoria x tipo, limite do plano e, agora, posse do serviço ligado.
create or replace function public.financial_entries_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_kind text; v_count bigint;
begin
  select kind into v_kind from public.finance_categories where key = new.category;
  if v_kind is distinct from new.kind then
    raise exception 'A categoria "%" não corresponde ao tipo de movimentação.', new.category;
  end if;
  if (new.service_id is not null
        and not exists (select 1 from public.services where id = new.service_id and user_id = new.user_id))
     or (new.deposit_service_id is not null
        and not exists (select 1 from public.services where id = new.deposit_service_id and user_id = new.user_id))
     or (new.refund_service_id is not null
        and not exists (select 1 from public.services where id = new.refund_service_id and user_id = new.user_id)) then
    raise exception 'Serviço não encontrado.' using errcode = '42501';
  end if;
  if new.deposit_service_id is not null and (new.kind <> 'income' or new.category <> 'sinal') then
    raise exception 'O lançamento do sinal deve continuar como entrada na categoria "Sinal de cliente".';
  end if;
  if new.refund_service_id is not null and (new.kind <> 'expense' or new.category <> 'devolucao_sinal') then
    raise exception 'O lançamento de devolução deve continuar como saída na categoria "Devolução de sinal".';
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.financial_entries
     where user_id = new.user_id and created_at >= date_trunc('month', now());
    perform public.assert_limit('limit.finance_entries_per_month', v_count);
  end if;
  return new;
end $$;

-- services.deposit_amount espelha o financeiro: sinal lançado menos devolução (o financeiro é a fonte).
create or replace function public.sync_service_deposit(p_service uuid) returns void
language sql security definer set search_path = public as $$
  update public.services set deposit_amount = greatest(
      coalesce((select sum(amount) from public.financial_entries where deposit_service_id = p_service), 0)
    - coalesce((select sum(amount) from public.financial_entries where refund_service_id = p_service), 0), 0)
   where id = p_service;
$$;

create or replace function public.financial_entries_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    if old.deposit_service_id is not null then perform public.sync_service_deposit(old.deposit_service_id); end if;
    if old.refund_service_id is not null then perform public.sync_service_deposit(old.refund_service_id); end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    if new.deposit_service_id is not null then perform public.sync_service_deposit(new.deposit_service_id); end if;
    if new.refund_service_id is not null then perform public.sync_service_deposit(new.refund_service_id); end if;
  end if;
  return null;
end $$;
create or replace trigger financial_entries_deposit_sync after insert or update or delete on public.financial_entries
  for each row execute function public.financial_entries_after();

-- Sinal recebido: um lançamento por serviço (categoria "sinal"), atualizado se registrado de novo.
-- Valor 0 remove o sinal (corrige um sinal digitado por engano).
create or replace function public.register_service_deposit(p_service uuid, p_amount numeric, p_method text,
                                                           p_date date default public.local_today())
returns uuid
language plpgsql security invoker set search_path = public as $$
declare s record; v_id uuid;
begin
  select * into s from public.services where id = p_service and user_id = auth.uid() for update;
  if not found then raise exception 'Serviço não encontrado.'; end if;
  if s.status = 'canceled' then raise exception 'Serviço cancelado não recebe sinal.'; end if;
  if exists (select 1 from public.financial_entries where service_id = p_service) then
    raise exception 'A receita deste serviço já foi lançada no financeiro.';
  end if;
  if exists (select 1 from public.financial_entries where refund_service_id = p_service) then
    raise exception 'O sinal deste serviço já foi devolvido.';
  end if;
  if p_amount is null or p_amount < 0 then raise exception 'Informe o valor do sinal.'; end if;
  select id into v_id from public.financial_entries where deposit_service_id = p_service;
  if p_amount = 0 then
    if v_id is not null then delete from public.financial_entries where id = v_id; end if;
    return null;
  end if;
  if p_amount > s.amount then raise exception 'O sinal não pode ser maior que o valor do serviço.'; end if;
  if v_id is not null then
    update public.financial_entries
       set amount = p_amount, payment_method = coalesce(p_method, payment_method), entry_date = coalesce(p_date, entry_date)
     where id = v_id;
  else
    insert into public.financial_entries (user_id, kind, category, description, amount, entry_date, payment_method, deposit_service_id)
    values (auth.uid(), 'income', 'sinal', 'Sinal - ' || s.service_type || ' - ' || s.client_name, p_amount,
            coalesce(p_date, public.local_today()), p_method, s.id)
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Orçamento aprovado -> serviço agendado (data, horário, duração e sinal opcional). Idempotente.
create or replace function public.schedule_quote(p_quote uuid, p_date date, p_start time, p_duration int,
                                                 p_deposit numeric default 0, p_deposit_method text default null)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid;
begin
  v_id := public.convert_quote_to_service(p_quote, p_date);
  update public.services
     set service_date = coalesce(p_date, service_date),
         start_time = p_start,
         duration_minutes = coalesce(p_duration, duration_minutes)
   where id = v_id;
  if coalesce(p_deposit, 0) > 0 then
    perform public.register_service_deposit(v_id, p_deposit, p_deposit_method, public.local_today());
  end if;
  return v_id;
end $$;

-- Receita do serviço concluído: lança só o saldo (valor - sinal líquido). Saldo zero: não lança e retorna null.
create or replace function public.register_service_income(p_service uuid, p_date date default null)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare s record; v_id uuid; v_paid numeric; v_balance numeric;
begin
  select * into s from public.services where id = p_service and user_id = auth.uid();
  if not found then raise exception 'Serviço não encontrado.'; end if;
  if s.status <> 'completed' then raise exception 'Somente serviços concluídos podem gerar receita.'; end if;
  if s.amount <= 0 then raise exception 'Informe o valor cobrado antes de registrar a receita.'; end if;
  select id into v_id from public.financial_entries where service_id = p_service;
  if v_id is not null then return v_id; end if;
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

-- Serviço cancelado com sinal: manter (nada a lançar) ou devolver (saída "devolucao_sinal", uma vez só).
create or replace function public.resolve_service_deposit(p_service uuid, p_action text)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare s record; v_id uuid; v_paid numeric; v_method text;
begin
  if p_action is null or p_action not in ('keep', 'refund') then raise exception 'Ação inválida.'; end if;
  select * into s from public.services where id = p_service and user_id = auth.uid() for update;
  if not found then raise exception 'Serviço não encontrado.'; end if;
  if s.status <> 'canceled' then raise exception 'Somente serviços cancelados podem ter o sinal devolvido.'; end if;
  if p_action = 'keep' then return null; end if;
  select id into v_id from public.financial_entries where refund_service_id = p_service;
  if v_id is not null then return v_id; end if;
  select coalesce(sum(amount), 0), max(payment_method) into v_paid, v_method
    from public.financial_entries where deposit_service_id = p_service;
  if v_paid <= 0 then raise exception 'Este serviço não tem sinal registrado.'; end if;
  insert into public.financial_entries (user_id, kind, category, description, amount, entry_date, payment_method, refund_service_id)
  values (auth.uid(), 'expense', 'devolucao_sinal', 'Devolução de sinal - ' || s.client_name, v_paid,
          public.local_today(), v_method, s.id)
  returning id into v_id;
  return v_id;
end $$;

-- Choque de horário no dia (em minutos, sem virar a meia-noite). Ignora cancelados e serviços sem horário.
create or replace function public.service_conflicts(p_date date, p_start time, p_duration int, p_ignore uuid default null)
returns table (id uuid, client_name text, start_time time, duration_minutes int)
language sql stable security invoker set search_path = public as $$
  select s.id, s.client_name, s.start_time, s.duration_minutes
    from public.services s
   where s.user_id = auth.uid()
     and s.service_date = p_date
     and s.status <> 'canceled'
     and s.start_time is not null
     and (p_ignore is null or s.id <> p_ignore)
     and extract(epoch from p_start) / 60 < extract(epoch from s.start_time) / 60 + s.duration_minutes
     and extract(epoch from s.start_time) / 60 < extract(epoch from p_start) / 60 + p_duration
   order by s.start_time;
$$;

-- Valores a receber: serviços não cancelados, sem receita de conclusão e com saldo em aberto.
create or replace function public.services_receivable()
returns table (id uuid, client_name text, service_date date, start_time time, amount numeric, paid numeric, balance numeric)
language sql stable security invoker set search_path = public as $$
  select s.id, s.client_name, s.service_date, s.start_time, s.amount,
         s.deposit_amount as paid, s.amount - s.deposit_amount as balance
    from public.services s
   where s.user_id = auth.uid()
     and s.status <> 'canceled'
     and not exists (select 1 from public.financial_entries f where f.service_id = s.id)
     and s.amount - s.deposit_amount > 0
   order by s.service_date, s.start_time nulls last;
$$;

revoke execute on function public.sync_service_deposit(uuid), public.financial_entries_after() from public, anon, authenticated;
revoke execute on function public.register_service_deposit(uuid, numeric, text, date),
  public.schedule_quote(uuid, date, time, int, numeric, text),
  public.resolve_service_deposit(uuid, text),
  public.service_conflicts(date, time, int, uuid),
  public.services_receivable() from public, anon;
grant execute on function public.register_service_deposit(uuid, numeric, text, date),
  public.schedule_quote(uuid, date, time, int, numeric, text),
  public.resolve_service_deposit(uuid, text),
  public.service_conflicts(date, time, int, uuid),
  public.services_receivable(),
  public.register_service_income(uuid, date),
  public.local_today() to authenticated;
