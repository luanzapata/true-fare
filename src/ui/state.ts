import type { CarConfig, Day, Days, Fuel } from '../core/types';
import { calcDay, summarizeMonth } from '../core/calc';
import { priceOf, toFuel } from '../core/fuel';
import { today } from '../core/dates';

export type Tab = 'hoje' | 'mes' | 'cmp';
export type Period = 'dia' | 'mes';
export type SaveFx = '' | 'saving' | 'ok' | 'gone';

/** Day form fields that hold numbers. */
export const DAY_FIELDS = ['uG', 'uK', 'uH', 'nG', 'nK', 'nH', 'dPr', 'dKml', 'dMan', 'dOut'] as const;
export type DayField = (typeof DAY_FIELDS)[number];

/** What the driver is typing in the Today tab (values as typed, not yet parsed). */
export type Draft = { data: string; dComb: Fuel } & Partial<Record<DayField, string | number>>;

export const state = {
  cfg: null as CarConfig | null,
  days: {} as Days,
  draft: {} as Draft,
  tab: 'hoje' as Tab,
  /** Period used by the Compare tab. */
  per: 'mes' as Period,
  /** Save button feedback: saving, saved (button turns into "Salvo ✓") and gone (bar slides away). */
  fx: '' as SaveFx,
};

/** The chosen car (only call after one was picked). */
export const car = (): CarConfig => state.cfg!;

/** Loads a saved day into the form, or starts a blank one. */
export function loadDraft(key: string = today()): void {
  const d: Day | undefined = state.days[key];
  const draft: Draft = { data: key, dComb: toFuel(d?.dComb || state.cfg?.comb) };
  DAY_FIELDS.forEach((f) => (draft[f] = d && d[f] ? d[f] : ''));
  draft.dPr = d?.dPr || priceOf(draft.dComb, state.cfg);
  state.draft = draft;
}

export const draftResult = () => calcDay(state.draft, car());
export const monthSummary = () => summarizeMonth(state.days, car(), today());
