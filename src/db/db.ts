import Dexie, { type EntityTable } from 'dexie';
import type { Plan } from '../engine/plan';
import type { SessionState } from '../engine/session';
import { DEFAULT_PREFS, type Goal, type Prefs, type Session, type SkillRow } from '../types';
import { closeOldWorkout, type OldActiveRow } from './legacy';

/** Prefixed with the app slug: other apps share the marloche.github.io origin. */
export const DB_NAME = 'limber-lemur';

export interface SettingRow {
  key: string;
  value: unknown;
}

/** The practice in progress, so a reload resumes it. One row, id 'current'. */
export interface ActiveRow {
  id: 'current';
  plan: Plan;
  state: SessionState;
}

export class LemurDB extends Dexie {
  skills!: EntityTable<SkillRow, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  settings!: EntityTable<SettingRow, 'key'>;
  active!: EntityTable<ActiveRow, 'id'>;

  constructor(name = DB_NAME) {
    super(name);
    // Version 1 had an exercise library and routines. Those two tables are left alone, unused: going back to the
    // old version then still finds them.
    this.version(1).stores({
      exercises: 'id, name, category, *targets, origin',
      routines: 'id, name, updatedAt',
      sessions: 'id, startedAt, routineId, *exerciseIds',
      settings: 'key',
      active: 'id',
    });
    this.version(2)
      .stores({ skills: 'id' })
      .upgrade(async (tx) => {
        const open = (await tx.table('active').get('current')) as OldActiveRow | undefined;
        if (!open) return;
        const workout = closeOldWorkout(open, newId());
        if (workout) await tx.table('sessions').add(workout);
        await tx.table('active').delete('current');
      });
  }
}

export const newId = (): string => crypto.randomUUID();

export const db = new LemurDB();

export async function getSkills(d: LemurDB = db): Promise<Map<string, SkillRow>> {
  return new Map((await d.skills.toArray()).map((r) => [r.id, r]));
}

async function patchSkill(id: string, change: (row: SkillRow) => SkillRow, d: LemurDB): Promise<void> {
  await d.transaction('rw', d.skills, async () => {
    await d.skills.put(change((await d.skills.get(id)) ?? { id, goals: {} }));
  });
}

/** Puts me on a rung, by id, or on TOP. */
export const setPlace = (skillId: string, at: string, d: LemurDB = db) => patchSkill(skillId, (r) => ({ ...r, at }), d);

export const setGoal = (skillId: string, rungId: string, goal: Goal, d: LemurDB = db) =>
  patchSkill(skillId, (r) => ({ ...r, goals: { ...r.goals, [rungId]: goal } }), d);

/** The skill on the moon: the last one I picked or practiced. */
export async function getFocus(d: LemurDB = db): Promise<string | undefined> {
  const value = (await d.settings.get('focus'))?.value;
  return typeof value === 'string' ? value : undefined;
}

export async function setFocus(skillId: string, d: LemurDB = db): Promise<void> {
  await d.settings.put({ key: 'focus', value: skillId });
}

export async function getPrefs(d: LemurDB = db): Promise<Prefs> {
  const row = await d.settings.get('prefs');
  return { ...DEFAULT_PREFS, ...((row?.value as Partial<Prefs> | undefined) ?? {}) };
}

export async function setPrefs(patch: Partial<Prefs>, d: LemurDB = db): Promise<void> {
  const prefs = await getPrefs(d);
  await d.settings.put({ key: 'prefs', value: { ...prefs, ...patch } });
}
