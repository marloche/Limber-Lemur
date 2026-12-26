/* Original artwork as plain data. Filled shapes only use M, C, L and Z with absolute coordinates. */

export interface Shape {
  d: string;
  fill: string;
}

const FUR = '#97928c';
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

