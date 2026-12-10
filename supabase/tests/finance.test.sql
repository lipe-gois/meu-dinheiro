begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(9);

insert into auth.users(id) values
  ('46dc6eb5-dbdf-4e98-9511-1ba4f68fdb2c'),
  ('888f8658-7771-485a-85ba-b1d8ea5d831e');

set local role authenticated;
select set_config('request.jwt.claim.sub', '46dc6eb5-dbdf-4e98-9511-1ba4f68fdb2c', true);

select lives_ok($sql$
  insert into public.transactions(user_id, kind, amount_cents, description, category_id, occurred_on, source)
  values (auth.uid(), 'expense', 3590, 'Gasto A', (select id from public.categories where name = 'Comida'), '2026-11-30', 'manual')
$sql$, 'Titular cria despesa em centavos');
select is(public.finance_net('2026-11-01', '2026-12-01'), '-3590', 'A competência decorre da data da movimentação');
select throws_ok($sql$ update public.transactions set kind = 'income' where description = 'Gasto A' $sql$,
  '23514', 'Categoria incompatível ou indisponível', 'Banco rejeita tipo incompatível');

select set_config('request.jwt.claim.sub', '888f8658-7771-485a-85ba-b1d8ea5d831e', true);
select is((select count(*) from public.transactions), 0::bigint, 'Outro usuário não lê o lançamento');
select is(public.finance_net('2026-11-01', '2026-12-01'), '0', 'Outro usuário não lê os totais');
select is(public.finance_export(), '[]', 'Outro usuário não exporta dados do titular');
select results_eq($sql$ update public.transactions set amount_cents = 1 where description = 'Gasto A' returning id $sql$,
  $sql$ select null::uuid where false $sql$, 'Outro usuário não edita o lançamento');
select results_eq($sql$ delete from public.transactions where description = 'Gasto A' returning id $sql$,
  $sql$ select null::uuid where false $sql$, 'Outro usuário não exclui o lançamento');

set local role anon;
select throws_ok('select * from public.transactions', '42501', 'permission denied for table transactions', 'Acesso anônimo não tem privilégio SELECT');

reset role;
select * from finish();
rollback;
