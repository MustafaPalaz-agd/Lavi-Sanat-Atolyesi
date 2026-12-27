import type { APIRoute } from 'astro';
import { assertCsrf, currentUser, type PanelUser } from '../../../lib/auth';
import { all, get, run, setSettings } from '../../../lib/db';
import { deleteImage, saveImage, type UploadResult } from '../../../lib/media';
import { hashPassword, slugify } from '../../../lib/crypto';

interface Ctx {
  request: Request;
  cookies: Parameters<typeof currentUser>[0]['cookies'];
  redirect: (path: string, status?: number) => Response;
}

function fileFrom(form: FormData, key: string): File | null {
  const value = form.get(key);
  if (value && typeof value === 'object' && 'arrayBuffer' in value && 'size' in value) {
    return value as File;
  }
  return null;
}

function uniqueSlug(table: string, base: string, id?: number): string {
  let slug = base;
  let i = 2;
  for (;;) {
    const row = get<{ id: number }>(`SELECT id FROM ${table} WHERE slug = ?`, slug);
    if (!row || (id && row.id === id)) return slug;
    slug = `${base}-${i}`;
    i += 1;
    if (i > 200) return `${base}-${Date.now()}`;
  }
}

function int(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? '').replace(/[^\d]/g, '');
  if (!raw) return null;
  const number = Number(raw);
  return Number.isFinite(number) ? number : null;
}

function text(form: FormData, key: string, max = 400): string {
  return String(form.get(key) ?? '').trim().slice(0, max);
}

async function resolveCover(
  form: FormData,
  current: string | null,
  currentW: number | null,
  currentH: number | null,
): Promise<UploadResult | { base: string; width: number | null; height: number | null } | null> {
  const file = fileFrom(form, 'cover_file');
  if (file && file.size > 0) {
    const saved = await saveImage(file);
    if (!saved) throw new Error('Görsel işlenemedi.');
    deleteImage(current);
    return saved;
  }
  if (form.get('remove_cover')) {
    deleteImage(current);
    return null;
  }
  if (current) return { base: current, width: currentW, height: currentH };
  return null;
}

function fields(form: FormData) {
  return {
    title: text(form, 'title', 160),
    summary: text(form, 'summary', 400),
    description: text(form, 'description', 8000),
    alt: text(form, 'alt', 200),
    published: form.get('published') ? 1 : 0,
    featured: form.get('featured') ? 1 : 0,
    position: int(form.get('position')) ?? 0,
  };
}

