// Writes the app icons (the app's lemur doing a chin-up on a rung) as PNGs and an SVG, using only Node built-ins.
// Runs before every build. The face comes from src/ui/art.ts, so the icon and the app always show the same lemur.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { FACE } from '../src/ui/art.ts';

const LIME = '#c6f432';
const HAND = '#1b1715';
const KNUCKLE = '#4a443f';
const WHITE = '#f6f3ee';
const WOOD = [
  [0, '#f6d59d'],
  [0.45, '#dfab69'],
  [1, '#7d5027'],
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const num = (n) => Math.round(n * 100) / 100;

/* ---------- the drawing: polygons in a 100 × 100 box, painted in order ---------- */

const bezier = (a, b, c, d, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });

/** Flattens a path that uses only M, C, L and Z with absolute coordinates. */
function flatten(d, place = (p) => p) {
  const pts = [];
  for (const [, cmd, args] of d.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === 'C') {
      for (let i = 0; i < n.length; i += 6) pts.push(...bezier(pts.at(-1), n.slice(i, i + 2), n.slice(i + 2, i + 4), n.slice(i + 4, i + 6)).slice(1));
    } else for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  }
  return pts.map(place);
}

const circle = (cx, cy, r) => Array.from({ length: 48 }, (_, i) => [cx + r * Math.cos((i / 24) * Math.PI), cy + r * Math.sin((i / 24) * Math.PI)]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

function hand(x) {
  return [
    { pts: flatten(`M${x - 7.5} 69C${x - 8} 63 ${x + 8} 63 ${x + 7.5} 69L${x + 7.5} 78C${x + 7.5} 83 ${x - 7.5} 83 ${x - 7.5} 78Z`), fill: HAND },
    ...[-2.5, 2.5].map((dx) => ({ pts: rect(x + dx - 0.55, 75, 1.1, 5), fill: KNUCKLE })),
  ];
}

function tail(width, rings) {
  const line = [...bezier([41, 72], [40, 86], [46, 92.5], [55, 92.5], 60), ...bezier([55, 92.5], [66, 92.5], [71, 85], [64.5, 82.5], 60).slice(1)];
  const step = (line.length - 1) / rings;
  const edge = (i, side) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [line[i][0] - (side * width * (b[1] - a[1])) / len / 2, line[i][1] + (side * width * (b[0] - a[0])) / len / 2];
  };
  const bands = Array.from({ length: rings }, (_, k) => {
    const at = Array.from({ length: Math.round((k + 1) * step) - Math.round(k * step) + 1 }, (_, i) => Math.round(k * step) + i);
    return { pts: [...at.map((i) => edge(i, 1)), ...at.reverse().map((i) => edge(i, -1))], fill: k % 2 ? HAND : WHITE };
  });
  return [{ pts: circle(...line.at(-1), width / 2), fill: WHITE }, ...bands];
}

const SHAPES = [
  ...FACE.map((s) => ({ pts: flatten(s.d, ([x, y]) => [14 + x * 0.72, 1.5 + y * 0.72]), fill: s.fill })),
  ...tail(8.5, 9),
  { pts: rect(-20, 67, 140, 11), fill: 'wood', y0: 67, y1: 78 },
  ...hand(15),
  ...hand(85),
];

/* ---------- PNG ---------- */

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

function wood(t) {
  const i = t < WOOD[1][0] ? 0 : 1;
  const [[a, from], [b, to]] = [WOOD[i], WOOD[i + 1]];
  const k = (t - a) / (b - a);
  return rgb(from).map((c, j) => c + (rgb(to)[j] - c) * k);
}

function png(size, scale) {
  const SS = 4; // 4 × 4 samples per pixel for smooth edges
  const n = size * SS;
  const px = new Uint8Array(n * n * 3);
  const paint = (row, x0, x1, c) => {
    for (let x = Math.max(0, Math.ceil(x0 - 0.5)); x < Math.min(n, x1 - 0.5); x++) px.set(c, (row * n + x) * 3);
  };
  const unit = (n / 100) * scale;
  const off = (n - n * scale) / 2;
  for (let row = 0; row < n; row++) paint(row, 0, n + 1, rgb(LIME));
  for (const { pts, fill, y0, y1 } of SHAPES) {
    const p = pts.map(([x, y]) => [x * unit + off, y * unit + off]);
    const ys = p.map((q) => q[1]);
    for (let row = Math.max(0, Math.floor(Math.min(...ys))); row < Math.min(n, Math.max(...ys)); row++) {
      const y = row + 0.5;
      const hits = [];
      p.forEach(([ax, ay], i) => {
        const [bx, by] = p[(i + 1) % p.length];
        if (ay <= y !== by <= y) hits.push({ x: ax + ((y - ay) / (by - ay)) * (bx - ax), dir: by > ay ? 1 : -1 });
      });
      hits.sort((a, b) => a.x - b.x);
      const c = fill === 'wood' ? wood(((y - off) / unit - y0) / (y1 - y0)) : rgb(fill);
      let wind = 0;
      hits.forEach((h, i) => {
        wind += h.dir;
        if (wind) paint(row, h.x, hits[i + 1].x, c);
      });
    }
  }
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size * 3; x++) {
      let sum = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) sum += px[((y * SS + sy) * n + Math.floor(x / 3) * SS + sx) * 3 + (x % 3)];
      raw[y * (size * 3 + 1) + 1 + x] = Math.round(sum / SS / SS);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- output ---------- */

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="w" x2="0" y2="1">${WOOD.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><clipPath id="c"><rect width="100" height="100" rx="20"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="${LIME}"/>
${SHAPES.map((s) => `<path d="M${s.pts.map((p) => p.map(num).join(' ')).join('L')}Z" fill="${s.fill === 'wood' ? 'url(#w)' : s.fill}"/>`).join('\n')}
</g></svg>
`;

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192, 1));
writeFileSync('public/icons/icon-512.png', png(512, 1));
writeFileSync('public/icons/icon-maskable-512.png', png(512, 0.8)); // art inside the 80% safe zone
writeFileSync('public/icons/apple-touch-icon.png', png(180, 1));
writeFileSync('public/icons/icon.svg', svg);
console.log('icons written to public/icons');
