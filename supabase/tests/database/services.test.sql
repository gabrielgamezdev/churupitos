-- Los servicios y las suscripciones (M18, R23): el calendario de cada mes, pagar en un paso
-- con el gasto enlazado, que el gasto mande, marcar sin gasto, la baja y el borrado.
-- Cuentas, sobres e importes inventados.
begin;
create extension if not exists pgtap with schema extensions;

-- La nube lleva la marca del corte, que impide vaciar la base y cierra los meses pasados
-- (M12): se quita dentro de la prueba, y el rollback del final la devuelve.
delete from public.cutover;

select plan(26);

select public.reset_imported_data(include_app_data => true);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'miembro.a@ejemplo.test'),
  ('00000000-0000-4000-8000-00000000000c', 'ajeno@ejemplo.test');
insert into public.household_members (user_id, display_name) values
  ('00000000-0000-4000-8000-00000000000a', 'Miembro A')
on conflict (user_id) do nothing;

insert into public.accounts (id, name, currency, position) values
  ('00000000-0000-4000-a000-0000000000a1', 'Billetera', 'USD', 1),
  ('00000000-0000-4000-a000-0000000000a2', 'Banco A', 'VES', 2);
insert into public.envelopes (id, name, position) values
  ('00000000-0000-4000-b000-0000000000b1', 'Ocio', 1),
  ('00000000-0000-4000-b000-0000000000b2', 'Hogar', 2);

-- Un gasto de un servicio: el asiento principal y, si se pide, una comisión.
create function pg_temp.expense(account uuid, envelope uuid, cents bigint, fee bigint default 0)
returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object(
      'account_id', account, 'envelope_id', envelope, 'amount_cents', cents))
    || case when fee = 0 then '[]'::jsonb else jsonb_build_array(jsonb_build_object(
      'account_id', account, 'envelope_id', envelope, 'amount_cents', fee,
      'is_fee', true, 'description', 'Comisión')) end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000c", "role": "authenticated"}';

select throws_ok(
  $$ select public.save_service('00000000-0000-4000-e000-0000000000e1', 'Streaming', 1000, 'USD',
       1, 31, '2026-11-01') $$,
  '42501', 'Solo los miembros del hogar pueden guardar servicios',
  'alguien de fuera del hogar no guarda servicios'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

-- ---------------------------------------------------------------------------
-- El calendario
-- ---------------------------------------------------------------------------

-- Uno cada mes el 31, desde noviembre, con su sitio de partida; otro cada año, el 5, desde
-- diciembre, con su precio en dólares y lo que pone otro.
select lives_ok(
  $$ select public.save_service('00000000-0000-4000-e000-0000000000e1', '  Streaming ', 1000,
       'USD', 1, 31, '2026-11-17', '00000000-0000-4000-a000-0000000000a1',
       '00000000-0000-4000-b000-0000000000b1') $$,
  'un miembro crea un servicio'
);
select public.save_service('00000000-0000-4000-e000-0000000000e2', 'Dominio', 2000, 'USD', 12, 5,
  '2026-12-01', null, null, 'Alguien de fuera');

select results_eq(
  $$ select name, first_month, funded_by from public.services order by name $$,
  $$ values ('Dominio', '2026-12-01'::date, 'Alguien de fuera'::text),
            ('Streaming', '2026-11-01'::date, null) $$,
  'el nombre se guarda sin espacios de más y el primer mes, en su día 1'
);
select results_eq(
  $$ select due_on from public.service_month('2027-02-10')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values ('2027-02-28'::date) $$,
  'en un mes más corto, el cobro del 31 cae el último día'
);
select is_empty(
  $$ select 1 from public.service_month('2026-10-01') $$,
  'antes del primer mes no se espera ningún cobro'
);
select results_eq(
  $$ select service_id::text from public.service_month('2027-12-01') order by due_on $$,
  $$ values ('00000000-0000-4000-e000-0000000000e2'), ('00000000-0000-4000-e000-0000000000e1') $$,
  'uno anual se cobra el mismo mes de cada año'
);
select is_empty(
  $$ select 1 from public.service_month('2027-06-01')
     where service_id = '00000000-0000-4000-e000-0000000000e2' $$,
  'y no los demás meses'
);

-- ---------------------------------------------------------------------------
-- Pagar
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select public.pay_service('00000000-0000-4000-e000-0000000000e1', '2026-11-20',
       '00000000-0000-4000-c000-0000000000c1', '2026-11-30', 'Streaming',
       pg_temp.expense('00000000-0000-4000-a000-0000000000a1',
         '00000000-0000-4000-b000-0000000000b1', -1000, -50)) $$,
  'pagar registra el gasto y lo enlaza al mes'
);
select results_eq(
  $$ select operation_id::text, paid_on, marked, paid_cents, paid_currency
     from public.service_month('2026-11-01') $$,
  $$ values ('00000000-0000-4000-c000-0000000000c1', '2026-11-30'::date, false, 1000::bigint, 'USD'::text) $$,
  'el mes sale pagado con su gasto, sin la comisión'
);
select lives_ok(
  $$ select public.pay_service('00000000-0000-4000-e000-0000000000e1', '2026-11-01',
       '00000000-0000-4000-c000-0000000000c1', '2026-11-30', 'Streaming',
       pg_temp.expense('00000000-0000-4000-a000-0000000000a1',
         '00000000-0000-4000-b000-0000000000b1', -1000, -50)) $$,
  'pagar otra vez con el mismo gasto lo corrige: un reintento no falla'
);
select throws_ok(
  $$ select public.pay_service('00000000-0000-4000-e000-0000000000e1', '2026-11-01',
       '00000000-0000-4000-c000-0000000000c2', '2026-11-30', 'Streaming',
       pg_temp.expense('00000000-0000-4000-a000-0000000000a1',
         '00000000-0000-4000-b000-0000000000b1', -1000)) $$,
  '23514', 'Ese mes del servicio ya está pagado',
  'un mes no se paga dos veces con dos gastos'
);

