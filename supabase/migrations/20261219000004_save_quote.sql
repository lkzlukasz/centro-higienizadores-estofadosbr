-- Salva orçamento + itens em uma única transação (cria ou atualiza).
create or replace function public.save_quote(p_quote jsonb, p_items jsonb)
returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid := nullif(p_quote->>'id', '')::uuid; v_status text; v_item jsonb; v_i int := 0;
begin
  if jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then
    raise exception 'Adicione pelo menos um item ao orçamento.';
  end if;
  if coalesce(trim(p_quote->>'client_name'), '') = '' then
    raise exception 'Informe o nome do cliente.';
  end if;

  if v_id is null then
    insert into public.quotes (client_id, client_name, client_phone, client_address, status, quote_date, valid_until,
                               discount_type, discount_value, travel_km, travel_fee, notes)
    values (nullif(p_quote->>'client_id','')::uuid, trim(p_quote->>'client_name'), nullif(p_quote->>'client_phone',''),
            nullif(p_quote->>'client_address',''), coalesce(nullif(p_quote->>'status',''), 'draft'),
            coalesce(nullif(p_quote->>'quote_date','')::date, current_date), nullif(p_quote->>'valid_until','')::date,
            coalesce(nullif(p_quote->>'discount_type',''), 'value'), coalesce(nullif(p_quote->>'discount_value','')::numeric, 0),
            nullif(p_quote->>'travel_km','')::numeric, coalesce(nullif(p_quote->>'travel_fee','')::numeric, 0),
            nullif(p_quote->>'notes',''))
    returning id into v_id;
  else
    select status into v_status from public.quotes where id = v_id and user_id = auth.uid();
    if not found then raise exception 'Orçamento não encontrado.'; end if;
    if v_status = 'converted' then raise exception 'Este orçamento já virou serviço e não pode ser alterado.'; end if;
    update public.quotes set
      client_id = nullif(p_quote->>'client_id','')::uuid, client_name = trim(p_quote->>'client_name'),
      client_phone = nullif(p_quote->>'client_phone',''), client_address = nullif(p_quote->>'client_address',''),
      status = coalesce(nullif(p_quote->>'status',''), status),
      quote_date = coalesce(nullif(p_quote->>'quote_date','')::date, quote_date),
      valid_until = nullif(p_quote->>'valid_until','')::date,
      discount_type = coalesce(nullif(p_quote->>'discount_type',''), 'value'),
      discount_value = coalesce(nullif(p_quote->>'discount_value','')::numeric, 0),
      travel_km = nullif(p_quote->>'travel_km','')::numeric,
      travel_fee = coalesce(nullif(p_quote->>'travel_fee','')::numeric, 0),
      notes = nullif(p_quote->>'notes','')
    where id = v_id;
    delete from public.quote_items where quote_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_i := v_i + 1;
    insert into public.quote_items (quote_id, type_key, description, pricing_mode, quantity, size_label, seats,
                                    width_m, length_m, cushions, unit_price, cushion_price, sort_order)
    values (v_id, v_item->>'type_key', coalesce(nullif(trim(v_item->>'description'),''), 'Item'), v_item->>'pricing_mode',
            coalesce(nullif(v_item->>'quantity','')::numeric, 1), nullif(v_item->>'size_label',''),
            nullif(v_item->>'seats','')::int, nullif(v_item->>'width_m','')::numeric, nullif(v_item->>'length_m','')::numeric,
            coalesce(nullif(v_item->>'cushions','')::int, 0), coalesce(nullif(v_item->>'unit_price','')::numeric, 0),
            coalesce(nullif(v_item->>'cushion_price','')::numeric, 0), v_i);
  end loop;
  return v_id;
end $$;
