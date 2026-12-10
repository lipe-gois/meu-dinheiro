import { isDate, shiftDate } from './dates';
import { parseMoney } from './money';
import type { Category, Kind } from './model';

export type Draft = {
  kind: Kind | ''; amount: string; day: string; category: string; description: string;
};

function normalized(value: string) {
  return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function parseDescription(input: string, today: string, categories: Category[]): Draft {
  let description = input.trim();
  const dates = [...input.matchAll(/\b(?:anteontem|ontem|hoje|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?)\b/gi)];
  let day = '';
  if (dates.length === 1) {
    const token = dates[0][0].toLowerCase();
    const [dd, mm, yyyy] = token.split('/');
    const candidate = token.includes('/') && yyyy ? [yyyy, mm.padStart(2, '0'), dd.padStart(2, '0')].join('-') : token;
    const relative: Record<string, number> = { hoje: 0, ontem: -1, anteontem: -2 };
    if (Object.hasOwn(relative, token)) day = shiftDate(today, relative[token]);
    if (isDate(candidate)) day = candidate;
    description = description.replace(dates[0][0], ' ');
  }

  const explicit = [...description.matchAll(/(?:-\s*)?R\$\s*-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?![\d.,/])/gi)];
  const numeric = [...description.matchAll(/(?<![\d./\w,])(?:-\s*)?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?![\d/\w,]|\.\d)/g)];
  const amountToken = numeric.length === 1 && explicit.length <= 1 ? (explicit[0]?.[0] ?? numeric[0][0]) : '';
  const cents = parseMoney(amountToken);
  if (amountToken) description = description.replace(amountToken, ' ');

  const text = normalized(input);
  const intents = [
    ['transfer', /\b(?:transferencia|transferi|apliquei|aplicacao|resgate|resgatei)\b/],
    ['income', /\b(?:recebi|receita|ganhei|entrada|salario|mesada)\b/],
    ['expense', /\b(?:gastei|despesa|paguei|comprei|gasto)\b/],
  ] as const;
  const matchingKinds = intents.filter(([, pattern]) => pattern.test(text));
  const kind = matchingKinds.length === 1 ? matchingKinds[0][0] : '';
  const categoriesInText = categories.filter((category) => category.kind === kind && (
    new RegExp('(?:^|[^a-z])' + normalized(category.name) + '(?:$|[^a-z])').test(text) ||
    (category.name === 'Comida' && /\b(?:almoco|lanche|jantar|hamburguer|pizza|mercado)\b/.test(text))
  ));
  const category = categoriesInText.length === 1 ? categoriesInText[0].id : '';
  return { kind, amount: cents !== null && cents > 0 ? amountToken.replace(/^R\$\s*/i, '') : '', day, category,
    description: description.replace(/\s+/g, ' ').replace(/\s+(?:em|no dia)\s*[.,;]?$|\s+[.,;]$/i, '').trim().slice(0, 160) };
}
