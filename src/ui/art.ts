/* Original artwork as plain data. Filled shapes only use M, C, L and Z with absolute coordinates. */

export interface Shape {
  d: string;
  fill: string;
}

const FUR = '#97928c';
const FUR_DARK = '#6d6862';
const WHITE = '#f6f3ee';
const BLACK = '#0b0a09';
const AMBER = '#ffab1f';

const f = (n: number) => Math.round(n * 100) / 100;

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  const p = (x: number, y: number) => `${f(cx + x * rx)} ${f(cy + y * ry)}`;
  return `M${p(0, -1)}C${p(k, -1)} ${p(1, -k)} ${p(1, 0)}C${p(1, k)} ${p(k, 1)} ${p(0, 1)}C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)}C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)}Z`;
}

/** The same path flipped left to right around x = `axis`. */
export function mirror(d: string, axis: number): string {
  return d.replace(/(-?\d*\.?\d+)([ ,]+)(-?\d*\.?\d+)/g, (_, x: string, sep: string, y: string) => `${f(2 * axis - Number(x))}${sep}${y}`);
}

const both = (d: string, fill: string): Shape[] => [
  { d, fill },
  { d: mirror(d, 50), fill },
];

/** Lemur face, front, in a 100 × 100 box. */
export const FACE: Shape[] = [
  ...both('M25 43C10 35 4 15 12 9C22 5 41 16 46 30Z', '#d6d1c9'),
  ...both('M25 35C17 29 12 18 16 14.500C22 13 32 20 36 27Z', '#3a3734'),
  { d: 'M50 17C71 17 87 31 87 50C87 63 75 73 65.500 84C59 92 41 92 34.500 84C25 73 13 63 13 50C13 31 29 17 50 17Z', fill: WHITE },
  { d: 'M50 15C71 15 86 28 87 47C77 37 64 38 57 49L50 62L43 49C36 38 23 37 13 47C14 28 29 15 50 15Z', fill: FUR },
  ...both('M46.500 50C46.500 40 36 35.500 27.500 40C18 45.500 18 58 26.500 63.500C35 69 46.500 62 46.500 50Z', BLACK),
  ...both(ellipse(33.5, 51.5, 8.6, 8.6), AMBER),
  ...both(ellipse(34, 51.5, 4.3, 4.3), BLACK),
  { d: ellipse(31, 48.3, 2.2, 2.2), fill: '#ffffff' },
  { d: ellipse(63, 48.3, 2.2, 2.2), fill: '#ffffff' },
  { d: 'M42 71C42 66.500 58 66.500 58 71C58 75.500 53 79 50 79C47 79 42 75.500 42 71Z', fill: BLACK },
  { d: 'M43 82C45 86.500 55 86.500 57 82C56 89.500 44 89.500 43 82Z', fill: BLACK },
];

interface Line {
  d: string;
  w: number;
}

export interface Figure {
  /** What it's done on, in wood. */
  gear: Line[];
  /** The end of a bar seen from the side. */
  dot?: [x: number, y: number];
  /** Rounded strokes: legs, torso, arms. */
  limbs: Line[];
  /** Head position and tilt; `front` faces the viewer. */
  head: { x: number; y: number; tilt?: number; front?: boolean };
  /** Tail curve from the hip to the tip. */
  tail: string;
}

/** Side-on head, nose to the right, centered on 0,0. The eye patch and iris are drawn on top. */
export const HEAD_SIDE = 'M-4.600 .400C-4.800 -1.500 -4.700 -2.600 -4.300 -3.400C-5 -5.200 -4.900 -7.200 -3.900 -7.700C-2.700 -8 -1.300 -6.600 -.600 -4.900C.200 -5 .800 -4.900 1.500 -4.600C3.400 -3.800 4.300 -2.300 5.200 -1C6.300 -.200 7.900 .600 7.900 1.700C7.900 2.900 6.300 3.200 4.900 3.300C3.200 4.500 -.500 4.900 -2.600 4C-3.900 3.300 -4.500 2 -4.600 .400Z';
export const EYE_SIDE = { x: 1.5, y: -0.9 };
export const HEAD_FRONT = 'M0 -4.500C.900 -4.500 1.700 -4.400 2.400 -4.100C3.200 -6 4.800 -7.200 5.800 -6.700C6.900 -6.100 6.400 -3.700 5 -2C5.300 -1.200 5.400 -.400 5.200 .500C4.800 2.600 2.300 5.200 0 5.200C-2.300 5.200 -4.800 2.600 -5.200 .500C-5.400 -.400 -5.300 -1.200 -5 -2C-6.400 -3.700 -6.900 -6.100 -5.800 -6.700C-4.800 -7.200 -3.200 -6 -2.400 -4.100C-1.700 -4.400 -.900 -4.500 0 -4.500Z';

