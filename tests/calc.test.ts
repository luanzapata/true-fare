import { describe, expect, it } from 'vitest';
import { calcDay, compareApps, summarizeMonth } from '../src/core/calc';
import type { CarConfig, Days } from '../src/core/types';

const polo: CarConfig = { id: 'polo-tsi', nm: 'VW Polo 1.0 TSI', kmG: 11.2, kmE: 7.8, comb: 'g', pr: {} };

describe('calcDay', () => {
  it('returns zeros for an empty day', () => {
    const r = calcDay({}, polo);
    expect(r).toMatchObject({ G: 0, K: 0, H: 0, C: 0, L: 0, fuel: 0 });
  });

  it('subtracts fuel, maintenance and extras from earnings', () => {
    // 112 km at 11.2 km/L = 10 L × R$ 6,00 = R$ 60
    const r = calcDay({ uG: 200, uK: 112, uH: 5, dComb: 'g', dPr: 6, dKml: 11.2, dMan: 10, dOut: 5 }, polo);
    expect(r.G).toBe(200);
    expect(r.fuel).toBeCloseTo(60);
    expect(r.C).toBeCloseTo(75);
    expect(r.L).toBeCloseTo(125);
  });

  it("uses the car's default km/L and default price when left empty", () => {
    // Gasoline: 11.2 km/L, R$ 6,74
    const r = calcDay({ uG: 100, uK: 112, dComb: 'g' }, polo);
    expect(r.fuel).toBeCloseTo(10 * 6.74);
  });

  it('uses ethanol economy for ethanol fuels', () => {
    const r = calcDay({ uK: 78, dComb: 'ea' }, polo);
    expect(r.fuel).toBeCloseTo(10 * 4.85);
  });

  it("uses the driver's saved price over the default", () => {
    const r = calcDay({ uK: 112, dComb: 'g' }, { ...polo, pr: { g: 7 } });
    expect(r.fuel).toBeCloseTo(70);
  });

  it('accepts numbers typed with a comma', () => {
    const r = calcDay({ uG: '150,50', uK: '0' }, polo);
    expect(r.G).toBeCloseTo(150.5);
  });

  it('ignores negative and invalid values', () => {
    const r = calcDay({ uG: -50, nG: 'abc', dMan: -10 }, polo);
    expect(r.G).toBe(0);
    expect(r.man).toBe(0);
  });

  it('falls back to gasoline for an unknown fuel', () => {
    const r = calcDay({ uK: 112, dComb: 'diesel' }, polo);
    expect(r.fuel).toBeCloseTo(10 * 6.74);
  });

  it('splits fuel by km and other costs by earnings', () => {
    // Fuel R$ 60 for 112 km: Uber 84 km (R$ 45), 99 28 km (R$ 15).
    // Extras R$ 40: Uber earned 75% → R$ 30, 99 → R$ 10.
    const r = calcDay({ uG: 150, uK: 84, nG: 50, nK: 28, dPr: 6, dKml: 11.2, dOut: 40 }, polo);
    const [uber, n99] = r.apps;
    expect(uber.c).toBeCloseTo(75);
    expect(n99.c).toBeCloseTo(25);
    expect(uber.l + n99.l).toBeCloseTo(r.L);
  });

  it('splits other costs in half when nothing was earned', () => {
    const r = calcDay({ dMan: 30 }, polo);
    expect(r.apps[0].c).toBe(15);
    expect(r.apps[1].c).toBe(15);
    expect(r.L).toBe(-30);
  });
});

describe('summarizeMonth', () => {
  const days: Days = {
    '2026-12-01': { uG: 100, uH: 4 },
    '2026-12-05': { nG: 80, nH: 2, dOut: 20 },
    '2026-11-30': { uG: 999 },
  };

  it('only counts days of the current month, newest first', () => {
    const M = summarizeMonth(days, polo, '2026-12-07');
    expect(M.rs.map((x) => x.k)).toEqual(['2026-12-05', '2026-12-01']);
    expect(M.n).toBe(2);
    expect(M.G).toBe(180);
    expect(M.L).toBe(160);
    expect(M.H).toBe(6);
  });

  it('knows the month name and length', () => {
    const M = summarizeMonth({}, polo, '2026-02-10');
    expect(M.nome).toBe('Fevereiro');
    expect(M.nd).toBe(28);
    expect(M.mo).toBe(2);
    expect(M.td).toBe(10);
    expect(M.n).toBe(0);
  });
});

describe('compareApps', () => {
  it('picks the app with the best net per hour', () => {
    const r = calcDay({ uG: 100, uH: 4, uK: 10, nG: 90, nH: 2, nK: 10, dKml: 10, dPr: 5 }, polo);
    const C = compareApps([r]);
    // Uber: (100 − 5) / 4 = 23,75/h · 99: (90 − 5) / 2 = 42,50/h
    expect(C.w).toBe(1);
    expect(C.A[0].ph).toBeCloseTo(23.75);
    expect(C.A[1].ph).toBeCloseTo(42.5);
    expect(C.diff).toBeCloseTo(18.75);
    expect(C.A[1].pk).toBeCloseTo(8.5);
  });

  it("can't compare without hours on both apps", () => {
    const C = compareApps([calcDay({ uG: 100, uH: 4 }, polo)]);
    expect(C.w).toBe(-1);
    expect(C.A[1].ph).toBeNull();
    expect(C.diff).toBe(0);
  });

  it('adds up several days', () => {
    const C = compareApps([calcDay({ uG: 100, uH: 2 }, polo), calcDay({ uG: 50, uH: 3 }, polo)]);
    expect(C.A[0].g).toBe(150);
    expect(C.A[0].ph).toBe(30);
  });
});
