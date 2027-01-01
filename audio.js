// Música e efeitos gerados no momento (sem ficheiros)
let A, master, mus, fx, on = true, timer, step = 0, next = 0, nbuf;
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, f = n => 440 * 2 ** ((n - 69) / 12), m = s => 12 * (+s.at(-1) + 1) + N[s[0]] + (s[1] === '#' ? 1 : 0);
// Canções de Natal tradicionais, em domínio público: Jingle Bells (1857), Deck the Halls e We Wish You a Merry Christmas.
// Cada compasso está dividido em colcheias; "." prolonga a nota anterior.
const SONGS = [
  { q: 196, up: 0, n: 'E5 . E5 . E5 . . .|E5 . E5 . E5 . . .|E5 . G5 . C5 . . D5|E5 . . . . . . .|F5 . F5 . F5 . . F5|F5 . E5 . E5 . E5 E5|E5 . D5 . D5 . E5 .|D5 . . . G5 . . .|E5 . E5 . E5 . . .|E5 . E5 . E5 . . .|E5 . G5 . C5 . . D5|E5 . . . . . . .|F5 . F5 . F5 . . F5|F5 . E5 . E5 . E5 E5|G5 . G5 . F5 . D5 .|C5 . . . C6 . . .', c: 'C C C C F C D G C C C C F C G C' },
  { q: 158, up: 0, n: 'G5 . . F5 E5 . D5 .|C5 . D5 . E5 . C5 .|D5 E5 F5 D5 E5 . . D5|C5 . B4 . C5 . . .|G5 . . F5 E5 . D5 .|C5 . D5 . E5 . C5 .|D5 E5 F5 D5 E5 . . D5|C5 . B4 . C5 . . .|D5 . . E5 F5 . D5 .|E5 . . F5 G5 . D5 .|E5 F#5 G5 . A5 B5 C6 .|B5 . A5 . G5 . . .|G5 . . F5 E5 . D5 .|C5 . D5 . E5 . C5 .|A5 A5 A5 A5 G5 . . F5|E5 . D5 . C5 . . .', c: 'C C G/C G/C C C G/C G/C G C C/D G C C F/C G/C' },
  { q: 172, up: 12, n: '. . . . G4 .|C5 . C5 D5 C5 B4|A4 . A4 . A4 .|D5 . D5 E5 D5 C5|B4 . G4 . G4 .|E5 . E5 F5 E5 D5|C5 . A4 . G4 G4|A4 . D5 . B4 .|C5 . . . G4 .|C5 . C5 . C5 .|B4 . . . B4 .|C5 . B4 . A4 .|G4 . . . D5 .|E5 . D5 . C5 .|G5 . G4 . G4 G4|A4 . D5 . B4 .|C5 . . . . .', c: 'G C F D G E Am Dm C C G Am G C G Dm C' },
].map(s => ({ ...s, n: s.n.split('|').map(b => b.split(' ')), c: s.c.split(' ').map(c => c.split('/')) }));
const TRI = { C: [48, 64, 67], G: [43, 62, 67], F: [41, 65, 69], D: [50, 66, 69], Dm: [50, 65, 69], E: [52, 64, 68], Am: [45, 64, 69] };
let song = 0, bar = 0, rep = 0;
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const osc = (type, fr, t, p, d, out, o = {}) => { const x = A.createOscillator(), g = A.createGain(); x.type = type; x.frequency.setValueAtTime(fr, t); if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || d)); env(g, t, o.a || .005, p, d); let n = g; if (o.lp) { const l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; g.connect(l); n = l; } x.connect(g); n.connect(out); x.start(t); x.stop(t + (o.a || .005) + d + .05); return x; };
const noiseB = (t, p, d, type, fr, out, o = {}) => { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = nbuf; s.loop = true; l.type = type; l.Q.value = o.q || .8; l.frequency.setValueAtTime(fr, t); if (o.to) l.frequency.exponentialRampToValueAtTime(o.to, t + d); env(g, t, o.a || .004, p, d); s.connect(l).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + (o.a || 0) + d + .05); };
const bell = (n, t, p, d = .7) => { const k = f(n); osc('sine', k, t, p, d, mus); osc('sine', k * 3.01, t, p * .28, d * .45, mus); osc('triangle', k * 2, t, p * .22, d * .35, mus); };
const choir = (n, t, d, p) => { for (const k of [-4, 5]) { const x = osc('sawtooth', f(n), t, p, d, mus, { lp: 820, a: .09 }); x.detune.value = k; } };
const church = (n, t, p) => [[1, 1, 2.4], [2.0, .5, 1.6], [2.76, .32, 1.1], [.5, .4, 2.6]].forEach(([k, v, d]) => osc('sine', f(n) * k, t, p * v, d, mus));
function tick() {
  if (!A || A.state !== 'running' || !playing) return; if (next < A.currentTime) next = A.currentTime + .06;
  while (next < A.currentTime + .45) {
    const S = SONGS[song], L = S.n[0].length, e = 30 / S.q, i = step, t = next, n = S.n[bar][i], ch = S.c[bar], c = TRI[ch[Math.floor(i / L * ch.length)]], beat = i % 2 === 0;
    if (n !== '.') { let l = 1; while (i + l < L && S.n[bar][i + l] === '.') l++; const k = m(n) + S.up; bell(k, t, .17, .55 + l * .12); bell(k + 12, t, .035, .3); if (rep && i === 0) church(k, t, .035); osc('triangle', f(k - 12), t, .06, e * l * .95, mus, { lp: 1800, a: .012 }); }
    if (i === 0 || (L === 8 && i === 4)) { osc('triangle', f(c[0] - (i ? 5 : 0)), t, .24, e * 2.6, mus, { lp: 620 }); for (const q of [1, 2]) choir(c[q], t, e * (L === 8 ? 4 : 6) * .92, .02); }
    if (beat && (L === 8 ? i % 4 === 2 : i)) for (const q of [1, 2]) osc('triangle', f(c[q] + 12), t, .03, .16, mus);
    // guizos de trenó
    noiseB(t, beat ? .075 : .032, .1, 'bandpass', 8600, mus, { q: 2.5 }); if (beat) { noiseB(t + .018, .04, .07, 'bandpass', 6400, mus, { q: 4 }); osc('sine', 5240, t, .012, .09, mus); }
    if (bar % 4 === 0 && i === 0) church(c[0] + 12 + (c[0] < 46 ? 12 : 0), t, .055);
    next += e; if (++step >= L) { step = 0; if (++bar >= S.n.length) { bar = 0; if (song === 0 && !rep) rep = 1; else { rep = 0; song = (song + 1) % SONGS.length; } } }
  }
}
let playing = false; export function begin() { playing = true; song = bar = rep = step = 0; next = 0; tick(); }
export function unlock() {
  if (!A) { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } A = new X(); master = A.createGain(); const c = A.createDynamicsCompressor(); master.connect(c).connect(A.destination); master.gain.value = on ? .9 : 0; mus = A.createGain(); mus.gain.value = .6; fx = A.createGain(); mus.connect(master); fx.connect(master); const d = A.createDelay(.5), g = A.createGain(); d.delayTime.value = .21; g.gain.value = .2; mus.connect(d).connect(g).connect(master); nbuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const q = nbuf.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; timer = setInterval(tick, 90); }
  if (on && A.state !== 'running') A.resume().catch(() => { });
}
export function setOn(v) { on = v; if (!A) return; master.gain.setTargetAtTime(v ? .9 : 0, A.currentTime, .02); if (v) A.resume().catch(() => { }); else setTimeout(() => { if (!on) A.suspend(); }, 150); }
export function hush(v) { if (A) mus.gain.setTargetAtTime(v ? .0001 : .6, A.currentTime, .12); }
export function sleep(v) { if (!A) return; v ? A.suspend() : on && A.resume().catch(() => { }); }
export const state = () => A ? A.state : 'none';
const S = {
  click: t => osc('sine', 880, t, .16, .08, fx, { to: 1320 }),
  shoot: t => { noiseB(t, .3, .12, 'lowpass', 1500, fx, { to: 300 }); osc('sine', 300, t, .28, .12, fx, { to: 90 }); },
  hit: t => { noiseB(t, .5, .16, 'bandpass', 2600, fx, { to: 900 }); osc('triangle', 660, t, .22, .1, fx, { to: 1180 }); osc('sine', 1320, t + .06, .16, .16, fx); },
  hurt: t => { noiseB(t, .85, .1, 'lowpass', 2400, fx, { to: 500 }); noiseB(t + .03, .5, .45, 'lowpass', 900, fx, { to: 160 }); noiseB(t + .12, .1, .5, 'bandpass', 3200, fx, { to: 1200 }); osc('sine', 190, t, .6, .3, fx, { to: 52 }); osc('sawtooth', 420, t + .05, .1, .28, fx, { to: 170, lp: 1400 }); },
  miss: t => noiseB(t, .12, .12, 'lowpass', 700, fx),
  yeti: t => { for (let i = 0; i < 3; i++) osc('sawtooth', 130 + i * 26, t + i * .15, .15, .13, fx, { to: 175 + i * 26, lp: 750 }); },
  gift: t => [72, 76, 79, 84, 88].forEach((n, i) => { osc('sine', f(n), t + i * .07, .26, .35, fx); osc('sine', f(n) * 2.01, t + i * .07, .08, .25, fx); }),
  win: t => {
    [[67, 0, .14], [67, .15, .14], [67, .3, .14], [72, .45, .4], [71, .9, .16], [72, 1.07, .16], [76, 1.25, 1.1]].forEach(([n, d, l]) => { for (const [k, v] of [[0, .14], [-5, .08], [-12, .1]]) osc('sawtooth', f(n + k), t + d, v, l, fx, { lp: 2600, a: .02 }); });
    for (let i = 0; i < 5; i++) noiseB(t + .3 + i * .55, .2, .9, 'bandpass', 900 + i % 3 * 500, fx, { a: .3, q: .7 }); // multidão
    for (let i = 0; i < 16; i++) { const d = t + .35 + Math.random() * 2.3, b = 260 + Math.random() * 330; osc('sawtooth', b, d, .035, .5, fx, { to: b * 1.5, tt: .22, a: .05, lp: 1900 }); }
    for (let i = 0; i < 46; i++) noiseB(t + .4 + Math.random() * 2.6, .1 + Math.random() * .1, .03, 'bandpass', 1100 + Math.random() * 1400, fx, { q: 1.5 });
  },
  lose: t => [[58, 0, .32], [57, .38, .32], [56, .76, .32], [55, 1.14, 1.2]].forEach(([n, d, l], i) => { const x = osc('sawtooth', f(n), t + d, .2, l, fx, { lp: 850, a: .03 }); osc('triangle', f(n - 12), t + d, .2, l, fx, { a: .03 }); if (i === 3) { const v = A.createOscillator(), g = A.createGain(); v.frequency.value = 5.5; g.gain.value = 7; v.connect(g).connect(x.frequency); v.start(t + d); v.stop(t + d + l + .1); } }),
};
export function play(k) { if (!A || !on || A.state !== 'running') return; S[k](A.currentTime + .005); }
