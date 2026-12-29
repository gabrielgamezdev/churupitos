-- M20: las sumas de las estadísticas, por mes. Solo se lee, y todo sale de los asientos
-- (R2); las monedas nunca se suman entre sí (R1). Más las metas de ahorro, lo único que se
-- guarda. Las reglas que se citan son las de docs/DOMINIO.md.

-- Lo gastado en cada sobre, por mes y moneda: los gastos, sin sus comisiones.
create function public.monthly_spending(since date)
returns table (month date, envelope_id uuid, currency text, spent_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select date_trunc('month', o.occurred_on)::date, e.envelope_id, a.currency,
    (-sum(e.amount_cents))::bigint
  from public.operations o
  join public.entries e on e.operation_id = o.id
  join public.accounts a on a.id = e.account_id
  where o.kind = 'expense' and not e.is_fee and o.occurred_on >= since
  group by 1, 2, 3;
$$;

-- Las comisiones, por mes, cuenta y moneda: las de cualquier movimiento (R16).
create function public.monthly_fees(since date)
returns table (month date, account_id uuid, currency text, fee_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select date_trunc('month', o.occurred_on)::date, e.account_id, a.currency,
    (-sum(e.amount_cents))::bigint
  from public.operations o
  join public.entries e on e.operation_id = o.id
  join public.accounts a on a.id = e.account_id
  where e.is_fee and o.occurred_on >= since
  group by 1, 2, 3;
$$;

-- Lo que cada sobre dio a otros y lo que recibió de otros, por mes y moneda: los
-- préstamos entre sobres, que son movimientos simples (D7).
create function public.monthly_envelope_moves(since date)
returns table (month date, envelope_id uuid, currency text, given_cents bigint, received_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select date_trunc('month', o.occurred_on)::date, e.envelope_id, a.currency,
    coalesce(-sum(e.amount_cents) filter (where e.amount_cents < 0), 0)::bigint,
    coalesce(sum(e.amount_cents) filter (where e.amount_cents > 0), 0)::bigint
  from public.operations o
  join public.entries e on e.operation_id = o.id
  join public.accounts a on a.id = e.account_id
  where o.kind = 'envelope_transfer' and not e.is_fee and o.occurred_on >= since
  group by 1, 2, 3;
$$;

-- Las tasas de cada mes, de lo que pasó: los cobros en bolívares (los Bs que llegaron y los
-- dólares que se reconocieron, R8) y las compras de dólares (los Bs que salieron y los
-- dólares que entraron). La tasa es el cociente, y lo hace quien lee.
create function public.monthly_rates(since date)
returns table (
  month date,
  received_ves_cents bigint,
  received_usd_cents bigint,
  sold_ves_cents bigint,
  bought_usd_cents bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with received as (
    select date_trunc('month', o.occurred_on)::date as month,
      sum(e.amount_cents) as ves, sum(e.usd_value_cents) as usd
    from public.operations o
    join public.entries e on e.operation_id = o.id
    join public.accounts a on a.id = e.account_id
    where o.kind = 'income' and o.income_id is not null and a.currency = 'VES'
      and not e.is_fee and e.usd_value_cents is not null and o.occurred_on >= since
    group by 1
  ),
  bought as (
    select date_trunc('month', o.occurred_on)::date as month,
      -sum(e.amount_cents) filter (where a.currency = 'VES') as ves,
      sum(e.amount_cents) filter (where a.currency = 'USD') as usd
    from public.operations o
    join public.entries e on e.operation_id = o.id
    join public.accounts a on a.id = e.account_id
    where o.kind = 'exchange' and not e.is_fee and o.occurred_on >= since
      -- Solo las compras de dólares: los bolívares salen.
      and exists (
        select 1 from public.entries ve
        join public.accounts va on va.id = ve.account_id
        where ve.operation_id = o.id and va.currency = 'VES' and ve.amount_cents < 0
      )
    group by 1
  )
  select coalesce(r.month, b.month), coalesce(r.ves, 0)::bigint, coalesce(r.usd, 0)::bigint,
    coalesce(b.ves, 0)::bigint, coalesce(b.usd, 0)::bigint
  from received r
  full join bought b on b.month = r.month;
$$;

revoke execute on function public.monthly_spending(date), public.monthly_fees(date),
  public.monthly_envelope_moves(date), public.monthly_rates(date) from public, anon;
grant execute on function public.monthly_spending(date), public.monthly_fees(date),
  public.monthly_envelope_moves(date), public.monthly_rates(date) to authenticated;

-- ---------------------------------------------------------------------------
-- Las metas de ahorro
-- ---------------------------------------------------------------------------

-- La meta de un sobre: cuánto, en qué moneda y, si se quiere, para qué mes. Lo que lleva es
-- su saldo en esa moneda, y se calcula (R2).
create table public.envelope_goals (
  envelope_id uuid primary key references public.envelopes (id) on delete cascade,
  target_cents bigint not null check (target_cents > 0),
  currency text not null check (currency in ('VES', 'USD')),
  target_month date check (target_month is null or extract(day from target_month) = 1),
  created_at timestamptz not null default now(),
  created_by uuid references public.household_members (user_id)
);

alter table public.envelope_goals enable row level security;
revoke all on public.envelope_goals from anon, authenticated;
grant select on public.envelope_goals to authenticated;

create policy "household members can read envelope goals"
  on public.envelope_goals for select to authenticated
  using ((select public.is_household_member()));

-- Pone o cambia la meta de un sobre.
create function public.save_envelope_goal(
  goal_envelope uuid,
  goal_cents bigint,
  goal_currency text,
  goal_month date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden poner metas'
      using errcode = 'insufficient_privilege';
  end if;
  insert into public.envelope_goals (envelope_id, target_cents, currency, target_month, created_by)
  values (goal_envelope, goal_cents, goal_currency, date_trunc('month', goal_month)::date, auth.uid())
  on conflict (envelope_id) do update
  set target_cents = excluded.target_cents,
      currency = excluded.currency,
      target_month = excluded.target_month;
end;
$$;

-- Quita la meta de un sobre, y la devuelve para poder deshacerlo.
create function public.delete_envelope_goal(goal_envelope uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  snapshot jsonb;
begin
  if not public.is_household_member() then
    raise exception 'Solo los miembros del hogar pueden quitar metas'
      using errcode = 'insufficient_privilege';
  end if;
  select to_jsonb(g) into snapshot from public.envelope_goals g where g.envelope_id = goal_envelope;
  delete from public.envelope_goals g where g.envelope_id = goal_envelope;
  return snapshot;
end;
$$;

revoke execute on function public.save_envelope_goal(uuid, bigint, text, date),
  public.delete_envelope_goal(uuid) from public, anon;
grant execute on function public.save_envelope_goal(uuid, bigint, text, date),
  public.delete_envelope_goal(uuid) to authenticated;
