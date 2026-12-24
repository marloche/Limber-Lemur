import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../db/seed/exercises';
import { filterExercises, leadsTo, progressionChain } from './library';

const none = { query: '', category: null, target: null };

describe('filterExercises', () => {
  it('returns everything with no filter, sorted by category', () => {
    const all = filterExercises(SEED_EXERCISES, none);
    expect(all).toHaveLength(SEED_EXERCISES.length);
    expect(all[0].category).toBe('push');
    expect(all.at(-1)!.category).toBe('stretch');
  });

  it('filters by category and target', () => {
    const r = filterExercises(SEED_EXERCISES, { ...none, category: 'stretch', target: 'hips' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((e) => e.category === 'stretch' && e.targets.includes('hips'))).toBe(true);
  });

  it('matches every search word, case-insensitive', () => {
    const r = filterExercises(SEED_EXERCISES, { ...none, query: 'PUSH diamond' });
    expect(r.map((e) => e.id)).toEqual(['diamond-push-up']);
  });
});

describe('progressionChain', () => {
  it('returns the full chain from the middle', () => {
    expect(progressionChain('push-up', SEED_EXERCISES).map((e) => e.id)).toEqual([
      'wall-push-up',
      'incline-push-up',
      'push-up',
      'diamond-push-up',
    ]);
  });

  it('is just the exercise when it has no progression', () => {
    expect(progressionChain('cobra', SEED_EXERCISES).map((e) => e.id)).toEqual(['cobra']);
  });
});

describe('leadsTo', () => {
  it('follows links forward only, so the form can refuse a loop', () => {
    expect(leadsTo('wall-push-up', 'push-up', SEED_EXERCISES)).toBe(true);
    expect(leadsTo('push-up', 'wall-push-up', SEED_EXERCISES)).toBe(false);
    expect(leadsTo('push-up', 'push-up', SEED_EXERCISES)).toBe(true);
  });
});
