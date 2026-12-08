import type { AppResult, CarConfig, Day, DayResult, Days } from './types';
import { baseKmPerLiter, carOfDay, priceOf, toFuel } from './fuel';
import { num } from './number';
import { monthName } from './dates';

const APPS = [
  ['u', 'Uber'],
  ['n', '99'],
] as const;

/**
 * Net earnings for one day.
 *
 *   fuel = km ÷ km/L × price per liter
 *   net  = rides + promotions − fuel − maintenance − extras
 *
 * Fuel is split between the apps by km driven on each.
 * Maintenance and extras are split by each app's share of earnings
 * (half each when nothing was earned).
 */
export function calcDay(d: Day, cfg: CarConfig): DayResult {
  const P = num(d.uP) + num(d.nP);
  const G = num(d.uG) + num(d.nG) + P;
  const K = num(d.uK) + num(d.nK);
  const H = num(d.uH) + num(d.nH);
  const fuelType = toFuel(d.dComb);
  const price = num(d.dPr) || priceOf(fuelType, cfg);
  const kml = num(d.dKml) || baseKmPerLiter(fuelType, carOfDay(d, cfg));
  const fuel = kml ? (K / kml) * price : 0;
  const man = num(d.dMan);
  const out = num(d.dOut);
  const C = fuel + man + out;
  const fuelPerKm = K ? fuel / K : 0;

  const apps = APPS.map(([p, nm]): AppResult => {
    const promo = num(d[`${p}P`]);
    const g = num(d[`${p}G`]) + promo;
    const k = num(d[`${p}K`]);
    const h = num(d[`${p}H`]);
    const c = k * fuelPerKm + (G ? ((man + out) * g) / G : (man + out) / 2);
    return { nm, g, p: promo, k, h, c, l: g - c };
  }) as [AppResult, AppResult];

  return { G, P, K, H, C, L: G - C, fuel, man, out, apps };
}

/**
 * Net that counts in a per-hour ('h') or per-km ('k') rate. Earnings without hours (or km)
 * stay out, or the rate would be too high. Costs without earnings, like a repair, stay in.
 */
export const rateNet = (apps: AppResult[], per: 'h' | 'k'): number =>
  apps.reduce((sum, a) => sum + (a[per] || !a.g ? a.l : 0), 0);

/** Apps with ride earnings but no km: their fuel can't be subtracted. */
export const appsWithoutKm = (r: DayResult): AppResult[] => r.apps.filter((a) => a.g > a.p && !a.k);

/** False for a day where nothing was filled in. */
export const hasData = (r: DayResult): boolean => [r.G, r.K, r.H, r.man, r.out].some((v) => v > 0);

/** True when there are no rides: earnings, km and hours are all empty. */
export const noRides = (r: DayResult): boolean => !r.G && !r.K && !r.H;

/** True for a day off that only has costs, like a repair. */
export const onlyCosts = (r: DayResult): boolean => noRides(r) && hasData(r);

export interface MonthSummary {
  /** Saved days of the month, newest first. */
  rs: { k: string; r: DayResult }[];
  /** net */
  L: number;
  /** hours */
  H: number;
  /** gross, promotions included */
  G: number;
  /** promotions */
  P: number;
  /** net per hour (null when no hours) */
  ph: number | null;
  /** days with rides but no km */
  noKm: number;
  /** days worked (with earnings) */
  n: number;
  /** days in the month */
  nd: number;
  /** month number (1–12) */
  mo: number;
  /** month name, capitalized */
  nome: string;
  /** today's day of month */
  td: number;
}

/** Totals for the month that contains `todayKey` (YYYY-MM-DD, or just YYYY-MM for another month). */
export function summarizeMonth(days: Days, cfg: CarConfig, todayKey: string): MonthSummary {
  const m = todayKey.slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const nd = new Date(y, mo, 0).getDate();
  const rs = Object.keys(days)
    .filter((k) => k.startsWith(m))
    .sort()
    .reverse()
    .map((k) => ({ k, r: calcDay(days[k], cfg) }));
  const L = rs.reduce((a, x) => a + x.r.L, 0);
  const H = rs.reduce((a, x) => a + x.r.H, 0);
  const G = rs.reduce((a, x) => a + x.r.G, 0);
  const P = rs.reduce((a, x) => a + x.r.P, 0);
  const ph = H ? rs.reduce((a, x) => a + rateNet(x.r.apps, 'h'), 0) / H : null;
  const noKm = rs.filter((x) => appsWithoutKm(x.r).length).length;
  const n = rs.filter((x) => x.r.G > 0).length;
  return { rs, L, H, G, P, ph, noKm, n, nd, mo, nome: monthName(mo), td: +todayKey.slice(8) };
}

export interface AppTotals extends AppResult {
  /** net per hour (null when no hours) */
  ph: number | null;
  /** net per km (null when no km) */
  pk: number | null;
}

export interface Comparison {
  A: [AppTotals, AppTotals];
  /** index of the app with the best net per hour, or -1 if it can't be compared */
  w: number;
  /** difference in net per hour between the two apps */
  diff: number;
}

/**
 * Uber vs 99 over one or more days, by net per hour and per km.
 * Costs of days without earnings are split by what each app earned in the whole period,
 * so a repair on a day off doesn't weigh more on the app the driver uses less.
 */
export function compareApps(results: DayResult[]): Comparison {
  const A = [0, 1].map((i) =>
    results.reduce<AppTotals>(
      (a, r) => {
        const x = r.apps[i];
        a.g += x.g;
        a.p += x.p;
        a.k += x.k;
        a.h += x.h;
        a.c += x.c;
        a.l += x.l;
        return a;
      },
      { nm: i ? '99' : 'Uber', g: 0, p: 0, k: 0, h: 0, c: 0, l: 0, ph: null, pk: null },
    ),
  ) as [AppTotals, AppTotals];
  const earned = A[0].g + A[1].g;
  const offCosts = results.reduce((sum, r) => sum + (r.G ? 0 : r.man + r.out), 0);
  A.forEach((a, i) => {
    // calcDay gave half of these costs to each app.
    const extra = earned ? offCosts * (a.g / earned - 0.5) : 0;
    a.c += extra;
    a.l -= extra;
    const own = results.map((r) => r.apps[i]);
    a.ph = a.h ? (rateNet(own, 'h') - extra) / a.h : null;
    a.pk = a.k ? (rateNet(own, 'k') - extra) / a.k : null;
  });
  const [u, n] = A;
  const both = u.ph != null && n.ph != null;
  const w = both ? (u.ph! >= n.ph! ? 0 : 1) : -1;
  return { A, w, diff: both ? Math.abs(u.ph! - n.ph!) : 0 };
}
