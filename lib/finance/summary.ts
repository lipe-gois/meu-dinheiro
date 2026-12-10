import type { Kind } from './model';

export type TotalRow = { month: string; kind: Kind; category_id: string; amount_cents: string };

export function summarize(rows: TotalRow[]) {
  let income = 0n;
  let expense = 0n;
  const byCategory = new Map<string, bigint>();
  for (const row of rows) {
    const amount = BigInt(row.amount_cents);
    if (row.kind === 'income') income += amount;
    if (row.kind === 'expense') {
      expense += amount;
      byCategory.set(row.category_id, (byCategory.get(row.category_id) ?? 0n) + amount);
    }
  }
  return { income, expense, net: income - expense, byCategory };
}

export function budgetState(spent: bigint, limit: number) {
  const cents = BigInt(limit);
  if (spent > cents) return 'Limite ultrapassado';
  if (spent === cents) return 'Limite atingido';
  if (spent * 5n >= cents * 4n) return 'Perto do limite';
  return 'Dentro do limite';
}
