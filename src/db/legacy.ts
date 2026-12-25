import type { Kind, SessionEntry, Side } from '../types';

/* The version before skills had routines. Only what's needed to keep its workouts lives here. */

/** A routine workout that was still open when the app was updated. */
export interface OldActiveRow {
  routineId: string;
  routineName: string;
  items: { exerciseId: string; name: string; kind: Kind }[];
  state: {
    steps: { type: string; item?: number; target?: number; side?: Side }[];
    results: (number | null)[];
    startedAt: number | null;
    stepStartedAt: number | null;
    pausedAt: number | null;
    pausedMs: number;
    finishedAt: number | null;
  };
}

/** The sets done in it, as a workout for the log. null when none were. */
export function closeOldWorkout({ routineId, routineName, items, state }: OldActiveRow, id: string) {
  const entries: SessionEntry[] = items.map((it) => ({ exerciseId: it.exerciseId, name: it.name, kind: it.kind, sets: [] }));
  state.steps.forEach((step, i) => {
    const actual = state.results[i];
    if (step.type !== 'work' || step.item === undefined || typeof actual !== 'number') return;
    entries[step.item].sets.push({ target: step.target ?? 0, actual, ...(step.side ? { side: step.side } : {}) });
  });
  const done = entries.filter((e) => e.sets.length > 0);
  if (done.length === 0 || state.startedAt === null) return null;
  const finishedAt = state.finishedAt ?? state.pausedAt ?? state.stepStartedAt ?? state.startedAt;
  return {
    id,
    routineId,
    routineName,
    startedAt: state.startedAt,
    finishedAt,
    durationSec: Math.max(0, Math.round((finishedAt - state.startedAt - state.pausedMs) / 1000)),
    exerciseIds: done.map((e) => e.exerciseId),
    entries: done,
  };
}
