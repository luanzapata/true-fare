const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/** Weekdays as a habit: "ganhos mais altos aos sábados". */
export const ON_WEEKDAYS = ['aos domingos', 'às segundas', 'às terças', 'às quartas', 'às quintas', 'às sextas', 'aos sábados'];

export const FIRST_DAY = '2014-01-01';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date key (YYYY-MM-DD) in local time. */
export function dateKey(t: Date = new Date()): string {
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export const today = (): string => dateKey();

export const isDateKey = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** True for dates that exist ("2026-02-31" doesn't). */
export function isRealDate(key: string): boolean {
  if (!isDateKey(key)) return false;
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d)) === key;
}

/** Days the form accepts: from 2014 (Uber's first year in Brazil) up to today. */
export const isAllowedDay = (key: string, todayKey: string): boolean =>
  isRealDate(key) && key >= FIRST_DAY && key <= todayKey;

/** True when no other saved day, up to today, comes after `key`. */
export const isLatestDay = (keys: string[], key: string, todayKey: string): boolean =>
  !keys.some((k) => k > key && k <= todayKey);

/** Moves a month (YYYY-MM) forward or back: ("2026-01", -1) → "2025-12" */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return dateKey(new Date(y, m - 1 + n, 1)).slice(0, 7);
}

/** Weekday of a date key: 0 = Sunday … 6 = Saturday. */
export function weekdayOf(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** "2026-12-07" → "seg, 07/12" */
export function dayLabel(key: string): string {
  const [, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[weekdayOf(key)]}, ${pad(d)}/${pad(m)}`;
}

/** 12 → "Dezembro" */
export function monthName(month: number): string {
  const n = MONTHS[month - 1];
  return n[0].toUpperCase() + n.slice(1);
}
