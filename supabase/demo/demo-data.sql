-- Un año de datos inventados para la demo (M22). Nunca datos reales (ADR 0004): las
-- cuentas, los sobres, los conceptos y los montos son de mentira, y las cifras, redondas o
-- sacadas al azar con una semilla fija, así que salen siempre iguales.
--
-- Va sobre una base con las migraciones y algún miembro del hogar (en local, los de
-- supabase/seed.sql), y sin la marca del corte: con ella, reset_imported_data se niega, así
-- que la base de verdad no se puede vaciar con esto. Vacía la base y la rellena pasando por
-- las mismas funciones que la app, como el primer miembro, así que se cumplen las mismas
-- reglas. Se corre con `npm run demo:load`.

begin;

select public.reset_imported_data(include_app_data => true);

insert into public.accounts (id, name, currency, position) values
  ('00000000-0000-4000-a000-00000000d001', 'Banco Uno', 'VES', 1),
  ('00000000-0000-4000-a000-00000000d002', 'Banco Dos', 'VES', 2),
  ('00000000-0000-4000-a000-00000000d003', 'Tarjeta de comida', 'VES', 3),
  ('00000000-0000-4000-a000-00000000d004', 'Billetera', 'USD', 4);

insert into public.envelopes (id, name, emoji, is_third_party, position) values
  ('00000000-0000-4000-b000-00000000d001', 'Ahorro', '🏦', false, 1),
  ('00000000-0000-4000-b000-00000000d002', 'Comida', '🍔', false, 2),
  ('00000000-0000-4000-b000-00000000d003', 'Hogar', '🏠', false, 3),
  ('00000000-0000-4000-b000-00000000d004', 'Transporte', '🚌', false, 4),
  ('00000000-0000-4000-b000-00000000d005', 'Salidas', '🍹', false, 5),
  ('00000000-0000-4000-b000-00000000d006', 'Salud', '❤️‍🩹', false, 6),
  ('00000000-0000-4000-b000-00000000d007', 'Ocio digital', '📺', false, 7),
  ('00000000-0000-4000-b000-00000000d008', 'Otro', null, true, 8);

-- Desde aquí, como el primer miembro: las funciones de la app comprueban que es del hogar.
select set_config('request.jwt.claims',
  jsonb_build_object('sub', (select user_id from public.household_members order by created_at, user_id limit 1),
    'role', 'authenticated')::text, true);
set local role authenticated;

do $$
declare
  bank_one constant uuid := '00000000-0000-4000-a000-00000000d001';
  bank_two constant uuid := '00000000-0000-4000-a000-00000000d002';
  food_card constant uuid := '00000000-0000-4000-a000-00000000d003';
  wallet constant uuid := '00000000-0000-4000-a000-00000000d004';
  savings constant uuid := '00000000-0000-4000-b000-00000000d001';
  food constant uuid := '00000000-0000-4000-b000-00000000d002';
  home constant uuid := '00000000-0000-4000-b000-00000000d003';
  transport constant uuid := '00000000-0000-4000-b000-00000000d004';
  outings constant uuid := '00000000-0000-4000-b000-00000000d005';
  health constant uuid := '00000000-0000-4000-b000-00000000d006';
  digital constant uuid := '00000000-0000-4000-b000-00000000d007';
  other constant uuid := '00000000-0000-4000-b000-00000000d008';
  today date := (now() at time zone 'America/Caracas')::date;
  current_month date := date_trunc('month', today)::date;
  month_start date;
  month_end date;
  i int;
  rate numeric;
  income_one uuid;
  income_two uuid;
  plan jsonb;
  envelope uuid;
  usd bigint;
  ves bigint;
  on_day date;
  fee bigint;
  n int;
  service_rows jsonb := '[]';
  concepts text[];
  streaming uuid := gen_random_uuid();
  music uuid := gen_random_uuid();
  internet uuid := gen_random_uuid();
  phone uuid := gen_random_uuid();
  tv_group uuid := gen_random_uuid();
  tv_ids uuid[] := array[]::uuid[];
