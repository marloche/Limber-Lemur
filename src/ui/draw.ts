import { POSES, type Pose, type PoseId } from './poses';

/* Turns a pose into SVG. Gear is drawn in currentColor, so the page decides how it stands out. */

const INK = '#0b1d23';
const FUR = '#a7a3a6';
const FAR = '#7d797e'; // the arm and leg on the far side
const WHITE = '#fffdf8';
const AMBER = '#ffb21f';
const GEAR = 'currentColor';

const ARM = 14;
const TORSO = 22;
const LEG = 17;

type P = [number, number];
type Chain = [P, P, P];

const dir = (a: number): P => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
const go = (p: P, a: number, n: number): P => {
  const [x, y] = dir(a);
  return [p[0] + x * n, p[1] + y * n];
};
const chain = (from: P, [near, far]: [number, number], n: number): Chain => {
  const mid = go(from, near, n);
  return [from, mid, go(mid, far, n)];
};
const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`;
const line = (q: P[]) => `M${q.map(pt).join('L')}`;

const stroke = (d: string, w: number, color: string, cap: 'round' | 'butt' = 'round', extra = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const OUTLINE = `stroke="${INK}" stroke-width="3"`;

const limb = (q: Chain, w: number, color: string, paw: number) => stroke(line(q), w + 3, INK) + stroke(line(q), w, color) + stroke(`M${pt(q[2])}h.01`, w + paw, INK);

const ringed = (d: string) => stroke(d, 9.5, INK) + stroke(d, 6.5, WHITE) + stroke(d, 6.5, INK, 'butt', 'stroke-dasharray="4.200 4.200" stroke-dashoffset="-3"');

function arrows(p: Pose): string {
  const d = 'M-9 0H8M2 -6L8 0L2 6';
  return (p.arrows ?? [])
    .map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="8"/><path d="${d}" stroke="${AMBER}" stroke-width="4"/></g>`)
    .join('');
}

const EAR = 'transform="rotate(-24 -5.5 -9)"';
const sideFace = (at: P, p: Pose) => `<g transform="translate(${pt(at)}) rotate(${p.turn ?? 0}) scale(1 ${p.flip ? -1 : 1})">
${oval(-5.5, -9, 4.4, 5.2, WHITE, `${OUTLINE} ${EAR}`)}${oval(0, 0, 10.4, 9.6, WHITE, OUTLINE)}${oval(8.4, 3.4, 5.6, 4.4, WHITE, OUTLINE)}${oval(-5.5, -9, 4.4, 5.2, WHITE, EAR)}${oval(-5.2, -8.6, 2, 2.8, FAR, EAR)}${oval(0, 0, 10.4, 9.6, WHITE)}${oval(8.4, 3.4, 5.6, 4.4, WHITE)}
<path d="M-10.400 0C-10.400 -12.800 8 -13 10 -3C5 -6.500 -1 -6 -4 -1C-5.500 2 -6 6 -5.500 8.200C-8.500 6.600 -10.400 3.600 -10.400 0Z" fill="${FUR}"/>${oval(3.6, -0.4, 4.9, 4.6, INK)}${oval(4.2, -0.8, 3, 3, AMBER)}${oval(4.7, -0.8, 1.4, 1.6, INK)}${oval(5.3, -1.6, 0.6, 0.6, '#fff')}${oval(13, 2.2, 2.2, 1.8, INK)}<path d="M6 6.200C8 7.400 10.500 7.200 12 5.800" stroke="${INK}" stroke-width="1.100" stroke-linecap="round" fill="none"/></g>`;

const both = (part: (m: number) => string) => part(-1) + part(1);
const frontFace = (at: P) =>
  `<g transform="translate(${pt(at)})">${both((m) => oval(m * 8.4, -8, 4.4, 5.2, WHITE, OUTLINE) + oval(m * 8.4, -8, 2, 2.8, FAR))}${oval(0, 0, 11.6, 10.4, WHITE, OUTLINE)}<path d="M-11.600 0C-11.600 -14 11.600 -14 11.600 0C8 -5.500 3 -5.500 0 .500C-3 -5.500 -8 -5.500 -11.600 0Z" fill="${FUR}"/>${both((m) => oval(m * 4.8, 0.2, 4, 4.2, INK) + oval(m * 4.6, 0, 2.6, 2.6, AMBER) + oval(m * 4.3, 0, 1.2, 1.4, INK) + oval(m * 4.3 + 0.7, -0.8, 0.5, 0.5, '#fff'))}${oval(0, 5, 2.1, 1.6, INK)}<path d="M-2.600 7.800C-1 9 1 9 2.600 7.800" stroke="${INK}" stroke-width="1.100" stroke-linecap="round"/></g>`;

