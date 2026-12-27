import { getSettings } from './db';

export function settings() {
  return getSettings();
}

export function siteBase(fallbackOrigin = 'http://localhost:4321'): string {
  const configured = (getSettings().site_url || '').trim();
  const envUrl = (typeof process !== 'undefined' && process.env.SITE_URL) || '';
  return (configured || envUrl || fallbackOrigin).replace(/\/+$/, '');
}

export function absolute(fallbackOrigin: string, path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteBase(fallbackOrigin)}${path.startsWith('/') ? path : `/${path}`}`;
}

export function phoneHref(): string {
  const raw = (getSettings().phone_raw || '').replace(/[^\d+]/g, '');
  return raw ? `tel:${raw}` : '';
}

export function whatsappHref(message = 'Merhaba, LAVİ Sanat Atölyesi hakkında bilgi almak istiyorum.'): string {
  const number = (getSettings().whatsapp || '').replace(/\D/g, '');
  if (!number) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function mailtoHref(subject = 'LAVİ Sanat Atölyesi hakkında'): string {
  const email = getSettings().email || '';
  return email ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : '';
}

export function instagramHref(): string {
  const handle = (getSettings().instagram || '').replace(/^@/, '').trim();
  return handle ? `https://www.instagram.com/${handle}/` : '';
}

export function directionsHref(): string {
  const address = getSettings().address || '';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function mapEmbedHref(): string {
  const address = getSettings().address || '';
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed&hl=tr&z=16`;
}

export interface OpeningHours {
  days: string[];
  opens: string;
  closes: string;
}

export function openingHours(): OpeningHours[] {
  try {
    const parsed = JSON.parse(getSettings().hours_json || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => entry && Array.isArray(entry.days));
  } catch {
    return [];
  }
}

const DAY_TR: Record<string, string> = {
  Monday: 'Pazartesi',
  Tuesday: 'Salı',
  Wednesday: 'Çarşamba',
  Thursday: 'Perşembe',
  Friday: 'Cuma',
  Saturday: 'Cumartesi',
  Sunday: 'Pazar',
};

export function hoursSummary(): string {
  const note = getSettings().hours_note;
  if (note) return note;
  const hours = openingHours();
  if (!hours.length) return '';
  const entry = hours[0];
  const first = DAY_TR[entry.days[0]] ?? entry.days[0];
  const last = DAY_TR[entry.days[entry.days.length - 1]] ?? entry.days[entry.days.length - 1];
  return `${first} – ${last}, ${entry.opens.replace(':', '.')}–${entry.closes.replace(':', '.')}`;
}

const WEEK: [key: string, short: string, full: string][] = [
  ['Monday', 'Pzt', 'Pazartesi'],
  ['Tuesday', 'Sal', 'Salı'],
  ['Wednesday', 'Çar', 'Çarşamba'],
  ['Thursday', 'Per', 'Perşembe'],
  ['Friday', 'Cum', 'Cuma'],
  ['Saturday', 'Cmt', 'Cumartesi'],
  ['Sunday', 'Paz', 'Pazar'],
];

export interface WeekDay {
  key: string;
  short: string;
  full: string;
  open: boolean;
  value: string;
  label: string;
}

export function scheduleWeek() {
  const hours = openingHours()[0];
  const openDays = new Set(hours?.days ?? []);
  const openLabel = hours ? `${hours.opens.replace(':', '.')}–${hours.closes.replace(':', '.')}` : '';
  const openShort = hours ? `${parseInt(hours.opens, 10)}–${parseInt(hours.closes, 10)}` : '';
  const days: WeekDay[] = WEEK.map(([key, short, full]) => ({
    key,
    short,
    full,
    open: openDays.has(key),
    value: openDays.has(key) ? openShort : 'Kapalı',
    label: `${full}: ${openDays.has(key) ? openLabel : 'Kapalı'}`,
  }));
  const openShorts = days.filter((day) => day.open).map((day) => day.short);
  const openSpan =
    openShorts.length > 1 ? `${openShorts[0]}–${openShorts[openShorts.length - 1]}` : (openShorts[0] ?? '');
  return { days, openDays, openLabel, openShort, openSpan, hasHours: Boolean(hours) };
}

/** Atölye fotoğrafları: panelden yüklenen üç kare (eski tek görsel de kapsanır). */
export function atelierGallery(): string[] {
  const S = getSettings();
  const slots = [S.atelier_1 || S.atelier_image || '', S.atelier_2 || '', S.atelier_3 || ''];
  return [...new Set(slots.filter(Boolean))];
}

export function atelierCover(): string {
  return atelierGallery()[0] || '';
}

export function addressLines(): string[] {
  return [getSettings().address_line, getSettings().address_region].filter(Boolean);
}

export function localBusinessSchema(origin: string) {
  const S = getSettings();
  const hours = openingHours().map((entry) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: entry.days,
    opens: entry.opens,
    closes: entry.closes,
  }));
  const sameAs = [instagramHref()].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'ArtGallery',
    '@id': `${siteBase(origin)}/#gallery`,
    name: S.studio_name || 'LAVİ Sanat Atölyesi',
    description: S.about_short || S.hero_intro || '',
    url: siteBase(origin) + '/',
    image: `${siteBase(origin)}/og-default.jpg`,
    email: S.email || undefined,
    telephone: S.phone_raw || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Umurbey Sk. 8D',
      addressLocality: 'Meram',
      addressRegion: 'Konya',
      postalCode: '42090',
      addressCountry: 'TR',
    },
    openingHoursSpecification: hours.length ? hours : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
}

export function personSchema(origin: string) {
  const S = getSettings();
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: S.artist_name || 'Arzu Tüybek',
    jobTitle: 'Sanatçı',
    description: S.artist_statement || '',
    url: `${siteBase(origin)}/sanatci`,
    image: S.artist_image ? `${siteBase(origin)}/media/${S.artist_image}-1200.webp` : undefined,
    sameAs: [instagramHref()].filter(Boolean),
    worksFor: { '@type': 'ArtGallery', name: S.studio_name || 'LAVİ Sanat Atölyesi' },
  };
}

export function artworkSchema(
  origin: string,
  artwork: {
    title: string;
    slug: string;
    technique: string | null;
    dimensions: string | null;
    year: number | null;
    price: number | null;
    cover: string | null;
    credit?: string | null;
  },
) {
  const S = getSettings();
  const isArtist = (artwork.credit ?? 'artist') !== 'student' && (artwork.credit ?? 'artist') !== 'mixed';
  return {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: artwork.title,
    url: `${siteBase(origin)}/galeri/${artwork.slug}`,
    creator: isArtist ? { '@type': 'Person', name: S.artist_name || 'Arzu Tüybek' } : undefined,
    artMedium: artwork.technique || undefined,
    size: artwork.dimensions || undefined,
    dateCreated: artwork.year ? String(artwork.year) : undefined,
    image: artwork.cover ? `${siteBase(origin)}/media/${artwork.cover}-1200.webp` : undefined,
    offers: artwork.price
      ? {
          '@type': 'Offer',
          priceCurrency: 'TRY',
          price: artwork.price,
          availability: 'https://schema.org/InStock',
          seller: { '@type': 'ArtGallery', name: S.studio_name || 'LAVİ Sanat Atölyesi' },
          url: `${siteBase(origin)}/galeri/${artwork.slug}`,
        }
      : undefined,
  };
}
