import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { TOP, type Session } from '../types';
import { exportBackup, importBackup, parseBackup } from './backup';
import { getFocus, getPrefs, getSkills, LemurDB, setFocus, setGoal, setPlace, setPrefs } from './db';

const name = () => `test-${Math.random()}`;
const fresh = () => new LemurDB(name());

const practice: Session = {
  id: 's1', skillId: 'pistol', climbedTo: 'negative-pistol', startedAt: 1000, finishedAt: 61000, durationSec: 60,
  entries: [{ exerciseId: 'assisted-pistol', name: 'Assisted pistol', kind: 'reps', sets: [{ target: 6, actual: 6, side: 'L' }, { target: 6, actual: 7, side: 'R' }] }],
};
const workout = {
  id: 'w1', routineId: 'r', routineName: 'Push day', startedAt: 500, finishedAt: 900, durationSec: 4, exerciseIds: ['push-up'],
  entries: [{ exerciseId: 'push-up', name: 'Push-up', kind: 'reps', sets: [{ target: 8, actual: 9 }] }],
};

/** The database as the routines version made it. */
async function oldDb(dbName: string, active?: object) {
  const d = new Dexie(dbName);
  d.version(1).stores({ exercises: 'id, name, category, *targets, origin', routines: 'id, name, updatedAt', sessions: 'id, startedAt, routineId, *exerciseIds', settings: 'key', active: 'id' });
  await d.table('sessions').add(workout);
  await d.table('routines').add({ id: 'mine', name: 'My own', items: [], updatedAt: 1 });
  await d.table('settings').put({ key: 'prefs', value: { theme: 'light', sound: false, defaultRestSec: 45 } });
  if (active) await d.table('active').add({ id: 'current', ...active });
  d.close();
}

describe('updating from the routines version', () => {
  it('keeps the log and the settings that still exist', async () => {
    const n = name();
    await oldDb(n);
    const d = new LemurDB(n);
    expect(await d.sessions.toArray()).toEqual([workout]);
    expect(await getPrefs(d)).toMatchObject({ sound: false, restSec: 90, warmUp: true });
    expect((await getSkills(d)).size).toBe(0);
    d.close();
  });

  it('moves a workout that was still open into the log', async () => {
    const n = name();
    await oldDb(n, {
      routineId: 'r', routineName: 'Pull day', items: [{ exerciseId: 'dead-hang', name: 'Dead hang', kind: 'hold' }, { exerciseId: 'pull-up', name: 'Pull-up', kind: 'reps' }],
      state: {
        steps: [{ type: 'lead' }, { type: 'work', item: 0, target: 20 }, { type: 'rest', item: 0 }, { type: 'work', item: 1, target: 5 }],
        results: [null, 18, null, null], startedAt: 1000, stepStartedAt: 25000, pausedAt: 41000, pausedMs: 10000, finishedAt: null,
      },
    });
    const d = new LemurDB(n);
    expect(await d.active.count()).toBe(0);
    const [saved] = (await d.sessions.toArray()).filter((s) => s.id !== 'w1');
    expect(saved).toMatchObject({ routineName: 'Pull day', startedAt: 1000, finishedAt: 41000, durationSec: 30 });
    expect(saved.entries).toEqual([{ exerciseId: 'dead-hang', name: 'Dead hang', kind: 'hold', sets: [{ target: 20, actual: 18 }] }]);
    d.close();
  });

  it('drops an open workout with nothing done, and leaves the old tables for going back', async () => {
    const n = name();
    await oldDb(n, { routineId: 'r', routineName: 'X', items: [], state: { steps: [{ type: 'lead' }], results: [null], startedAt: 1, stepStartedAt: 1, pausedAt: null, pausedMs: 0, finishedAt: null } });
    const d = new LemurDB(n);
    expect(await d.sessions.count()).toBe(1);
    await d.sessions.add(practice);
    d.close();

    const old = new Dexie(n);
    old.version(1).stores({ exercises: 'id, name, category, *targets, origin', routines: 'id, name, updatedAt', sessions: 'id, startedAt, routineId, *exerciseIds', settings: 'key', active: 'id' });
    expect(await old.table('routines').toArray()).toMatchObject([{ id: 'mine' }]);
    expect(await old.table('sessions').count()).toBe(2);
    old.close();
  });
});

