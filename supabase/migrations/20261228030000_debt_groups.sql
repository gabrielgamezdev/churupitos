-- M19: las cuotas de una compra, juntas. «Agregar en cuotas» les pone el mismo grupo, y
-- de él sale «3 de 6» y cuánto falta de la compra: el número es su orden por fecha dentro
-- del grupo, y no se guarda. Una deuda suelta no tiene grupo.
alter table public.debts add column group_id uuid;

create index debts_group on public.debts (group_id) where group_id is not null;

-- Guardar deudas, con su grupo si vienen de unas cuotas. Al corregir una sola, que llega
-- sin grupo, conserva el que tenía.
create or replace function public.save_debts(debt_rows jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_position smallint;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden agregar deudas'
      using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(debt_rows) is distinct from 'array' or jsonb_array_length(debt_rows) = 0 then
    raise exception 'No hay ninguna deuda que guardar'
      using errcode = 'check_violation';
  end if;

  select coalesce(max(d.position), 0) into next_position from public.debts d;

  insert into public.debts as d
    (id, direction, description, amount_cents, currency, due_on, position, created_by, group_id)
  select
    (row_data ->> 'id')::uuid,
    row_data ->> 'direction',
    btrim(row_data ->> 'description'),
    (row_data ->> 'amount_cents')::bigint,
    row_data ->> 'currency',
    (row_data ->> 'due_on')::date,
    next_position + n,
    (select auth.uid()),
    (row_data ->> 'group_id')::uuid
  from jsonb_array_elements(debt_rows) with ordinality as r (row_data, n)
  on conflict (id) do update
  set direction = excluded.direction,
      description = excluded.description,
      amount_cents = excluded.amount_cents,
      currency = excluded.currency,
      due_on = excluded.due_on,
      group_id = coalesce(excluded.group_id, d.group_id);
end;
$$;

-- Deshacer el borrado de una deuda la devuelve también a su grupo. Es la de M13 con eso
-- añadido.
create or replace function public.restore_debt(snapshot jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  debt public.debts;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden deshacer'
      using errcode = 'insufficient_privilege';
  end if;

  debt := jsonb_populate_record(null::public.debts, snapshot);
  if debt.id is null then
    raise exception 'No hay nada que deshacer' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.debts d where d.id = debt.id) then
    return;
  end if;

  insert into public.debts (
    id, direction, description, amount_cents, currency, due_on, position, created_at,
    paid_on, created_by, paid_operation_id, group_id
  )
  values (
    debt.id, debt.direction, debt.description, debt.amount_cents, debt.currency,
    debt.due_on, debt.position, debt.created_at, debt.paid_on, debt.created_by,
    (select o.id from public.operations o where o.id = debt.paid_operation_id),
    debt.group_id
  );
end;
$$;
