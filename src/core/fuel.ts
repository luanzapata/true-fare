import type { CarConfig, Day, Fuel } from './types';
import { num } from './number';

/** Default price per liter in Curitiba (Dec 2026). The driver can change it. */
export const DEFAULT_PRICES: Record<Fuel, number> = { g: 6.74, ga: 6.99, e: 4.63, ea: 4.85 };

export const FUEL_NAMES: Record<Fuel, string> = {
  g: 'Gasolina',
  ga: 'Gasolina aditivada',
  e: 'Etanol',
  ea: 'Etanol aditivado',
};

export const FUELS = Object.keys(DEFAULT_PRICES) as Fuel[];

/** Turns any value into a valid fuel code, falling back to regular gasoline. */
export function toFuel(value: unknown): Fuel {
  return FUELS.includes(value as Fuel) ? (value as Fuel) : 'g';
}

/** Price per liter for a fuel: the driver's saved price, or the default. */
export function priceOf(fuel: Fuel, cfg: CarConfig | null): number {
  return num(cfg?.pr?.[fuel]) || DEFAULT_PRICES[fuel];
}

/** km/L of the car used on a day: the one kept in the day, or the current car. */
export function carOfDay(d: Day, cfg: CarConfig): Pick<CarConfig, 'kmG' | 'kmE'> {
  return { kmG: num(d.cKmG) || cfg.kmG, kmE: num(d.cKmE) || cfg.kmE };
}

/** The car's default km/L for a fuel (ethanol or gasoline). */
export function baseKmPerLiter(fuel: Fuel, cfg: Pick<CarConfig, 'kmG' | 'kmE'>): number {
  return num(fuel[0] === 'e' ? cfg.kmE : cfg.kmG);
}
