/** Generates PNG icons (no dependencies) into public/icons. Run: npm run icons */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

function crc32(buf: Buffer): number {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size: number, maskable: boolean): Buffer {
  const px = Buffer.alloc(size * size * 4);
  const s = size / 512;
  const put = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    const i = (y * size + x) * 4;
    const k = a / 255;
    px[i] = px[i] * (1 - k) + r * k; px[i + 1] = px[i + 1] * (1 - k) + g * k; px[i + 2] = px[i + 2] * (1 - k) + b * k; px[i + 3] = 255;
  };
  const inset = maskable ? 0 : 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // rounded square background (full-bleed when maskable)
    const rx = Math.min(x, size - 1 - x), ry = Math.min(y, size - 1 - y), rad = maskable ? 0 : 96 * s;
    let inside = true;
    if (rx < rad && ry < rad) inside = Math.hypot(rad - rx, rad - ry) <= rad;
    if (!inside) { const i = (y * size + x) * 4; px[i + 3] = 0; continue; }
    put(x, y, 11, 14, 19, 255);
    const cx = x / s - 256, cy = y / s - 256 - inset;
    // pad
    if (Math.abs(cy - 124) < 11 && Math.abs(cx) < 160 - 0) put(x, y, 61, 255, 155, 255);
    // ball with glow
    const d = Math.hypot(cx, cy - 44);
    if (d < 130) put(x, y, 53, 224, 255, Math.round(90 * (1 - d / 130) ** 2));
    if (d < 62) { const t = d / 62; put(x, y, Math.round(255 * (1 - t) + 10 * t), Math.round(255 * (1 - t) + 106 * t), Math.round(255 * (1 - t) + 138 * t), 255); }
  }
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const dir = fileURLToPath(new URL('../public/icons/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(dir + 'icon-192.png', png(192, false));
writeFileSync(dir + 'icon-512.png', png(512, false));
writeFileSync(dir + 'icon-maskable-512.png', png(512, true));
console.log('icons written');
