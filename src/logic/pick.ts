import { SKILLS, type Group, type Skill } from '../content/skills';
import type { Session, SkillRow } from '../types';
import { placeOn } from './ladder';

export interface Pick {
  skill: Skill;
  why: string;
}

const REST: Record<Group, string> = {
  pull: 'your back gets a rest',
  push: 'your shoulders get a rest',
  legs: 'your legs get a rest',
  core: 'your abs get a rest',
};

/** Calendar days from `then` to `now`. */
export function daysAgo(then: number, now: number): number {
  const day = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
  return Math.round((day(now) - day(then)) / 864e5);
}

/**
 * Every skill in the order I'd suggest it: first the ones that work something other than today's and yesterday's
 * practice, then unfinished ladders, then ones I've started, then the longest since I last did it.
 */
export function suggest(rows: Map<string, SkillRow>, sessions: Session[], now: number): Pick[] {
  const last = new Map<string, number>();
  for (const s of sessions) if (s.skillId) last.set(s.skillId, Math.max(s.startedAt, last.get(s.skillId) ?? 0));
  const recent = SKILLS.filter((s) => last.has(s.id) && daysAgo(last.get(s.id)!, now) <= 1).sort((a, b) => last.get(b.id)! - last.get(a.id)!);
  const tired = new Set(recent.map((s) => s.works));

  const ranked = SKILLS.map((skill, order) => {
    const place = placeOn(skill, rows.get(skill.id));
    const at = last.get(skill.id);
    return { skill, place, at, key: [Number(tired.has(skill.works)), Number(place >= skill.rungs.length), Number(place < 0), at ?? 0, order] };
  });
  ranked.sort((a, b) => {
    const i = a.key.findIndex((v, k) => v !== b.key[k]);
    return i < 0 ? 0 : a.key[i] - b.key[i];
  });

  return ranked.map(({ skill, place, at }) => {
    const days = at === undefined ? null : daysAgo(at, now);
    const when = days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
    const own = days !== null ? `You last practiced it ${when}.` : place >= 0 ? "You're on this ladder but haven't practiced it yet." : "You haven't tried this one yet.";
    const before = recent[0];
    if (!before || tired.has(skill.works)) return { skill, why: own };
    const day = daysAgo(last.get(before.id)!, now) === 0 ? 'Today' : 'Yesterday';
    return { skill, why: `${own} ${day} was ${before.name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}, so ${REST[before.works]}.` };
  });
}
