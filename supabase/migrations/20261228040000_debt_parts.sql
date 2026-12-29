-- M19: una cuota pagada en partes, como un cobro (R18). Cada parte es un gasto que dice
-- cuánto de la cuota cubre, en la moneda de la cuota; la que completa lo que falta la deja
-- pagada como siempre (R17), con ese gasto. Mientras no, la cuota va a medias, y lo que se
-- debe es lo que falta. Lo que falta se calcula; no se guarda (R2).

create table public.debt_parts (
  operation_id uuid primary key references public.operations (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  covers_cents bigint not null check (covers_cents > 0),
  created_at timestamptz not null default now()
);

create index debt_parts_debt on public.debt_parts (debt_id);

alter table public.debt_parts enable row level security;
revoke all on public.debt_parts from anon, authenticated;
grant select on public.debt_parts to authenticated;

create policy "household members can read debt parts"
  on public.debt_parts for select to authenticated
  using ((select public.is_household_member()));

-- Lo pendiente: de cada deuda sin pagar, lo que falta después de sus partes.
create or replace view public.debt_totals
with (security_invoker = true)
as
select d.direction, d.currency, sum(d.amount_cents - coalesce(p.covered, 0))::bigint as total_cents
from public.debts d
left join (
  select debt_id, sum(covers_cents) as covered from public.debt_parts group by debt_id
) p on p.debt_id = d.id
where not d.is_paid
group by d.direction, d.currency;

-- Pagar una deuda, entera o una parte. Sin `part_cents`, o si con él se llega a lo que
-- falta, la deja pagada con este gasto, como antes. Con menos, es una parte. Guardar otra
-- vez con el mismo gasto lo corrige: un reintento no falla.
drop function public.pay_debt(uuid, uuid, date, text, jsonb);

create function public.pay_debt(
  target_debt uuid,
  op_id uuid,
  op_date date,
  op_description text,
  op_entries jsonb,
  part_cents bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_debt public.debts;
  covered bigint;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden pagar deudas'
      using errcode = 'insufficient_privilege';
  end if;

  select * into current_debt from public.debts d where d.id = target_debt for update;
  if not found then
    raise exception 'Esa deuda ya no existe' using errcode = 'check_violation';
  end if;
  if current_debt.direction <> 'payable' then
    raise exception 'Solo se paga lo que se debe' using errcode = 'check_violation';
  end if;
  if current_debt.paid_on is not null
    and current_debt.paid_operation_id is distinct from op_id then
    raise exception 'Esa deuda ya está pagada' using errcode = 'check_violation';
  end if;
  if part_cents is not null and part_cents <= 0 then
    raise exception 'Lo que cubre el pago tiene que ser más que cero'
      using errcode = 'check_violation';
  end if;

  -- Lo que ya cubren las otras partes.
  select coalesce(sum(p.covers_cents), 0) into covered
  from public.debt_parts p
  where p.debt_id = target_debt and p.operation_id <> op_id;

  perform public.save_operation(op_id, 'expense', op_date, op_description, op_entries);

  if part_cents is null or covered + part_cents >= current_debt.amount_cents then
    delete from public.debt_parts p where p.operation_id = op_id;
    update public.debts d
    set paid_on = op_date, paid_operation_id = op_id
    where d.id = target_debt;
  else
    insert into public.debt_parts (operation_id, debt_id, covers_cents)
    values (op_id, target_debt, part_cents)
    on conflict (operation_id) do update
    set debt_id = excluded.debt_id, covers_cents = excluded.covers_cents;
    -- Si este gasto la completaba (un reintento con menos), ya no la completa.
    update public.debts d
    set paid_on = null, paid_operation_id = null
    where d.id = target_debt and d.paid_operation_id = op_id;
  end if;
  return op_id;
end;
$$;

revoke execute on function public.pay_debt(uuid, uuid, date, text, jsonb, bigint) from public, anon;
grant execute on function public.pay_debt(uuid, uuid, date, text, jsonb, bigint) to authenticated;

-- Borrar un gasto devuelve también la parte de cuota que cubría, para deshacerlo. Es la de
-- M13 con eso añadido.
create or replace function public.delete_operation(op_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_author uuid;
  existing_kind text;
  snapshot jsonb;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden borrar'
      using errcode = 'insufficient_privilege';
  end if;

  select o.created_by, o.kind into existing_author, existing_kind
  from public.operations o
  where o.id = op_id
  for update;

  if not found then
    return null;
  end if;
  if existing_author is null and not public.after_cutover() then
    raise exception 'Lo importado del Excel no se borra hasta el corte'
      using errcode = 'insufficient_privilege';
  end if;
  if existing_kind = 'adjustment' then
    raise exception 'Los ajustes del arrastre no se borran' using errcode = 'check_violation';
  end if;

  select jsonb_build_object(
    'operation', to_jsonb(o),
    'entries', (
      select jsonb_agg(to_jsonb(e) order by e.position)
      from public.entries e
      where e.operation_id = o.id
    ),
    'paid_debt_id', (select d.id from public.debts d where d.paid_operation_id = o.id),
    'debt_part', (select to_jsonb(p) from public.debt_parts p where p.operation_id = o.id)
  ) into snapshot
  from public.operations o
  where o.id = op_id;

  delete from public.operations o where o.id = op_id;
  return snapshot;
end;
$$;

-- Deshacer el borrado de un gasto devuelve la parte de cuota que cubría. Es la de M18 con
-- eso añadido.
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

  -- Y la parte de una cuota que cubría, si la cuota sigue por pagar (M19).
  insert into public.debt_parts (operation_id, debt_id, covers_cents)
  select op.id, d.id, (snapshot -> 'debt_part' ->> 'covers_cents')::bigint
  from public.debts d
  where d.id = (snapshot -> 'debt_part' ->> 'debt_id')::uuid and d.paid_on is null;
end;
$$;
