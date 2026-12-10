'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import type { AuthError } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/auth/origin';
import { emailSchema, fields, registrationPasswordSchema } from '@/lib/validation/forms';
import type { ActionState } from '@/lib/action-state';

const unavailable = { error: 'A conexão com o serviço de contas ainda precisa ser configurada.' };
function emailError(error: AuthError, fallback: string): ActionState {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return { error: 'Muitas solicitações em pouco tempo. Aguarde antes de tentar novamente.' };
  }
  if (error.code === 'email_address_not_authorized' || (error.status ?? 0) >= 500) {
    return { error: 'O serviço de e-mail está indisponível no momento. Tente novamente mais tarde.' };
  }
  return { error: fallback };
}

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const { email, password } = fields(form, 'email', 'password');
  const validEmail = emailSchema.safeParse(email.trim());
  if (!validEmail.success || !password || password.length > 72) return { error: 'Confira o e-mail e a senha.' };
  const db = await createServerSupabase();
  if (!db) return unavailable;
  const { error } = await db.auth.signInWithPassword({ email: validEmail.data, password });
  if (error) return { error: 'Não foi possível entrar. Confira o e-mail e a senha e tente novamente.' };
  redirect('/app');
}

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  const { email, password } = fields(form, 'email', 'password');
  const validEmail = emailSchema.safeParse(email.trim());
  const validPassword = registrationPasswordSchema.safeParse(password);
  if (!validEmail.success) return { error: validEmail.error.issues[0].message };
  if (!validPassword.success) return { error: validPassword.error.issues[0].message };
  const db = await createServerSupabase();
  if (!db) return unavailable;
  const normalizedEmail = validEmail.data.toLowerCase();
  const { data, error } = await db.auth.signUp({ email: normalizedEmail, password: validPassword.data });
  if (error?.code === 'user_already_exists' || error?.code === 'email_exists') {
    return { error: 'Este e-mail já tem uma conta. Entre ou use a opção de recuperar senha.' };
  }
  if (error) return emailError(error, 'O Supabase não conseguiu enviar o código de confirmação. Tente novamente mais tarde.');

  // If this email already has an unconfirmed account, ask Supabase to resend its signup OTP.
  if (data.user?.identities?.length === 0) {
    const { error: resendError } = await db.auth.resend({ type: 'signup', email: normalizedEmail });
    if (resendError) return emailError(resendError, 'Não foi possível reenviar o código. Entre na conta ou tente recuperar a senha.');
  }
  if (!data.user) return { error: 'Não foi possível iniciar o cadastro. Tente novamente.' };
  redirect(`/cadastro/confirmar?email=${encodeURIComponent(normalizedEmail)}`);
}

export async function confirmRegistration(_: ActionState, form: FormData): Promise<ActionState> {
  const { email, code } = fields(form, 'email', 'code');
  const validEmail = emailSchema.safeParse(email.trim());
  if (!validEmail.success) return { error: 'E-mail inválido. Volte ao cadastro e tente novamente.' };
  if (!/^\d{6}$/.test(code)) return { error: 'Informe o código de 6 dígitos enviado para seu e-mail.' };
  const db = await createServerSupabase();
  if (!db) return unavailable;
  const { error } = await db.auth.verifyOtp({ email: validEmail.data.toLowerCase(), token: code, type: 'signup' });
  if (error) return { error: 'Código inválido ou expirado. Confira o e-mail ou peça um novo código.' };
  redirect('/app');
}

export async function resendRegistrationCode(_: ActionState, form: FormData): Promise<ActionState> {
  const validEmail = emailSchema.safeParse(fields(form, 'email').email.trim());
  if (!validEmail.success) return { error: 'E-mail inválido. Volte ao cadastro e tente novamente.' };
  const db = await createServerSupabase();
  if (!db) return unavailable;
  const { error } = await db.auth.resend({ type: 'signup', email: validEmail.data.toLowerCase() });
  if (error) return emailError(error, 'Não foi possível reenviar o código. Tente novamente mais tarde.');
  return { message: 'Se houver um cadastro pendente para esse e-mail, um novo código foi enviado.' };
}

export async function recover(_: ActionState, form: FormData): Promise<ActionState> {
  const validEmail = emailSchema.safeParse(fields(form, 'email').email.trim());
  if (!validEmail.success) return { error: validEmail.error.issues[0].message };
  const db = await createServerSupabase();
  if (!db) return unavailable;
  const { error } = await db.auth.resetPasswordForEmail(validEmail.data, { redirectTo: appOrigin() + '/auth/callback?fluxo=recuperacao' });
  if (error && error.code !== 'user_not_found') {
    return emailError(error, 'Não foi possível pedir um link de recuperação agora. Tente novamente mais tarde.');
  }
  return { message: 'Se houver uma conta com esse e-mail, enviaremos um link para redefinir a senha.' };
}

export async function resetPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { password, confirm } = fields(form, 'password', 'confirm');
  const parsed = registrationPasswordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (confirm !== password) return { error: 'As senhas precisam ser iguais.' };
  const db = await createServerSupabase();
  const store = await cookies();
  const token = store.get('md-recovery')?.value;
  if (!db || !token) return { error: 'Solicite um novo link de recuperação.' };
  const { data } = await db.auth.getUser();
  if (!data.user || data.user.id !== token) return { error: 'Solicite um novo link de recuperação.' };
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: 'Escolha uma senha diferente ou solicite um novo link.' };
  store.delete('md-recovery');
  await db.auth.signOut();
  redirect('/login?motivo=senha-atualizada');
}

export async function logout() {
  const db = await createServerSupabase();
  if (db) await db.auth.signOut({ scope: 'local' });
  (await cookies()).delete('md-recovery');
  redirect('/login');
}
