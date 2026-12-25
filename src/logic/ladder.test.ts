import { describe, expect, it } from 'vitest';
import { skillById } from '../content/skills';
import { TOP, type SetLog, type SkillRow } from '../types';
import { nextGoal, perSet, placeId, placeOn, rungsClimbed, rungsOf, setsReached } from './ladder';

const hs = skillById('handstand')!;
const row = (at?: string, goals: SkillRow['goals'] = {}): SkillRow => ({ id: 'handstand', at, goals });
const both = (...n: number[]): SetLog[] => n.map((actual, i) => ({ target: 5, actual, side: i % 2 ? 'R' : 'L' }));

describe('place on a ladder', () => {
  it('goes from not started to all climbed, and back to an id', () => {
    expect(placeOn(hs, undefined)).toBe(-1);
    expect(placeOn(hs, row())).toBe(-1);
    expect(placeOn(hs, row('pike-hold'))).toBe(0);
    expect(placeOn(hs, row('chest-to-wall-hold'))).toBe(2);
    expect(placeOn(hs, row(TOP))).toBe(5);
    for (let k = 0; k <= 5; k++) expect(placeOn(hs, row(placeId(hs, k)))).toBe(k);
  });
  it('adds up every ladder', () => {
    expect(rungsClimbed(new Map())).toBe(0);
    expect(rungsClimbed(new Map([['handstand', row('chest-to-wall-hold')], ['dip', { id: 'dip', at: TOP, goals: {} }]]))).toBe(6);
  });
  it('uses my goals where I changed them', () => {
    const r = rungsOf(hs, row('pike-hold', { 'pike-hold': { sets: 4, goal: 45 } }));
    expect(r[0]).toMatchObject({ name: 'Pike hold', sets: 4, goal: 45 });
    expect(r[1]).toMatchObject({ sets: 3, goal: 3 });
  });
});

describe('sets', () => {
  it('counts the weaker side', () => {
    expect(perSet(both(6, 5, 5, 6, 4, 4))).toEqual([5, 5, 4]);
    expect(perSet([{ target: 8, actual: 8 }, { target: 8, actual: 6 }])).toEqual([8, 6]);
  });
  it('a set reaches the goal only when both sides do', () => {
    const r = { goal: 5, each: 'leg' as const };
    expect(setsReached(both(6, 5, 5, 4), r)).toBe(1);
    expect(setsReached(both(6, 5, 9), r)).toBe(1); // stopped before the right side
    expect(setsReached([{ target: 8, actual: 9 }, { target: 8, actual: 8 }], { goal: 8 })).toBe(2);
  });
});

describe('nextGoal', () => {
  it('moves reps by one, and longer holds by five', () => {
    expect(nextGoal('reps', 12, 1)).toBe(13);
    expect(nextGoal('reps', 1, -1)).toBe(1);
    expect([8, 9, 10, 12, 30].map((g) => nextGoal('hold', g, 1))).toEqual([9, 10, 15, 15, 35]);
    expect([35, 12, 15, 10, 1].map((g) => nextGoal('hold', g, -1))).toEqual([30, 10, 10, 9, 1]);
  });
});
