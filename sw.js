// Snow battle: guarda todos os ficheiros para jogar sem ligação
const CACHE = 'snow-app', BUILD = '1.3.0';
async function pull() {
  const t = Date.now(), get = async u => { const r = await fetch(u + '?t=' + t, { cache: 'no-store' }); if (!r.ok) throw Error(u); return r; };
  const vr = await get('version.json'), v = await vr.clone().json(), all = await Promise.all(v.files.map(async f => [f, await get(f)]));
  const c = await caches.open(CACHE); for (const [f, r] of all) await c.put(f, r); await c.put('./', (await c.match('index.html')).clone()); await c.put('version.json', vr);
}
self.addEventListener('install', e => e.waitUntil(pull().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('t')) return;
  e.respondWith((async () => { const c = await caches.open(CACHE), hit = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }); return hit || fetch(e.request); })());
});
