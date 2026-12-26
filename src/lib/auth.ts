import type { AstroCookies } from 'astro';
import { all, get, run } from './db';
import { newToken, verifyPassword } from './crypto';

export const SESSION_COOKIE = 'lavi_session';
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export interface PanelUser {
  id: number;
  name: string;
  email: string;
  role: 'owner' | 'editor';
}

interface CookieCtx {
  cookies: AstroCookies;
}

interface SessionRow {
  token: string;
  csrf: string;
  user_id: number;
  name: string;
  email: string;
  role: string;
}

function findSession(token: string): SessionRow | undefined {
  return get<SessionRow>(
    `SELECT s.token, s.csrf, s.user_id, u.name, u.email, u.role
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ?`,
    token,
    Date.now(),
  );
}

export function currentUser(ctx: CookieCtx): PanelUser | null {
  const token = ctx.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = findSession(token);
  if (!row) return null;
  return { id: row.user_id, name: row.name, email: row.email, role: row.role === 'editor' ? 'editor' : 'owner' };
}

export function currentSession(ctx: CookieCtx): { token: string; csrf: string } | null {
  const token = ctx.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = findSession(token);
  return row ? { token: row.token, csrf: row.csrf } : null;
}

export function csrfToken(ctx: CookieCtx): string {
  return currentSession(ctx)?.csrf ?? '';
}

export function login(
  ctx: CookieCtx,
  email: string,
  password: string,
  secure: boolean,
): { user: PanelUser } | { error: string } {
  const user = get<{ id: number; name: string; email: string; role: string; password_hash: string }>(
    'SELECT id, name, email, role, password_hash FROM users WHERE lower(email) = lower(?)',
    email.trim(),
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: 'E-posta veya parola hatalı.' };
  }

  run('DELETE FROM sessions WHERE expires_at < ?', Date.now());

  const token = newToken(32);
  const csrf = newToken(24);
  const expires = Date.now() + SESSION_MS;
  run('INSERT INTO sessions (token, user_id, csrf, expires_at) VALUES (?, ?, ?, ?)', token, user.id, csrf, expires);

  ctx.cookies.set(SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });

  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role === 'editor' ? 'editor' : 'owner' },
  };
}

export function logout(ctx: CookieCtx) {
  const token = ctx.cookies.get(SESSION_COOKIE)?.value;
  if (token) run('DELETE FROM sessions WHERE token = ?', token);
  ctx.cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function assertCsrf(ctx: CookieCtx, submitted: string | null | undefined): boolean {
  const session = currentSession(ctx);
  if (!session || !submitted) return false;
  if (submitted.length !== session.csrf.length) return false;
  let diff = 0;
  for (let i = 0; i < submitted.length; i += 1) {
    diff |= submitted.charCodeAt(i) ^ session.csrf.charCodeAt(i);
  }
  return diff === 0;
}

export function userCount(): number {
  return all<{ id: number }>('SELECT id FROM users').length;
}
