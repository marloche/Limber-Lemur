import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Session } from '../types';
import { exportBackup, importBackup, parseBackup } from './backup';
import { ensureSeed, getPrefs, LemurDB, setPrefs } from './db';

const fresh = async () => {
  const d = new LemurDB(`backup-test-${Math.random()}`);
  await ensureSeed(d);
  return d;
};
const session: Session = {
  id: 's1', routineId: 'r', routineName: 'Mine', startedAt: 1000, finishedAt: 61000, durationSec: 60, exerciseIds: ['plank'],
  entries: [{ exerciseId: 'plank', name: 'Plank', kind: 'hold', sets: [{ target: 20, actual: 17 }, { target: 20, actual: 20, side: 'L' }] }],
};

describe('backup', () => {
  it('round-trips everything through a file into another device', async () => {
    const a = await fresh();
    await a.sessions.add(session);
    await a.routines.delete('starter-split-push');
    await a.exercises.update('plank', { cue: 'my cue' });
    await a.exercises.add({ id: 'c1', name: 'Archer', category: 'push', targets: ['chest'], kind: 'reps', defaultReps: 6, unilateral: true, cue: '', nextId: 'push-up', origin: 'custom' });
    await setPrefs({ theme: 'light', defaultRestSec: 90 }, a);

    const b = await fresh();
    await b.sessions.add({ ...session, id: 'old' });
    const file = parseBackup(JSON.stringify(await exportBackup(a)))!;
    await importBackup(file, b);

    expect(await b.exercises.toArray()).toEqual(await a.exercises.toArray());
    expect(await b.routines.toArray()).toEqual(await a.routines.toArray());
    expect(await b.sessions.toArray()).toEqual([session]);
    expect(await getPrefs(b)).toEqual(await getPrefs(a));
    a.close();
    b.close();
  });

  it('rejects anything that is not a whole backup', async () => {
    const d = await fresh();
    await d.sessions.add(session);
    const good = await exportBackup(d);
    const without = (patch: object) => parseBackup(JSON.stringify({ ...good, ...patch }));
    expect(without({})).not.toBeNull();
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('[]')).toBeNull();
    expect(without({ app: 'other' })).toBeNull();
    expect(without({ version: 2 })).toBeNull();
    expect(without({ sessions: undefined })).toBeNull();
    expect(without({ sessions: [{ ...session, entries: [{ ...session.entries[0], sets: [{ target: 1 }] }] }] })).toBeNull();
    expect(without({ exercises: [{ ...good.exercises[0], category: 'nope' }] })).toBeNull();
    d.close();
  });

  it('changes nothing when a write fails halfway', async () => {
    const d = await fresh();
    await d.sessions.add(session);
    const before = await exportBackup(d, 0);
    await expect(importBackup({ ...before, sessions: [session, session] }, d)).rejects.toThrow();
    expect(await exportBackup(d, 0)).toEqual(before);
    d.close();
  });
});
