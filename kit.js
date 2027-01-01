// Ferramentas de modelação: junta muitas formas coloridas numa só malha.
import * as T from './three.js';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .27 + noise(x * 4.3, y * 4.3) * .15 + noise(x * 8.7, y * 8.7) * .08;
const cc = {}; export const C = h => cc[h] || (cc[h] = new T.Color(h));

export const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
export const matFlat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true });
export const matShiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .25 });
export const matGlow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
for (const m of [mat, matFlat, matShiny, matGlow]) m.userData.keep = true;

const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), tmp = new T.Color();
export class Bag {
  constructor() { this.l = []; }
  add(geo, col, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && col == null)) g.deleteAttribute(k);
    const s = o.s ?? 1, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0];
    Array.isArray(s) ? S.set(...s) : S.set(s, s, s);
    Q.setFromEuler(EU.set(...r)); g.applyMatrix4(M.compose(P.set(...p), Q, S));
    if (o.flat) g.computeVertexNormals();
    if (col != null) {
      const a = g.attributes.position, n = g.attributes.normal, out = new Float32Array(a.count * 3);
      const fn = typeof col === 'function', base = fn ? null : C(col);
      for (let i = 0; i < a.count; i++) {
        const c = fn ? col(a.getX(i), a.getY(i), a.getZ(i), n.getY(i), n.getZ(i)) : base;
        out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new T.BufferAttribute(out, 3));
    }
    this.l.push(g); return this;
  }
  geo() { const g = T.mergeGeometries(this.l); this.l.forEach(x => x.dispose()); this.l = []; return g; }
  mesh(m = mat, cast = true) { const x = new T.Mesh(this.geo(), m); x.castShadow = cast; x.receiveShadow = true; return x; }
}
export const mix = (a, b, k) => tmp.copy(C(a)).lerp(C(b), clamp(k));
const gc = {}; const memo = (k, f) => gc[k] || (gc[k] = f());
export const sph = (q = 20) => memo('s' + q, () => new T.SphereGeometry(1, q, Math.ceil(q * .7)));
export const ico = (d = 1) => memo('i' + d, () => new T.IcosahedronGeometry(1, d));
export const box = () => memo('b', () => new T.BoxGeometry(1, 1, 1));
export const rbox = (w, h, d, r = .08) => new T.RoundedBoxGeometry(w, h, d, 2, r);
export const cyl = (a, b, h, n = 16, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open);
export const cone = (r, h, n = 12) => new T.ConeGeometry(r, h, n);
export const cap = (r, l, n = 14) => new T.CapsuleGeometry(r, l, 6, n);
export const tube = (pts, r, seg = 20, closed = false, n = 7) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'centripetal'), seg, r, n, closed);
export const torus = (R, r, n = 24, arc = Math.PI * 2) => new T.TorusGeometry(R, r, 8, n, arc);
// Remendo que assenta sobre uma superfície: f(u,v) -> [x,y,z]
export const patch = (f, nu = 10, nv = 6) => {
  const g = new T.PlaneGeometry(1, 1, nu, nv), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(a.getX(i) + .5, a.getY(i) + .5));
  g.computeVertexNormals(); return g;
};
// Disco sobre superfície
export const disc = (f, r0 = 1, n = 16) => {
  const g = new T.CircleGeometry(1, n), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(a.getX(i) * r0, a.getY(i) * r0));
  g.computeVertexNormals(); return g;
};
// Bola de pelo: esfera com tufos
export const fur = (bag, R, pos, scl, n, len, colA, colB, seed = 1, skip = null, droop = .6) => {
  const r = rng(seed); bag.add(sph(18), colB, { p: pos, s: scl.map(x => x * R) });
  const up = new T.Vector3(0, 1, 0), d = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, k = Math.sqrt(1 - y * y);
    const nx = Math.cos(a) * k, nz = Math.sin(a) * k; if (skip && skip(nx, y, nz)) continue;
    d.set(nx, y * .8 - droop, nz).normalize(); q.setFromUnitVectors(up, d); e.setFromQuaternion(q);
    const L = len * (.7 + r() * .6), w = L * .42, by = L * .25;
    bag.add(cone(w, L, 5), r() < .5 ? colA : colB, { p: [pos[0] + nx * R * scl[0] * .96 + d.x * by, pos[1] + y * R * scl[1] * .96 + d.y * by, pos[2] + nz * R * scl[2] * .96 + d.z * by], r: [e.x, e.y, e.z] });
  }
};
