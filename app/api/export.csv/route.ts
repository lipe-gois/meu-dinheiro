import { signedIn } from '@/lib/auth/session';
import { transactionCsv, type ExportRow } from '@/lib/finance/csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const session = await signedIn();
  if (!session) return new Response('Acesso negado.', { status: 401, headers });
  const { data, error } = await session.db.rpc('finance_export');
  if (error || typeof data !== 'string') return new Response('Não foi possível exportar.', { status: 503, headers });

  return new Response(transactionCsv(JSON.parse(data) as ExportRow[]), {
    headers: {
      ...headers,
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="meu-dinheiro-movimentacoes.csv"',
    },
  });
}
