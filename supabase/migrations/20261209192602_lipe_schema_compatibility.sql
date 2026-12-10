begin;

do $compatibility$
declare version_constraint text;
begin
  if (
    select count(*)
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relname in ('profiles', 'categories', 'transactions', 'budgets')
      and c.relrowsecurity
  ) <> 4 then
    raise exception 'As quatro tabelas financeiras precisam ter RLS ativo.';
  end if;

  if not exists (
    select 1 from pg_attribute
    where attrelid = 'public.profiles'::regclass and attname = 'terms_version' and not attisdropped
  ) then
    return;
  end if;

  select pg_get_constraintdef(oid) into version_constraint from pg_constraint
  where conrelid = 'public.profiles'::regclass and conname = 'profiles_terms_version_check';

  if version_constraint is null or position('2026-11-21' in version_constraint) = 0 then
    raise exception 'A regra de versão dos termos é diferente da estrutura revisada.';
  end if;

  if position('2026-12-09' in version_constraint) = 0 then
    alter table public.profiles
      drop constraint profiles_terms_version_check,
      add constraint profiles_terms_version_check check (terms_version in ('2026-11-21', '2026-12-09'));
  end if;

  if not exists (
    select 1 from pg_attribute
    where attrelid = 'public.categories'::regclass and attname = 'color' and not attisdropped
  ) then
    alter table public.categories
      add column color text not null default '#728574' check (color ~ '^#[0-9a-fA-F]{6}$'),
      add column if not exists icon text not null default 'shapes',
      add column if not exists is_active boolean not null default true;

    update public.categories as existing
    set color = palette.color, icon = palette.icon
    from (values
      ('Roupa', 'expense', 'shirt', '#986889'),
      ('Lazer', 'expense', 'sparkles', '#8973A8'),
      ('Comida', 'expense', 'utensils', '#4F8363'),
      ('Viagens', 'expense', 'plane', '#577890'),
      ('Gastos fixos', 'expense', 'receipt', '#9C744D'),
      ('Saúde', 'expense', 'heart', '#AE6666'),
      ('Educação', 'expense', 'book', '#617DAA'),
      ('Outros', 'expense', 'shapes', '#728574'),
      ('Mesada', 'income', 'wallet', '#568372'),
      ('Salário', 'income', 'banknote', '#568372'),
      ('Presente', 'income', 'gift', '#568372'),
      ('Trabalho extra', 'income', 'briefcase', '#568372'),
      ('Outros recebimentos', 'income', 'plus', '#568372'),
      ('Transferência entre contas', 'transfer', 'arrows', '#65798B'),
      ('Aplicação', 'transfer', 'chart', '#65798B'),
      ('Resgate', 'transfer', 'arrows', '#65798B')
    ) as palette(name, kind, icon, color)
    where existing.user_id is null and existing.name = palette.name and existing.kind = palette.kind;
  end if;

  alter table public.categories
    add column if not exists icon text not null default 'shapes',
    add column if not exists is_active boolean not null default true;

  alter table public.transactions
    add column if not exists status text not null default 'posted' check (status = 'posted');

  grant select (color, icon, is_active) on public.categories to authenticated;
  grant select (status) on public.transactions to authenticated;
end;
$compatibility$;

create or replace function public.finance_totals(p_start date, p_end date)
returns table (month date, kind text, category_id uuid, amount_cents text)
language sql stable security invoker set search_path = '' as $$
  select date_trunc('month', t.occurred_on::timestamp)::date, t.kind, t.category_id, sum(t.amount_cents)::text
  from public.transactions t
  where t.user_id = (select auth.uid()) and t.status = 'posted'
    and t.occurred_on >= p_start and t.occurred_on < p_end and t.kind in ('expense', 'income')
  group by 1, 2, 3;
$$;

create or replace function public.finance_net(p_start date, p_end date)
returns text language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(case t.kind when 'income' then t.amount_cents else -t.amount_cents end), 0)::text
  from public.transactions t
  where t.user_id = (select auth.uid()) and t.status = 'posted'
    and t.occurred_on >= p_start and t.occurred_on < p_end and t.kind in ('expense', 'income');
$$;

-- Páginas de exportação precisam compartilhar um único snapshot para evitar saltos
-- ou duplicatas se o usuário alterar o extrato em outra sessão durante o download.
create or replace function public.finance_export() returns text
language sql stable security invoker set search_path = '' as $$
  select coalesce(json_agg(json_build_array(t.occurred_on, t.kind, c.name, t.description, t.amount_cents, t.source)
    order by t.occurred_on desc, t.id desc)::text, '[]')
  from public.transactions t
  join public.categories c on c.id = t.category_id
  where t.user_id = (select auth.uid()) and t.status = 'posted';
$$;

revoke execute on function public.finance_totals(date, date), public.finance_net(date, date), public.finance_export()
  from public, anon, authenticated;
grant execute on function public.finance_totals(date, date), public.finance_net(date, date), public.finance_export()
  to authenticated;

commit;
