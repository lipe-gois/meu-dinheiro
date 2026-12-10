import { redirect } from 'next/navigation';
import { EmailConfirmationPage } from '@/components/email-confirmation-page';
import { emailSchema } from '@/lib/validation/forms';

export const metadata = { title: 'Confirme seu e-mail' };

export default async function ConfirmSignup({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const validEmail = emailSchema.safeParse(email ?? '');
  if (!validEmail.success) redirect('/cadastro');
  return <EmailConfirmationPage email={validEmail.data} />;
}
