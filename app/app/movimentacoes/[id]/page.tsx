import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { categoriesFor, transactionFor } from '@/lib/finance/data';
import { localDate } from '@/lib/finance/dates';
import { moneyInput } from '@/lib/finance/money';
import { uuid } from '@/lib/validation/forms';
import { sourceLabels } from '@/lib/finance/model';
import { deleteTransaction } from '@/app/finance-actions';
import { PageHeading } from '@/components/finance-ui';
import { DeleteTransactionForm, TransactionForm } from '@/components/transaction-form';

export const metadata = { title: 'Editar movimentação' };

export default async function EditTransaction({ params }: { params: Promise<{ id: string }> }) {
  const { db, profile } = await requireProfile();
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const [entry, categories] = await Promise.all([transactionFor(db, id), categoriesFor(db)]);
  if (!entry) notFound();
  return <div className="page-stack narrow">
    <PageHeading title="Editar movimentação" copy={'Origem do registro: ' + sourceLabels[entry.source]} />
    <Link href={'/app/movimentacoes?month=' + entry.occurred_on.slice(0, 7)} className="text-link">Voltar ao extrato</Link>
    <section className="card"><TransactionForm categories={categories} today={localDate(profile.timezone)} source={entry.source} id={id}
      draft={{ kind: entry.kind, amount: moneyInput(entry.amount_cents), day: entry.occurred_on, category: entry.category_id, description: entry.description }} /></section>
    <section className="card"><DeleteTransactionForm action={deleteTransaction.bind(null, id)} /></section>
  </div>;
}
