'use client';

import { useActionState, useState } from 'react';
import { ActionFeedback, ActionForm } from '@/components/action-form';
import { CalendarInput } from '@/components/calendar-input';
import { FlowButton } from '@/components/ui/flow-button';
import { LiquidMetalButton } from '@/components/ui/liquid-metal-button';
import { previewTransaction, saveTransaction, type PreviewState } from '@/app/finance-actions';
import { initialState } from '@/lib/action-state';
import { kinds, kindLabels, type Category, type Kind, type Source } from '@/lib/finance/model';
import type { Draft } from '@/lib/finance/parse';

export function TransactionForm({ categories, draft, source, id, today }: {
  categories: Category[]; draft: Draft; source: Source; id?: string; today: string;
}) {
  const [kind, setKind] = useState<Kind | ''>(draft.kind);
  const [category, setCategory] = useState(draft.category);
  const [amount, setAmount] = useState(draft.amount);
  const [day, setDay] = useState(draft.day);
  const [description, setDescription] = useState(draft.description);
  const [state, action, pending] = useActionState(saveTransaction.bind(null, id ?? null), initialState);
  const submitLabel = pending ? 'Salvando…' : id ? 'Salvar alterações' : source === 'text' ? 'Confirmar lançamento' : 'Salvar lançamento';
  return <form action={action} className="stack">
    <input type="hidden" name="source" value={source} />
    <div className="form-grid">
      <label className="field">Tipo<select name="kind" value={kind} onChange={(event) => {
        setKind(event.target.value as Kind | '');
        setCategory('');
      }} required>
        <option value="">Selecione</option>{kinds.map((key) => <option key={key} value={key}>{kindLabels[key]}</option>)}
      </select></label>
      <label className="field">Valor em reais<input name="amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: 35,90" maxLength={24} required /></label>
      <div className="form-wide-mobile">
        <label className="field">Data<CalendarInput type="date" name="day" min="1900-01-01" max="2199-12-31" value={day} onChange={(event) => setDay(event.target.value)} required /></label>
        {!id && !day && <button type="button" className="text-link small" style={{ minHeight: 44 }} onClick={() => setDay(today)}>Usar hoje</button>}
      </div>
      <label className="field form-wide-mobile">Categoria<select name="category" value={category} onChange={(event) => setCategory(event.target.value)} disabled={!kind} required>
        <option value="">{kind ? 'Selecione' : 'Escolha o tipo primeiro'}</option>
        {categories.filter((item) => item.kind === kind).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label className="field form-wide">Descrição<input name="description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: almoço" maxLength={160} required /></label>
    </div>
    {kind === 'transfer' && <p className="small notice">Transferências, aplicações e resgates ficam no extrato e não entram nos totais de receitas e despesas.</p>}
    <ActionFeedback state={state} />
    <LiquidMetalButton type="submit" label={submitLabel} disabled={pending} />
  </form>;
}

export function DescribeForm({ categories, today }: { categories: Category[]; today: string }) {
  const [state, action, pending] = useActionState<PreviewState, FormData>(previewTransaction, initialState);
  const [text, setText] = useState('');
  return <div className="stack">
    <form action={action} className="stack">
      <label className="field">Descreva a movimentação<textarea name="text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Ex.: Gastei R$ 35,90 no almoço ontem" maxLength={400} required /></label>
      <ActionFeedback state={state} />
      <FlowButton type="submit" text={pending ? 'Preparando…' : 'Gerar prévia'} disabled={pending} />
    </form>
    {state.draft && <section className="stack">
      <div><h2>Revise o lançamento</h2><p className="small">Confirme os campos preenchidos e complete os que ficaram em branco.</p></div>
      <TransactionForm key={state.revision} categories={categories} draft={state.draft} source="text" today={today} />
    </section>}
  </div>;
}

export function DeleteTransactionForm({ action }: { action: Parameters<typeof ActionForm>[0]['action'] }) {
  return <details className="stack">
    <summary className="text-link" style={{ cursor: 'pointer', minHeight: 44 }}>Excluir movimentação</summary>
    <ActionForm action={action} label="Confirmar exclusão" className="button-danger">
      <label className="row small"><input type="checkbox" name="confirm" required /> Excluir esta movimentação definitivamente</label>
    </ActionForm>
  </details>;
}
