// Snow, de Helder Ferreira
import * as T from './three.js';
import { FAMILY, Actor, Ariel, makeCannon, makeGift } from './chars.js';
import { LANDS, makeWorld, makeStage } from './worlds.js';
import { clamp, lerp, smooth, rng, mat, sph, ico } from './kit.js';
import * as snd from './audio.js';
const $ = s => document.querySelector(s), PI = Math.PI, wait = ms => new Promise(r => setTimeout(r, ms)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const nf = new Intl.NumberFormat('pt-PT', { useGrouping: 'always' });
const I = { back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', pause: '<path d="M9 5v14M15 5v14"/>', on: '<path d="M4 10v4h3.5L12 18V6l-4.500 4zM15.500 9a4 4 0 010 6M18 6a8 8 0 010 12"/>', off: '<path d="M4 10v4h3.5L12 18V6l-4.500 4zM16 9.500l5 5M21 9.500l-5 5"/>', info: '<path d="M12 11v6M12 7v.01"/><circle cx="12" cy="12" r="9.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

// ---------- regras ----------
const DIFF = [{ name: 'Principiante', desc: 'Ritmo calmo para começar', k: 1 }, { name: 'Avançado', desc: '+50% bolas e +50% velocidade', k: 1.5 }, { name: 'Especialista', desc: 'O dobro das bolas e da velocidade', k: 2 }];
const LEVELS = 5, LIVES = 5, HP = LIVES * 3, PTS = 10;
const rules = (d, l) => { const k = DIFF[d].k * (1 + .07 * l); return { rate: .6 * k, speed: k, time: 45 + l * 5, foes: 3 + d + (l > 2 ? 1 : 0) }; };

// ---------- memória ----------
const KEY = 'snow-dados'; let db = { char: 'lurdes', on: true, open: {}, hist: [] };
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { } };
try { navigator.storage?.persist?.().catch(() => { }); } catch { }

// ---------- motor ----------
const canvas = $('#gl'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = T.NeutralToneMapping; R.shadowMap.enabled = true; let dpr = Math.min(2, devicePixelRatio || 1);
const cam = new T.PerspectiveCamera(58, 1, .1, 320); let W = 1, H = 1, off = [0, 0];
let world, stage, mode = 'boot', G = null, land = 'floresta', lvl = 0, dif = 0, offX = 0, offY = 0;
const goal = { p: V(0, 1.6, 6), l: V(0, 1, 0), k: 99, fov: 40, ox: 0, oy: 0 }, look = V(0, 1, 0);
const wide = () => W > H;
function resize() { W = innerWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); frame(true); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
function shot(p, l, fov, ox, oy, k) { goal.p.copy(p); goal.l.copy(l); goal.fov = fov; goal.ox = ox; goal.oy = oy; goal.k = k; }
function frame(now) {
  const k = now ? 99 : 2.6, w = wide();
  if (mode === 'chars' || mode === 'splash') shot(V(0, w ? 1.5 : 1.75, w ? 6.6 : 8.9), V(.1, w ? 1.22 : 1.4, 0), 34, w ? -.235 : 0, w ? 0 : .09, k);
  if (mode === 'game' && world) { const f = w ? 46 : 58; cam.fov = f; world.cp = V(0, 3.5, 6.6); cam.position.copy(world.cp); world.layout(cam, W / H); world.setPx(H * dpr * (w ? 1.18 : .9)); shot(world.cp, V(0, 1.9, -8), f, 0, 0, k); if (G) { G.sp = w ? 1.35 : 1; placeTeam(); } }
  if (mode === 'end') shot(V(0, 1.55, w ? 6.4 : 8.6), V(.1, w ? 1.05 : 1.15, 0), 36, w ? -.235 : 0, w ? 0 : .185, k);
  if (now) { cam.position.copy(goal.p); look.copy(goal.l); cam.fov = goal.fov; offX = goal.ox; offY = goal.oy; }
  stage?.setPx(H * dpr * 1.1);
}
// ---------- partículas ----------
const dummy = new T.Object3D(), col = new T.Color();
class Dust { constructor(n, geo, m) { this.m = new T.InstancedMesh(geo, m, n); this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ l: 0, p: V(), v: V(), r: V(), w: V() })); this.i = 0; this.n = n; for (let i = 0; i < n; i++) this.m.setColorAt(i, col.set('#fff')); this.g = 9; this.hide(); }
  hide() { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < this.n; i++) { this.a[i].l = 0; this.m.setMatrixAt(i, dummy.matrix); } this.m.instanceMatrix.needsUpdate = true; }
  add(p, v, s, l, c) { const q = this.a[this.i]; q.p.copy(p); q.v.copy(v); q.s = s; q.l = q.L = l; q.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8); this.m.setColorAt(this.i, col.set(c)); this.m.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.n; }
  update(dt) { this.a.forEach((q, i) => { if (q.l <= 0) return; q.l -= dt; q.v.y -= this.g * dt; if (this.conf) { q.v.multiplyScalar(1 - dt * 1.6); q.v.x += Math.sin(q.l * 5 + i) * dt * 2; } q.p.addScaledVector(q.v, dt); dummy.position.copy(q.p); dummy.rotation.set(q.w.x * q.l, q.w.y * q.l, q.w.z * q.l); dummy.scale.setScalar(q.l > 0 ? q.s * Math.min(1, q.l / q.L * (this.conf ? 6 : 1.6)) : 0); dummy.updateMatrix(); this.m.setMatrixAt(i, dummy.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}
const dust = new Dust(260, ico(1), new T.MeshBasicMaterial({ color: '#fff' })), conf = new Dust(260, new T.PlaneGeometry(1, .6), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false })); conf.conf = true; conf.g = 3.2;
const burst = (p, n, v, s, cs = ['#ffffff', '#dcecfb', '#bcd8f2']) => { for (let i = 0; i < n; i++) dust.add(p, V((Math.random() - .5) * v, Math.random() * v * .8, (Math.random() - .5) * v), s * (.5 + Math.random() * .8), .45 + Math.random() * .4, cs[i % cs.length]); };

// ---------- personagens em palco ----------
const actors = {}, actor = id => actors[id] || (actors[id] = new Actor(id)); let ariel, yeti, ci = Math.max(0, FAMILY.findIndex(c => c.id === db.char));
const faces = {};
function portraits() { // retratos tirados aos modelos 3D
  const s = new T.Scene(); s.add(new T.HemisphereLight('#fff', '#eadfda', 2.5)); const d = new T.DirectionalLight('#fff3e0', 1.9); d.position.set(2, 4, 5); s.add(d); const c = new T.PerspectiveCamera(24, 1, .1, 30);
  R.setPixelRatio(1); R.setSize(192, 192, false);
  for (const f of FAMILY) { const a = actor(f.id); a.root.position.set(0, 0, 0); a.root.rotation.y = 0; for (let i = 0; i < 20; i++) { a.nb = 2; a.update(.05); } s.background = new T.Color(f.bg); s.add(a.root); const y = 1.5 * a.P.scale; c.position.set(.25, y, 3.3 * a.P.scale); c.lookAt(0, y - .03, 0); R.render(s, c); const k = document.createElement('canvas'); k.width = k.height = 192; k.getContext('2d').drawImage(canvas, 0, 0); faces[f.id] = k; s.remove(a.root); }
  resize();
}
const face = id => { const k = document.createElement('canvas'); k.width = k.height = 192; if (faces[id]) k.getContext('2d').drawImage(faces[id], 0, 0); return k; };
let spin = 0, shown;
function showChar(i, quiet) { ci = (i + 6) % 6; const f = FAMILY[ci]; if (shown) stage.scene.remove(shown.root); shown = actor(f.id); shown.set(quiet ? 'idle' : 'wave'); shown.hx = shown.hy = 0; spin = quiet ? 0 : -1.2; shown.wt = 1.6; shown.root.scale.setScalar(shown.P.scale); shown.root.position.set(-.16, .34, 0); stage.scene.add(shown.root); ariel.set('idle'); ariel.root.position.set(.82, .34, .35); ariel.root.rotation.y = -.35; stage.scene.add(ariel.root); if (!quiet) ariel.hop = 1; $('#cname').textContent = f.name; [...$('#chips').children].forEach((b, j) => b.setAttribute('aria-pressed', j === ci)); db.char = f.id; save(); }

// ---------- jogo ----------
const ballG = sph(18), ballM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .6, emissive: '#c9e2ff', emissiveIntensity: .35 }), rimM = new T.MeshBasicMaterial({ color: '#1c4b96', side: T.BackSide });
const mkBall = r => { const o = new T.Group(), a = new T.Mesh(ballG, ballM), b = new T.Mesh(ballG, rimM); a.castShadow = true; a.scale.setScalar(r); b.scale.setScalar(r * 1.17); o.add(a, b); return o; };
function placeTeam() { const k = G.sp; if (mode === 'end') return; G.me.root.position.set(-.68 * k, 0, 0); G.me.root.rotation.y = PI - .38; G.can.root.position.set(.24 * k, 0, -.12); ariel.root.position.set(1.02 * k, 0, .1); ariel.root.rotation.y = PI + .5; }
async function startGame(l, d, n) {
  land = l; dif = d; lvl = n; $('#load').hidden = false; go('load'); await wait(60);
  if (G) clearGame(); if (!world || world.id !== l) { world?.dispose(); world = makeWorld(l); }
  const f = FAMILY[ci], me = actor(f.id), r = rules(d, n);
  G = { f, me, can: makeCannon(f), r, hp: HP, pts: 0, hits: 0, t: r.time, foes: [], balls: [], shots: [], acc: .2, cd: 0, yt: 9 + Math.random() * 5, y: null, count: 3.2, over: false, sp: 1, streak: 0, shake: 0 };
  me.root.scale.setScalar(me.P.scale); me.set('cannon'); me.hx = me.hy = 0; ariel.set('idle'); world.scene.add(me.root, G.can.root, ariel.root, dust.m, conf.m); dust.hide(); conf.hide();
  const pool = [...FAMILY.filter(c => c.id !== f.id).map(c => c.id), ...world.locals].sort(() => Math.random() - .5); G.pool = pool;
  for (let i = 0; i < r.foes; i++) G.foes.push({ id: null, s: 'out', w: .3 + i * .55 });
  go('game'); frame(true); placeTeam(); hud(true); R.compile(world.scene, cam); await wait(60); $('#load').hidden = true; clock.getDelta();
  try { G.lock = await navigator.wakeLock?.request('screen'); } catch { }
}
function clearGame() { if (!G) return; for (const q of G.foes) if (q.a) world.scene.remove(q.a.root); if (G.y) world.scene.remove(G.y.a.root); for (const b of G.balls) world.scene.remove(b.o); for (const s of G.shots) world.scene.remove(s.o); world.scene.remove(G.me.root, G.can.root, ariel.root); G.lock?.release?.().catch(() => { }); G = null; $('#count').innerHTML = ''; $('#pops').innerHTML = ''; $('#splats').innerHTML = ''; }
const freeCover = far => { const u = new Set([...G.foes.map(q => q.c), G.y?.c]), a = world.covers.filter(c => !u.has(c) && (!far || c.z < -13)); return a[Math.floor(Math.random() * a.length)]; };
const sideOf = c => c.u > .55 ? -1 : c.u < -.55 ? 1 : Math.random() < .5 ? 1 : -1;
const spot = (c, side, e, sc = 1) => { const L = world.hw(c.z) * .93, x = clamp(c.x + side * (c.w * .62 + .35) * e, -L, L); return V(x, 0, c.z - .75 + e * .25); };
function foe(q, dt) {
  q.w -= dt; const S = world.scene;
  if (q.s === 'out') { if (q.w > 0 || G.over) return; const used = new Set(G.foes.map(k => k.id)), id = G.pool.find(k => !used.has(k)); if (!id) return; G.pool.push(G.pool.splice(G.pool.indexOf(id), 1)[0]); const c = freeCover(); if (!c) return; q.id = id; q.a = actor(id); q.a.root.scale.setScalar(q.a.P.scale * 1.22); q.c = c; q.sd = sideOf(c); q.e = 0; q.s = 'in'; q.a.set('idle'); S.add(q.a.root); q.to = Math.random() < .42 ? freeCover() : null; q.k = 0; q.stay = 4 + Math.random() * 4; }
  const a = q.a; if (!a) return;
  if (q.s === 'in') { q.e = Math.min(1, q.e + dt * 2.4); if (q.e >= 1) { q.s = 'up'; q.w = q.stay; if (q.to) a.set('walk'); } }
  if (q.s === 'up') { if (q.to) { const A = spot(q.c, q.sd, 1), B = spot(q.to, sideOf(q.to) || 1, 1); q.B ||= B; q.k = Math.min(1, q.k + dt * 1.15 / Math.max(1, A.distanceTo(q.B))); if (q.k >= 1) { q.c = q.to; q.to = q.B = null; a.set('idle'); q.sd = a.root.position.x > q.c.x ? 1 : -1; q.w = 2 + Math.random() * 2; } } else if (q.w <= 0 && a.th < 0) q.s = 'hide'; }
  if (q.s === 'hide') { q.e -= dt * 2.4; if (q.e <= 0) { S.remove(a.root); q.s = 'out'; q.w = .3 + Math.random() * .9; q.id = q.a = q.c = null; return; } }
  let p = spot(q.c, q.sd, q.e); let ty; if (q.to && q.s === 'up' && q.B) { p = p.lerp(q.B, q.k); ty = Math.atan2(q.B.x - p.x, (q.B.z - p.z) * .6 + 2.5); } else ty = Math.atan2(-p.x, -p.z);
  a.root.position.set(p.x, world.gy(p.x, p.z) - (1 - smooth(0, 1, q.e)) * 2.5, p.z); a.root.rotation.y = lerp(a.root.rotation.y, ty, Math.min(1, dt * 7)); a.hy = clamp(Math.atan2(-p.x, -p.z) - a.root.rotation.y, -1, 1); a.update(dt);
}
const hand = a => a.arms[1].localToWorld(V(0, -.5, .1));
function launch(a, gift) {
  const s = hand(a), o = gift ? makeGift() : mkBall(.3), e = V(gift ? (Math.random() - .5) * .8 : lerp(-.75, .45, Math.random()) * G.sp, gift ? .9 : 1.15, .35), D = s.distanceTo(e);
  const T0 = gift ? 4.6 / Math.sqrt(G.r.speed) : lerp(2.8, 3.8, clamp((D - 9) / 18)) / G.r.speed; o.position.copy(s); world.scene.add(o);
  G.balls.push({ o, s, e, k: 0, T: T0, h: (gift ? 2.6 : 1.1) + Math.random() * 1.3, bx: (Math.random() - .5) * 1.6, gift, tr: 0 });
}
function yetiStep(dt) {
  if (!G.y) { G.yt -= dt * (G.hp < HP ? 1.25 : .75); if (G.yt > 0 || G.over || G.t < 5) return; const c = freeCover(true); if (!c) return; yeti ||= new Actor('yeti'); yeti.set('idle'); yeti.face('base'); world.scene.add(yeti.root); G.y = { a: yeti, c, sd: sideOf(c), e: 0, s: 0, t: 0 }; snd.play('yeti'); }
  const y = G.y, a = y.a; y.t += dt; if (y.s === 0) { y.e = Math.min(1, y.e + dt * 1.6); if (y.e === 1) { y.s = 1; y.t = 0; a.set('wave'); } } else if (y.s === 1) { if (y.t > .9) { a.set('idle'); a.throwIt(); y.s = 2; y.t = 0; } } else if (y.s === 2) { if (y.t > .34 && !y.g) { y.g = 1; launch(a, true); } if (y.t > 1) { y.s = 3; y.t = 0; a.set('wave'); } } else if (y.s === 3) { if (y.t > 2.4 || G.over) y.s = 4; } else { y.e -= dt * 1.6; if (y.e <= 0) { world.scene.remove(a.root); G.y = null; G.yt = 9 + Math.random() * 7; return; } }
  const p = spot(y.c, y.sd, y.e * 1.15); a.root.position.set(p.x, world.gy(p.x, p.z) - (1 - smooth(0, 1, y.e)) * 2.9, p.z); a.root.rotation.y = Math.atan2(-p.x, -p.z); a.update(dt);
}
const sc = V(), toScr = p => { sc.copy(p).project(cam); return [(sc.x + 1) / 2 * W, (1 - sc.y) / 2 * H]; };
const ray = new T.Raycaster();
function fire(x, y) {
  if (!G || G.over || mode !== 'game' || paused || G.count > 0 || G.cd > 0) return; G.cd = .13;
  const tol = Math.min(W, H) * (dif ? .135 : .165); let best, bd = 1e9; for (const b of G.balls) { if (b.hit || b.aim) continue; const [bx, by] = toScr(b.o.position), rad = (b.gift ? .5 : .32) / cam.position.distanceTo(b.o.position) * H / (2 * Math.tan(cam.fov * PI / 360)), d = Math.hypot(bx - x, by - y) - rad; if (d < tol && d < bd) { bd = d; best = b; } }
  ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const aim = best ? best.o.position.clone() : ray.ray.at(24, V()); if (!best && aim.y < -1) { ray.ray.at((cam.position.y - .1) / -ray.ray.direction.y, aim); }
  const pv = G.can.piv, wp = pv.getWorldPosition(V()), d = aim.clone().sub(wp); G.ty = Math.atan2(-d.x, -d.z); G.tp = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.15, 1.25); pv.rotation.set(G.tp, G.ty, 0, 'YXZ'); pv.updateWorldMatrix(true, true); G.can.rec = 1; const m = pv.localToWorld(V(0, 0, -.62));
  burst(m, 9, 2.6, .07); if (best) best.aim = true; const o = mkBall(.15); o.position.copy(m); world.scene.add(o); G.shots.push({ o, a: m, b: best, e: aim, k: 0, T: clamp(m.distanceTo(aim) / 62, .07, .3) }); snd.play('shoot');
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'game') fire(e.clientX, e.clientY); else if (mode === 'chars') sw0 = [e.clientX, spin]; });
let sw0 = null; addEventListener('pointermove', e => { if (sw0) spin = sw0[1] + (e.clientX - sw0[0]) * .012; }); addEventListener('pointerup', () => sw0 = null); addEventListener('pointercancel', () => sw0 = null);
const pop = (p, t, c = '') => { const [x, y] = Array.isArray(p) ? p : toScr(p), d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = t; d.style.left = clamp(x, 40, W - 40) + 'px'; d.style.top = clamp(y, 130, H - 40) + 'px'; $('#pops').append(d); setTimeout(() => d.remove(), 800); };
function splat() { const r = Math.random, s = 130 + r() * 90; let c = ''; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * .3, d = 22 + r() * 24, q = 4 + r() * 11; c += `<circle cx="${50 + Math.cos(a) * d}" cy="${50 + Math.sin(a) * d}" r="${q}"/>`; } const e = document.createElement('div'); e.className = 'spl'; e.style.cssText = `left:${r() * (W - s)}px;top:${H * .2 + r() * H * .4}px;width:${s}px;height:${s}px`; e.innerHTML = `<svg viewBox="0 0 100 100" overflow="visible"><g fill="#b9d6f2" transform="translate(2 4)">${c}<circle cx="50" cy="50" r="29"/></g><g fill="#fff">${c}<circle cx="50" cy="50" r="29"/></g></svg>`; $('#splats').append(e); setTimeout(() => e.remove(), 1900); }
function gameStep(dt) {
  const g = G; g.cd -= dt; g.shake = Math.max(0, g.shake - dt * 3);
  if (g.count > 0) { const a = Math.ceil(g.count - .2); g.count -= dt; const b = Math.ceil(g.count - .2); if (b !== a || !$('#count').firstChild) { $('#count').innerHTML = b > 0 ? `<b>${b}</b>` : '<b class="t">Defende-te!</b>'; snd.play('click'); if (b <= 0) setTimeout(() => $('#count').innerHTML = '', 750); } }
  else if (!g.over) { g.t -= dt; g.acc += dt * g.r.rate; if (g.acc >= 1) { const r = g.foes.filter(q => q.s === 'up' && q.a.th < 0 && !q.th); if (r.length) { const q = r[Math.floor(Math.random() * r.length)]; q.a.throwIt(); q.th = .34; g.acc -= 1; } else g.acc = Math.min(g.acc, 2.5); } yetiStep(dt); if (g.t <= 0) return finish(true); }
  else if (g.y) yetiStep(dt);
  for (const q of g.foes) { foe(q, dt); if (q.th) { q.th -= dt; if (q.th <= 0) { q.th = 0; if (q.a && !g.over) launch(q.a); } } }
  for (const b of g.balls) { b.k += dt / b.T; const k = Math.min(1, b.k), p = b.o.position.lerpVectors(b.s, b.e, k); p.y += b.h * 4 * k * (1 - k); p.x += b.bx * Math.sin(k * PI); b.o.rotation.x += dt * 5; b.o.rotation.y += dt * (b.gift ? 2 : 4); b.tr -= dt; if (b.tr < 0) { b.tr = .05; dust.add(p, V((Math.random() - .5) * .4, .3, 0), b.gift ? .07 : .09, .4, b.gift ? ['#ffd34d', '#ff7a90', '#ffffff'][Math.floor(Math.random() * 3)] : '#a9cdf2'); } if (b.k >= 1 && !b.hit && !g.over) { if (b.aim) { b.k = .999; continue; } b.dead = true; if (b.gift) { burst(p, 8, 2, .07); continue; } g.hp--; g.streak = 0; g.shake = 1; g.me.hit = .5; burst(p, 26, 5, .12); splat(); pop(p, '−⅓', 'r'); snd.play('hurt'); const h = $('#hearts'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); } }
  for (const s of g.shots) { s.k += dt / s.T; const e = s.b && !s.b.dead ? s.b.o.position : s.e; s.o.position.lerpVectors(s.a, e, Math.min(1, s.k)); if (s.k >= 1) { s.dead = true; if (s.b && !s.b.dead) { s.b.hit = s.b.dead = true; const p = s.b.o.position; if (s.b.gift) { g.hp = Math.min(HP, g.hp + 1); burst(p, 34, 6, .12, ['#ffd34d', '#ff5a78', '#ffffff', '#7df09a']); pop(p, '+⅓ vida', 'g'); snd.play('gift'); ariel.hop = 1; } else { g.pts += PTS; g.hits++; g.streak++; burst(p, 24, 5.5, .13); pop(p, '+' + PTS); snd.play('hit'); if (g.streak % 5 === 0) { ariel.hop = 1; g.smile = 1.1; } } } else { burst(s.o.position, 7, 2, .09); } } }
  for (const a of [g.balls, g.shots]) for (let i = a.length; i--;) if (a[i].dead) { world.scene.remove(a[i].o); a.splice(i, 1); }
  if (!g.over && g.hp <= 0) return finish(false);
  if (g.smile > 0) { g.smile -= dt; g.me.hy = 1.15; } else g.me.hy = clamp((g.ty || 0) * .8 - .15, -.7, .9);
  const c = g.can; c.rec = Math.max(0, c.rec - dt * 5); c.br.position.z = c.rec * .16; hud();
}
function hud(force) {
  const g = G, q = [g.hp, g.pts, Math.ceil(Math.max(0, g.t))]; if (force) { $('#hearts').innerHTML = Array.from({ length: LIVES }, () => '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.500 1 12 1 7a5.800 5.800 0 0111-2.600A5.800 5.800 0 0123 7c0 5-4 8.500-11 14z" fill="#d5e2ef"/><path class="f" d="M12 21C5 15.500 1 12 1 7a5.800 5.800 0 0111-2.600A5.800 5.800 0 0123 7c0 5-4 8.500-11 14z" fill="#d2304a"/></svg>').join(''); $('#diff').textContent = `${DIFF[dif].name} · Nível ${lvl + 1}`; g.q = []; }
  if (q[0] !== g.q[0]) { [...document.querySelectorAll('#hearts .f')].forEach((f, i) => f.style.clipPath = `inset(0 ${100 - clamp(g.hp - i * 3, 0, 3) / 3 * 100}% 0 0)`); $('#hearts').setAttribute('aria-label', `Vidas: ${Math.floor(g.hp / 3)}${g.hp % 3 ? ` e ${g.hp % 3}/3` : ''}`); } if (q[1] !== g.q[1]) $('#score').textContent = nf.format(g.pts); if (q[2] !== g.q[2]) { $('#clock').textContent = q[2]; $('#clock').classList.toggle('low', q[2] <= 10); } g.q = q;
}
const bestOf = (l, d, n) => db.hist.reduce((m, h) => h.l === l && h.d === d && h.n === n ? Math.max(m, h.p) : m, 0);
function finish(win) {
  const g = G; g.over = true; g.win = win; for (const b of g.balls) { burst(b.o.position, 12, 3, .1); b.dead = true; b.hit = true; } for (const q of g.foes) { q.w = 0; if (q.s === 'up') { q.s = 'hide'; q.to = null; } q.th = 0; } hud();
  db.best ||= {}; const bk = [land, dif, lvl].join('.'), old = Math.max(db.best[bk] || 0, bestOf(land, dif, lvl)); db.best[bk] = Math.max(old, g.pts);
  const idx = dif * LEVELS + lvl, total = DIFF.length * LEVELS; let fresh = false; if (win && idx + 1 < total && (db.open[land] || 0) < idx + 1) { db.open[land] = idx + 1; fresh = true; }
  db.hist.unshift({ t: Date.now(), c: g.f.id, l: land, d: dif, n: lvl, p: g.pts, w: win ? 1 : 0 }); db.hist.length = Math.min(db.hist.length, 300); save();
  setTimeout(() => {
    if (G !== g) return; mode = 'end'; g.me.hit = 0; g.me.hx = g.me.hy = 0; g.me.set(win ? 'cheer' : 'sad'); g.me.root.position.set(-.12, 0, 0); g.me.root.rotation.y = 0; ariel.set(win ? 'cheer' : 'sad'); ariel.root.position.set(.85, 0, .35); ariel.root.rotation.y = -.3; g.can.root.position.set(-1.25, 0, -.9); g.can.root.rotation.y = -.5; frame(); snd.hush(true); snd.play(win ? 'win' : 'lose'); setTimeout(() => { if (G === g || !G) snd.hush(false); }, win ? 3400 : 2900);
    const last = idx === total - 1; $('#etit').textContent = win ? 'Ganhaste!' : 'Ficaste sem vidas'; $('#emsg').textContent = win ? (last ? `Venceste todos os níveis de ${LANDS.find(q => q.id === land).name}!` : fresh ? (lvl === LEVELS - 1 ? `Desbloqueaste a dificuldade ${DIFF[dif + 1].name}!` : `Desbloqueaste o nível ${lvl + 2}!`) : 'Resististe até ao fim!') : `Faltavam ${Math.ceil(g.t)} s. Tenta outra vez!`; $('#epts').textContent = nf.format(g.pts); $('#ehit').textContent = g.hits; $('#ebest').textContent = nf.format(Math.max(old, g.pts));
    $('#enext').textContent = win && !last ? 'Nível seguinte' : win ? 'Escolher paisagem' : 'Tentar outra vez'; $('#enext').onclick = () => { snd.play('click'); if (win && !last) startGame(land, Math.floor((idx + 1) / LEVELS), (idx + 1) % LEVELS); else if (win) leave('lands'); else startGame(land, dif, lvl); }; $('#eagain').hidden = !win; $('#eagain').parentNode.style.gridTemplateColumns = win ? '' : '1fr'; ui('end');
  }, win ? 350 : 700);
}
let cft = 0; function confetti(dt) { cft -= dt; if (cft > 0) return; cft = .07; for (let i = 0; i < 5; i++) conf.add(V((Math.random() - .5) * 5, 4.1 + Math.random(), Math.random() * 2.6 - .8), V((Math.random() - .5) * 2, -.6, 0), .09 + Math.random() * .06, 3.2, ['#ff4d6a', '#ffd34d', '#4db8ff', '#6fe08a', '#c58bff', '#ff9a3d'][Math.floor(Math.random() * 6)]); }

