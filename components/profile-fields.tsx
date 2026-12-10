import { CalendarInput } from '@/components/calendar-input';
import { defaultZone } from '@/lib/finance/dates';
import type { Profile } from '@/lib/finance/model';
import { moneyInput } from '@/lib/finance/money';

export function ProfileFields({ profile }: { profile?: Profile }) {
  return <>
    <label className="field">Nome de exibição<input name="name" defaultValue={profile?.display_name} maxLength={60} required /></label>
    <div className="form-grid">
      <label className="field">Fuso horário<input name="timezone" list="timezones" defaultValue={profile?.timezone ?? defaultZone} maxLength={75} required />
        <datalist id="timezones">{['America/Sao_Paulo', 'America/Fortaleza', 'America/Recife', 'America/Manaus', 'America/Belem', 'America/Cuiaba', 'America/Rio_Branco', 'Europe/Lisbon', 'UTC'].map((zone) => <option key={zone} value={zone} />)}</datalist>
      </label>
      <label className="field">Moeda<input value="Real brasileiro (BRL)" readOnly /></label>
    </div>
    <fieldset className="stack">
      <legend>Saldo inicial (opcional)</legend>
      <p className="small">Se você já tem um valor de referência, informe quanto tinha no início desse dia. O saldo calculado incluirá as movimentações a partir da data-base.</p>
      <div className="form-grid">
        <label className="field form-wide-mobile">Valor inicial<input name="amount" inputMode="decimal" placeholder="0,00" maxLength={24} defaultValue={profile?.opening_amount_cents == null ? '' : moneyInput(profile.opening_amount_cents)} /></label>
        <label className="field form-wide-mobile">Data-base<CalendarInput type="date" name="day" min="1900-01-01" max="2199-12-31" defaultValue={profile?.opening_as_of_date ?? ''} /></label>
      </div>
    </fieldset>
  </>;
}
