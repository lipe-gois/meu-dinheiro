import { type NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/auth/origin';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const origin = appOrigin();
  const db = await createServerSupabase();
  if (!db || !code) return NextResponse.redirect(new URL('/login?motivo=link', origin));
  const { data, error } = await db.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL('/login?motivo=link', origin));

  const recovery = request.nextUrl.searchParams.get('fluxo') === 'recuperacao';
  const response = NextResponse.redirect(new URL(recovery ? '/redefinir-senha' : '/app', origin));
  response.headers.set('Cache-Control', 'private, no-store');
  if (recovery) {
    response.cookies.set('md-recovery', data.user.id, { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: 600 });
  }
  return response;
}
