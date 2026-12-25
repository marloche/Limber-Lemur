import type { CSSProperties } from 'react';
import { EYE_SIDE, FACE, FIGURES, HEAD_FRONT, HEAD_SIDE, SITTER, type Shape } from './art';
import { band, curve, cut, track } from './tail';

// Colors sit on each shape, not in CSS classes: iOS has dropped class-based fills on a mascot before.
const FUR: CSSProperties = { fill: 'var(--fig)' };
const RING: CSSProperties = { fill: 'var(--ring)' };
const LINE: CSSProperties = { stroke: 'var(--fig)' };
const WOOD: CSSProperties = { stroke: 'var(--w2)' };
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

const FIGURE_TAILS = Object.fromEntries(Object.entries(FIGURES).map(([id, a]) => [id, tailBands(a.tail, 11, 2.6, 4.4)]));

/** The lemur doing one skill. */
export function SkillFigure({ id, size }: { id: string; size: number }) {
  const a = FIGURES[id];
  if (!a) return null;
  const { head, dot } = a;
  const eyes = head.front ? [-2, 2].map((x) => [x, -0.4, 1.5, 0.75]) : [[EYE_SIDE.x, EYE_SIDE.y, 1.7, 0.85]];
  return (
    <svg className="fig" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {a.gear.map((l) => (
        <path key={l.d} d={l.d} style={WOOD} strokeWidth={l.w} />
      ))}
      <Tail bands={FIGURE_TAILS[id]} />
      {a.limbs.map((l) => (
        <path key={l.d} d={l.d} style={LINE} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {dot && <circle cx={dot[0]} cy={dot[1]} r="2.7" style={{ fill: 'var(--w2)' }} />}
      <g transform={`translate(${head.x} ${head.y}) rotate(${head.tilt ?? 0})`}>
        <path d={head.front ? HEAD_FRONT : HEAD_SIDE} style={FUR} />
        {eyes.map(([x, y, r, iris]) => (
          <g key={x}>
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

/** Hangs from a rung: the hands are 13 px from the top. */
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

const HANGING_TAIL = tailBands('M138 170C176 176 184 206 170 226C158 244 136 236 144 220', 13, 9, 17);
const CURLED_TAIL = tailBands('M138 170C176 172 190 150 180 130C168 110 146 122 156 138', 13, 9, 17);

/** Sits on a rung with its tail hanging down, or on the ground with it curled up. */
export function Sitter({ size = 170, ground }: { size?: number; ground?: boolean }) {
  return (
    <svg className={ground ? 'fig' : 'sitter'} width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <Tail bands={ground ? CURLED_TAIL : HANGING_TAIL} />
      <Shapes list={SITTER.body} />
      <g transform={`translate(${SITTER.head.x} ${SITTER.head.y}) scale(${SITTER.head.scale})`}>
        <Shapes list={FACE} />
      </g>
    </svg>
  );
}
