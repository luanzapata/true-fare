/** Fuel codes: regular/premium gasoline and regular/premium ethanol. */
export type Fuel = 'g' | 'ga' | 'e' | 'ea';

/** A car the driver can pick, with its default fuel economy (km per liter). */
export interface Car {
  id: string;
  nm: string;
  kmG: number;
  kmE: number;
}

/** The driver's saved setup: chosen car, last fuel used and price per liter of each fuel. */
export interface CarConfig {
  id: string | null;
  nm: string;
  kmG: number;
  kmE: number;
  comb: Fuel;
  pr: Partial<Record<Fuel, number>>;
}

/**
 * One day of driving. Field names are kept short because this is the format
 * already saved on users' devices.
 * u = Uber, n = 99; G = ride earnings (R$), P = promotions (R$, on top of G), K = km, H = hours.
 */
export interface Day {
  data?: string;
  uG?: number | string;
  uP?: number | string;
  uK?: number | string;
  uH?: number | string;
  nG?: number | string;
  nP?: number | string;
  nK?: number | string;
  nH?: number | string;
  /** Fuel type */
  dComb?: Fuel | string;
  /** Price per liter */
  dPr?: number | string;
  /** km/L measured on the dashboard (empty = car default) */
  dKml?: number | string;
  /** km/L of the car used that day (gasoline, ethanol), kept when the driver changes cars */
  cKmG?: number | string;
  cKmE?: number | string;
  /** Maintenance (R$) */
  dMan?: number | string;
  /** Extras: car wash, food, etc. (R$) */
  dOut?: number | string;
}

/** Saved days, keyed by date (YYYY-MM-DD). */
export type Days = Record<string, Day>;

export interface AppResult {
  nm: string;
  /** earnings, promotions included */
  g: number;
  /** promotions */
  p: number;
  /** km */
  k: number;
  /** hours */
  h: number;
  /** costs assigned to this app */
  c: number;
  /** net */
  l: number;
}

export interface DayResult {
  /** gross earnings, promotions included */
  G: number;
  /** promotions */
  P: number;
  /** km */
  K: number;
  /** hours */
  H: number;
  /** total costs */
  C: number;
  /** net (take-home) */
  L: number;
  fuel: number;
  man: number;
  out: number;
  apps: [AppResult, AppResult];
}
