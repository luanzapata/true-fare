import type { AppResult, CarConfig, DayResult, Days } from './types';
import { calcDay } from './calc';
import { isDateKey, weekdayOf } from './dates';

export interface WeekdayStats {
  /** 0 = Sunday … 6 = Saturday */
  wd: number;
  /** days worked */
  n: number;
  /** average net per day worked */
  avg: number;
  /** net per hour, only from days with hours filled in (null when none) */
  ph: number | null;
}

export interface Insights {
  /** days worked (with earnings) */
  n: number;
  /** Monday first */
  week: WeekdayStats[];
  /** weekday with the best average net, or null with fewer than two weekdays to compare */
  best: WeekdayStats | null;
  /** weekday with the best net per hour, or null with fewer than two weekdays to compare */
  bestHour: WeekdayStats | null;
  /** single best day */
  top: { k: string; r: DayResult } | null;
  /** gross, promotions included */
  G: number;
  /** promotions */
  P: number;
  /** promotions from Uber and 99 */
  promoByApp: [number, number];
  /** days with a promotion */
  promoDays: number;
  K: number;
  fuel: number;
  man: number;
  out: number;
  /** net */
  L: number;
}

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const sum = <T>(xs: T[], f: (x: T) => number): number => xs.reduce((a, x) => a + f(x), 0);

function bestBy(xs: WeekdayStats[], f: (x: WeekdayStats) => number): WeekdayStats | null {
  return xs.length < 2 ? null : xs.reduce((a, x) => (f(x) > f(a) ? x : a));
}

/**
 * What the saved days say about the driver's work. `month` (YYYY-MM) limits the period.
 * Totals use every saved day. Weekday averages skip days without earnings, so a day
 * that only has a repair bill doesn't pull its weekday down.
 */
export function buildInsights(days: Days, cfg: CarConfig, month = ''): Insights {
  const all = Object.keys(days)
    .filter((k) => isDateKey(k) && k.startsWith(month))
    .sort()
    .map((k) => ({ k, r: calcDay(days[k], cfg) }));
  const worked = all.filter((x) => x.r.G > 0);
  const total = (f: (r: DayResult) => number) => sum(all, (x) => f(x.r));
  const promo = (a: AppResult) => a.p;

  const week = WEEK.map((wd): WeekdayStats => {
    const rs = worked.filter((x) => weekdayOf(x.k) === wd).map((x) => x.r);
    const timed = rs.filter((r) => r.H > 0);
    return {
      wd,
      n: rs.length,
      avg: rs.length ? sum(rs, (r) => r.L) / rs.length : 0,
      ph: timed.length ? sum(timed, (r) => r.L) / sum(timed, (r) => r.H) : null,
    };
  });

  return {
    n: worked.length,
    week,
    best: bestBy(week.filter((w) => w.n), (w) => w.avg),
    bestHour: bestBy(week.filter((w) => w.ph != null), (w) => w.ph!),
    top: worked.length ? worked.reduce((a, x) => (x.r.L > a.r.L ? x : a)) : null,
    G: total((r) => r.G),
    P: total((r) => r.P),
    promoByApp: [total((r) => promo(r.apps[0])), total((r) => promo(r.apps[1]))],
    promoDays: all.filter((x) => x.r.P > 0).length,
    K: total((r) => r.K),
    fuel: total((r) => r.fuel),
    man: total((r) => r.man),
    out: total((r) => r.out),
    L: total((r) => r.L),
  };
}