-- Diciembre se paga en bolívares, desde otro sobre: el precio no cambia, y lo pagado y el
-- sitio de la última vez salen del gasto.
select public.pay_service('00000000-0000-4000-e000-0000000000e1', '2026-12-01',
  '00000000-0000-4000-c000-0000000000c3', '2026-12-31', 'Streaming',
  pg_temp.expense('00000000-0000-4000-a000-0000000000a2', '00000000-0000-4000-b000-0000000000b2',
    -1000000));
select results_eq(
  $$ select price_cents, currency, last_account_id::text, last_envelope_id::text,
       last_paid_cents, last_paid_currency, last_paid_on
     from public.service_summary where id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values (1000::bigint, 'USD'::text, '00000000-0000-4000-a000-0000000000a2',
       '00000000-0000-4000-b000-0000000000b2', 1000000::bigint, 'VES'::text, '2026-12-31'::date) $$,
  'se paga en otra moneda sin tocar el precio, y el resumen dice dónde y cuánto fue la última vez'
);
select results_eq(
  $$ select last_description from public.service_summary
     where id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values ('Streaming'::text) $$,
  'y con qué concepto se registró ese pago'
);

-- El gasto manda: corregir su fecha cambia el día del pago.
select public.save_operation('00000000-0000-4000-c000-0000000000c3', 'expense', '2026-12-28',
  'Streaming', pg_temp.expense('00000000-0000-4000-a000-0000000000a2',
    '00000000-0000-4000-b000-0000000000b2', -1000000));
