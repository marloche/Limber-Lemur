import { describe, expect, it } from 'vitest';
import { FIGURES } from '../ui/art';
import { GEAR, RUNGS, SKILLS } from './skills';

describe('skills', () => {
  it('have unique ids and names, a drawing, and gear that has a section', () => {
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length);
    expect(new Set(SKILLS.map((s) => s.name)).size).toBe(SKILLS.length);
    for (const s of SKILLS) {
      expect(FIGURES[s.id], s.id).toBeDefined();
      expect(GEAR).toContain(s.gear);
    }
  });
  it('end in the skill itself, and no ladder has the same rung twice', () => {
    for (const s of SKILLS) {
      expect(new Set(s.rungs.map((r) => r.id)).size, s.id).toBe(s.rungs.length);
      const top = s.rungs.at(-1)!.name;
      expect(s.id === 'handstand' ? 'Free handstand' : s.name).toBe(top);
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
        expect(r.cue.length, r.id).toBeLessThanOrEqual(75); // three lines in the player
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
});
