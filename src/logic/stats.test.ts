import { describe, expect, it } from 'vitest';
import type { Session } from '../types';
import { bests, perWeek, weekStart, weekStreak } from './stats';

const at = (y: number, m: number, d: number, h = 18) => new Date(y, m - 1, d, h).getTime();
const on = (...days: [number, number, number][]) => days.map(([y, m, d]) => ({ startedAt: at(y, m, d) }));
const NOW = at(2026, 12, 24); // a Thursday

describe('weeks', () => {
  it('start on Monday, and Sunday belongs to the week before', () => {
    expect(weekStart(at(2026, 12, 21, 0))).toBe(at(2026, 12, 21, 0));
    expect(weekStart(at(2026, 12, 20, 23))).toBe(at(2026, 12, 14, 0));
  });

  it('counts per week across a clock change', () => {
    const w = perWeek(on([2026, 11, 2], [2026, 12, 21], [2026, 12, 23]), NOW);
    expect(w.map((x) => x.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 2]);
    expect(w[0].start).toBe(at(2026, 11, 2, 0));
    expect(perWeek([], NOW, 30).every((x) => new Date(x.start).getHours() === 0)).toBe(true);
  });
});

describe('weekStreak', () => {
  it('counts back until a week without a workout', () => {
    expect(weekStreak(on([2026, 12, 22], [2026, 12, 16], [2026, 12, 8], [2026, 11, 24]), NOW)).toBe(3);
  });
  it('survives an empty current week but not an empty last week', () => {
    expect(weekStreak(on([2026, 12, 16], [2026, 12, 8]), NOW)).toBe(2);
    expect(weekStreak(on([2026, 12, 8]), NOW)).toBe(0);
    expect(weekStreak([], NOW)).toBe(0);
  });
});

describe('bests', () => {
  const session = (startedAt: number, name: string, kind: 'reps' | 'hold', ...actual: number[]) =>
    ({ startedAt, entries: [{ exerciseId: 'x', name, kind, sets: actual.map((a) => ({ target: 8, actual: a })) }] }) as unknown as Session;

  it('takes the best set, the newest name, and keeps reps apart from seconds', () => {
    const r = bests([session(2, 'New name', 'reps', 7, 6), session(1, 'Old name', 'reps', 9), session(3, 'Held', 'hold', 30)]);
    expect(r).toEqual([
      { exerciseId: 'x', name: 'New name', kind: 'reps', value: 9 },
      { exerciseId: 'x', name: 'Held', kind: 'hold', value: 30 },
    ]);
  });
  it('leaves out exercises that were only skipped', () => {
    expect(bests([session(1, 'Skipped', 'reps', 0, 0)])).toEqual([]);
  });
});
