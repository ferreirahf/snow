// Snow battle, de Helder Ferreira
import * as T from './three.js';
import { FAMILY, Actor, Ariel, makeCannon, makeGift, santaHat } from './chars.js';
import { LANDS, makeWorld, makeStage } from './worlds.js';
import { clamp, lerp, smooth, rng, mat, sph, ico, fbm, noise, mix } from './kit.js';
import * as snd from './audio.js';
const $ = s => document.querySelector(s), PI = Math.PI, wait = ms => new Promise(r => setTimeout(r, ms)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const nf = new Intl.NumberFormat('pt-PT', { useGrouping: 'always' });
const I = { back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', pause: '<path d="M9 5v14M15 5v14"/>', on: '<path d="M4 10v4h3.5L12 18V6l-4.500 4zM15.500 9a4 4 0 010 6M18 6a8 8 0 010 12"/>', off: '<path d="M4 10v4h3.5L12 18V6l-4.500 4zM16 9.500l5 5M21 9.500l-5 5"/>', info: '<path d="M12 11v6M12 7v.01"/><circle cx="12" cy="12" r="9.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', home: '<path d="M4 11.500L12 4.500l8 7M6.500 9.800V19h11V9.800"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

// ---------- regras ----------
const DIFF = [{ name: 'Iniciado', desc: 'Ritmo calmo para começar', k: 1 }, { name: 'Avançado', desc: '+50% bolas e +50% velocidade', k: 1.5 }, { name: 'Especialista', desc: 'O dobro das bolas e da velocidade', k: 2 }];
const LEVELS = 5, LIVES = 5, HP = LIVES * 3, PTS = 10;
const rules = (d, l) => { const k = DIFF[d].k * (1 + .07 * l); return { rate: .6 * k, speed: k, time: 45 + l * 5, foes: 3 + d + (l > 2 ? 1 : 0) }; };

// ---------- memória ----------
const KEY = 'snow-dados'; let db = { char: 'lurdes', on: true, open: {}, hist: [] };
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
// progresso por cenário e dificuldade (converte o da versão 1.1, que era uma só sequência)
if (!db.un) { db.un = {}; for (const l in db.open || {}) for (let d = 0; d < 3; d++) { const n = clamp(db.open[l] - d * LEVELS, 0, LEVELS - 1); if (n) db.un[l + '.' + d] = n; } }
const unlocked = (l, d) => db.un[l + '.' + d] || 0;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { } };
try { navigator.storage?.persist?.().catch(() => { }); } catch { }

// ---------- motor ----------
const canvas = $('#gl'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = T.NeutralToneMapping; R.shadowMap.enabled = true; let dpr = Math.min(2, devicePixelRatio || 1);
const cam = new T.PerspectiveCamera(58, 1, .1, 320); let W = 1, H = 1, off = [0, 0];
let world, stage, mode = 'boot', G = null, land = LANDS.some(l => l.id === db.land) ? db.land : 'floresta', lvl = 0, dif = 0, offX = 0, offY = 0;
const goal = { p: V(0, 1.6, 6), l: V(0, 1, 0), k: 99, fov: 40, ox: 0, oy: 0 }, look = V(0, 1, 0);
let VW = 1, VH = 1, rot = false; const wide = () => W > H;
function resize() {
  VW = innerWidth; VH = innerHeight; const phone = Math.min(VW, VH) < 600; rot = phone && VH > VW; W = rot ? VH : VW; H = rot ? VW : VH;
  const a = $('#app'), c = document.body.classList; a.style.width = W + 'px'; a.style.height = H + 'px'; a.style.transform = rot ? `translateX(${VW}px) rotate(90deg)` : ''; c.toggle('rot', rot); c.toggle('land-m', W > H); c.toggle('low', H < 600); c.toggle('big', Math.min(W, H) >= 600);
  R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); frame(true);
}
const pt = e => rot ? [e.clientY, VW - e.clientX] : [e.clientX, e.clientY]; // toque -> coordenadas do jogo
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
function shot(p, l, fov, ox, oy, k) { goal.p.copy(p); goal.l.copy(l); goal.fov = fov; goal.ox = ox; goal.oy = oy; goal.k = k; }
const px = () => H * dpr / Math.tan(cam.fov * PI / 360) * .5;
function frame(now) {
  const k = now ? 99 : 2.6, w = wide();
  if (mode === 'chars') shot(V(0, w ? 1.5 : 1.75, w ? 6.6 : 8.4), V(.05, w ? 1.2 : 1.4, 0), 34, w ? -.235 : 0, w ? -.03 : .09, k);
  if (mode === 'end') shot(V(0, 1.55, w ? 6.4 : 8.2), V(.1, w ? 1.05 : 1.15, 0), 36, w ? -.235 : 0, w ? 0 : .185, k);
  if (mode === 'game' && G) { chase(1, true); return; }
  if (now) { cam.position.copy(goal.p); look.copy(goal.l); cam.fov = goal.fov; offX = goal.ox; offY = goal.oy; }
}
// câmara atrás do jogador, que se aproxima se houver um obstáculo pelo meio
function chase(dt, now) {
  const g = G, f = wide() ? 46 : 56, s = Math.sin(g.yaw), c = Math.cos(g.yaw); let D = wide() ? 6.9 : 7.6;
  for (const [x, z, r] of world.cols) { const dx = x - g.x, dz = z - g.z, al = dx * s + dz * c; if (al < 0 || al > D + r) continue; const pe = Math.abs(dx * c - dz * s); if (pe < r + .25) D = Math.min(D, Math.max(2.6, al - Math.sqrt(Math.max(0, (r + .25) ** 2 - pe * pe)))); }
  const [x0, x1, , z1] = world.area; if (world.id === 'cidade') { const m = (v, lo, hi, d) => d > .01 ? (hi - v) / d : d < -.01 ? (lo - v) / d : 99; D = Math.max(1.5, Math.min(D, m(g.x, x0 - 1.7, x1 + 1.7, s), m(g.z, -40, z1 + 3, c))); }
  g.cd2 = now ? D : lerp(g.cd2, D, Math.min(1, dt * (D < g.cd2 ? 12 : 2.5))); const q = g.cd2 / 6.9, h = lerp(3.9, 3.5, clamp(q));
  shot(V(g.x + s * g.cd2, g.y + h, g.z + c * g.cd2), V(g.x - s * 8, g.y + 1.9 - (1 - clamp(q)) * .5, g.z - c * 8), f, 0, 0, 14); cam.position.copy(goal.p); look.copy(goal.l); if (now) { cam.fov = f; offX = offY = 0; }
}
// ---------- partículas ----------
// bola de neve amassada à mão: superfície irregular, com sulcos mais azulados
function lump(seed, k, a = 40, b = 28) {
  let g = new T.SphereGeometry(1, a, b); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-4); const p = g.attributes.position, c = new Float32Array(p.count * 3), o = seed * 7.3;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * 1.7 + z * 1.1 + o + 9, y * 1.7 - z * .9 + o + 9) - .5, q = noise(x * 6 + z * 4 + o + 30, y * 6 + z * 3 + 30) - .5, t = noise(x * 15 + z * 9 + 60, y * 15 - z * 7 + 60) - .5, d = 1 + k * n * 1.5 + k * q * .5 + k * t * .22; p.setXYZ(i, x * d, y * d, z * d); const s = clamp(.62 + n * 1.3 + q * .55 + t * .35), m = mix('#a9c3de', '#ffffff', s); c[i * 3] = m.r; c[i * 3 + 1] = m.g; c[i * 3 + 2] = m.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const dummy = new T.Object3D(), col = new T.Color();
