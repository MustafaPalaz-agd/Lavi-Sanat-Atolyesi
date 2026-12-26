import type { APIRoute } from 'astro';
import { login } from '../../../lib/auth';
import { clientIp, rateLimit } from '../../../lib/rate-limit';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const ip = clientIp(request);
  const limit = rateLimit(`login:${ip}`, 6, 10 * 60 * 1000);
  if (!limit.ok) {
    return redirect('/panel/giris?hata=limit', 303);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirect('/panel/giris?hata=eksik', 303);
  }

  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const requestedNext = String(form.get('next') ?? '/panel');
  const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/panel';

  if (!email || !password) {
    return redirect('/panel/giris?hata=eksik', 303);
  }

  const originHeader = request.headers.get('origin') || '';
  const secure =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https' ||
    originHeader.startsWith('https://');
  const result = login({ cookies }, email, password, secure);

  if ('error' in result) {
    return redirect('/panel/giris?hata=giris', 303);
  }

  return redirect(next, 303);
};
