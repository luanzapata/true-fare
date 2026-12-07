/**
 * Reads a number typed by the user ("12,5" or "12.5").
 * Anything empty, invalid, zero or negative becomes 0.
 */
export function num(value: unknown): number {
  const x = parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(x) && x > 0 ? x : 0;
}
