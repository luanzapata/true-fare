import type { CarConfig, Day, Days, Fuel } from '../core/types';
import { calcDay, onlyCosts, summarizeMonth } from '../core/calc';
import { priceOf, toFuel } from '../core/fuel';
import type { Backup } from '../core/backup';
import { addMonths, today } from '../core/dates';

export type Tab = 'hoje' | 'mes' | 'cmp' | 'res';
export type Period = 'dia' | 'mes';
export type SummaryPeriod = 'mes' | 'tudo';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** Day form fields that hold numbers. */
export const DAY_FIELDS = ['uG', 'uP', 'uK', 'uH', 'nG', 'nP', 'nK', 'nH', 'dPr', 'dKml', 'dMan', 'dOut'] as const;
export type DayField = (typeof DAY_FIELDS)[number];
export type PromoField = 'uP' | 'nP';

/** What the driver is typing in the Today tab (values as typed, not yet parsed). */
export type Draft = { data: string; dComb: Fuel } & Pick<Day, 'cKmG' | 'cKmE'> & Partial<Record<DayField, string | number>>;

export const state = {
  cfg: null as CarConfig | null,
  days: {} as Days,
  draft: {} as Draft,
  tab: 'hoje' as Tab,
  /** Month shown in the Month tab (YYYY-MM). Empty = current month. */
  month: '',
  /** True while asking to confirm deleting the day in the form. */
  deleting: false,
  /** True when the form has changes that weren't saved. */
  dirty: false,
  /** Day the driver asked to open while the form had unsaved changes. */
  leavingTo: '',
  /** Backup file waiting for the driver to confirm. */
  restore: null as Backup | null,
  /** Result of the last backup action. */
  backupNote: '',
  /** Period used by the Compare tab. */
  per: 'mes' as Period,
  /** Period used by the Summary tab. Weekday averages need more than one month to mean much. */
  sum: 'tudo' as SummaryPeriod,
  /** True when the form shows only costs, for a day without rides. */
  off: false,
  /** Promotion fields the driver opened (they start hidden). */
  promo: {} as Partial<Record<PromoField, boolean>>,
  /** Shown on the save button. Goes back to idle when the form changes. */
  save: 'idle' as SaveStatus,
  /** Warning shown next to the save button. */
  note: '',
};

/** The chosen car (only call after one was picked). */
export const car = (): CarConfig => state.cfg!;

export function setSave(status: SaveStatus, note = ''): void {
  state.save = status;
  state.note = note;
}

/** Loads a saved day into the form, or starts a blank one. */
export function loadDraft(key: string = today()): void {
  const d: Day | undefined = state.days[key];
  const draft: Draft = { data: key, dComb: toFuel(d?.dComb || state.cfg?.comb) };
  DAY_FIELDS.forEach((f) => (draft[f] = d && d[f] ? d[f] : ''));
  draft.dPr = d?.dPr || priceOf(draft.dComb, state.cfg);
  if (d?.cKmG) draft.cKmG = d.cKmG;
  if (d?.cKmE) draft.cKmE = d.cKmE;
  state.draft = draft;
  state.deleting = false;
  state.dirty = false;
  state.leavingTo = '';
  state.promo = { uP: !!draft.uP, nP: !!draft.nP };
  state.off = !!d && !!state.cfg && onlyCosts(calcDay(d, state.cfg));
  setSave('idle');
}

export const draftResult = () => calcDay(state.draft, car());
export const monthSummary = () => summarizeMonth(state.days, car(), today());

/** Month open in the Month tab, and the ones the arrows go to ('' when there is nothing further). */
export function shownMonth(): { month: string; prev: string; next: string } {
  const now = today().slice(0, 7);
  const month = state.month || now;
  const all = [now, ...Object.keys(state.days).map((k) => k.slice(0, 7))].sort();
  return {
    month,
    prev: month > all[0] ? addMonths(month, -1) : '',
    next: month < all[all.length - 1] ? addMonths(month, 1) : '',
  };
}
