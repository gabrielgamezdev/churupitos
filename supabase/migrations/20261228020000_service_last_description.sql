-- M19: el resumen de cada servicio dice también el concepto de su último pago, para que
-- Registrar reconozca un gasto de ese servicio aunque se llame distinto que él («Youtube
-- Premiun» para el de música). La columna va al final: así se puede reemplazar la vista.
create or replace view public.service_summary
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
  last_payment.paid_cents as last_paid_cents,
  last_payment.description as last_description
from public.services s
left join lateral (
  select
    o.id as operation_id,
    o.occurred_on,
    o.description,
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

