import { AuthForm } from '@/components/auth-form';

export const metadata = { title: 'Entrar' };
const messages = {
  acesso: 'Entre na sua conta para acessar o app.',
  link: 'Este link está inválido ou expirou. Solicite um novo se precisar.',
  'senha-atualizada': 'Senha atualizada. Entre com a nova senha.',
  'conta-confirmada': 'E-mail confirmado. Entre com sua conta para continuar.',
  'conta-excluida': 'Sua conta e os dados ativos foram excluídos.',
} as const;

export default async function Login({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams;
  return <AuthForm mode="login" notice={motivo && Object.hasOwn(messages, motivo) ? messages[motivo as keyof typeof messages] : undefined} />;
}
