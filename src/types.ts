export type Category = 'push' | 'pull' | 'legs' | 'core' | 'mobility' | 'stretch';
export type Kind = 'reps' | 'hold';
export type Side = 'L' | 'R';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'stretch', label: 'Stretch' },
];

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  targets: string[];
  kind: Kind;
  /** Reps per set for `reps` exercises. */
  defaultReps?: number;
  /** Seconds per set for `hold` exercises. */
  defaultSec?: number;
  /** Done one side at a time; new routine items default to per-side. */
  unilateral: boolean;
  /** Short form cue, original text. */
  cue: string;
  /** The next, harder exercise in its progression. The easier one is derived. */
  nextId?: string;
  /** 'seed' ships with the app, 'custom' was made by me. A string, because IndexedDB can't index booleans. */
  origin: 'seed' | 'custom';
}

export interface RoutineItem {
  exerciseId: string;
  sets: number;
  /** Reps per set (reps exercises). */
  reps?: number;
  /** Seconds per set (hold exercises). */
  holdSec?: number;
  /** Rest after each set, in seconds. 0 = no rest. */
  restSec: number;
  /** Run left then right for each set. */
  perSide: boolean;
}

export interface Routine {
  id: string;
  name: string;
  description?: string;
  items: RoutineItem[];
  updatedAt: number;
  starter?: boolean;
}

export interface SetLog {
  target: number;
  actual: number;
  side?: Side;
}

export interface SessionEntry {
  exerciseId: string;
  name: string;
  kind: Kind;
  sets: SetLog[];
}

export interface Session {
  id: string;
  routineId: string;
  /** Snapshot, so the log still reads right after the routine is renamed or deleted. */
  routineName: string;
  startedAt: number;
  finishedAt: number;
  /** Active time: pauses don't count. */
  durationSec: number;
  exerciseIds: string[];
  entries: SessionEntry[];
}

export type Theme = 'system' | 'light' | 'dark';

export interface Prefs {
  defaultRestSec: number;
  sound: boolean;
  vibration: boolean;
  theme: Theme;
}

export const DEFAULT_PREFS: Prefs = { defaultRestSec: 45, sound: true, vibration: true, theme: 'dark' };
