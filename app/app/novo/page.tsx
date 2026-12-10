import Link from 'next/link';
import { PageHeading } from '@/components/finance-ui';
import { DescribeForm, TransactionForm } from '@/components/transaction-form';
import { requireProfile } from '@/lib/auth/session';
import { categoriesFor } from '@/lib/finance/data';
import { localDate } from '@/lib/finance/dates';
import { param, type Search } from '@/lib/finance/model';

export const metadata = { title: 'Novo lançamento' };

export default async function NewTransaction({ searchParams }: { searchParams: Promise<Search> }) {
  const { db, profile } = await requireProfile();
  const describe = param(await searchParams, 'modo') === 'texto';
  const categories = await categoriesFor(db);
  const today = localDate(profile.timezone);
  return <div className="page-stack narrow">
    <PageHeading title="Novo lançamento" copy="Registre uma despesa, uma receita ou uma transferência." />
    <nav className="tab-list" aria-label="Forma de registro">
      <Link href="/app/novo" aria-current={describe ? undefined : 'page'}>Formulário</Link>
      <Link href="/app/novo?modo=texto" aria-current={describe ? 'page' : undefined}>Descrever</Link>
    </nav>
    <section className="card">
      {describe ? <DescribeForm categories={categories} today={today} />
        : <TransactionForm categories={categories} today={today} source="manual" draft={{ kind: 'expense', amount: '', day: today, category: '', description: '' }} />}
    </section>
  </div>;
}
