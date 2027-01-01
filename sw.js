// Snow battle: guarda todos os ficheiros para jogar sem ligação.
// Se a memória do Safari falhar, vai sempre buscar à Internet em vez de dar erro.
const CACHE = 'snow-app-2', BUILD = '1.3.2';
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('tempo')), ms))]);
const get = async u => { const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw Error(u); return r; };
// cópia limpa: sem dados da resposta original que confundem o Safari
const clean = async r => new Response(await r.blob(), { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
async function pull() {
  const vr = await get('version.json'), txt = await vr.text(), v = JSON.parse(txt), c = await caches.open(CACHE);
  try { const o = await c.match('version.json'); if (o && (await o.json()).version === v.version && await c.match('game.js')) return; } catch { }
  const all = []; for (const f of v.files) all.push([f, await clean(await get(f))]);
  for (const [f, r] of all) await c.put(f, r); await c.put('version.json', new Response(txt, { headers: { 'Content-Type': 'application/json' } }));
}
self.addEventListener('install', e => e.waitUntil(pull().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { try { for (const k of await caches.keys()) if (k.startsWith('snow-app') && k !== CACHE) await caches.delete(k); } catch { } await self.clients.claim(); })()));
const AVISO = '<!DOCTYPE html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Snow battle</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;text-align:center;background:#1d4f94;color:#fff;font:600 19px system-ui;padding:24px"><p>Não foi possível abrir o jogo. Verifica a ligação e tenta outra vez.</p><a href="./" style="background:#d2304a;color:#fff;padding:15px;border-radius:18px;text-decoration:none">Tentar outra vez</a>';
async function answer(req, nav) {
  try { const hit = await limit((async () => { const c = await caches.open(CACHE), r = await c.match(nav ? 'index.html' : req, { ignoreSearch: true }); return r && nav ? clean(r) : r; })(), 2500); if (hit) return hit; } catch { }
  try { return nav ? await clean(await get('index.html')) : await fetch(req); } catch { return nav ? new Response(AVISO, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : Response.error(); }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('t') || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith(answer(e.request, e.request.mode === 'navigate'));
});
