import Dexie, { type EntityTable } from 'dexie';
import type { PlanItem } from '../engine/plan';
import type { SessionState } from '../engine/session';
import { DEFAULT_PREFS, type Exercise, type Prefs, type Routine, type Session } from '../types';
import { SEED_EXERCISES } from './seed/exercises';
import { SEED_ROUTINES } from './seed/routines';

/** Prefixed with the app slug: other apps share the marloche.github.io origin. */
export const DB_NAME = 'limber-lemur';

/** Bump when seeds change; missing seed exercises and starters are then added (edits are never overwritten). */
export const SEED_VERSION = 1;

export interface SettingRow {
  key: string;
  value: unknown;
}

/** The session in progress, so a reload resumes it. One row, id 'current'. */
export interface ActiveRow {
  id: 'current';
  routineId: string;
  routineName: string;
  items: PlanItem[];
  state: SessionState;
}

export class LemurDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  routines!: EntityTable<Routine, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  settings!: EntityTable<SettingRow, 'key'>;
  active!: EntityTable<ActiveRow, 'id'>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores({
      exercises: 'id, name, category, *targets, origin',
      routines: 'id, name, updatedAt',
      sessions: 'id, startedAt, routineId, *exerciseIds',
      settings: 'key',
      active: 'id',
    });
  }
}

export const db = new LemurDB();

/** Adds seed exercises and starter routines that aren't there yet. Runs on every start; cheap when up to date. */
export async function ensureSeed(d: LemurDB = db): Promise<void> {
  await d.transaction('rw', d.exercises, d.routines, d.settings, async () => {
    const row = await d.settings.get('seedVersion');
    const have = typeof row?.value === 'number' ? row.value : 0;
    if (have >= SEED_VERSION) return;
    const exIds = new Set(await d.exercises.toCollection().primaryKeys());
    await d.exercises.bulkAdd(SEED_EXERCISES.filter((e) => !exIds.has(e.id)));
    // Starters are only added on the very first run, so one I deleted doesn't come back.
    if (have === 0) {
      const rIds = new Set(await d.routines.toCollection().primaryKeys());
      await d.routines.bulkAdd(SEED_ROUTINES.filter((r) => !rIds.has(r.id)));
    }
    await d.settings.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}

export async function getPrefs(d: LemurDB = db): Promise<Prefs> {
  const row = await d.settings.get('prefs');
  return { ...DEFAULT_PREFS, ...((row?.value as Partial<Prefs> | undefined) ?? {}) };
}

export async function setPrefs(patch: Partial<Prefs>, d: LemurDB = db): Promise<void> {
  const prefs = await getPrefs(d);
  await d.settings.put({ key: 'prefs', value: { ...prefs, ...patch } });
}

export const newId = (): string => crypto.randomUUID();
