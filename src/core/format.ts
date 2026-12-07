/** R$ with cents: "R$ 1.234,56". */
export const money = (v: number): string =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** R$ without cents for big values (month totals): "R$ 3.210". */
export const moneyShort = (v: number): string =>
  Math.abs(v) >= 1000
    ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
    : money(v);

/** Number with up to one decimal: "11,2". */
export const decimal = (v: number): string => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Escapes text before putting it inside HTML. */
export const escapeHtml = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
