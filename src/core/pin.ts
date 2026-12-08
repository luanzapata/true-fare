import type { CarConfig, Day, Days } from './types';
import { priceOf, toFuel } from './fuel';
import { num } from './number';

/**
 * Days that still depend on the current car, now with its km/L and fuel price written in them.
 * Used before the driver changes cars, so the net of past days stays the same.
 * Returns only the days that changed. `except` is a day to leave alone.
 */
export function pinDays(days: Days, cfg: CarConfig, except = ''): Days {
  const changed: Days = {};
  Object.entries(days).forEach(([k, d]) => {
    if (k === except || (num(d.cKmG) && num(d.cKmE) && num(d.dPr))) return;
    const day: Day = { ...d };
    day.cKmG = num(d.cKmG) || cfg.kmG;
    day.cKmE = num(d.cKmE) || cfg.kmE;
    day.dPr = num(d.dPr) || priceOf(toFuel(d.dComb), cfg);
    changed[k] = day;
  });
  return changed;
}
