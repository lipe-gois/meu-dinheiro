import { describe, expect, test } from 'vitest';
import { isDate, isMonth, localDate, monthRange, selectMonth } from '@/lib/finance/dates';
import { brl, maxCents, moneyInput, parseMoney, percent } from '@/lib/finance/money';
import { budgetState, summarize } from '@/lib/finance/summary';
import { transactionCsv } from '@/lib/finance/csv';

describe('valores em centavos', () => {
  test.each([['35,90', 3590], ['R$ 1.234,56', 123456], ['10', 1000], ['10,1', 1010], ['0,01', 1], ['9.999.999.999,99', maxCents]])('%s → %i', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });
  test.each(['-10', '1.5', '1,005', '1e3', '1,000.00', '', '10000000000,00'])('rejeita %s', (input) => {
    expect(parseMoney(input)).toBeNull();
  });
  test('formata centavos exatos e saldo inicial negativo', () => {
    expect(parseMoney('-10,23', true)).toBe(-1023);
    expect(moneyInput(-1023)).toBe('-10,23');
    expect(brl(123456)).toBe('R$ 1.234,56');
    expect(brl(-1n)).toBe('−R$ 0,01');
  });
});

test('competência inclui começo do mês e exclui o próximo mês', () => {
  expect(monthRange('2026-11')).toEqual({ start: '2026-11-01', end: '2026-12-01' });
  expect(monthRange('2026-12').end).toBe('2027-01-01');
  expect(isDate('2024-02-29')).toBe(true);
  expect(isDate('2026-02-29')).toBe(false);
  expect(isMonth('2026-13')).toBe(false);
  expect(selectMonth('2026-13', '2026-11-30')).toBe('2026-11');
  expect(localDate('America/Sao_Paulo', new Date('2026-12-01T01:00:00Z'))).toBe('2026-11-30');
});

test('soma consumo e receitas sem atribuir efeitos às transferências', () => {
  const month = '2026-11-01';
  const summary = summarize([
    { month, kind: 'income', amount_cents: '100000', category_id: 'mesada' },
    { month, kind: 'expense', amount_cents: '25000', category_id: 'comida' },
    { month, kind: 'expense', amount_cents: '10000', category_id: 'comida' },
    { month, kind: 'transfer', amount_cents: '99999', category_id: 'aplicacao' },
  ]);
  expect(summary).toMatchObject({ income: 100000n, expense: 35000n, net: 65000n, byCategory: new Map([['comida', 35000n]]) });
});

test('metas informam o percentual e avisam a partir de 80%', () => {
  expect(percent(15000n, 20000n)).toBe(75);
  expect(budgetState(15000n, 20000)).toBe('Dentro do limite');
  expect(budgetState(16000n, 20000)).toBe('Perto do limite');
  expect(budgetState(20000n, 20000)).toBe('Limite atingido');
  expect(budgetState(22000n, 20000)).toBe('Limite ultrapassado');
});

test('gera CSV compatível com centavos e preserva aspas sem fórmulas executáveis', () => {
  const csv = transactionCsv([['2026-11-30', 'expense', 'Comida', ' =HYPERLINK("x")', 3590, 'manual']]);
  expect(csv).toContain('\uFEFFData;Tipo;Categoria;Descrição;Valor (BRL);Origem\r\n');
  expect(csv).toContain("\"' =HYPERLINK(\"\"x\"\")\";\"35,90\"");
});
