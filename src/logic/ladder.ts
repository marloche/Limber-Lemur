import { SKILLS, type Rung, type Skill } from '../content/skills';
import { TOP, type Kind, type SetLog, type SkillRow } from '../types';

/** Rungs climbed on this ladder, which is also the index of the rung I'm on. -1 = not started, rungs.length = all of them. */
export function placeOn(skill: Skill, row: SkillRow | undefined): number {
  if (!row?.at) return -1;
  return row.at === TOP ? skill.rungs.length : skill.rungs.findIndex((r) => r.id === row.at);
}

/** What to store for a place. */
export const placeId = (skill: Skill, place: number): string => skill.rungs[place]?.id ?? TOP;

/** The skill's rungs with my own goals on them. */
export function rungsOf(skill: Skill, row: SkillRow | undefined): Rung[] {
  return skill.rungs.map((r) => ({ ...r, ...row?.goals[r.id] }));
}

export function rungsClimbed(rows: Map<string, SkillRow>): number {
  return SKILLS.reduce((n, s) => n + Math.max(0, placeOn(s, rows.get(s.id))), 0);
}

/** One number per set. A set done on both sides counts as its weaker side. */
export function perSet(sets: SetLog[]): number[] {
  const out: number[] = [];
  for (const s of sets) {
    if (s.side === 'R' && out.length > 0) out[out.length - 1] = Math.min(out[out.length - 1], s.actual);
    else out.push(s.actual);
  }
  return out;
}

/** How many sets reached the goal, on both sides where there are two. */
export function setsReached(sets: SetLog[], rung: Pick<Rung, 'goal' | 'each'>): number {
  const whole = rung.each && sets.at(-1)?.side === 'L' ? sets.slice(0, -1) : sets; // stopped after the left side
  return perSet(whole).filter((n) => n >= rung.goal).length;
}

/** Goals move by 1 up to ten, then seconds move by 5. */
export function nextGoal(kind: Kind, goal: number, dir: 1 | -1): number {
  const step = kind === 'hold' && (dir > 0 ? goal >= 10 : goal > 10) ? 5 : 1;
  const next = dir > 0 ? Math.floor(goal / step) * step + step : Math.ceil(goal / step) * step - step;
  return Math.min(300, Math.max(1, next));
}
