-- M19: las comisiones sueltas de antes (un gasto que es todo comisión: el mantenimiento,
-- el SMS, el uso del canal), para que Registrar proponga las habituales de cada cuenta con
-- su monto de la última vez. Solo se lee; lo pagado sale de sus asientos (R2), en positivo.
create function public.standalone_fees(since date)
returns table (account_id uuid, description text, amount_cents bigint, occurred_on date)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.account_id, o.description, (-sum(e.amount_cents))::bigint, o.occurred_on
  from public.operations o
  join public.entries e on e.operation_id = o.id
  where o.kind = 'expense' and o.occurred_on >= since
  group by o.id, e.account_id
  having bool_and(e.is_fee)
  order by o.occurred_on desc;
$$;

revoke execute on function public.standalone_fees(date) from public, anon;
grant execute on function public.standalone_fees(date) to authenticated;
