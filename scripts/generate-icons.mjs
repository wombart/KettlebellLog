import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) {
    c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function mix(base, top, alpha) {
  return Math.round(base * (1 - alpha) + top * alpha);
}

function renderIcon(size, { maskable = false } = {}) {
  const buffer = Buffer.alloc(size * size * 4);
  const bg = [15, 23, 42];
  const fg = [245, 158, 11];
  const scale = maskable ? 0.78 : 1;
  const cx = size / 2;
  const cy = size * 0.58;
  const bodyR = size * 0.25 * scale;
  const handleCy = size * 0.365;
  const handleR = size * 0.135 * scale;
  const handleT = size * 0.055 * scale;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const inBody = dx * dx + dy * dy <= bodyR * bodyR;
      const hx = x + 0.5 - cx;
      const hy = y + 0.5 - handleCy;
      const dist = Math.sqrt(hx * hx + hy * hy);
      const inHandle = dist <= handleR + handleT / 2 && dist >= handleR - handleT / 2;
      const alpha = inBody || inHandle ? 1 : 0;
      const idx = (y * size + x) * 4;
      buffer[idx] = alpha ? mix(bg[0], fg[0], alpha) : bg[0];
      buffer[idx + 1] = alpha ? mix(bg[1], fg[1], alpha) : bg[1];
      buffer[idx + 2] = alpha ? mix(bg[2], fg[2], alpha) : bg[2];
      buffer[idx + 3] = 255;
    }
  }
  return encodePng(size, size, buffer);
}

writeFileSync(join(outDir, 'icon-192.png'), renderIcon(192));
writeFileSync(join(outDir, 'icon-512.png'), renderIcon(512));
writeFileSync(join(outDir, 'icon-maskable-512.png'), renderIcon(512, { maskable: true }));
console.log('Icons written to', outDir);
