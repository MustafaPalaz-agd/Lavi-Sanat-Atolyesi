import type { APIRoute } from 'astro';
import { siteBase } from '../lib/site';

export const GET: APIRoute = ({ url }) => {
  const base = siteBase(url.origin);
  const body = `User-agent: *\nAllow: /\nDisallow: /panel\nDisallow: /panel/\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
