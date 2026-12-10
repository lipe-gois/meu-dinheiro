export const maxCents = 999_999_999_999;
const integerFormatter = new Intl.NumberFormat('pt-BR');

export function parseMoney(input: string, allowNegative = false): number | null {
  const trimmed = input.trim().replace(/^R\$\s*/i, '');
  const sign = trimmed.startsWith('-') ? -1 : 1;
  const value = sign === -1 ? trimmed.slice(1) : trimmed;
  if (sign === -1 && !allowNegative) return null;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value) || value.length > 24) return null;
  const [whole, fraction = ''] = value.split(',');
  const cents = Number(whole.replaceAll('.', '')) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents <= maxCents ? sign * cents : null;
}

export function moneyInput(cents: number) {
  const value = Math.abs(cents);
  return (cents < 0 ? '-' : '') + Math.trunc(value / 100) + ',' + String(value % 100).padStart(2, '0');
}

export function brl(cents: number | bigint) {
  const amount = BigInt(cents);
  const absolute = amount < 0n ? -amount : amount;
  return (amount < 0n ? '−' : '') + 'R$ ' + integerFormatter.format(absolute / 100n) + ',' + String(absolute % 100n).padStart(2, '0');
}

export function percent(value: bigint, total: bigint) {
  if (total <= 0n) return 0;
  return Number((value * 100n + total / 2n) / total);
}