const gantry = (y: number): Line[] => [
  { d: `M4 ${y}V44`, w: 2.6 },
  { d: `M44 ${y}V44`, w: 2.6 },
  { d: `M2.500 ${y}H45.500`, w: 3 },
];
const post = (x: number): Line[] => [{ d: `M${x} 6V44`, w: 2.4 }];
const dipBars = (y: number): Line[] => [
  { d: `M14 ${y}V44`, w: 2.4 },
  { d: `M34 ${y}V44`, w: 2.4 },
  { d: `M8 ${y}H40`, w: 2.8 },
];

/** One lemur per skill id, in a 48 × 48 box, on a ground line at y = 44. */
export const FIGURES: Record<string, Figure> = {
  pullup: {
    gear: gantry(15),
    limbs: [
      { d: 'M13 15L11 26L19 22.500', w: 4 },
      { d: 'M35 15L37 26L29 22.500', w: 4 },
      { d: 'M24 22V29', w: 9 },
      { d: 'M21.500 31L20 41', w: 4.4 },
      { d: 'M26.500 31L28 41', w: 4.4 },
    ],
    head: { x: 24, y: 9.5, front: true },
    tail: 'M26 31C32 40 42 37 40.500 27.500',
  },
  muscleup: {
    gear: gantry(27),
    limbs: [
      { d: 'M14 27L18 15.500', w: 4 },
      { d: 'M34 27L30 15.500', w: 4 },
      { d: 'M24 16.500V26', w: 9 },
      { d: 'M22 28.500L21 40', w: 4.4 },
      { d: 'M26 28.500L27 40', w: 4.4 },
    ],
    head: { x: 24, y: 6.8, front: true },
    tail: 'M26 28C31 42 43 41 41.500 31',
  },
  frontlever: {
    gear: post(21),
    dot: [21, 6],
    limbs: [
      { d: 'M21 6.500L15.500 21.500', w: 4 },
      { d: 'M15.500 22.500L28 23', w: 7.4 },
      { d: 'M28 23L44.500 22', w: 4.6 },
    ],
    head: { x: 8, y: 22.5, tilt: -78 },
    tail: 'M28 25C27 38 42 40 41 29',
  },
  toes: {
    gear: post(27),
    dot: [27, 6],
    limbs: [
      { d: 'M26.500 6.500L15 20', w: 4 },
      { d: 'M15 22L20 33.500', w: 7.4 },
      { d: 'M21 34L30.500 9.500', w: 4.6 },
    ],
    head: { x: 12, y: 13.5, tilt: -14 },
    tail: 'M19 36C14 43 5 41 6 34C7 28.500 12.500 30 10.500 34.500',
  },
  handstand: {
    gear: [],
    limbs: [
      { d: 'M23 42L24 31', w: 4.2 },
      { d: 'M24 30L24.500 20', w: 7.4 },
      { d: 'M24.500 19L25 3.500', w: 4.8 },
    ],
    head: { x: 29.5, y: 35.5, tilt: 158 },
    tail: 'M23 19C15 20 8 14 11 8C14 3 20 7 16.500 11.500',
  },
  hspu: {
    gear: [{ d: 'M37 2V44', w: 2.6 }],
    limbs: [
      { d: 'M20 42L12.500 36L20.500 30', w: 4 },
      { d: 'M21 29.500L25 20', w: 7.4 },
      { d: 'M25.500 19L33.500 4', w: 4.6 },
    ],
    head: { x: 26.5, y: 36.5, tilt: 160 },
    tail: 'M23 19C15 19 9 13 12.500 7.500C16 3 21.500 7.500 18 11.500',
  },
  onearm: {
    gear: [],
    limbs: [
      { d: 'M4.500 41.700L19 33', w: 4.6 },
      { d: 'M9 42L20 34', w: 4.4 },
      { d: 'M19.300 32.300L34 24', w: 7.6 },
      { d: 'M34.800 24.800L36 41.800', w: 4.2 },
      { d: 'M32 21.500L25.500 19.500L22.500 26', w: 3.6 },
    ],
    head: { x: 40.2, y: 17.2, tilt: 4 },
    tail: 'M17 31C10 27 5 18 9 11C13 4.500 22 7.500 19 13',
  },
  pistol: {
    gear: [],
    limbs: [
      { d: 'M22 42H28.500', w: 4 },
      { d: 'M22.500 41L29 31L16.500 31.500', w: 4.8 },
      { d: 'M17 32.500L43 34.500', w: 4.2 },
      { d: 'M16 29.500L20.500 18', w: 7.4 },
      { d: 'M21.500 19.500L37 20.500', w: 3.8 },
    ],
    head: { x: 25, y: 9.5, tilt: 2 },
    tail: 'M14 31.500C5 33 0.500 24 5 17C8.500 12 15 15 11.500 20.500',
  },
  dip: {
    gear: dipBars(29),
    limbs: [
      { d: 'M22 29L14.500 22L22 17.500', w: 4 },
      { d: 'M23 18.500L24.500 29.500', w: 7.4 },
      { d: 'M25 31.500L33.500 35L28.500 41.500', w: 4.5 },
    ],
    head: { x: 27, y: 9.5, tilt: 4 },
    tail: 'M22 31C15 37 5 35 5.500 27C6 21.500 12 22.500 10 27',
  },
  lsit: {
    gear: dipBars(35),
    limbs: [
      { d: 'M17 20.500L20 31', w: 7.4 },
      { d: 'M20.500 31.500L44 30.500', w: 4.7 },
      { d: 'M18 20.500L23.500 34.500', w: 3.9 },
    ],
    head: { x: 20.5, y: 11.5, tilt: 2 },
    tail: 'M17 32C9 35 2 29 4.500 22C7 16.500 13 19 10 24',
  },
  planche: {
    gear: dipBars(35),
    limbs: [
      { d: 'M4 21.500L19 23', w: 4.6 },
      { d: 'M19 23L33 24.500', w: 7.4 },
      { d: 'M32.500 25.500L27 34.500', w: 4 },
    ],
    head: { x: 39.6, y: 20.5, tilt: 4 },
    tail: 'M18 21C13 14 15 5 22 5.500C28 6.500 26.500 13 22 11',
  },
};

