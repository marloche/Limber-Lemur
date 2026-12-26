import { describe, expect, it } from 'vitest';
import type { Session } from '../types';
import { bests, perWeek, weekStart } from './stats';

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

describe('bests', () => {
  const did = (startedAt: number, exerciseId: string, kind: 'reps' | 'hold', ...actual: number[]) =>
    ({ startedAt, entries: [{ exerciseId, name: 'Old name', kind, sets: actual.map((a) => ({ target: 8, actual: a })) }] }) as unknown as Session;

  it('takes the best set of each step and its day, newest first, old workouts included', () => {
    expect(bests([did(1, 'pull-up', 'reps', 9), did(3, 'dead-hang', 'hold', 30, 41), did(2, 'pull-up', 'reps', 7)])).toEqual([
      { id: 'dead-hang', name: 'Dead hang', kind: 'hold', value: 41, on: 3 },
      { id: 'pull-up', name: 'Pull-up', kind: 'reps', value: 9, on: 1 },
    ]);
  });
  it('keeps the first day a best was reached', () => {
    expect(bests([did(5, 'pull-up', 'reps', 9), did(2, 'pull-up', 'reps', 9), did(8, 'pull-up', 'reps', 4)])[0]).toMatchObject({ value: 9, on: 2 });
  });
  it('leaves out skipped sets, things that are not on a ladder, and a changed kind', () => {
    expect(bests([did(1, 'pull-up', 'reps', 0, 0), did(1, 'childs-pose', 'hold', 60), did(1, 'push-up', 'hold', 60)])).toEqual([]);
  });
});
