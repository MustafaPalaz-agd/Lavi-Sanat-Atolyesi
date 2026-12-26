/**
 * Sanat Gezgini'ndeki Arzu Tüybek koleksiyonundan eser fotoğraflarını çeker,
 * ölçü + fiyat + teknik (ve seri numarası) ile galerideki kayıtlarla eşleştirir.
 *
 *   npm run import:products
 *
 * Görseller paneldeki yükleme hattından geçer: WebP dönüşümü + veritabanı kaydı.
 */
import { all, get, run, setSettings } from '../src/lib/db';
import { deleteImage, saveImage } from '../src/lib/media';

const COLLECTION = 'https://sanatgezgini.com/collections/sanatci-arzu-tuybek';

interface ProductMedia {
  src: string;
  width?: number;
  height?: number;
}

interface Product {
  handle: string;
  title: string;
  price: number; // TL
  tags: string[];
  dimensionsKey: string | null;
  technique: 'akrilik' | 'yagli-boya';
  images: ProductMedia[];
}

interface ArtworkRow {
  id: number;
  slug: string;
  title: string;
  technique: string | null;
  dimensions: string | null;
  price: number | null;
  cover: string | null;
}

function dimsKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.replace(/[×*]/g, 'x').replace(/\s+/g, '');
  const match = normalized.match(/(\d+)x(\d+)cm/i);
  if (!match) return null;
  return `${Number(match[1])}x${Number(match[2])}`;
}

async function fetchCollectionHandles(): Promise<string[]> {
  const handles: string[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= 3; page += 1) {
    const url = page === 1 ? COLLECTION : `${COLLECTION}?page=${page}`;
    const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 LAVI-Atolyesi/1.0' } });
    if (!response.ok) break;
    const html = await response.text();

    let found = 0;
    for (const match of html.matchAll(/\/products\/(arzu-tuybek-[a-z0-9\-]+)/g)) {
      const handle = match[1];
      if (!seen.has(handle)) {
        seen.add(handle);
        handles.push(handle);
        found += 1;
      }
    }
    if (!found) break;
  }

  return handles;
}

