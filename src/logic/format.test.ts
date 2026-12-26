import { describe, expect, it } from 'vitest';
import { amount, clock, goalText, low, nextRest } from './format';

describe('format', () => {
  it('clock', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(9.4)).toBe('0:09');
    expect(clock(75)).toBe('1:15');
    expect(clock(-3)).toBe('0:00');
  });
  it('amount', () => {
    expect(amount('reps', 1)).toBe('1 rep');
    expect(amount('reps', 8)).toBe('8 reps');
    expect(amount('hold', 30)).toBe('30 s');
  });
  it('goal', () => {
    expect(goalText({ kind: 'hold', sets: 3, goal: 30 })).toBe('3\u00a0×\u00a030\u00a0s');
    expect(goalText({ kind: 'reps', sets: 3, goal: 6, each: 'leg' })).toBe('3\u00a0×\u00a06 each leg');
  });
  it('lowers a name for the middle of a sentence, but not L-sit', () => {
    expect(low('Pull-up')).toBe('pull-up');
    expect(low('L-sit')).toBe('L-sit');
    expect(low('90-degree push-up')).toBe('90-degree push-up');
  });
  it('rest steps up and down through the same numbers', () => {
    const up = [20];
    while (up.at(-1)! < 90) up.push(nextRest(up.at(-1)!, 1));
    expect(up).toEqual([20, 25, 30, 45, 60, 75, 90]);
    const down = [90];
    while (down.at(-1)! > 20) down.push(nextRest(down.at(-1)!, -1));
    expect(down.reverse()).toEqual(up);
    expect(nextRest(0, -1)).toBe(0);
  });
});
