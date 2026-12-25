import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const master = readFileSync('resources/icon-master.svg', 'utf8');
const foreground = readFileSync('resources/icon-foreground.svg', 'utf8');
const render = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

// Minimal RGB PNG encoder (8-bit, no alpha) for the iOS App Store icon requirement.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = bytes => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};
const toRgbPng = (pixels, width, height) => {
  const rgba = Buffer.from(pixels);
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      rgba.copy(raw, y * (stride + 1) + 1 + x * 3, y * width * 4 + x * 4, y * width * 4 + x * 4 + 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; // bit depth 8, color type 2 (RGB)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
};

writeFileSync('resources/icon-master.png', render(master, 1024));
writeFileSync('src/assets/icon.png', render(master, 192));
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const folder = `android/app/src/main/res/mipmap-${density}`;
  const icon = render(master, size);
  writeFileSync(`${folder}/ic_launcher.png`, icon);
  writeFileSync(`${folder}/ic_launcher_round.png`, icon);
  writeFileSync(`${folder}/ic_launcher_foreground.png`, render(foreground, Math.round(size * 2.25)));
}

// iOS App-Icon: 1024×1024, eckige Vollfläche (iOS legt die Maske selbst darauf), ohne Alphakanal.
const squareMaster = master.replace('rx="224"', 'rx="0"');
const iosIcon = new Resvg(squareMaster, { fitTo: { mode: 'width', value: 1024 } }).render();
writeFileSync('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', toRgbPng(iosIcon.pixels, iosIcon.width, iosIcon.height));