import { expect, test } from 'vitest';
import { parseDescription } from '@/lib/finance/parse';
import type { Category } from '@/lib/finance/model';

const categories: Category[] = [
  { id: 'comida', name: 'Comida', kind: 'expense', icon: 'utensils', color: '#4F8363' },
  { id: 'aplicacao', name: 'Aplicação', kind: 'transfer', icon: 'chart', color: '#65798B' },
];

test('estrutura uma descrição com data relativa no fuso já resolvido pelo servidor', () => {
  expect(parseDescription('Gastei R$ 35,90 no almoço ontem', '2026-12-01', categories)).toEqual({
    kind: 'expense', amount: '35,90', day: '2026-11-30', category: 'comida', description: 'Gastei no almoço',
  });
});

test('mantém em aberto data, valor e tipo quando faltam informações ou há ambiguidade', () => {
  expect(parseDescription('Recebi ou gastei 35 ou 45 no dia 10/11', '2026-12-01', categories))
    .toMatchObject({ amount: '', day: '', kind: '', category: '' });
  expect(parseDescription('Gastei R$ -30 na comida dia 2026-02-31', '2026-12-01', categories))
    .toMatchObject({ amount: '', day: '' });
  expect(parseDescription('Gastei -R$ 30 ontem', '2026-12-01', categories).amount).toBe('');
  expect(parseDescription('Gastei R$ 30 ou 40 ontem', '2026-12-01', categories).amount).toBe('');
});

test('identifica aplicação como transferência', () => {
  expect(parseDescription('Aplicação de 100 hoje', '2026-12-01', categories))
    .toMatchObject({ kind: 'transfer', amount: '100', day: '2026-12-01', category: 'aplicacao' });
});
