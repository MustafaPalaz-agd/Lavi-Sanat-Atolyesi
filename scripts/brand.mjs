import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = join(process.cwd(), 'public');
mkdirSync(publicDir, { recursive: true });

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#171511"/>
  <path d="M22 15v28h20" fill="none" stroke="#F7F3EA" stroke-width="4.5" stroke-linecap="square"/>
  <circle cx="45" cy="19" r="3.2" fill="#F7F3EA"/>
</svg>`;

writeFileSync(join(publicDir, 'favicon.svg'), favicon, 'utf8');

const iconBuffer = Buffer.from(favicon);
await sharp(iconBuffer).resize(32, 32).png().toFile(join(publicDir, 'favicon-32.png'));
await sharp(iconBuffer).resize(180, 180).png().toFile(join(publicDir, 'apple-touch-icon.png'));
await sharp(iconBuffer).resize(192, 192).png().toFile(join(publicDir, 'icon-192.png'));
await sharp(iconBuffer).resize(512, 512).png().toFile(join(publicDir, 'icon-512.png'));

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e9dfcd" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#d8c9ae" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#F7F3EA"/>
  <rect x="46" y="46" width="1108" height="538" fill="none" stroke="#D9D1C4" stroke-width="1"/>
  <ellipse cx="905" cy="330" rx="250" ry="290" fill="url(#wash)"/>
  <path d="M700 460c70-120 160-200 300-250" stroke="#b3a48b" stroke-opacity="0.45" stroke-width="10" fill="none" stroke-linecap="round"/>
  <text x="112" y="345" font-family="Georgia, 'Times New Roman', serif" font-size="200" fill="#171511" letter-spacing="-6">LAVİ</text>
  <text x="118" y="410" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="34" fill="#5c564c">Sanat Atölyesi · Konya</text>
  <text x="118" y="500" font-family="Arial, sans-serif" font-size="20" fill="#6e675c" letter-spacing="3">ARZU TÜYBEK</text>
</svg>`;

await sharp(Buffer.from(og)).jpeg({ quality: 88 }).toFile(join(publicDir, 'og-default.jpg'));

console.log('Marka görselleri üretildi: favicon.svg, favicon-32.png, apple-touch-icon.png, og-default.jpg');
