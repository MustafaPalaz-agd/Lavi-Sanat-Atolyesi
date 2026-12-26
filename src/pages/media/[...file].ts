import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { UPLOAD_DIR } from '../../lib/db';

const SAFE = /^\d{4}\/\d{2}\/[a-z0-9]{10,24}-\d{2,4}\.webp$/;

export const GET: APIRoute = async ({ params }) => {
  const file = params.file ?? '';
  if (!SAFE.test(file)) {
    return new Response('Bulunamadı', { status: 404 });
  }

  const path = normalize(join(UPLOAD_DIR, file));
  if (!path.startsWith(normalize(UPLOAD_DIR))) {
    return new Response('Bulunamadı', { status: 404 });
  }

  try {
    const data = await readFile(path);
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': String(data.byteLength),
      },
    });
  } catch {
    return new Response('Bulunamadı', { status: 404 });
  }
};
