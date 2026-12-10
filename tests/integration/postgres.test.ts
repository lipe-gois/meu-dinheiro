import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, test } from 'vitest';

const owner = 'd76a3094-a47f-4e65-a7db-4f583f0b2d20';
const other = '1ad78107-8612-49ae-a0bb-11eee9cf3e89';
let db: PGlite;
let entry: string;
let goal: string;

async function session(id: string) {
  await db.exec('reset role; set role authenticated');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
}

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid stable language sql
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
    insert into auth.users values ('${owner}'), ('${other}');
  `);
  const migrationDir = new URL('../../supabase/migrations/', import.meta.url);
  for (const name of (await readdir(migrationDir)).filter((item) => item.endsWith('.sql')).sort()) {
    await db.exec(await readFile(new URL(name, migrationDir), 'utf8'));
  }
  await db.exec(`insert into public.categories(user_id, name, kind, icon, color)
    values ('${other}', 'Privada B', 'expense', 'shapes', '#000000')`);
  await session(owner);
  await db.query("insert into public.profiles(id, display_name, accepted_terms_version) values ($1, 'Usuário A', '2026-12-09')", [owner]);
  const row = await db.query<{ id: string }>(`
    insert into public.transactions(user_id, kind, amount_cents, description, category_id, occurred_on, source)
    values ($1, 'expense', 3590, 'Almoço', (select id from public.categories where name = 'Comida'), '2026-11-30', 'manual')
    returning id`, [owner]);
  entry = row.rows[0].id;
  const budget = await db.query<{ id: string }>(`
    insert into public.budgets(user_id, category_id, month, limit_cents)
    values ($1, (select id from public.categories where name = 'Comida'), '2026-11-01', 20000) returning id`, [owner]);
  goal = budget.rows[0].id;
}, 15000);

afterAll(async () => { await db?.close(); });

test('RLS está ativo em todas as tabelas públicas do aplicativo', async () => {
  const result = await db.query<{ relname: string; relrowsecurity: boolean }>(`
    select c.relname, c.relrowsecurity
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
    order by c.relname`);
  expect(result.rows).toEqual([
    { relname: 'budgets', relrowsecurity: true },
    { relname: 'categories', relrowsecurity: true },
    { relname: 'profiles', relrowsecurity: true },
    { relname: 'transactions', relrowsecurity: true },
  ]);
});

test('somente o titular lê e modifica movimentações, perfil e metas', async () => {
  await session(other);
  expect((await db.query('select id from public.transactions')).rows).toEqual([]);
  expect((await db.query('select id from public.budgets')).rows).toEqual([]);
  expect((await db.query('select id from public.profiles')).rows).toEqual([]);
  expect((await db.query('update public.transactions set amount_cents = 123 where id = $1 returning id', [entry])).rows).toEqual([]);
  expect((await db.query('delete from public.transactions where id = $1 returning id', [entry])).rows).toEqual([]);
  expect((await db.query('update public.profiles set display_name = $2 where id = $1 returning id', [owner, 'Outro'])).rows).toEqual([]);
  expect((await db.query('update public.budgets set limit_cents = 10 where id = $1 returning id', [goal])).rows).toEqual([]);
  expect((await db.query('delete from public.budgets where id = $1 returning id', [goal])).rows).toEqual([]);
  await expect(db.query("insert into public.profiles(id, display_name, accepted_terms_version) values ($1, 'Outro', '2026-12-09')", [owner])).rejects.toMatchObject({ code: '42501' });
  await expect(db.query(`insert into public.budgets(user_id, category_id, month, limit_cents)
    values ($1, (select id from public.categories where name = 'Lazer'), '2026-11-01', 10000)`, [owner])).rejects.toMatchObject({ code: '42501' });
  expect((await db.query("select * from public.finance_totals('2026-11-01', '2026-12-01')")).rows).toEqual([]);
  expect((await db.query('select public.finance_export() as csv')).rows).toEqual([{ csv: '[]' }]);
  await session(owner);
  expect((await db.query("select amount_cents::text as cents from public.transactions where id = $1", [entry])).rows).toEqual([{ cents: '3590' }]);
  expect((await db.query("select limit_cents::text as cents from public.budgets where id = $1", [goal])).rows).toEqual([{ cents: '20000' }]);
});

test('categoria precisa ser visível, ativa e compatível no banco', async () => {
  await session(other);
  const privateCategory = (await db.query<{ id: string }>("select id from public.categories where name = 'Privada B'")).rows[0].id;
  await session(owner);
  expect((await db.query('select id from public.categories where id = $1', [privateCategory])).rows).toEqual([]);
  await expect(db.query('update public.transactions set category_id = $2 where id = $1', [entry, privateCategory])).rejects.toMatchObject({ code: '23514' });
  await expect(db.query("update public.transactions set kind = 'income' where id = $1", [entry])).rejects.toMatchObject({ code: '23514' });
  await expect(db.query("update public.budgets set category_id = (select id from public.categories where name = 'Salário') where id = $1", [goal])).rejects.toMatchObject({ code: '23514' });
  await expect(db.query("delete from public.categories where name = 'Comida'")).rejects.toMatchObject({ code: '42501' });
});

test('o papel anônimo não tem acesso às tabelas nem às agregações', async () => {
  await db.exec('reset role; set role anon');
  await expect(db.query('select * from public.transactions')).rejects.toMatchObject({ code: '42501' });
  await expect(db.query('select public.finance_export()')).rejects.toMatchObject({ code: '42501' });
});

test('soma por data de ocorrência, ignora transferência e aplica alterações e exclusão', async () => {
  await session(owner);
  await db.query(`insert into public.transactions(user_id, kind, amount_cents, description, category_id, occurred_on, source)
    values ($1, 'transfer', 15000, 'Aplicação A', (select id from public.categories where name = 'Aplicação'), '2026-11-15', 'text')`, [owner]);
  const total = () => db.query("select public.finance_net('2026-11-01', '2026-12-01') as cents");
  expect((await total()).rows).toEqual([{ cents: '-3590' }]);
  await db.query('update public.transactions set amount_cents = 15000 where id = $1', [entry]);
  expect((await total()).rows).toEqual([{ cents: '-15000' }]);
  await db.query('delete from public.transactions where id = $1', [entry]);
  expect((await total()).rows).toEqual([{ cents: '0' }]);
});

test('condição de corrida em salvar meta converge para uma linha e conta apagada remove dados', async () => {
  await session(owner);
  const statement = `insert into public.budgets(user_id, category_id, month, limit_cents)
    values ($1, (select id from public.categories where name = 'Comida'), '2026-11-01', $2)
    on conflict (user_id, category_id, month) do update set limit_cents = excluded.limit_cents`;
  await Promise.all([db.query(statement, [owner, 22000]), db.query(statement, [owner, 25000])]);
  expect((await db.query('select id from public.budgets')).rows).toEqual([{ id: goal }]);
  await db.exec('reset role');
  await db.query('delete from auth.users where id = $1', [owner]);
  for (const table of ['profiles', 'budgets', 'transactions']) {
    expect((await db.query('select id from public.' + table)).rows).toEqual([]);
  }
});
