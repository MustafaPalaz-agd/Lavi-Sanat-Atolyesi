import { defineMiddleware } from 'astro:middleware';
import { currentUser } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;

  // Astro'nun origin kontrolü alan adına bağlı çalıştığı için kendi kontrolümüzü yapıyoruz.
  // Böylece domain değiştiğinde yeniden derleme gerekmez.
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(context.request.method)) {
    const origin = context.request.headers.get('origin');
    const host = context.request.headers.get('host');
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return new Response('Çapraz kaynaklı form gönderimi reddedildi.', { status: 403 });
        }
      } catch {
        return new Response('Geçersiz kaynak.', { status: 403 });
      }
    }
  }

  if (path === '/panel/giris' && currentUser(context)) {
    return context.redirect('/panel');
  }

  if (path.startsWith('/panel') && path !== '/panel/giris') {
    if (!currentUser(context)) {
      const next = encodeURIComponent(path + context.url.search);
      return context.redirect(`/panel/giris?next=${next}`);
    }
  }

  if (path.startsWith('/api/admin') && path !== '/api/admin/login') {
    if (!currentUser(context)) {
      return new Response(JSON.stringify({ error: 'Oturum gerekli.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const response = await next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (path.startsWith('/panel') || path.startsWith('/api/admin')) {
    response.headers.set('Cache-Control', 'no-store');
  }

  if (path.startsWith('/_astro/')) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (!path.startsWith('/media/') && !path.startsWith('/panel') && !path.startsWith('/api/')) {
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }

  if (import.meta.env.PROD) {
    response.headers.set(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:",
        "img-src 'self' data: blob:",
        "media-src 'self'",
        "frame-src https://maps.google.com https://www.google.com",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
      ].join('; '),
    );
    const isHttps =
      context.url.protocol === 'https:' || context.request.headers.get('x-forwarded-proto') === 'https';
    if (isHttps) {
      response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  }

  return response;
});
