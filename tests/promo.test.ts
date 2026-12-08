import { describe, expect, it } from 'vitest';
import { calcDay, compareApps, summarizeMonth } from '../src/core/calc';
import type { CarConfig } from '../src/core/types';

const cfg: CarConfig = { id: 'x', nm: 'x', kmG: 10, kmE: 7, comb: 'g', pr: { g: 6 } };
const day = { uG: 200, uP: '50', uH: 5, nG: 100, nH: 5 };

describe('promotions', () => {
  it('adds them to the total and keeps them separate', () => {
    const r = calcDay(day, cfg);
    expect([r.G, r.P, r.L]).toEqual([350, 50, 350]);
    expect(r.apps.map((a) => [a.g, a.p])).toEqual([[250, 50], [100, 0]]);
  });
  it('counts them in the month and in the comparison', () => {
    const M = summarizeMonth({ '2026-12-01': day, '2026-12-02': day, '2026-12-03': { uG: 10 } }, cfg, '2026-12-07');
    expect([M.G, M.P]).toEqual([710, 100]);
    const C = compareApps([calcDay(day, cfg)]);
    expect([C.A[0].p, C.A[0].ph, C.A[1].ph]).toEqual([50, 50, 20]);
  });
});
