import { Target } from 'lucide-react';
import { ActionForm } from '@/components/action-form';
import { MonthForm, PageHeading } from '@/components/finance-ui';
import { deleteBudget, saveBudget } from '@/app/finance-actions';
import { requireProfile } from '@/lib/auth/session';
import { budgetsFor, categoriesFor, totalsFor } from '@/lib/finance/data';
import { localDate, monthRange, selectMonth } from '@/lib/finance/dates';
import { param, type Search } from '@/lib/finance/model';
import { brl, moneyInput, percent } from '@/lib/finance/money';
import { budgetState, summarize } from '@/lib/finance/summary';

export const metadata = { title: 'Limites por categoria' };

export default async function Goals({ searchParams }: { searchParams: Promise<Search> }) {
  const { db, profile } = await requireProfile();
  const month = selectMonth(param(await searchParams, 'month'), localDate(profile.timezone));
  const { start, end } = monthRange(month);
  const [categories, budgets, rows] = await Promise.all([categoriesFor(db), budgetsFor(db, month), totalsFor(db, start, end)]);
  const { byCategory } = summarize(rows);
  const expenseCategories = categories.filter(({ kind }) => kind === 'expense');
  const unused = expenseCategories.filter(({ id }) => !budgets.some(({ category_id }) => category_id === id));

  return <div className="page-stack">
    <PageHeading title="Limites por categoria" copy="Defina quanto quer gastar em cada categoria e acompanhe o valor usado neste mês." />
    <MonthForm month={month} />
    {unused.length > 0 && <section className="card stack narrow" key={month}>
      <h2>Adicionar limite</h2>
      <ActionForm action={saveBudget} label="Salvar limite" flow>
        <input type="hidden" name="month" value={month} />
        <div className="form-grid">
          <label className="field">Categoria<select name="category" defaultValue="" required><option value="">Selecione</option>
            {unused.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label className="field">Limite em reais<input name="amount" inputMode="decimal" placeholder="Ex.: 200,00" maxLength={24} required /></label>
        </div>
      </ActionForm>
    </section>}
    {!budgets.length && <section className="card empty"><Target size={25} aria-hidden /><h2>Nenhum limite neste mês</h2><p>Escolha uma categoria e informe o limite de gastos para ela.</p></section>}
    {budgets.map((budget) => {
      const name = expenseCategories.find(({ id }) => id === budget.category_id)?.name ?? 'Categoria';
      const spent = byCategory.get(budget.category_id) ?? 0n;
      const progress = percent(spent, BigInt(budget.limit_cents));
      const status = budgetState(spent, budget.limit_cents);
      const warning = status !== 'Dentro do limite';
      return <section key={budget.id} className="card stack narrow">
        <div className="panel-heading"><h2>{name}</h2><span className={'pill ' + (warning ? 'pill-warn' : '')}>{status}</span></div>
        <div className="row spread flex-wrap"><span>{brl(spent)} de {brl(budget.limit_cents)}</span><strong>{progress}% utilizado</strong></div>
        <div role="progressbar" aria-label={name} aria-valuenow={Math.min(progress, 100)} aria-valuetext={progress + '% utilizado'} className="chart-track">
          <span className={warning ? 'chart-fill chart-fill-warning' : 'chart-fill'} style={{ width: Math.min(progress, 100) + '%' }} />
        </div>
        <details><summary className="text-link" style={{ cursor: 'pointer', minHeight: 44 }}>Gerenciar limite de {name}</summary>
          <div className="stack">
            <ActionForm action={saveBudget} label="Atualizar limite" className="button-outline">
              <input type="hidden" name="month" value={month} />
              <input type="hidden" name="category" value={budget.category_id} />
              <label className="field">Limite em reais<input name="amount" inputMode="decimal" defaultValue={moneyInput(budget.limit_cents)} maxLength={24} required /></label>
            </ActionForm>
            <ActionForm action={deleteBudget.bind(null, budget.id)} label="Remover meta" className="button-danger" />
          </div>
        </details>
      </section>;
    })}
  </div>;
}
