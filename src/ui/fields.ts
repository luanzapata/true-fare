import { baseKmPerLiter, FUEL_NAMES, FUELS, toFuel } from '../core/fuel';
import { decimal, escapeHtml } from '../core/format';
import { today } from '../core/dates';
import { splitHours } from '../core/hours';
import { car, state, type DayField } from './state';

export type HourField = 'uH' | 'nH';

const LABELS: Record<Exclude<DayField, HourField>, string> = {
  uG: 'Ganho R$',
  uK: 'Km',
  nG: 'Ganho R$',
  nK: 'Km',
  dPr: 'R$ por litro',
  dKml: 'Km/L',
  dMan: 'Manutenção R$',
  dOut: 'Extras R$',
};

/** Number field bound to a draft field. The km/L field shows the car's default as a hint. */
export function numberField(k: Exclude<DayField, HourField>, label = LABELS[k]): string {
  const hint = k === 'dKml' ? `placeholder="${decimal(baseKmPerLiter(toFuel(state.draft.dComb), car()))}"` : 'placeholder="0"';
  return `<label>${label}<input data-k="${k}" type="number" step="1" min="0" inputmode="decimal" value="${escapeHtml(state.draft[k] ?? '')}" ${hint}></label>`;
}

/** Time worked, as separate hours and minutes boxes so "3,4" can't be mistaken for 3h40. */
export function hoursFields(k: HourField): string {
  const { h, min } = splitHours(state.draft[k]);
  const box = (part: 'h' | 'min', label: string, value: number) =>
    `<label>${label}<input data-time="${k}" data-part="${part}" type="text" inputmode="numeric" autocomplete="off" value="${value || ''}" placeholder="0"></label>`;
  return box('h', 'Horas', h) + box('min', 'Minutos', min);
}

export function fuelSelect(label = 'Combustível'): string {
  const current = toFuel(state.draft.dComb);
  const options = FUELS.map((f) => `<option value="${f}"${current === f ? ' selected' : ''}>${FUEL_NAMES[f]}</option>`).join('');
  return `<label>${label}<select data-k="dComb">${options}</select></label>`;
}

export function dateField(label = 'Data'): string {
  return `<label>${label}<input data-k="data" type="date" value="${escapeHtml(state.draft.data || today())}"></label>`;
}
