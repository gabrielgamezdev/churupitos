-- M16: un ingreso esperado se cobra en una o varias partes. Cada parte es un cobro, con su
-- cuenta, su fecha y su tasa (R8), y el ingreso está cobrado cuando lo reconocido en dólares
-- de sus cobros llega a lo esperado (R18). Las reglas que se citan son las de
-- docs/DOMINIO.md.

-- Ya no hay un solo cobro por ingreso; el índice sigue para buscar los cobros de cada uno.
drop index public.operations_single_receipt_per_income;
create index operations_income_id_idx on public.operations (income_id)
  where income_id is not null;

-- ---------------------------------------------------------------------------
-- Los cobros de cada ingreso, y el resumen de cada ingreso
-- ---------------------------------------------------------------------------

-- Un cobro por fila: cuándo, en qué cuenta, cuánto en su moneda y cuánto en dólares, sin las
-- comisiones. La tasa sale de los dos importes (R8).
create view public.income_receipts
with (security_invoker = true)
as
select
  o.id as operation_id,
  o.income_id as expected_income_id,
  i.month_start,
  o.occurred_on as received_on,
  o.created_at,
  e.account_id,
  a.currency,
  sum(e.amount_cents)::bigint as received_cents,
  sum(case when a.currency = 'USD' then e.amount_cents else e.usd_value_cents end)::bigint
    as received_usd_cents
from public.operations o
join public.expected_incomes i on i.id = o.income_id
join public.entries e on e.operation_id = o.id and not e.is_fee
join public.accounts a on a.id = e.account_id
group by o.id, o.income_id, i.month_start, o.occurred_on, o.created_at, e.account_id, a.currency;

-- El resumen de cada ingreso, una fila por ingreso. Las columnas de antes (de `operation_id`
-- a `is_received`) son las de su último cobro: así la versión de la app publicada antes de
-- M16 sigue funcionando hasta que cada teléfono se actualice. Lo de M16 va al final: cuántos
-- cobros tiene, lo que suman en dólares y si ya llegan a lo esperado.
drop view public.budget_checks;
drop view public.expected_income_summary;

create view public.expected_income_summary
with (security_invoker = true)
as
select
  i.id as expected_income_id,
  i.month_start,
  i.position,
  i.name,
  i.expected_usd_cents,
  last.operation_id,
  last.received_on,
  last.account_id,
  last.currency,
  last.received_cents,
  last.received_usd_cents,
  last.operation_id is not null as is_received,
  i.emoji,
  coalesce(total.receipt_count, 0)::int as receipt_count,
  coalesce(total.received_usd_cents, 0)::bigint as received_total_usd_cents,
  coalesce(total.received_usd_cents, 0) >= i.expected_usd_cents as is_fully_received
from public.expected_incomes i
left join lateral (
  select r.* from public.income_receipts r
  where r.expected_income_id = i.id
  order by r.received_on desc, r.created_at desc
  limit 1
) last on true
left join (
  select r.expected_income_id, count(*) as receipt_count, sum(r.received_usd_cents) as received_usd_cents
  from public.income_receipts r
  group by r.expected_income_id
) total on total.expected_income_id = i.id;

-- R12 (a) y (b), como antes; los Bs cobrados suman ya todos los cobros de cada ingreso.
create view public.budget_checks
with (security_invoker = true)
as
with months as (
  select month_start from public.expected_incomes
  union
  select month_start from public.budget_lines
)
select
  m.month_start,
  coalesce((
    select sum(i.expected_usd_cents) from public.expected_incomes i
    where i.month_start = m.month_start
  ), 0)::bigint as expected_usd_cents,
  coalesce((
    select sum(b.planned_usd_cents) from public.budget_lines b
    where b.month_start = m.month_start
  ), 0)::bigint as planned_usd_cents,
  coalesce((
    select sum(r.received_cents) from public.income_receipts r
    where r.month_start = m.month_start and r.currency = 'VES'
  ), 0)::bigint as received_ves_cents,
  coalesce((
    select sum(s.allocated_ves_cents) from public.budget_summary s
    where s.month_start = m.month_start
  ), 0)::bigint as allocated_ves_cents
from months m;

revoke all on public.income_receipts, public.expected_income_summary, public.budget_checks
  from anon, authenticated;
grant select on public.income_receipts, public.expected_income_summary, public.budget_checks
  to authenticated;

-- ---------------------------------------------------------------------------
-- Cobrar otra parte, y deshacer el cobro de una
-- ---------------------------------------------------------------------------

-- Guarda un cobro: uno nuevo, aunque el ingreso ya tenga otros (M16), o la corrección de uno.
create or replace function public.save_receipt(
  op_id uuid,
  op_income_id uuid,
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
  existing_author uuid;
  existing_income uuid;
  old_positions bigint[];
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden cobrar'
      using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.expected_incomes i where i.id = op_income_id) then
    raise exception 'Ese ingreso esperado no existe' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(op_entries) is distinct from 'array' or jsonb_array_length(op_entries) = 0 then
    raise exception 'Un cobro necesita al menos una línea de reparto'
      using errcode = 'check_violation';
  end if;

  select o.created_by, o.income_id into existing_author, existing_income
  from public.operations o
  where o.id = op_id
  for update;

  if found then
    if existing_author is null and not public.after_cutover() then
      raise exception 'Lo importado del Excel no se corrige hasta el corte'
        using errcode = 'insufficient_privilege';
    end if;
    if existing_income is distinct from op_income_id then
      raise exception 'Ese movimiento no es el cobro de ese ingreso'
        using errcode = 'check_violation';
    end if;
    -- Corregir no lo mueve dentro del día (R14): sus líneas conservan sus posiciones.
    select array_agg(e.position order by e.position) into old_positions
    from public.entries e
    where e.operation_id = op_id;
    delete from public.entries e where e.operation_id = op_id;
    update public.operations o
    set occurred_on = op_date,
        description = coalesce(op_description, ''),
        updated_by = (select auth.uid())
    where o.id = op_id;
  else
    insert into public.operations (id, kind, occurred_on, description, income_id, created_by)
    values (
      op_id, 'income', op_date, coalesce(op_description, ''), op_income_id, (select auth.uid())
    );
  end if;

  insert into public.entries (
    operation_id, account_id, envelope_id, amount_cents, is_fee, description,
    usd_value_cents, position
  )
  select
    op_id,
    (line ->> 'account_id')::uuid,
    (line ->> 'envelope_id')::uuid,
    (line ->> 'amount_cents')::bigint,
    coalesce((line ->> 'is_fee')::boolean, false),
    coalesce(line ->> 'description', ''),
    (line ->> 'usd_value_cents')::bigint,
    coalesce(old_positions[n], nextval(pg_get_serial_sequence('public.entries', 'position')))
  from jsonb_array_elements(op_entries) with ordinality as l (line, n)
  order by n;

  -- La forma ahora y no solo al confirmar: el error llega con la llamada.
  perform public.assert_operation_shape(op_id);
  perform public.assert_receipt_shape(op_id);
  return op_id;
end;
$$;

-- Deshacer el borrado de un movimiento; el cobro de una parte vuelve aunque el ingreso tenga
-- otros (M16).
create or replace function public.restore_operation(snapshot jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  op public.operations;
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

  insert into public.operations (
    id, kind, occurred_on, date_approximate, description, income_id, created_by, created_at,
    updated_by
  )
  values (
    op.id, op.kind, op.occurred_on, op.date_approximate, op.description, op.income_id,
    op.created_by, op.created_at, op.updated_by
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
