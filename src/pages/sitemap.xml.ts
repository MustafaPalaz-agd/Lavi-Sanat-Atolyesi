import type { APIRoute } from 'astro';
import { listArtworks, listExhibitions, listPosts } from '../lib/content';
import { siteBase } from '../lib/site';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = ({ url }) => {
  const base = siteBase(url.origin);
  const today = new Date().toISOString().slice(0, 10);

  const staticPaths = [
    '/',
    '/hakkimizda',
    '/sanatci',
    '/galeri',
    '/atolye',
    '/sergiler',
    '/etkinlikler',
    '/blog',
    '/iletisim',
    '/sss',
  ];

  const entries = [
    ...staticPaths.map((path) => ({ loc: `${base}${path}`, lastmod: today })),
    ...listArtworks({}).map((artwork) => ({ loc: `${base}/galeri/${artwork.slug}`, lastmod: today })),
    ...listExhibitions({}).map((exhibition) => ({ loc: `${base}/sergiler/${exhibition.slug}`, lastmod: today })),
    ...listPosts({}).map((post) => ({
      loc: `${base}/blog/${post.slug}`,
      lastmod: (post.published_at || today).slice(0, 10),
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod><changefreq>monthly</changefreq></url>`,
  )
  .join('\n')}
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