export interface DrawOptions {
  /** Width of bars and walls. Thin on a big picture, thick on a tiny one. */
  gearWidth?: number;
  /** 'x' keeps the floor in place, for a lemur that stands on something. 'xy' fits all of it, for a picture in a circle. */
  center?: 'x' | 'xy';
}

export interface Drawing {
  viewBox: string;
  inner: string;
}

function fromTheSide(p: Pose, { gearWidth = 5, center = 'x' }: DrawOptions): Drawing {
  const torso = p.torso ?? 90;
  // Lay the body out from a shoulder at 0,0, then move it so that the hand or foot is where the pose wants it.
  const hang = chain([0, 0], p.arm, ARM);
  const stand = chain(go([0, 0], torso, TORSO), p.leg, LEG);
  const end = p.hand ? hang[2] : stand[2];
  const [ax, ay] = (p.hand ?? p.foot)!;
  const shoulder: P = [ax - end[0], ay - end[1]];
  const hip = go(shoulder, torso, TORSO);
  const arm = chain(shoulder, p.arm, ARM);
  const armFar = chain(shoulder, p.arm2 ?? p.arm, ARM);
  const leg = chain(hip, p.leg, LEG);
  const legFar = chain(hip, p.leg2 ?? p.leg, LEG);
  const peek = (q: Chain, own: unknown) => (own ? q : (q.map(([x, y]) => [x + 2.4, y - 0.6]) as Chain));

  const [tx, ty] = dir(torso);
  const belly = p.belly ?? 1;
  const front: P = [ty * belly, -tx * belly];
  const out = (q: P, n: number): P => [q[0] + front[0] * n, q[1] + front[1] * n];
  const mid: P = [(shoulder[0] + hip[0]) / 2, (shoulder[1] + hip[1]) / 2 + (p.arch ?? 0) * 1.6];
  const back = `M${pt(shoulder)}Q${pt(mid)} ${pt(hip)}`;
  const chest = `M${pt(out(go(shoulder, torso, 4), 2.6))}Q${pt(out(mid, 3.4))} ${pt(out(go(hip, torso, -3), 2.4))}`;

  const [ta, curl] = p.tail ?? [(Math.atan2(-front[1], -front[0]) * 180) / Math.PI + 25, 1];
  const tail: P[] = [go(hip, ta, 20), go(go(hip, ta, 26), ta + 90 * curl, 14), go(go(hip, ta, 12), ta + 90 * curl, 24)];
  const head = go(shoulder, p.headAt ?? torso + 180, p.headDist ?? 13.5);
  const neck = `M${pt(shoulder)}L${pt(head)}`;

  const g: string[] = [];
  if (p.wall) g.push(stroke(`M${p.wall} 2V92`, gearWidth, GEAR, 'butt'));
  if (p.box) g.push(`<rect x="${p.box[0] - 13}" y="${p.box[1]}" width="26" height="${92 - p.box[1]}" rx="2" fill="${GEAR}"/>`);
  if (p.dip) {
    const [x, y] = [p.dip[0], p.dip[1] + 1.5];
    g.push(stroke(`M${x - 17} ${y}H${x + 17}M${x - 11} ${y}V92M${x + 11} ${y}V92`, gearWidth * 0.8, GEAR));
  }
  g.push(ringed(`M${pt(hip)}C${tail.map(pt).join(' ')}`));
  g.push(limb(peek(legFar, p.leg2), 6, FAR, 0.6), limb(peek(armFar, p.arm2), 5.4, FAR, 0.6));
  g.push(stroke(back, 15.5, INK), stroke(line([leg[0], leg[1]]), 10, INK), stroke(back, 12.5, FUR), stroke(chest, 5, WHITE));
  g.push(limb(leg, 6.6, FUR, 0.6), stroke(line([hip, go(hip, p.leg[0], 6)]), 7.2, FUR));
  g.push(stroke(neck, 12, INK) + stroke(neck, 9, FUR) + sideFace(head, p));
  if (p.bar) g.push(`<circle cx="${r1(p.bar[0])}" cy="${r1(p.bar[1])}" r="6.2" fill="${GEAR}"/>`);
  g.push(limb(arm, 5.6, FUR, 0.6), stroke(`M${pt(shoulder)}h.01`, 6.4, FUR));
  if (p.burst) {
    const d = p.burst === 'floor' ? 'M30 84v7M46 86v7M62 84v7' : 'M80 84l5 5M70 88v6M90 76l6 2';
    g.push(stroke(d, 5, INK), stroke(d, 2.4, AMBER));
  }
  g.push(arrows(p));

  const pts: P[] = [...arm, ...armFar, ...leg, ...legFar, [head[0] - 12, head[1] - 12], [head[0] + 15, head[1] + 11]];
  if (p.wall) pts.push([p.wall, 50]);
  if (p.dip) pts.push([p.dip[0] - 17, 92], [p.dip[0] + 17, 92]);
  if (p.box) pts.push([p.box[0] - 13, 92], [p.box[0] + 13, 92]);
  if (center === 'xy') {
    pts.push(...tail);
    for (const [x, y] of p.arrows ?? []) pts.push([x - 7, y - 7], [x + 7, y + 7]);
  }
  const span = (k: 0 | 1): P => [Math.min(...pts.map((q) => q[k])), Math.max(...pts.map((q) => q[k]))];
  const [x0, x1] = span(0);
  const [y0, y1] = span(1);
  const size = center === 'xy' ? Math.max(100, Math.hypot(x1 - x0, y1 - y0) * 0.86) : 100;
  const cy = center === 'xy' ? (y0 + y1) / 2 : 50;
  return { viewBox: `${r1((x0 + x1) / 2 - size / 2)} ${r1(cy - size / 2)} ${r1(size)} ${r1(size)}`, inner: g.join('') };
}

