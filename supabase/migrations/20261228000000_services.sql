-- M18: los servicios y las suscripciones de cada mes. Un servicio se cobra cada mes o cada
-- año, un día fijo, con un precio en una moneda; cada mes que le toca es un cobro, pagado si
-- tiene un gasto enlazado o se marcó pagado sin gasto. Pagar registra el gasto y lo enlaza
-- en un solo paso, y el gasto manda, como con las deudas (R17). Las reglas que se citan son
-- las de docs/DOMINIO.md.

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  -- El precio, en su moneda. Se puede pagar en otra: lo pagado sale del gasto.
  price_cents bigint not null check (price_cents > 0),
  currency text not null check (currency in ('VES', 'USD')),
  -- Cada mes (1) o cada año (12).
  every_months smallint not null default 1 check (every_months in (1, 12)),
  -- El día del cobro; en un mes más corto, el último del mes.
  charge_day smallint not null check (charge_day between 1 and 31),
  -- El mes del primer cobro, en su día 1. Con `every_months` dice qué meses le tocan.
  first_month date not null check (extract(day from first_month) = 1),
  -- Dado de baja ese día: desde él no se esperan más cobros. Null mientras está activo.
  ended_on date,
  -- Dónde se paga, de partida. «Pagar» propone el sitio de la última vez (service_summary).
  account_id uuid references public.accounts (id) on delete set null,
  envelope_id uuid references public.envelopes (id) on delete set null,
  -- Si el dinero lo pone otra persona, quién: para pedírselo antes del cobro.
  funded_by text check (funded_by is null or length(trim(funded_by)) between 1 and 60),
  created_at timestamptz not null default now(),
  created_by uuid references public.household_members (user_id)
);

-- El gasto que paga un mes de un servicio. Va en el propio gasto, como el cobro de un
-- ingreso: borrarlo devuelve el mes a pendiente sin nada más, y corregir su fecha cambia el
-- día del pago. Un servicio con pagos no se borra (R20): se da de baja.
alter table public.operations
  add column service_id uuid references public.services (id) on delete restrict,
  add column service_month date,
  add constraint operations_service_link
    check ((service_id is null) = (service_month is null)),
  add constraint operations_service_month_first_day
    check (service_month is null or extract(day from service_month) = 1),
  add constraint operations_service_is_expense
    check (service_id is null or kind = 'expense');

create unique index operations_single_payment_per_service_month
  on public.operations (service_id, service_month)
  where service_id is not null;

