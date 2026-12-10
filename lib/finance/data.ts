import 'server-only';
import { monthRange } from './dates';
import { kinds, sources, param, type Budget, type Category, type Search, type Transaction } from './model';
import type { TotalRow } from './summary';
import type { createServerSupabase } from '@/lib/supabase/server';
import { uuid } from '@/lib/validation/forms';

type Db = NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>;
const transactionFields = 'id,kind,source,amount_cents,description,category_id,occurred_on';
export const pageSize = 15;

export async function categoriesFor(db: Db) {
  const { data, error } = await db.from('categories').select('id,name,kind,color,icon').eq('is_active', true).order('name').returns<Category[]>();
  if (error) throw new Error('Falha ao carregar categorias.');
  return data;
}

export async function totalsFor(db: Db, start: string, end: string) {
  const { data, error } = await db.rpc('finance_totals', { p_start: start, p_end: end });
  if (error || !Array.isArray(data)) throw new Error('Falha ao calcular totais.');
  return data as TotalRow[];
}

export async function netFor(db: Db, start: string, end: string) {
  const { data, error } = await db.rpc('finance_net', { p_start: start, p_end: end });
  if (error || typeof data !== 'string') throw new Error('Falha ao calcular saldo.');
  return BigInt(data);
}

export async function budgetsFor(db: Db, month: string) {
  const { data, error } = await db.from('budgets').select('id,category_id,month,limit_cents').eq('month', month + '-01').order('id').returns<Budget[]>();
  if (error) throw new Error('Falha ao carregar metas.');
  return data;
}

export async function recentFor(db: Db, month: string) {
  const { start, end } = monthRange(month);
  const { data, error } = await db.from('transactions').select(transactionFields)
    .gte('occurred_on', start).lt('occurred_on', end)
    .order('occurred_on', { ascending: false }).order('id', { ascending: false }).limit(5).returns<Transaction[]>();
  if (error) throw new Error('Falha ao carregar movimentações.');
  return data;
}

export async function transactionFor(db: Db, id: string) {
  const { data, error } = await db.from('transactions').select(transactionFields).eq('id', id).maybeSingle<Transaction>();
  if (error) throw new Error('Falha ao carregar movimentação.');
  return data;
}

export function readFilters(search: Search) {
  const kind = kinds.find((value) => value === param(search, 'kind')) ?? '';
  const source = sources.find((value) => value === param(search, 'source')) ?? '';
  const category = uuid.safeParse(param(search, 'category'));
  const rawPage = Number(param(search, 'page'));
  return {
    kind, source, category: category.success ? category.data : '',
    search: param(search, 'search').trim().slice(0, 100),
    page: Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100_000) : 1,
  };
}

export async function transactionsFor(db: Db, month: string, filters: ReturnType<typeof readFilters>) {
  const { start, end } = monthRange(month);
  const from = (filters.page - 1) * pageSize;
  let query = db.from('transactions').select(transactionFields, { count: 'exact' })
    .gte('occurred_on', start).lt('occurred_on', end);
  if (filters.kind) query = query.eq('kind', filters.kind);
  if (filters.category) query = query.eq('category_id', filters.category);
  if (filters.source) query = query.eq('source', filters.source);
  if (filters.search) {
    const needle = filters.search.replace(/[\\%_*]/g, '\\$&');
    query = query.ilike('description', '%' + needle + '%');
  }
  const { data, count, error } = await query.order('occurred_on', { ascending: false })
    .order('id', { ascending: false }).range(from, from + pageSize - 1).returns<Transaction[]>();
  if (error && error.code !== 'PGRST103') throw new Error('Falha ao carregar extrato.');
  return { entries: data ?? [], count: count ?? 0 };
}
