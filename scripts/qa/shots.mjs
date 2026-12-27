import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.env.BASE || 'http://localhost:4321';
const OUT = join(process.cwd(), '_qa');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });

const pages = [
  ['home', '/'],
  ['galeri', '/galeri'],
  ['sanatci', '/sanatci'],
  ['hakkimizda', '/hakkimizda'],
  ['atolye', '/atolye'],
  ['sergiler', '/sergiler'],
  ['sergi', '/sergiler/2018-renkler-konussun'],
  ['etkinlikler', '/etkinlikler'],
  ['iletisim', '/iletisim'],
  ['sss', '/sss'],
  ['yazilar', '/blog'],
  ['gizlilik', '/gizlilik'],
];

const errors = [];

for (const size of [
  { name: 'desktop', width: 1440, height: 980 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[${size.name}] console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[${size.name}] pageerror: ${err.message}`));

  for (const [name, path] of pages) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const file = join(OUT, `${name}-${size.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log('shot', file);
  }
  await context.close();
}

// panel
const panelContext = await browser.newContext({ viewport: { width: 1440, height: 980 }, reducedMotion: 'reduce' });
const panel = await panelContext.newPage();
panel.on('pageerror', (err) => errors.push(`[panel] pageerror: ${err.message}`));
await panel.goto(`${BASE}/panel/giris`, { waitUntil: 'networkidle' });
await panel.screenshot({ path: join(OUT, 'panel-login.png'), fullPage: true });
await panel.fill('#email', 'admin@lavi.local');
await panel.fill('#password', 'Lavi2026!');
await panel.click('button[type=submit]');
await panel.waitForLoadState('networkidle');
await panel.screenshot({ path: join(OUT, 'panel-dashboard.png'), fullPage: true });

await panel.goto(`${BASE}/panel/eserler`, { waitUntil: 'networkidle' });
await panel.screenshot({ path: join(OUT, 'panel-eserler.png'), fullPage: true });

await panel.goto(`${BASE}/panel/eserler/yeni`, { waitUntil: 'networkidle' });
await panel.screenshot({ path: join(OUT, 'panel-eser-yeni.png'), fullPage: true });

await panel.goto(`${BASE}/panel/ayarlar`, { waitUntil: 'networkidle' });
await panel.screenshot({ path: join(OUT, 'panel-ayarlar.png'), fullPage: true });

const mobilePanel = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const mp = await mobilePanel.newPage();
await mp.goto(`${BASE}/panel/giris`, { waitUntil: 'networkidle' });
await mp.fill('#email', 'admin@lavi.local');
await mp.fill('#password', 'Lavi2026!');
await mp.click('button[type=submit]');
await mp.waitForLoadState('networkidle');
await mp.screenshot({ path: join(OUT, 'panel-mobile.png'), fullPage: true });

await browser.close();
console.log('\n--- HATALAR ---');
console.log(errors.length ? errors.join('\n') : 'temiz');
