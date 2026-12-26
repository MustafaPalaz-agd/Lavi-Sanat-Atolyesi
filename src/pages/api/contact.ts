import type { APIRoute } from 'astro';
import { z } from 'zod';
import { run } from '../../lib/db';
import { clientIp, rateLimit } from '../../lib/rate-limit';

const messageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().max(160).pipe(z.email()),
  phone: z.string().trim().max(32).optional().default(''),
  subject: z.string().trim().max(80).optional().default('Genel bilgi'),
  message: z.string().trim().min(10).max(3000),
});

export const POST: APIRoute = async ({ request, redirect }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirect('/iletisim?hata=form', 303);
  }

  // bot tuzağı: doldurulursa sessizce başarılı görün
  if (String(form.get('website') ?? '').trim()) {
    return redirect('/iletisim?gonderildi=1#form', 303);
  }

  const ip = clientIp(request);
  const limit = rateLimit(`contact:${ip}`, 4, 10 * 60 * 1000);
  if (!limit.ok) return redirect('/iletisim?hata=limit#form', 303);

  const parsed = messageSchema.safeParse({
    name: form.get('name'),
    email: form.get('email'),
    phone: form.get('phone') ?? '',
    subject: form.get('subject') ?? 'Genel bilgi',
    message: form.get('message'),
  });

  if (!parsed.success) {
    return redirect('/iletisim?hata=form#form', 303);
  }

  try {
    run(
      `INSERT INTO messages (name, email, phone, subject, body)
       VALUES (?, ?, ?, ?, ?)`,
      parsed.data.name,
      parsed.data.email.toLowerCase(),
      parsed.data.phone,
      parsed.data.subject,
      parsed.data.message,
    );
  } catch {
    return redirect('/iletisim?hata=server#form', 303);
  }

  return redirect('/iletisim?gonderildi=1#form', 303);
};