select results_eq(
  $$ select paid_on, operation_id::text from public.service_month('2026-12-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values ('2026-12-28'::date, '00000000-0000-4000-c000-0000000000c3') $$,
  'corregir el gasto cambia el día del pago y lo deja enlazado'
);

-- Borrarlo deja el mes pendiente, y deshacerlo lo devuelve enlazado.
create temp table deleted (snapshot jsonb);
grant all on deleted to authenticated;
insert into deleted
select public.delete_operation('00000000-0000-4000-c000-0000000000c3');
select results_eq(
  $$ select operation_id, paid_on from public.service_month('2026-12-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values (null::uuid, null::date) $$,
  'borrar el gasto deja el mes pendiente'
);
select public.restore_operation((select snapshot from deleted));
select results_eq(
  $$ select operation_id::text from public.service_month('2026-12-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values ('00000000-0000-4000-c000-0000000000c3') $$,
  'deshacer el borrado lo devuelve pagando el mismo mes'
);

-- ---------------------------------------------------------------------------
-- Marcar sin gasto
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.set_service_paid('00000000-0000-4000-e000-0000000000e1', '2026-11-01', false) $$,
  '23514', 'Ese mes se pagó con un gasto: se borra el gasto para deshacerlo',
  'un mes pagado con un gasto no se desmarca'
);
select public.set_service_paid('00000000-0000-4000-e000-0000000000e1', '2027-01-01', true,
  '2027-01-02');
select results_eq(
  $$ select marked, paid_on, operation_id from public.service_month('2027-01-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values (true, '2027-01-02'::date, null::uuid) $$,
  'un mes se marca pagado sin gasto, con su día'
);
select public.pay_service('00000000-0000-4000-e000-0000000000e1', '2027-01-01',
  '00000000-0000-4000-c000-0000000000c4', '2027-01-31', 'Streaming',
  pg_temp.expense('00000000-0000-4000-a000-0000000000a1', '00000000-0000-4000-b000-0000000000b1',
    -1000));
select results_eq(
  $$ select marked, operation_id::text from public.service_month('2027-01-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  $$ values (false, '00000000-0000-4000-c000-0000000000c4') $$,
  'pagar un mes marcado lo cambia por el gasto'
);

-- Si el mes se pagó mientras tanto, deshacer el borrado trae el gasto sin enlace.
insert into deleted
select public.delete_operation('00000000-0000-4000-c000-0000000000c4');
select public.set_service_paid('00000000-0000-4000-e000-0000000000e1', '2027-01-01', true);
select public.restore_operation(
  (select snapshot from deleted where snapshot -> 'operation' ->> 'id' = '00000000-0000-4000-c000-0000000000c4'));
select results_eq(
  $$ select o.service_id from public.operations o
     where o.id = '00000000-0000-4000-c000-0000000000c4' $$,
  $$ values (null::uuid) $$,
  'deshacer no enlaza un mes que entre tanto se marcó pagado'
);

-- ---------------------------------------------------------------------------
-- Dar de baja y borrar
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.delete_service('00000000-0000-4000-e000-0000000000e1') $$,
  '23514', 'Ese servicio tiene pagos: se da de baja en vez de borrarse',
  'un servicio con pagos no se borra'
);
select public.set_service_ended('00000000-0000-4000-e000-0000000000e1', '2027-02-10');
select is_empty(
  $$ select 1 from public.service_month('2027-02-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  'dado de baja antes del cobro, ese mes ya no se espera'
);
select isnt_empty(
  $$ select 1 from public.service_month('2027-01-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  'lo pagado antes de la baja sigue ahí'
);
select public.set_service_ended('00000000-0000-4000-e000-0000000000e1', null);
select isnt_empty(
  $$ select 1 from public.service_month('2027-02-01')
     where service_id = '00000000-0000-4000-e000-0000000000e1' $$,
  'reactivado, vuelve a esperarse'
);

insert into deleted
select public.delete_service('00000000-0000-4000-e000-0000000000e2');
select is_empty(
  $$ select 1 from public.services where id = '00000000-0000-4000-e000-0000000000e2' $$,
  'uno que nunca se pagó se borra'
);
select public.restore_service(
  (select snapshot from deleted where snapshot ->> 'id' = '00000000-0000-4000-e000-0000000000e2'));
select results_eq(
  $$ select name, funded_by from public.services where id = '00000000-0000-4000-e000-0000000000e2' $$,
  $$ values ('Dominio'::text, 'Alguien de fuera'::text) $$,
  'y deshacerlo lo trae tal cual'
);

select * from finish();
rollback;
