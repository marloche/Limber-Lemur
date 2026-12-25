import type { Move, Rung, Skill } from '../content/skills';
import type { Kind, Side } from '../types';

/** One practice: a rung with its warm-up and stretches. Copied, so it doesn't change if I edit the goal halfway. */
export interface Plan {
  skillId: string;
  rung: Rung;
  restSec: number;
  warm: Move[];
  cool: Move[];
}

export type Step =
  /** Timed warm-up or stretch; `i` is its place in the plan's list. */
  | { type: 'warm'; i: number; sec: number }
  | { type: 'cool'; i: number; sec: number }
  /** Time to get into position before a hold. */
  | { type: 'lead'; set: number; side?: Side; sec: number }
  /** Reps wait for a tap. Holds count up until I come down. */
  | { type: 'work'; set: number; side?: Side; kind: Kind; goal: number }
  | { type: 'rest'; sec: number };

export type WorkStep = Extract<Step, { type: 'work' }>;

export const LEAD_SEC = 5;
/** Between the left and the right side, or the normal rest when that is shorter. */
export const SIDE_REST_SEC = 20;

export interface PlanOptions {
  restSec: number;
  warmUp: boolean;
  stretch: boolean;
}

export function makePlan(skill: Skill, rung: Rung, o: PlanOptions): Plan {
  return { skillId: skill.id, rung, restSec: o.restSec, warm: o.warmUp ? skill.warm : [], cool: o.stretch ? skill.cool : [] };
}

/** Warm-up, then every set with rests between them (left then right when it's one side at a time), then stretches. */
export function buildSteps({ rung, restSec, warm, cool }: Plan): Step[] {
  const steps: Step[] = warm.map((m, i) => ({ type: 'warm', i, sec: m.sec }));
  const sides: (Side | undefined)[] = rung.each ? ['L', 'R'] : [undefined];
  for (let set = 1; set <= rung.sets; set++) {
    for (const side of sides) {
      const sec = side === 'R' ? Math.min(SIDE_REST_SEC, restSec) : restSec;
      if ((set > 1 || side === 'R') && sec > 0) steps.push({ type: 'rest', sec });
      if (rung.kind === 'hold') steps.push({ type: 'lead', set, side, sec: LEAD_SEC });
      steps.push({ type: 'work', set, side, kind: rung.kind, goal: rung.goal });
    }
  }
  return [...steps, ...cool.map((m, i): Step => ({ type: 'cool', i, sec: m.sec }))];
}
