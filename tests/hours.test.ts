import { describe, expect, it } from 'vitest';
import { joinHours, parseTime, splitHours } from '../src/core/hours';

describe('hours', () => {
  it('3 h 40 min is not 3.4 hours', () => expect(joinHours('3', '40')).toBeCloseTo(3.6667, 4));
  it('accepts only hours or only minutes', () => {
    expect(joinHours('8', '')).toBe(8);
    expect(joinHours('', '30')).toBe(0.5);
  });
  it('splits decimal hours, including days saved before', () => {
    expect(splitHours(3.4)).toEqual({ h: 3, min: 24 });
    expect(splitHours('')).toEqual({ h: 0, min: 0 });
    expect(splitHours(joinHours('1', '90'))).toEqual({ h: 2, min: 30 });
  });
  it('survives a save and reload for every minute', () => {
    for (let min = 0; min < 60; min++) expect(splitHours(joinHours(7, min))).toEqual({ h: 7, min });
  });
  it.each([
    ['3:40', ['3', '40']],
    ['3h40', ['3', '40']],
    ['3,', ['3', '']],
    ['12', null],
  ])('parseTime(%j)', (input, expected) => expect(parseTime(input)).toEqual(expected));
});
