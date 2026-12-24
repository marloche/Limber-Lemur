import { describe, expect, it } from 'vitest';
import { band, curve, cut, track } from './tail';

describe('cut', () => {
  it('fills the length exactly, with bigger gaps between groups', () => {
    const b = cut(100, [[1, 1], [1]], 2, 8);
    expect(b).toHaveLength(3);
    expect(b[0][0]).toBe(0);
    expect(b[2][1]).toBeCloseTo(100);
    expect(b[1][0] - b[0][1]).toBeCloseTo(2);
    expect(b[2][0] - b[1][1]).toBeCloseTo(8);
  });

  it('gives a band twice the weight twice the length', () => {
    const [a, b] = cut(100, [[1, 2]], 4, 0);
    expect(b[1] - b[0]).toBeCloseTo(2 * (a[1] - a[0]));
  });

  it('shrinks the gaps instead of drawing negative bands when there are too many', () => {
    const b = cut(50, Array.from({ length: 40 }, () => [1]), 3, 9);
    expect(b.every(([x, y]) => y > x)).toBe(true);
    expect(b[39][1]).toBeCloseTo(50);
  });

  it('skips empty groups and survives an empty workout', () => {
    expect(cut(100, [[], [1], []], 2, 8)).toEqual([[0, 100]]);
    expect(cut(100, [], 2, 8)).toEqual([]);
  });
});

describe('geometry', () => {
  it('starts and ends a curve on its end points', () => {
    const pts = curve('M1 2C3 4 5 6 7 8C9 9 10 10 11 12');
    expect(pts[0]).toEqual([1, 2]);
    expect(pts[pts.length - 1][0]).toBeCloseTo(11);
    expect(pts[pts.length - 1][1]).toBeCloseTo(12);
  });

  it('draws a straight band as a box that widens toward the tip', () => {
    const t = track([[0, 0], [10, 0]]);
    expect(band(t, 0, 10, 2, 4)).toMatch(/^M0 -1L.*L10 -2L10 2L.*L0 1Z$/);
  });
});
