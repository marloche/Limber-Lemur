import { describe, expect, it } from 'vitest';
import { amount, clock, minutes } from './format';

describe('format', () => {
  it('clock', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(9.4)).toBe('0:09');
    expect(clock(75)).toBe('1:15');
    expect(clock(-3)).toBe('0:00');
  });
  it('minutes never shows 0', () => {
    expect(minutes(10)).toBe('1 min');
    expect(minutes(1290)).toBe('22 min');
  });
  it('amount', () => {
    expect(amount('reps', 1)).toBe('1 rep');
    expect(amount('reps', 8)).toBe('8 reps');
    expect(amount('hold', 30)).toBe('30 s');
  });
});
