// Personagens 3D
import * as T from './three.js';
import { Bag, C, mix, sph, ico, box, rbox, cyl, cone, cap, tube, torus, patch, disc, fur, rng, clamp, lerp, smooth, noise, mat, matShiny, matGlow } from './kit.js';
const tc = new T.Color(), PI = Math.PI;

export const FAMILY = [
  { id: 'lurdes', name: 'Avó Lurdes', short: 'Lurdes', cannon: ['#7a1f33', '#f2c14e'], bg: '#f6c9a8' },
  { id: 'alfredo', name: 'Avô Alfredo', short: 'Alfredo', cannon: ['#2b3f66', '#d9a441'], bg: '#e9c9a0' },
  { id: 'helder', name: 'Pai Helder', short: 'Helder', cannon: ['#2c3138', '#f08a3c'], bg: '#cfd9e4' },
  { id: 'ana', name: 'Mãe Ana', short: 'Ana', cannon: ['#4a7fa8', '#f4f1e6'], bg: '#d7e4dc' },
  { id: 'mafalda', name: 'Mafalda', short: 'Mafalda', cannon: ['#e57fa6', '#7c62b8'], bg: '#ffc3d2' },
  { id: 'daniel', name: 'Daniel', short: 'Daniel', cannon: ['#f4f6f8', '#e0392f'], bg: '#b9dcfb' },
  { id: 'ze', name: 'Tio Zé', short: 'Zé', cannon: ['#6f6a3f', '#c3c9d0'], bg: '#e3dcc0' },
  { id: 'ines', name: 'Tia Inês', short: 'Inês', cannon: ['#9c2230', '#f1e4cb'], bg: '#f3cdbb' },
  { id: 'ida', name: 'Avó Ida', short: 'Ida', cannon: ['#5f4088', '#f0953a'], bg: '#dccbec' },
  { id: 'manuel', name: 'Avô Manuel', short: 'Manuel', cannon: ['#27324f', '#f4f6f8'], bg: '#c6d3e6' },
];

// ---------- cabeça ----------
const mkH = o => { const H = { a: .46, b: .5, c: .43, jaw: .08, ...o }; H.ax = y => H.a * (1 - H.jaw * y / H.b); H.z = (x, y) => H.c * Math.sqrt(Math.max(.0004, 1 - (x / H.ax(y)) ** 2 - (y / H.b) ** 2)); H.s = (x, y, o = 0) => [x * (1 + o * .6), y, H.z(x, y) + o]; return H; };
const warp = (H, t, nu = 56, nv = 40) => {
  let g = new T.SphereGeometry(1, nu, nv); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-4);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = t ? t(x, y, z) : 0, Y = y * H.b;
    a.setXYZ(i, x * (H.ax(Y) + k), Y + y * k, z * (H.c + k));
  }
  g.computeVertexNormals(); return g;
};
function head(b, H, o) {
  const A = C(o.skin), B = C(o.blush || '#e8806a'), D = C(o.stubbleCol || '#7d6a5c');
  b.add(warp(H), (x, y, z) => {
    tc.copy(A); if (z > 0) {
      const g = Math.exp(-(((Math.abs(x) - .25) / .1) ** 2 + ((y + .1) / .085) ** 2)); tc.lerp(B, g * (o.bl ?? .55));
      if (o.stubble) { const m = smooth(-.1, -.2, y - Math.abs(x) * .28) * smooth(0, .12, z); tc.lerp(D, m * o.stubble); }
    } return tc;
  });
  for (const s of [-1, 1]) { b.add(sph(14), o.skin, { p: [s * H.ax(0) * 1.01, -.03, -.03], s: [.06, .12, .085], r: [0, s * .35, s * -.12] }); b.add(sph(10), mix(o.skin, '#c96f55', .45).clone ? '#' + mix(o.skin, '#c96f55', .4).getHexString() : o.skin, { p: [s * H.ax(0) * 1.06, -.03, .0], s: [.03, .07, .05], r: [0, s * .35, 0] }); }
  const n = o.nose || .07, nc = '#' + mix(o.skin, '#e0664f', o.noseRed ?? .28).getHexString();
  b.add(sph(16), nc, { p: [0, -.06, H.z(0, -.06) + n * .35], s: [n * 1.05, n * .9, n] });
  if (n > .07) for (const s of [-1, 1]) b.add(sph(10), nc, { p: [s * n * .85, -.075, H.z(0, -.06) + n * .1], s: n * .55 });
  if (o.lines) for (const s of [-1, 1]) b.add(tube([H.s(s * .12, -.08, .004), H.s(s * .185, -.15, .004), H.s(s * .2, -.215, .004)], .006, 10), '#c98563');
  if (o.forehead) for (let i = 0; i < o.forehead; i++) b.add(tube([H.s(-.15, .27 + i * .05, .001), H.s(0, .285 + i * .05, .001), H.s(.15, .27 + i * .05, .001)], .005, 12), '#cf8f6c');
}
function eyes(b, H, o = {}) { // centradas em y=0
  const y = o.y ?? .05, w = o.w ?? .07, h = o.h ?? .085, X = o.x ?? .165;
  for (const s of [-1, 1]) {
    const z = H.z(s * X, y), r = [0, s * .32, 0], at = (dx, dy, dz) => [s * X + Math.sin(s * .32) * dz + dx, dy, z + dz * .95 - dx * s * .3];
    b.add(sph(18), '#ffffff', { p: at(0, 0, -.008), s: [w, h, .035], r });
    b.add(sph(16), o.iris || '#5a3320', { p: at(-s * .006, -.003, .014), s: [w * .66, h * .7, .022], r });
    b.add(sph(12), '#140c0a', { p: at(-s * .006, -.003, .025), s: [w * .38, h * .42, .016], r });
    b.add(sph(8), '#ffffff', { p: at(-.006 + .018, .026, .039), s: .016 }); b.add(sph(6), '#ffffff', { p: at(-.03, -.025, .036), s: .008 });
    const L = []; for (let i = 0; i <= 8; i++) { const a = PI * (.06 + .88 * i / 8); L.push(at(Math.cos(a) * w * 1.03, Math.sin(a) * h * 1.02, .012)); }
    b.add(tube(L, o.lid || .009, 12), o.lash || '#2b1a14');
    if (o.lashes) for (let i = 0; i < 3; i++) { const q = at(s * w * (.8 + i * .12), h * (.75 - i * .25), .012); b.add(tube([q, [q[0] + s * .035, q[1] + .03 - i * .008, q[2]]], .006, 3), '#2b1a14'); }
  }
}
const brow = (H, s, o) => { const b = new Bag(), y = o.by ?? .19, pts = []; for (let i = 0; i <= 5; i++) { const k = i / 5, x = s * lerp(.07, .25, k); const q = H.s(x, y + Math.sin(k * 2.35 + .65) * .034 - .012, .012); pts.push([q[0] - s * .16, q[1] - y, q[2]]); } const r = o.bw || .02; b.add(tube(pts, r, 14), o.bcol); for (const k of [0, 5]) b.add(sph(8), o.bcol, { p: pts[k], s: r }); return b.geo(); };
function mouthSmile(H, w = .15, y = -.215, c = .05, col = '#8c3b34') { const b = new Bag(), p = []; for (let i = 0; i <= 10; i++) { const k = i / 5 - 1; p.push(H.s(k * w, y + k * k * c, .008)); } b.add(tube(p, .0115, 24), col); for (const i of [0, 10]) b.add(sph(8), col, { p: p[i], s: .014 }); b.add(tube([H.s(-.05, y - .055, .002), H.s(0, y - .06, .002), H.s(.05, y - .055, .002)], .008, 8), '#d98a70'); return b.geo(); }
function mouthOpen(H, w = .155, y = -.19, d = .15, teeth = .3) {
  const b = new Bag(), top = x => y + x * x * .035, bot = x => top(x) - d * Math.sqrt(Math.max(0, 1 - x * x));
  const f = (v0, v1, o) => (u, v) => { const x = (u * 2 - 1) * .995; return H.s(x * w, lerp(bot(x), top(x), lerp(v0, v1, v)), o); };
  b.add(patch(f(0, 1, .006), 22, 8), '#6b1f22');
  const clip = (x, t) => Math.max(bot(x), top(x) - t);
  b.add(patch((u, v) => { const x = (u * 2 - 1) * .93; return H.s(x * w, lerp(clip(x, d * teeth * 1.5), top(x) - .006, v), .012); }, 20, 3), '#fffdf6');
  if (teeth < .5) b.add(disc((x, yy) => H.s(x * w * .5, y - d * .78 + yy * d * .17, .011), 1, 16), '#e8797a');
  const L = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * PI * 2, x = Math.cos(a); L.push(H.s(x * w, a < PI ? top(x) : bot(x), .01)); } L.pop();
  b.add(tube(L, .006, 48, true), '#b0584a'); return b.geo();
}
function mouthSad(H, w = .11, y = -.25) { const b = new Bag(), p = []; for (let i = 0; i <= 8; i++) { const k = i / 4 - 1; p.push(H.s(k * w, y - k * k * .05, .008)); } b.add(tube(p, .013, 20), '#8c3b34'); return b.geo(); }
function glasses(b, H, o) {
  const X = o.x || .174, y = o.y ?? .045, w = (o.w || .125) + .016, h = o.h || .088, z = H.z(.1, y) + .055, pw = o.pw || 4;
  for (const s of [-1, 1]) {
    const L = [], top = [], bt = []; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, c = Math.cos(a), q = Math.sin(a); const x = Math.sign(c) * Math.abs(c) ** (2 / pw) * w, yy = Math.sign(q) * Math.abs(q) ** (2 / pw) * h * (q < 0 ? .95 : 1); const pt = [s * X + x, y + yy, z - Math.abs(s * X + x) * .16]; L.push(pt); (q >= -.3 ? top : bt).push(pt); }
    if (o.half) { b.add(tube(L, .005, 50, true), '#c9bdb4'); b.add(tube([L[26], ...L.slice(0, 16)], .0115, 40), o.col); } else b.add(tube(L, o.r || .014, 56, true), o.col);
    b.add(tube([[s * (X + w), y + .045, z - .05], [s * (H.ax(0) * .84 + .012), y + .045, .24], [s * (H.ax(0) * .97 + .015), y + .04, .1], [s * (H.ax(0) + .03), y + .03, -.02]], o.half ? .009 : .013, 10), o.col);
  }
  b.add(tube([[-(X - w), y + .035, z - .005], [0, y + .055, z + .015], [X - w, y + .035, z - .005]], o.half ? .008 : .013, 8), o.col);
}
const strand = (c1, c2, f = 26) => (x, y, z) => mix(c1, c2, noise(Math.atan2(x, z + .001) * f * .6 + y * 2, y * 2.2 + 9) * 1.1 - .1);
const hairShell = (b, H, t, col) => b.add(warp(H, t, 84, 60), col);

