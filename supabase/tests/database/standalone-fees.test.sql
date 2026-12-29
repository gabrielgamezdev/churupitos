-- Las comisiones sueltas de antes (M19): solo los gastos que son todo comisión, con lo
-- pagado en positivo, desde un día. Cuentas, sobres e importes inventados.
begin;
create extension if not exists pgtap with schema extensions;

-- La nube lleva la marca del corte, que impide vaciar la base y cierra los meses pasados
-- (M12): se quita dentro de la prueba, y el rollback del final la devuelve.
delete from public.cutover;

select plan(3);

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

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

-- Una comisión suelta, un gasto con su comisión y otra suelta de antes del día pedido.
select public.save_operation('00000000-0000-4000-c000-0000000000c1', 'expense', '2026-12-01',
  'Mantenimiento', jsonb_build_array(jsonb_build_object(
    'account_id', '00000000-0000-4000-a000-0000000000a1',
    'envelope_id', '00000000-0000-4000-b000-0000000000b1',
    'amount_cents', -50000, 'is_fee', true)));
select public.save_operation('00000000-0000-4000-c000-0000000000c2', 'expense', '2026-12-02',
  'Compra', jsonb_build_array(
    jsonb_build_object('account_id', '00000000-0000-4000-a000-0000000000a1',
      'envelope_id', '00000000-0000-4000-b000-0000000000b1', 'amount_cents', -100000),
    jsonb_build_object('account_id', '00000000-0000-4000-a000-0000000000a1',
      'envelope_id', '00000000-0000-4000-b000-0000000000b1', 'amount_cents', -1400,
      'is_fee', true)));
select public.save_operation('00000000-0000-4000-c000-0000000000c3', 'expense', '2026-10-01',
  'Mantenimiento', jsonb_build_array(jsonb_build_object(
    'account_id', '00000000-0000-4000-a000-0000000000a1',
    'envelope_id', '00000000-0000-4000-b000-0000000000b1',
    'amount_cents', -40000, 'is_fee', true)));

select results_eq(
  $$ select description, amount_cents, occurred_on from public.standalone_fees('2026-11-01') $$,
  $$ values ('Mantenimiento'::text, 50000::bigint, '2026-12-01'::date) $$,
  'solo la suelta desde el día pedido, con lo pagado en positivo'
);
select is_empty(
  $$ select 1 from public.standalone_fees('2026-11-01') where description = 'Compra' $$,
  'un gasto con su comisión no es una comisión suelta'
);
select results_eq(
  $$ select count(*)::int from public.standalone_fees('2026-01-01') $$,
  $$ values (2) $$,
  'desde antes, salen las dos sueltas'
);

select * from finish();
rollback;