describe('my steps', () => {
  it('remembers the skill I was on', async () => {
    const d = fresh();
    expect(await getFocus(d)).toBeUndefined();
    await setFocus('dip', d);
    expect(await getFocus(d)).toBe('dip');
    d.close();
  });

  it('remembers a place and a goal without losing either', async () => {
    const d = fresh();
    await setGoal('dip', 'support-hold', { sets: 4, goal: 25 }, d);
    expect((await getSkills(d)).get('dip')!.at).toBeUndefined();
    await setPlace('dip', 'negative-dip', d);
    await setGoal('dip', 'dip', { sets: 3, goal: 10 }, d);
    expect((await getSkills(d)).get('dip')).toEqual({ id: 'dip', at: 'negative-dip', goals: { 'support-hold': { sets: 4, goal: 25 }, dip: { sets: 3, goal: 10 } } });
    d.close();
  });
});

describe('backup', () => {
  it('round-trips everything through a file into another device', async () => {
    const a = fresh();
    await a.sessions.bulkAdd([practice, workout as Session]);
    await setPlace('pistol', 'negative-pistol', a);
    await setPlace('dip', TOP, a);
    await setGoal('pistol', 'negative-pistol', { sets: 5, goal: 2 }, a);
    await setPrefs({ restSec: 120, stretch: false }, a);

    const b = fresh();
    await b.sessions.add({ ...practice, id: 'gone' });
    await setPlace('planche', 'frog-stand', b);
    await importBackup(parseBackup(JSON.stringify(await exportBackup(a)))!, b);

    expect(await b.sessions.toArray()).toEqual(await a.sessions.toArray());
    expect(await getSkills(b)).toEqual(await getSkills(a));
    expect(await getPrefs(b)).toEqual(await getPrefs(a));
    a.close();
    b.close();
  });

  it('restores a file from the routines version, and keeps my steps', async () => {
    const file = JSON.stringify({ app: 'limber-lemur', version: 1, exportedAt: '2026-12-25T00:00:00Z', seedVersion: 1, prefs: { theme: 'system', sound: false, defaultRestSec: 45 }, exercises: [{ id: 'x' }], routines: [], sessions: [workout] });
    const d = fresh();
    await setPlace('dip', 'dip', d);
    await d.sessions.add(practice);
    await importBackup(parseBackup(file)!, d);
    expect(await d.sessions.toArray()).toEqual([workout]);
    expect((await getSkills(d)).get('dip')!.at).toBe('dip');
    expect(await getPrefs(d)).toMatchObject({ sound: false, restSec: 90 });
    d.close();
  });

  it('rejects anything that is not a whole backup', async () => {
    const d = fresh();
    await d.sessions.add(practice);
    await setPlace('dip', 'dip', d);
    const good = await exportBackup(d);
    const without = (patch: object) => parseBackup(JSON.stringify({ ...good, ...patch }));
    expect(without({})).not.toBeNull();
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('[]')).toBeNull();
    expect(without({ app: 'other' })).toBeNull();
    expect(without({ version: 3 })).toBeNull();
    expect(without({ sessions: undefined })).toBeNull();
    expect(without({ skills: undefined })).toBeNull();
    expect(without({ skills: [{ id: 'dip', at: 'dip', goals: { dip: { sets: 0, goal: 5 } } }] })).toBeNull();
    expect(without({ sessions: [{ ...practice, skillId: undefined }] })).toBeNull();
    expect(without({ sessions: [{ ...practice, entries: [{ ...practice.entries[0], sets: [{ target: 1 }] }] }] })).toBeNull();
    d.close();
  });

  it('changes nothing when a write fails halfway', async () => {
    const d = fresh();
    await d.sessions.add(practice);
    await setPlace('dip', 'dip', d);
    const before = await exportBackup(d, 0);
    await expect(importBackup({ ...before, skills: [], sessions: [practice, practice] }, d)).rejects.toThrow();
    expect(await exportBackup(d, 0)).toEqual(before);
    d.close();
  });
});