/** The lemur sitting up: 200 × 200 box. The head is FACE. */
export const SITTER = {
  head: { x: 65, y: 26, scale: 0.7 },
  body: [
    // thighs, folded out to the sides
    ...[mirror('M88 184C60 190 38 182 40 166C42 150 66 146 86 156Z', 100), 'M88 184C60 190 38 182 40 166C42 150 66 146 86 156Z'].map((d) => ({ d, fill: FUR_DARK })),
    // back and shoulders
    { d: 'M100 84C122 84 132 100 134 122C137 150 132 184 100 184C68 184 63 150 66 122C68 100 78 84 100 84Z', fill: FUR },
    // white belly
    { d: 'M100 92C114 92 120 106 121 126C122 152 116 180 100 180C84 180 78 152 79 126C80 106 86 92 100 92Z', fill: WHITE },
    // arms resting on the knees, palms up
    ...['M76 98C62 104 48 126 41 146C39 153 49 157 53 151C61 138 72 128 81 122Z', mirror('M76 98C62 104 48 126 41 146C39 153 49 157 53 151C61 138 72 128 81 122Z', 100)].map((d) => ({ d, fill: FUR })),
    ...both2('M52 144C46 140 36 142 33 149C31 155 38 158 45 157C52 156 57 149 52 144Z', BLACK),
    // feet
    ...both2('M92 178C80 174 66 178 66 185C66 191 82 191 92 188Z', BLACK),
  ] as Shape[],
};

function both2(d: string, fill: string): Shape[] {
  return [
    { d, fill },
    { d: mirror(d, 100), fill },
  ];
}
