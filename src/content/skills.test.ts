import { describe, expect, it } from 'vitest';
import { drawLemur } from '../ui/draw';
import { POSES, type PoseId } from '../ui/poses';
import { LEVELS, MOVES, RUNGS, SKILLS } from './skills';

/** Skills whose last step has a name of its own. */
const TOPS: Record<string, string> = { handstand: 'Free handstand', bridge: 'Stand to bridge' };

describe('skills', () => {
  it('have unique ids and names, and come easiest level first', () => {
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length);
    expect(new Set(SKILLS.map((s) => s.name)).size).toBe(SKILLS.length);
    expect(SKILLS.map((s) => s.level)).toEqual(SKILLS.map((s) => s.level).sort());
    for (const { level } of LEVELS) expect(SKILLS.some((s) => s.level === level)).toBe(true);
  });
  it('end in the skill itself, and no skill has the same step twice', () => {
    for (const s of SKILLS) {
      expect(new Set(s.rungs.map((r) => r.id)).size, s.id).toBe(s.rungs.length);
      expect(s.rungs.at(-1)!.name).toBe(TOPS[s.id] ?? s.name);
    }
  });
  it('use an id for one movement only', () => {
    for (const r of SKILLS.flatMap((s) => s.rungs)) expect(RUNGS.get(r.id), r.id).toEqual(r);
  });
  it('have cues and sensible numbers', () => {
    for (const s of SKILLS) {
      expect(s.rungs.length).toBeGreaterThanOrEqual(4);
      for (const r of s.rungs) {
        expect(r.cue.length, r.id).toBeGreaterThan(10);
        expect(r.cue.length, r.id).toBeLessThanOrEqual(75); // has to fit beside the lemur in a practice
        expect(r.sets * r.goal, r.id).toBeGreaterThan(0);
        expect(r.goal, r.id).toBeLessThanOrEqual(30);
      }
      for (const m of [...s.warm, ...s.cool]) {
        expect(m.cue.length, m.name).toBeGreaterThan(10);
        expect(m.cue.length, m.name).toBeLessThanOrEqual(75);
        expect(m.sec).toBeGreaterThanOrEqual(20);
      }
      expect(s.warm.length).toBeGreaterThan(1);
      expect(s.cool.length).toBeGreaterThan(1);
    }
  });
  it('have a picture of their own for every step, warm-up and stretch', () => {
    const steps = [...RUNGS.values()].map((r) => r.pose);
    expect(new Set(steps).size).toBe(steps.length);
    const used = new Set<PoseId>([...steps, ...[...MOVES.values()].map((m) => m.pose), 'sit']);
    expect(Object.keys(POSES).filter((id) => !used.has(id as PoseId))).toEqual([]);
    for (const id of used) {
      for (const center of ['x', 'xy'] as const) {
        const { viewBox, inner } = drawLemur(id, { center });
        expect(viewBox, id).toMatch(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/);
        expect(inner, id).not.toMatch(/NaN|undefined|Infinity/);
      }
    }
  });
});