// madeixa: tubo que nasce fino, engrossa e acaba em ponta
const wisp = (pts, r, seg = 18, _c, n = 7) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), g = new T.TubeGeometry(c, seg, r, n, false), a = g.attributes.position; for (let i = 0; i <= seg; i++) { const k = i / seg, q = c.getPointAt(k), f = Math.max(.02, Math.min(1, .25 + k * 3.2) * Math.pow(1 - k ** 2.6, .75) * 1.15); for (let j = 0; j <= n; j++) { const v = i * (n + 1) + j; a.setXYZ(v, q.x + (a.getX(v) - q.x) * f, q.y + (a.getY(v) - q.y) * f, q.z + (a.getZ(v) - q.z) * f); } } return g; };
// ---------- corpo ----------
const prof = (pts) => { const f = y => { for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const k = clamp((y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])), s = k * k * (3 - 2 * k); return lerp(pts[i - 1][1], pts[i][1], s); } return pts[pts.length - 1][1]; }; f.y0 = pts[0][0]; f.y1 = pts[pts.length - 1][0]; f.d = .8; f.s = (x, y, o = 0) => { const r = f(y); return [x, y, r * f.d * Math.sqrt(Math.max(.02, 1 - (x / r) ** 2)) + o]; }; return f; };
const torso = (b, f, col) => { const p = []; for (let i = 0; i <= 24; i++) { const y = lerp(f.y0, f.y1, i / 24); p.push(new T.Vector2(f(y), y)); } p.unshift(new T.Vector2(.001, f.y0)); p.push(new T.Vector2(.001, f.y1)); const g = new T.LatheGeometry(p, 36); g.scale(1, 1, f.d); g.computeVertexNormals(); b.add(g, col); };
const arm = (o) => { const b = new Bag(), L = o.len || .4; // pende para -y
  if (o.short) { b.add(cap(.1, .1), o.sleeve, { p: [0, -.07, 0] }); b.add(torus(.088, .014), o.trim || o.sleeve, { p: [0, -.165, 0], r: [PI / 2, 0, 0] }); b.add(cap(.062, L - .16), o.skin, { p: [0, -.2, .012] }); }
  else { b.add(cap(.1, L * .42), o.sleeve, { p: [0, -L * .25, 0] }); b.add(cap(.086, L * .36), o.sleeve, { p: [0, -L * .66, .03], r: [-.16, 0, 0] }); b.add(torus(.072, .022), o.cuff || o.sleeve, { p: [0, -L * .9, .055], r: [PI / 2 - .16, 0, 0] }); }
  if (o.wrap) { b.add(cap(.125, o.wrap), '#a82231', { p: [0, -.02 - o.wrap / 2, 0], s: [1.03, 1, 1.08] }); const r = rng(o.side + 5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, y = -.02 - r() * o.wrap; b.add(sph(6), i % 3 ? '#e9dcc4' : '#7d1523', { p: [Math.cos(a) * .127, y, Math.sin(a) * .133], s: [.011, .015, .011] }); } }
  b.add(sph(14), o.skin, { p: [0, -L - .05, .07], s: [.07, .08, .072] }); b.add(cap(.022, .05, 8), o.skin, { p: [.045 * (o.side || 1), -L - .03, .115], r: [.5, 0, .3] }); for (let i = 0; i < 3; i++) b.add(sph(8), o.skin, { p: [(i - 1) * .034, -L - .1, .1], s: .026 });
  return b.geo(); };
const leg = (o) => { const b = new Bag(), h = .42; b.add(cyl(o.r || .115, (o.r || .115) * .86, h, 14), o.col, { p: [0, -h / 2, 0] }); if (o.stripe) b.add(box(), o.stripe, { p: [(o.r || .115) * .93 * o.side, -h / 2, 0], s: [.02, h, .035], r: [0, 0, .035 * o.side] }); b.add(torus((o.r || .115) * .86, .018), o.col, { p: [0, -h + .03, 0], r: [PI / 2, 0, 0] });
  b.add(sph(16), o.shoe, { p: [0, -h - .01, .055], s: [.115, .085, .18] }); b.add(rbox(.22, .05, .36, .02), o.sole || '#f5f5f2', { p: [0, -h - .065, .055] }); for (let i = 0; i < 3; i++) b.add(box(), o.lace || '#ffffff', { p: [0, -h + .065 - i * .018, .085 + i * .04], s: [.09, .012, .014], r: [.4, 0, 0] }); return b.geo(); };
const neck = (b, skin, r = .13) => b.add(cyl(r, r * 1.1, .2, 16), skin, { p: [0, 1.06, 0] });

const rocket = (b, S, cx, cy, k, rot) => { // foguetão em relevo
  const R = (x, y, o) => { const c = Math.cos(rot), s = Math.sin(rot); return S(cx + (x * c - y * s) * k, cy + (x * s + y * c) * k, o); };
  const fl = (col, w, h, y, o) => b.add(disc((x, yy) => R(x * w, y + yy * h * (1 - .25 * Math.abs(x)), o), 1, 14), col);
  fl('#f59b2e', .22, .34, -1.0, .006); fl('#ffe17a', .12, .2, -.95, .009);
  for (const s of [-1, 1]) b.add(patch((u, v) => R(s * lerp(.25, lerp(.72, .4, v), u) * (1), lerp(-.85, -.1, v) - (s > 0 ? u : u) * .1, .009).map((q, i) => q), 3, 3), '#d93a33');
  b.add(patch((u, v) => { const x = u * 2 - 1; return R(s01(v) * x * .36, lerp(-.75, .55, v), .013 + .012 * (1 - x * x)); }, 8, 8), '#f7f8fa');
  b.add(patch((u, v) => { const x = u * 2 - 1; return R(.32 * (1 - v) ** .6 * x, lerp(.5, 1, v), .014 + .012 * (1 - x * x)); }, 8, 5), '#d93a33');
  fl('#5b6b82', .19, .2, .18, .03); fl('#8fd0f5', .13, .14, .18, .034);
};
const s01 = v => .82 + .18 * Math.sin(v * PI);
const star = (b, S, x, y, r, col = '#ffd76a') => b.add(disc((a, c) => { const m = Math.max(.25, Math.abs(Math.abs(a) - Math.abs(c)) ** .9); return S(x + a * r * m, y + c * r * m, .007); }, 1, 16), col);