class Dust { constructor(n, geo, m) { this.m = new T.InstancedMesh(geo, m, n); this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ l: 0, p: V(), v: V(), r: V(), w: V() })); this.i = 0; this.n = n; for (let i = 0; i < n; i++) this.m.setColorAt(i, col.set('#fff')); this.g = 9; this.hide(); }
  hide() { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < this.n; i++) { this.a[i].l = 0; this.m.setMatrixAt(i, dummy.matrix); } this.m.instanceMatrix.needsUpdate = true; }
  add(p, v, s, l, c) { const q = this.a[this.i]; q.p.copy(p); q.v.copy(v); q.s = s; q.l = q.L = l; q.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8); this.m.setColorAt(this.i, col.set(c)); this.m.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.n; }
  update(dt) { this.a.forEach((q, i) => { if (q.l <= 0) return; q.l -= dt; q.v.y -= this.g * dt; if (this.conf) { q.v.multiplyScalar(1 - dt * 1.6); q.v.x += Math.sin(q.l * 5 + i) * dt * 2; } q.p.addScaledVector(q.v, dt); dummy.position.copy(q.p); dummy.rotation.set(q.w.x * q.l, q.w.y * q.l, q.w.z * q.l); dummy.scale.setScalar(q.l > 0 ? q.s * Math.min(1, q.l / q.L * (this.conf ? 6 : 1.6)) : 0); dummy.updateMatrix(); this.m.setMatrixAt(i, dummy.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}
const dust = new Dust(320, lump(1, .22, 10, 7), new T.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#b9cfe6', emissiveIntensity: .35 })), conf = new Dust(260, new T.PlaneGeometry(1, .6), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false })); conf.conf = true; conf.g = 3.2;
// nuvem de neve em pó
const puffs = Array.from({ length: 22 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0, color: '#f4f9ff' })); s.visible = false; s.l = 0; s.v = V(); return s; }); let pi = 0;
const puff = (p, size, l = .55) => { const s = puffs[pi = (pi + 1) % 22]; s.position.copy(p); s.position.x += (Math.random() - .5) * size * .4; s.position.y += (Math.random() - .5) * size * .4; s.v.set((Math.random() - .5) * 1.2, .5, (Math.random() - .5) * 1.2); s.s = size; s.l = s.L = l; s.visible = true; }, puffStep = dt => { for (const s of puffs) if (s.l > 0) { s.l -= dt; const k = 1 - s.l / s.L; s.position.addScaledVector(s.v, dt); s.scale.setScalar(s.s * (.45 + k * 1.1)); s.material.opacity = .75 * (1 - k) ** 1.4; if (s.l <= 0) s.visible = false; } };
const burst = (p, n, v, s, cs = ['#ffffff', '#f3f8fd', '#dfeaf5']) => { for (let i = 0; i < n; i++) dust.add(p, V((Math.random() - .5) * v, Math.random() * v * .8, (Math.random() - .5) * v), s * (.5 + Math.random() * .8), .45 + Math.random() * .4, cs[i % cs.length]); };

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
let spin = 0, shown, ra = .5; const around = () => { ra += (Math.random() < .5 ? 1 : -1) * (.5 + Math.random() * .7); ra = clamp(ra, -.25, 3.4); return [-.12 + Math.cos(ra) * 1.0, Math.sin(ra) * .95]; }, stroll = () => { const a = Math.random() * PI * 2, r = 1.1 + Math.random() * 1.5; return [G.x + Math.cos(G.yaw) * (.5 + Math.cos(a) * r) - Math.sin(G.yaw) * (.9 + Math.sin(a) * r * .8), G.z - Math.sin(G.yaw) * (.5 + Math.cos(a) * r) - Math.cos(G.yaw) * (.9 + Math.sin(a) * r * .8)]; };
function showChar(i, quiet) { ci = (i + FAMILY.length) % FAMILY.length; const f = FAMILY[ci]; if (shown) stage.scene.remove(shown.root); shown = actor(f.id); shown.go = 0; shown.set(quiet ? 'idle' : 'wave'); shown.hx = shown.hy = 0; spin = quiet ? 0 : -1.2; shown.wt = 1.6; shown.root.scale.setScalar(shown.P.scale); shown.root.position.set(-.16, .34, 0); stage.scene.add(shown.root); if (ariel.root.parent !== stage.scene) { ariel.set('idle'); ariel.to = null; ariel.rest = 1; ariel.root.position.set(.82, .34, .5); ariel.root.rotation.y = -.35; stage.scene.add(ariel.root); } if (!quiet) ariel.hop = 1;  $('#cname').textContent = f.name; [...$('#chips').children].forEach((b, j) => b.setAttribute('aria-pressed', j === ci)); db.char = f.id; save(); }

// ---------- jogo ----------
const ballGs = [0, 1, 2].map(i => lump(i + 1, .2)), ballM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, emissive: '#9db8d6', emissiveIntensity: .22 }), haloM = new T.SpriteMaterial({ map: softTex, color: '#12366f', transparent: true, opacity: .42, depthWrite: false });
const mkBall = (r, halo) => { const o = new T.Group(), a = new T.Mesh(ballGs[Math.floor(Math.random() * 3)], ballM); a.castShadow = true; a.scale.setScalar(r); a.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.add(a); o.a = a; if (halo) { const h = new T.Sprite(haloM); h.scale.setScalar(r * 3.5); h.renderOrder = -1; o.add(h); } return o; };
async function startGame(l, d, n) {
  land = l; dif = d; lvl = n; $('#load').hidden = false; go('load'); await wait(60);
  if (G) clearGame(); if (!world || world.id !== l) { world?.dispose(); world = makeWorld(l); }
  const f = FAMILY[ci], me = actor(f.id), r = rules(d, n); dif = d; lvl = n;
  G = { f, me, can: makeCannon(f), rig: new T.Group(), x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, sp: 0, cd2: 6.9, r, hp: HP, pts: 0, hits: 0, t: r.time, foes: [], balls: [], shots: [], acc: .2, cd: 0, yt: 9 + Math.random() * 5, y_: null, count: 3.2, over: false, streak: 0, shake: 0, wait: 0 };
  me.root.scale.setScalar(me.P.scale); me.set('cannon'); me.hx = me.hy = 0; me.root.position.set(-.68, 0, 0); me.root.rotation.y = PI - .38; G.can.root.position.set(.24, 0, -.12); G.rig.add(me.root, G.can.root); ariel.set('idle'); ariel.to = null; ariel.rest = 1.5; ariel.root.position.set(1.3, 0, .1); ariel.root.rotation.y = PI + .5; world.scene.add(G.rig, ariel.root, dust.m, conf.m, ...puffs); dust.hide(); conf.hide(); stick.x = stick.y = 0;
  const pool = [...FAMILY.filter(c => c.id !== f.id).map(c => c.id), ...world.locals].sort(() => Math.random() - .5); G.pool = pool;
  for (let i = 0; i < r.foes; i++) G.foes.push({ id: null, s: 'out', w: .3 + i * .55 });
  go('game'); frame(true); hud(true); world.setPx(px()); world.eye(cam.position); R.compile(world.scene, cam); await wait(60); $('#load').hidden = true; clock.getDelta(); if (!db.seen || db.seen < 2) { db.seen = (db.seen || 0) + 1; save(); $('#tip').textContent = 'Arrasta o comando para caminhar. Toca nas bolas para disparar.'; $('#tip').hidden = false; }
  try { G.lock = await navigator.wakeLock?.request('screen'); } catch { }
}
function clearGame() { if (!G) return; for (const q of G.foes) if (q.a) world.scene.remove(q.a.root); if (G.y_) world.scene.remove(G.y_.a.root); for (const b of G.balls) world.scene.remove(b.o); for (const s of G.shots) world.scene.remove(s.o); G.rig.clear(); world.scene.remove(G.rig, ariel.root); G.lock?.release?.().catch(() => { }); G = null; $('#count').innerHTML = ''; $('#pops').innerHTML = ''; $('#splats').innerHTML = ''; }
const rel = (x, z) => { const dx = x - G.x, dz = z - G.z, s = Math.sin(G.yaw), c = Math.cos(G.yaw); return [dx * c - dz * s, -(dx * s + dz * c)]; }; // [direita, frente]
const seen = (x, z, m = .92) => { const [r, f] = rel(x, z); return f > 3.5 && Math.abs(r) < (f + 5) * Math.tan(cam.fov * PI / 360) * W / H * m; };
const spot = (c, sd, e) => { const dx = c.x - G.x, dz = c.z - G.z, d = Math.hypot(dx, dz) || 1, ux = c.ux ??= dx / d, uz = c.uz ??= dz / d, q = sd * (c.w * .62 + .45) * e, b = .75 - e * .25, [x0, x1, z0, z1] = world.area; return V(clamp(c.x - uz * q + ux * b, x0 - 1.5, x1 + 1.5), 0, clamp(c.z + ux * q + uz * b, z0 - 2, z1 + 2)); };
const freeCover = (lo = 6.5, near, any) => { const u = new Set([...G.foes.map(q => q.c?.k), G.y_?.c.k]); const a = world.covers.filter(c => { if (u.has(c) || near && Math.hypot(c.x - near.x, c.z - near.z) > 10) return false; const d = Math.hypot(c.x - G.x, c.z - G.z); return d > lo && d < (any ? 24 : 29) && (any || seen(c.x, c.z, .8)); }); const c = a[Math.floor(Math.random() * a.length)]; return c && { k: c, x: c.x, z: c.z, w: c.w }; };
const sideOf = c => { const [r, f] = rel(c.x, c.z), m = (f + 5) * Math.tan(cam.fov * PI / 360) * W / H; return r > m * .6 ? -1 : r < -m * .6 ? 1 : Math.random() < .5 ? 1 : -1; };
function foe(q, dt) {
  q.w -= dt; const S = world.scene;
  if (q.s === 'out') { if (q.w > 0 || G.over) return; const used = new Set(G.foes.map(k => k.id)), id = G.pool.find(k => !used.has(k)); if (!id) return; const c = freeCover() || (q.miss = (q.miss || 0) + 1) > 2 && freeCover(6.5, null, true); if (!c) { q.w = .2; return; } q.miss = 0; G.pool.push(G.pool.splice(G.pool.indexOf(id), 1)[0]); q.id = id; q.a = actor(id); q.a.go = 0; q.a.root.scale.setScalar(q.a.P.scale * 1.22); q.c = c; q.sd = sideOf(c); q.e = 0; q.s = 'in'; q.a.set('idle'); S.add(q.a.root); q.to = Math.random() < .42 ? freeCover(6.5, c) : null; q.B = null; q.k = 0; q.stay = 4 + Math.random() * 4; q.far = 0; q.new = true; }
  const a = q.a; if (!a) return; const P = a.root.position;
  if (q.s === 'in') { q.e = Math.min(1, q.e + dt * 2.4); if (q.e >= 1) { q.s = 'up'; q.w = q.stay; if (q.to) a.set('walk'); } }
  if (q.s === 'up') { q.far = seen(P.x, P.z, 1.05) ? 0 : q.far + dt; if (Math.hypot(P.x - G.x, P.z - G.z) < 3.6 || q.far > 3.2) { q.s = 'hide'; } else if (q.to) { const A = spot(q.c, q.sd, 1); q.B ||= spot(q.to, q.s2 = sideOf(q.to), 1); q.k = Math.min(1, q.k + dt * 1.25 / Math.max(1, A.distanceTo(q.B))); if (q.k >= 1) { q.c = q.to; q.sd = q.s2; q.to = q.B = null; a.set('idle'); q.w = 2 + Math.random() * 2; } } else if (q.w <= 0 && a.th < 0) q.s = 'hide'; }
  let p = spot(q.c, q.sd, q.e), ty; const sink = q.s === 'hide' && (q.to && q.k > 0 || q.far > 3.2);
  if (q.s === 'hide') { q.e -= dt * 2.4; if (q.e <= 0) { S.remove(a.root); q.s = 'out'; q.w = .3 + Math.random() * .9; q.id = q.a = q.c = q.to = null; return; } }
  const face = Math.atan2(G.x - P.x, G.z - P.z); if (q.to && q.B && (q.s === 'up' || sink)) { p = spot(q.c, q.sd, 1).lerp(q.B, q.k); ty = Math.atan2(q.B.x - P.x, q.B.z - P.z); } else ty = face;
  P.set(p.x, world.gy(p.x, p.z) - (1 - smooth(0, 1, q.e)) * 2.5, p.z); const w = v => Math.atan2(Math.sin(v), Math.cos(v)); if (q.new) { a.root.rotation.y = ty; q.new = false; } a.root.rotation.y += w(ty - a.root.rotation.y) * Math.min(1, dt * 7); a.hy = clamp(w(face - a.root.rotation.y), -1.1, 1.1); if (a.th >= 0) a.root.rotation.y += w(face - a.root.rotation.y) * Math.min(1, dt * 12); a.update(dt);
}
const hand = a => a.arms[1].localToWorld(V(0, -.5, .1));
const aimAt = (sx, lead) => { const c = Math.cos(G.yaw), q = Math.sin(G.yaw); return V(G.x + c * sx - q * .1 + G.vx * lead, G.y + 1.15, G.z - q * sx - c * .1 + G.vz * lead); };
function launch(a, gift) {
  const s = hand(a), o = gift ? makeGift() : mkBall(.3, true), sx = gift ? (Math.random() - .5) * .8 : lerp(-.75, .45, Math.random()), e = aimAt(sx, 0), D = s.distanceTo(e);
  const T0 = gift ? 4.6 / Math.sqrt(G.r.speed) : lerp(2.8, 3.8, clamp((D - 9) / 18)) / G.r.speed; o.position.copy(s); world.scene.add(o);
  G.balls.push({ o, s, e, sx, k: 0, T: T0, h: (gift ? 2.6 : 1.1) + Math.random() * 1.3, bx: (Math.random() - .5) * 1.6, gift, tr: 0 });
}
function yetiStep(dt) {
  if (!G.y_) { G.yt -= dt * (G.hp < HP ? 1.25 : .75); if (G.yt > 0 || G.over || G.t < 5) return; const c = freeCover(9); if (!c) return; if (!yeti) { yeti = new Actor('yeti'); yeti.hg.add(santaHat()); } yeti.set('idle'); yeti.face('base'); world.scene.add(yeti.root); G.y_ = { a: yeti, c, sd: sideOf(c), e: 0, s: 0, t: 0 }; snd.play('yeti'); }
  const y = G.y_, a = y.a; y.fa = seen(y.c.x, y.c.z, 1.1) ? 0 : (y.fa || 0) + dt; if (y.fa > 3 && y.s < 4) y.s = 4; y.t += dt; if (y.s === 0) { y.e = Math.min(1, y.e + dt * 1.6); if (y.e === 1) { y.s = 1; y.t = 0; a.set('wave'); } } else if (y.s === 1) { if (y.t > .9) { a.set('idle'); a.throwIt(); y.s = 2; y.t = 0; } } else if (y.s === 2) { if (y.t > .34 && !y.g) { y.g = 1; launch(a, true); } if (y.t > 1) { y.s = 3; y.t = 0; a.set('wave'); } } else if (y.s === 3) { if (y.t > 2.4 || G.over) y.s = 4; } else { y.e -= dt * 1.6; if (y.e <= 0) { world.scene.remove(a.root); G.y_ = null; G.yt = 9 + Math.random() * 7; return; } }
  const p = spot(y.c, y.sd, y.e * 1.15); a.root.position.set(p.x, world.gy(p.x, p.z) - (1 - smooth(0, 1, y.e)) * 2.9, p.z); a.root.rotation.y = Math.atan2(G.x - p.x, G.z - p.z); a.update(dt);
}
const sc = V(), toScr = p => { sc.copy(p).project(cam); return [(sc.x + 1) / 2 * W, (1 - sc.y) / 2 * H]; };
const ray = new T.Raycaster();
function fire(x, y) {
  if (!G || G.over || mode !== 'game' || paused || G.count > 0 || G.cd > 0) return; G.cd = .13;
  const tol = clamp(Math.min(W, H) * (dif ? .15 : .18), 50, 110); let best, bd = 1e9; for (const b of G.balls) { if (b.hit || b.aim) continue; const [bx, by] = toScr(b.o.position); if (sc.z > 1) continue; const rad = (b.gift ? .5 : .32) / cam.position.distanceTo(b.o.position) * H / (2 * Math.tan(cam.fov * PI / 360)), d = Math.hypot(bx - x, by - y) - rad; if (d < tol && d < bd) { bd = d; best = b; } }
  ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const aim = best ? best.o.position.clone() : ray.ray.at(24, V()); if (!best && aim.y < G.y - .5) { ray.ray.at((cam.position.y - G.y - .1) / -ray.ray.direction.y, aim); }
  const pv = G.can.piv; G.rig.updateMatrixWorld(true); const d = G.can.root.worldToLocal(aim.clone()).sub(pv.position); G.ty = Math.atan2(-d.x, -d.z); G.tp = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.15, 1.25); pv.rotation.set(G.tp, G.ty, 0, 'YXZ'); pv.updateWorldMatrix(true, true); G.can.rec = 1; const m = pv.localToWorld(V(0, 0, -.62));
  burst(m, 9, 2.6, .05); puff(m, .5, .4); puff(m, .7, .5); if (best) best.aim = true; const o = mkBall(.15); o.position.copy(m); world.scene.add(o); G.shots.push({ o, a: m, b: best, e: aim, k: 0, T: clamp(m.distanceTo(aim) / 62, .07, .3) }); snd.play('shoot');
}
// toques: bola -> dispara; arrastar -> olhar à volta; toque simples -> dispara para esse ponto
let drag = null; const near = (x, y) => G && G.balls.some(b => { if (b.hit || b.aim) return false; const [a, c] = toScr(b.o.position); return sc.z < 1 && Math.hypot(a - x, c - y) < clamp(Math.min(W, H) * .17, 50, 105) + 12; });
canvas.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = pt(e); if (mode === 'game') { if (near(x, y)) fire(x, y); else drag = { id: e.pointerId, x, y, x0: x, y0: y, yaw: G.yaw }; } else if (mode === 'chars') drag = { id: e.pointerId, x0: x, s: spin }; });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = pt(e); if (mode === 'chars') { spin = drag.s + (x - drag.x0) * .012; return; } if (mode !== 'game' || paused) return; if (drag.mv || Math.hypot(x - drag.x0, y - drag.y0) > 14) { if (!drag.mv) { drag.mv = true; drag.x = x; } G.yaw -= (x - drag.x) / Math.min(W, 900) * 2.6; drag.x = x; } });
addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.id) return; if (mode === 'game' && !drag.mv) fire(drag.x0, drag.y0); drag = null; }); addEventListener('pointercancel', () => drag = null);
// comando para caminhar
const stick = { x: 0, y: 0, id: null }, joy = $('#joy'), keys = {}, joyAt = e => { const [x, y] = pt(e), b = joy, r = b.offsetWidth / 2, dx = x - b.offsetLeft - r, dy = y - b.offsetTop - r, d = Math.hypot(dx, dy) || 1, m = Math.min(d, r * .72) / (r * .72), q = m < .14 ? 0 : m; stick.x = dx / d * q; stick.y = dy / d * q; b.firstElementChild.style.transform = `translate(${dx / d * m * r * .62}px,${dy / d * m * r * .62}px)`; }, joyOff = () => { stick.id = null; stick.x = stick.y = 0; joy.firstElementChild.style.transform = ''; };
joy.addEventListener('pointerdown', e => { e.preventDefault(); stick.id = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch { } joyAt(e); }); joy.addEventListener('pointermove', e => e.pointerId === stick.id && joyAt(e)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) joy.addEventListener(t, e => e.pointerId === stick.id && joyOff());
addEventListener('keydown', e => { keys[e.code] = 1; if (/Arrow/.test(e.code) && mode === 'game') e.preventDefault(); }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
function walk(dt) {
  const g = G, K = (a, b) => keys[a] || keys[b] ? 1 : 0; let x = stick.x + K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'), y = stick.y + K('ArrowDown', 'KeyS') - K('ArrowUp', 'KeyW'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (g.over || g.count > .6) x = y = 0;
  g.yaw -= x * Math.abs(x) * dt * 1.15 * (y > .3 ? -1 : 1); const s = Math.sin(g.yaw), c = Math.cos(g.yaw), v = 3.9, k = Math.min(1, dt * 9); g.vx = lerp(g.vx, (c * x + s * y) * v, k); g.vz = lerp(g.vz, (-s * x + c * y) * v, k);
  const ox = g.x, oz = g.z; g.x += g.vx * dt; g.z += g.vz * dt; for (const [cx, cz, r] of world.cols) { const dx = g.x - cx, dz = g.z - cz, d = Math.hypot(dx, dz), m = r + .75; if (d < m && d > .001) { g.x = cx + dx / d * m; g.z = cz + dz / d * m; } } const [x0, x1, z0, z1] = world.area; g.x = clamp(g.x, x0 + .6, x1 - .6); g.z = clamp(g.z, z0 + .6, z1 - .6);
  const d = Math.hypot(g.x - ox, g.z - oz), fw = -((g.x - ox) * s + (g.z - oz) * c); g.sp = lerp(g.sp, dt ? d / dt / v : 0, k); g.me.go = g.sp; g.can.wheels.rotation.x -= (Math.abs(fw) > d * .3 ? fw : d) / .27; g.walked = (g.walked || 0) + d; g.y = world.gy(g.x, g.z); g.rig.position.set(g.x, g.y, g.z); g.rig.rotation.y = g.yaw;
}
const pop = (p, t, c = '') => { const [x, y] = Array.isArray(p) ? p : toScr(p), d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = t; d.style.left = clamp(x, 40, W - 40) + 'px'; d.style.top = clamp(y, 130, H - 40) + 'px'; $('#pops').append(d); setTimeout(() => d.remove(), 800); };
// salpico de neve em cheio na cara, desenhado uma vez e reutilizado
const splats = []; function makeSplat(seed) {
  const r = rng(seed), c = document.createElement('canvas'), S = c.width = c.height = 720, g = c.getContext('2d'), o = S / 2, B = []; const add = (x, y, q) => B.push([x, y, q]);
  // miolo irregular, feito de vários montes
  const H0 = Array.from({ length: 7 }, () => { const a = r() * 6.283, d = r() * S * .13; return [o + Math.cos(a) * d * 1.25, o + Math.sin(a) * d, S * (.07 + r() * .08)]; }); H0.push([o, o, S * .15]);
  for (const [x, y, q] of H0) for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * q; add(x + Math.cos(a) * d, y + Math.sin(a) * d, S * (.012 + r() * r() * .05)); }
  // jatos: poucos, desiguais e a afinar
  let an = r() * 6; for (let i = 0; i < 17; i++) { an += .12 + r() * .62; const L = S * (.2 + r() * r() * .27), w = S * (.014 + r() * .03), bend = (r() - .5) * .35, n = 34; for (let k = 0; k < n; k++) { const q = k / (n - 1), d = lerp(S * .1, L, q), a = an + bend * q * q; add(o + Math.cos(a) * d + (r() - .5) * w * .5, o + Math.sin(a) * d + (r() - .5) * w * .5, Math.max(1.4, w * (1 - q) ** .8 * (.75 + r() * .5))); } for (let k = 0; k < 7; k++) { const d = L * (1.02 + r() * .28), a = an + bend + (r() - .5) * .16; if (d < S * .48) add(o + Math.cos(a) * d, o + Math.sin(a) * d, S * (.0015 + r() * r() * .011)); } }
  for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = S * (.2 + r() * .27); add(o + Math.cos(a) * d, o + Math.sin(a) * d, S * (.001 + r() ** 3 * .009)); }
  for (let i = 0; i < 6; i++) { const x = o + (r() - .5) * S * .34, y = o + S * .1, w = S * (.008 + r() * .012), L = S * (.1 + r() * .2); for (let k = 0; k < 30; k++) add(x + Math.sin(k * .3) * 2, y + L * k / 29, w * (k > 26 ? 1.35 : 1 - k / 60)); }
  const pass = (dx, dy, k, f) => { g.fillStyle = f; for (const [x, y, q] of B) { g.beginPath(); g.arc(x + dx, y + dy, q * k, 0, 7); g.fill(); } };
  g.shadowColor = 'rgba(25,60,120,.5)'; g.shadowBlur = 22; g.shadowOffsetY = 12; pass(0, 0, 1, '#a9c4df'); g.shadowColor = 'transparent'; pass(-1.5, -2.5, .95, '#cfdfee'); pass(-3.5, -5, .84, '#e8f0f8'); pass(-5, -7, .64, '#fbfdff');
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 2600; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * S * .46, q = 1 + r() * 4.5; g.fillStyle = r() < .5 ? `rgba(165,192,220,${.05 + r() * .12})` : `rgba(255,255,255,${.3 + r() * .5})`; g.beginPath(); g.arc(o + Math.cos(a) * d, o + Math.sin(a) * d, q, 0, 7); g.fill(); }
  const L = g.createLinearGradient(0, S * .2, 0, S * .85); L.addColorStop(0, 'rgba(255,255,255,.25)'); L.addColorStop(1, 'rgba(110,150,195,.28)'); g.fillStyle = L; g.fillRect(0, 0, S, S); return c;
}
function splat() {
  const put = (src, z, x, y, cls) => { const c = document.createElement('canvas'); c.width = c.height = z > 300 ? 720 : 300; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); c.className = cls; c.style.cssText = `width:${z}px;height:${z}px;left:${x - z / 2}px;top:${y - z / 2}px;rotate:${(Math.random() - .5) * 24}deg`; $('#splats').append(c); setTimeout(() => c.remove(), cls ? 2800 : 2000); }, R1 = Math.random, M = Math.max(H, W * .55);
  while ($('#splats').children.length > 8) $('#splats').firstChild.remove();
  put(splats[Math.floor(R1() * 3)], M * 1.28, W * (.46 + R1() * .08), H * (.44 + R1() * .08), ''); for (let i = 0; i < 4; i++) put(splats[Math.floor(R1() * 3)], M * (.14 + R1() * .2), W * (i % 2 ? .08 + R1() * .2 : .72 + R1() * .2), H * (.12 + R1() * .6), 's');
}
function gameStep(dt) {
  const g = G; g.cd -= dt; g.shake = Math.max(0, g.shake - dt * 2.4); walk(dt); ariel.roam(dt, stroll, 1.7); ariel.root.position.y = world.gy(ariel.root.position.x, ariel.root.position.z);
  if (g.count > 0) { const a = Math.ceil(g.count - .2); g.count -= dt; const b = Math.ceil(g.count - .2); if (b !== a || !$('#count').firstChild) { $('#count').innerHTML = b > 0 ? `<b>${b}</b>` : '<b class="t">Defende-te!</b>'; snd.play('click'); if (b <= 0) setTimeout(() => $('#count').innerHTML = '', 750); } }
  else if (!g.over) { g.t -= dt; g.acc += dt * g.r.rate; if (g.acc >= 1) { const u = g.foes.filter(q => q.s === 'up' && q.a.th < 0 && !q.th), v = u.filter(q => seen(q.a.root.position.x, q.a.root.position.z)), r = v.length || g.wait > 1 ? (v.length ? v : u) : v; g.wait = v.length ? 0 : g.wait + dt; if (r.length) { const q = r[Math.floor(Math.random() * r.length)]; q.a.throwIt(); q.th = .34; g.acc -= 1; } else g.acc = Math.min(g.acc, 5); } yetiStep(dt); if (g.t <= 0) return finish(true); }
  else if (g.y_) yetiStep(dt);
  for (const q of g.foes) { foe(q, dt); if (q.th) { q.th -= dt; if (q.th <= 0) { q.th = 0; if (q.a && !g.over) launch(q.a); } } }
  for (const b of g.balls) { b.k += dt / b.T; const k = Math.min(1, b.k); if (k < .82) b.e.lerp(aimAt(b.sx, (1 - b.k) * b.T), Math.min(1, dt * 5)); const p = b.o.position.lerpVectors(b.s, b.e, k); p.y += b.h * 4 * k * (1 - k); const bw = b.bx * Math.sin(k * PI); p.x += bw * Math.cos(g.yaw); p.z -= bw * Math.sin(g.yaw); const sb = b.o.a || b.o; sb.rotation.x += dt * 6; sb.rotation.y += dt * (b.gift ? 2 : 3); b.tr -= dt; if (b.tr < 0) { b.tr = .045; dust.add(p, V((Math.random() - .5) * .7, .5, (Math.random() - .5) * .7), b.gift ? .07 : .025 + Math.random() * .04, .5, b.gift ? ['#ffd34d', '#ff7a90', '#ffffff'][Math.floor(Math.random() * 3)] : '#ffffff'); } if (b.k >= 1 && !b.hit && !g.over) { if (b.aim) { b.k = .999; continue; } b.dead = true; if (b.gift) { burst(p, 8, 2, .07); continue; } if (Math.hypot(b.e.x - g.x, b.e.z - g.z) > 1.45) { burst(p, 14, 4, .1); puff(p, 1.2); pop(p, 'Desviaste-te!'); continue; } g.hp--; g.streak = 0; g.shake = 1; g.me.hit = .5; burst(p, 26, 5, .09); puff(p, 1.4); splat(); pop([W / 2, H * .3], '−⅓ vida', 'r'); snd.play('hurt'); const h = $('#hearts'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); } }
  for (const s of g.shots) { s.k += dt / s.T; const e = s.b && !s.b.dead ? s.b.o.position : s.e; s.o.position.lerpVectors(s.a, e, Math.min(1, s.k)); if (s.k >= 1) { s.dead = true; if (s.b && !s.b.dead) { s.b.hit = s.b.dead = true; const p = s.b.o.position; if (s.b.gift) { g.hp = Math.min(HP, g.hp + 1); burst(p, 34, 6, .12, ['#ffd34d', '#ff5a78', '#ffffff', '#7df09a']); pop(p, '+⅓ vida', 'g'); snd.play('gift'); ariel.hop = 1; } else { g.pts += PTS; g.hits++; g.streak++; burst(p, 30, 6, .1); for (let i = 0; i < 3; i++) puff(p, 1.1 + i * .3, .45 + i * .12); pop(p, '+' + PTS); snd.play('hit'); if (g.streak % 5 === 0) { ariel.hop = 1; g.smile = 1.1; } } } else { burst(s.o.position, 9, 2.4, .07); puff(s.o.position, .7); } } }
  for (const a of [g.balls, g.shots]) for (let i = a.length; i--;) if (a[i].dead) { world.scene.remove(a[i].o); a.splice(i, 1); }
  if (!g.over && g.hp <= 0) return finish(false);
  if (g.smile > 0) { g.smile -= dt; g.me.hy = 1.15; } else g.me.hy = clamp((g.ty || 0) * .8 - .15, -.7, .9);
  let wl = 0, wr = 0; for (const b of g.balls) if (!b.gift && !b.hit && !seen(b.o.position.x, b.o.position.z, 1)) { const [r, f] = rel(b.o.position.x, b.o.position.z); if (f < 3 && f > 0 && Math.abs(r) < 2.5) continue; r < 0 ? wl = 1 : wr = 1; } $('#wl').style.opacity = wl; $('#wr').style.opacity = wr; if (g.walked > 2.5 || g.t < g.r.time - 9) $('#tip').hidden = true;
  const c = g.can; c.rec = Math.max(0, c.rec - dt * 5); c.br.position.z = c.rec * .16; hud();
}
function hud(force) {
  const g = G, q = [g.hp, g.pts, Math.ceil(Math.max(0, g.t))]; if (force) { $('#hearts').innerHTML = Array.from({ length: LIVES }, () => '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.500 1 12 1 7a5.800 5.800 0 0111-2.600A5.800 5.800 0 0123 7c0 5-4 8.500-11 14z" fill="#d5e2ef"/><path class="f" d="M12 21C5 15.500 1 12 1 7a5.800 5.800 0 0111-2.600A5.800 5.800 0 0123 7c0 5-4 8.500-11 14z" fill="#d2304a"/></svg>').join(''); $('#diff').textContent = `${DIFF[dif].name} · Nível ${lvl + 1}`; g.q = []; }
  if (q[0] !== g.q[0]) { [...document.querySelectorAll('#hearts .f')].forEach((f, i) => f.style.clipPath = `inset(0 ${100 - clamp(g.hp - i * 3, 0, 3) / 3 * 100}% 0 0)`); $('#hearts').setAttribute('aria-label', `Vidas: ${Math.floor(g.hp / 3)}${g.hp % 3 ? ` e ${g.hp % 3}/3` : ''}`); } if (q[1] !== g.q[1]) $('#score').textContent = nf.format(g.pts); if (q[2] !== g.q[2]) { $('#clock').textContent = q[2]; $('#clock').classList.toggle('low', q[2] <= 10); } g.q = q;
}
const bestOf = (l, d, n) => db.hist.reduce((m, h) => h.l === l && h.d === d && h.n === n ? Math.max(m, h.p) : m, 0);
function finish(win) {
  const g = G; g.over = true; g.win = win; for (const b of g.balls) { burst(b.o.position, 12, 3, .1); b.dead = true; b.hit = true; } for (const q of g.foes) { q.w = 0; if (q.s === 'up') { q.s = 'hide'; } q.th = 0; } hud();
  db.best ||= {}; const bk = [land, dif, lvl].join('.'), old = Math.max(db.best[bk] || 0, bestOf(land, dif, lvl)); db.best[bk] = Math.max(old, g.pts);
  const idx = dif * LEVELS + lvl, total = DIFF.length * LEVELS; let fresh = false; if (win && lvl + 1 < LEVELS && unlocked(land, dif) < lvl + 1) { db.un[land + '.' + dif] = lvl + 1; fresh = true; }
  db.hist.unshift({ t: Date.now(), c: g.f.id, l: land, d: dif, n: lvl, p: g.pts, w: win ? 1 : 0 }); db.hist.length = Math.min(db.hist.length, 300); save();
  setTimeout(() => {
    if (G !== g) return; mode = 'end'; g.me.hit = 0; g.me.hx = g.me.hy = 0; g.me.set(win ? 'cheer' : 'sad'); g.x = g.y = g.z = g.yaw = 0; for (const q of g.foes) if (q.a) { world.scene.remove(q.a.root); q.a = null; q.s = 'out'; } g.rig.position.set(0, 0, 0); g.rig.rotation.y = 0; world.follow(0, 0); $('#wl').style.opacity = $('#wr').style.opacity = 0; g.me.root.position.set(-.12, 0, 0); g.me.root.rotation.y = 0; ariel.v = 0; ariel.set(win ? 'cheer' : 'sad'); ariel.root.position.set(.85, 0, .35); ariel.root.rotation.y = -.3; g.can.root.position.set(-1.25, 0, -.9); g.can.root.rotation.y = -.5; frame(true); cam.position.z += 1.2; snd.hush(true); snd.play(win ? 'win' : 'lose'); setTimeout(() => { if (G === g || !G) snd.hush(false); }, win ? 3400 : 2900);
    const last = idx === total - 1; $('#etit').textContent = win ? 'Ganhaste!' : 'Ficaste sem vidas'; $('#emsg').textContent = win ? (fresh ? `Desbloqueaste o nível ${lvl + 2}!` : lvl === LEVELS - 1 ? `Venceste o último nível de ${DIFF[dif].name}!` : 'Resististe até ao fim!') : `Faltavam ${Math.ceil(g.t)} s. Tenta outra vez!`; $('#epts').textContent = nf.format(g.pts); $('#ehit').textContent = g.hits; $('#ebest').textContent = nf.format(Math.max(old, g.pts));
    $('#enext').textContent = win && !last ? (lvl === LEVELS - 1 ? `Passar a ${DIFF[dif + 1].name}` : 'Nível seguinte') : win ? 'Escolher cenário' : 'Tentar outra vez'; $('#enext').onclick = () => { snd.play('click'); if (win && !last) startGame(land, Math.floor((idx + 1) / LEVELS), (idx + 1) % LEVELS); else if (win) leave('lands'); else startGame(land, dif, lvl); }; $('#eagain').hidden = !win; $('#eagain').parentNode.style.gridTemplateColumns = win ? '' : '1fr'; ui('end');
  }, win ? 350 : 700);
}
let cft = 0; function confetti(dt) { cft -= dt; if (cft > 0) return; cft = .07; for (let i = 0; i < 5; i++) conf.add(V((Math.random() - .5) * 5, 4.1 + Math.random(), Math.random() * 2.6 - .8), V((Math.random() - .5) * 2, -.6, 0), .09 + Math.random() * .06, 3.2, ['#ff4d6a', '#ffd34d', '#4db8ff', '#6fe08a', '#c58bff', '#ff9a3d'][Math.floor(Math.random() * 6)]); }

