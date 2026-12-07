const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Date key (YYYY-MM-DD) in local time. */
export function dateKey(t: Date = new Date()): string {
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export const today = (): string => dateKey();

export const isDateKey = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** "2026-12-07" → "seg, 07/12" */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]}, ${pad(d)}/${pad(m)}`;
}

/** 12 → "Dezembro" */
export function monthName(month: number): string {
  const n = MONTHS[month - 1];
  return n[0].toUpperCase() + n.slice(1);
}
