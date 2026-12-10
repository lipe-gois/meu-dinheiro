import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import { profileColumns } from '@/lib/supabase/profile-columns';
import type { Profile } from '@/lib/finance/model';

export const signedIn = cache(async () => {
  const db = await createServerSupabase();
  if (!db) return null;
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  return { db, user: data.user };
});

export async function requireSession() {
  const session = await signedIn();
  if (!session) redirect('/login?motivo=acesso');
  return session;
}

export async function getProfile(db: NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>, id: string) {
  const { data, error } = await db.from('profiles')
    .select(profileColumns.select)
    .eq('id', id).maybeSingle<Profile>();
  if (error) throw new Error('Falha ao acessar perfil.');
  return data;
}

export const requireProfile = cache(async () => {
  const session = await requireSession();
  const profile = await getProfile(session.db, session.user.id);
  if (!profile) redirect('/onboarding');
  return { ...session, profile };
});
