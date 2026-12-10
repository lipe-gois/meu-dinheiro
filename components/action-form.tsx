'use client';

import { useActionState, type ReactNode } from 'react';
import { FlowButton } from '@/components/ui/flow-button';
import { initialState, type ActionState } from '@/lib/action-state';

export function ActionFeedback({ state }: { state: ActionState }) {
  return <>
    {state.error && <p role="alert" className="notice notice-error">{state.error}</p>}
    {state.message && <p role="status" className="notice">{state.message}</p>}
  </>;
}

export function ActionForm({ action, children, label, className = 'button-primary', flow = false }: {
  action: (previous: ActionState, form: FormData) => Promise<ActionState>;
  children?: ReactNode; label: string; className?: string; flow?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, initialState);
  const buttonLabel = pending ? 'Aguarde…' : label;
  return <form action={submit} className="stack">
    {children}
    <ActionFeedback state={state} />
    {flow ? <FlowButton type="submit" variant="primary" text={buttonLabel} disabled={pending} />
      : <button className={'button ' + className} disabled={pending}>{buttonLabel}</button>}
  </form>;
}
