import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });

// CRC32 lookup table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// Renders a crisp Emerald Rubber Plantation + White Latex Droplet icon
function createIconPng(size, maskable = false) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (size * 4 + 1);
    raw[rowOffset] = 0; // filter type 0

    for (let x = 0; x < size; x++) {
      const px = rowOffset + 1 + x * 4;

      // Rounded rect alpha check (full square for maskable)
      let insideBg = true;
      if (!maskable) {
        const dx = Math.max(Math.abs(x - cx) - (size / 2 - radius), 0);
        const dy = Math.max(Math.abs(y - cy) - (size / 2 - radius), 0);
        if (dx * dx + dy * dy > radius * radius) {
          insideBg = false;
        }
      }

      if (!insideBg) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Rich emerald gradient background (#064e3b -> #059669)
      const grad = y / size;
      let r = Math.round(6 + grad * 4);
      let g = Math.round(78 + grad * 52);
      let b = Math.round(59 + grad * 36);

      // Normalized coords (-1..1), scaled slightly smaller for maskable safe zone
      const scale = maskable ? 1.25 : 1.0;
      const nx = ((x - cx) / (size * 0.5)) * scale;
      const ny = ((y - cy) / (size * 0.5)) * scale;

      // White Latex Droplet shape in center
      // Bottom circle + upper cone teardrop
      let inDrop = false;
      const dropCenterY = 0.14;
      const dropR = 0.34;
      const distBottom = Math.hypot(nx, ny - dropCenterY);
      if (ny >= dropCenterY && distBottom <= dropR) {
        inDrop = true;
      } else if (ny >= -0.48 && ny < dropCenterY) {
        const t = (ny - -0.48) / (dropCenterY - -0.48); // 0 at tip, 1 at base
        const halfW = dropR * Math.pow(t, 0.88);
        if (Math.abs(nx) <= halfW) {
          inDrop = true;
        }
      }

      // Subtle Diagonal Rubber Bark Tapping Cut Line above/under droplet
      const lineDist = Math.abs(ny - (0.56 + nx * 0.35));
      const inCupRim = Math.abs(nx) < 0.42 && lineDist < 0.055;

      if (inDrop) {
        // Creamy pure latex white with soft inner highlight
        r = 250;
        g = 252;
        b = 249;
        if (nx < -0.08 && ny > 0.02 && distBottom < dropR * 0.72 && distBottom > dropR * 0.45) {
          r = 167;
          g = 243;
          b = 208;
        }
      } else if (inCupRim) {
        // Golden/emerald tapping cut accent (#34d399)
        r = 52;
        g = 211;
        b = 153;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createIconPng(180, true));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createIconPng(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createIconPng(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), createIconPng(512, true));

// Populate native Android mipmap icons if android/ exists
const androidRes = path.resolve('android/app/src/main/res');
if (fs.existsSync(androidRes)) {
  const mipmaps = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];
  for (const [folder, sz] of mipmaps) {
    const dir = path.join(androidRes, folder);
    if (fs.existsSync(dir)) {
      fs.writeFileSync(path.join(dir, 'ic_launcher.png'), createIconPng(sz, false));
      fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), createIconPng(sz, false));
      fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), createIconPng(sz, true));
    }
  }
}

// Populate native iOS 1024x1024 AppIcon if ios/ exists
const iosIconDir = path.resolve('ios/App/App/Assets.xcassets/AppIcon.appiconset');
if (fs.existsSync(iosIconDir)) {
  fs.writeFileSync(path.join(iosIconDir, 'AppIcon-512@2x.png'), createIconPng(1024, true));
}

const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#064e3b"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <path d="M256 116 C256 116 168 238 168 298 A88 88 0 1 0 344 298 C344 238 256 116 256 116 Z" fill="#fafcf9"/>
  <path d="M150 385 L362 435" stroke="#34d399" stroke-width="26" stroke-linecap="round"/>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgIcon);

console.log('Generated all PWA and mobile app icons in public/');
