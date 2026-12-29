-- Las cuotas de una compra, juntas (M19): el grupo se guarda al agregarlas, corregir una
-- sola no lo borra, y deshacer el borrado de una la devuelve a su grupo. Importes inventados.
begin;
create extension if not exists pgtap with schema extensions;

-- La nube lleva la marca del corte, que impide vaciar la base y cierra los meses pasados
-- (M12): se quita dentro de la prueba, y el rollback del final la devuelve.
delete from public.cutover;

select plan(4);

select public.reset_imported_data(include_app_data => true);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'miembro.a@ejemplo.test');
insert into public.household_members (user_id, display_name) values
  ('00000000-0000-4000-8000-00000000000a', 'Miembro A')
on conflict (user_id) do nothing;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

-- Tres cuotas de una compra, y una deuda suelta.
select public.save_debts('[
  {"id": "00000000-0000-4000-d000-0000000000d1", "direction": "payable", "description": "Compra",
   "amount_cents": 1000, "currency": "USD", "due_on": "2027-01-10",
   "group_id": "00000000-0000-4000-f000-0000000000f1"},
  {"id": "00000000-0000-4000-d000-0000000000d2", "direction": "payable", "description": "Compra",
   "amount_cents": 1000, "currency": "USD", "due_on": "2027-01-24",
   "group_id": "00000000-0000-4000-f000-0000000000f1"},
  {"id": "00000000-0000-4000-d000-0000000000d3", "direction": "payable", "description": "Compra",
   "amount_cents": 1000, "currency": "USD", "due_on": "2027-02-07",
   "group_id": "00000000-0000-4000-f000-0000000000f1"},
  {"id": "00000000-0000-4000-d000-0000000000d4", "direction": "payable", "description": "Suelta",
   "amount_cents": 500, "currency": "USD"}
]');

select results_eq(
  $$ select count(*)::int from public.debts where group_id = '00000000-0000-4000-f000-0000000000f1' $$,
  $$ values (3) $$,
  'las cuotas que se agregan juntas quedan en el mismo grupo'
);

select public.save_debts('[
  {"id": "00000000-0000-4000-d000-0000000000d2", "direction": "payable", "description": "Compra",
   "amount_cents": 1200, "currency": "USD", "due_on": "2027-01-25"}
]');
select results_eq(
  $$ select amount_cents, group_id::text from public.debts where id = '00000000-0000-4000-d000-0000000000d2' $$,
  $$ values (1200::bigint, '00000000-0000-4000-f000-0000000000f1') $$,
  'corregir una sola cuota no la saca de su grupo'
);

select is(
  (select group_id from public.debts where id = '00000000-0000-4000-d000-0000000000d4'),
  null,
  'una deuda suelta no tiene grupo'
);

create temporary table snapshots (value jsonb) on commit drop;
insert into snapshots select public.delete_debt('00000000-0000-4000-d000-0000000000d3');
select public.restore_debt((select value from snapshots));
select results_eq(
  $$ select group_id::text from public.debts where id = '00000000-0000-4000-d000-0000000000d3' $$,
  $$ values ('00000000-0000-4000-f000-0000000000f1') $$,
  'deshacer el borrado de una cuota la devuelve a su grupo'
);

select * from finish();
rollback;