begin
  perform setseed(0.42);

  for i in 0..11 loop
    month_start := (current_month - make_interval(months => 11 - i))::date;
    month_end := (month_start + interval '1 month - 1 day')::date;
    -- La tasa sube de Bs 450 a Bs 1.000 por dólar en el año.
    rate := 450 + i * 50;

    -- El plan: dos quincenas de $300, repartidas entre los sobres.
    income_one := gen_random_uuid();
    income_two := gen_random_uuid();
    plan := jsonb_build_array(
      jsonb_build_object('envelope_id', savings, 'planned_usd_cents', 11000, 'funding_note', 'Quincena', 'action_note', 'Cambiar a dólares'),
      jsonb_build_object('envelope_id', food, 'planned_usd_cents', 20000, 'funding_note', 'Quincena', 'action_note', ''),
      jsonb_build_object('envelope_id', home, 'planned_usd_cents', 12000, 'funding_note', 'Quincena', 'action_note', ''),
      jsonb_build_object('envelope_id', transport, 'planned_usd_cents', 6000, 'funding_note', 'Quincena', 'action_note', ''),
      jsonb_build_object('envelope_id', outings, 'planned_usd_cents', 5000, 'funding_note', 'Quincena', 'action_note', ''),
      jsonb_build_object('envelope_id', health, 'planned_usd_cents', 4000, 'funding_note', 'Quincena', 'action_note', ''),
      jsonb_build_object('envelope_id', digital, 'planned_usd_cents', 2000, 'funding_note', 'Quincena', 'action_note', 'Cambiar a dólares'));
    perform public.save_month(month_start,
      jsonb_build_array(
        jsonb_build_object('id', income_one, 'name', 'Primera quincena', 'emoji', '💵', 'expected_usd_cents', 30000),
        jsonb_build_object('id', income_two, 'name', 'Segunda quincena', 'emoji', '💵', 'expected_usd_cents', 30000)),
      plan);

    -- Los cobros, en Banco Uno, repartidos como el plan. El del mes en curso, solo si ya
    -- llegó su día.
    if month_start + 14 <= today then
      perform public.save_receipt(gen_random_uuid(), income_one, month_start + 14, 'Primera quincena',
        (select jsonb_agg(jsonb_build_object(
            'account_id', bank_one, 'envelope_id', line ->> 'envelope_id',
            'amount_cents', round((line ->> 'planned_usd_cents')::bigint / 2 * rate),
            'usd_value_cents', (line ->> 'planned_usd_cents')::bigint / 2))
         from jsonb_array_elements(plan) line));
    end if;
    if month_end <= today then
      perform public.save_receipt(gen_random_uuid(), income_two, month_end, 'Segunda quincena',
        (select jsonb_agg(jsonb_build_object(
            'account_id', bank_one, 'envelope_id', line ->> 'envelope_id',
            'amount_cents', round((line ->> 'planned_usd_cents')::bigint / 2 * rate),
            'usd_value_cents', (line ->> 'planned_usd_cents')::bigint / 2))
         from jsonb_array_elements(plan) line));
    end if;

    -- Los gastos del mes, en Bs: unos veinte, cada uno con la comisión del banco (el
    -- 0,3 %, mínimo Bs 14) en dos de cada tres.
    for n in 1..20 loop
      on_day := month_start + (random() * (month_end - month_start))::int;
      exit when on_day > today;
      -- Más en lo que más presupuesto tiene, para que los sobres casi siempre alcancen.
      envelope := (array[food, food, food, food, home, home, transport, outings, health])[1 + floor(random() * 9)::int];
      concepts := case envelope
        when food then array['Mercado', 'Panadería', 'Verduras', 'Carne']
        when home then array['Productos de limpieza', 'Bombillos', 'Gas']
        when transport then array['Gasolina', 'Pasaje', 'Estacionamiento']
        when outings then array['Cine', 'Helados', 'Cena']
        else array['Farmacia', 'Consulta']
      end;
      usd := 300 + floor(random() * 2000)::bigint;
      ves := round(usd * rate);
      fee := greatest(round(ves * 0.003), 1400);
      perform public.save_operation(gen_random_uuid(), 'expense', on_day,
        concepts[1 + floor(random() * array_length(concepts, 1))::int],
        jsonb_build_array(jsonb_build_object('account_id', bank_one, 'envelope_id', envelope, 'amount_cents', -ves))
        || case when random() < 0.66
             then jsonb_build_array(jsonb_build_object('account_id', bank_one, 'envelope_id', envelope,
                    'amount_cents', -fee, 'is_fee', true, 'description', 'Comisión'))
             else '[]'::jsonb end);
    end loop;

    -- Un préstamo entre sobres y una compra de dólares, a una tasa algo peor que la de los
    -- cobros.
    if month_start + 20 <= today then
      perform public.save_operation(gen_random_uuid(), 'envelope_transfer', month_start + 20,
        'De Ahorro a Salidas', jsonb_build_array(
          jsonb_build_object('account_id', bank_one, 'envelope_id', savings, 'amount_cents', -round(1500 * rate)),
          jsonb_build_object('account_id', bank_one, 'envelope_id', outings, 'amount_cents', round(1500 * rate))));
      perform public.save_operation(gen_random_uuid(), 'exchange', month_start + 16,
        'Cambiar a dólares', jsonb_build_array(
          jsonb_build_object('account_id', bank_one, 'envelope_id', savings, 'amount_cents', -round(8000 * rate * 1.08)),
          jsonb_build_object('account_id', wallet, 'envelope_id', savings, 'amount_cents', 8000)));
      perform public.save_operation(gen_random_uuid(), 'exchange', month_start + 16,
        'Cambiar a dólares', jsonb_build_array(
          jsonb_build_object('account_id', bank_one, 'envelope_id', digital, 'amount_cents', -round(1800 * rate * 1.08)),
          jsonb_build_object('account_id', wallet, 'envelope_id', digital, 'amount_cents', 1800)));
    end if;

    -- Un mercado con la tarjeta de comida, que llega en dinero de otros.
    if month_start + 5 <= today then
      perform public.save_operation(gen_random_uuid(), 'income', month_start + 2, 'Tarjeta de comida',
        jsonb_build_array(jsonb_build_object('account_id', food_card, 'envelope_id', food, 'amount_cents', round(4000 * rate))));
      perform public.save_operation(gen_random_uuid(), 'expense', month_start + 5, 'Mercado con la tarjeta',
        jsonb_build_array(jsonb_build_object('account_id', food_card, 'envelope_id', food, 'amount_cents', -round(3800 * rate))));
    end if;
  end loop;

  -- Los servicios: dos en dólares, desde la billetera, y dos en Bs con precio en dólares.
  perform public.save_service(streaming, 'Streaming', 899, 'USD', 1, 22,
    (current_month - interval '11 months')::date, wallet, digital, null);
  perform public.save_service(music, 'Música', 599, 'USD', 1, 10,
    (current_month - interval '11 months')::date, wallet, digital, null);
  perform public.save_service(internet, 'Internet de la casa', 2500, 'USD', 1, 11,
    (current_month - interval '11 months')::date, bank_two, home, null);
  perform public.save_service(phone, 'Plan del teléfono', 600, 'USD', 1, 17,
    (current_month - interval '11 months')::date, bank_two, home, null);

  for i in 0..11 loop
    month_start := (current_month - make_interval(months => 11 - i))::date;
    rate := 450 + i * 50;
    -- Para pagar en Bs, primero pasa dinero de Banco Uno a Banco Dos.
    if month_start + 9 <= today then
      perform public.save_operation(gen_random_uuid(), 'account_transfer', month_start + 9,
        'A Banco Dos para los servicios', jsonb_build_array(
          jsonb_build_object('account_id', bank_one, 'envelope_id', home, 'amount_cents', -round(3100 * rate)),
          jsonb_build_object('account_id', bank_two, 'envelope_id', home, 'amount_cents', round(3100 * rate))));
    end if;
    if month_start + 21 <= today then
      perform public.pay_service(streaming, month_start, gen_random_uuid(), month_start + 21, 'Streaming',
        jsonb_build_array(jsonb_build_object('account_id', wallet, 'envelope_id', digital, 'amount_cents', -899)));
    end if;
    if month_start + 9 <= today then
      perform public.pay_service(music, month_start, gen_random_uuid(), month_start + 9, 'Música',
        jsonb_build_array(jsonb_build_object('account_id', wallet, 'envelope_id', digital, 'amount_cents', -599)));
    end if;
    if month_start + 10 <= today then
      perform public.pay_service(internet, month_start, gen_random_uuid(), month_start + 10, 'Pago del internet',
        jsonb_build_array(jsonb_build_object('account_id', bank_two, 'envelope_id', home, 'amount_cents', -round(2500 * rate))));
    end if;
    if month_start + 16 <= today then
      perform public.pay_service(phone, month_start, gen_random_uuid(), month_start + 16, 'Plan del teléfono',
        jsonb_build_array(jsonb_build_object('account_id', bank_two, 'envelope_id', home, 'amount_cents', -round(600 * rate))));
    end if;
  end loop;

  -- Una compra en seis cuotas de $25, cada 14 días desde hace dos meses: las vencidas,
  -- pagadas, y la última de ellas en dos partes.
  for n in 0..5 loop
    tv_ids := tv_ids || gen_random_uuid();
  end loop;
  perform public.save_debts((
    select jsonb_agg(jsonb_build_object(
      'id', tv_ids[k + 1], 'direction', 'payable', 'description', 'Cuotas del televisor',
      'amount_cents', 2500, 'currency', 'USD', 'due_on', (current_month - interval '2 months')::date + k * 14 + 9,
      'group_id', tv_group))
    from generate_series(0, 5) k));
  for n in 0..5 loop
    on_day := (current_month - interval '2 months')::date + n * 14 + 9;
    exit when on_day > today;
    rate := 1000;
    if on_day + 14 > today then
      -- La última que venció, en dos partes: $10 ahora, y el resto queda por pagar.
      perform public.pay_debt(tv_ids[n + 1], gen_random_uuid(), on_day, 'Cuotas del televisor, una parte',
        jsonb_build_array(jsonb_build_object('account_id', bank_one, 'envelope_id', home, 'amount_cents', -round(1000 * rate))),
        1000);
    else
      perform public.pay_debt(tv_ids[n + 1], gen_random_uuid(), on_day, 'Cuotas del televisor',
        jsonb_build_array(jsonb_build_object('account_id', bank_one, 'envelope_id', home, 'amount_cents', -round(2500 * rate))));
    end if;
  end loop;
  perform public.save_debts(jsonb_build_array(
    jsonb_build_object('id', gen_random_uuid(), 'direction', 'payable', 'description', 'Devolverle al vecino',
      'amount_cents', 4000, 'currency', 'USD', 'due_on', today + 12),
    jsonb_build_object('id', gen_random_uuid(), 'direction', 'receivable', 'description', 'Lo que presté para el viaje',
      'amount_cents', 3000, 'currency', 'USD')));

  -- Una meta: $1.500 en Ahorro, para dentro de seis meses.
  perform public.save_envelope_goal(savings, 150000, 'USD', (current_month + interval '6 months')::date);
end;
$$;

commit;
