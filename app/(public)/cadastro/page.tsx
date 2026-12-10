import { AuthForm } from '@/components/auth-form';

export const metadata = { title: 'Criar conta' };

export default async function Register({ searchParams }: { searchParams: Promise<{ confirmar?: string }> }) {
  const { confirmar } = await searchParams;
  return confirmar ? <AuthForm mode="verify" email={confirmar} /> : <AuthForm mode="register" />;
}
