// Everything that grows: the branches, twigs and leaves. Shapes are worked out once, when the app loads.

const f = (n: number) => n.toFixed(1);
type Edge = (x: number) => number;

/** A closed shape between two edges, from x0 to x1. */
function between(top: Edge, bottom: Edge, x0: number, x1: number, step: number): string {
  const xs: number[] = [];
  for (let x = x0; x < x1; x += step) xs.push(x);
  xs.push(x1);
  return `M${[...xs.map((x) => `${f(x)} ${f(top(x))}`), ...xs.reverse().map((x) => `${f(x)} ${f(bottom(x))}`)].join('L')}Z`;
}

/** The same scatter every time, so nothing jumps between screens. */
const scatter = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Bark: short grain lines that follow the wood. `at` is how deep between the edges, 0 to 1. */
function grain(top: Edge, bottom: Edge, x0: number, x1: number, gap: number): string {
  let d = '';
  for (let x = x0, i = 0; x < x1; x += gap * (0.6 + scatter(i) * 0.8), i++) {
    const at = 0.3 + 0.5 * scatter(i + 50);
    const len = 10 + 22 * scatter(i + 90);
    const end = Math.min(x + len, x1);
    const y = (q: number) => f(top(q) + (bottom(q) - top(q)) * at);
    d += `M${f(x)} ${y(x)}Q${f((x + end) / 2)} ${f(Number(y((x + end) / 2)) + 1)} ${f(end)} ${y(end)}`;
  }
  return d;
}

const LEAF = 'M0 0C3 -7 13 -9 21 -1C14 6 5 6 0 0Z';

/** A few small leaves on a stalk. */
const Sprig = ({ x, y, turn = 0, size = 1 }: { x: number; y: number; turn?: number; size?: number }) => (
  <g transform={`translate(${x} ${f(y)}) rotate(${turn}) scale(${size})`}>
    <path d="M0 2Q3 -12 14 -23" className="stalk" />
    <path d={LEAF} transform="translate(2 -7) rotate(-155) scale(.8)" className="leaf dark" />
    <path d={LEAF} transform="translate(6 -14) rotate(8) scale(.85)" className="leaf" />
    <path d={LEAF} transform="translate(13 -22) rotate(-58)" className="leaf light" />
    <path d="M13 -22L20 -34M6 -14L18 -12" className="vein" />
  </g>
);

const WIDE = 2000; // to each side of the middle, so it also covers a big monitor
const top: Edge = (x) => 8 + 2.6 * Math.sin(x / 71 + 2) + 1.4 * Math.sin(x / 23);
const bottom: Edge = (x) => 28 + 2.4 * Math.sin(x / 58) + 1.5 * Math.sin(x / 19 + 1);
const part = (at: number): Edge => (x) => top(x) + (bottom(x) - top(x)) * at;
const BRANCH = between(top, bottom, -WIDE, WIDE, 8);
const SHADE = between(part(0.68), bottom, -WIDE, WIDE, 8);
const LIGHT = between(top, part(0.16), -WIDE, WIDE, 8);
const GRAIN = grain(top, bottom, -WIDE, WIDE, 17);
const KNOTS = [-1310, -905, -540, -128, 104, 471, 822, 1290];
const SPRIGS = [-1180, -760, -430, -166, 152, 398, 700, 1120];

/** Goes across the whole screen. A lemur's feet belong 21px above its bottom edge. */
export const Branch = ({ leafy }: { leafy?: boolean }) => (
  <svg className="branch" viewBox="-200 0 400 38" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    {leafy && SPRIGS.map((x, i) => <Sprig key={x} x={x} y={top(x) + 2} turn={i % 2 ? 14 : -42} size={1 + scatter(i) * 0.3} />)}
    <path d={BRANCH} className="wood" />
    <path d={SHADE} className="wood-dark" />
    <path d={LIGHT} className="wood-light" />
    <path d={GRAIN} className="grain" />
    {KNOTS.map((x) => (
      <g key={x} transform={`translate(${x} ${f(part(0.5)(x))}) rotate(-6)`}>
        <ellipse rx="8" ry="4.6" className="wood-dark" />
        <ellipse rx="4.6" ry="2.4" className="wood" />
        <ellipse rx="2" ry="1" className="wood-dark" />
      </g>
    ))}
  </svg>
);

interface TwigProps {
  /** How thick it is where it starts and where it ends. */
  from: number;
  to: number;
  /** The end of the branch: it narrows to a point, with leaves. */
  tip?: boolean;
  /** Which knot and grain it gets. */
  seed?: number;
}

/** A short piece of branch for one lemur. Pieces side by side join up. */
export function Twig({ from, to, tip, seed = 0 }: TwigProps) {
  const over: Edge = (x) => 2 + 0.9 * Math.sin((x / 130) * Math.PI * 2);
  const end = tip ? 122 : 130;
  const under: Edge = (x) => over(x) + from + (to - from) * (x / 130) - (tip ? (to - 1.5) * Math.max(0, (x - 70) / 52) : 0);
  const mid = (at: number): Edge => (x) => over(x) + (under(x) - over(x)) * at;
  const knot = 22 + 56 * scatter(seed + 7);
  return (
    <svg className="twig" viewBox="0 0 130 22" preserveAspectRatio="none" aria-hidden="true">
      {tip && (
        <>
          <path d={LEAF} transform="translate(112 4) rotate(48) scale(.66)" className="leaf dark" />
          <path d={LEAF} transform="translate(116 3) rotate(12) scale(.62)" className="leaf light" />
        </>
      )}
      <path d={between(over, under, 0, end, 5)} className="wood" />
      <path d={between(mid(0.66), under, 0, end, 5)} className="wood-dark" />
      <path d={between(over, mid(0.2), 0, end, 5)} className="wood-light" />
      <path d={grain(over, under, 6 + 9 * scatter(seed), 100, 26)} className="grain" />
      {seed % 2 === 0 && <ellipse cx={knot} cy={mid(0.5)(knot)} rx="4.4" ry="2.3" className="wood-dark" />}
    </svg>
  );
}

const BIG = 'M0 0C14 -20 46 -22 66 0C46 18 14 18 0 0Z';
const VEINS = 'M3 0Q32 -3 61 0M16 -1L25 -10M30 -2L40 -10M16 0L25 8M30 0L40 8M44 -1L52 -6M44 0L52 5';
const TONES = ['leaf', 'leaf dark', 'leaf light', 'leaf dark'];
const BUNCHES: [x: number, y: number, size: number][] = [
  [-14, 70, 1.9],
  [-20, 120, 1.5],
  [40, 34, 1.7],
  [-10, 20, 2],
];

/** The leaves in a top corner, with a vine hanging out of them. */
export const Leaves = () => (
  <svg className="leaves" viewBox="0 0 160 200" aria-hidden="true">
    <path d="M14 120C24 160 6 190 15 232" className="stalk" />
    {[158, 180, 202, 222].map((y, i) => (
      <path key={y} d={LEAF} transform={`translate(${[16, 13, 11, 13][i]} ${y}) rotate(${i % 2 ? 140 : 38}) scale(${0.85 - i * 0.1})`} className={TONES[i]} />
    ))}
    {BUNCHES.map(([x, y, size], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
        {[-35, 5, 45, 85].map((a, k) => (
          <g key={a} transform={`rotate(${a}) scale(.9)`}>
            <path d={BIG} className={TONES[(i + k) % 4]} />
            <path d={VEINS} className="vein" />
          </g>
        ))}
      </g>
    ))}
  </svg>
);
