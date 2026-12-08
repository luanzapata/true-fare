import { baseKmPerLiter, carOfDay, FUEL_NAMES, FUELS, toFuel } from '../core/fuel';
import { decimal, escapeHtml } from '../core/format';
import { FIRST_DAY, today } from '../core/dates';
import { splitHours } from '../core/hours';
import { typedValue } from '../core/number';
import { car, state, type DayField, type PromoField } from './state';

export type HourField = 'uH' | 'nH';

const LABELS: Record<Exclude<DayField, HourField>, string> = {
  uG: 'Ganho R$',
  uP: 'Promoção R$',
  uK: 'Km',
  nG: 'Ganho R$',
  nP: 'Promoção R$',
  nK: 'Km',
  dPr: 'R$ por litro',
  dKml: 'Km/L',
  dMan: 'Manutenção R$',
  dOut: 'Extras R$',
};

/** Number field bound to a draft field. It's a text box because number boxes read "1.234,56" as 1.23456. The km/L field shows the car's default as a hint. */
export function numberField(k: Exclude<DayField, HourField>, label = LABELS[k]): string {
  const hint = k === 'dKml' ? `placeholder="${decimal(baseKmPerLiter(toFuel(state.draft.dComb), carOfDay(state.draft, car())))}"` : 'placeholder="0"';
  return `<label>${label}<input data-k="${k}" type="text" inputmode="decimal" autocomplete="off" value="${escapeHtml(typedValue(state.draft[k]))}" ${hint}></label>`;
}

/** Time worked, as separate hours and minutes boxes so "3,4" can't be mistaken for 3h40. */
export function hoursFields(k: HourField): string {
  const { h, min } = splitHours(state.draft[k]);
  const box = (part: 'h' | 'min', label: string, value: number) =>
    `<label>${label}<input data-time="${k}" data-part="${part}" type="text" inputmode="numeric" autocomplete="off" value="${value || ''}" placeholder="0"></label>`;
  return box('h', 'Horas', h) + box('min', 'Minutos', min);
}

/** Promotion earnings: a "+" button that opens the field. */
export function promoField(k: PromoField): string {
  return state.promo[k]
    ? `<div class="promo">${numberField(k)}<small>Soma no total. Em Ganho, coloque só o valor das corridas.</small></div>`
    : `<button type="button" class="add" data-promo="${k}">+ Adicionar ganho de promoção</button>`;
}

export function fuelSelect(label = 'Combustível'): string {
  const current = toFuel(state.draft.dComb);
  const options = FUELS.map((f) => `<option value="${f}"${current === f ? ' selected' : ''}>${FUEL_NAMES[f]}</option>`).join('');
  return `<label>${label}<select data-k="dComb">${options}</select></label>`;
}

export function dateField(label = 'Data'): string {
  return `<label>${label}<input data-k="data" type="date" min="${FIRST_DAY}" max="${today()}" value="${escapeHtml(state.draft.data || today())}"></label>`;
}
