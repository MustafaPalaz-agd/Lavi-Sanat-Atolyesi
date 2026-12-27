import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { hashPassword, slugify } from './crypto';
import { SEED_ARTWORKS, SEED_EXHIBITIONS, SEED_SETTINGS } from './seed-data';

const DATA_DIR = resolve(process.cwd(), 'data');
export const UPLOAD_DIR = join(DATA_DIR, 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(join(DATA_DIR, 'lavi.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    csrf TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS artworks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    series TEXT,
    year INTEGER,
    technique TEXT,
    dimensions TEXT,
    category TEXT,
    price INTEGER,
    status TEXT NOT NULL DEFAULT 'available',
    description TEXT,
    cover TEXT,
    cover_w INTEGER,
    cover_h INTEGER,
    alt TEXT,
    credit TEXT NOT NULL DEFAULT 'artist',
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS artwork_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    artwork_id INTEGER NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
    cover TEXT NOT NULL,
    cover_w INTEGER,
    cover_h INTEGER,
    alt TEXT,
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS exhibitions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    year INTEGER,
    venue TEXT,
    city TEXT,
    type TEXT NOT NULL DEFAULT 'group',
    description TEXT,
    cover TEXT,
    cover_w INTEGER,
    cover_h INTEGER,
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exhibition_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exhibition_id INTEGER NOT NULL REFERENCES exhibitions(id) ON DELETE CASCADE,
    cover TEXT NOT NULL,
    cover_w INTEGER,
    cover_h INTEGER,
    alt TEXT,
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT,
    description TEXT,
    starts_at TEXT,
    ends_at TEXT,
    place TEXT,
    cover TEXT,
    cover_w INTEGER,
    cover_h INTEGER,
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT,
    body TEXT,
    cover TEXT,
    cover_w INTEGER,
    cover_h INTEGER,
    published_at TEXT,
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    subject TEXT,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    base TEXT NOT NULL UNIQUE,
    width INTEGER,
    height INTEGER,
    bytes INTEGER,
    alt TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_artworks_published ON artworks(published, position);
  CREATE INDEX IF NOT EXISTS idx_exhibitions_year ON exhibitions(year DESC);
  CREATE INDEX IF NOT EXISTS idx_messages_read ON messages(is_read);
`);

// Eski veritabanları için: eser kredisi (Arzu Tüybek / öğrenci / karma)
const artworkColumns = db.prepare('PRAGMA table_info(artworks)').all() as { name: string }[];
if (!artworkColumns.some((column) => column.name === 'credit')) {
  db.exec("ALTER TABLE artworks ADD COLUMN credit TEXT NOT NULL DEFAULT 'artist'");
}

export function all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T[] {
  return db.prepare(sql).all(...(params as never[])) as T[];
}

export function get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T | undefined {
  return db.prepare(sql).get(...(params as never[])) as T | undefined;
}

export function run(sql: string, ...params: unknown[]) {
  return db.prepare(sql).run(...(params as never[]));
}

let settingsCache: Record<string, string> | null = null;

export function getSettings(): Record<string, string> {
  if (settingsCache) return settingsCache;
  const rows = all<{ key: string; value: string }>('SELECT key, value FROM settings');
  settingsCache = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return settingsCache;
}

export function getSetting(key: string, fallback = ''): string {
  return getSettings()[key] ?? fallback;
}

export function setSettings(values: Record<string, string>) {
  const statement = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  for (const [key, value] of Object.entries(values)) {
    statement.run(key, value);
  }
  settingsCache = null;
}

function env(key: string, fallback = ''): string {
  const fromProcess = typeof process !== 'undefined' ? process.env[key] : undefined;
  if (fromProcess) return fromProcess;
  try {
    const meta = (import.meta as unknown as { env?: Record<string, string> }).env;
    if (meta && meta[key]) return meta[key];
  } catch {
    /* script ortamında import.meta.env yok */
  }
  return fallback;
}

function seed() {
  const settingsCount = get<{ n: number }>('SELECT COUNT(*) AS n FROM settings')?.n ?? 0;
  if (settingsCount === 0) {
    const statement = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(SEED_SETTINGS)) statement.run(key, value);
  }

  const userCount = get<{ n: number }>('SELECT COUNT(*) AS n FROM users')?.n ?? 0;
  const createAdmin = () => {
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      env('ADMIN_NAME', 'Yönetici'),
      env('ADMIN_EMAIL', 'admin@lavi.local').toLowerCase(),
      hashPassword(env('ADMIN_PASSWORD', 'Lavi2026!')),
      'owner',
    );
  };

  // seed_version yoksa: ilk kurulum. Örnek eser ve sergiler YALNIZCA bu ilk açılışta yazılır.
  // Sonradan panelden silinen kayıtlar bir daha geri gelmez.
  const firstRun = !get<{ value: string }>("SELECT value FROM settings WHERE key = 'seed_version'");

  if (firstRun) {
    if (userCount === 0) createAdmin();

    const artworkCount = get<{ n: number }>('SELECT COUNT(*) AS n FROM artworks')?.n ?? 0;
    if (artworkCount === 0) {
      const statement = db.prepare(`
        INSERT INTO artworks
          (slug, title, series, year, technique, dimensions, category, price, status, featured, published, position)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `);
      for (const artwork of SEED_ARTWORKS) {
        statement.run(
          artwork.slug,
          artwork.title,
          artwork.series,
          artwork.year,
          artwork.technique,
          artwork.dimensions,
          artwork.category,
          artwork.price,
          artwork.status,
          artwork.featured ?? 0,
          artwork.position,
        );
      }
    }

    const exhibitionCount = get<{ n: number }>('SELECT COUNT(*) AS n FROM exhibitions')?.n ?? 0;
    if (exhibitionCount === 0) {
      const statement = db.prepare(`
        INSERT INTO exhibitions (slug, title, year, venue, city, type, published)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `);
      const used = new Set<string>();
      for (const item of SEED_EXHIBITIONS) {
        const root = `${item.year}-${slugify(item.title)}`;
        let slug = root;
        let i = 2;
        while (used.has(slug)) slug = `${root}-${i++}`;
        used.add(slug);
        statement.run(slug, item.title, item.year, item.venue, item.city, item.type);
      }
    }

    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_version', '1')").run();
  } else if (userCount === 0) {
    // Yönetici hesabı yanlışlıkla tamamen silindiyse panel kilitli kalmasın
    createAdmin();
  }
}

seed();

export function clearSettingsCache() {
  settingsCache = null;
}
