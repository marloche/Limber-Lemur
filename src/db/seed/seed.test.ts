import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../types';
import { LemurDB, ensureSeed } from '../db';
import { SEED_EXERCISES } from './exercises';
import { SEED_ROUTINES } from './routines';

const ids = new Set(SEED_EXERCISES.map((e) => e.id));

describe('seed data', () => {
  it('has 30–40 exercises with unique ids', () => {
    expect(SEED_EXERCISES.length).toBeGreaterThanOrEqual(30);
    expect(SEED_EXERCISES.length).toBeLessThanOrEqual(40);
    expect(ids.size).toBe(SEED_EXERCISES.length);
  });

  it('covers every category, and each exercise has what the player needs', () => {
    for (const c of CATEGORIES) expect(SEED_EXERCISES.some((e) => e.category === c.id)).toBe(true);
    for (const e of SEED_EXERCISES) {
      expect(e.cue.length).toBeGreaterThan(20);
      expect(e.targets.length).toBeGreaterThan(0);
      if (e.kind === 'reps') expect(e.defaultReps).toBeGreaterThan(0);
      else expect(e.defaultSec).toBeGreaterThan(0);
    }
  });

  it('progression links point to real exercises without loops', () => {
    for (const e of SEED_EXERCISES) {
      const seen = new Set<string>();
      let cur: string | undefined = e.id;
      while (cur) {
        expect(ids.has(cur)).toBe(true);
        expect(seen.has(cur)).toBe(false);
        seen.add(cur);
        cur = SEED_EXERCISES.find((x) => x.id === cur)?.nextId;
      }
    }
  });

  it('starter routines use real exercises with matching kinds', () => {
    for (const r of SEED_ROUTINES) {
      expect(r.items.length).toBeGreaterThan(0);
      for (const it of r.items) {
        const ex = SEED_EXERCISES.find((e) => e.id === it.exerciseId);
        expect(ex, `${r.id}: ${it.exerciseId}`).toBeDefined();
        if (ex!.kind === 'reps') expect(it.reps).toBeGreaterThan(0);
        else expect(it.holdSec).toBeGreaterThan(0);
      }
    }
  });
});

describe('ensureSeed', () => {
  it('seeds once, keeps my edits, and does not bring back a deleted starter', async () => {
    const d = new LemurDB(`seed-test-${Math.random()}`);
    await ensureSeed(d);
    expect(await d.exercises.count()).toBe(SEED_EXERCISES.length);
    expect(await d.routines.count()).toBe(SEED_ROUTINES.length);

    await d.exercises.update('plank', { cue: 'my own cue' });
    await d.routines.delete('starter-split-push');
    await ensureSeed(d);
    expect((await d.exercises.get('plank'))?.cue).toBe('my own cue');
    expect(await d.routines.get('starter-split-push')).toBeUndefined();
    d.close();
  });
});