// ---------- ciclo ----------
const clock = { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }; let paused = false, slow = 0, slowN = 0;
function loop() {
  const raw = clock.getDelta(), dt = Math.min(.05, raw); if (mode === "boot" || mode === 'load') return;
  if (mode === 'game' && !paused) { slow += raw; if (++slowN === 90) { if (slow / 90 > .027 && dpr > 1) { dpr = Math.max(1, dpr - .4); R.setPixelRatio(dpr); R.setSize(W, H, false); world.setPx(px()); } slow = slowN = 0; } }
  if (mode === 'game' && G && !paused) chase(dt); const k = Math.min(1, dt * goal.k); cam.position.lerp(goal.p, k); look.lerp(goal.l, k); cam.fov = lerp(cam.fov, goal.fov, k); offX = lerp(offX, goal.ox, k); offY = lerp(offY, goal.oy, k);
  const sh = G && mode === 'game' ? G.shake * .16 : 0, t = performance.now() / 1000; cam.lookAt(look.x + Math.sin(t * 61) * sh, look.y + Math.cos(t * 53) * sh, look.z); cam.setViewOffset(W, H, -offX * W, offY * H, W, H);
  if (mode === 'lands' || mode === 'levels') return;
  if (mode === 'chars') { if (!paused) { shown.wt -= dt; if (shown.pose === 'wave' && shown.wt < 0) shown.set('idle'); if (!drag) spin = lerp(spin, Math.sin(t * .6) * .28, Math.min(1, dt * 2.2)); shown.root.rotation.y = spin; shown.update(dt); ariel.roam(dt, around, .75); ariel.update(dt); stage.update(dt); } stage.setPx(px()); stage.eye(cam.position); R.render(stage.scene, cam); return; }
  if (!world || !G) return;
  if (!paused) { world.update(dt); if (mode === 'game') gameStep(dt); else { if (G.y_) { world.scene.remove(G.y_.a.root); G.y_ = null; } if (G.win) confetti(dt); for (const b of G.balls.splice(0)) world.scene.remove(b.o); for (const s of G.shots.splice(0)) world.scene.remove(s.o); } G.me.update(dt); ariel.update(dt); dust.update(dt); conf.update(dt); puffStep(dt); if (mode === 'game') world.follow(G.x, G.z); }
  world.eye(cam.position); R.render(world.scene, cam);
}