/** Facing us on a bar: shoulders and hips are apart, and both sides show. */
function fromTheFront(p: Pose, { gearWidth = 5 }: DrawOptions): Drawing {
  const [bx, by] = p.bar!;
  const reach = chain([6, 0], p.arm, ARM)[2][1];
  const chest: P = [bx, by - reach];
  const hips: P = [bx, chest[1] + TORSO];
  const mirror = ([a, b]: [number, number]): [number, number] => [180 - a, 180 - b];
  const right = chain([bx + 6, chest[1]], p.arm, ARM);
  const left = chain([bx - 6, chest[1]], p.arm2 ?? mirror(p.arm), ARM);
  const legRight = chain([bx + 3.6, hips[1]], p.leg, LEG);
  const legLeft = chain([bx - 3.6, hips[1]], p.leg2 ?? mirror(p.leg), LEG);

  const barY = by + (p.gap ?? 0);
  const bar = stroke(`M6 ${barY}H94`, gearWidth, GEAR);
  const inFront = barY > chest[1] + 4; // the bar crosses the body once I'm above it
  const root: P = [bx + 2, hips[1]];
  const [ta, curl] = p.tail ?? [20, -1];
  const tail = `M${pt(root)}C${pt(go(root, ta, 24))} ${pt(go(go(root, ta, 30), ta + 90 * curl, 12))} ${pt(go(go(root, ta, 20), ta + 90 * curl, 26))}`;
  const torso = `M${pt([bx, chest[1] + 2])}L${pt([bx, hips[1] - 1])}`;
  const g = [
    ringed(tail), inFront ? '' : bar, limb(legLeft, 6.4, FUR, 0.8), limb(legRight, 6.4, FUR, 0.8),
    stroke(torso, 20, INK), stroke(torso, 17, FUR), stroke(torso, 9, WHITE), inFront ? bar : '',
    frontFace([bx, chest[1] - 11.5]), limb(left, 5.6, FUR, 0.8), limb(right, 5.6, FUR, 0.8), arrows(p),
  ];
  return { viewBox: '0 0 100 100', inner: g.join('') };
}

const cache = new Map<string, Drawing>();

export function drawLemur(id: PoseId, o: DrawOptions = {}): Drawing {
  const key = `${id} ${o.gearWidth} ${o.center}`;
  const known = cache.get(key);
  if (known) return known;
  const p = POSES[id];
  const made = p.front ? fromTheFront(p, o) : fromTheSide(p, o);
  cache.set(key, made);
  return made;
}
