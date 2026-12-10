import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { requireSession } from '@/lib/auth/session';

export const metadata = { title: 'Redefinir senha' };
export const dynamic = 'force-dynamic';

export default async function ResetPassword() {
  const { user } = await requireSession();
  if ((await cookies()).get('md-recovery')?.value !== user.id) redirect('/recuperar-senha');
  return <AuthForm mode="reset" />;
}
