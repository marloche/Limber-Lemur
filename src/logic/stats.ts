import { RUNGS } from '../content/skills';
import type { Kind, Session } from '../types';

/** Midnight on the Monday of that week, local time. */
export function weekStart(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

function weeksBefore(start: number, n: number): number {
  const d = new Date(start);
  d.setDate(d.getDate() - 7 * n); // by calendar day, so a clock change can't shift it
  return d.getTime();
}

/** Practices per week, oldest first, ending with this week. */
export function perWeek(sessions: Pick<Session, 'startedAt'>[], now: number, weeks = 8): { start: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const s of sessions) {
    const w = weekStart(s.startedAt);
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const current = weekStart(now);
  return Array.from({ length: weeks }, (_, i) => {
    const start = weeksBefore(current, weeks - 1 - i);
    return { start, count: counts.get(start) ?? 0 };
  });
}

export interface Best {
  id: string;
  name: string;
  kind: Kind;
  value: number;
  /** When it was set. */
  on: number;
}

/** The best single set per rung, most recently practiced first. Old workouts count where the movement is on a ladder. */
export function bests(sessions: Session[]): Best[] {
  const map = new Map<string, { value: number; on: number; at: number }>();
  for (const s of sessions) {
    for (const e of s.entries) {
      const top = Math.max(0, ...e.sets.map((x) => x.actual));
      if (top === 0 || RUNGS.get(e.exerciseId)?.kind !== e.kind) continue;
      const cur = map.get(e.exerciseId);
      const best = !cur || top > cur.value || (top === cur.value && s.startedAt < cur.on) ? { value: top, on: s.startedAt } : cur;
      map.set(e.exerciseId, { value: best.value, on: best.on, at: Math.max(s.startedAt, cur?.at ?? 0) });
    }
  }
  return [...map]
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id, { value, on }]) => {
      const { name, kind } = RUNGS.get(id)!;
      return { id, name, kind, value, on };
    });
}
