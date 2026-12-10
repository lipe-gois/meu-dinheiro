import { Distribution, MonthForm, PageHeading, PeriodHeading } from '@/components/finance-ui';
import { requireProfile } from '@/lib/auth/session';
import { categoriesFor, totalsFor } from '@/lib/finance/data';
import { localDate, monthRange, selectMonth, shiftMonth } from '@/lib/finance/dates';
import { param, type Search } from '@/lib/finance/model';
import { brl, percent } from '@/lib/finance/money';
import { summarize } from '@/lib/finance/summary';

export const metadata = { title: 'Relatórios' };

export default async function Reports({ searchParams }: { searchParams: Promise<Search> }) {
  const { db, profile } = await requireProfile();
  const month = selectMonth(param(await searchParams, 'month'), localDate(profile.timezone));
  const months = Array.from({ length: 6 }, (_, index) => shiftMonth(month, index - 5));
  const [categories, totals] = await Promise.all([categoriesFor(db), totalsFor(db, months[0] + '-01', monthRange(month).end)]);
  const series = months.map((key) => ({ month: key, ...summarize(totals.filter((row) => row.month === key + '-01')) }));
  const ceiling = series.reduce((max, { income, expense }) => income > max || expense > max ? (income > expense ? income : expense) : max, 0n);
  const current = series[series.length - 1];

  return <div className="page-stack">
    <PageHeading title="Relatórios" copy="Compare suas entradas e despesas nos últimos seis meses até a competência selecionada." />
    <MonthForm month={month} />
    <div className="dashboard-grid">
      <section className="card stack"><h2>Evolução mensal</h2>
        {ceiling === 0n && <p className="small">Adicione entradas ou despesas para comparar este período.</p>}
        <ul className="stack">{series.map((point) => <li className="chart-row" key={point.month}>
          <strong><PeriodHeading month={point.month} /></strong>
          <div className="row spread"><span>Entradas</span><strong>{brl(point.income)}</strong></div>
          <div className="chart-track" aria-hidden><span className="chart-fill" style={{ width: percent(point.income, ceiling) + '%' }} /></div>
          <div className="row spread"><span>Despesas</span><strong>{brl(point.expense)}</strong></div>
          <div className="chart-track" aria-hidden><span className="chart-fill chart-fill-expense" style={{ width: percent(point.expense, ceiling) + '%' }} /></div>
        </li>)}</ul>
      </section>
      <section className="card stack"><h2>Despesas por categoria</h2><PeriodHeading month={month} /><Distribution categories={categories} amounts={current.byCategory} total={current.expense} /></section>
    </div>
  </div>;
}
