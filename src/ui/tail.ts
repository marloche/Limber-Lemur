/* The ringed tail: every lemur's tail is a curve cut into bands by this file. */

export type Pt = readonly [x: number, y: number];

/** A curve as points, with the distance from the start at each one. */
export interface Track {
  pts: Pt[];
  dist: number[];
  length: number;
}

export function track(pts: Pt[]): Track {
  const dist = [0];
  for (let i = 1; i < pts.length; i++) {
    dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return { pts, dist, length: dist[dist.length - 1] };
}

/** Points along "M x y C …": absolute coordinates, cubic segments only. */
export function curve(d: string): Pt[] {
  const n = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const pts: Pt[] = [[n[0], n[1]]];
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [x0, y0] = pts[pts.length - 1];
    const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
    for (let k = 1; k <= 20; k++) {
      const t = k / 20;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const e = t * t * t;
      pts.push([a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3]);
    }
  }
  return pts;
}

/** Position and direction (unit vector) at distance s along the track. */
function at(t: Track, s: number): { x: number; y: number; ux: number; uy: number } {
  const d = Math.min(t.length, Math.max(0, s));
  let i = 1;
  while (i < t.dist.length - 1 && t.dist[i] < d) i++;
  const [ax, ay] = t.pts[i - 1];
  const [bx, by] = t.pts[i];
  const len = t.dist[i] - t.dist[i - 1] || 1;
  const k = (d - t.dist[i - 1]) / len;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, ux: (bx - ax) / len, uy: (by - ay) / len };
}

const f = (n: number) => String(Math.round(n * 100) / 100);

/**
 * One band: the stretch from a to b, as a closed path. The tail is `w0` thick at its base and `w1` at its tip.
 * `tip` rounds the far end off, for the last band.
 */
export function band(t: Track, a: number, b: number, w0: number, w1: number, tip = false): string {
  const steps = Math.max(1, Math.ceil((b - a) / 3));
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = a + ((b - a) * i) / steps;
    const p = at(t, s);
    const h = (w0 + (w1 - w0) * (s / t.length)) / 2;
    left.push(`${f(p.x + p.uy * h)} ${f(p.y - p.ux * h)}`);
    right.push(`${f(p.x - p.uy * h)} ${f(p.y + p.ux * h)}`);
    if (tip && i === steps) {
      for (let k = 1; k < 8; k++) {
        const q = (Math.PI * k) / 8;
        const along = Math.sin(q) * h;
        const across = Math.cos(q) * h;
        left.push(`${f(p.x + p.uy * across + p.ux * along)} ${f(p.y - p.ux * across + p.uy * along)}`);
      }
    }
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}

/**
 * Cuts a length into bands. `groups` holds one weight per band; bands in a group sit `gap` apart and groups `groupGap`
 * apart. When there are too many bands for the length, the gaps shrink so the bands always keep at least half of it.
 */
export function cut(length: number, groups: number[][], gap: number, groupGap: number): [a: number, b: number][] {
  const full = groups.filter((g) => g.length > 0);
  const weights = full.flat();
  if (weights.length === 0) return [];
  const gaps = (weights.length - full.length) * gap + (full.length - 1) * groupGap;
  const shrink = gaps > length / 2 ? length / 2 / gaps : 1;
  const unit = (length - gaps * shrink) / weights.reduce((x, y) => x + y, 0);
  const out: [number, number][] = [];
  let s = 0;
  full.forEach((g, gi) => {
    if (gi > 0) s += groupGap * shrink;
    g.forEach((w, i) => {
      if (i > 0) s += gap * shrink;
      out.push([s, s + w * unit]);
      s += w * unit;
    });
  });
  return out;
}