const GEO = {};
function family(id) {
  const P = { scale: 1 }, t = new Bag(), h = new Bag(), e = new Bag(); let H, o, F, r = rng(7), A = {}, L = {};
  if (id === 'lurdes') {
    P.scale = .93; o = { skin: '#f3b78f', blush: '#e9745f', bl: .6, nose: .085, noseRed: .3, lines: 1, forehead: 2, bcol: '#a89b93', bw: .013 }; H = mkH({ a: .47, b: .48, jaw: .1 }); head(h, H, o);
    eyes(e, H, { w: .055, h: .05, lid: .011 }); glasses(h, H, { half: 1, col: '#6d5f58', w: .13 });
    const W = ['#ffffff', '#f4f2f3', '#e7e5ea', '#fbf9f7'];
    hairShell(h, H, (x, y, z) => lerp(-.05, .07, smooth(-.06, .1, Math.max(y - .58 - .1 * x * x, .1 - z) + Math.min(0, (y + .75) * 2))), '#eceaee');
    for (let i = 0; i < 330; i++) { const a = i * 2.39996 + r() * .3, y = lerp(-.8, 1, (i + .5) / 330), k = Math.sqrt(1 - Math.min(1, y * y)) + (y < 0 ? .1 : 0), x = Math.cos(a) * k, z = Math.sin(a) * k; if (z > .22 && y < .62 + .1 * Math.abs(x)) { if (!(Math.abs(x) > .86 && z < .5)) continue; } const R = .49 + r() * .05 + (y < .2 ? .05 * Math.abs(x) : 0), s = .06 + r() * .045; h.add(ico(1), W[i % 4], { p: [x * R * 1.06, y * .5 + .03, z * R * .95], s: [s, s * .85, s], r: [r() * 3, r() * 3, 0] }); if (i % 2) h.add(torus(.04 + r() * .035, .014, 9, 4.2), W[(i + 1) % 4], { p: [x * (R + .05) * 1.06, y * .53 + .03, z * (R + .05) * .95], r: [r() * 3, r() * 3, r() * 3] }); }
    F = prof([[.36, .33], [.62, .37], [.9, .33], [1.02, .22], [1.1, .14]]); torso(t, F, '#7d2338'); neck(t, o.skin); t.add(torus(.15, .035), '#6b1b2e', { p: [0, 1.06, 0], r: [PI / 2, 0, 0] });
    for (let c = -2; c <= 2; c++) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const y = .8 + i * .035; const q = F.s(c * .055 + s * .01, y, .004); t.add(sph(8), s > 0 ? '#8f2c43' : '#83263c', { p: q, s: [.02, .024, .012], r: [0, 0, s * .6 * (i % 2 ? 1 : -1)] }); }
    // casaco preto aberto
    { const pts = []; for (let i = 0; i <= 18; i++) { const y = lerp(.34, 1.05, i / 18); pts.push(new T.Vector2(F(y) + .022, y)); } const g = new T.LatheGeometry(pts, 40, .62, PI * 2 - 1.24); g.scale(1, 1, .82); const g2 = g.clone(); g.computeVertexNormals(); t.add(g, '#2a2726'); for (const s of [-1, 1]) { const e = []; for (let i = 0; i <= 10; i++) { const y = lerp(.35, 1.06, i / 10), R = F(y) + .024; e.push([Math.sin(.62) * R * s, y, Math.cos(.62) * R * .82 + .006]); } t.add(tube(e, .018, 24), '#1d1b1a'); } g2.dispose(); }
    // avental florido
    t.add(patch((u, v) => { const y = lerp(.38, .8, v), w = lerp(.24, .17, v); return F.s((u * 2 - 1) * w, y, .016); }, 14, 10), '#f4efe6'); t.add(patch((u, v) => F.s((u * 2 - 1) * .172, lerp(.79, .825, v), .02), 12, 1), '#2f2d2e');
    for (const s of [-1, 1]) t.add(tube([F.s(s * .15, .82, .018), F.s(s * .14, .95, .02), [s * .12, 1.07, .09]], .014, 10), '#2f2d2e');
    for (const [fx, fy, k] of [[-.15, .7, 1], [-.02, .74, .8], [.11, .68, 1.05], [-.09, .58, .9], [.03, .6, 1.1], [.16, .56, .8], [-.17, .47, 1], [-.03, .46, .9], [.1, .45, 1]]) { for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; t.add(disc((x, y) => F.s(fx + Math.cos(a) * .02 * k + x * .009 * k, fy + Math.sin(a) * .02 * k + y * .009 * k, .019), 1, 7), '#4b4a50'); } t.add(disc((x, y) => F.s(fx + x * .009, fy + y * .009, .021), 1, 8), '#8b8a92'); for (const s of [-1, 1]) t.add(tube([F.s(fx + s * .025, fy - .02, .018), F.s(fx + s * .045, fy - .035, .018), F.s(fx + s * .05, fy - .055, .018)], .0035, 6, false, 4), '#5b5a60'); }
    A = { sleeve: '#2a2726', cuff: '#7d2338', skin: o.skin }; L = { col: '#3c3a44', shoe: '#5b3a2c', sole: '#3a2a22', lace: '#5b3a2c', r: .12 };
  }
  if (id === 'alfredo') {
    P.scale = .97; o = { skin: '#f0b084', blush: '#e5694f', bl: .55, nose: .095, noseRed: .42, lines: 1, forehead: 3, bcol: '#8f8b88', bw: .026, by: .2, stubble: .12, stubbleCol: '#b9a08c' }; H = mkH({ a: .43, b: .52, jaw: .05 }); head(h, H, o); eyes(e, H, { w: .06, h: .062, iris: '#4a2a1a' }); glasses(h, H, { col: '#2a2a31', w: .132, h: .095, r: .016 });
    hairShell(h, H, (x, y, z) => lerp(-.04, .035, smooth(-.06, .2, Math.min(.12 - z, .4 - y - z * .1, y + .5 - Math.max(0, z + .3) * .4))), strand('#8f8d8f', '#c9c7c8', 30));
    F = prof([[.36, .31], [.6, .37], [.88, .34], [1.02, .23], [1.1, .15]]); torso(t, F, '#7f2434'); neck(t, o.skin);
    t.add(torus(.335, .02, 40), '#6d1c2b', { p: [0, .38, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
    for (const s of [-1, 1]) { t.add(patch((u, v) => { const a = s * lerp(.35, 2.6, s > 0 ? u : 1 - u), R = lerp(.175, .215, v); return [Math.sin(a) * R, lerp(1.0, 1.11, v), Math.cos(a) * R * .95 + .01]; }, 16, 5), (x, y) => mix('#8a2a3b', '#64192a', Math.sin(y * 420) * .5 + .5)); t.add(patch((u, v) => { const x = s * lerp(.01, .15, s > 0 ? u : 1 - u); return [x * 1.05, lerp(.99, 1.1, v) + Math.abs(x) * .25 - .02, .215 - Math.abs(x) * .35 + .02]; }, 5, 4), '#fbf8f1'); t.add(tube([[s * .018, .93, .24], [s * .09, 1.0, .225], [s * .17, 1.08, .15]], .011, 10), '#b08a4a'); }
    t.add(patch((u, v) => F.s((u * 2 - 1) * .05 * v, lerp(.9, 1.03, v), .012), 4, 3), '#22304d'); t.add(tube([F.s(0, .94, .012), F.s(0, .8, .012), F.s(0, .7, .012)], .009, 10), '#b08a4a'); t.add(rbox(.03, .05, .015, .006), '#c9a25c', { p: F.s(0, .92, .02) });
    A = { sleeve: '#7f2434', cuff: '#6d1c2b', skin: o.skin }; L = { col: '#4b4f5c', shoe: '#6b4a34', sole: '#33261e', lace: '#3a2a1f' };
  }
  if (id === 'helder') {
    P.scale = 1.03; o = { skin: '#f0b28a', blush: '#e58a6c', bl: .3, nose: .08, noseRed: .2, lines: 1, bcol: '#33221a', bw: .025, by: .2, stubble: .42, stubbleCol: '#7a6250', forehead: 1 }; H = mkH({ a: .42, b: .53, jaw: .05 }); head(h, H, o); eyes(e, H, { w: .06, h: .066, iris: '#4a2a1a' }); glasses(h, H, { col: '#26282e', w: .13, h: .09, r: .016 });
    hairShell(h, H, (x, y, z) => { const f = Math.max(y - .84 - z * .1 + x * x * .05, .12 - z) + Math.min(0, (y + .42) * 2); return lerp(-.045, .032 + .008 * noise(x * 22, z * 22), smooth(-.04, .1, f)); }, strand('#2e1e17', '#4a3226', 40));
    for (const s of [-1, 1]) h.add(sph(10), '#3a281f', { p: [s * .408, .0, .13], s: [.025, .1, .035] });
    for (let i = 0; i < 26; i++) { const x = (r() - .5) * .34, z = .02 + r() * .2, y = Math.sqrt(Math.max(0, 1 - (x / .42) ** 2 - (z / .43) ** 2)) * .53; h.add(cone(.014, .07, 5), '#3a281f', { p: [x, y + .02, z], r: [.7, 0, -x] }); }
    F = prof([[.36, .29], [.6, .31], [.9, .345], [1.02, .23], [1.1, .14]]); torso(t, F, '#26272b'); neck(t, o.skin); t.add(torus(.152, .03), '#1c1d20', { p: [0, 1.055, 0], r: [PI / 2, 0, 0] }); t.add(torus(.285, .02, 40), '#1c1d20', { p: [0, .38, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
    A = { sleeve: '#26272b', cuff: '#1c1d20', skin: o.skin, len: .43 }; L = { col: '#3f5878', shoe: '#e9e7df', sole: '#8fa0b5', lace: '#6b7f98' };
  }
  if (id === 'ana') {
    P.scale = .96; o = { skin: '#f0b28c', blush: '#e98672', bl: .42, nose: .066, lines: 1, bcol: '#3b2a24', bw: .016, by: .18 }; H = mkH({ a: .43, b: .5, jaw: .02 }); head(h, H, o); eyes(e, H, { w: .062, h: .058, lashes: 1, lid: .012, iris: '#3f261b' });
    const shell = (x, y, z) => lerp(-.05, .045, smooth(-.06, .16, Math.max(y - .6 - .1 * Math.max(0, 1 - Math.abs(x) * 2.5), .04 - z) + Math.min(0, (y + .2 - Math.min(0, z) * .45) * 2)));
    hairShell(h, H, shell, (x, y, z) => mix('#2b1d1a', '#4a342c', noise(Math.atan2(x, y + .2) * 13, z * 1.5 + 4)));
    for (let i = 0; i < 8; i++) { const a = (i / 7 * 2 - 1) * 1.2 + (r() - .5) * .1, P = []; for (let k = 0; k <= 7; k++) { const q = lerp(.72 - Math.abs(a) * .2, -.75, k / 7), R = Math.sqrt(1 - q * q), A = a * (1 - k / 7 * .35), n = [Math.sin(A) * R, Math.cos(A) * R * (1 - k / 7 * .25), q], l = Math.hypot(...n), m = n.map(v => v / l); if (shell(...m) < .02) continue; const Y = m[1] * H.b; P.push([m[0] * (H.ax(Y) + .05), Y + m[1] * .05, m[2] * (H.c + .05)]); } if (P.length > 2) h.add(tube(P, i % 3 ? .004 : .007, 16, false, 5), i % 3 ? '#7d7474' : '#aaa3a3'); }
    pony(h, [[0, -.16, -.47], [.1, -.27, -.57], [.2, -.45, -.54], [.27, -.62, -.44]], .11, '#38271f', '#2b1d1a', '#55606b');
    for (const s of [-1, 1]) { h.add(tube([[s * .3, .3, .33], [s * .41, .12, .26], [s * .45, -.1, .2], [s * .41, -.26, .22]], .012, 14), '#3b2a24'); h.add(sph(10), '#f7f4ec', { p: [s * .455, -.155, .02], s: .022 }); }
    F = prof([[.36, .31], [.6, .33], [.88, .3], [1.02, .2], [1.1, .13]]); const g = '#b3b5ba', g2 = '#9b9da4'; torso(t, F, (x, y, z) => mix(g, g2, noise(x * 60, y * 60 + z * 40) * .5)); neck(t, o.skin); t.add(torus(.3, .028, 40), g2, { p: [0, .38, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
    t.add(torus(.18, .065, 28), g, { p: [0, 1.06, -.05], r: [PI / 2 + .28, 0, 0], s: [1, 1.05, 1] }); t.add(sph(16), g, { p: [0, .98, -.24], s: [.2, .16, .1] });
    for (const s of [-1, 1]) { t.add(tube([[s * .07, 1.0, .19], F.s(s * .075, .9, .02), F.s(s * .07, .76, .02)], .011, 10), '#eceded'); t.add(cap(.014, .03, 8), '#d6d7da', { p: F.s(s * .07, .75, .022) }); }
    t.add(patch((u, v) => { const x = u * 2 - 1; return F.s(x * lerp(.17, .12, v), lerp(.45, .62, v), .018); }, 10, 4), g2);
    A = { sleeve: g, cuff: g2, skin: o.skin }; L = { col: '#39506e', shoe: '#f2ece3', sole: '#ffffff', lace: '#d98b8b' };
  }
  if (id === 'mafalda') {
    P.scale = .88; o = { skin: '#f0b189', blush: '#e88770', bl: .4, nose: .06, bcol: '#3f2a20', bw: .021, by: .2 }; H = mkH({ a: .45, b: .49, jaw: .02 }); head(h, H, o); eyes(e, H, { w: .08, h: .095, lashes: 1, lid: .012, iris: '#6b3d22' });
    hairShell(h, H, (x, y, z) => { const part = .05 * Math.exp(-((x / .035) ** 2)) * (z > -.2 ? 1 : 0); return lerp(-.05, .065, smooth(-.05, .14, Math.max(y - .72 + .34 * Math.abs(x), .1 - z) + Math.min(0, (y + .38 - Math.min(0, z) * .25) * 2))) - part; }, strand('#4a2f20', '#7a5238', 20));
    pony(h, [[.05, -.2, -.46], [.18, -.28, -.56], [.3, -.48, -.5], [.36, -.72, -.36], [.42, -.86, -.3]], .125, '#5d3d2a', '#4a2f20', '#2c2f3a');
    for (const s of [-1, 1]) { h.add(tube([[s * .12, .46, .25], [s * .33, .3, .33], [s * .43, .05, .25], [s * .44, -.16, .22], [s * .4, -.33, .25]], .02, 18), '#5d3d2a'); h.add(tube([[s * .2, .42, .27], [s * .38, .22, .29], [s * .46, 0, .2], [s * .47, -.2, .16]], .014, 14), '#6d4a33'); }
    F = prof([[.36, .27], [.6, .28], [.88, .27], [1.0, .19], [1.08, .12]]); torso(t, F, '#fbfbfd'); neck(t, o.skin, .11); t.add(torus(.13, .016), '#e6e8ee', { p: [0, 1.045, 0], r: [PI / 2, 0, 0] });
    t.add(patch((u, v) => F.s(lerp(.075, .15, u), lerp(.76, .87, v), .008), 3, 3), '#2f5fa8'); star(t, (x, y, k) => F.s(x, y, k + .006), .112, .815, .03, '#ffffff');
    t.add(torus(.2, .026, 28, PI * 1.25), '#f09ab5', { p: [0, 1.06, -.03], r: [PI / 2 + .3, 0, PI * .875 + PI] }); for (const s of [-1, 1]) { t.add(cyl(.085, .085, .06, 20), '#f09ab5', { p: [s * .14, .97, .235], r: [PI / 2 - .2, 0, -s * .5] }); t.add(torus(.06, .026, 20), '#6b5196', { p: [s * .125, .97, .268], r: [-.2, s * .5, 0] }); t.add(cyl(.05, .05, .02, 16), '#ffd0de', { p: [s * .13, .97, .27], r: [PI / 2 - .2, 0, -s * .5] }); }
    A = { sleeve: '#fbfbfd', short: 1, skin: o.skin, trim: '#e6e8ee', len: .4 }; L = { col: '#26355a', stripe: '#c9d2e4', shoe: '#ffffff', sole: '#f09ab5', lace: '#7c62b8', r: .105 };
  }
  if (id === 'daniel') {
    P.scale = .76; o = { skin: '#f6bd94', blush: '#f0866c', bl: .5, nose: .05, bcol: '#4a2e1d', bw: .021, by: .22 }; H = mkH({ a: .5, b: .5, c: .46, jaw: .04 }); head(h, H, o); eyes(e, H, { x: .18, w: .085, h: .105, lid: .011, iris: '#6b3d22' });
    hairShell(h, H, (x, y, z) => lerp(-.05, .085, smooth(-.05, .12, Math.max(y - .5, .14 - z) + Math.min(0, (y + .42) * 2))), strand('#54341f', '#7d5233', 22));
    const lock = (p, r, L, w = .07, c = '#63401f') => h.add(cone(w, L, 8), c, { p, r, s: [1, 1, .55] });
    for (let i = 0; i < 9; i++) { const k = i / 8 * 2 - 1, x = k * .4, y = .27 + (i % 2) * .03 - k * k * .03; const z = H.z(x, y) + .035; lock([x, y, z], [PI - .25, k * .9, -k * .25 + .18], .2 + (i % 3) * .03, .07, i % 2 ? '#6b4528' : '#5b3a22'); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock([s * (.49 + i * .01), .2 - i * .1, .12 - i * .1], [PI, 0, s * -.5], .17, .06, i % 2 ? '#6b4528' : '#5b3a22');
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, R = .2 + r() * .26; lock([Math.cos(a) * R, .5 - R * .25, Math.sin(a) * R * .9 - .05], [Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3], .2, .07, i % 2 ? '#6b4528' : '#5b3a22'); }
    h.add(tube([[.03, .5, .05], [.03, .64, .06], [-.03, .72, .1]], .03, 8), '#6b4528'); h.add(tube([[.06, .5, .03], [.13, .6, .05], [.2, .6, .1]], .026, 8), '#5b3a22');
    F = prof([[.34, .28], [.6, .29], [.88, .27], [1.0, .19], [1.08, .12]]); torso(t, F, '#2f4a80'); neck(t, o.skin, .11); t.add(torus(.13, .02), '#263d6d', { p: [0, 1.045, 0], r: [PI / 2, 0, 0] }); t.add(torus(.278, .012, 40), '#263d6d', { p: [0, .36, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
    rocket(t, F.s, .01, .68, .16, -.5); star(t, F.s, -.14, .84, .035); star(t, F.s, .17, .55, .03); star(t, F.s, -.17, .52, .025, '#fff3c9'); star(t, F.s, .16, .88, .022, '#ffffff');
    A = { sleeve: '#2f4a80', short: 1, trim: '#263d6d', skin: o.skin, len: .36 }; L = { col: '#55637a', shoe: '#e0392f', sole: '#ffffff', lace: '#ffffff', r: .115 };
  }

  // gola de fecho aberta, como a do Alfredo
  const zipCollar = (c1, c2, zip, inner) => { for (const q of [-1, 1]) { t.add(patch((u, v) => { const a = q * lerp(.35, 2.6, q > 0 ? u : 1 - u), R = lerp(.18, .222, v); return [Math.sin(a) * R, lerp(1.0, 1.12, v), Math.cos(a) * R * .95 + .01]; }, 16, 5), (x, y) => mix(c1, c2, Math.sin(y * 420) * .5 + .5)); t.add(tube([[q * .014, .9, .255], [q * .09, .99, .238], [q * .18, 1.085, .155]], .011, 12), zip); } t.add(patch((u, v) => F.s((u * 2 - 1) * .1 * v, lerp(.88, 1.04, v), .012), 6, 5), inner); t.add(tube([F.s(0, .9, .012), F.s(0, .79, .012), F.s(0, .7, .012)], .009, 10), zip); t.add(rbox(.032, .06, .016, .006), '#dfe3e8', { p: F.s(0, .875, .022) }); };
  if (id === 'ze') {
    P.scale = 1.01; o = { skin: '#eeaa7c', blush: '#e07f5f', bl: .28, nose: .086, noseRed: .2, lines: 1, forehead: 2, bcol: '#43342c', bw: .026, by: .18 }; H = mkH({ a: .44, b: .52, jaw: .05 }); head(h, H, { ...o, stubble: .5, stubbleCol: '#8f8072' }); eyes(e, H, { w: .062, h: .052, iris: '#3f2419', lid: .012 });
    const g = (x, y, z) => { const k = noise(Math.atan2(x, z + .001) * 15 + y * 2, y * 2.2 + 9); return k > .7 ? mix('#63646b', '#b4b5ba', (k - .7) * 3.3) : mix('#3d3e45', '#63646b', k * 1.3); };
    hairShell(h, H, (x, y, z) => lerp(-.05, .085 + .02 * Math.max(0, y) - .01 * noise(x * 14, z * 14), smooth(-.05, .13, Math.max(y - .6 - .09 * x - .05 * Math.cos(x * 9), lerp(-.1, .22, smooth(.05, .32, y)) - z) + Math.min(0, (y + .42) * 2))), g);
    for (let i = 0; i < 15; i++) { const k = i / 14, z0 = lerp(.34, -.15, k), y0 = .44, P0 = [.16 - k * .05, y0 + .1, z0], x1 = -.12 - r() * .1, x2 = -.36 - r() * .06; h.add(wisp([P0, [.02, .6 - Math.abs(z0) * .18, z0 + .06], [x1, .55 - Math.abs(z0) * .2, z0 + .05], [x2, .36 + r() * .06, z0 * .8]], .038 + r() * .016, 14, false, 6), ['#54555c', '#8d8e94', '#45464d', '#b9babf', '#64656c'][i % 5]); }
    for (let i = 0; i < 8; i++) h.add(wisp([[.18, .53, .3 - i * .07], [.3, .5, .27 - i * .07], [.4 + r() * .03, .33, .2 - i * .06]], .026, 9, false, 6), ['#54555c', '#9a9ba1', '#45464d'][i % 3]);
    for (const [a, b2, c] of [[[.1, .55, .1], [.2, .64, .1], [.33, .62, .1]], [[.04, .57, .12], [-.06, .65, .13], [-.2, .63, .12]]]) h.add(wisp([a, b2, c], .034, 10), '#54555c');
    for (const q of [-1, 1]) h.add(wisp([[q * .41, .24, .13], [q * .438, .1, .12], [q * .44, -.04, .11]], .035, 8), '#4d4e55');
    for (let i = 0; i < 90; i++) { const u = r() * 2 - 1, up = i % 3 === 0, x = u * (up ? .17 : .25), y = up ? -.135 - r() * .035 - x * x * .6 : -.34 - r() * .1 + x * x * 1.7; const q = H.s(x, y, .002); h.add(box(), i % 2 ? '#6f6258' : '#b3a89c', { p: q, s: [.004, .024, .004], r: [0, x * 2, u * .5] }); }
    F = prof([[.36, .3], [.6, .33], [.9, .345], [1.02, .23], [1.1, .15]]); torso(t, F, (x, y, z) => mix('#7f6b48', '#6c5a3b', noise(x * 50, y * 50 + z * 30) * .7)); neck(t, o.skin); t.add(torus(.3, .022, 40), '#63523a', { p: [0, .38, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] }); zipCollar('#77683f', '#5f5334', '#b5bac0', '#22304a');
    A = { sleeve: '#7a6745', cuff: '#63523a', skin: o.skin, len: .42 }; L = { col: '#3a4258', shoe: '#5f4330', sole: '#2e231c', lace: '#caa46a' };
  }
  if (id === 'ines') {
    P.scale = .97; o = { skin: '#f1b48c', blush: '#e8846a', bl: .42, nose: .07, noseRed: .24, lines: 1, bcol: '#5a4031', bw: .016, by: .18 }; H = mkH({ a: .43, b: .51, jaw: .02 }); head(h, H, o); eyes(e, H, { w: .06, h: .055, lashes: 1, lid: .012, iris: '#3f261b' });
    const c1 = '#3f281c', c2 = '#6b4a33', cs = ['#4a3022', '#5d3f2b', '#3f281c', '#6b4a33'];
    hairShell(h, H, (x, y, z) => { const p = x - .07, part = .055 * Math.exp(-((p / .03) ** 2)) * (z > -.3 ? 1 : 0); return lerp(-.05, .07, smooth(-.05, .12, Math.max(y - .8 + .5 * Math.abs(p), .12 - z) + Math.min(0, (y + .75) * 2))) - part; }, strand(c1, c2, 20));
    // madeixas longas sobre o ombro
    for (let i = 0; i < 13; i++) { const k = i / 12, q = (r() - .5) * .05; h.add(wisp([[-.3 - k * .1, .34 - k * .1, .26 - k * .3], [-.46, .05, .2 - k * .26], [-.5 + k * .05 + q, -.3, .2 - k * .12], [-.4 + k * .17 + q, -.6, .33 - k * .03], [-.34 + k * .2 - q, -.86 + r() * .05, .37 + (i % 3) * .02], [-.3 + k * .15 + q * 2, -1.04 - r() * .09, .33]], .048 + r() * .018, 26, false, 7), cs[i % 4]); }
    for (let i = 0; i < 7; i++) { const k = i / 6; h.add(wisp([[.3 + k * .08, .36 - k * .12, .25 - k * .25], [.45, .08, .19 - k * .25], [.49, -.2, .1 - k * .16], [.42 - k * .1, -.46, -.05 - k * .15], [.3 - k * .2, -.62, -.2 - k * .1]], .052 + r() * .016, 20, false, 7), cs[(i + 1) % 4]); }
    for (let i = 0; i < 13; i++) { const x = -.36 + i * .06; h.add(wisp([[x, .12, -.42 + x * x * .6], [x * 1.05, -.4, -.42 + x * x * .4], [x * .95 - .03, -.78 - r() * .16, -.36]], .07, 18, false, 7), cs[i % 4]); }
    F = prof([[.36, .3], [.6, .32], [.88, .31], [1.02, .21], [1.1, .14]]); torso(t, F, (x, y, z) => mix('#6a3d24', '#58311c', noise(x * 50, y * 50 + z * 30) * .6)); neck(t, o.skin); for (let i = 0; i < 4; i++) t.add(torus(.168 - i * .004, .034, 28), i % 2 ? '#5b331e' : '#6a3d24', { p: [0, 1.005 + i * .034, 0], r: [PI / 2, 0, 0] }); t.add(torus(.298, .02, 40), '#54301c', { p: [0, .38, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
    { const p = []; for (let i = 0; i <= 16; i++) { const y = lerp(.44, 1.06, i / 16); p.push(new T.Vector2(F(y) + .045 + .012 * Math.sin(i * 1.7), y)); } const a0 = .42, a1 = PI * 2 - 1.2, g = new T.LatheGeometry(p, 44, a0, a1 - a0); g.scale(1, 1, .84); g.computeVertexNormals(); const back = g.clone(); back.setIndex([...g.index.array].reverse()); back.computeVertexNormals(); t.add(g, (x, y, z) => mix('#b32838', '#7d1626', noise(x * 36 + z * 30, y * 44))); t.add(back, '#7d1626'); for (const a of [a0, a1]) { const q = []; for (let i = 0; i <= 10; i++) { const y = lerp(.44, 1.06, i / 10), R = F(y) + .05; q.push([Math.sin(a) * R, y, Math.cos(a) * R * .84]); } t.add(tube(q, .024, 20), '#a82231'); } for (let i = 0; i < 150; i++) { const a = lerp(a0 + .06, a1 - .06, r()), y = lerp(.47, 1.02, r()), R = F(y) + .056; t.add(sph(6), i % 4 ? '#e9dcc4' : '#cfae86', { p: [Math.sin(a) * R, y, Math.cos(a) * R * .84], s: [.011, .016, .011] }); } for (let i = 0; i < 44; i++) { const a = lerp(a0, a1, i / 43), R = F(.44) + .045; t.add(cap(.009, .05, 5), i % 3 ? '#a82231' : '#e9dcc4', { p: [Math.sin(a) * R, .41, Math.cos(a) * R * .84] }); } }
    A = { sleeve: '#63391f', cuff: '#54301c', skin: o.skin }; L = { col: '#2f3a52', shoe: '#7a4a2e', sole: '#3a271c', lace: '#e9dcc4' };
  }
  if (id === 'ida') {
    P.scale = .93; o = { skin: '#f2b58d', blush: '#e87f66', bl: .45, nose: .08, noseRed: .26, lines: 1, forehead: 2, bcol: '#54392c', bw: .018, by: .2 }; H = mkH({ a: .45, b: .49, jaw: .07 }); head(h, H, o); eyes(e, H, { w: .058, h: .056, lid: .012, iris: '#3f261b' }); glasses(h, H, { col: '#cdbb9c', x: .182, y: .02, w: .136, h: .118, pw: 2.7, r: .0085 });
    const cs = ['#6e3c22', '#8a5030', '#5d311b', '#7a4529'];
    hairShell(h, H, (x, y, z) => { const p = x + .05, part = .05 * Math.exp(-((p / .035) ** 2)) * (z > -.3 ? 1 : 0); return lerp(-.05, .085, smooth(-.05, .12, Math.max(y - .8 + .5 * Math.abs(p), .14 - z) + Math.min(0, (y + .6) * 2))) - part; }, strand('#5d311b', '#8f5433', 20));
    for (const q of [-1, 1]) { for (let i = 0; i < 6; i++) { const k = i / 5; h.add(wisp([[q * (.1 + k * .05), .5 - k * .03, .22 - k * .2], [q * .33, .4, .28 - k * .3], [q * .47, .16, .2 - k * .3], [q * .5, .02, .16 - k * .3], [q * (.59 + r() * .03), -.03 + r() * .03, .17 - k * .28]], .06 + r() * .014, 18, false, 7), cs[i % 4]); } for (let i = 0; i < 6; i++) { const k = i / 5; h.add(wisp([[q * .46, .08, .12 - k * .36], [q * .53, -.12, .13 - k * .36], [q * .48, -.28, .15 - k * .34], [q * .44, -.38, .14 - k * .32], [q * (.5 + r() * .04), -.47 - r() * .03, .15 - k * .3]], .066, 16, false, 7), cs[(i + 2) % 4]); } }
    for (let i = 0; i < 11; i++) { const x = -.36 + i * .072; h.add(wisp([[x, .2, -.42 + x * x * .6], [x * 1.05, -.22, -.47 + x * x * .7], [x * 1.05, -.42, -.42 + x * x * .6], [x * 1.15, -.56, -.49 + x * x * .6]], .072, 16, false, 7), cs[i % 4]); }
    F = prof([[.36, .32], [.62, .355], [.9, .33], [1.02, .22], [1.1, .14]]); torso(t, F, '#e88b35'); neck(t, o.skin); t.add(torus(.15, .02, 26), '#d67a28', { p: [0, 1.045, .005], r: [PI / 2, 0, 0] });
    { const p = [], a0 = .1; for (let i = 0; i <= 18; i++) { const y = lerp(.34, 1.05, i / 18); p.push(new T.Vector2(F(y) + .024, y)); } const g = new T.LatheGeometry(p, 48, 0, PI * 2), q = g.attributes.position; /* decote em V */ for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), R = Math.hypot(x, z), a = Math.atan2(x, z), m = lerp(.02, .62, smooth(.66, 1.02, y)); if (Math.abs(a) < .9) { const b = Math.sign(a || 1) * lerp(m, .9, Math.abs(a) / .9); q.setXYZ(i, Math.sin(b) * R, y, Math.cos(b) * R); } } const idx = [], ia = g.index.array; for (let i = 0; i < ia.length; i += 3) { const as = [0, 1, 2].map(k => Math.atan2(q.getX(ia[i + k]), q.getZ(ia[i + k]))); if (Math.min(...as) < -.001 && Math.max(...as) > .001 && Math.max(...as) - Math.min(...as) < 2) continue; idx.push(ia[i], ia[i + 1], ia[i + 2]); } g.setIndex(idx); g.scale(1, 1, .82); g.computeVertexNormals(); t.add(g, (x, y, z) => mix('#64458c', '#523873', noise(x * 50, y * 50 + z * 30) * .6));
      for (const s2 of [-1, 1]) { const ed = []; for (let i = 0; i <= 14; i++) { const y = lerp(.35, .99, i / 14), R = F(y) + .03, a = s2 * (lerp(.02, .62, smooth(.66, 1.02, y)) + .045); ed.push([Math.sin(a) * R, y, Math.cos(a) * R * .82 + .004]); } t.add(tube(ed, .0135, 30), '#efe4d2');
        const cf = (u, v) => { const a = s2 * lerp(.5, 2.7, s2 > 0 ? u : 1 - u), w = s2 > 0 ? u : 1 - u, R = lerp(.17, .285 - w * .05, v); return [Math.sin(a) * R, lerp(1.11, .965 + w * .05, v), Math.cos(a) * R * .9 + .015]; }; t.add(patch((u, v) => cf(u, 1 - v), 18, 6), '#6b4a95'); const e2 = []; for (let i = 0; i <= 16; i++) { const p2 = cf(i / 16, 1); e2.push([p2[0] * 1.01, p2[1], p2[2] + .004]); } t.add(tube(e2, .0135, 30), '#efe4d2'); const fe = []; for (let i = 0; i <= 5; i++) fe.push(cf(s2 > 0 ? 0 : 1, i / 5)); t.add(tube(fe, .0135, 8), '#efe4d2'); } }
    t.add(torus(.33, .016, 40), '#4b3369', { p: [0, .35, 0], r: [PI / 2, 0, 0], s: [1.02, .84, 1] });
    A = { sleeve: '#5f4188', cuff: '#efe4d2', skin: o.skin }; L = { col: '#4a4458', shoe: '#6b4a95', sole: '#efe4d2', lace: '#efe4d2', r: .12 };
  }
  if (id === 'manuel') {
    P.scale = .98; o = { skin: '#f0b084', blush: '#e5694f', bl: .62, nose: .09, noseRed: .32, forehead: 2, bcol: '#a9a39c', bw: .024, by: .2, my: -.065 }; H = mkH({ a: .43, b: .53, jaw: .04 }); head(h, H, o); eyes(e, H, { w: .06, h: .052, iris: '#4a2a1a', lid: .011 });
    const cs = ['#f3f1ec', '#dcd9d3', '#ffffff', '#c9c6c1'];
    hairShell(h, H, (x, y, z) => lerp(-.05, .05, smooth(-.05, .12, Math.max(y - .79 - .05 * x - z * .05, .14 - z) + Math.min(0, (y + .4) * 2))), strand('#cfccc7', '#ffffff', 30));
    for (let i = 0; i < 12; i++) { const k = i / 11, z = lerp(.24, -.3, k); h.add(wisp([[.2, .47 - k * .02, z], [.05, .58 - Math.abs(z) * .22, z + .03], [-.14, .55 - Math.abs(z) * .22, z + .02], [-.34, .36, z * .8 - .02]], .036 + r() * .014, 14, false, 6), cs[i % 4]); }
    for (const q of [-1, 1]) for (let i = 0; i < 8; i++) { const k = i / 7; h.add(wisp([[q * .3, .4 - k * .05, .15 - k * .4], [q * .43, .25, .16 - k * .4], [q * .47, .1, .13 - k * .4], [q * (.53 + r() * .03), .02 + (i % 2) * .05, .1 - k * .38]], .045, 12, false, 6), cs[(i + 1) % 4]); }
    for (const q of [-1, 1]) { h.add(sph(10), '#dcd9d3', { p: [q * .42, .03, .12], s: [.028, .11, .04] }); h.add(tube([H.s(q * .15, -.1, .004), H.s(q * .215, -.16, .004), H.s(q * .235, -.23, .004)], .006, 10), '#c98563'); }
    // bigode farfalhudo
    for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) { const x = .03 + i * .032; h.add(sph(12), '#f1eee8', { p: H.s(q * x, -.162 - i * i * .0028, .022), s: [.034, .036 - i * .003, .03], r: [0, 0, -q * .35] }); } for (let i = 0; i < 34; i++) { const k = r(), x = .008 + k * .165, y = -.165 - k * k * .05 - r() * .018, p = H.s(q * x, y, .034 + r() * .014); h.add(cone(.013, .075 + r() * .02, 5), cs[i % 4], { p, r: [PI - .25, 0, q * (.12 + k * .75)] }); } }
    F = prof([[.36, .3], [.6, .34], [.9, .335], [1.02, .23], [1.1, .15]]); torso(t, F, (x, y, z) => mix('#2c3550', '#272d40', noise(x * 50, y * 50 + z * 30) * .6)); neck(t, o.skin); t.add(torus(.305, .022, 40), '#20273a', { p: [0, .37, 0], r: [PI / 2, 0, 0], s: [1, .83, 1] });
    t.add(torus(.158, .026, 26), '#1b1c22', { p: [0, 1.045, .0], r: [PI / 2, 0, 0] }); for (const q of [-1, 1]) { t.add(patch((u, v) => { const a = q * lerp(.3, PI, q > 0 ? u : 1 - u), R = lerp(.195, .212, v); return [Math.sin(a) * R, lerp(.98, 1.125, v), Math.cos(a) * R * .95 + .008]; }, 18, 4), '#333d5a'); t.add(tube([[q * .012, .89, .262], [q * .04, .98, .245], [q * .066, 1.115, .205]], .011, 10), '#77797f'); } t.add(patch((u, v) => F.s((u * 2 - 1) * .05 * v, lerp(.88, 1.03, v), .012), 4, 4), '#1b1c22');
    t.add(tube([F.s(0, .89, .012), F.s(0, .7, .012), F.s(0, .5, .012), F.s(0, .39, .012)], .011, 20), '#77797f'); t.add(rbox(.032, .07, .016, .006), '#a7abb2', { p: F.s(0, .86, .024) }); for (const q of [-1, 1]) t.add(tube([F.s(q * .17, .62, .004), F.s(q * .2, .5, .004)], .008, 6), '#1b2030');
    A = { sleeve: '#2b334c', cuff: '#20273a', skin: o.skin }; L = { col: '#5a5f6e', shoe: '#4a3426', sole: '#241a14', lace: '#241a14' };
  }
  P.torso = t.geo(); P.head = h.geo(); P.eyes = e.geo(); P.eyeY = .05; P.sh = [F(.94) + .02, .96];
  P.brows = [brow(H, -1, o), brow(H, 1, o)]; P.browY = o.by ?? .19;
  const my = o.my || 0, sm = mouthSmile(H, id === 'alfredo' ? .13 : .15), op = mouthOpen(H, .16, -.17 + my, id === 'daniel' ? .17 : .14, .28), gr = mouthOpen(H, id === 'ida' ? .15 : .165, -.17, id === 'ines' ? .11 : id === 'ida' ? .07 : .085, .62);
  P.mouths = { base: id === 'daniel' ? op : ['ana', 'helder', 'ze', 'ines', 'ida'].includes(id) ? gr : id === 'manuel' ? op : sm, open: op, sad: mouthSad(H, .11, -.25 + my) };
  P.arms = [-1, 1].map(side => arm({ ...A, side, wrap: id === 'ines' ? (side > 0 ? .17 : .05) : 0 })); P.legs = [-1, 1].map(side => leg({ ...L, side })); P.headY = 1.5; P.hz = H.z(0, 0); return P;
}
function pony(b, pts, r, c1, c2, tie) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); for (let i = 0; i <= 12; i++) { const k = i / 12, p = c.getPoint(k), R = r * (.55 + Math.sin(Math.min(1, k * 1.25) * PI * .62) * .6) * (1 - k ** 4 * .8); b.add(sph(12), i % 2 ? c1 : c2, { p: p.toArray(), s: [R, R * 1.15, R * .9] }); } b.add(torus(r * .6, .024), tie, { p: pts[0], r: [.5, .2, 0] }); }

// Gente da aldeia e da cidade
function folk(seed, kind) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], P = { scale: .88 + r() * .14 }, t = new Bag(), h = new Bag(), e = new Bag();
  const arctic = kind === 'inuit', skin = arctic ? '#d99a6c' : pick(['#f2bd96', '#c98d63', '#8a5a3c', '#f0b189']), H = mkH({ jaw: .08 }), o = { skin, blush: '#dd6f55', bl: .55, nose: .06, bcol: '#2b1d17', bw: .016 };
  head(h, H, o); eyes(e, H, { w: .055, h: arctic ? .05 : .065, iris: '#2f1d15' });
  const coat = arctic ? pick(['#3f7fa6', '#b5483a', '#c98b3c', '#4f7f5c']) : pick(['#3c6e8f', '#a63d4f', '#4b7a57', '#6a528f', '#c27a2c']), dark = '#' + mix(coat, '#1a1a2a', .35).getHexString();
  const F = prof([[.28, .37], [.55, .36], [.88, .32], [1.02, .22], [1.1, .15]]); torso(t, F, coat); neck(t, skin);
  if (arctic) {
    const fc = ['#f3eee4', '#dfd5c4', '#cbbba3'];
    hairShell(h, H, (x, y, z) => lerp(-.06, .11, smooth(-.02, .14, .28 - z)), coat);
    for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2, R = .5 + r() * .03; h.add(ico(1), fc[i % 3], { p: [Math.cos(a) * R, Math.sin(a) * R * 1.04, .17 + r() * .05], s: .07 + r() * .03 }); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; t.add(ico(1), fc[i % 3], { p: [Math.cos(a) * .38, .3, Math.sin(a) * .31], s: .06 }); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .065; t.add(box(), i % 2 ? '#ffffff' : '#f2c14e', { p: F.s(x, .46, .012), s: [.035, .035, .01], r: [0, x, PI / 4] }); } for (let i = 0; i < 4; i++) t.add(cap(.016, .05, 6), '#f0e3c8', { p: F.s(0, .62 + i * .1, .02), r: [0, 0, PI / 2] });
  } else {
    const hc = pick(['#3a281f', '#7a5238', '#c99a52', '#22201f', '#8d8a8a']), hat = pick(['#d2354b', '#f2c14e', '#3f8f7a', '#3f5fa8', '#ffffff']);
    hairShell(h, H, (x, y, z) => lerp(-.05, .06, smooth(-.05, .1, Math.max(y - .5, .1 - z) + Math.min(0, (y + .6) * 2))), hc);
    hairShell(h, H, (x, y, z) => lerp(-.06, .1, smooth(.26, .36, y - z * .12)), (x, y, z) => mix(hat, '#ffffff', Math.sin(y * 50) > .6 ? .55 : 0)); h.add(torus(.47, .055, 36), '#ffffff', { p: [0, .18, .02], r: [PI / 2 - .1, 0, 0], s: [1, .98, 1] }); h.add(ico(2), '#ffffff', { p: [0, .64, 0], s: .11 });
    const sc = pick(['#f2c14e', '#d2354b', '#ffffff', '#58a0c9']); t.add(torus(.2, .065, 24), sc, { p: [0, 1.05, .01], r: [PI / 2, 0, 0] }); t.add(rbox(.11, .34, .05, .02), sc, { p: [.11, .84, .285], r: [-.1, 0, .1] }); for (let i = 0; i < 4; i++) t.add(sph(8), dark, { p: F.s(0, .42 + i * .12, .012), s: .018 }); t.add(torus(.37, .025, 36), dark, { p: [0, .3, 0], r: [PI / 2, 0, 0], s: [1, .82, 1] });
  }
  P.torso = t.geo(); P.head = h.geo(); P.eyes = e.geo(); P.eyeY = .05; P.sh = [.33, .95]; P.brows = [brow(H, -1, o), brow(H, 1, o)]; P.browY = .19; const op = mouthOpen(H, .12, -.18, .11); P.mouths = { base: mouthSmile(H, .12), open: op, sad: mouthSad(H) };
  P.arms = [-1, 1].map(side => arm({ sleeve: coat, cuff: arctic ? '#f3eee4' : dark, skin: arctic ? '#7a4a2e' : dark, side })); P.legs = [-1, 1].map(side => leg({ side, col: arctic ? '#8a6a4a' : '#2f3444', shoe: '#5b3a2c', sole: '#33241c', lace: arctic ? '#f3eee4' : '#33241c', r: .12 })); P.headY = 1.5; return P;
}
function yeti() {
  const P = { scale: 1.35 }, t = new Bag(), h = new Bag(), e = new Bag(), A = '#ffffff', B = '#d8e8f5', S = '#7fb3cf';
  fur(t, .5, [0, .78, 0], [1, 1.12, .88], 190, .2, A, B, 3); t.add(sph(20), '#eef6fb', { p: [0, .68, .2], s: [.34, .4, .33] });
  fur(h, .46, [0, .05, -.02], [1.05, 1, .95], 150, .2, A, B, 5, (x, y, z) => z > .45 && y < .5 && y > -.75);
  h.add(sph(24), S, { p: [0, .0, .16], s: [.34, .33, .32] }); for (const s of [-1, 1]) { h.add(sph(14), S, { p: [s * .5, .02, 0], s: [.07, .12, .08] }); h.add(cone(.07, .24, 10), '#f2dfb5', { p: [s * .27, .5, .02], r: [0, 0, -s * .35] }); h.add(sph(12), '#e59aa2', { p: [s * .2, -.09, .42], s: [.06, .04, .03] }); }
  h.add(sph(14), '#3d6b88', { p: [0, .0, .49], s: [.075, .055, .05] }); const H = mkH({ a: .34, b: .33, c: .32 }); H.z0 = H.z; const Z = (x, y) => H.z0(x, y) + .16; H.z = Z; H.s = (x, y, o = 0) => [x, y, Z(x, y) + o];
  eyes(e, H, { x: .125, y: .1, w: .06, h: .075, iris: '#2b4a6b' }); P.eyeY = .1;
  P.torso = t.geo(); P.head = h.geo(); P.eyes = e.geo(); P.sh = [.46, 1.0]; const o = { bcol: '#ffffff', bw: .03, by: .22 }; P.brows = [brow(H, -1, o), brow(H, 1, o)]; P.browY = .22;
  const op = mouthOpen(H, .15, -.11, .12, .2); P.mouths = { base: op, open: op, sad: mouthSad(H, .1, -.17) };
  P.arms = [-1, 1].map(s => { const b = new Bag(); fur(b, .15, [0, -.28, 0], [1, 2.2, 1], 70, .16, A, B, 9 + s); b.add(sph(14), S, { p: [0, -.64, .05], s: [.13, .12, .12] }); for (let i = 0; i < 3; i++) b.add(sph(8), S, { p: [(i - 1) * .07, -.73, .1], s: .045 }); return b.geo(); });
  P.legs = [-1, 1].map(s => { const b = new Bag(); fur(b, .19, [0, -.16, 0], [1, 1.2, 1], 46, .15, A, B, 20 + s); b.add(sph(14), S, { p: [0, -.38, .1], s: [.17, .08, .24] }); for (let i = 0; i < 3; i++) b.add(sph(8), S, { p: [(i - 1) * .1, -.38, .32], s: .06 }); return b.geo(); }); P.headY = 1.62; return P;
}
const parts = id => GEO[id] || (GEO[id] = id === 'yeti' ? yeti() : id.startsWith('inuit') ? folk(+id.slice(5) * 31 + 5, 'inuit') : id.startsWith('gente') ? folk(+id.slice(5) * 17 + 3, 'city') : family(id));

const mk = (g, m = mat, cast = true) => { const x = new T.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; };
const tearG = new Bag().add(sph(10), '#8fd4ff', { s: [.022, .034, .016] }).geo();
export class Actor {
  constructor(id) {
    const P = this.P = parts(id); this.id = id; this.root = new T.Group(); this.b = new T.Group(); this.root.add(this.b); this.root.scale.setScalar(P.scale);
    this.b.add(this.torso = mk(P.torso)); this.head = new T.Group(); this.head.position.y = P.headY - .42; this.b.add(this.head); const hg = new T.Group(); hg.position.y = .42; this.head.add(hg); this.hg = hg;
    hg.add(mk(P.head)); this.eyes = mk(P.eyes, matShiny, false); this.eyes.position.y = P.eyeY; hg.add(this.eyes);
    this.brows = P.brows.map((g, i) => { const m = mk(g, mat, false); m.position.set((i ? 1 : -1) * .16, P.browY, 0); hg.add(m); return m; });
    this.m = {}; for (const k in P.mouths) { this.m[k] = mk(P.mouths[k], mat, false); hg.add(this.m[k]); }
    this.arms = P.arms.map((g, i) => { const m = mk(g); m.position.set((i ? 1 : -1) * P.sh[0], P.sh[1], 0); this.b.add(m); return m; });
    this.legs = P.legs.map((g, i) => { const m = mk(g); m.position.set((i ? 1 : -1) * .145, .48, 0); this.b.add(m); return m; });
    this.tear = mk(tearG, matShiny, false); this.tear.visible = false; hg.add(this.tear);
    this.pose = 'idle'; this.t = Math.random() * 9; this.th = -1; this.hit = 0; this.hx = 0; this.hy = 0; this.face('base'); this.nb = 2;
  }
  face(k) { if (this.fk === k) return; this.fk = k; for (const q in this.m) this.m[q].visible = false; this.m[k].visible = true; }
  set(p) { this.pose = p; this.face(p === 'sad' ? 'sad' : p === 'cheer' ? 'open' : 'base'); this.tear.visible = p === 'sad'; this.t = 0; }
  throwIt() { this.th = 0; }
  update(dt) {
    const t = this.t += dt, [l, r] = this.arms, [a, c] = this.legs, b = this.b, k = Math.min(1, dt * 12), p = this.pose, D = (o, q, v) => o[q] = lerp(o[q], v, k);
    let y = 0, lx = 0, rx = 0, lz = -.2, rz = .2, hx = this.hx, hy = this.hy, hz = 0, al = 0, ar = 0, by = 0, br = 0, s;
    if (p === 'idle') { s = Math.sin(t * 2.2); y = s * .012; lz -= s * .04; rz += s * .04; hz = Math.sin(t * .9) * .05; }
    if (p === 'walk') { s = Math.sin(t * 7); al = s * .65; ar = -s * .65; lx = -s * .6; rx = s * .6; y = Math.abs(Math.cos(t * 7)) * .05; br = s * .04; }
    if (p === 'cannon') { s = Math.sin(t * 2.4); y = s * .012; if (this.go > .05) { const q = Math.sin(t * 9) * Math.min(1, this.go); al = q * .7; ar = -q * .7; y = Math.abs(Math.cos(t * 9)) * .06; by = .08; } rx = -1.15; rz = -.25; lx = -.95; lz = .35; }
    if (p === 'wave') { rz = 2.6 + Math.sin(t * 8) * .3; hz = -.08; }
    if (p === 'cheer') { const j = Math.abs(Math.sin(t * 5)); y = j * .34; lz = -2.55 + Math.sin(t * 10) * .25; rz = 2.55 + Math.sin(t * 10) * .25; al = -j * .3; ar = j * .3; hz = Math.sin(t * 5) * .1; hx = -.1; if (this.id === 'mafalda' && t % 4 > 2.2) { lz = -.3; lx = -1.5; rz = 1.4; rx = -.4; ar = -1.35; al = .1; y = .05; br = .15; } }
    if (p === 'sad') { s = Math.sin(t * 1.6); hx = .34 + s * .03; hz = Math.sin(t * 2.2) * .1; lz = -.06; rz = .06; lx = rx = .05; y = -.025; by = .12; const q = (t * .7) % 1; this.tear.position.set(.19, -.06 - q * .25, this.P.hz ? this.P.hz * .88 : .4); this.tear.scale.setScalar(q < .1 ? q * 10 : 1 - Math.max(0, q - .8) * 5); }
    if (this.th >= 0) { this.th += dt / .55; const q = this.th; rx = q < .55 ? lerp(-.4, -3.5, smooth(0, .5, q)) : lerp(-3.5, -.7, smooth(.55, .75, q)); rz = .1; br = q < .55 ? -.15 : .18; by = q < .55 ? -.1 : .2; r.rotation.x = rx; if (q >= 1) this.th = -1; }
    if (this.hit > 0) { this.hit -= dt; by = -.25; hx = -.3; lz = -1.1; rz = 1.1; this.face('sad'); if (this.hit <= 0) this.face(p === 'cheer' ? 'open' : 'base'); }
    b.position.y = p === 'cheer' ? y : lerp(b.position.y, y, k); D(l.rotation, 'x', lx); D(r.rotation, 'x', rx); D(l.rotation, 'z', lz); D(r.rotation, 'z', rz); D(a.rotation, 'x', al); D(c.rotation, 'x', ar); D(b.rotation, 'x', by); D(b.rotation, 'z', br); D(this.head.rotation, 'x', hx); D(this.head.rotation, 'y', hy); D(this.head.rotation, 'z', hz);
    const w = p === 'sad' ? .34 : 0; D(this.brows[0].rotation, 'z', w); D(this.brows[1].rotation, 'z', -w);
    this.nb -= dt; if (this.nb < 0) this.nb = 2 + Math.random() * 3; this.eyes.scale.y = this.nb < .13 ? .12 : p === 'sad' ? .78 : 1;
  }
}

// ---------- Ariel ----------
let AG;
function arielGeo() {
  if (AG) return AG; const W = '#ffffff', V = '#e9e5df', b = new Bag(), h = new Bag(), t = new Bag(), L = [], e = new Bag();
  fur(b, .2, [0, .4, -.1], [.95, .95, 1.5], 260, .075, W, V, 2); fur(b, .17, [0, .46, .14], [1, 1.1, .9], 120, .075, W, V, 4);
  b.add(torus(.145, .03, 24), '#cf3038', { p: [0, .6, .17], r: [PI / 2 - .5, 0, 0] }); b.add(torus(.146, .031, 10, 1.2), '#2f56a8', { p: [0, .6, .17], r: [PI / 2 - .5, 0, .2] }); b.add(cyl(.04, .04, .012, 16), '#f2c14e', { p: [0, .5, .335], r: [PI / 2 - .2, 0, 0] });
  fur(h, .2, [0, .08, .02], [1, .95, .92], 190, .05, W, V, 6, (x, y, z) => z > .55); // crânio
  h.add(rbox(.2, .16, .24, .07), W, { p: [0, -.01, .2] }); const r = rng(5);
  h.add(sph(14), W, { p: [0, -.09, .2], s: [.1, .09, .1] });
  for (const s of [-1, 1]) { h.add(sph(14), W, { p: [s * .08, -.05, .23], s: [.085, .075, .09], r: [0, 0, -s * .3] }); for (let i = 0; i < 26; i++) { const a = r() * 1.9 - .5, k = r(); h.add(cone(.024, .1 + r() * .04, 5), i % 3 ? W : V, { p: [s * (.05 + Math.sin(k * 1.6) * .085), -.09 - r() * .05 - (1 - k) * .03, .2 + Math.cos(a) * .075 * (1 - k * .5)], r: [PI - .1, 0, s * (.1 + k * .55)] }); } }
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) h.add(cone(.018, .07, 5), i % 2 ? W : V, { p: [s * (.045 + i * .01), .155 + Math.sin(i * .4) * .012, .185], r: [1.1, 0, s * (-.3 - i * .08)] }); h.add(sph(14), W, { p: [s * .135, .25, .01], s: [.075, .05, .055], r: [0, 0, -s * .5] }); h.add(sph(16), W, { p: [s * .205, .19, .06], s: [.062, .105, .026], r: [-.25, s * .25, s * .32] }); h.add(sph(14), '#ecc7bd', { p: [s * .2, .185, .045], s: [.046, .085, .022], r: [-.25, s * .25, s * .32] }); for (let i = 0; i < 10; i++) h.add(cone(.018, .07, 5), i % 2 ? W : V, { p: [s * (.19 + (i % 4) * .016), .12 + i * .012, .085], r: [PI - .3, 0, s * .35] }); e.add(sph(14), '#1a1412', { p: [s * .085, .09, .2], s: [.032, .036, .024] }); e.add(sph(6), '#ffffff', { p: [s * .085 + .01, .104, .223], s: .009 }); }
  e.add(sph(14), '#17130f', { p: [0, .03, .335], s: [.045, .035, .035] }); e.add(sph(6), '#8a8078', { p: [.012, .048, .36], s: .009 }); h.add(sph(12), '#e8727c', { p: [0, -.115, .29], s: [.034, .05, .016], r: [.25, 0, 0] });
  for (let i = 0; i < 4; i++) { const g = new Bag(); fur(g, .07, [0, -.13, 0], [1, 2, 1], 34, .07, W, V, 30 + i, null, .9); g.add(sph(10), W, { p: [0, -.28, .025], s: [.065, .045, .085] }); L.push(g.geo()); }
  fur(t, .05, [0, .12, 0], [1, 2.6, 1], 34, .08, W, V, 44, null, -.5);
  return AG = { b: b.geo(), h: h.geo(), t: t.geo(), L, e: e.geo() };
}
export class Ariel {
  constructor() { const G = arielGeo(); this.root = new T.Group(); this.b = new T.Group(); this.root.add(this.b); this.b.add(mk(G.b)); this.head = new T.Group(); this.head.position.set(0, .68, .2); this.head.add(mk(G.h), mk(G.e, matShiny, false)); this.b.add(this.head); this.tail = mk(G.t); this.tail.position.set(0, .5, -.36); this.b.add(this.tail); this.legs = G.L.map((g, i) => { const m = mk(g); m.position.set(i % 2 ? .1 : -.1, .32, i < 2 ? .14 : -.27); this.b.add(m); return m; }); this.t = 0; this.pose = 'idle'; this.hop = 0; this.root.scale.setScalar(.95); }
  set(p) { this.pose = p; this.t = 0; }
  // passeia sozinha: pick() devolve um novo destino [x, z] no espaço do pai
  roam(dt, pick, max = 1.5) {
    this.rest = (this.rest ?? 1) - dt; const P = this.root.position; if (!this.to && this.rest < 0) this.to = pick(); let v = 0;
    if (this.to) { const dx = this.to[0] - P.x, dz = this.to[1] - P.z, d = Math.hypot(dx, dz); v = Math.min(5.5, max + Math.max(0, d - 2.5) * 1.6); if (d < .12) { this.to = null; this.rest = .5 + Math.random() * 1.6; v = 0; } else { const m = Math.min(d, v * dt); P.x += dx / d * m; P.z += dz / d * m; const a = Math.atan2(dx, dz) - this.root.rotation.y; this.root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 8); } }
    this.v = lerp(this.v || 0, v, Math.min(1, dt * 9));
  }
  update(dt) {
    const t = this.t += dt, k = Math.min(1, dt * 10), p = this.pose, v = p === 'idle' ? this.v || 0 : 0; let y = 0, hx = 0, hz = Math.sin(t * .8) * .12, tw = Math.sin(t * 13) * .75, tx = -.35, yaw = Math.sin(t * 13) * .05;
    this.ph = (this.ph || 0) + dt * (4 + v * 4.2);
    if (v > .1) { const g = Math.min(1, v / 1.1); this.legs.forEach((l, i) => l.rotation.x = Math.sin(this.ph * 1.5 + (i === 0 || i === 3 ? 0 : PI)) * .62 * g); y = Math.abs(Math.sin(this.ph * 1.5)) * .045 * g; hx = Math.sin(this.ph * 1.5) * .06 - .05; hz *= .4; tw = Math.sin(t * 17) * .9; }
    else if (p !== 'cheer') this.legs.forEach((l, i) => l.rotation.x = lerp(l.rotation.x, p === 'sad' ? (i < 2 ? -1.35 : 1.35) : 0, k));
    if (this.hop > 0) { this.hop -= dt * 2.5; y += Math.sin(Math.max(0, this.hop) * PI) * .25; tw = Math.sin(t * 24) * 1; }
    if (p === 'cheer') { const j = Math.abs(Math.sin(t * 6)); y = j * .4; tw = Math.sin(t * 24); hx = -.25; this.legs.forEach((l, i) => l.rotation.x = (i < 2 ? -1 : 1) * j * .7); }
    if (p === 'sad') { y = -.2; hx = .28; hz = .1; tw = Math.sin(t * 1.5) * .1; tx = -1.9; yaw = 0; }
    this.b.position.y = p === 'sad' ? lerp(this.b.position.y, y, k) : y; this.b.rotation.y = yaw; this.head.rotation.x = lerp(this.head.rotation.x, hx, k); this.head.rotation.z = hz; this.tail.rotation.set(tx, 0, tw);
  }
}

// ---------- canhão ----------
export function makeCannon(c) {
  const [A, B] = c.cannon, root = new T.Group(), b = new Bag(), g = new Bag(), kid = c.id === 'daniel';
  const wh = new Bag(); for (const s of [-1, 1]) { wh.add(torus(.24, .045, 28), B, { p: [s * .24, 0, 0], r: [0, PI / 2, 0] }); wh.add(cyl(.07, .07, .09, 14), B, { p: [s * .24, 0, 0], r: [0, 0, PI / 2] }); for (let i = 0; i < 6; i++) wh.add(box(), '#9c6b3f', { p: [s * .24, 0, 0], s: [.04, .46, .045], r: [i * PI / 6, 0, 0] }); b.add(rbox(.07, .3, .6, .03), '#8a5a34', { p: [s * .15, .42, .2], r: [-.35, 0, 0] }); } b.add(cyl(.03, .03, .52, 10), '#5c6672', { p: [0, .28, .08], r: [0, 0, PI / 2] });
  const P = kid ? [[.001, -.42], [.14, -.42], [.2, -.3], [.235, 0], [.22, .3], [.185, .5], [.15, .5], [.14, .2]] : [[.001, -.42], [.1, -.41], [.2, -.33], [.235, -.15], [.2, .1], [.165, .42], [.215, .45], [.225, .52], [.2, .56], [.15, .56], [.14, .2]];
  g.add(new T.LatheGeometry(P.map(p => new T.Vector2(...p)), 30), (x, y) => mix(y > .4 && kid ? B : A, '#000000', y > .5 ? .05 : 0), { r: [-PI / 2, 0, 0] });
  g.add(cyl(.145, .145, .02, 20), '#22303f', { p: [0, 0, -.3], r: [PI / 2, 0, 0] }); for (const z of [.18, -.12]) g.add(torus(z > 0 ? .228 : .2, .022, 28), B, { p: [0, 0, z] }); g.add(sph(14), B, { p: [0, 0, .47], s: .075 });
  if (kid) { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.add(box(), B, { p: [Math.cos(a) * .26, Math.sin(a) * .26, .33], s: [.16, .035, .26], r: [0, 0, a] }); } for (const s of [-1, 1]) { g.add(cyl(.075, .075, .02, 18), '#5b6b82', { p: [s * .225, .02, 0], r: [0, 0, PI / 2] }); g.add(cyl(.055, .055, .03, 18), '#8fd0f5', { p: [s * .228, .02, 0], r: [0, 0, PI / 2] }); } }
  g.add(cyl(.2, .1, .2, 18), B, { p: [0, .3, .08] }); g.add(sph(18), '#f7fbff', { p: [0, .4, .08], s: [.185, .1, .185] }); for (let i = 0; i < 7; i++) g.add(sph(10), i % 2 ? '#ffffff' : '#dcebf8', { p: [Math.cos(i * 2.4) * .1, .46 + (i % 3) * .03, .08 + Math.sin(i * 2.4) * .1], s: .065 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(box(), '#ffffff', { p: [s * .222, -.02, kid ? -.22 : -.02], s: [.012, .2, .022], r: [i * PI / 3, 0, 0] });
  root.add(b.mesh()); const wheels = wh.mesh(); wheels.position.set(0, .28, .08); root.add(wheels); const piv = new T.Group(); piv.position.set(0, .56, .06); const br = g.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .15 })); piv.add(br); root.add(piv);
  return { root, piv, br, wheels, rec: 0, muzzle: new T.Vector3(0, 0, -.6) };
}
export function makeGift() {
  const b = new Bag(); b.add(rbox(.62, .5, .62, .05), '#d2264a'); b.add(rbox(.68, .14, .68, .04), '#e6385c', { p: [0, .25, 0] }); b.add(box(), '#ffd34d', { p: [0, .04, 0], s: [.13, .58, .7] }); b.add(box(), '#ffd34d', { p: [0, .04, 0], s: [.7, .58, .13] });
  for (const s of [-1, 1]) { b.add(torus(.13, .045, 16), '#ffe07a', { p: [s * .13, .42, 0], r: [0, .4 * s, s * .5] }); } b.add(sph(12), '#ffd34d', { p: [0, .36, 0], s: .08 }); return b.mesh(mat);
}
// Gorro de Pai Natal para o yeti dos presentes
export function santaHat() {
  const b = new Bag(), c = new T.CatmullRomCurve3([[0, 0, 0], [0, .24, -.02], [.05, .46, -.05], [.2, .6, -.05], [.39, .56, .0], [.5, .38, .05]].map(p => new T.Vector3(...p))), n = 30, m = 26, pos = [], idx = [], r = rng(8);
  for (let i = 0; i <= n; i++) { const k = i / n, p = c.getPoint(k), t = c.getTangent(k), R = lerp(.43, .07, k ** .8) * (1 + Math.sin(k * 26) * .025), u = new T.Vector3(0, 0, 1).cross(t).normalize(), v = t.clone().cross(u); for (let j = 0; j < m; j++) { const a = j / m * PI * 2; pos.push(p.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * R, p.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * R, p.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * R); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, d = i * m + (j + 1) % m; idx.push(a, a + m, d, d, a + m, d + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const q = g.attributes.normal; if (q.getX(0) * pos[0] + q.getZ(0) * pos[2] < 0) { g.setIndex(idx.map((_, i) => idx[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i])); g.computeVertexNormals(); }
  b.add(g, (x, y) => mix('#d41f36', '#a3142a', noise(x * 9, y * 9) * .6));
  b.add(torus(.43, .09, 32), '#ffffff', { r: [PI / 2, 0, 0] }); for (let i = 0; i < 64; i++) { const a = i / 32 * PI * 2; b.add(ico(1), i % 3 ? '#ffffff' : '#eaf0f6', { p: [Math.cos(a) * (.44 + r() * .05), (i < 32 ? .035 : -.04) + r() * .02, Math.sin(a) * (.44 + r() * .05)], s: .07 + r() * .025 }); }
  for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, a = i * 2.4, k = Math.sqrt(1 - y * y) * .085; b.add(ico(1), i % 3 ? '#ffffff' : '#eaf0f6', { p: [.51 + Math.cos(a) * k, .31 + y * .085, .05 + Math.sin(a) * k], s: .06 }); }
  const h = b.mesh(); h.position.set(0, .44, -.02); h.rotation.set(-.1, 0, -.06); return h;
}
