/**
 * İkinci yönetici hesabını oluşturur veya günceller.
 * Bilgiler .env içindeki ARZU_NAME / ARZU_EMAIL / ARZU_PASSWORD alanlarından okunur.
 *
 *   npm run user:add
 */
import { get, run } from '../src/lib/db';
import { hashPassword } from '../src/lib/crypto';

function env(key: string): string {
  return (process.env[key] || '').trim();
}

const name = env('ARZU_NAME') || 'Arzu Tüybek';
const email = (env('ARZU_EMAIL') || '').toLowerCase();
const password = env('ARZU_PASSWORD');

if (!email || !password) {
  console.error('.env içinde ARZU_EMAIL ve ARZU_PASSWORD tanımlı olmalı.');
  process.exit(1);
}

if (password.length < 8) {
  console.error('Parola en az 8 karakter olmalı.');
  process.exit(1);
}

const existing = get<{ id: number }>('SELECT id FROM users WHERE lower(email) = lower(?)', email);

if (existing) {
  run('UPDATE users SET name = ?, role = ?, password_hash = ? WHERE id = ?', name, 'owner', hashPassword(password), existing.id);
  console.log(`Güncellendi: ${email} (tam yetki)`);
} else {
  run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', name, email, hashPassword(password), 'owner');
  console.log(`Eklendi: ${email} (tam yetki)`);
}

console.log('Parolayı panel > Kullanıcılar bölümünden değiştirebilirsiniz.');
