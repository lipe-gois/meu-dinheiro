import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireProfile } from '@/lib/auth/session';
import { localDate, monthRange, selectMonth } from '@/lib/finance/dates';
import { categoriesFor, pageSize, readFilters, totalsFor, transactionsFor } from '@/lib/finance/data';
import { kinds, kindLabels, param, sources, sourceLabels, type Search } from '@/lib/finance/model';
import { brl } from '@/lib/finance/money';
import { summarize } from '@/lib/finance/summary';
import { EmptyEntries, Entries, PageHeading } from '@/components/finance-ui';
import { CalendarInput } from '@/components/calendar-input';
import { FlowButton, FlowLink } from '@/components/ui/flow-button';

export const metadata = { title: 'Extrato' };

export default async function Statement({ searchParams }: { searchParams: Promise<Search> }) {
  const { db, profile } = await requireProfile();
  const search = await searchParams;
  const month = selectMonth(param(search, 'month'), localDate(profile.timezone));
  const filters = readFilters(search);
  const { start, end } = monthRange(month);
  const [categories, { entries, count }, totals] = await Promise.all([
    categoriesFor(db), transactionsFor(db, month, filters), totalsFor(db, start, end),
  ]);
  const { income, expense, net } = summarize(totals);
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const filtering = Boolean(filters.kind || filters.category || filters.search || filters.source);
  const href = (page: number) => {
    const query = new URLSearchParams({ month, page: String(page) });
    for (const key of ['kind', 'source', 'category', 'search'] as const) if (filters[key]) query.set(key, filters[key]);
    return '/app/movimentacoes?' + query;
  };

  return <div className="page-stack">
    <PageHeading title="Extrato" copy="Encontre e edite suas movimentações.">
      <FlowLink href="/app/novo" text="Adicionar lançamento" icon={<Plus size={18} aria-hidden />} showArrows={false} />
    </PageHeading>
    {param(search, 'salvo') === '1' && <p className="notice" role="status">Movimentação atualizada.</p>}
    {param(search, 'excluido') === '1' && <p className="notice" role="status">Movimentação excluída.</p>}
    <form className="card filter-grid">
      <label className="field form-wide-mobile">Mês de referência<CalendarInput type="month" name="month" min="1900-01" max="2199-12" defaultValue={month} /></label>
      <label className="field">Tipo<select name="kind" defaultValue={filters.kind}><option value="">Todos</option>{kinds.map((kind) => <option value={kind} key={kind}>{kindLabels[kind]}</option>)}</select></label>
      <label className="field">Categoria<select name="category" defaultValue={filters.category}><option value="">Todas</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label className="field">Origem<select name="source" defaultValue={filters.source}><option value="">Todas</option>{sources.map((source) => <option value={source} key={source}>{sourceLabels[source]}</option>)}</select></label>
      <label className="field form-wide">Buscar por descrição<input name="search" type="search" defaultValue={filters.search} maxLength={100} placeholder="Ex.: almoço" /></label>
      <div className="row flex-wrap form-wide"><FlowButton type="submit" variant="primary" text="Aplicar filtros" />{filtering && <Link className="button button-outline" href={'/app/movimentacoes?month=' + month}>Limpar filtros</Link>}</div>
    </form>
    <section className="card stack">
      <h2>Totais do mês</h2>
      <div className="row flex-wrap"><span>Entradas <strong>{brl(income)}</strong></span><span>Despesas <strong>{brl(expense)}</strong></span><span>Resultado <strong>{brl(net)}</strong></span></div>
    </section>
    <section className="card stack">
      <div className="panel-heading"><h2>Movimentações</h2><span className="small muted">{count} {count === 1 ? 'registro' : 'registros'}</span></div>
      {filters.page > pages ? <p>Página indisponível. <Link className="text-link" href={href(1)}>Voltar à primeira página</Link></p>
        : entries.length ? <Entries entries={entries} categories={categories} /> : <EmptyEntries filtered={filtering} />}
      {pages > 1 && filters.page <= pages && <nav className="row flex-wrap" aria-label="Paginação">
        {filters.page > 1 && <Link className="button button-outline" href={href(filters.page - 1)}>Anterior</Link>}
        <span className="small">Página {filters.page} de {pages}</span>
        {filters.page < pages && <Link className="button button-outline" href={href(filters.page + 1)}>Próxima</Link>}
      </nav>}
    </section>
  </div>;
}
