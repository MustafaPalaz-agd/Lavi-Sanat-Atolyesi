import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe" });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await c.newPage();
const res = [];
p.on("response", async (r) => { try { const h = r.headers(); res.push({ url: r.url().replace("http://localhost:4322", ""), type: h["content-type"]?.split(";")[0], len: Number(h["content-length"] || 0), status: r.status() }); } catch {} });
const t0 = Date.now();
await p.goto("http://localhost:4322/", { waitUntil: "load" });
const loadMs = Date.now() - t0;
await p.waitForTimeout(1500);
const perf = await p.evaluate(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const lcp = performance.getEntriesByType("largest-contentful-paint").at(-1);
  return { dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), lcp: lcp ? Math.round(lcp.startTime) : null };
});
const total = res.reduce((a, r) => a + r.len, 0);
console.log("load ms:", loadMs, "perf:", JSON.stringify(perf), "istek:", res.length, "toplam:", Math.round(total / 1024) + " KB");
for (const r of res.filter(r => r.len > 20000).sort((a, b) => b.len - a.len).slice(0, 12)) console.log(Math.round(r.len / 1024) + "KB", r.type, r.url);
// /atolye ve eski adres
const r1 = await p.request.get("http://localhost:4322/atolye", { maxRedirects: 0 });
console.log("/atolye:", r1.status());
const r2 = await p.request.get("http://localhost:4322/atelye", { maxRedirects: 0 });
console.log("/atelye:", r2.status(), r2.headers()["location"]);
const css = await p.request.get("http://localhost:4322/_astro/" + (res.find(r => r.url.includes(".css"))?.url.split("/").pop() || ""));
console.log("cache:", css.headers()["cache-control"]);
await b.close();
