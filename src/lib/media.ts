import { mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { UPLOAD_DIR, run } from './db';
import { newToken } from './crypto';

export interface UploadResult {
  base: string;
  width: number;
  height: number;
  bytes: number;
}

const MAX_BYTES = 18 * 1024 * 1024;
const MAX_EDGE = 3840;
const WIDTHS = [640, 1200, 2400];

export function mediaUrl(base: string | null | undefined, width: number): string {
  if (!base) return '';
  return `/media/${base}-${width}.webp`;
}

export function variantWidths(originalWidth: number): number[] {
  const widths = WIDTHS.filter((w) => w <= originalWidth);
  if (!widths.includes(originalWidth)) widths.push(originalWidth);
  return [...new Set(widths)].sort((a, b) => a - b);
}

export async function saveImage(file: File | null): Promise<UploadResult | null> {
  if (!file || typeof file === 'string' || file.size === 0) return null;
  if (file.size > MAX_BYTES) throw new Error('Görsel 18 MB sınırını aşıyor.');
  if (file.type && !file.type.startsWith('image/')) throw new Error('Yalnızca görsel dosyaları yüklenebilir.');

  const input = Buffer.from(await file.arrayBuffer());

  const probe = await sharp(input, { failOn: 'none', limitInputPixels: 40_000_000 }).rotate().toBuffer({ resolveWithObject: true });
  const originalWidth = probe.info.width ?? MAX_EDGE;
  const originalHeight = probe.info.height ?? MAX_EDGE;
  const width = Math.min(originalWidth, MAX_EDGE);

  const now = new Date();
  const dir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const id = newToken(7);
  const base = `${dir}/${id}`;
  const absoluteDir = join(UPLOAD_DIR, dir);
  mkdirSync(absoluteDir, { recursive: true });

  const widths = variantWidths(width);
  for (const w of widths) {
    await sharp(input, { failOn: 'none', limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: w >= 2400 ? 78 : w >= 1200 ? 80 : 82, effort: 5 })
      .toFile(join(UPLOAD_DIR, `${base}-${w}.webp`));
  }

  const height = Math.round((originalHeight / originalWidth) * width);
  run(
    'INSERT OR REPLACE INTO media (base, width, height, bytes, created_at) VALUES (?, ?, ?, ?, datetime(\'now\'))',
    base,
    width,
    height,
    file.size,
  );

  return {
    base,
    width,
    height,
    bytes: file.size,
  };
}

export async function saveImageFile(path: string): Promise<UploadResult | null> {
  const { readFile } = await import('node:fs/promises');
  const buffer = await readFile(path);
  const name = path.split(/[\\/]/).pop() || 'gorsel.jpg';
  const type = name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  const file = new File([new Uint8Array(buffer)], name, { type });
  return saveImage(file);
}

export function deleteImage(base: string | null | undefined) {
  if (!base) return;
  const parts = base.split('/');
  if (parts.length !== 3 || parts.some((part) => !part || part.includes('..'))) return;
  const dir = join(UPLOAD_DIR, parts[0], parts[1]);
  try {
    for (const name of readdirSync(dir)) {
      if (name.startsWith(`${parts[2]}-`)) {
        try {
          unlinkSync(join(dir, name));
        } catch {
          /* dosya zaten yok */
        }
      }
    }
    run('DELETE FROM media WHERE base = ?', base);
  } catch {
    /* klasör yok */
  }
}
