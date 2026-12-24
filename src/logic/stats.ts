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

function countByWeek(sessions: Pick<Session, 'startedAt'>[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const s of sessions) {
    const w = weekStart(s.startedAt);
    map.set(w, (map.get(w) ?? 0) + 1);
  }
  return map;
}

/** Workouts per week, oldest first, ending with this week. */
export function perWeek(sessions: Pick<Session, 'startedAt'>[], now: number, weeks = 8): { start: number; count: number }[] {
  const counts = countByWeek(sessions);
  const current = weekStart(now);
  return Array.from({ length: weeks }, (_, i) => {
    const start = weeksBefore(current, weeks - 1 - i);
    return { start, count: counts.get(start) ?? 0 };
  });
}

/** Weeks in a row with at least one workout. This week only counts once it has one, and doesn't break the streak before that. */
export function weekStreak(sessions: Pick<Session, 'startedAt'>[], now: number): number {
  const counts = countByWeek(sessions);
  const current = weekStart(now);
  let n = 0;
  let back = counts.has(current) ? 0 : 1;
  while (counts.has(weeksBefore(current, back))) {
    n++;
    back++;
  }
  return n;
}

export interface Best {
  exerciseId: string;
  name: string;
  kind: Kind;
  value: number;
}

/** The best single set per exercise, most trained exercise first. */
export function bests(sessions: Session[]): Best[] {
  const map = new Map<string, Best & { sessions: number; at: number }>();
  for (const s of sessions) {
    for (const e of s.entries) {
      const top = Math.max(0, ...e.sets.map((x) => x.actual));
      if (top === 0) continue;
      const key = `${e.exerciseId}/${e.kind}`; // reps and seconds never compete, even if an exercise changed kind
      const cur = map.get(key);
      const newer = !cur || s.startedAt >= cur.at;
      map.set(key, {
        exerciseId: e.exerciseId,
        kind: e.kind,
        name: newer ? e.name : cur.name,
        at: newer ? s.startedAt : cur.at,
        value: Math.max(top, cur?.value ?? 0),
        sessions: (cur?.sessions ?? 0) + 1,
      });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name))
    .map(({ exerciseId, name, kind, value }) => ({ exerciseId, name, kind, value }));
}
