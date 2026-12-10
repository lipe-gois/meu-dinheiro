import { kindLabels, sourceLabels, type Kind, type Source } from './model';
import { moneyInput } from './money';

export type ExportRow = [string, Kind, string, string, number, Source];

function csvCell(value: string) {
  const safe = /^[\p{Z}\s\p{Cc}]*[=+\-@]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function transactionCsv(rows: ExportRow[]) {
  const header = 'Data;Tipo;Categoria;Descrição;Valor (BRL);Origem';
  const lines = rows.map(([date, kind, category, description, amount, source]) =>
    [date, kindLabels[kind], category, description, moneyInput(amount), sourceLabels[source]].map(csvCell).join(';'));
  return '\uFEFF' + [header, ...lines].join('\r\n') + '\r\n';
}
