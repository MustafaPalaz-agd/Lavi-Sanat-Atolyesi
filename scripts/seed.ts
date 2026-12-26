/**
 * Veritabanı durumunu gösterir. İlk çalıştırmada tablolar ve açılış verisi
 * otomatik oluşturulur (src/lib/db.ts).
 *
 * Sıfırdan başlamak için:  data/lavi.db dosyasını silip bu komutu tekrar çalıştırın.
 */
import { db, all } from '../src/lib/db';

const count = (table: string) => {
  const row = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number };
  return row.n;
};

console.log('LAVİ veritabanı');
console.log('----------------');
for (const table of ['artworks', 'exhibitions', 'events', 'posts', 'messages', 'users', 'media']) {
  console.log(`${table.padEnd(14)} ${count(table)}`);
}
console.log('\nKullanıcılar:');
for (const user of all<{ id: number; name: string; email: string; role: string }>(
  'SELECT id, name, email, role FROM users',
)) {
  console.log(`  ${user.email}  (${user.role === 'owner' ? 'tam yetki' : 'editör'})`);
}
console.log('\nPanel: /panel');