// ---------- ciclo ----------
const clock = { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }; let paused = false, slow = 0, slowN = 0;
function loop() {
  const raw = clock.getDelta(), dt = Math.min(.05, raw); if (mode === "boot" || mode === 'load') return;
  if (mode === 'game' && !paused) { slow += raw; if (++slowN === 90) { if (slow / 90 > .027 && dpr > 1) { dpr = Math.max(1, dpr - .4); R.setPixelRatio(dpr); R.setSize(W, H, false); world.setPx(H * dpr * (wide() ? 1.18 : .9)); } slow = slowN = 0; } }
  const k = Math.min(1, dt * goal.k); cam.position.lerp(goal.p, k); look.lerp(goal.l, k); cam.fov = lerp(cam.fov, goal.fov, k); offX = lerp(offX, goal.ox, k); offY = lerp(offY, goal.oy, k);
  const sh = G && mode === 'game' ? G.shake * .09 : 0, t = performance.now() / 1000; cam.lookAt(look.x + Math.sin(t * 61) * sh, look.y + Math.cos(t * 53) * sh, look.z); cam.setViewOffset(W, H, -offX * W, offY * H, W, H);
  if (mode === 'chars' || mode === 'splash') { if (!paused) { shown.wt -= dt; if (shown.pose === 'wave' && shown.wt < 0) shown.set('idle'); if (!sw0) spin = lerp(spin, Math.sin(t * .6) * .28, Math.min(1, dt * 2.2)); shown.root.rotation.y = spin; shown.update(dt); ariel.update(dt); stage.update(dt); } R.render(stage.scene, cam); return; }
  if (!world || !G) return;
  if (!paused) { world.update(dt); if (mode === 'game') gameStep(dt); else { for (const q of G.foes) foe(q, dt); if (G.y) { G.y.s = 4; yetiStep(dt); } if (G.win) confetti(dt); for (const b of G.balls.splice(0)) world.scene.remove(b.o); for (const s of G.shots.splice(0)) world.scene.remove(s.o); } G.me.update(dt); ariel.update(dt); dust.update(dt); conf.update(dt); }
  R.render(world.scene, cam);
}

