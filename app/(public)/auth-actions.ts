'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { AuthError } from '@supabase/supabase-js';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/auth/origin';
import { emailSchema, fields, passwordSchema, registrationPasswordSchema } from '@/lib/validation/forms';
import type { ActionState } from '@/lib/action-state';

const unavailable = { error: 'A conexão com o serviço de contas ainda precisa ser configurada.' };
const otpLifetimeMs = 10 * 60 * 1000;
const otpResendDelayMs = 60 * 1000;
const otpMaxAttempts = 5;

function signupCodeHash(email: string, code: string, secret: string) {
  return createHmac('sha256', secret).update(`${email}:${code}`).digest('hex');
}

async function sendSignupCode(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return false;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Confirme sua conta no Meu Dinheiro',
      text: `Seu código para confirmar a conta é ${code}. Ele expira em 10 minutos. Se você não pediu a criação de conta, ignore esta mensagem.`,
      html: `<h2>Confirme seu e-mail</h2><p>Use este código de 4 dígitos para confirmar sua conta no Meu Dinheiro:</p><p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p><p>O código expira em 10 minutos.</p><p>Se você não criou uma conta, ignore esta mensagem.</p>`,
    }),
    cache: 'no-store',
  });
  return response.ok;
}

function emailError(error: AuthError, fallback: string): ActionState {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
    return { error: 'Muitas solicitações em pouco tempo. Aguarde antes de pedir outro link.' };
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
  const admin = createAdminSupabase();
  if (!admin) return { error: 'Falta configurar a chave administrativa do Supabase no servidor.' };
  if (!process.env.SUPABASE_SECRET_KEY) return { error: 'Falta configurar a chave administrativa do Supabase no servidor.' };
  const normalizedEmail = validEmail.data.toLowerCase();
  const now = Date.now();
  const { data: existingChallenge } = await admin.from('signup_email_challenges')
    .select('user_id, last_sent_at').eq('email', normalizedEmail).maybeSingle();
  if (existingChallenge && now - new Date(existingChallenge.last_sent_at).getTime() < otpResendDelayMs) {
    return { error: 'Aguarde um minuto antes de pedir outro código.' };
  }

  let userId = existingChallenge?.user_id as string | undefined;
  let createdUser = false;
  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password: validPassword.data, email_confirm: false });
    if (error) return { error: 'Não foi possível iniciar o cadastro. Confira os dados e tente novamente.' };
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email: normalizedEmail, password: validPassword.data, email_confirm: false });
    if (error || !data.user) return { error: 'Não foi possível iniciar o cadastro. Confira os dados ou entre se já tiver conta.' };
    userId = data.user.id;
    createdUser = true;
  }
  if (!userId) return { error: 'Não foi possível iniciar o cadastro. Tente novamente.' };

  const code = randomInt(0, 10_000).toString().padStart(4, '0');
  const secret = process.env.SUPABASE_SECRET_KEY;
  const expiresAt = new Date(now + otpLifetimeMs).toISOString();
  const { error: saveError } = await admin.from('signup_email_challenges').upsert({
    user_id: userId,
    email: normalizedEmail,
    code_hash: signupCodeHash(normalizedEmail, code, secret),
    expires_at: expiresAt,
    last_sent_at: new Date(now).toISOString(),
    attempts: 0,
  }, { onConflict: 'email' });
  if (saveError) {
    if (createdUser) await admin.auth.admin.deleteUser(userId);
    return { error: 'Não foi possível preparar a confirmação. Tente novamente mais tarde.' };
  }
  let sent = false;
  try { sent = await sendSignupCode(normalizedEmail, code); } catch { sent = false; }
  if (sent) redirect(`/cadastro/confirmar?email=${encodeURIComponent(normalizedEmail)}`);
  if (createdUser) {
    await admin.from('signup_email_challenges').delete().eq('email', normalizedEmail);
    await admin.auth.admin.deleteUser(userId);
  }
  return { error: 'Não foi possível enviar o e-mail de confirmação. Confira a configuração do Resend e tente novamente.' };
}

export async function confirmRegistration(_: ActionState, form: FormData): Promise<ActionState> {
  const { email, code } = fields(form, 'email', 'code');
  const validEmail = emailSchema.safeParse(email.trim());
  if (!validEmail.success) return { error: 'E-mail inválido. Volte ao cadastro e tente novamente.' };
  if (!/^\d{4}$/.test(code)) return { error: 'Informe o código de 4 dígitos enviado para seu e-mail.' };
  const admin = createAdminSupabase();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!admin || !secret) return { error: 'A confirmação precisa de configuração administrativa no servidor.' };
  const normalizedEmail = validEmail.data.toLowerCase();
  const { data: challenge, error: challengeError } = await admin.from('signup_email_challenges')
    .select('user_id, code_hash, expires_at, attempts').eq('email', normalizedEmail).maybeSingle();
  if (challengeError || !challenge) return { error: 'Código inválido ou expirado. Volte ao cadastro para solicitar outro.' };
  if (new Date(challenge.expires_at).getTime() <= Date.now()) {
    return { error: 'O código expirou. Volte ao cadastro para solicitar outro.' };
  }
  if (challenge.attempts >= otpMaxAttempts) return { error: 'Limite de tentativas atingido. Volte ao cadastro para pedir um novo código.' };
  const expected = Buffer.from(challenge.code_hash, 'hex');
  const received = Buffer.from(signupCodeHash(normalizedEmail, code, secret), 'hex');
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    await admin.from('signup_email_challenges').update({ attempts: challenge.attempts + 1 })
      .eq('email', normalizedEmail).eq('attempts', challenge.attempts);
    return { error: 'Código inválido. Confira o e-mail e tente novamente.' };
  }
  const { error } = await admin.auth.admin.updateUserById(challenge.user_id, { email_confirm: true });
  if (error) return { error: 'Não foi possível confirmar a conta agora. Tente novamente.' };
  await admin.from('signup_email_challenges').delete().eq('email', normalizedEmail);
  redirect('/login?motivo=conta-confirmada');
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
  const parsed = passwordSchema.safeParse(password);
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
