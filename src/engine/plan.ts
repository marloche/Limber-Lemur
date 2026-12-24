import type { Category, Exercise, Kind, Routine, Side } from '../types';

/** One routine item with everything the player needs, copied so a session doesn't change if the library does. */
export interface PlanItem {
  exerciseId: string;
  name: string;
  cue: string;
  category: Category;
  kind: Kind;
  sets: number;
  /** Reps for `reps`, seconds for `hold`. */
  target: number;
  restSec: number;
  perSide: boolean;
}

export type Step =
  | { type: 'lead'; sec: number }
  | { type: 'work'; item: number; set: number; side?: Side; kind: Kind; target: number }
  | { type: 'switch'; item: number; sec: number }
  | { type: 'rest'; item: number; sec: number };

export interface PlanOptions {
  leadSec?: number;
  switchSec?: number;
}

export const LEAD_SEC = 5;
export const SWITCH_SEC = 5;

/** Turns a routine into the player's items. Items whose exercise was deleted are dropped. */
export function toPlanItems(routine: Routine, exercises: Map<string, Exercise>): PlanItem[] {
  const out: PlanItem[] = [];
  for (const it of routine.items) {
    const ex = exercises.get(it.exerciseId);
    if (!ex) continue;
    const target = ex.kind === 'hold' ? (it.holdSec ?? ex.defaultSec ?? 30) : (it.reps ?? ex.defaultReps ?? 10);
    out.push({
      exerciseId: ex.id,
      name: ex.name,
      cue: ex.cue,
      category: ex.category,
      kind: ex.kind,
      sets: Math.max(1, it.sets),
      target: Math.max(1, target),
      restSec: Math.max(0, it.restSec),
      perSide: it.perSide,
    });
  }
  return out;
}

/**
 * Flattens items into the steps the player walks through:
 * lead-in, then per item and set: work (left, switch, right when per-side), then rest.
 * No rest after the very last set of the routine.
 */
export function buildSteps(items: PlanItem[], opts: PlanOptions = {}): Step[] {
  const leadSec = opts.leadSec ?? LEAD_SEC;
  const switchSec = opts.switchSec ?? SWITCH_SEC;
  const steps: Step[] = [];
  if (leadSec > 0) steps.push({ type: 'lead', sec: leadSec });
  items.forEach((it, i) => {
    for (let set = 1; set <= it.sets; set++) {
      const sides: (Side | undefined)[] = it.perSide ? ['L', 'R'] : [undefined];
      sides.forEach((side, j) => {
        steps.push({ type: 'work', item: i, set, side, kind: it.kind, target: it.target });
        if (it.perSide && j === 0 && switchSec > 0) steps.push({ type: 'switch', item: i, sec: switchSec });
      });
      const last = i === items.length - 1 && set === it.sets;
      if (!last && it.restSec > 0) steps.push({ type: 'rest', item: i, sec: it.restSec });
    }
  });
  return steps;
}

/** Rough length in seconds; a rep counts as 3 s. */
export function estimateSec(items: PlanItem[], opts: PlanOptions = {}): number {
  return buildSteps(items, opts).reduce((sum, s) => {
    if (s.type === 'work') return sum + (s.kind === 'hold' ? s.target : s.target * 3);
    return sum + s.sec;
  }, 0);
}
