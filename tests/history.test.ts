import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { calcDay } from '../src/core/calc';
import { addMonths, isRealDate } from '../src/core/dates';
import { pinDays } from '../src/core/pin';
import type { CarConfig, Days } from '../src/core/types';
import { createLocalStore } from '../src/storage/local';

const polo: CarConfig = { id: 'polo', nm: 'Polo', kmG: 10, kmE: 7, comb: 'g', pr: { g: 6 } };
const onix: CarConfig = { id: 'onix', nm: 'Onix', kmG: 20, kmE: 14, comb: 'g', pr: { g: 8 } };

describe('changing cars', () => {
  const days: Days = { '2026-12-01': { uG: 100, uK: 50 }, '2026-12-08': { uG: 100, uK: 50 } };

  it('keeps the net of past days', () => {
    const pinned = pinDays(days, polo);
    expect(calcDay(pinned['2026-12-01'], onix).L).toBe(calcDay(days['2026-12-01'], polo).L);
  });

  it('leaves out the excepted day and days already pinned', () => {
    const first = pinDays(days, polo, '2026-12-08');
    expect(Object.keys(first)).toEqual(['2026-12-01']);
    expect(pinDays(first, onix)).toEqual({});
  });

  it('still lets a typed km/L win', () => {
    expect(calcDay({ uK: 50, dKml: 5, dPr: 6, cKmG: 10, cKmE: 7 }, onix).fuel).toBe(60);
  });
});

describe('dates', () => {
  it('moves across years', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });
  it('rejects dates that do not exist', () => {
    expect(isRealDate('2026-02-28')).toBe(true);
    expect(isRealDate('2026-02-31')).toBe(false);
  });
});

describe('backup', () => {
  it('gives the same net on a device with another car', () => {
    const days: Days = { '2026-12-01': { uG: 100, uP: 5, uK: 50, uH: 3.5, dOut: 10 } };
    const b = readBackup(makeBackup(days, polo))!;
    expect(b.cfg).toEqual(polo);
    expect(calcDay(b.days['2026-12-01'], onix)).toEqual(calcDay(days['2026-12-01'], polo));
  });

  it('refuses other files', () => {
    ['', 'oi', 'null', '[]', '{}', '{"app":"truefare","v":1,"dias":{}}'].forEach((t) => expect(readBackup(t)).toBeNull());
  });

  it('drops bad dates, bad values and unknown fields', () => {
    const dias = { '2026-02-31': { uG: 1 }, x: {}, '2026-12-01': { uG: '<b>', nG: '12,5', dComb: 'zz', evil: 1 } };
    const b = readBackup(JSON.stringify({ app: 'truefare', v: 1, dias, cfg: { id: 1 } }))!;
    expect(b).toEqual({ cfg: null, days: { '2026-12-01': { data: '2026-12-01', dComb: 'g', nG: 12.5 } } });
  });
});

describe('deleting a day', () => {
  it('removes only that day', async () => {
    const m = new Map<string, string>();
    const s = createLocalStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
    await s.saveDay('2026-12-01', { uG: 1 });
    await s.saveDay('2026-12-02', { uG: 2 });
    await s.deleteDay('2026-12-01');
    expect(s.loadDays()).toEqual({ '2026-12-02': { uG: 2 } });
  });
});
