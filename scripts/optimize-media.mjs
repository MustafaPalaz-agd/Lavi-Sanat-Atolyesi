/**
 * _medya/ klasörüne bırakılan fotoğrafları toplu olarak WebP'ye çevirir.
 * Panelden tek tek yüklemek yerine hazır dosyaları hazırlamak için kullanılır.
 *
 *   npm run media
 *
 * Çıktı: _medya/_hazir/  (aynı klasör düzeni korunur)
 */
import sharp from 'sharp';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';

const ROOT = join(process.cwd(), '_medya');
const OUT = join(ROOT, '_hazir');
const EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.avif', '.heic', '.heif']);
const MAX = 2200;
const QUALITY = 82;

mkdirSync(OUT, { recursive: true });

const folders = ['eserler', 'atolye', 'sanatci', 'sergiler', 'etkinlikler', 'video'];
for (const folder of folders) mkdirSync(join(ROOT, folder), { recursive: true });

let files = [];
try {
  files = readdirSync(ROOT, { recursive: true })
    .map((file) => String(file))
    .filter((file) => {
      if (file.startsWith('_hazir')) return false;
      if (file.startsWith('_')) return false;
      return EXTENSIONS.has(extname(file).toLowerCase());
    });
} catch {
  console.log('_medya klasörü bulunamadı. Oluşturuldu, fotoğrafları içine bırakabilirsin.');
  process.exit(0);
}

if (!files.length) {
  console.log('_medya içinde işlenecek fotoğraf yok.');
  console.log('Alt klasörler: ' + folders.join(', '));
  process.exit(0);
}

let ok = 0;
let fail = 0;

for (const file of files) {
  const source = join(ROOT, file);
  if (!statSync(source).isFile()) continue;
  const relativePath = relative(ROOT, source);
  const target = join(OUT, relativePath.replace(/\.[^.]+$/, '.webp'));
  mkdirSync(dirname(target), { recursive: true });
  try {
    const info = await sharp(source, { failOn: 'none' })
      .rotate()
      .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 4 })
      .toFile(target);
    ok += 1;
    console.log(`✓ ${relativePath} → ${relative(ROOT, target)} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`);
  } catch (error) {
    fail += 1;
    console.log(`✕ ${relativePath} — ${error instanceof Error ? error.message : 'işlenemedi'}`);
  }
}

console.log(`\n${ok} fotoğraf hazır, ${fail} hata.`);
console.log('Hazır dosyaları panelden eser kaydına ekleyebilirsin.');
