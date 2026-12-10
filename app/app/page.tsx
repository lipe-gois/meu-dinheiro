import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from 'lucide-react';
import { requireProfile } from '@/lib/auth/session';
import { categoriesFor, netFor, recentFor, totalsFor } from '@/lib/finance/data';
import { localDate, monthRange, selectMonth, shiftDate, shortDate } from '@/lib/finance/dates';
import { param, type Search } from '@/lib/finance/model';
import { brl } from '@/lib/finance/money';
import { summarize } from '@/lib/finance/summary';
import { Distribution, EmptyEntries, Entries, MonthForm, PageHeading, PeriodHeading } from '@/components/finance-ui';
import { ShaderBackground } from '@/components/ui/simplex-noise-first-contact';
import { FlowLink } from '@/components/ui/flow-button';

export const metadata = { title: 'Visão geral' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  const { db, profile } = await requireProfile();
  const search = await searchParams;
  const today = localDate(profile.timezone);
  const month = selectMonth(param(search, 'month'), today);
  const { start, end } = monthRange(month);
  const opening = profile.opening_amount_cents;
  const base = profile.opening_as_of_date;
  const [categories, totals, entries, netSinceBase] = await Promise.all([
    categoriesFor(db), totalsFor(db, start, end), recentFor(db, month),
    base && base <= today ? netFor(db, base, shiftDate(today, 1)) : null,
  ]);
  const { income, expense, net, byCategory } = summarize(totals);

  return <div className="page-stack">
    <section className="dashboard-hero" aria-label="Visão geral">
      <ShaderBackground className="dashboard-shader" />
      <div className="dashboard-hero-content">
        <PageHeading title={'Olá, ' + profile.display_name + '!'} copy="Acompanhe o que entrou e saiu do seu bolso.">
          <FlowLink href="/app/novo" text="Adicionar lançamento" icon={<Plus size={18} aria-hidden />} />
        </PageHeading>
        {param(search, 'salvo') === '1' && <p className="notice" role="status">Movimentação registrada.</p>}
        <div className="row spread flex-wrap"><MonthForm month={month} /><Link className="text-link small" href={'/app/relatorios?month=' + month}>Ver relatórios</Link></div>
        <section aria-label="Resumo mensal" className="metrics">
          <article className="card metric metric-main"><Wallet size={21} aria-hidden /><span className="metric-label">Resultado do mês</span><strong>{brl(net)}</strong><PeriodHeading month={month} /></article>
          <article className="card metric"><ArrowDownLeft size={21} className="positive" aria-hidden /><span className="metric-label">Entradas</span><strong>{brl(income)}</strong></article>
          <article className="card metric"><ArrowUpRight size={21} className="negative" aria-hidden /><span className="metric-label">Despesas</span><strong>{brl(expense)}</strong></article>
        </section>
      </div>
    </section>
    {opening !== null && base && netSinceBase !== null && <section className="card stack">
      <div className="panel-heading"><h2>Saldo calculado</h2><strong>{brl(BigInt(opening) + netSinceBase)}</strong></div>
      <p className="small">Saldo inicial de {shortDate(base)} mais entradas e menos despesas até {shortDate(today)}, com base nos seus registros.</p>
    </section>}
    <div className="dashboard-grid">
      <section className="card stack"><h2>Despesas por categoria</h2><Distribution categories={categories} amounts={byCategory} total={expense} /></section>
      <section className="card stack">
        <div className="panel-heading"><h2>Últimas movimentações</h2><Link className="text-link small" href={'/app/movimentacoes?month=' + month}>Ver extrato</Link></div>
        {entries.length > 0 ? <Entries entries={entries} categories={categories} /> : <EmptyEntries />}
      </section>
    </div>
  </div>;
}
