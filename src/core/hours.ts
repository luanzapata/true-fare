import { num } from './number';

/** Hours and minutes as typed ("3" and "40") → decimal hours (3.666…), the format days are saved in. */
export const joinHours = (h: unknown, min: unknown): number => num(h) + num(min) / 60;

/** Decimal hours → whole hours and minutes: 3.5 → { h: 3, min: 30 }. */
export function splitHours(value: unknown): { h: number; min: number } {
  const total = Math.round(num(value) * 60);
  return { h: Math.floor(total / 60), min: total % 60 };
}

/** Time typed or pasted in the hours box: "3:40", "3h40", "3," → ["3", "40"]. Null for plain digits. */
export function parseTime(text: string): [string, string] | null {
  const m = /^\s*(\d*)\D+(\d{0,2})/.exec(text);
  return m && [m[1], m[2]];
}
