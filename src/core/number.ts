/**
 * Reads a number typed by the user ("12,5" or "12.5").
 * Anything empty, invalid, zero or negative becomes 0.
 */
export function num(value: unknown): number {
  const x = parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(x) && x > 0 ? x : 0;
}

/**
 * Reads what the driver typed, the Brazilian way: "1.234,56" → 1234.56, "1.234" → 1234, "150.50" → 150.5.
 * `thousands: false` is for small numbers (price per liter, km/L), where "6.749" means 6,749.
 */
export function parseTyped(text: string, thousands = true): number {
  const s = text.replace(/[^\d.,]/g, '');
  const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
  const [whole, cents = '', ...more] = s.split(decimal);
  const grouped = more.length > 0 || (thousands && decimal === '.' && /^[1-9]\d{0,2}$/.test(whole) && cents.length === 3);
  return num(grouped ? s.replace(/[.,]/g, '') : `${whole.replace(/[.,]/g, '')}.${cents}`);
}

/** Number as shown in a field: 1234.5 → "1234,5". */
export const typedValue = (v: unknown): string => String(v ?? '').replace('.', ',');
