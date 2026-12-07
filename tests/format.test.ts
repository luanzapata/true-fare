import { describe, expect, it } from 'vitest';
import { decimal, escapeHtml, money, moneyShort } from '../src/core/format';
import { dateKey, dayLabel, isDateKey, monthName } from '../src/core/dates';
import { num } from '../src/core/number';
import { searchCars } from '../src/core/cars';
import { priceOf, toFuel } from '../src/core/fuel';

// Intl puts a non-breaking space after "R$"; normalize it to compare.
const sp = (s: string) => s.replace(/ /g, ' ');

describe('formatting', () => {
  it('formats reais', () => {
    expect(sp(money(1234.5))).toBe('R$ 1.234,50');
    expect(sp(money(-8))).toBe('-R$ 8,00');
  });
  it('drops cents on big totals', () => {
    expect(sp(moneyShort(3210.4))).toBe('R$ 3.210');
    expect(sp(moneyShort(999.9))).toBe('R$ 999,90');
  });
  it('formats decimals with a comma', () => {
    expect(decimal(11.25)).toBe('11,3');
    expect(decimal(12)).toBe('12');
  });
  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
});

describe('numbers', () => {
  it.each([
    ['12,5', 12.5],
    ['12.5', 12.5],
    [7, 7],
    ['', 0],
    [undefined, 0],
    ['-3', 0],
    ['abc', 0],
    [Infinity, 0],
  ])('num(%j) = %d', (input, expected) => expect(num(input)).toBe(expected));
});

describe('dates', () => {
  it('builds a local date key', () => expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05'));
  it('validates date keys', () => {
    expect(isDateKey('2026-12-07')).toBe(true);
    expect(isDateKey('07/12/2026')).toBe(false);
  });
  it('labels a day', () => expect(dayLabel('2026-12-07')).toBe('seg, 07/12'));
  it('names a month', () => expect(monthName(3)).toBe('Março'));
});

describe('cars and fuel', () => {
  it('searches ignoring accents and case, always listing "Outro carro"', () => {
    expect(searchCars('citroen').map((c) => c.id)).toEqual(['c3', 'outro']);
    expect(searchCars('ONIX').length).toBe(4);
  });
  it('normalizes fuel codes', () => {
    expect(toFuel('ea')).toBe('ea');
    expect(toFuel(undefined)).toBe('g');
  });
  it('prefers the saved price', () => {
    expect(priceOf('e', null)).toBe(4.63);
    expect(priceOf('e', { id: 'x', nm: 'x', kmG: 1, kmE: 1, comb: 'g', pr: { e: 5 } })).toBe(5);
  });
});