async function saveArtwork(ctx: Ctx, form: FormData, user: PanelUser) {
  const f = fields(form);
  if (!f.title) return ctx.redirect('/panel/eserler?hata=eksik', 303);

  const id = Number(text(form, 'id')) || 0;
  const existing = id ? get<Record<string, unknown>>('SELECT * FROM artworks WHERE id = ?', id) : undefined;
  if (id && !existing) return ctx.redirect('/panel/eserler?hata=bulunamadi', 303);

  const cover = await resolveCover(
    form,
    (existing?.cover as string) ?? null,
    (existing?.cover_w as number) ?? null,
    (existing?.cover_h as number) ?? null,
  );

  const slug = uniqueSlug('artworks', slugify(text(form, 'slug') || f.title), id || undefined);
  const price = int(form.get('price'));
  const year = int(form.get('year'));
  const status = text(form, 'status', 20) || 'available';
  const series = text(form, 'series', 80) || null;
  const technique = text(form, 'technique', 120) || null;
  const dimensions = text(form, 'dimensions', 80) || null;
  const category = text(form, 'category', 40) || null;
  const creditRaw = text(form, 'credit', 20);
  const credit = creditRaw === 'student' || creditRaw === 'mixed' ? creditRaw : 'artist';

  if (id) {
    run(
      `UPDATE artworks SET slug=?, title=?, series=?, year=?, technique=?, dimensions=?, category=?,
       price=?, status=?, credit=?, description=?, cover=?, cover_w=?, cover_h=?, alt=?, featured=?, published=?,
       position=?, updated_at=datetime('now') WHERE id=?`,
      slug, f.title, series, year, technique, dimensions, category, price, status, credit, f.description || null,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.alt || null, f.featured,
      f.published, f.position || (existing?.position as number) || 0, id,
    );
  } else {
    run(
      `INSERT INTO artworks (slug, title, series, year, technique, dimensions, category, price, status, credit,
       description, cover, cover_w, cover_h, alt, featured, published, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      slug, f.title, series, year, technique, dimensions, category, price, status, credit, f.description || null,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.alt || null, f.featured,
      f.published, f.position,
    );
  }

  void user;
  return ctx.redirect('/panel/eserler?ok=kaydedildi', 303);
}

async function saveExhibition(ctx: Ctx, form: FormData) {
  const f = fields(form);
  if (!f.title) return ctx.redirect('/panel/sergiler?hata=eksik', 303);

  const id = Number(text(form, 'id')) || 0;
  const existing = id ? get<Record<string, unknown>>('SELECT * FROM exhibitions WHERE id = ?', id) : undefined;
  if (id && !existing) return ctx.redirect('/panel/sergiler?hata=bulunamadi', 303);

  const cover = await resolveCover(
    form,
    (existing?.cover as string) ?? null,
    (existing?.cover_w as number) ?? null,
    (existing?.cover_h as number) ?? null,
  );

  const slug = uniqueSlug('exhibitions', slugify(text(form, 'slug') || `${int(form.get('year')) ?? ''} ${f.title}`), id || undefined);
  const year = int(form.get('year'));
  const venue = text(form, 'venue', 200) || null;
  const city = text(form, 'city', 80) || null;
  const type = text(form, 'type', 20) || 'group';

  if (id) {
    run(
      `UPDATE exhibitions SET slug=?, title=?, year=?, venue=?, city=?, type=?, description=?,
       cover=?, cover_w=?, cover_h=?, published=? WHERE id=?`,
      slug, f.title, year, venue, city, type, f.description || null,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.published, id,
    );
  } else {
    run(
      `INSERT INTO exhibitions (slug, title, year, venue, city, type, description, cover, cover_w, cover_h, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      slug, f.title, year, venue, city, type, f.description || null,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.published,
    );
  }

  return ctx.redirect('/panel/sergiler?ok=kaydedildi', 303);
}

async function saveEvent(ctx: Ctx, form: FormData) {
  const f = fields(form);
  if (!f.title) return ctx.redirect('/panel/etkinlikler?hata=eksik', 303);

  const id = Number(text(form, 'id')) || 0;
  const existing = id ? get<Record<string, unknown>>('SELECT * FROM events WHERE id = ?', id) : undefined;
  if (id && !existing) return ctx.redirect('/panel/etkinlikler?hata=bulunamadi', 303);

  const cover = await resolveCover(
    form,
    (existing?.cover as string) ?? null,
    (existing?.cover_w as number) ?? null,
    (existing?.cover_h as number) ?? null,
  );

  const slug = uniqueSlug('events', slugify(text(form, 'slug') || f.title), id || undefined);
  const starts = text(form, 'starts_at', 40) || null;
  const ends = text(form, 'ends_at', 40) || null;
  const place = text(form, 'place', 200) || null;

  if (id) {
    run(
      `UPDATE events SET slug=?, title=?, summary=?, description=?, starts_at=?, ends_at=?, place=?,
       cover=?, cover_w=?, cover_h=?, published=? WHERE id=?`,
      slug, f.title, f.summary || null, f.description || null, starts, ends, place,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.published, id,
    );
  } else {
    run(
      `INSERT INTO events (slug, title, summary, description, starts_at, ends_at, place, cover, cover_w, cover_h, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      slug, f.title, f.summary || null, f.description || null, starts, ends, place,
      cover?.base ?? null, cover?.width ?? null, cover?.height ?? null, f.published,
    );
  }

  return ctx.redirect('/panel/etkinlikler?ok=kaydedildi', 303);
}

async function savePost(ctx: Ctx, form: FormData) {
  const f = fields(form);
  if (!f.title) return ctx.redirect('/panel/yazilar?hata=eksik', 303);

  const id = Number(text(form, 'id')) || 0;
  const existing = id ? get<Record<string, unknown>>('SELECT * FROM posts WHERE id = ?', id) : undefined;
  if (id && !existing) return ctx.redirect('/panel/yazilar?hata=bulunamadi', 303);

  const cover = await resolveCover(
    form,
    (existing?.cover as string) ?? null,
    (existing?.cover_w as number) ?? null,
    (existing?.cover_h as number) ?? null,
  );

  const slug = uniqueSlug('posts', slugify(text(form, 'slug') || f.title), id || undefined);
  const publishedAt = text(form, 'published_at', 20) || null;
  const body = text(form, 'body', 40000);

  if (id) {
    run(
      `UPDATE posts SET slug=?, title=?, summary=?, body=?, cover=?, cover_w=?, cover_h=?,
       published_at=?, published=? WHERE id=?`,
      slug, f.title, f.summary || null, body || null, cover?.base ?? null, cover?.width ?? null,
      cover?.height ?? null, publishedAt, f.published, id,
    );
  } else {
    run(
      `INSERT INTO posts (slug, title, summary, body, cover, cover_w, cover_h, published_at, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      slug, f.title, f.summary || null, body || null, cover?.base ?? null, cover?.width ?? null,
      cover?.height ?? null, publishedAt, f.published,
    );
  }

  return ctx.redirect('/panel/yazilar?ok=kaydedildi', 303);
}

const SETTING_KEYS = [
  'studio_name', 'tagline', 'hero_intro', 'about_short', 'about_long', 'address', 'address_line',
  'address_region', 'email', 'phone', 'phone_raw', 'whatsapp', 'instagram', 'hours_note', 'visit_note',
  'price_note', 'artist_name', 'artist_bio', 'artist_statement', 'artist_bio_personal',
  'artist_bio_source', 'home_note', 'map_note', 'footer_note', 'site_url',
];

async function saveSettings(ctx: Ctx, form: FormData, user: PanelUser) {
  if (user.role !== 'owner') return ctx.redirect('/panel?hata=islem', 303);
  const values: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    if (form.has(key)) values[key] = text(form, key, 12000);
  }
  values.show_prices = form.get('show_prices') ? '1' : '0';
  values.hours_json = text(form, 'hours_json', 2000) || '[]';

  for (const key of ['hero_image', 'atelier_image', 'atelier_1', 'atelier_2', 'atelier_3', 'artist_image']) {
    const existing = text(form, `current_${key}`, 200);
    const file = fileFrom(form, `${key}_file`);
    const removing = Boolean(form.get(`remove_${key}`));
    const replacing = Boolean(file && file.size > 0);
    if (removing) {
      deleteImage(existing);
      values[key] = '';
    } else if (replacing) {
      const saved = await saveImage(file as File);
      if (!saved) return ctx.redirect('/panel/ayarlar?hata=gorsel', 303);
      deleteImage(existing);
      values[key] = saved.base;
    }
    if (key === 'atelier_1' && (removing || replacing)) {
      // Eski tek görsel alanı (atelier_image) kare 1'e taşındığında yanlış referans kalmasın
      values.atelier_image = '';
    }
  }

  setSettings(values);
  return ctx.redirect('/panel/ayarlar?ok=ayarlar', 303);
}

function handleMessage(ctx: Ctx, form: FormData) {
  const id = Number(text(form, 'id'));
  const action = text(form, 'action', 20);
  if (!id) return ctx.redirect('/panel/mesajlar?hata=bulunamadi', 303);
  if (action === 'delete') {
    run('DELETE FROM messages WHERE id = ?', id);
    return ctx.redirect('/panel/mesajlar?ok=silindi', 303);
  }
  run('UPDATE messages SET is_read = ? WHERE id = ?', action === 'read' ? 1 : 0, id);
  return ctx.redirect('/panel/mesajlar?ok=okundu', 303);
}

function handleUser(ctx: Ctx, form: FormData, actor: PanelUser) {
  if (actor.role !== 'owner') return ctx.redirect('/panel/kullanicilar?hata=islem', 303);

  const action = text(form, 'action', 20);
  const id = Number(text(form, 'id')) || 0;
  const name = text(form, 'name', 80);
  const email = text(form, 'email', 160).toLowerCase();
  const role = text(form, 'role', 20) === 'editor' ? 'editor' : 'owner';
  const password = text(form, 'password', 200);

  if (action === 'delete') {
    if (id === actor.id) return ctx.redirect('/panel/kullanicilar?hata=islem', 303);
    const owners = all<{ id: number }>(`SELECT id FROM users WHERE role = 'owner'`);
    const target = get<{ role: string }>('SELECT role FROM users WHERE id = ?', id);
    if (target?.role === 'owner' && owners.length <= 1) {
      return ctx.redirect('/panel/kullanicilar?hata=son-kullanici', 303);
    }
    run('DELETE FROM users WHERE id = ?', id);
    return ctx.redirect('/panel/kullanicilar?ok=silindi', 303);
  }

  if (!name || !email) return ctx.redirect('/panel/kullanicilar?hata=kullanici', 303);

  if (id) {
    if (password) {
      if (password.length < 8) return ctx.redirect('/panel/kullanicilar?hata=parola', 303);
      run('UPDATE users SET name = ?, email = ?, role = ?, password_hash = ? WHERE id = ?', name, email, role, hashPassword(password), id);
    } else {
      run('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', name, email, role, id);
    }
    return ctx.redirect('/panel/kullanicilar?ok=kullanici', 303);
  }

  if (password.length < 8) return ctx.redirect('/panel/kullanicilar?hata=parola', 303);
  try {
    run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', name, email, hashPassword(password), role);
  } catch {
    return ctx.redirect('/panel/kullanicilar?hata=kullanici', 303);
  }
  return ctx.redirect('/panel/kullanicilar?ok=kullanici', 303);
}

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const user = currentUser({ cookies });
  if (!user) return redirect('/panel/giris', 303);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirect('/panel?hata=islem', 303);
  }

  if (!assertCsrf({ cookies }, text(form, '_csrf', 100))) {
    return redirect('/panel?hata=csrf', 303);
  }

  const entity = text(form, 'entity', 40);
  const action = text(form, 'action', 20);
  const ctx: Ctx = { request, cookies, redirect: redirect as Ctx['redirect'] };

  try {
    if (entity === 'message') return handleMessage(ctx, form);
    if (entity === 'user') return handleUser(ctx, form, user);
    if (entity === 'settings') return await saveSettings(ctx, form, user);
    if (entity === 'artwork') {
      if (action === 'delete') {
        const id = Number(text(form, 'id'));
        const row = get<{ cover: string | null }>('SELECT cover FROM artworks WHERE id = ?', id);
        run('DELETE FROM artworks WHERE id = ?', id);
        deleteImage(row?.cover);
        return redirect('/panel/eserler?ok=silindi', 303);
      }
      return await saveArtwork(ctx, form, user);
    }
    if (entity === 'exhibition') {
      if (action === 'delete') {
        const id = Number(text(form, 'id'));
        const row = get<{ cover: string | null }>('SELECT cover FROM exhibitions WHERE id = ?', id);
        run('DELETE FROM exhibitions WHERE id = ?', id);
        deleteImage(row?.cover);
        return redirect('/panel/sergiler?ok=silindi', 303);
      }
      return await saveExhibition(ctx, form);
    }
    if (entity === 'event') {
      if (action === 'delete') {
        const id = Number(text(form, 'id'));
        run('DELETE FROM events WHERE id = ?', id);
        return redirect('/panel/etkinlikler?ok=silindi', 303);
      }
      return await saveEvent(ctx, form);
    }
    if (entity === 'post') {
      if (action === 'delete') {
        const id = Number(text(form, 'id'));
        run('DELETE FROM posts WHERE id = ?', id);
        return redirect('/panel/yazilar?ok=silindi', 303);
      }
      return await savePost(ctx, form);
    }
    return redirect('/panel?hata=islem', 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('Görsel') || message.includes('MB') || message.includes('görsel')) {
      return redirect('/panel?hata=gorsel', 303);
    }
    console.error('[panel]', error);
    return redirect('/panel?hata=islem', 303);
  }
};
