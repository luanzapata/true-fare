import { baseKmPerLiter, FUEL_NAMES, FUELS, toFuel } from '../core/fuel';
import { decimal, escapeHtml } from '../core/format';
import { today } from '../core/dates';
import { car, state, type DayField } from './state';

const LABELS: Record<DayField, string> = {
  uG: 'Ganho R$',
  uK: 'Km',
  uH: 'Horas',
  nG: 'Ganho R$',
  nK: 'Km',
  nH: 'Horas',
  dPr: 'R$ por litro',
  dKml: 'Km/L',
  dMan: 'Manutenção R$',
  dOut: 'Extras R$',
};

/** Number field bound to a draft field. The km/L field shows the car's default as a hint. */
export function numberField(k: DayField, label = LABELS[k]): string {
  const hint = k === 'dKml' ? `placeholder="${decimal(baseKmPerLiter(toFuel(state.draft.dComb), car()))}"` : 'placeholder="0"';
  return `<label>${label}<input data-k="${k}" type="number" step="1" min="0" inputmode="decimal" value="${escapeHtml(state.draft[k] ?? '')}" ${hint}></label>`;
}

export function fuelSelect(label = 'Combustível'): string {
  const current = toFuel(state.draft.dComb);
  const options = FUELS.map((f) => `<option value="${f}"${current === f ? ' selected' : ''}>${FUEL_NAMES[f]}</option>`).join('');
  return `<label>${label}<select data-k="dComb">${options}</select></label>`;
}

export function dateField(label = 'Data'): string {
  return `<label>${label}<input data-k="data" type="date" value="${escapeHtml(state.draft.data || today())}"></label>`;
}
