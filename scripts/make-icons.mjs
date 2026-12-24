// Writes the app icons (a lemur face on a lime disc) as PNGs and an SVG, using only Node built-ins.
// Runs before every build, so the icons always match this file.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x0b, 0x0d, 0x10];
const LIME = [0xc6, 0xf4, 0x32];
const GREY = [0x9a, 0xa0, 0xa8];
const DARK = [0x5c, 0x62, 0x6b];
const WHITE = [0xf4, 0xf6, 0xf8];
const BLACK = [0x14, 0x16, 0x1a];
const AMBER = [0xff, 0xb7, 0x03];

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

const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

// Coordinates: the icon spans -0.5..0.5 on both axes, y down.
function colorAt(x, y) {
  for (const s of [-1, 1]) {
    const ex = s * 0.1;
    const ey = 0.0;
    const d = dist(x, y, ex, ey);
    if (d < 0.052) {
      if (dist(x, y, ex - 0.016, ey - 0.018) < 0.013) return WHITE;
      if (d < 0.026) return BLACK;
      return AMBER;
    }
  }
  if (ell(x, y, -0.105, 0.01, 0.088, 0.075) <= 1 || ell(x, y, 0.105, 0.01, 0.088, 0.075) <= 1) return BLACK; // eye patches
  if (ell(x, y, 0, 0.155, 0.042, 0.03) <= 1) return BLACK; // nose
  const m = dist(x, y, 0, 0.19);
  if (y > 0.2 && m > 0.028 && m < 0.042) return BLACK; // smile
  if (ell(x, y, 0, 0.1, 0.2, 0.155) <= 1) return WHITE; // face
  if (ell(x, y, 0, 0.03, 0.28, 0.25) <= 1) return GREY; // head
  for (const s of [-1, 1]) {
    const d = dist(x, y, s * 0.22, -0.19);
    if (d < 0.05) return DARK;
    if (d < 0.095) return GREY;
  }
  // ringed tail curling round the lower left, behind the head
  const r = dist(x, y, 0, 0.04);
  const ang = Math.atan2(y - 0.04, x);
  if (r > 0.34 && r < 0.43 && ang > 0.6 && ang < 2.9 && dist(x, y, 0, 0) < 0.455) return Math.floor(ang / 0.24) % 2 ? BLACK : WHITE;
  if (dist(x, y, 0, 0) < 0.47) return LIME;
  return BG;
}

function png(size, scale) {
  const SS = 4; // 4×4 supersampling for smooth edges
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size - 0.5) / scale;
          const y = ((py + (sy + 0.5) / SS) / size - 0.5) / scale;
          const c = colorAt(x, y);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const o = py * (size * 3 + 1) + 1 + px * 3;
      raw[o] = Math.round(r / SS / SS);
      raw[o + 1] = Math.round(g / SS / SS);
      raw[o + 2] = Math.round(b / SS / SS);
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

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
// The favicon: the same lemur, simplified (no tail).
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 -0.5 1 1">
<rect x="-0.5" y="-0.5" width="1" height="1" rx="0.2" fill="${hex(BG)}"/>
<circle r="0.47" fill="${hex(LIME)}"/>
<circle cx="-0.22" cy="-0.19" r="0.095" fill="${hex(GREY)}"/><circle cx="0.22" cy="-0.19" r="0.095" fill="${hex(GREY)}"/>
<circle cx="-0.22" cy="-0.19" r="0.05" fill="${hex(DARK)}"/><circle cx="0.22" cy="-0.19" r="0.05" fill="${hex(DARK)}"/>
<ellipse cy="0.03" rx="0.28" ry="0.25" fill="${hex(GREY)}"/>
<ellipse cy="0.1" rx="0.2" ry="0.155" fill="${hex(WHITE)}"/>
<ellipse cx="-0.105" cy="0.01" rx="0.088" ry="0.075" fill="${hex(BLACK)}"/><ellipse cx="0.105" cy="0.01" rx="0.088" ry="0.075" fill="${hex(BLACK)}"/>
<circle cx="-0.1" r="0.052" fill="${hex(AMBER)}"/><circle cx="0.1" r="0.052" fill="${hex(AMBER)}"/>
<circle cx="-0.1" r="0.026" fill="${hex(BLACK)}"/><circle cx="0.1" r="0.026" fill="${hex(BLACK)}"/>
<ellipse cy="0.155" rx="0.042" ry="0.03" fill="${hex(BLACK)}"/>
</svg>
`;

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192, 1));
writeFileSync('public/icons/icon-512.png', png(512, 1));
writeFileSync('public/icons/icon-maskable-512.png', png(512, 0.8)); // art inside the 80% safe zone
writeFileSync('public/icons/apple-touch-icon.png', png(180, 1));
writeFileSync('public/icons/icon.svg', svg);
console.log('icons written to public/icons');
