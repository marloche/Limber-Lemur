import { describe, expect, it } from 'vitest';
import { SKILLS } from '../content/skills';
import { TOP, type Session, type SkillRow } from '../types';
import { daysAgo, suggest } from './pick';

const now = new Date(2026, 11, 25, 9).getTime();
const did = (skillId: string, days: number) => ({ skillId, startedAt: new Date(2026, 11, 25 - days, 20).getTime() }) as Session;
const on = (...ids: string[]) => new Map<string, SkillRow>(ids.map((id) => [id, { id, at: SKILLS.find((s) => s.id === id)!.rungs[1].id, goals: {} }]));

describe('pick for me', () => {
  it('counts calendar days, not 24 hours', () => {
    expect(daysAgo(new Date(2026, 11, 24, 23, 50).getTime(), now)).toBe(1);
    expect(daysAgo(now, now)).toBe(0);
  });
  it('rests what I worked yesterday, then takes the one I left longest', () => {
    const [first, second] = suggest(on('handstand', 'pistol', 'lsit'), [did('handstand', 1), did('pistol', 8), did('lsit', 3)], now);
    expect(first.skill.id).toBe('pistol');
    expect(first.why).toBe('You last practiced it 8 days ago. Yesterday was handstand, so your shoulders get a rest.');
    expect(second.skill.id).toBe('lsit');
  });
  it('offers every skill once, tired muscles last', () => {
    const all = suggest(on('handstand'), [did('handstand', 0)], now);
    expect(new Set(all.map((p) => p.skill.id)).size).toBe(SKILLS.length);
    expect(all.slice(-5).every((p) => p.skill.works === 'push')).toBe(true);
    expect(all.at(-1)!.skill.id).not.toBe(undefined);
    expect(all[0].why).toBe("You haven't tried this one yet. Today was handstand, so your shoulders get a rest.");
  });
  it('prefers ladders I am on, and unfinished ones', () => {
    const rows = on('dip', 'planche');
    rows.set('pullup', { id: 'pullup', at: TOP, goals: {} });
    const ids = suggest(rows, [], now).map((p) => p.skill.id);
    expect(ids.slice(0, 2)).toEqual(['dip', 'planche']);
    expect(ids.at(-1)).toBe('pullup');
    expect(suggest(rows, [], now)[0].why).toBe("You're on this ladder but haven't practiced it yet.");
  });
  it('works on the first day, and ignores old routine workouts', () => {
    const old = { routineName: 'Push day', startedAt: now } as Session;
    expect(suggest(new Map(), [old], now)[0]).toEqual({ skill: SKILLS[0], why: "You haven't tried this one yet." });
  });
});
