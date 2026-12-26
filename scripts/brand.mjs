import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = join(process.cwd(), 'public');
mkdirSync(publicDir, { recursive: true });

// Favicon — gece laciverti üzerine krem L, altın güneş noktası, kızıl ufuk çizgisi
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#08192f"/>
  <path d="M21 14v27h21" fill="none" stroke="#f6f1e6" stroke-width="4.5" stroke-linecap="square"/>
  <circle cx="45" cy="18" r="3.6" fill="#e9b44c"/>
  <rect x="13" y="47" width="38" height="2.4" fill="#d94a24"/>
</svg>`;

writeFileSync(join(publicDir, 'favicon.svg'), favicon, 'utf8');

const iconBuffer = Buffer.from(favicon);
await sharp(iconBuffer).resize(32, 32).png().toFile(join(publicDir, 'favicon-32.png'));
await sharp(iconBuffer).resize(180, 180).png().toFile(join(publicDir, 'apple-touch-icon.png'));
await sharp(iconBuffer).resize(192, 192).png().toFile(join(publicDir, 'icon-192.png'));
await sharp(iconBuffer).resize(512, 512).png().toFile(join(publicDir, 'icon-512.png'));

// OG görseli — "UFUK": gece laciverti, ufukta yarım güneş, suya yansıma
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="sun" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f7cf7a"/>
      <stop offset="0.55" stop-color="#e9b44c"/>
      <stop offset="1" stop-color="#d94a24"/>
    </linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b2140"/>
      <stop offset="1" stop-color="#08192f"/>
    </linearGradient>
    <clipPath id="above"><rect x="0" y="0" width="1200" height="400"/></clipPath>
  </defs>

  <rect width="1200" height="630" fill="url(#sky)"/>

  <g clip-path="url(#above)">
    <circle cx="870" cy="400" r="230" fill="url(#sun)"/>
    <circle cx="870" cy="400" r="300" fill="none" stroke="#e9b44c" stroke-opacity="0.32" stroke-width="2"/>
    <circle cx="870" cy="400" r="370" fill="none" stroke="#e9b44c" stroke-opacity="0.16" stroke-width="2"/>
  </g>

  <line x1="0" y1="400" x2="1200" y2="400" stroke="#f6f1e6" stroke-opacity="0.45" stroke-width="2"/>

  <rect x="670" y="424" width="400" height="14" rx="7" fill="#e9b44c"/>
  <rect x="710" y="456" width="320" height="14" rx="7" fill="#d94a24"/>
  <rect x="750" y="488" width="240" height="14" rx="7" fill="#1fa6a8"/>
  <rect x="790" y="520" width="160" height="14" rx="7" fill="#f6f1e6" fill-opacity="0.4"/>
  <rect x="828" y="552" width="84" height="14" rx="7" fill="#f6f1e6" fill-opacity="0.22"/>

  <text x="96" y="196" font-family="Arial, sans-serif" font-size="19" letter-spacing="5" fill="#e9b44c">KONYA · MERAM</text>
  <text x="90" y="356" font-family="Georgia, 'Times New Roman', serif" font-size="212" fill="#f6f1e6" letter-spacing="-7">LAVİ</text>
  <text x="96" y="414" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="36" fill="#f6f1e6" fill-opacity="0.86">Renk, tuval ve sessizlik.</text>
  <line x1="96" y1="470" x2="560" y2="470" stroke="#f6f1e6" stroke-opacity="0.22" stroke-width="1"/>
  <text x="96" y="506" font-family="Arial, sans-serif" font-size="17" letter-spacing="3" fill="#f6f1e6" fill-opacity="0.6">SANAT ATÖLYESİ · ARZU TÜYBEK</text>
</svg>`;

await sharp(Buffer.from(og)).jpeg({ quality: 90 }).toFile(join(publicDir, 'og-default.jpg'));

console.log('Marka görselleri üretildi: favicon.svg, favicon-32.png, apple-touch-icon.png, og-default.jpg (UFUK teması)');