// ---------- ecrãs ----------
const TABS = ['chars', 'lands', 'levels'];
function ui(s) { const m = TABS.includes(s); $('#menu').hidden = !m; $('#menu').classList.toggle('flat', s !== 'chars'); for (const q of TABS) $('#' + q).hidden = q !== s; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === s)); $('#end').hidden = s !== 'end'; $('#top').hidden = s === 'load'; for (const q of ['quit', 'pause', 'hud', 'joy']) $('#' + q).hidden = s !== 'game'; $('#hint').hidden = s !== 'chars' || !hint; if (s !== 'game') { $('#tip').hidden = true; joyOff(); } }
function go(s) { mode = s; if (TABS.includes(s)) db.tab = s; if (s === 'chars') { frame(true); showChar(ci, true); } if (s === 'lands') cards(); if (s === 'levels') levels(); ui(s); }
const leave = s => { clearGame(); snd.hush(false); paused = false; $('#wl').style.opacity = $('#wr').style.opacity = 0; go(s); };
function cards() { $('#cards').innerHTML = ''; for (const l of LANDS) { const b = document.createElement('button'); b.className = 'land' + (l.id === land ? ' sel' : ''); b.style.backgroundImage = `url(${l.id}.jpg)`; b.innerHTML = `<span><b>${l.name}</b>${l.desc}</span>`; b.onclick = () => { snd.play('click'); land = db.land = l.id; save(); go('levels'); }; $('#cards').append(b); } }
function levels() {
  $('#pick').textContent = `${FAMILY[ci].name} · ${LANDS.find(l => l.id === land).name}`; $('#lv').innerHTML = '';
  DIFF.forEach((d, i) => { const c = document.createElement('div'); const o = unlocked(land, i); c.className = 'dif'; c.innerHTML = `<h3>${d.name}</h3><p>${d.desc}</p><div></div>`; for (let n = 0; n < LEVELS; n++) { const x = n, b = document.createElement('button'), h = db.best?.[[land, i, n].join('.')] || 0; b.disabled = x > o; if (x === o) b.className = 'cur'; b.innerHTML = x > o ? svg('lock') : `${n + 1}${h ? `<small>${h}</small>` : ''}`; b.setAttribute('aria-label', `${d.name}, nível ${n + 1}${x > o ? ', bloqueado' : ''}`); b.onclick = () => { snd.play('click'); startGame(land, i, n); }; c.lastChild.append(b); } $('#lv').append(c); });
}
const modal = h => { $('#mb').innerHTML = h; $('#modal').hidden = false; $('.paper').scrollTop = 0; paused = true; $('#mx').hidden = false; }, shut = () => { $('#modal').hidden = true; paused = false; clock.getDelta(); };
function info() {
  modal(`<div class="app"><img src="icon-192.png" alt=""><div><h2>Snow battle</h2><p>Versão ${ver}</p><p>Autor: Helder Ferreira</p></div></div>
<h3>Como jogar</h3><ul><li>Escolhe a personagem, o cenário, a dificuldade e o nível.</li><li><b>Caminhar:</b> arrasta o comando redondo no canto inferior esquerdo.</li><li><b>Olhar à volta:</b> arrasta o dedo no cenário.</li><li><b>Disparar:</b> toca numa bola de neve para a acertares com o teu canhão antes que chegue a ti.</li><li>Uma seta vermelha avisa quando vem uma bola de fora do ecrã. Também te podes desviar.</li><li>Cada bola acertada vale <b>10 pontos</b>.</li><li>Começas com <b>5 vidas</b>. Cada bola que te atinge tira <b>⅓ de vida</b>.</li><li>Às vezes aparece um <b>yeti com gorro de Pai Natal</b> que te atira um presente. Acerta-lhe para recuperares ⅓ de vida.</li><li>Aguenta até o tempo acabar para venceres e desbloqueares o nível seguinte dessa dificuldade.</li><li>Podes jogar em qualquer dificuldade desde o início.</li></ul>
<h3>Dificuldade</h3><ul><li><b>Iniciado:</b> ritmo normal.</li><li><b>Avançado:</b> mais 50% de bolas e de velocidade.</li><li><b>Especialista:</b> o dobro das bolas e da velocidade.</li></ul>
<button class="btn" id="ms"></button><button class="btn red" id="mu">Forçar atualização</button><p class="msg" id="mm" role="status"></p>`);
  const l = () => $('#ms').textContent = db.on ? 'Desligar som e música' : 'Ligar som e música'; l(); $('#ms').onclick = () => { sound(); l(); };
  $('#mu').onclick = async () => { const b = $('#mu'), m = t => { const e = $('#mm'); if (e) e.textContent = t; }; b.disabled = true; m('A transferir a versão mais recente…'); try { await install(); m('Atualizado. A reiniciar…'); await wait(500); location.reload(); } catch { m(navigator.onLine === false ? 'Sem ligação à Internet. Tenta mais tarde.' : 'Não foi possível atualizar. Verifica a ligação e tenta outra vez.'); b.disabled = false; } };
}
function history_() {
  const h = db.hist, top = Object.values(db.best || {}).reduce((a, b) => Math.max(a, b), 0); modal(`<h2>Histórico</h2>${h.length ? `<p class="tot">Recorde: <b>${nf.format(top)}</b> pontos<br>Jogos guardados: <b>${h.length}</b> · Vitórias: <b>${h.filter(q => q.w).length}</b></p><div id="hl"></div>` : '<p>Ainda não há pontuações. Joga o primeiro nível e ela aparece aqui.</p>'}`);
  const f = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); h.slice(0, 100).forEach(q => { const c = FAMILY.find(x => x.id === q.c) || FAMILY[0], d = document.createElement('div'); d.className = 'hi'; d.append(face(c.id)); d.insertAdjacentHTML('beforeend', `<p>${LANDS.find(l => l.id === q.l)?.name}<br><small>${DIFF[q.d].name} · Nível ${q.n + 1}<br>${f.format(q.t)}</small></p><b>${nf.format(q.p)}<br><small class="${q.w ? 'w' : 'l'}">${q.w ? 'Vitória' : 'Derrota'}</small></b>`); $('#hl').append(d); });
}
function pauseMenu() { modal(`<h2>Em pausa</h2><button class="btn red" id="p1">Continuar</button><button class="btn" id="p2">Recomeçar nível</button><button class="btn" id="p3">Escolher outro nível</button><button class="btn" id="p4">Sair para o menu principal</button>`); $('#mx').hidden = true; $('#p1').onclick = shut; $('#p2').onclick = () => { shut(); startGame(land, dif, lvl); }; $('#p3').onclick = () => { shut(); leave('levels'); }; $('#p4').onclick = () => { shut(); leave('chars'); }; }
function quitMenu() { modal(`<h2>Sair do jogo?</h2><p>A pontuação deste nível não fica guardada.</p><button class="btn red" id="q1">Sair para o menu principal</button><button class="btn" id="q2">Continuar a jogar</button>`); $('#mx').hidden = true; $('#q1').onclick = () => { shut(); leave('chars'); }; $('#q2').onclick = shut; }
const icons = () => { $('#snd').innerHTML = svg(db.on ? 'on' : 'off'); $('#snd').setAttribute('aria-label', db.on ? 'Desligar som' : 'Ligar som'); }, sound = () => { db.on = !db.on; snd.setOn(db.on); if (db.on) snd.unlock(); save(); icons(); };
$('#quit').innerHTML = svg('x') + 'Sair'; $('#b1').innerHTML = svg('back') + 'Personagens'; $('#b2').innerHTML = svg('back') + 'Cenários'; $('#pause').innerHTML = svg('pause'); $('#inf').innerHTML = svg('info'); $('#mx').innerHTML = svg('x'); $('#prev').innerHTML = svg('back'); $('#nxt').innerHTML = svg('next'); icons(); snd.setOn(db.on);
const tap = (s, f) => $(s).onclick = () => { snd.play('click'); f(); };
tap('#quit', quitMenu); tap('#b1', () => go('chars')); tap('#b2', () => go('lands')); document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { snd.play('click'); if (b.dataset.t !== mode) go(b.dataset.t); }); tap('#pause', pauseMenu); tap('#inf', info); $('#snd').onclick = sound; tap('#mx', shut); tap('#prev', () => showChar(ci - 1)); tap('#nxt', () => showChar(ci + 1)); tap('#go1', () => go('lands')); tap('#hist', history_); tap('#eagain', () => startGame(land, dif, lvl)); tap('#elev', () => leave('chars'));
$('#modal').onclick = e => { if (e.target.id === 'modal' && !$('#mx').hidden) shut(); };
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => db.on && snd.unlock(), { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { snd.sleep(document.hidden); if (document.hidden && mode === 'game' && G && !G.over && $('#modal').hidden) pauseMenu(); });
for (const e of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(e, q => q.preventDefault());

// ---------- instalar e atualizar ----------
let ask = null, onAsk = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; onAsk?.(); });
let ver = '1.3.2', hint = false; const swOK = 'serviceWorker' in navigator && 'caches' in window;
async function net(u, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store', signal: c.signal }); if (!r.ok) throw Error(u); return r; } finally { clearTimeout(t); } }
const clean = async r => new Response(await r.blob(), { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
async function install() { // descarrega tudo primeiro e só depois substitui
  const txt = await (await net('version.json', 8000)).text(), v = JSON.parse(txt), all = await Promise.all(v.files.map(async f => [f, await clean(await net(f, 60000))])); if (!swOK) return v.version;
  const c = await caches.open('snow-app-2'); for (const [f, r] of all) await c.put(f, r); await c.put('version.json', new Response(txt, { headers: { 'Content-Type': 'application/json' } })); try { await (await navigator.serviceWorker.getRegistration())?.update(); } catch { } return v.version;
}
const register = () => { if (swOK) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }); };
async function update(say) {
  try { ver = (await (await fetch('version.json')).json()).version; } catch { } document.querySelectorAll('[data-ver]').forEach(e => e.textContent = ver);
  try { const v = (await (await net('version.json', 4000)).json()).version; if (v !== ver) { let done; try { done = sessionStorage.getItem('snow-upd') === v; sessionStorage.setItem('snow-upd', v); } catch { } if (!done) { say(`A instalar a versão ${v}…`); await install(); location.reload(); return new Promise(() => { }); } } return 'Tens a versão mais recente'; } catch { return 'Sem ligação: podes jogar na mesma'; }
}
(async () => {
  const bar = p => $('#bar').style.width = p + '%', say = t => $('#stat').textContent = t, t0 = Date.now(); bar(15);
  const up = update(say); await wait(60); resize(); stage = makeStage(); bar(30); await wait(20); for (const f of FAMILY) { actor(f.id); bar(30 + FAMILY.indexOf(f) * 4.5); await wait(10); } ariel = new Ariel(); portraits(); bar(76); for (let i = 1; i < 4; i++) { splats.push(makeSplat(i * 5)); await wait(5); } bar(88);
  FAMILY.forEach((f, i) => { const b = document.createElement('button'); b.append(face(f.id)); b.setAttribute('aria-label', f.name); b.onclick = () => { snd.play('click'); showChar(i); }; $('#chips').append(b); });
  const msg = await up; window.__pronto = true; $('#again')?.remove(); bar(100); say(msg); go('chars'); R.setAnimationLoop(loop); await wait(Math.max(500, 2000 - (Date.now() - t0)));
  // o iOS só deixa tocar música depois de um toque: se for preciso, pede-o aqui para a música começar logo à entrada
  if (db.on) { snd.unlock(); await wait(250); if (snd.state() !== 'running') { $('#barw').hidden = true; $('#enter').hidden = false; await new Promise(r => { $('#splash').onclick = r; }); snd.unlock(); } }
  snd.begin(); setTimeout(register, 1500); // só depois de o menu estar pronto
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), alone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches, emb = window.top !== window;
  if (ios && !alone && !emb) { hint = true; $('#hint').innerHTML = 'Para instalares: toca em <b>Partilhar</b> e depois em <b>Adicionar ao ecrã principal</b>.<button>Agora não</button>'; $('#hint button').onclick = () => { hint = false; $('#hint').hidden = true; }; }
  // Android: botão de instalar, e botão "voltar" do telemóvel a navegar dentro do jogo
  const offer = () => { if (!ask || alone || emb) return; hint = true; $('#hint').innerHTML = 'Instala o jogo para jogares sem Internet.<button>Instalar</button><button>Agora não</button>'; const [a, b] = $('#hint').querySelectorAll('button'), off = () => { hint = false; $('#hint').hidden = true; }; a.onclick = async () => { const q = ask; ask = null; off(); try { await q.prompt(); } catch { } }; b.onclick = off; $('#hint').hidden = mode !== 'chars'; }; onAsk = offer; offer(); addEventListener('appinstalled', () => { ask = null; hint = false; $('#hint').hidden = true; });
  if (/Android/.test(navigator.userAgent) && !emb) { const arm = () => history.pushState({ jogo: 1 }, ''); arm(); addEventListener('popstate', () => { if (!$('#modal').hidden) { if ($('#mx').hidden && mode === 'game') { const c = $('#p1') || $('#q2'); c ? c.click() : shut(); } else shut(); arm(); } else if (mode === 'game' && G && !G.over) { quitMenu(); arm(); } else if (mode === 'end' || mode === 'lands') { mode === 'end' ? leave('chars') : go('chars'); arm(); } else if (mode === 'levels') { go('lands'); arm(); } else if (mode === 'load' || mode === 'game') arm(); else history.back(); }); }
  $('#hint').hidden = !hint; $('#splash').style.opacity = 0; $('#splash').style.pointerEvents = 'none'; setTimeout(() => $('#splash').hidden = true, 500);
})();
// para testes
window.__snow = { get G() { return G; }, get mode() { return mode; }, get world() { return world; }, db, finish, startGame, toScr, rules, snd, cam, set pause(v) { paused = v; }, step(n, dt = .033) { for (let i = 0; i < n; i++) { world.update(dt); if (mode === 'game') gameStep(dt); G?.me.update(dt); ariel.update(dt); dust.update(dt); puffStep(dt); if (mode === 'game') { chase(dt); world.follow(G.x, G.z); } } }, stick, keys, get rot() { return rot; }, ariel: () => ariel };
