import type { Goal, Prefs, Session, SkillRow } from '../types';
import { db, getPrefs, setPrefs, type LemurDB } from './db';

/** Everything except a practice in progress. */
export interface Backup {
  app: 'limber-lemur';
  version: 2;
  exportedAt: string;
  prefs: Partial<Prefs>;
  /** null in a file from before skills: my ladders then stay as they are. */
  skills: SkillRow[] | null;
  sessions: Session[];
}

export async function exportBackup(d: LemurDB = db, now = Date.now()): Promise<Backup> {
  return d.transaction('r', d.skills, d.sessions, d.settings, async () => ({
    app: 'limber-lemur',
    version: 2,
    exportedAt: new Date(now).toISOString(),
    prefs: cleanPrefs(await getPrefs(d)),
    skills: await d.skills.toArray(),
    sessions: await d.sessions.toArray(),
  }));
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const list = (v: unknown, ok: (x: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.every(ok);
const maybe = (v: unknown, ok: (x: unknown) => boolean) => v === undefined || ok(v);
const id = (v: unknown) => str(v) && v !== '';

const isGoal = (v: unknown): v is Goal => rec(v) && num(v.sets) && v.sets >= 1 && num(v.goal) && v.goal >= 1;
const isSkill = (v: unknown) => rec(v) && id(v.id) && maybe(v.at, id) && rec(v.goals) && Object.values(v.goals).every(isGoal);

const isEntry = (v: unknown) =>
  rec(v) && id(v.exerciseId) && str(v.name) && (v.kind === 'reps' || v.kind === 'hold') &&
  list(v.sets, (s) => rec(s) && num(s.target) && num(s.actual) && maybe(s.side, (x) => x === 'L' || x === 'R'));

/** A practice has a skill, an old workout has a routine name. */
const isSession = (v: unknown) =>
  rec(v) && id(v.id) && (id(v.skillId) || str(v.routineName)) && maybe(v.climbedTo, id) &&
  num(v.startedAt) && num(v.finishedAt) && num(v.durationSec) && list(v.entries, isEntry);

function cleanPrefs(v: unknown): Partial<Prefs> {
  if (!rec(v)) return {};
  const out: Partial<Prefs> = {};
  if (num(v.restSec) && v.restSec >= 0) out.restSec = v.restSec;
  for (const k of ['warmUp', 'stretch', 'sound', 'vibration'] as const) {
    const on = v[k];
    if (typeof on === 'boolean') out[k] = on;
  }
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
  if (!rec(v) || v.app !== 'limber-lemur' || (v.version !== 1 && v.version !== 2)) return null;
  if (!list(v.sessions, isSession) || (v.version === 2 && !list(v.skills, isSkill))) return null;
  return {
    app: 'limber-lemur',
    version: 2,
    exportedAt: str(v.exportedAt) ? v.exportedAt : '',
    prefs: cleanPrefs(v.prefs),
    skills: v.version === 2 ? (v.skills as SkillRow[]) : null,
    sessions: v.sessions as Session[],
  };
}

/** Replaces the log and the ladders with the backup, in one transaction: it all lands or nothing changes. */
export async function importBackup(b: Backup, d: LemurDB = db): Promise<void> {
  await d.transaction('rw', d.skills, d.sessions, d.settings, async () => {
    await d.sessions.clear();
    await d.sessions.bulkAdd(b.sessions);
    if (b.skills) {
      await d.skills.clear();
      await d.skills.bulkAdd(b.skills);
    }
    await setPrefs(b.prefs, d);
  });
}