-- Un mes pagado sin gasto: por otro medio, o lo que ya se pagó antes de llevarlo aquí.
create table public.service_marks (
  service_id uuid not null references public.services (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  paid_on date not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.household_members (user_id),
  primary key (service_id, month)
);

alter table public.services enable row level security;
alter table public.service_marks enable row level security;

revoke all on public.services, public.service_marks from anon, authenticated;
grant select on public.services, public.service_marks to authenticated;

create policy "household members can read services"
  on public.services for select to authenticated
  using ((select public.is_household_member()));

create policy "household members can read service marks"
  on public.service_marks for select to authenticated
  using ((select public.is_household_member()));

-- ---------------------------------------------------------------------------
-- Lo que se calcula
-- ---------------------------------------------------------------------------

-- Cada servicio con lo de su último pago con gasto: dónde se pagó (la cuenta y el sobre de
-- su asiento más grande, sin comisiones) y cuánto, en la moneda de esa cuenta. «Pagar» lo
-- propone, y los avisos miran ese sitio.
create view public.service_summary
with (security_invoker = true)
as
select
  s.id,
  s.name,
  s.price_cents,
  s.currency,
  s.every_months,
  s.charge_day,
  s.first_month,
  s.ended_on,
  s.account_id,
  s.envelope_id,
  s.funded_by,
  s.created_at,
  last_payment.operation_id as last_operation_id,
  last_payment.occurred_on as last_paid_on,
  last_payment.account_id as last_account_id,
  last_payment.envelope_id as last_envelope_id,
  last_payment.currency as last_paid_currency,
  last_payment.paid_cents as last_paid_cents
from public.services s
left join lateral (
  select
    o.id as operation_id,
    o.occurred_on,
    main.account_id,
    main.envelope_id,
    a.currency,
    (
      select (-sum(e.amount_cents))::bigint
      from public.entries e
      join public.accounts ea on ea.id = e.account_id
      where e.operation_id = o.id and not e.is_fee and ea.currency = a.currency
    ) as paid_cents
  from public.operations o
  cross join lateral (
    select e.account_id, e.envelope_id
    from public.entries e
    where e.operation_id = o.id and not e.is_fee
    order by e.amount_cents, e.position
    limit 1
  ) main
  join public.accounts a on a.id = main.account_id
  where o.service_id = s.id
  order by o.service_month desc, o.occurred_on desc
  limit 1
) last_payment on true;

revoke all on public.service_summary from anon, authenticated;
grant select on public.service_summary to authenticated;

-- Los cobros de un mes: cada servicio al que le toca, el día y, si está pagado, cómo. Le
-- toca si el mes es el primero o uno de su ritmo después, y no se dio de baja antes del
-- día del cobro; uno pagado sale siempre.
create function public.service_month(target_month date)
returns table (
  service_id uuid,
  month date,
  due_on date,
  operation_id uuid,
  paid_on date,
  marked boolean,
  paid_cents bigint,
  paid_currency text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with target as (
    select date_trunc('month', target_month)::date as month_start
  ),
  scheduled as (
    select
      s.*,
      t.month_start,
      (t.month_start + least(
        s.charge_day::int,
        extract(day from (t.month_start + interval '1 month' - interval '1 day'))::int
      ) - 1)::date as due_day,
      (
        (extract(year from t.month_start) - extract(year from s.first_month)) * 12
        + extract(month from t.month_start) - extract(month from s.first_month)
      )::int as months_since_first
    from public.services s
    cross join target t
  )
  select
    s.id,
    s.month_start,
    s.due_day,
    o.id,
    coalesce(o.occurred_on, k.paid_on),
    k.service_id is not null,
    paid.cents,
    paid.currency
  from scheduled s
  left join public.operations o on o.service_id = s.id and o.service_month = s.month_start
  left join public.service_marks k on k.service_id = s.id and k.month = s.month_start
  left join lateral (
    select (-sum(e.amount_cents))::bigint as cents, a.currency
    from public.entries e
    join public.accounts a on a.id = e.account_id
    where e.operation_id = o.id and not e.is_fee
    group by a.currency
    order by 1 desc
    limit 1
  ) paid on true
  where s.months_since_first >= 0
    and s.months_since_first % s.every_months = 0
    and (o.id is not null or k.service_id is not null or s.ended_on is null or s.due_day < s.ended_on)
  order by s.due_day, s.name;
$$;

revoke execute on function public.service_month(date) from public, anon;
grant execute on function public.service_month(date) to authenticated;

-- ---------------------------------------------------------------------------
-- Escribir
-- ---------------------------------------------------------------------------

-- Crea un servicio o corrige uno: todo menos la baja, que tiene su función.
create function public.save_service(
  service_id uuid,
  service_name text,
  service_price_cents bigint,
  service_currency text,
  service_every_months integer,
  service_charge_day integer,
  service_first_month date,
  service_account_id uuid default null,
  service_envelope_id uuid default null,
  service_funded_by text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden guardar servicios'
      using errcode = 'insufficient_privilege';
  end if;

  insert into public.services as s (
    id, name, price_cents, currency, every_months, charge_day, first_month, account_id,
    envelope_id, funded_by, created_by
  )
  values (
    service_id, trim(service_name), service_price_cents, service_currency,
    service_every_months, service_charge_day, date_trunc('month', service_first_month)::date,
    service_account_id, service_envelope_id, nullif(trim(service_funded_by), ''), auth.uid()
  )
  on conflict (id) do update
  set name = excluded.name,
      price_cents = excluded.price_cents,
      currency = excluded.currency,
      every_months = excluded.every_months,
      charge_day = excluded.charge_day,
      first_month = excluded.first_month,
      account_id = excluded.account_id,
      envelope_id = excluded.envelope_id,
      funded_by = excluded.funded_by;
  return service_id;
end;
$$;

revoke execute on function public.save_service(uuid, text, bigint, text, integer, integer, date, uuid, uuid, text) from public, anon;
grant execute on function public.save_service(uuid, text, bigint, text, integer, integer, date, uuid, uuid, text) to authenticated;

-- Da de baja un servicio desde un día, o lo reactiva con null. Lo pagado no se toca.
create function public.set_service_ended(service_id uuid, ended date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden dar de baja servicios'
      using errcode = 'insufficient_privilege';
  end if;
  update public.services s set ended_on = ended where s.id = service_id;
  if not found then
    raise exception 'Ese servicio ya no existe' using errcode = 'check_violation';
  end if;
end;
$$;

revoke execute on function public.set_service_ended(uuid, date) from public, anon;
grant execute on function public.set_service_ended(uuid, date) to authenticated;

-- Borra un servicio que nunca se pagó, y lo devuelve para poder deshacerlo. Con pagos tiene
-- historia: se da de baja (R20).
create function public.delete_service(service_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  snapshot jsonb;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden borrar servicios'
      using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from public.operations o where o.service_id = delete_service.service_id)
    or exists (select 1 from public.service_marks k where k.service_id = delete_service.service_id)
  then
    raise exception 'Ese servicio tiene pagos: se da de baja en vez de borrarse'
      using errcode = 'check_violation';
  end if;

  select to_jsonb(s) into snapshot from public.services s where s.id = service_id;
  delete from public.services s where s.id = service_id;
  return snapshot;
end;
$$;

revoke execute on function public.delete_service(uuid) from public, anon;
grant execute on function public.delete_service(uuid) to authenticated;

-- El «Deshacer» de borrar un servicio.
create function public.restore_service(snapshot jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden deshacer'
      using errcode = 'insufficient_privilege';
  end if;
  insert into public.services
  select * from jsonb_populate_record(null::public.services, snapshot)
  on conflict (id) do nothing;
end;
$$;

revoke execute on function public.restore_service(jsonb) from public, anon;
grant execute on function public.restore_service(jsonb) to authenticated;

-- Paga un mes de un servicio: registra el gasto y lo enlaza en una transacción. Guardar otra
-- vez con el mismo gasto lo corrige: un reintento no falla. Si ese mes estaba marcado
-- pagado sin gasto, el gasto lo sustituye.
create function public.pay_service(
  target_service uuid,
  target_month date,
  op_id uuid,
  op_date date,
  op_description text,
  op_entries jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  month_start date := date_trunc('month', target_month)::date;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden pagar servicios'
      using errcode = 'insufficient_privilege';
  end if;

  perform 1 from public.services s where s.id = target_service for update;
  if not found then
    raise exception 'Ese servicio ya no existe' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from public.operations o
    where o.service_id = target_service and o.service_month = month_start and o.id <> op_id
  ) then
    raise exception 'Ese mes del servicio ya está pagado' using errcode = 'check_violation';
  end if;

  perform public.save_operation(op_id, 'expense', op_date, op_description, op_entries);

  update public.operations o
  set service_id = target_service, service_month = month_start
  where o.id = op_id;
  delete from public.service_marks k
  where k.service_id = target_service and k.month = month_start;
  return op_id;
end;
$$;

revoke execute on function public.pay_service(uuid, date, uuid, date, text, jsonb) from public, anon;
grant execute on function public.pay_service(uuid, date, uuid, date, text, jsonb) to authenticated;

-- Marca un mes pagado sin gasto, o lo desmarca. Uno pagado con un gasto se deshace borrando
-- el gasto.
create function public.set_service_paid(
  target_service uuid,
  target_month date,
  paid boolean,
  paid_day date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  month_start date := date_trunc('month', target_month)::date;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden marcar servicios'
      using errcode = 'insufficient_privilege';
  end if;
  if exists (
    select 1 from public.operations o
    where o.service_id = target_service and o.service_month = month_start
  ) then
    raise exception 'Ese mes se pagó con un gasto: se borra el gasto para deshacerlo'
      using errcode = 'check_violation';
  end if;

  if not paid then
    delete from public.service_marks k
    where k.service_id = target_service and k.month = month_start;
    return;
  end if;
  insert into public.service_marks (service_id, month, paid_on, created_by)
  values (
    target_service, month_start,
    coalesce(paid_day, (now() at time zone 'America/Caracas')::date), auth.uid()
  )
  on conflict (service_id, month) do update set paid_on = excluded.paid_on;
end;
$$;

revoke execute on function public.set_service_paid(uuid, date, boolean, date) from public, anon;
grant execute on function public.set_service_paid(uuid, date, boolean, date) to authenticated;

-- Deshacer el borrado de un gasto lo devuelve con el mes del servicio que pagaba, si nadie
-- lo pagó ni lo marcó entre tanto. Es la de M16 con eso añadido.
create or replace function public.restore_operation(snapshot jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  op public.operations;
  keeps_service boolean;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden deshacer'
      using errcode = 'insufficient_privilege';
  end if;

  op := jsonb_populate_record(null::public.operations, snapshot -> 'operation');
  if op.id is null then
    raise exception 'No hay nada que deshacer' using errcode = 'check_violation';
  end if;
  if op.created_by is null and not public.after_cutover() then
    raise exception 'Lo importado del Excel no se restaura: hasta el corte vive allí'
      using errcode = 'insufficient_privilege';
  end if;
  -- Lo mismo que se puede registrar: todo menos los ajustes.
  if op.kind not in ('expense', 'income', 'envelope_transfer', 'account_transfer', 'exchange') then
    raise exception 'Solo se restauran los movimientos registrados en la app'
      using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.operations o where o.id = op.id) then
    return;
  end if;

  keeps_service := op.service_id is not null
    and exists (select 1 from public.services s where s.id = op.service_id)
    and not exists (
      select 1 from public.operations o
      where o.service_id = op.service_id and o.service_month = op.service_month
    )
    and not exists (
      select 1 from public.service_marks k
      where k.service_id = op.service_id and k.month = op.service_month
    );

  insert into public.operations (
    id, kind, occurred_on, date_approximate, description, income_id, created_by, created_at,
    updated_by, service_id, service_month
  )
  values (
    op.id, op.kind, op.occurred_on, op.date_approximate, op.description, op.income_id,
    op.created_by, op.created_at, op.updated_by,
    case when keeps_service then op.service_id end,
    case when keeps_service then op.service_month end
  );

  -- Con su posición de antes: es la que la ponía en su sitio del día (R14).
  insert into public.entries (
    id, operation_id, account_id, envelope_id, amount_cents, is_fee, description,
    usd_value_cents, position
  )
  select e.id, op.id, e.account_id, e.envelope_id, e.amount_cents, e.is_fee, e.description,
    e.usd_value_cents, e.position
  from jsonb_populate_recordset(null::public.entries, snapshot -> 'entries') e;

  perform public.assert_operation_shape(op.id);
  perform public.assert_receipt_shape(op.id);

  -- La deuda que pagaba vuelve a estar pagada con él, si nadie la pagó entre tanto.
  update public.debts d
  set paid_on = op.occurred_on, paid_operation_id = op.id
  where d.id = (snapshot ->> 'paid_debt_id')::uuid and d.paid_on is null;
end;
$$;

-- Vaciar la base para recargarla (solo antes del corte, y en las pruebas) se lleva también
-- los servicios. Es la de M12 con eso añadido.
create or replace function public.reset_imported_data(include_app_data boolean default false)
returns void
language plpgsql
set search_path = ''
as $$
begin
  -- Desde el corte, lo registrado en la app no está en ningún Excel: recargar lo borraría
  -- todo, y no se puede ni pidiéndolo.
  if public.after_cutover() then
    raise exception 'La base es la fuente desde el corte (%): ya no se recarga desde los Excels',
      (select c.cut_on from public.cutover c)
      using errcode = 'P0001';
  end if;
  if not include_app_data and (
    exists (select 1 from public.operations where created_by is not null or updated_by is not null)
    or exists (select 1 from public.debts where created_by is not null)
    or exists (select 1 from public.services)
    or exists (
      select 1 from public.expected_incomes
      where created_by is not null or updated_by is not null
    )
    or exists (
      select 1 from public.budget_lines
      where created_by is not null or updated_by is not null
    )
    or exists (
      select 1 from public.envelopes where created_by is not null or updated_by is not null
    )
    or exists (
      select 1 from public.accounts where created_by is not null or updated_by is not null
    )
  ) then
    raise exception 'Hay datos escritos desde la app (movimientos, deudas, servicios, presupuesto, sobres o cuentas): recargar desde los Excels los borraría'
      using errcode = 'P0001',
            hint = 'Si de verdad hay que recargar, se pide expresamente con include_app_data.';
  end if;

  -- Las operaciones primero: sus asientos se van con ellas en cascada, y así la
  -- comprobación de forma (R5) nunca ve una operación sin asientos, ni siquiera con
  -- las restricciones inmediatas. Lo demás, de hijos a padres.
  delete from public.operations;
  delete from public.expected_incomes;
  delete from public.budget_lines;
  delete from public.debts;
  delete from public.services;
  delete from public.envelopes;
  delete from public.accounts;
end;
$$;
