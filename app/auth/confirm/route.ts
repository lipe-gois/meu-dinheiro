import { type NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/auth/origin';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const origin = appOrigin();
  const db = await createServerSupabase();
  if (!db || !token_hash || (type !== 'email' && type !== 'recovery')) {
    return NextResponse.redirect(new URL('/login?motivo=link', origin));
  }
  const { data, error } = await db.auth.verifyOtp({ type, token_hash });
  if (error || !data.user) return NextResponse.redirect(new URL('/login?motivo=link', origin));

  const response = NextResponse.redirect(new URL(type === 'recovery' ? '/redefinir-senha' : '/app', origin));
  response.headers.set('Cache-Control', 'private, no-store');
  if (type === 'recovery') {
    response.cookies.set('md-recovery', data.user.id, { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: 600 });
  }
  return response;
}
