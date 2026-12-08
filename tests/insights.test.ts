import { describe, expect, it } from 'vitest';
import { buildInsights } from '../src/core/insights';
import type { CarConfig, Days } from '../src/core/types';

const cfg: CarConfig = { id: 'x', nm: 'x', kmG: 10, kmE: 7, comb: 'g', pr: { g: 6 } };
// 2026-12-04 and 2026-11-27 are Fridays, 2026-12-07 is a Monday, 2026-12-01 a Tuesday.
const days: Days = {
  '2026-11-27': { uG: 100 },
  '2026-12-04': { uG: 250, uP: 50, uH: 10 },
  '2026-12-07': { nG: 150, nP: 10, nH: 4, nK: 100, dPr: 6, dKml: 10 },
  '2026-12-01': { dMan: 400 },
};

describe('insights', () => {
  it('averages net by weekday, Monday first, and finds the best ones', () => {
    const I = buildInsights(days, cfg);
    expect(I.week.map((w) => w.wd)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(I.week[0]).toMatchObject({ n: 1, avg: 100, ph: 25 });
    // The Friday without hours counts in the average but not in the hourly rate.
    expect(I.week[4]).toMatchObject({ n: 2, avg: 200, ph: 30 });
    expect([I.best?.wd, I.bestHour?.wd, I.top?.k]).toEqual([5, 5, '2026-12-04']);
  });
  it('keeps cost-only days in the totals but out of the weekday averages', () => {
    const I = buildInsights(days, cfg);
    expect(I.week[1]).toMatchObject({ n: 0, avg: 0, ph: null });
    expect(I).toMatchObject({ n: 3, G: 560, man: 400, fuel: 60, L: 100 });
  });
  it("doesn't let one lucky day beat a habit", () => {
    const I = buildInsights(
      {
        '2026-12-02': { uG: 900, uH: 1 }, // the only Wednesday
        '2026-11-20': { uG: 200, uH: 8 }, '2026-11-27': { uG: 200, uH: 8 }, '2026-12-04': { uG: 200, uH: 8 },
        '2026-11-21': { uG: 300, uH: 15 }, '2026-11-28': { uG: 300, uH: 15 }, '2026-12-05': { uG: 300, uH: 15 },
      },
      cfg,
    );
    expect([I.best?.wd, I.bestHour?.wd, I.worst?.wd]).toEqual([6, 5, 5]);
  });
  it('splits promotions by app', () => {
    expect(buildInsights(days, cfg)).toMatchObject({ P: 60, promoByApp: [50, 10], promoDays: 2 });
  });
  it('filters by month and needs two weekdays to pick a best one', () => {
    expect(buildInsights(days, cfg, '2026-11')).toMatchObject({ n: 1, G: 100, best: null, bestHour: null });
    expect(buildInsights({}, cfg)).toMatchObject({ n: 0, best: null, top: null });
  });
});
