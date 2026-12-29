-- Las sumas de las estadísticas (M20): el gasto por sobre, las comisiones por cuenta, lo
-- que se mueven los sobres entre sí, las tasas de los cobros y de las compras de dólares, y
-- las metas de ahorro. Cuentas, sobres e importes inventados.
begin;
create extension if not exists pgtap with schema extensions;

-- La nube lleva la marca del corte, que impide vaciar la base y cierra los meses pasados
-- (M12): se quita dentro de la prueba, y el rollback del final la devuelve.
delete from public.cutover;

select plan(8);

select public.reset_imported_data(include_app_data => true);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'miembro.a@ejemplo.test'),
  ('00000000-0000-4000-8000-00000000000c', 'ajeno@ejemplo.test');
insert into public.household_members (user_id, display_name) values
  ('00000000-0000-4000-8000-00000000000a', 'Miembro A')
on conflict (user_id) do nothing;
insert into public.accounts (id, name, currency, position) values
  ('00000000-0000-4000-a000-0000000000a1', 'Banco A', 'VES', 1),
  ('00000000-0000-4000-a000-0000000000a2', 'Billetera B', 'USD', 2);
insert into public.envelopes (id, name, position) values
  ('00000000-0000-4000-b000-0000000000b1', 'Comida', 1),
  ('00000000-0000-4000-b000-0000000000b2', 'Ahorro', 2);
insert into public.expected_incomes (id, month_start, name, expected_usd_cents, position) values
  ('00000000-0000-4000-e000-0000000000e1', '2026-12-01', 'Quincena', 10000, 1);

create function pg_temp.line(account text, envelope text, cents bigint, extra jsonb default '{}')
returns jsonb language sql as $$
  select jsonb_build_object(
    'account_id', (select id from public.accounts where name = account),
    'envelope_id', (select id from public.envelopes where name = envelope),
    'amount_cents', cents) || extra $$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

-- Un cobro de $100 a Bs 1.000; un gasto de Bs 30.000 con Bs 90 de comisión; un préstamo de
-- Ahorro a Comida de Bs 5.000; y una compra de $40 con Bs 44.000.
select public.save_receipt('00000000-0000-4000-c000-0000000000c1',
  '00000000-0000-4000-e000-0000000000e1', '2026-12-01', 'Quincena',
  jsonb_build_array(pg_temp.line('Banco A', 'Ahorro', 10000000, '{"usd_value_cents": 10000}')));
select public.save_operation('00000000-0000-4000-c000-0000000000c2', 'expense', '2026-12-03',
  'Mercado', jsonb_build_array(pg_temp.line('Banco A', 'Comida', -3000000),
    pg_temp.line('Banco A', 'Comida', -9000, '{"is_fee": true, "description": "Comisión"}')));
select public.save_operation('00000000-0000-4000-c000-0000000000c3', 'envelope_transfer',
  '2026-12-04', 'De Ahorro a Comida', jsonb_build_array(
    pg_temp.line('Banco A', 'Ahorro', -500000), pg_temp.line('Banco A', 'Comida', 500000)));
select public.save_operation('00000000-0000-4000-c000-0000000000c4', 'exchange', '2026-12-05',
  'Comprar dólares', jsonb_build_array(
    pg_temp.line('Banco A', 'Ahorro', -4400000), pg_temp.line('Billetera B', 'Ahorro', 4000)));

select results_eq(
  $$ select month, currency, spent_cents from public.monthly_spending('2026-12-01')
     where envelope_id = '00000000-0000-4000-b000-0000000000b1' $$,
  $$ values ('2026-12-01'::date, 'VES'::text, 3000000::bigint) $$,
  'lo gastado en un sobre, sin su comisión'
);
select results_eq(
  $$ select fee_cents from public.monthly_fees('2026-12-01') $$,
  $$ values (9000::bigint) $$,
  'las comisiones, aparte, por cuenta'
);
select results_eq(
  $$ select envelope_id::text, given_cents, received_cents from public.monthly_envelope_moves('2026-12-01')
     order by 1 $$,
  $$ values ('00000000-0000-4000-b000-0000000000b1', 0::bigint, 500000::bigint),
            ('00000000-0000-4000-b000-0000000000b2', 500000::bigint, 0::bigint) $$,
  'lo que un sobre dio a otro, y lo que el otro recibió'
);
select results_eq(
  $$ select received_ves_cents, received_usd_cents, sold_ves_cents, bought_usd_cents
     from public.monthly_rates('2026-12-01') $$,
  $$ values (10000000::bigint, 10000::bigint, 4400000::bigint, 4000::bigint) $$,
  'las tasas del mes: lo cobrado y lo reconocido, y lo vendido y lo comprado'
);
select is_empty(
  $$ select 1 from public.monthly_spending('2027-01-01') $$,
  'desde un mes sin nada, nada'
);

-- Las metas.
select public.save_envelope_goal('00000000-0000-4000-b000-0000000000b2', 200000, 'USD', '2027-06-15');
select results_eq(
  $$ select target_cents, currency, target_month from public.envelope_goals $$,
  $$ values (200000::bigint, 'USD'::text, '2027-06-01'::date) $$,
  'una meta de un sobre, con su mes en el día 1'
);
create temp table snapshots (value jsonb);
grant all on snapshots to authenticated;
insert into snapshots select public.delete_envelope_goal('00000000-0000-4000-b000-0000000000b2');
select is_empty($$ select 1 from public.envelope_goals $$, 'y se quita');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
select throws_ok(
  $$ select public.save_envelope_goal('00000000-0000-4000-b000-0000000000b2', 100, 'USD') $$,
  '42501', 'Solo los miembros del hogar pueden poner metas',
  'alguien de fuera del hogar no pone metas'
);

select * from finish();
rollback;
