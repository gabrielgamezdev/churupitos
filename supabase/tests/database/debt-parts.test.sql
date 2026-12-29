-- Una cuota pagada en partes (M19): cada parte cubre lo suyo, la que completa la deja
-- pagada, lo pendiente es lo que falta, y el gasto manda. Cuentas e importes inventados.
begin;
create extension if not exists pgtap with schema extensions;

-- La nube lleva la marca del corte, que impide vaciar la base y cierra los meses pasados
-- (M12): se quita dentro de la prueba, y el rollback del final la devuelve.
delete from public.cutover;

select plan(9);

select public.reset_imported_data(include_app_data => true);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'miembro.a@ejemplo.test');
insert into public.household_members (user_id, display_name) values
  ('00000000-0000-4000-8000-00000000000a', 'Miembro A')
on conflict (user_id) do nothing;
insert into public.accounts (id, name, currency, position) values
  ('00000000-0000-4000-a000-0000000000a1', 'Banco A', 'VES', 1);
insert into public.envelopes (id, name, position) values
  ('00000000-0000-4000-b000-0000000000b1', 'Hogar', 1);
-- Una cuota de $20.
insert into public.debts (id, direction, description, amount_cents, currency, position) values
  ('00000000-0000-4000-d000-0000000000d1', 'payable', 'Cuota', 2000, 'USD', 1);

create function pg_temp.payment(cents bigint) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'account_id', '00000000-0000-4000-a000-0000000000a1',
    'envelope_id', '00000000-0000-4000-b000-0000000000b1',
    'amount_cents', cents)) $$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

-- Una parte de $10, pagada en bolívares.
select public.pay_debt('00000000-0000-4000-d000-0000000000d1',
  '00000000-0000-4000-c000-0000000000c1', '2026-12-03', 'Cuota, primera parte',
  pg_temp.payment(-1000000), 1000);
select is(
  (select paid_on from public.debts where id = '00000000-0000-4000-d000-0000000000d1'),
  null, 'con una parte, la cuota sigue por pagar'
);
select results_eq(
  $$ select total_cents from public.debt_totals where direction = 'payable' and currency = 'USD' $$,
  $$ values (1000::bigint) $$,
  'y lo que se debe es lo que falta'
);
select throws_ok(
  $$ select public.pay_debt('00000000-0000-4000-d000-0000000000d1',
       '00000000-0000-4000-c000-0000000000c9', '2026-12-03', 'Nada', pg_temp.payment(-100), 0) $$,
  '23514', 'Lo que cubre el pago tiene que ser más que cero',
  'una parte de cero no se acepta'
);

-- La segunda parte completa los $20: la deja pagada con ese gasto.
select public.pay_debt('00000000-0000-4000-d000-0000000000d1',
  '00000000-0000-4000-c000-0000000000c2', '2026-12-06', 'Cuota, segunda parte',
  pg_temp.payment(-1100000), 1000);
select results_eq(
  $$ select paid_on, paid_operation_id::text from public.debts where id = '00000000-0000-4000-d000-0000000000d1' $$,
  $$ values ('2026-12-06'::date, '00000000-0000-4000-c000-0000000000c2') $$,
  'la parte que completa lo que falta la deja pagada con su gasto'
);
select is_empty(
  $$ select 1 from public.debt_totals where direction = 'payable' and currency = 'USD' $$,
  'pagada, ya no se debe nada'
);

-- El gasto manda: borrar el que la completó la devuelve a medias, con la primera parte.
create temp table deleted (snapshot jsonb);
grant all on deleted to authenticated;
insert into deleted select public.delete_operation('00000000-0000-4000-c000-0000000000c2');
select results_eq(
  $$ select d.paid_on, (select sum(covers_cents) from public.debt_parts p where p.debt_id = d.id)
     from public.debts d where id = '00000000-0000-4000-d000-0000000000d1' $$,
  $$ values (null::date, 1000::numeric) $$,
  'borrar el gasto que la completó la deja a medias, con la parte de antes'
);

-- Borrar una parte la quita, y deshacerlo la devuelve.
insert into deleted select public.delete_operation('00000000-0000-4000-c000-0000000000c1');
select is_empty(
  $$ select 1 from public.debt_parts $$,
  'borrar el gasto de una parte quita la parte'
);
select public.restore_operation(
  (select snapshot from deleted where snapshot -> 'operation' ->> 'id' = '00000000-0000-4000-c000-0000000000c1'));
select results_eq(
  $$ select covers_cents from public.debt_parts where operation_id = '00000000-0000-4000-c000-0000000000c1' $$,
  $$ values (1000::bigint) $$,
  'deshacerlo la devuelve con lo que cubría'
);

-- Sin decir cuánto cubre, paga lo que falta, como siempre.
select public.pay_debt('00000000-0000-4000-d000-0000000000d1',
  '00000000-0000-4000-c000-0000000000c3', '2026-12-08', 'Cuota, el resto',
  pg_temp.payment(-1000000));
select results_eq(
  $$ select paid_operation_id::text from public.debts where id = '00000000-0000-4000-d000-0000000000d1' $$,
  $$ values ('00000000-0000-4000-c000-0000000000c3') $$,
  'sin decir cuánto cubre, el pago completa la cuota'
);

select * from finish();
rollback;
