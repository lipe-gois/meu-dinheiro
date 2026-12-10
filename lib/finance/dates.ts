export const defaultZone = 'America/Sao_Paulo';

export function isDate(value: string) {
  if (!/^(?:19\d{2}|20\d{2}|21\d{2})-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function localDate(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  return ['year', 'month', 'day'].map((part) => parts.find(({ type }) => type === part)?.value).join('-');
}

export function shiftDate(value: string, days: number) {
  const date = new Date(value + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isMonth(value: string) {
  return /^(?:19\d{2}|20\d{2}|21\d{2})-(?:0[1-9]|1[0-2])$/.test(value);
}

export function shiftMonth(value: string, months: number) {
  const date = new Date(value + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 7);
}

export function monthRange(month: string) {
  return { start: month + '-01', end: shiftMonth(month, 1) + '-01' };
}

export function selectMonth(value: string, today: string) {
  return isMonth(value) ? value : today.slice(0, 7);
}

export function shortDate(date: string) {
  return date.split('-').reverse().join('/');
}

export function monthLabel(month: string) {
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(month + '-01T12:00:00Z'));
}
