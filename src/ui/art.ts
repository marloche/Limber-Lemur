import type { Category } from '../types';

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

export interface Athlete {
  /** Rounded strokes: legs, torso, arms, equipment. */
  limbs: { d: string; w: number }[];
  /** Head position and tilt; `front` faces the viewer. */
  head: { x: number; y: number; tilt?: number; front?: boolean };
  /** Tail curve from the hip to the tip. */
  tail: string;
}

/** Side-on head, nose to the right, centered on 0,0. The eye patch and iris are drawn on top. */
export const HEAD_SIDE = 'M-4.600 .400C-4.800 -1.500 -4.700 -2.600 -4.300 -3.400C-5 -5.200 -4.900 -7.200 -3.900 -7.700C-2.700 -8 -1.300 -6.600 -.600 -4.900C.200 -5 .800 -4.900 1.500 -4.600C3.400 -3.800 4.300 -2.300 5.200 -1C6.300 -.200 7.900 .600 7.900 1.700C7.900 2.900 6.300 3.200 4.900 3.300C3.200 4.500 -.500 4.900 -2.600 4C-3.900 3.300 -4.500 2 -4.600 .400Z';
export const EYE_SIDE = { x: 1.5, y: -0.9 };
export const HEAD_FRONT = 'M0 -4.500C.900 -4.500 1.700 -4.400 2.400 -4.100C3.200 -6 4.800 -7.200 5.800 -6.700C6.900 -6.100 6.400 -3.700 5 -2C5.300 -1.200 5.400 -.400 5.200 .500C4.800 2.600 2.300 5.200 0 5.200C-2.300 5.200 -4.800 2.600 -5.200 .500C-5.400 -.400 -5.300 -1.200 -5 -2C-6.400 -3.700 -6.900 -6.100 -5.800 -6.700C-4.800 -7.200 -3.200 -6 -2.400 -4.100C-1.700 -4.400 -.900 -4.500 0 -4.500Z';

/** One athlete per category, in a 48 × 48 box, standing on a ground line at y = 44. */
export const ATHLETES: Record<Category, Athlete> = {
  // a straight plank with locked arms
  push: {
    limbs: [
      { d: 'M4.500 41.700L19 33', w: 4.6 },
      { d: 'M19.300 32.300L34 24', w: 7.6 },
      { d: 'M34.800 24.800L36 41.800', w: 4.2 },
    ],
    head: { x: 40.2, y: 17.2, tilt: 4 },
    tail: 'M17 31C10 27 5 18 9 11C13 4.500 22 7.500 20 14',
  },
  // hanging from a bar
  pull: {
    limbs: [
      { d: 'M4 4.500H44', w: 3.2 },
      { d: 'M14.500 5.500L18.500 19', w: 4.2 },
      { d: 'M33.500 5.500L29.500 19', w: 4.2 },
      { d: 'M24 21.500V29', w: 9.4 },
      { d: 'M21.600 30.500L20 40.500', w: 4.5 },
      { d: 'M26.400 30.500L28 40.500', w: 4.5 },
    ],
    head: { x: 24, y: 12.8, front: true },
    tail: 'M26 30C35 35 42 30 40 23C38.500 17 45 14 46 20',
  },
  // a squat with arms reaching forward
  legs: {
    limbs: [
      { d: 'M24.500 42H31.500', w: 4 },
      { d: 'M25 41L31.500 30L17.500 29.500', w: 4.8 },
      { d: 'M17.500 28L23.500 17', w: 7.6 },
      { d: 'M24.500 18.500L39 20', w: 4 },
    ],
    head: { x: 28, y: 9, tilt: 2 },
    tail: 'M15 29.500C6 31 1 22 5.500 15C9 10 15.500 13 12 18.500',
  },
  // a V-sit
  core: {
    limbs: [
      { d: 'M20.500 38.500L43 22.500', w: 4.8 },
      { d: 'M20 37.500L13.500 25', w: 7.6 },
      { d: 'M15.500 25.500L32 24.500', w: 4 },
    ],
    head: { x: 13.5, y: 15.2, tilt: -8 },
    tail: 'M18 41C10 44 2.500 41 3.500 34C4.500 28 11 29 9.500 34.500',
  },
  // a long lunge, one hand down and one reaching up
  mobility: {
    limbs: [
      { d: 'M20 31L4.500 41.700', w: 4.6 },
      { d: 'M20.500 30.500L35.500 29L36.500 41.700', w: 4.6 },
      { d: 'M20.500 29.500L27 20.500', w: 7.6 },
      { d: 'M28 22L28.500 41.800', w: 4 },
      { d: 'M26.500 19L24.800 5', w: 4 },
    ],
    head: { x: 34, y: 14.2, tilt: -2 },
    tail: 'M18 29C10 27 5.500 19 9 12C12 6.500 19 9 16 14.500',
  },
  // a seated fold reaching past the toes
  stretch: {
    limbs: [
      { d: 'M12 41.500H41L43 35', w: 4.6 },
      { d: 'M12.500 38C13 28 20 25 27.500 29.500', w: 7.8 },
      { d: 'M27 29.500L42 34.500', w: 4 },
    ],
    head: { x: 34.2, y: 26.4, tilt: 30 },
    tail: 'M10 38.500C1 35 -.500 23 6 17.500C11.500 13.500 17 18 13 22.500',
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
