export const kinds = ['expense', 'income', 'transfer'] as const;
export type Kind = typeof kinds[number];
export const sources = ['manual', 'text'] as const;
export type Source = typeof sources[number];

export const kindLabels: Record<Kind, string> = {
  expense: 'Despesa', income: 'Receita', transfer: 'Transferência',
};
export const sourceLabels: Record<Source, string> = { manual: 'Formulário', text: 'Texto' };

export type Category = { id: string; name: string; kind: Kind; color: string; icon: string };
export type Transaction = {
  id: string; kind: Kind; source: Source; amount_cents: number; description: string;
  category_id: string; occurred_on: string;
};
export type Budget = { id: string; category_id: string; month: string; limit_cents: number };
export type Profile = {
  display_name: string; timezone: string; currency: 'BRL'; accepted_terms_version: string;
  opening_amount_cents: number | null; opening_as_of_date: string | null;
};
export type Search = Record<string, string | string[] | undefined>;

export function param(search: Search, key: string) {
  const value = search[key];
  return typeof value === 'string' ? value : '';
}
