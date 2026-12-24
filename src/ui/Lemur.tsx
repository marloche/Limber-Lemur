import type { CSSProperties } from 'react';
import type { Category } from '../types';
import { ATHLETES, EYE_SIDE, FACE, HEAD_FRONT, HEAD_SIDE, SITTER, type Shape } from './art';
import { band, curve, cut, track } from './tail';

// Colors sit on each shape, not in CSS classes: iOS has dropped class-based fills on a mascot before.
const FUR: CSSProperties = { fill: 'var(--fig)' };
const RING: CSSProperties = { fill: 'var(--ring)' };
const LINE: CSSProperties = { stroke: 'var(--fig)' };
const WALL: CSSProperties = { fill: 'var(--wall)' };
const AMBER = '#ffab1f';

function tailBands(d: string, n: number, w0: number, w1: number): string[] {
  const t = track(curve(d));
  return cut(t.length, [Array<number>(n).fill(1)], 0.02, 0).map(([a, b], i) => band(t, a, b, w0, w1, i === n - 1));
}

function Tail({ bands }: { bands: string[] }) {
  return bands.map((d, i) => <path key={i} d={d} style={i % 2 ? RING : FUR} />);
}

function Shapes({ list }: { list: Shape[] }) {
  return list.map((s, i) => <path key={i} d={s.d} fill={s.fill} />);
}

const ATHLETE_TAILS = Object.fromEntries(
  Object.entries(ATHLETES).map(([id, a]) => [id, tailBands(a.tail, 11, 2.8, 4.8)]),
) as Record<Category, string[]>;

/** The lemur doing one category's exercise, standing on (or hanging from) whatever it is placed on. */
export function Athlete({ category, size }: { category: Category; size: number }) {
  const a = ATHLETES[category];
  const { head } = a;
  const limbs = category === 'pull' ? a.limbs.slice(1) : a.limbs; // the first is a bar; here a rung is the bar
  const eyes = head.front ? [-2, 2].map((x) => [x, -0.4, 1.5, 0.75]) : [[EYE_SIDE.x, EYE_SIDE.y, 1.7, 0.85]];
  return (
    <svg className="fig" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <Tail bands={ATHLETE_TAILS[category]} />
      {limbs.map((l, i) => (
        <path key={i} d={l.d} style={LINE} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <g transform={`translate(${head.x} ${head.y}) rotate(${head.tilt ?? 0})`}>
        <path d={head.front ? HEAD_FRONT : HEAD_SIDE} style={FUR} />
        {eyes.map(([x, y, r, iris], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} style={WALL} />
            <circle cx={x} cy={y} r={iris} fill={AMBER} />
          </g>
        ))}
      </g>
    </svg>
  );
}

const CLIMBER_TAIL = tailBands('M4 14C20 34 38 34 36 54C34 74 14 72 18 56', 13, 5, 9);
const CLIMBER_LIMBS: [d: string, w: number][] = [
  ['M-15 -37L-19 -22L-9 -11', 7],
  ['M15 -37L19 -22L9 -11', 7],
  ['M0 -9V10', 19],
  ['M-6 13L-17 18L-12 35', 7.5],
  ['M6 13L17 18L12 35', 7.5],
];

/** Climbs the ladder. y = 0 is the rung it stands for: 50 px from the top, 80 px from the bottom. */
export function Climber() {
  return (
    <svg width="100" height="130" viewBox="-50 -50 100 130" fill="none" aria-hidden="true">
      <Tail bands={CLIMBER_TAIL} />
      {CLIMBER_LIMBS.map(([d, w], i) => (
        <path key={i} d={d} style={LINE} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <g transform="translate(-20 -46) scale(.4)">
        <Shapes list={FACE} />
      </g>
    </svg>
  );
}

const SITTER_TAIL = tailBands('M138 170C176 176 184 206 170 226C158 244 136 236 144 220', 13, 9, 17);

/** Sits on a rung with its tail hanging down, for empty and error screens. */
export function Sitter({ size = 170 }: { size?: number }) {
  return (
    <svg className="sitter" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <Tail bands={SITTER_TAIL} />
      <Shapes list={SITTER.body} />
      <g transform={`translate(${SITTER.head.x} ${SITTER.head.y}) scale(${SITTER.head.scale})`}>
        <Shapes list={FACE} />
      </g>
    </svg>
  );
}
