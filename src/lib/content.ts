import { all, get, getSettings } from './db';

export interface Artwork {
  id: number;
  slug: string;
  title: string;
  series: string | null;
  year: number | null;
  technique: string | null;
  dimensions: string | null;
  category: string | null;
  price: number | null;
  status: string;
  description: string | null;
  cover: string | null;
  cover_w: number | null;
  cover_h: number | null;
  alt: string | null;
  credit: string;
  featured: number;
  published: number;
  position: number;
}

export type ArtworkCredit = 'artist' | 'student' | 'mixed';

export const ARTWORK_CREDITS: { id: ArtworkCredit; label: string }[] = [
  { id: 'artist', label: 'Arzu Tüybek' },
  { id: 'student', label: 'Öğrenci çalışması' },
  { id: 'mixed', label: 'Karma çalışma' },
];

export function normalizeCredit(value: string | null | undefined): ArtworkCredit {
  return value === 'student' || value === 'mixed' ? value : 'artist';
}

export function creditLabel(value: string | null | undefined): string {
  const id = normalizeCredit(value);
  return ARTWORK_CREDITS.find((item) => item.id === id)?.label ?? 'Arzu Tüybek';
}

export function creditFilterId(value: string | null | undefined): string {
  const id = normalizeCredit(value);
  if (id === 'student') return 'ogrenci-isleri';
  if (id === 'mixed') return 'karma-calismalar';
  return '';
}

export interface Exhibition {
  id: number;
  slug: string;
  title: string;
  year: number | null;
  venue: string | null;
  city: string | null;
  type: string;
  description: string | null;
  cover: string | null;
  cover_w: number | null;
  cover_h: number | null;
  published: number;
}

export interface EventRow {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  starts_at: string | null;
  ends_at: string | null;
  place: string | null;
  cover: string | null;
  cover_w: number | null;
  cover_h: number | null;
  published: number;
}

export interface Post {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  body: string | null;
  cover: string | null;
  cover_w: number | null;
  cover_h: number | null;
  published_at: string | null;
  published: number;
}

export function listArtworks(options: {
  limit?: number;
  featuredOnly?: boolean;
  publishedOnly?: boolean;
  excludeId?: number;
} = {}): Artwork[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (options.publishedOnly !== false) where.push('published = 1');
  if (options.featuredOnly) where.push('featured = 1');
  if (options.excludeId) {
    where.push('id <> ?');
    params.push(options.excludeId);
  }
  const sql = `SELECT * FROM artworks ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY position ASC, id ASC ${options.limit ? 'LIMIT ?' : ''}`;
  if (options.limit) params.push(options.limit);
  return all<Artwork>(sql, ...params);
}

export function getArtwork(slug: string): Artwork | undefined {
  return get<Artwork>('SELECT * FROM artworks WHERE slug = ? AND published = 1', slug);
}

export function getArtworkById(id: number): Artwork | undefined {
  return get<Artwork>('SELECT * FROM artworks WHERE id = ?', id);
}

export function galleryFilters(artworks: Artwork[]) {
  const series = new Set<string>();
  const categories = new Set<string>();
  for (const artwork of artworks) {
    if (artwork.series) series.add(artwork.series);
    if (artwork.category) categories.add(artwork.category);
  }
  const categoryLabels: Record<string, string> = {
    akrilik: 'Akrilik',
    'yagli-boya': 'Yağlı boya',
    'karisik-teknik': 'Karışık teknik',
    diger: 'Diğer',
  };
  return {
    series: [...series],
    categories: [...categories].map((id) => ({ id, label: categoryLabels[id] ?? id })),
  };
}

export function listExhibitions(options: { limit?: number; type?: string; publishedOnly?: boolean } = {}): Exhibition[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (options.publishedOnly !== false) where.push('published = 1');
  if (options.type) {
    where.push('type = ?');
    params.push(options.type);
  }
  const sql = `SELECT * FROM exhibitions ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY year DESC, id DESC ${options.limit ? 'LIMIT ?' : ''}`;
  if (options.limit) params.push(options.limit);
  return all<Exhibition>(sql, ...params);
}

export function getExhibition(slug: string): Exhibition | undefined {
  return get<Exhibition>('SELECT * FROM exhibitions WHERE slug = ? AND published = 1', slug);
}

export function listEvents(options: { limit?: number; includePast?: boolean } = {}): EventRow[] {
  const where = ['published = 1'];
  if (!options.includePast) {
    where.push(`(starts_at IS NULL OR starts_at >= date('now'))`);
  }
  const sql = `SELECT * FROM events WHERE ${where.join(' AND ')}
    ORDER BY CASE WHEN starts_at IS NULL THEN 1 ELSE 0 END, starts_at ASC
    ${options.limit ? 'LIMIT ?' : ''}`;
  return all<EventRow>(sql, ...(options.limit ? [options.limit] : []));
}

export function listPosts(options: { limit?: number } = {}): Post[] {
  return all<Post>(
    `SELECT * FROM posts WHERE published = 1
     ORDER BY COALESCE(published_at, created_at) DESC ${options.limit ? 'LIMIT ?' : ''}`,
    ...(options.limit ? [options.limit] : []),
  );
}

export function getPost(slug: string): Post | undefined {
  return get<Post>('SELECT * FROM posts WHERE slug = ? AND published = 1', slug);
}

export function unreadMessages(): number {
  return get<{ n: number }>('SELECT COUNT(*) AS n FROM messages WHERE is_read = 0')?.n ?? 0;
}

const TRY = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });

export function formatPrice(price: number | null | undefined): string {
  if (!price) return '';
  const show = (getSettings().show_prices ?? '1') !== '0';
  if (!show) return '';
  return `${TRY.format(price)} ₺`;
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'sold':
      return 'Satıldı';
    case 'reserved':
      return 'Rezerve';
    default:
      return '';
  }
}

export function formatDate(value: string | null | undefined, style: 'long' | 'short' = 'long'): string {
  if (!value) return '';
  const date = new Date(value.length <= 10 ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function exhibitionTypeLabel(type: string): string {
  switch (type) {
    case 'solo':
      return 'Kişisel sergi';
    case 'group':
      return 'Karma sergi';
    case 'fair':
      return 'Fuar';
    case 'workshop':
      return 'Çalıştay';
    case 'project':
      return 'Proje';
    default:
      return type;
  }
}

export function workCountLabel(count: number): string {
  return `${count} eser`;
}
