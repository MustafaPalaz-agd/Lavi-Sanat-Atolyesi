import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:4321';
const OUT = join(process.cwd(), '_qa');
const errors = [];
const log = (msg) => console.log('•', msg);

// test görseli
await sharp({
  create: { width: 1200, height: 1500, channels: 3, background: { r: 120, g: 140, b: 155 } },
})
  .composite([
    {
      input: Buffer.from(
        `<svg width="1200" height="1500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f4858"/><stop offset="0.5" stop-color="#b0c4c8"/><stop offset="1" stop-color="#e8ddc8"/></linearGradient></defs><rect width="1200" height="1500" fill="url(#g)"/><circle cx="600" cy="700" r="260" fill="#f4efe3" opacity="0.55"/></svg>`,
      ),
    },
  ])
  .jpeg({ quality: 88 })
  .toFile(join(OUT, 'test-art.jpg'));


const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

/* ---------- ana sayfa + randevu diyaloğu ---------- */
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.click('[data-open-dialog="randevu"]');
await page.waitForTimeout(500);
const dialogOpen = await page.evaluate(() => document.querySelector('#randevu')?.hasAttribute('open'));
log(`randevu diyaloğu: ${dialogOpen ? 'açıldı' : 'AÇILMADI'}`);
await page.screenshot({ path: join(OUT, 'e2e-randevu.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

/* ---------- animasyon sonrası görünürlük ---------- */
const hidden = await page.evaluate(() => {
  return Array.from(document.querySelectorAll('[data-reveal], [data-hero-item]')).filter((el) => {
    const cs = getComputedStyle(el);
    return Number(cs.opacity) < 0.9;
  }).length;
});
log(`animasyon sonrası görünmeyen öğe: ${hidden}`);

/* ---------- filtre + lightbox (galeri doluysa) ---------- */
await page.goto(`${BASE}/galeri`, { waitUntil: 'networkidle' });
if (await page.locator('[data-work]').count()) {
  await page.goto(`${BASE}/galeri`, { waitUntil: 'networkidle' });
  await page.click('button[data-filter="yagli-boya"]');
  await page.waitForTimeout(300);
  const count = await page.textContent('[data-count]');
  log(`yağlı boya filtresi: ${count}`);
  const visibleItems = await page.locator('[data-work]:not([hidden])').count();
  log(`görünen eser: ${visibleItems}`);

  await page.click('button[data-filter="all"]');
  await page.waitForTimeout(300);
  await page.locator('[data-work]').first().click();
  await page.waitForTimeout(500);
  const lightbox = await page.evaluate(() => document.querySelector('[data-lightbox]')?.hasAttribute('open'));
  log(`lightbox: ${lightbox ? 'açıldı' : 'AÇILMADI'}`);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  const counter = await page.textContent('[data-lb-counter]');
  log(`lightbox sayaç (sağ ok sonrası): ${counter}`);
  await page.screenshot({ path: join(OUT, 'e2e-lightbox.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
} else {
  log('galeri boş — filtre ve lightbox testleri atlandı');
}

/* ---------- iletişim formu ---------- */
await page.goto(`${BASE}/iletisim`, { waitUntil: 'networkidle' });
await page.fill('#ad', 'Test Ziyaretçi');
await page.fill('#eposta', 'test@example.com');
await page.fill('#telefon', '05000000000');
await page.selectOption('#konu', 'Eser hakkında');
await page.fill('#mesaj', 'Bu bir otomatik test mesajıdır. Lütfen yok sayın.');
await page.click('button[type=submit]');
await page.waitForTimeout(1200);
const okText = await page.textContent('.form__status--ok').catch(() => null);
log(`form sonucu: ${okText ? 'başarılı' : 'BAŞARISIZ'}`);
await page.screenshot({ path: join(OUT, 'e2e-form.png') });

/* ---------- panel giriş ---------- */
await page.goto(`${BASE}/panel/giris`, { waitUntil: 'networkidle' });
await page.fill('#email', 'admin@lavi.local');
await page.fill('#password', 'Lavi2026!');
await page.click('button[type=submit]');
await page.waitForURL('**/panel');
log('panel girişi: tamam');

/* ---------- mesaj panelde göründü mü ---------- */
await page.goto(`${BASE}/panel/mesajlar`, { waitUntil: 'networkidle' });
const hasMessage = await page.getByText('Bu bir otomatik test mesajıdır').count();
log(`mesaj panelde: ${hasMessage > 0 ? 'var' : 'YOK'}`);
await page.screenshot({ path: join(OUT, 'e2e-mesaj.png') });

/* ---------- görsel yükleyerek yeni eser ---------- */
await page.goto(`${BASE}/panel/eserler/yeni`, { waitUntil: 'networkidle' });
await page.fill('#title', 'Test Eser');
await page.fill('#technique', 'Tuval üzerine akrilik');
await page.fill('#dimensions', '40 × 50 cm');
await page.fill('#price', '12345');
await page.setInputFiles('#cover_file', join(OUT, 'test-art.jpg'));
await page.click('button[type=submit]');
await page.waitForTimeout(2500);
const saved = await page.textContent('.flash--ok').catch(() => null);
log(`eser kaydı: ${saved ? saved.trim() : 'BAŞARISIZ'}`);

await page.goto(`${BASE}/galeri`, { waitUntil: 'networkidle' });
const artCount = await page.getByText('Test Eser').count();
log(`eser galeride: ${artCount > 0 ? 'var' : 'YOK'}`);
const imgInfo = await page.evaluate(() => {
  const imgs = Array.from(document.querySelectorAll('.gallery__item img'));
  return imgs.map((img) => ({ src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight, loaded: img.complete }));
});
log(`yüklenen görsel: ${JSON.stringify(imgInfo.slice(0, 2))}`);
await page.screenshot({ path: join(OUT, 'e2e-galeri-fotolu.png'), fullPage: false });

/* ---------- ayarlar kaydı ---------- */
await page.goto(`${BASE}/panel/ayarlar`, { waitUntil: 'networkidle' });
await page.fill('#tagline', 'Renk, tuval ve sessizlik.');
await page.click('button[type=submit]');
await page.waitForTimeout(1500);
const settingsOk = await page.textContent('.flash--ok').catch(() => null);
log(`ayarlar kaydı: ${settingsOk ? settingsOk.trim() : 'BAŞARISIZ'}`);

/* ---------- mobil menü ---------- */
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mp = await mobile.newPage();
mp.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
await mp.goto(BASE, { waitUntil: 'networkidle' });
await mp.waitForTimeout(800);
await mp.click('[data-burger]');
await mp.waitForTimeout(700);
const menuOpen = await mp.evaluate(() => document.querySelector('[data-mobile-menu]')?.hasAttribute('open'));
log(`mobil menü: ${menuOpen ? 'açıldı' : 'AÇILMADI'}`);
await mp.screenshot({ path: join(OUT, 'e2e-mobil-menu.png') });
await mp.click('a[href="/galeri"][data-menu-link]');
await mp.waitForTimeout(800);
log(`mobil menü gezinme: ${mp.url().includes('/galeri') ? 'tamam' : 'HATALI'}`);

/* ---------- hafta tablosu taşma kontrolü ---------- */
for (const path of ['/', '/atolye']) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => {
    let worst = 0;
    for (const cell of document.querySelectorAll('.week__day')) {
      worst = Math.max(worst, cell.scrollWidth - cell.clientWidth);
      const strong = cell.querySelector('strong');
      const span = cell.querySelector('span');
      if (strong) worst = Math.max(worst, strong.scrollWidth - strong.clientWidth);
      if (span) worst = Math.max(worst, span.scrollWidth - span.clientWidth);
    }
    return worst;
  });
  log(`hafta taşması ${path}: ${overflow}px ${overflow <= 1 ? '(tamam)' : '(TAŞIYOR)'}`);
}

/* ---------- yatay taşma kontrolü ---------- */
for (const path of ['/', '/galeri', '/atolye', '/sanatci']) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  const delta = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  log(`yatay taşma ${path}: ${delta}px ${delta <= 1 ? '(tamam)' : '(TAŞIYOR)'}`);
}

/* ---------- fare partikülü olmamalı ---------- */
await page.goto(BASE, { waitUntil: 'networkidle' });
const particleCount = await page.evaluate(
  () => document.querySelectorAll('.particle-canvas, .ink-blob, [data-particles]').length,
);
log(`parçacık öğesi: ${particleCount} ${particleCount === 0 ? '(tamam)' : '(VAR!)'}`);

/* ---------- WhatsApp yeşil mi ---------- */
const fabColor = await page.evaluate(() => {
  const fab = document.querySelector('.fab');
  return fab ? getComputedStyle(fab).backgroundColor : 'yok';
});
const isGreen = (c) => { const m = c.match(/rgba?\((\d+), (\d+), (\d+)/); return m ? Number(m[2]) > Number(m[1]) && Number(m[2]) > Number(m[3]) : false; };
log(`WhatsApp FAB rengi: ${fabColor} ${isGreen(fabColor) ? '(yeşil, tamam)' : '(KONTROL EDİN)'}`);

await page.goto(BASE, { waitUntil: 'networkidle' });
const waButtonColor = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('.btn--wa')).find((el) => el.offsetParent !== null);
  return btn ? getComputedStyle(btn).backgroundColor : 'yok';
});
log(`WhatsApp butonu rengi: ${waButtonColor} ${isGreen(waButtonColor) ? '(yeşil, tamam)' : '(KONTROL EDİN)'}`);

/* ---------- güvenlik başlıkları ---------- */
const homeResponse = await page.goto(BASE, { waitUntil: 'networkidle' });
const headers = homeResponse.headers();
log(
  `başlıklar: nosniff=${headers['x-content-type-options'] ?? '-'} xfo=${headers['x-frame-options'] ?? '-'} csp=${headers['content-security-policy'] ? 'var' : 'yok (dev)'}`,
);

/* ---------- 404 durumu ---------- */
const notFound = await page.request.get(`${BASE}/kesinlikle-yok-404`);
log(`404 durumu: ${notFound.status()} ${notFound.status() === 404 ? '(tamam)' : '(HATALI)'}`);

/* ---------- geçersiz iletişim formu ---------- */
await page.goto(`${BASE}/iletisim`, { waitUntil: 'networkidle' });
await page.fill('#ad', 'Geçersiz Test');
await page.fill('#eposta', 'eposta-degil');
await page.fill('#mesaj', 'Kısa bir test mesajı gönderiyorum.');
await page.click('button[type=submit]');
await page.waitForTimeout(1000);
log(`geçersiz form reddi: ${page.url().includes('hata=form') ? 'tamam' : 'KONTROL EDİN: ' + page.url()}`);

/* ---------- CSRF: tokensuz panel kaydı reddedilmeli ---------- */
await page.goto(`${BASE}/panel`, { waitUntil: 'networkidle' });
const csrfResult = await page.evaluate(async () => {
  const body = new URLSearchParams({ entity: 'message', action: 'read', id: '1' });
  const response = await fetch('/api/admin/save', { method: 'POST', body });
  return response.url;
});
log(`CSRF koruması: ${csrfResult.includes('hata=csrf') ? 'tamam' : 'KONTROL EDİN: ' + csrfResult}`);

/* ---------- bozuk görsel yüklemesi reddedilmeli ---------- */
writeFileSync(join(OUT, 'kotu.txt'), 'bu bir gorsel degil', 'utf8');
await page.goto(`${BASE}/panel/eserler/yeni`, { waitUntil: 'networkidle' });
await page.fill('#title', 'Kötü Yükleme Testi');
await page.setInputFiles('#cover_file', join(OUT, 'kotu.txt'));
await page.click('button[type=submit]');
await page.waitForTimeout(1500);
log(`bozuk görsel reddi: ${page.url().includes('hata=gorsel') ? 'tamam' : 'KONTROL EDİN: ' + page.url()}`);

/* ---------- XSS: yazı gövdesindeki script çalışmamalı ---------- */
await page.goto(`${BASE}/panel/yazilar/yeni`, { waitUntil: 'networkidle' });
await page.fill('#title', 'XSS Testi');
await page.fill('#summary', 'Güvenlik testi özeti.');
await page.fill('#body', 'Merhaba <script>window.__xss=1</script> ve <img src=x onerror="window.__xss=1"> denemesi.');
await page.click('button[type=submit]');
await page.waitForTimeout(1500);
await page.goto(`${BASE}/blog/xss-testi`, { waitUntil: 'networkidle' });
const xss = await page.evaluate(() => ({
  fired: Boolean(window.__xss),
  injectedScript: Boolean(document.querySelector('.prose script')),
  injectedImg: Boolean(document.querySelector('.prose img[onerror]')),
  shownAsText: document.querySelector('.prose')?.textContent.includes('<script>') ?? false,
}));
log(
  `XSS: fired=${xss.fired} script=${xss.injectedScript} img=${xss.injectedImg} metin=${xss.shownAsText} ${!xss.fired && !xss.injectedScript ? '(tamam)' : '(RİSK!)'}`,
);

await browser.close();

/* ---------- test verisini temizle ---------- */
const db = new DatabaseSync(join(process.cwd(), 'data', 'lavi.db'));
const testArtworks = db.prepare('SELECT id, cover FROM artworks WHERE title = ?').all('Test Eser');
for (const row of testArtworks) {
  if (row.cover) {
    const parts = String(row.cover).split('/');
    const dir = join(process.cwd(), 'data', 'uploads', parts[0], parts[1]);
    try {
      for (const file of readdirSync(dir)) {
        if (file.startsWith(`${parts[2]}-`)) unlinkSync(join(dir, file));
      }
    } catch {
      /* klasör yok */
    }
  }
}
db.prepare('DELETE FROM artworks WHERE title = ?').run('Test Eser');
db.prepare('DELETE FROM messages WHERE email = ?').run('test@example.com');
db.prepare('DELETE FROM posts WHERE title = ?').run('XSS Testi');
log('test verisi temizlendi');

console.log('\n--- KONSOL HATALARI ---');
console.log(errors.length ? errors.join('\n') : 'temiz');
