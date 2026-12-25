export type Kind = 'reps' | 'hold';
export type Side = 'L' | 'R';

export interface SetLog {
  target: number;
  actual: number;
  side?: Side;
}

export interface SessionEntry {
  /** The rung's id. The same movement has the same id on every ladder, so it shares one best. */
  exerciseId: string;
  name: string;
  kind: Kind;
  sets: SetLog[];
}

/** One saved practice, or a workout from before the app was about skills (those have a routine name and no skill). */
export interface Session {
  id: string;
  skillId?: string;
  /** Where on the ladder this practice took me: a rung id, or TOP. Missing when I stayed on the same rung. */
  climbedTo?: string;
  routineName?: string;
  startedAt: number;
  finishedAt: number;
  /** Active time: pauses don't count. */
  durationSec: number;
  entries: SessionEntry[];
}

export interface Goal {
  sets: number;
  /** Reps or seconds per set. */
  goal: number;
}

/** Marks a ladder with every rung climbed. */
export const TOP = 'top';

/** My place on one skill's ladder. No row, or no `at`, means not started. */
export interface SkillRow {
  id: string;
  /** The rung I'm working on, or TOP. An id, so adding a rung later can't move me. */
  at?: string;
  /** Goals I changed, by rung id. */
  goals: Record<string, Goal>;
}

export type Theme = 'system' | 'light' | 'dark';

export interface Prefs {
  restSec: number;
  warmUp: boolean;
  stretch: boolean;
  sound: boolean;
  vibration: boolean;
  theme: Theme;
}

export const DEFAULT_PREFS: Prefs = { restSec: 90, warmUp: true, stretch: true, sound: true, vibration: true, theme: 'dark' };
