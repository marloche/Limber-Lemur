import { CATEGORIES, type Exercise, type Prefs, type Routine, type Session } from '../types';
import { db, ensureSeed, getPrefs, SEED_VERSION, setPrefs, type LemurDB } from './db';

/** Everything except a workout in progress. */
export interface Backup {
  app: 'limber-lemur';
  version: 1;
  exportedAt: string;
  seedVersion: number;
  prefs: Partial<Prefs>;
  exercises: Exercise[];
  routines: Routine[];
  sessions: Session[];
}

export async function exportBackup(d: LemurDB = db, now = Date.now()): Promise<Backup> {
  return d.transaction('r', d.exercises, d.routines, d.sessions, d.settings, async () => {
    const seed = await d.settings.get('seedVersion');
    return {
      app: 'limber-lemur',
      version: 1,
      exportedAt: new Date(now).toISOString(),
      seedVersion: typeof seed?.value === 'number' ? seed.value : SEED_VERSION,
      prefs: await getPrefs(d),
      exercises: await d.exercises.toArray(),
      routines: await d.routines.toArray(),
      sessions: await d.sessions.toArray(),
    };
  });
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const list = (v: unknown, ok: (x: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.every(ok);
const maybe = (v: unknown, ok: (x: unknown) => boolean) => v === undefined || ok(v);
const kind = (v: unknown) => v === 'reps' || v === 'hold';
const bool = (v: unknown) => typeof v === 'boolean';
const id = (v: unknown) => str(v) && v !== '';

const isExercise = (v: unknown) =>
  rec(v) && id(v.id) && str(v.name) && str(v.cue) && kind(v.kind) && bool(v.unilateral) &&
  CATEGORIES.some((c) => c.id === v.category) && list(v.targets, str) &&
  maybe(v.defaultReps, num) && maybe(v.defaultSec, num) && maybe(v.nextId, str) &&
  (v.origin === 'seed' || v.origin === 'custom');

const isItem = (v: unknown) =>
  rec(v) && id(v.exerciseId) && num(v.sets) && num(v.restSec) && bool(v.perSide) && maybe(v.reps, num) && maybe(v.holdSec, num);

const isRoutine = (v: unknown) =>
  rec(v) && id(v.id) && str(v.name) && num(v.updatedAt) && maybe(v.description, str) && list(v.items, isItem);

const isEntry = (v: unknown) =>
  rec(v) && id(v.exerciseId) && str(v.name) && kind(v.kind) &&
  list(v.sets, (s) => rec(s) && num(s.target) && num(s.actual) && maybe(s.side, (x) => x === 'L' || x === 'R'));

const isSession = (v: unknown) =>
  rec(v) && id(v.id) && str(v.routineId) && str(v.routineName) && num(v.startedAt) && num(v.finishedAt) &&
  num(v.durationSec) && list(v.exerciseIds, str) && list(v.entries, isEntry);

function cleanPrefs(v: unknown): Partial<Prefs> {
  if (!rec(v)) return {};
  const out: Partial<Prefs> = {};
  if (num(v.defaultRestSec) && v.defaultRestSec >= 0) out.defaultRestSec = v.defaultRestSec;
  if (typeof v.sound === 'boolean') out.sound = v.sound;
  if (typeof v.vibration === 'boolean') out.vibration = v.vibration;
  if (v.theme === 'system' || v.theme === 'light' || v.theme === 'dark') out.theme = v.theme;
  return out;
}

/** Reads a backup file. null when it isn't one or any record is damaged, so a bad file never replaces good data. */
export function parseBackup(text: string): Backup | null {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  if (!rec(v) || v.app !== 'limber-lemur' || v.version !== 1) return null;
  if (!list(v.exercises, isExercise) || !list(v.routines, isRoutine) || !list(v.sessions, isSession)) return null;
  return {
    app: 'limber-lemur',
    version: 1,
    exportedAt: str(v.exportedAt) ? v.exportedAt : '',
    seedVersion: num(v.seedVersion) && v.seedVersion >= 1 ? v.seedVersion : 1,
    prefs: cleanPrefs(v.prefs),
    exercises: v.exercises as Exercise[],
    routines: v.routines as Routine[],
    sessions: v.sessions as Session[],
  };
}

/** Replaces everything with the backup, in one transaction: it all lands or nothing changes. */
export async function importBackup(b: Backup, d: LemurDB = db): Promise<void> {
  await d.transaction('rw', d.exercises, d.routines, d.sessions, d.settings, async () => {
    await Promise.all([d.exercises.clear(), d.routines.clear(), d.sessions.clear()]);
    await d.exercises.bulkAdd(b.exercises);
    await d.routines.bulkAdd(b.routines);
    await d.sessions.bulkAdd(b.sessions);
    await setPrefs(b.prefs, d);
    await d.settings.put({ key: 'seedVersion', value: b.seedVersion });
    await ensureSeed(d); // a backup from an older version still gets newer exercises
  });
}
