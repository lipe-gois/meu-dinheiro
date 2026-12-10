import Link from 'next/link';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ClipboardList, Plus } from 'lucide-react';
import { CalendarInput } from '@/components/calendar-input';
import { FlowLink } from '@/components/ui/flow-button';
import { brl, percent } from '@/lib/finance/money';
import { monthLabel, shortDate } from '@/lib/finance/dates';
import { kindLabels, sourceLabels, type Category, type Transaction } from '@/lib/finance/model';

export function PageHeading({ title, copy, children }: { title: string; copy?: string; children?: React.ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1>{copy && <p>{copy}</p>}</div>{children}</header>;
}

export function MonthForm({ month }: { month: string }) {
  return <form className="month-form">
    <label className="field">Mês de referência<CalendarInput name="month" type="month" min="1900-01" max="2199-12" defaultValue={month} required /></label>
    <button className="button button-outline">Ver mês</button>
  </form>;
}

export function EmptyEntries({ filtered = false }: { filtered?: boolean }) {
  return <div className="empty"><ClipboardList size={25} aria-hidden />
    <h3>{filtered ? 'Nenhum lançamento com esses filtros' : 'Nenhum lançamento neste mês'}</h3>
    <p>{filtered ? 'Experimente limpar os filtros ou mudar o mês.' : 'Registre uma receita ou despesa para começar a acompanhar seu dinheiro.'}</p>
    {!filtered && <FlowLink href="/app/novo" text="Adicionar lançamento" icon={<Plus size={17} aria-hidden />} showArrows={false} />}
  </div>;
}

export function Entries({ entries, categories }: { entries: Transaction[]; categories: Category[] }) {
  const byId = new Map(categories.map((category) => [category.id, category.name]));
  const icons = { expense: ArrowUpRight, income: ArrowDownLeft, transfer: ArrowLeftRight };
  return <ul className="entry-list">
    {entries.map((entry) => {
      const Icon = icons[entry.kind];
      const sign = entry.kind === 'expense' ? '−' : entry.kind === 'income' ? '+' : '';
      const color = entry.kind === 'expense' ? 'negative' : entry.kind === 'income' ? 'positive' : '';
      return <li className="entry" key={entry.id}>
        <span className="entry-icon"><Icon size={18} aria-hidden /></span>
        <div className="entry-copy"><strong><Link className="text-link" href={'/app/movimentacoes/' + entry.id}>{entry.description}</Link></strong>
          <small>{shortDate(entry.occurred_on)} · {byId.get(entry.category_id) ?? kindLabels[entry.kind]} · {sourceLabels[entry.source]}</small>
        </div>
        <span className={'entry-value ' + color}>{sign}{brl(entry.amount_cents)}</span>
      </li>;
    })}
  </ul>;
}

export function Distribution({ categories, amounts, total }: { categories: Category[]; amounts: Map<string, bigint>; total: bigint }) {
  const rows = categories.filter(({ id }) => amounts.has(id)).sort((a, b) => {
    const left = amounts.get(a.id)!;
    const right = amounts.get(b.id)!;
    return left === right ? a.name.localeCompare(b.name, 'pt-BR') : left > right ? -1 : 1;
  });
  if (rows.length === 0) return <p className="small">Quando houver despesas neste mês, a distribuição aparece aqui.</p>;
  return <ul className="stack" aria-label="Distribuição de despesas">
    {rows.map(({ id, name, color }) => {
      const value = amounts.get(id)!;
      const share = percent(value, total);
      return <li className="chart-row" key={id}>
        <div className="row spread"><span>{name}</span><strong>{brl(value)} <span className="muted small">({share}%)</span></strong></div>
        <div className="chart-track" aria-hidden><span className="chart-fill" style={{ background: color, width: share + '%' }} /></div>
      </li>;
    })}
  </ul>;
}

export function PeriodHeading({ month }: { month: string }) {
  return <span className="muted small">{monthLabel(month)}</span>;
}
