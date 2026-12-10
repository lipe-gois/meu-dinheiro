create schema if not exists finance_private;
revoke all on schema finance_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 60),
  timezone text not null default 'America/Sao_Paulo',
  currency text not null default 'BRL' check (currency = 'BRL'),
  accepted_terms_version text not null check (accepted_terms_version ~ '^\d{4}-\d{2}-\d{2}$'),
  accepted_terms_at timestamptz not null default now(),
  opening_amount_cents bigint check (opening_amount_cents between -999999999999 and 999999999999),
  opening_as_of_date date check (opening_as_of_date between date '1900-01-01' and date '2199-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((opening_amount_cents is null) = (opening_as_of_date is null))
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  icon text not null,
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index categories_system_unique on public.categories(kind, name) where user_id is null;
create index categories_owner on public.categories(user_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  amount_cents bigint not null check (amount_cents between 1 and 999999999999),
  currency text not null default 'BRL' check (currency = 'BRL'),
  description text not null check (length(btrim(description)) between 1 and 160),
  category_id uuid not null references public.categories(id) on delete restrict,
  occurred_on date not null check (occurred_on between date '1900-01-01' and date '2199-12-31'),
  source text not null check (source in ('manual', 'text')),
  status text not null default 'posted' check (status = 'posted'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index transactions_owner_date on public.transactions(user_id, occurred_on desc, id desc);
create index transactions_owner_kind_date on public.transactions(user_id, kind, occurred_on);
create index transactions_category on public.transactions(category_id);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  month date not null check (extract(day from month) = 1 and month between date '1900-01-01' and date '2199-12-01'),
  limit_cents bigint not null check (limit_cents between 1 and 999999999999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, category_id, month)
);
create index budgets_owner_month on public.budgets(user_id, month);
create index budgets_category on public.budgets(category_id);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

revoke all on public.profiles, public.categories, public.transactions, public.budgets from public, anon, authenticated;
grant select on public.categories, public.profiles, public.transactions, public.budgets to authenticated;
grant insert (id, display_name, timezone, accepted_terms_version, opening_amount_cents, opening_as_of_date),
      update (display_name, timezone, accepted_terms_version, opening_amount_cents, opening_as_of_date)
      on public.profiles to authenticated;
grant insert (user_id, kind, amount_cents, description, category_id, occurred_on, source),
      update (kind, amount_cents, description, category_id, occurred_on), delete
      on public.transactions to authenticated;
grant insert (user_id, category_id, month, limit_cents), update (user_id, category_id, month, limit_cents), delete
      on public.budgets to authenticated;

create policy profiles_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_create on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy categories_read on public.categories for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));
create policy transactions_read on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
create policy transactions_create on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy transactions_update on public.transactions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy transactions_delete on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);
create policy budgets_read on public.budgets for select to authenticated using ((select auth.uid()) = user_id);
create policy budgets_create on public.budgets for insert to authenticated with check ((select auth.uid()) = user_id);
create policy budgets_update on public.budgets for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy budgets_delete on public.budgets for delete to authenticated using ((select auth.uid()) = user_id);

create function finance_private.check_category() returns trigger
language plpgsql set search_path = '' as $$
declare expected_kind text;
begin
  expected_kind := case when tg_table_name = 'budgets' then 'expense' else to_jsonb(new)->>'kind' end;
  if not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.kind = expected_kind and c.is_active
      and (c.user_id is null or c.user_id = new.user_id)
  ) then
    raise exception 'Categoria incompatível ou indisponível' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function finance_private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function finance_private.check_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Fuso horário inválido' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.accepted_terms_version is distinct from old.accepted_terms_version then
    new.accepted_terms_at := now();
  end if;
  return new;
end;
$$;
revoke execute on all functions in schema finance_private from public, anon, authenticated;

create trigger validate_profile before insert or update on public.profiles
  for each row execute function finance_private.check_profile();
create trigger profiles_updated before update on public.profiles for each row execute function finance_private.set_updated_at();
create trigger transactions_category_guard before insert or update of category_id, kind, user_id on public.transactions
  for each row execute function finance_private.check_category();
create trigger transactions_updated before update on public.transactions for each row execute function finance_private.set_updated_at();
create trigger budgets_category_guard before insert or update of category_id, user_id on public.budgets
  for each row execute function finance_private.check_category();
create trigger budgets_updated before update on public.budgets for each row execute function finance_private.set_updated_at();

create function public.finance_totals(p_start date, p_end date)
returns table (month date, kind text, category_id uuid, amount_cents text)
language sql stable security invoker set search_path = '' as $$
  select date_trunc('month', t.occurred_on::timestamp)::date, t.kind, t.category_id, sum(t.amount_cents)::text
  from public.transactions t
  where t.user_id = (select auth.uid()) and t.status = 'posted'
    and t.occurred_on >= p_start and t.occurred_on < p_end and t.kind in ('expense', 'income')
  group by 1, 2, 3;
$$;

create function public.finance_net(p_start date, p_end date)
returns text language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(case t.kind when 'income' then t.amount_cents else -t.amount_cents end), 0)::text
  from public.transactions t
  where t.user_id = (select auth.uid()) and t.status = 'posted'
    and t.occurred_on >= p_start and t.occurred_on < p_end and t.kind in ('expense', 'income');
$$;

-- Páginas de exportação precisam compartilhar um único snapshot para evitar saltos
-- ou duplicatas se o usuário alterar o extrato em outra sessão durante o download.
create function public.finance_export() returns text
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

insert into public.categories (name, kind, icon, color) values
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
  ('Resgate', 'transfer', 'arrows', '#65798B');
