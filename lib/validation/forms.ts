import { z } from 'zod';
import { isDate, isMonth } from '@/lib/finance/dates';
import { kinds, sources } from '@/lib/finance/model';
import { maxCents, parseMoney } from '@/lib/finance/money';

export const termsVersion = '2026-12-09';
export const uuid = z.uuid();
export const emailSchema = z.email('Informe um e-mail válido.').max(254);
export const passwordSchema = z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72);
export const registrationPasswordSchema = passwordSchema.refine((value) => {
  const alternatingLettersAndNumbers = value.replace(/[^A-Za-z0-9]/g, '');
  const alternates = /^(?:[A-Za-z](?:[0-9][A-Za-z])*(?:[0-9])?|[0-9](?:[A-Za-z][0-9])*(?:[A-Za-z])?)$/;
  return /[^A-Za-z0-9\s]/.test(value) && !/\s/.test(value) && alternates.test(alternatingLettersAndNumbers);
}, 'Use pelo menos 8 caracteres, alternando letras e números, e inclua um caractere especial (ex.: a1!b2@c3d).');

const date = z.string().refine(isDate, 'Informe uma data válida.');
const positiveMoney = z.string().transform((value) => parseMoney(value))
  .pipe(z.number({ error: 'Informe um valor como 35,90.' }).int().positive('O valor deve ser maior que zero.').max(maxCents));

export const transactionSchema = z.object({
  kind: z.enum(kinds, { error: 'Escolha o tipo.' }),
  amount: positiveMoney,
  day: date,
  description: z.string().trim().min(1, 'Preencha a descrição.').max(160),
  category: z.uuid('Escolha uma categoria.'),
  source: z.enum(sources),
});

export const budgetSchema = z.object({
  month: z.string().refine(isMonth, 'Informe um mês válido.'),
  category: z.uuid('Escolha uma categoria.'),
  amount: positiveMoney,
});

const zone = z.string().min(1).max(75).refine((value) => {
  try { new Intl.DateTimeFormat('en', { timeZone: value }); return /^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(value); }
  catch { return false; }
}, 'Informe um fuso horário IANA válido.');

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Informe seu nome de exibição.').max(60),
  timezone: zone,
  amount: z.string().trim(),
  day: z.string().trim(),
}).transform(({ name, timezone, amount, day }, context) => {
  const cents = amount ? parseMoney(amount, true) : null;
  if ((amount && cents === null) || (amount && !isDate(day)) || (!amount && day)) {
    context.addIssue({ code: 'custom', message: 'Preencha o saldo inicial e a data-base juntos, ou deixe os dois campos vazios.' });
    return z.NEVER;
  }
  return { display_name: name, timezone, opening_amount_cents: cents, opening_as_of_date: day || null };
});

export function fields(form: FormData, ...keys: string[]) {
  return Object.fromEntries(keys.map((key) => {
    const value = form.get(key);
    return [key, typeof value === 'string' ? value : ''];
  }));
}
