'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireProfile, requireSession, getProfile } from '@/lib/auth/session';
import { createAdminSupabase } from '@/lib/supabase/server';
import { profileColumns } from '@/lib/supabase/profile-columns';
import { localDate } from '@/lib/finance/dates';
import { categoriesFor } from '@/lib/finance/data';
import { parseDescription, type Draft } from '@/lib/finance/parse';
import { budgetSchema, fields, profileSchema, termsVersion, transactionSchema, uuid } from '@/lib/validation/forms';
import type { ActionState } from '@/lib/action-state';
import { cookies } from 'next/headers';

function refreshFinance() {
  revalidatePath('/app', 'layout');
}

export async function saveProfile(onboarding: boolean, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireSession();
  const parsed = profileSchema.safeParse(fields(form, 'name', 'timezone', 'amount', 'day'));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const existing = await getProfile(db, user.id);
  if (!existing && (!onboarding || form.get('terms') !== 'on')) return { error: 'Aceite os termos para continuar.' };
  const { opening_as_of_date, opening_amount_cents, timezone, display_name } = parsed.data;
  if (opening_as_of_date && opening_as_of_date > localDate(timezone)) return { error: 'A data-base precisa ser hoje ou anterior.' };
  const preferences = {
    display_name,
    timezone,
    [profileColumns.openingAmount]: opening_amount_cents,
    [profileColumns.openingDate]: opening_as_of_date,
  };
  const result = existing
    ? await db.from('profiles').update(preferences).eq('id', user.id)
    : await db.from('profiles').upsert({
      ...preferences, id: user.id, [profileColumns.termsVersion]: termsVersion,
    }, { onConflict: 'id', ignoreDuplicates: true });
  if (result.error) return { error: 'Não foi possível salvar as preferências.' };
  refreshFinance();
  if (onboarding) redirect('/app');
  return { message: 'Preferências salvas.' };
}

export async function saveTransaction(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireProfile();
  const parsed = transactionSchema.safeParse(fields(form, 'kind', 'amount', 'day', 'description', 'category', 'source'));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { kind, amount, day, description, category, source } = parsed.data;
  const data = { kind, amount_cents: amount, occurred_on: day, description, category_id: category };
  if (id && !uuid.safeParse(id).success) return { error: 'Movimentação indisponível.' };
  const result = id
    ? await db.from('transactions').update(data).eq('id', id).eq('user_id', user.id).select('id').maybeSingle()
    : await db.from('transactions').insert({ ...data, source, user_id: user.id }).select('id').single();
  if (!result.data) return { error: result.error?.code === '23514' ? 'Confira se a categoria corresponde ao tipo e se a data está entre 1900 e 2199.' : 'Não foi possível salvar a movimentação.' };
  refreshFinance();
  redirect(id ? '/app/movimentacoes?month=' + day.slice(0, 7) + '&salvo=1' : '/app?month=' + day.slice(0, 7) + '&salvo=1');
}

export async function deleteTransaction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireProfile();
  if (form.get('confirm') !== 'on') return { error: 'Confirme a exclusão da movimentação.' };
  if (!uuid.safeParse(id).success) return { error: 'Movimentação indisponível.' };
  const { data, error } = await db.from('transactions').delete().eq('id', id).eq('user_id', user.id)
    .select('occurred_on').maybeSingle<{ occurred_on: string }>();
  if (error || !data) return { error: 'Não foi possível excluir a movimentação.' };
  refreshFinance();
  redirect('/app/movimentacoes?month=' + data.occurred_on.slice(0, 7) + '&excluido=1');
}

export type PreviewState = ActionState & { draft?: Draft; revision?: string };

export async function previewTransaction(_: PreviewState, form: FormData): Promise<PreviewState> {
  const { db, profile } = await requireProfile();
  const { text } = fields(form, 'text');
  if (!text.trim() || text.length > 400) return { error: 'Escreva uma descrição de até 400 caracteres.' };
  const draft = parseDescription(text, localDate(profile.timezone), await categoriesFor(db));
  return { draft, revision: crypto.randomUUID() };
}

export async function saveBudget(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireProfile();
  const parsed = budgetSchema.safeParse(fields(form, 'month', 'category', 'amount'));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { category, month, amount } = parsed.data;
  const { error } = await db.from('budgets').upsert({
    user_id: user.id, category_id: category, month: month + '-01', limit_cents: amount,
  }, { onConflict: 'user_id,category_id,month' });
  if (error) return { error: 'Não foi possível salvar o limite. Confira a categoria.' };
  refreshFinance();
  return { message: 'Limite salvo.' };
}

export async function deleteBudget(id: string): Promise<ActionState> {
  const { db, user } = await requireProfile();
  if (!uuid.safeParse(id).success) return { error: 'Limite indisponível.' };
  const { data, error } = await db.from('budgets').delete().eq('id', id).eq('user_id', user.id).select('id').maybeSingle();
  if (error || !data) return { error: 'Não foi possível remover o limite.' };
  refreshFinance();
  return { message: 'Limite removido.' };
}

export async function deleteAccount(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireSession();
  const { password, confirmation } = fields(form, 'password', 'confirmation');
  if (confirmation.trim() !== 'EXCLUIR' || !password || !user.email) return { error: 'Digite EXCLUIR e confirme sua senha.' };
  const admin = createAdminSupabase();
  if (!admin) return { error: 'A exclusão de conta ainda precisa ser habilitada neste ambiente.' };
  const { data, error } = await db.auth.signInWithPassword({ email: user.email, password });
  if (error || data.user?.id !== user.id) return { error: 'Confira sua senha para continuar.' };
  const deletion = await admin.auth.admin.deleteUser(user.id, false);
  if (deletion.error) return { error: 'Não foi possível excluir a conta agora.' };
  await db.auth.signOut({ scope: 'local' });
  (await cookies()).delete('md-recovery');
  redirect('/login?motivo=conta-excluida');
}
