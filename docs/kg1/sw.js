/* أوراق إيلين — offline service worker (v5)
   النطاق: مجلد التطبيق نفسه (/egx-chart-live/kg1/).
   كل حاجة (الصفحة + الورق المضمّن جواها base64) بتتخزن على الجهاز أول مرة. */
const VERSION = 'kg1-v5-1';
const BASE = new URL('./', self.location.href).href;
const SHELL = [BASE, BASE + 'index.html', BASE + 'manifest.json',
               BASE + 'icon-192.png', BASE + 'icon-512.png', BASE + 'icon-maskable-512.png'];
const INDEX = BASE + 'index.html';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    for (const u of SHELL) {
      try { await c.add(new Request(u, { cache: 'reload' })); } catch (err) { /* مش حرج */ }
    }
    try { await self.skipWaiting(); } catch (err) {}
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    try { await self.clients.claim(); } catch (err) {}
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) { c.put(INDEX, fresh.clone()).catch(() => {}); return fresh; }
      } catch (err) { /* أوفلاين — نروح للكاش */ }
      const hit = await c.match(INDEX) || await c.match(BASE);
      if (hit) return hit;
      return new Response(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><body style="font-family:Tahoma;padding:24px">' +
        '<h2>محتاج نت أول مرة</h2><p>افتح اللينك مرة واحدة والشبكة شغالة، وبعد كده يشتغل أوفلاين.</p></body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok && r.type === 'basic') c.put(req, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