// ---------- ecrãs ----------
function ui(s) { for (const q of ['splash', 'chars', 'lands', 'levels', 'end']) $('#' + q).hidden = q !== s; $('#top').hidden = s === 'splash' || s === 'load'; $('#back').hidden = s === 'chars' || s === 'game'; $('#pause').hidden = s !== 'game'; $('#hud').hidden = s !== 'game'; $('#hint').hidden = s !== 'chars' || !hint; }
function go(s) { mode = s; if (s === 'chars') { frame(true); showChar(ci, true); } if (s === 'lands') cards(); if (s === 'levels') levels(); ui(s); }
const leave = s => { clearGame(); snd.hush(false); paused = false; go(s); };
function cards() { $('#cards').innerHTML = ''; for (const l of LANDS) { const b = document.createElement('button'), o = db.open[l.id] || 0; b.className = 'land'; b.style.backgroundImage = `url(${l.id}.jpg)`; b.innerHTML = `<span><b>${l.name}</b>${l.desc}</span>`; b.onclick = () => { snd.play('click'); land = l.id; go('levels'); }; $('#cards').append(b); } }
function levels() {
  $('#lname').textContent = LANDS.find(l => l.id === land).name; const o = db.open[land] || 0; $('#lv').innerHTML = '';
  DIFF.forEach((d, i) => { const c = document.createElement('div'); c.className = 'dif'; c.innerHTML = `<h3>${d.name}</h3><p>${d.desc}</p><div></div>`; for (let n = 0; n < LEVELS; n++) { const x = i * LEVELS + n, b = document.createElement('button'), h = db.best?.[[land, i, n].join('.')] || 0; b.disabled = x > o; if (x === o) b.className = 'cur'; b.innerHTML = x > o ? svg('lock') : `${n + 1}${h ? `<small>${h}</small>` : ''}`; b.setAttribute('aria-label', `${d.name}, nível ${n + 1}${x > o ? ', bloqueado' : ''}`); b.onclick = () => { snd.play('click'); startGame(land, i, n); }; c.lastChild.append(b); } $('#lv').append(c); });
}
const modal = h => { $('#mb').innerHTML = h; $('#modal').hidden = false; $('.paper').scrollTop = 0; paused = true; $('#mx').hidden = false; }, shut = () => { $('#modal').hidden = true; paused = false; clock.getDelta(); };
function info() {
  modal(`<div class="app"><img src="icon-192.png" alt=""><div><h2>Snow</h2><p>Versão ${ver}</p><p>Autor: Helder Ferreira</p></div></div>
<h3>Como jogar</h3><ul><li>Escolhe a personagem, a paisagem e o nível.</li><li>Toca nas bolas de neve para as acertares com o teu canhão antes que cheguem a ti.</li><li>Cada bola acertada vale <b>10 pontos</b>.</li><li>Começas com <b>5 vidas</b>. Cada bola que te atinge tira <b>⅓ de vida</b>.</li><li>Às vezes aparece um <b>yeti</b> que te atira um presente. Acerta-lhe para recuperares ⅓ de vida.</li><li>Aguenta até o tempo acabar para venceres e desbloqueares o nível seguinte.</li></ul>
<h3>Dificuldade</h3><ul><li><b>Principiante:</b> ritmo normal.</li><li><b>Avançado:</b> mais 50% de bolas e de velocidade.</li><li><b>Especialista:</b> o dobro das bolas e da velocidade.</li></ul>
<button class="btn" id="ms"></button><button class="btn red" id="mu">Forçar atualização</button><p class="msg" id="mm" role="status"></p>`);
  const l = () => $('#ms').textContent = db.on ? 'Desligar som e música' : 'Ligar som e música'; l(); $('#ms').onclick = () => { sound(); l(); };
  $('#mu').onclick = async () => { const b = $('#mu'), m = t => { const e = $('#mm'); if (e) e.textContent = t; }; b.disabled = true; m('A transferir a versão mais recente…'); try { await install(); m('Atualizado. A reiniciar…'); await wait(500); location.reload(); } catch { m(navigator.onLine === false ? 'Sem ligação à Internet. Tenta mais tarde.' : 'Não foi possível atualizar. Verifica a ligação e tenta outra vez.'); b.disabled = false; } };
}
function history_() {
  const h = db.hist, top = Object.values(db.best || {}).reduce((a, b) => Math.max(a, b), 0); modal(`<h2>Histórico</h2>${h.length ? `<p class="tot">Recorde: <b>${nf.format(top)}</b> pontos<br>Jogos guardados: <b>${h.length}</b> · Vitórias: <b>${h.filter(q => q.w).length}</b></p><div id="hl"></div>` : '<p>Ainda não há pontuações. Joga o primeiro nível e ela aparece aqui.</p>'}`);
  const f = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); h.slice(0, 100).forEach(q => { const c = FAMILY.find(x => x.id === q.c) || FAMILY[0], d = document.createElement('div'); d.className = 'hi'; d.append(face(c.id)); d.insertAdjacentHTML('beforeend', `<p>${LANDS.find(l => l.id === q.l)?.name}<br><small>${DIFF[q.d].name} · Nível ${q.n + 1}<br>${f.format(q.t)}</small></p><b>${nf.format(q.p)}<br><small class="${q.w ? 'w' : 'l'}">${q.w ? 'Vitória' : 'Derrota'}</small></b>`); $('#hl').append(d); });
}
function pauseMenu() { modal(`<h2>Em pausa</h2><button class="btn red" id="p1">Continuar</button><button class="btn" id="p2">Recomeçar nível</button><button class="btn" id="p3">Escolher outro nível</button>`); $('#mx').hidden = true; $('#p1').onclick = shut; $('#p2').onclick = () => { shut(); startGame(land, dif, lvl); }; $('#p3').onclick = () => { shut(); leave('levels'); }; }
const icons = () => { $('#snd').innerHTML = svg(db.on ? 'on' : 'off'); $('#snd').setAttribute('aria-label', db.on ? 'Desligar som' : 'Ligar som'); }, sound = () => { db.on = !db.on; snd.setOn(db.on); if (db.on) snd.unlock(); save(); icons(); };
$('#back').innerHTML = svg('back'); $('#pause').innerHTML = svg('pause'); $('#inf').innerHTML = svg('info'); $('#mx').innerHTML = svg('x'); $('#prev').innerHTML = svg('back'); $('#nxt').innerHTML = svg('next'); icons(); snd.setOn(db.on);
const tap = (s, f) => $(s).onclick = () => { snd.play('click'); f(); };
tap('#back', () => mode === 'end' ? leave('levels') : go(mode === 'levels' ? 'lands' : 'chars')); tap('#pause', pauseMenu); tap('#inf', info); $('#snd').onclick = sound; tap('#mx', shut); tap('#prev', () => showChar(ci - 1)); tap('#nxt', () => showChar(ci + 1)); tap('#go1', () => go('lands')); tap('#hist', history_); tap('#eagain', () => startGame(land, dif, lvl)); tap('#elev', () => leave('levels'));
$('#modal').onclick = e => { if (e.target.id === 'modal' && !$('#mx').hidden) shut(); };
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => db.on && snd.unlock(), { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { snd.sleep(document.hidden); if (document.hidden && mode === 'game' && G && !G.over && $('#modal').hidden) pauseMenu(); });
for (const e of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(e, q => q.preventDefault());
document.body.insertAdjacentHTML('beforeend', '<div id="count"></div>');

// ---------- instalar e atualizar ----------
let ver = '1.0.0', hint = false; const swOK = 'serviceWorker' in navigator && 'caches' in window;
async function net(u, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store', signal: c.signal }); if (!r.ok) throw Error(u); return r; } finally { clearTimeout(t); } }
async function install() { // descarrega tudo primeiro e só depois substitui
  const vr = await net('version.json', 8000), v = await vr.clone().json(), all = await Promise.all(v.files.map(async f => [f, await net(f, 60000)])); if (!swOK) return v.version;
  const c = await caches.open('snow-app'); for (const [f, r] of all) await c.put(f, r); await c.put('./', (await c.match('index.html')).clone()); await c.put('version.json', vr); navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => { }); return v.version;
}
async function update(say) {
  try { ver = (await (await fetch('version.json')).json()).version; } catch { } document.querySelectorAll('[data-ver]').forEach(e => e.textContent = ver);
  if (swOK) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
  try { const v = (await (await net('version.json', 4000)).json()).version; if (v !== ver) { let done; try { done = sessionStorage.getItem('snow-upd') === v; sessionStorage.setItem('snow-upd', v); } catch { } if (!done) { say(`A instalar a versão ${v}…`); await install(); location.reload(); return new Promise(() => { }); } } return 'Tens a versão mais recente'; } catch { return 'Sem ligação: podes jogar na mesma'; }
}
(async () => {
  const bar = p => $('#bar').style.width = p + '%', say = t => $('#stat').textContent = t, t0 = Date.now(); bar(15);
  const up = update(say); await wait(60); resize(); stage = makeStage(); bar(35); await wait(20); for (const f of FAMILY) { actor(f.id); bar(35 + FAMILY.indexOf(f) * 7); await wait(10); } ariel = new Ariel(); portraits(); bar(82);
  FAMILY.forEach((f, i) => { const b = document.createElement('button'); b.append(face(f.id)); b.setAttribute('aria-label', f.name); b.onclick = () => { snd.play('click'); showChar(i); }; $('#chips').append(b); });
  const msg = await up; bar(100); say(msg); mode = 'splash'; frame(true); showChar(ci, true); R.setAnimationLoop(loop); await wait(Math.max(700, 2300 - (Date.now() - t0)));
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches, emb = window.top !== window;
  if (ios && !alone && !emb) { hint = true; $('#hint').innerHTML = 'Para instalares: toca em <b>Partilhar</b> e depois em <b>Adicionar ao ecrã principal</b>.<button>Agora não</button>'; $('#hint button').onclick = () => { hint = false; $('#hint').hidden = true; }; }
  go('chars'); $('#splash').hidden = false; $('#splash').style.opacity = 0; $('#splash').style.pointerEvents = 'none'; setTimeout(() => $('#splash').hidden = true, 500);
})();
// para testes
window.__snow = { get G() { return G; }, get mode() { return mode; }, get world() { return world; }, db, finish, startGame, toScr, rules, snd, cam, set pause(v) { paused = v; }, step(n, dt = .033) { for (let i = 0; i < n; i++) { world.update(dt); if (mode === 'game') gameStep(dt); G?.me.update(dt); ariel.update(dt); dust.update(dt); } } };
