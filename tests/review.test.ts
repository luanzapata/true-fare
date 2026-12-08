import { describe, expect, it } from 'vitest';
import { appsWithoutKm, calcDay, compareApps, hasData, onlyCosts, rateNet, summarizeMonth } from '../src/core/calc';
import { isAllowedDay, isLatestDay } from '../src/core/dates';
import { buildInsights } from '../src/core/insights';
import { parseTyped, typedValue } from '../src/core/number';
import { mergeDays } from '../src/core/sync';
import type { CarConfig, Days } from '../src/core/types';
import { createLocalStore } from '../src/storage/local';

const cfg: CarConfig = { id: 'x', nm: 'x', kmG: 10, kmE: 7, comb: 'g', pr: { g: 5 } };

describe('typed numbers', () => {
  it.each([
    ['1.234,56', 1234.56], ['1.234', 1234], ['1.234.567', 1234567], ['1,234.56', 1234.56], ['R$ 1.234,56', 1234.56],
    ['150,50', 150.5], ['150.50', 150.5], ['12,', 12], ['1234', 1234], ['0.500', 0.5], [',5', 0.5], ['', 0], ['abc', 0],
  ])('reads %s', (text, value) => expect(parseTyped(text)).toBe(value));

  it('keeps three decimals in the price per liter', () => {
    expect(parseTyped('6.749', false)).toBe(6.749);
    expect(parseTyped('6,749', false)).toBe(6.749);
  });

  it('reads back what it shows', () => {
    [1234.5, 6.749, 1.234, 300].forEach((v) => expect(parseTyped(typedValue(v))).toBe(v));
  });
});

describe('rates with missing hours or km', () => {
  const days: Days = {
    '2026-12-01': { uG: 200, uH: 8, nG: 240, nH: 8 },
    '2026-12-02': { uG: 200 },
  };

  it("doesn't let a day without hours pick the wrong app", () => {
    const C = compareApps(Object.values(days).map((d) => calcDay(d, cfg)));
    expect([C.A[0].ph, C.A[1].ph, C.w]).toEqual([25, 30, 1]);
    expect(C.A[0].l).toBe(400);
  });

  it('uses the same rule in the month', () => {
    expect(summarizeMonth(days, cfg, '2026-12').ph).toBe(27.5);
  });

  it('still counts a repair on a day off', () => {
    expect(summarizeMonth({ ...days, '2026-12-03': { dMan: 40 } }, cfg, '2026-12').ph).toBe(25);
  });

  it('leaves earnings without km out of the net per km', () => {
    // 100 − 10 km ÷ 10 km/L × R$ 5 = 95
    const I = buildInsights({ '2026-12-01': { uG: 100, uK: 10 }, '2026-12-02': { uG: 500 } }, cfg);
    expect(I.pk).toBe(9.5);
    expect(I.noKm).toBe(1);
  });

  it('only counts the app that has hours', () => {
    expect(rateNet(calcDay({ uG: 100, uH: 4, nG: 80 }, cfg).apps, 'h')).toBe(100);
  });
});

describe('costs on a day off', () => {
  const work = { uG: 900, uH: 30, nG: 100, nH: 2 };
  const compare = (...days: Days[string][]) => compareApps(days.map((d) => calcDay(d, cfg)));

  it('are split by what each app earned in the period', () => {
    const C = compare(work, { dMan: 80, dOut: 20 });
    expect([C.A[0].l, C.A[1].l]).toEqual([810, 90]);
    expect([C.A[0].ph, C.A[1].ph]).toEqual([27, 45]);
  });

  it("don't touch an app the driver doesn't use", () => {
    expect(compare({ uG: 500, uH: 10 }, { dMan: 100 }).A.map((a) => a.l)).toEqual([400, 0]);
  });

  it('lower the month without counting as a day worked', () => {
    const M = summarizeMonth({ '2026-12-07': work, '2026-12-08': { dMan: 80 } }, cfg, '2026-12');
    expect([M.L, M.n]).toEqual([920, 1]);
  });

  it('are told apart from days with rides and empty days', () => {
    expect([{ dMan: 80 }, { dOut: 5 }, { uG: 1, dMan: 80 }, { uK: 5, dMan: 80 }, {}].map((d) => onlyCosts(calcDay(d, cfg)))).toEqual([true, true, false, false, false]);
  });
});

describe('missing data', () => {
  it('points out rides without km, but not a promotion alone', () => {
    expect(appsWithoutKm(calcDay({ uG: 100, uK: 10, nG: 50 }, cfg)).map((a) => a.nm)).toEqual(['99']);
    expect(appsWithoutKm(calcDay({ uP: 30 }, cfg))).toEqual([]);
  });

  it('knows an empty day, even with a fuel price', () => {
    expect(hasData(calcDay({ dPr: 6, dKml: 10 }, cfg))).toBe(false);
    expect(hasData(calcDay({ dMan: 10 }, cfg))).toBe(true);
  });

  it('counts only days with earnings as worked', () => {
    const M = summarizeMonth({ '2026-12-01': { uG: 100 }, '2026-12-02': {}, '2026-12-03': { dMan: 40 } }, cfg, '2026-12');
    expect([M.n, M.rs.length, M.L]).toEqual([1, 3, 60]);
  });
});

describe('days', () => {
  it('refuses future dates and half-typed years', () => {
    const ok = (k: string) => isAllowedDay(k, '2026-12-08');
    expect(['2026-12-08', '2026-12-09', '0002-12-07', '2026-02-31', ''].map(ok)).toEqual([true, false, false, false, false]);
  });

  it('only the latest day sets the fuel price for the next one', () => {
    const keys = ['2026-11-05', '2026-12-03', '2062-01-01'];
    expect(isLatestDay(keys, '2026-11-05', '2026-12-08')).toBe(false);
    expect(isLatestDay(keys, '2026-12-03', '2026-12-08')).toBe(true);
  });
});

describe('sync', () => {
  it('keeps days that have not reached the cloud, and drops the ones deleted elsewhere', () => {
    const device: Days = { '2026-12-01': { uG: 1 }, '2026-12-02': { uG: 2 }, '2026-12-03': { uG: 3 } };
    expect(mergeDays({ '2026-12-01': { uG: 9 }, '2026-12-02': { uG: 8 } }, device, ['2026-12-02', '2026-12-04'])).toEqual({
      '2026-12-01': { uG: 9 },
      '2026-12-02': { uG: 2 },
    });
  });

  it('remembers the unsaved form and the pending days', () => {
    const m = new Map<string, string>();
    const s = createLocalStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
    expect([s.loadDraft(), s.loadPending()]).toEqual([null, []]);
    s.saveDraft({ data: '2026-12-08', uG: 10 });
    s.savePending(['2026-12-08']);
    expect([s.loadDraft(), s.loadPending()]).toEqual([{ data: '2026-12-08', uG: 10 }, ['2026-12-08']]);
    s.saveDraft(null);
    expect(s.loadDraft()).toBeNull();
  });
});
