import type { CarConfig, Day, Days, Fuel } from './types';
import { isRealDate } from './dates';
import { FUELS, toFuel } from './fuel';
import { num } from './number';
import { pinDays } from './pin';

const NUMBERS = ['uG', 'uP', 'uK', 'uH', 'nG', 'nP', 'nK', 'nH', 'dPr', 'dKml', 'dMan', 'dOut', 'cKmG', 'cKmE'] as const;

export interface Backup {
  days: Days;
  cfg: CarConfig | null;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);

/** Text of the backup file. Days carry their own km/L, so they don't change on a device with another car. */
export function makeBackup(days: Days, cfg: CarConfig): string {
  return JSON.stringify({ app: 'truefare', v: 1, cfg, dias: { ...days, ...pinDays(days, cfg) } }, null, 2);
}

function readDay(key: string, raw: Json): Day {
  const day: Day = { data: key, dComb: toFuel(raw.dComb) };
  NUMBERS.forEach((f) => {
    const v = num(raw[f]);
    if (v) day[f] = v;
  });
  return day;
}

function readConfig(raw: unknown): CarConfig | null {
  if (!isObject(raw) || typeof raw.id !== 'string' || !raw.id || typeof raw.nm !== 'string') return null;
  const kmG = num(raw.kmG);
  const kmE = num(raw.kmE);
  if (!kmG || !kmE) return null;
  const pr: Partial<Record<Fuel, number>> = {};
  const saved = isObject(raw.pr) ? raw.pr : {};
  FUELS.forEach((f) => {
    const v = num(saved[f]);
    if (v) pr[f] = v;
  });
  return { id: raw.id, nm: raw.nm, kmG, kmE, comb: toFuel(raw.comb), pr };
}

/** Reads a backup file, keeping only what the app knows. Returns null when it isn't a TrueFare backup. */
export function readBackup(text: string): Backup | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.app !== 'truefare' || raw.v !== 1 || !isObject(raw.dias)) return null;
  const days: Days = {};
  Object.entries(raw.dias).forEach(([k, d]) => {
    if (isRealDate(k) && isObject(d)) days[k] = readDay(k, d);
  });
  return Object.keys(days).length ? { days, cfg: readConfig(raw.cfg) } : null;
}