async function fetchProduct(handle: string): Promise<Product | null> {
  const response = await fetch(`https://sanatgezgini.com/products/${handle}.js`, {
    headers: { 'User-Agent': 'Mozilla/5.0 LAVI-Atolyesi/1.0' },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    title: string;
    price: number;
    tags?: string[];
    images?: string[];
    media?: ProductMedia[];
  };

  const technique: Product['technique'] = handle.includes('yagli-boya') ? 'yagli-boya' : 'akrilik';
  const tags = data.tags ?? [];
  const dimsTag = tags.find((tag) => /^\d+x\d+cm$/i.test(tag.trim())) ?? null;

  const images: ProductMedia[] = (data.media ?? [])
    .filter((item) => item.src)
    .map((item) => ({ src: item.src, width: item.width, height: item.height }));
  if (!images.length && data.images?.length) {
    images.push(...data.images.map((src) => ({ src })));
  }

  return {
    handle,
    title: data.title,
    price: Math.round(data.price / 100),
    tags,
    dimensionsKey: dimsKey(dimsTag) ?? dimsKey(handle),
    technique,
    images,
  };
}

function techniqueKey(row: ArtworkRow): string {
  const text = `${row.technique ?? ''} ${row.slug}`.toLocaleLowerCase('tr-TR');
  if (text.includes('yağlı') || text.includes('yagli')) return 'yagli-boya';
  return 'akrilik';
}

function slugGuess(product: Product): string | null {
  const handle = product.handle;
  const marina = handle.match(/marina-serisi(?:-(\d+))?$/);
  if (marina) return marina[1] ? `marina-serisi-${marina[1]}` : 'marina-serisi';
  if (handle.includes('bodrum-kalesi')) return 'bodrum-kalesi';
  if (handle.includes('isimsiz')) {
    const tech = product.technique === 'yagli-boya' ? 'yagli-boya' : 'akrilik';
    const dims = product.dimensionsKey?.replace('x', 'x') ?? '';
    if (dims) {
      const [w, h] = dims.split('x');
      return `isimsiz-${tech}-${w}x${h}`;
    }
  }
  return null;
}

async function downloadImage(src: string): Promise<File> {
  const url = src.startsWith('//') ? `https:${src}` : src;
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 LAVI-Atolyesi/1.0' } });
  if (!response.ok) throw new Error(`Görüntü indirilemedi (${response.status}): ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const type = response.headers.get('content-type') || 'image/jpeg';
  return new File([new Uint8Array(buffer)], 'eser.jpg', { type });
}

async function main() {
  const handles = await fetchCollectionHandles();
  console.log(`Koleksiyonda ${handles.length} ürün bulundu.`);

  const artworks = all<ArtworkRow>(
    'SELECT id, slug, title, technique, dimensions, price, cover FROM artworks ORDER BY position ASC, id ASC',
  );
  console.log(`Galeride ${artworks.length} kayıt var.`);

  const used = new Set<number>();
  let matched = 0;
  let skipped = 0;

  for (const handle of handles) {
    const product = await fetchProduct(handle);
    if (!product || !product.images.length) {
      console.log(`✕ ${handle} — ürün veya görsel bulunamadı`);
      skipped += 1;
      continue;
    }

    let target: ArtworkRow | undefined;

    const guess = slugGuess(product);
    if (guess) {
      target = artworks.find((row) => row.slug === guess && !used.has(row.id));
    }
    if (!target) {
      target = artworks.find(
        (row) =>
          !used.has(row.id) &&
          dimsKey(row.dimensions) === product.dimensionsKey &&
          row.price === product.price &&
          techniqueKey(row) === product.technique,
      );
    }
    if (!target) {
      console.log(`✕ ${handle} — eşleşen galeri kaydı yok (${product.dimensionsKey}, ${product.price} TL)`);
      skipped += 1;
      continue;
    }

    used.add(target.id);

    try {
      const file = await downloadImage(product.images[0].src);
      const saved = await saveImage(file);
      if (!saved) throw new Error('Görsel işlenemedi');

      const oldCover = target.cover;
      run(
        'UPDATE artworks SET cover = ?, cover_w = ?, cover_h = ?, alt = ?, updated_at = datetime(\'now\') WHERE id = ?',
        saved.base,
        saved.width,
        saved.height,
        `${product.title} — ${target.technique ?? 'tuval çalışması'}${target.dimensions ? `, ${target.dimensions}` : ''}`,
        target.id,
      );
      if (oldCover && oldCover !== saved.base) deleteImage(oldCover);

      matched += 1;
      console.log(
        `✓ ${product.title} (${product.dimensionsKey}, ${product.price} TL) → ${target.slug} [${saved.width}×${saved.height}]`,
      );
    } catch (error) {
      console.log(`✕ ${handle} — ${error instanceof Error ? error.message : 'hata'}`);
      skipped += 1;
    }

    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  // Sanatçı portresi: koleksiyon kapağı
  try {
    const response = await fetch(COLLECTION, { headers: { 'User-Agent': 'Mozilla/5.0 LAVI-Atolyesi/1.0' } });
    const html = await response.text();
    const portraitMatch = html.match(/\/\/sanatgezgini\.com\/cdn\/shop\/collections\/[^"'\s]+arzutuybek[^"'\s]*/i)
      ?? html.match(/\/\/sanatgezgini\.com\/cdn\/shop\/files\/[^"'\s]*arzu[^"'\s]*/i);
    if (portraitMatch) {
      const file = await downloadImage(portraitMatch[0].replace(/width=\d+/, 'width=1200'));
      const saved = await saveImage(file);
      if (saved) {
        const previous = get<{ value: string }>("SELECT value FROM settings WHERE key = 'artist_image'")?.value;
        setSettings({ artist_image: saved.base });
        if (previous && previous !== saved.base) deleteImage(previous);
        console.log('✓ Sanatçı portresi güncellendi');
      }
    } else {
      console.log('• Sanatçı portresi koleksiyon sayfasında bulunamadı, atlandı');
    }
  } catch (error) {
    console.log(`• Portre atlandı: ${error instanceof Error ? error.message : 'hata'}`);
  }

  console.log(`\n${matched} eser eşleştirildi, ${skipped} atlandı.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
