// Brisa Lab Studio — mesa de mixagem (v2.1): canal de faixa, grupos, envios e master.
// O MESMO código toca ao vivo (AudioWorklet, strip-worklet.js) e mixa para exportar (timeline.js),
// então o arquivo sai igual ao que se ouve. Tudo trabalha em blocos pequenos, com estado, sem cópias do áudio inteiro.
import { biquadCoefs } from './dsp.js';

export const EQ_DEF = [
  { t: 'ls', f: 100, g: 0, q: 0.7 },
  { t: 'peak', f: 350, g: 0, q: 1 },
  { t: 'peak', f: 2500, g: 0, q: 1 },
  { t: 'hs', f: 9000, g: 0, q: 0.7 },
];
export const STRIP_DEF = {
  gain: 0, inv: false, // ganho de entrada (dB) e inverter a fase
  hp: 0, lp: 0, // Hz (0 = desligado)
  gate: { on: false, thr: -50, rel: 150 },
  eq: EQ_DEF,
  comp: { on: false, thr: -18, ratio: 3, att: 10, rel: 150, mk: 0, knee: 6, mix: 1 },
  deess: { on: false, f: 6500, amt: 0.5 },
  sat: 0,
  duck: { src: null, amt: 0.6, att: 5, rel: 200 }, // abaixa quando outra faixa toca (sidechain)
  width: 1,
  sendR: 0, sendD: 0, // quanto vai para o reverb e para o eco da mesa
  limit: false, // só no master
  out: null, // grupo de destino (null = master)
};
export const AUX_DEF = {
  rev: { size: 0.7, damp: 0.4, pre: 20, lo: 180, vol: 1 },
  dly: { beats: 0.75, fb: 0.35, tone: 5000, ping: true, vol: 1 },
};
const db2g = (d) => Math.pow(10, d / 20);
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Canal completo (padrões + o que a pessoa mudou). */
export function fullStrip(s) {
  const o = { ...STRIP_DEF, ...(s || {}) };
  for (const k of ['gate', 'comp', 'deess', 'duck']) o[k] = { ...STRIP_DEF[k], ...(isObj(s?.[k]) ? s[k] : {}) };
  o.eq = EQ_DEF.map((b, i) => ({ ...b, ...(s?.eq?.[i] || {}) }));
  return o;
}
export const fullAux = (a) => ({ rev: { ...AUX_DEF.rev, ...(a?.rev || {}) }, dly: { ...AUX_DEF.dly, ...(a?.dly || {}) } });
/** O canal muda o som? (tudo no padrão = passa direto) */
export function stripOn(s) {
  if (!s || s.off) return false;
  const f = fullStrip(s);
  return !!(f.gain || f.inv || f.hp > 0 || f.lp > 0 || f.gate.on || f.comp.on || f.deess.on || f.sat > 0 || f.duck.src || f.width !== 1 || f.sendR > 0 || f.sendD > 0 || f.limit || f.out || f.eq.some((b) => b.g));
}
/** O que está ligado no canal, em palavras curtas (para mostrar na mesa). */
export function stripTags(s) {
  if (!s || s.off) return [];
  const f = fullStrip(s), t = [];
  if (f.hp > 0 || f.lp > 0 || f.eq.some((b) => b.g)) t.push('EQ');
  if (f.gate.on) t.push('Gate');
  if (f.comp.on) t.push('Comp');
  if (f.deess.on) t.push('De-ess');
  if (f.sat > 0) t.push('Sat');
  if (f.duck.src) t.push('Duck');
  if (f.limit) t.push('Limite');
  return t;
}

// ---------- automação: as mesmas curvas do Editor, mais pan, corte de graves e eco
const AUTO_DEF = { vol: 1, lp: 1, rev: 0, pan: 0.5, hp: 0, eco: 0 };
const lpAuto = (v) => 120 * Math.pow(2, v * 7.35);
export const hpAuto = (v) => 20 * Math.pow(2, v * 7.3);
class AutoLine {
  constructor(pts, def) { this.p = pts || []; this.d = def; this.i = 1; this.t = -1; }
  at(t) {
    const p = this.p, n = p.length;
    if (!n) return this.d;
    if (t <= p[0].t) return p[0].v;
    if (t < this.t) this.i = 1;
    this.t = t;
    let i = this.i;
    while (i < n && t > p[i].t) i++;
    this.i = Math.max(1, i);
    if (i >= n) return p[n - 1].v;
    const a = p[i - 1], b = p[i];
    return a.v + (b.v - a.v) * ((t - a.t) / Math.max(1e-6, b.t - a.t));
  }
}

/** Biquad estéreo com estado. */
class Biq {
  constructor() { this.c = null; this.s = new Float64Array(8); }
  set(type, f, q, sr, g = 0) { this.c = biquadCoefs(type, f, q, sr, g); }
  off() { this.c = null; }
  run(l, r, n) {
    const c = this.c; if (!c) return;
    const [b0, b1, b2, a1, a2] = c, s = this.s;
    let x1 = s[0], x2 = s[1], y1 = s[2], y2 = s[3];
    for (let i = 0; i < n; i++) { const x = l[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; l[i] = y; }
    s[0] = x1; s[1] = x2; s[2] = Math.abs(y1) < 1e-20 ? 0 : y1; s[3] = Math.abs(y2) < 1e-20 ? 0 : y2;
    x1 = s[4]; x2 = s[5]; y1 = s[6]; y2 = s[7];
    for (let i = 0; i < n; i++) { const x = r[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; r[i] = y; }
    s[4] = x1; s[5] = x2; s[6] = Math.abs(y1) < 1e-20 ? 0 : y1; s[7] = Math.abs(y2) < 1e-20 ? 0 : y2;
  }
}

/**
 * Um canal da mesa. process() trabalha no lugar (l, r) e soma nos envios.
 * cfg: { strip, vol, pan, auto } — auto = curvas da faixa ({vol, lp, rev, pan, hp, eco}: [{t, v}]).
 */
export class Strip {
  constructor(sr, cfg) {
    this.sr = sr;
    this.hp = new Biq(); this.lp = new Biq(); this.eq = EQ_DEF.map(() => new Biq());
    this.aLp = new Biq(); this.aHp = new Biq(); this.dsF = new Biq();
    this.envC = 0; this.envG = 0; this.envD = 0; this.envS = 0; this.gateG = 1;
    this.vl = null; this.vr = null; this.sR = 0; this.sD = 0; this.red = 0; this.duckG = 1;
    this.tmpL = new Float32Array(128); this.tmpR = new Float32Array(128);
    this.look = null; // limitador (atraso de 1,5 ms)
    this.set(cfg);
  }
  set({ strip = null, vol = 1, pan = 0, auto = null } = {}) {
    const f = (this.f = fullStrip(strip && !strip.off ? strip : null)), sr = this.sr;
    this.vol = vol; this.pan = pan;
    if (f.hp > 0) this.hp.set('hp', f.hp, 0.707, sr); else this.hp.off();
    if (f.lp > 0) this.lp.set('lp', Math.min(sr * 0.45, f.lp), 0.707, sr); else this.lp.off();
    f.eq.forEach((b, i) => { if (b.g) this.eq[i].set(b.t, b.f, b.q, sr, b.g); else this.eq[i].off(); });
    if (f.deess.on) this.dsF.set('hp', f.deess.f, 0.707, sr); else this.dsF.off();
    const co = (ms) => Math.exp(-1 / (Math.max(0.05, ms) * 0.001 * sr));
    this.cA = co(f.comp.att); this.cR = co(f.comp.rel); this.gR = co(f.gate.rel); this.gA = co(1);
    this.dA = co(f.duck.att); this.dR = co(f.duck.rel); this.sA = co(1); this.sRl = co(60);
    if (f.limit && !this.look) { const L = Math.max(2, Math.round(0.0015 * sr)); this.look = { L, l: new Float32Array(L), r: new Float32Array(L), g: 1, hold: 0, i: 0, rel: co(80) }; }
    this.auto = {};
    for (const [k, d] of Object.entries(AUTO_DEF)) if (auto?.[k]?.length) this.auto[k] = new AutoLine(auto[k], d);
  }
  process(l, r, n, t, key, rl, rr, dl, dr) {
    const f = this.f, A = this.auto, sr = this.sr;
    const g0 = db2g(f.gain) * (f.inv ? -1 : 1);
    if (g0 !== 1) for (let i = 0; i < n; i++) { l[i] *= g0; r[i] *= g0; }
    if (f.gate.on) this.gate(l, r, n);
    this.hp.run(l, r, n); this.lp.run(l, r, n);
    if (A.hp) { const v = A.hp.at(t); if (v > 0.002) { this.aHp.set('hp', Math.min(sr * 0.4, hpAuto(v)), 0.707, sr); this.aHp.run(l, r, n); } }
    if (A.lp) { this.aLp.set('lp', Math.min(sr * 0.45, lpAuto(A.lp.at(t))), 0.707, sr); this.aLp.run(l, r, n); }
    for (const b of this.eq) b.run(l, r, n);
    if (f.deess.on) this.deess(l, r, n);
    this.red = f.comp.on ? this.comp(l, r, n) : 0;
    if (f.sat > 0) {
      const d = 1 + f.sat * 5, k = 1 / Math.pow(d, 0.72);
      for (let i = 0; i < n; i++) { l[i] = Math.tanh(l[i] * d) * k; r[i] = Math.tanh(r[i] * d) * k; }
    }
    if (f.duck.src && key) this.duck(l, r, n, key[0], key[1]); else this.duckG = 1;
    if (f.width !== 1) { const w = f.width; for (let i = 0; i < n; i++) { const m = (l[i] + r[i]) * 0.5, s = (l[i] - r[i]) * 0.5 * w; l[i] = m + s; r[i] = m - s; } }
    // volume e lado, com rampa dentro do bloco (sem "zíper" ao mexer)
    const v = this.vol * (A.vol ? A.vol.at(t) : 1);
    const p = Math.max(-1, Math.min(1, this.pan + (A.pan ? (A.pan.at(t) - 0.5) * 2 : 0)));
    const gl = v * (p > 0 ? 1 - p : 1), gr = v * (p < 0 ? 1 + p : 1);
    let a = this.vl ?? gl, b = this.vr ?? gr;
    const sa = (gl - a) / n, sb = (gr - b) / n;
    for (let i = 0; i < n; i++) { a += sa; b += sb; l[i] *= a; r[i] *= b; }
    this.vl = gl; this.vr = gr;
    // envios (depois do volume)
    const R = Math.min(1.5, f.sendR + (A.rev ? A.rev.at(t) : 0)), D = Math.min(1.5, f.sendD + (A.eco ? A.eco.at(t) : 0));
    if (rl && (R > 0 || this.sR > 0)) { let s = this.sR; const st = (R - s) / n; for (let i = 0; i < n; i++) { s += st; rl[i] += l[i] * s; rr[i] += r[i] * s; } this.sR = R; }
    if (dl && (D > 0 || this.sD > 0)) { let s = this.sD; const st = (D - s) / n; for (let i = 0; i < n; i++) { s += st; dl[i] += l[i] * s; dr[i] += r[i] * s; } this.sD = D; }
    if (f.limit) this.limiter(l, r, n);
  }
  gate(l, r, n) {
    const thr = db2g(this.f.gate.thr), fA = 1 - Math.exp(-1 / (0.002 * this.sr)), fR = 1 - this.gR;
    let e = this.envG, g = this.gateG;
    for (let i = 0; i < n; i++) {
      const p = Math.max(Math.abs(l[i]), Math.abs(r[i]));
      e = p > e ? p : e * 0.9995;
      const want = e > thr ? 1 : 0;
      g += (want - g) * (want > g ? fA : fR);
      l[i] *= g; r[i] *= g;
    }
    this.envG = e; this.gateG = g < 1e-9 ? 0 : g;
  }
  comp(l, r, n) {
    const { thr, ratio, knee, mk, mix } = this.f.comp, k = 1 - 1 / Math.max(1, ratio), m = db2g(mk);
    let e = this.envC, worst = 0; const cA = this.cA, cR = this.cR, kn = Math.max(0.1, knee);
    // detector em dB (suave), por amostra; a conta cara (log) só a cada 4 amostras
    let g = this.lastG ?? 1;
    for (let i = 0; i < n; i++) {
      const p = Math.max(Math.abs(l[i]), Math.abs(r[i]));
      e = p > e ? cA * e + (1 - cA) * p : cR * e + (1 - cR) * p;
      if ((i & 3) === 0) {
        const over = 20 * Math.log10(e + 1e-9) - thr;
        const red = over >= kn / 2 ? over * k : over > -kn / 2 ? ((over + kn / 2) ** 2 / (2 * kn)) * k : 0;
        if (red > worst) worst = red;
        g = red > 0 ? Math.pow(10, -red / 20) : 1;
      }
      const w = (g * mix + (1 - mix)) * m;
      l[i] *= w; r[i] *= w;
    }
    this.envC = e < 1e-12 ? 0 : e; this.lastG = g;
    return worst;
  }
  deess(l, r, n) {
    if (this.tmpL.length < n) { this.tmpL = new Float32Array(n); this.tmpR = new Float32Array(n); }
    const a = this.tmpL, b = this.tmpR, amt = this.f.deess.amt;
    for (let i = 0; i < n; i++) { a[i] = l[i]; b[i] = r[i]; }
    this.dsF.run(a, b, n);
    let e = this.envS, w = this.envW || 0;
    for (let i = 0; i < n; i++) {
      const s = Math.max(Math.abs(a[i]), Math.abs(b[i])), full = Math.max(Math.abs(l[i]), Math.abs(r[i]));
      e = s > e ? this.sA * e + (1 - this.sA) * s : this.sRl * e + (1 - this.sRl) * s;
      w = full > w ? this.sA * w + (1 - this.sA) * full : this.sRl * w + (1 - this.sRl) * full;
      // quando o "sss" domina, tira só a parte aguda
      const ratio = e / (w + 1e-6), cut = ratio > 0.35 ? Math.min(0.9, (ratio - 0.35) * 2.2 * amt) : 0;
      l[i] -= a[i] * cut; r[i] -= b[i] * cut;
    }
    this.envS = e; this.envW = w;
  }
  duck(l, r, n, kl, kr) {
    const amt = Math.min(1, this.f.duck.amt); let e = this.envD, g = 1;
    for (let i = 0; i < n; i++) {
      const p = Math.max(Math.abs(kl[i]), Math.abs(kr[i]));
      // batida forte (≥ −14 dB) = abaixa tudo; sons fracos quase não mexem
      const want = Math.min(1, p * 5);
      e = want > e ? this.dA * e + (1 - this.dA) * want : this.dR * e + (1 - this.dR) * want;
      g = 1 - amt * Math.min(1, e * 1.3);
      l[i] *= g; r[i] *= g;
    }
    this.envD = e < 1e-9 ? 0 : e; this.duckG = g;
  }
  limiter(l, r, n) {
    const K = this.look, c = 0.891; // −1 dB
    for (let i = 0; i < n; i++) {
      const p = Math.max(Math.abs(l[i]), Math.abs(r[i]));
      const need = p > c ? c / p : 1;
      if (need < K.g) { K.want = Math.min(K.want ?? 1, need); K.hold = K.L; }
      if (K.hold > 0) { K.hold--; K.g += (Math.min(K.want ?? 1, K.g) - K.g) * (4 / K.L); if (K.hold === 0) K.want = 1; }
      else K.g = K.rel * K.g + (1 - K.rel);
      const a = K.l[K.i], b = K.r[K.i];
      K.l[K.i] = l[i]; K.r[K.i] = r[i]; if (++K.i >= K.L) K.i = 0;
      const x = a * K.g, y = b * K.g;
      l[i] = x > 0.944 ? 0.944 : x < -0.944 ? -0.944 : x; r[i] = y > 0.944 ? 0.944 : y < -0.944 ? -0.944 : y;
    }
  }
}

/** Volume percebido (LUFS de curto prazo, 3 s), medido com o filtro K do padrão BS.1770. */
export class KMeter {
  constructor(sr) {
    this.a = new Biq(); this.b = new Biq(); this.a.set('hs', 1500, 0.707, sr, 4); this.b.set('hp', 38, 0.5, sr);
    this.l = new Float32Array(128); this.r = new Float32Array(128); this.s = 0; this.n = 0; this.w = []; this.N = sr * 0.1;
  }
  get ready() { return this.n >= this.N; }
  add(l, r, n) {
    this.l.set(l); this.r.set(r); this.a.run(this.l, this.r, n); this.b.run(this.l, this.r, n);
    for (let i = 0; i < n; i++) this.s += this.l[i] * this.l[i] + this.r[i] * this.r[i];
    this.n += n;
  }
  take() {
    this.w.push(this.s / this.n); if (this.w.length > 30) this.w.shift(); this.s = 0; this.n = 0;
    const m = this.w.reduce((x, y) => x + y, 0) / this.w.length;
    return m > 1e-9 ? -0.691 + 10 * Math.log10(m) : -Infinity;
  }
}

/** Reverb da mesa (Freeverb estéreo com pré-atraso e corte de graves). Soma o som molhado em (ol, or). */
export class AuxReverb {
  constructor(sr, cfg) {
    this.sr = sr; const k = sr / 44100;
    const C = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], P = [556, 441, 341, 225];
    const mk = (d) => ({ b: new Float32Array(Math.round(d * k)), i: 0, lp: 0 });
    this.cL = C.map(mk); this.cR = C.map((d) => mk(d + 23)); this.aL = P.map(mk); this.aR = P.map((d) => mk(d + 23));
    this.pl = new Float32Array(Math.round(sr * 0.25)); this.pr = new Float32Array(this.pl.length); this.pi = 0;
    this.hp = new Biq(); this.xl = new Float32Array(128); this.xr = new Float32Array(128);
    this.set(cfg);
  }
  set(c) { this.c = { ...AUX_DEF.rev, ...(c || {}) }; this.hp.set('hp', Math.max(20, this.c.lo), 0.707, this.sr); }
  process(il, ir, ol, or, n) {
    const { size, damp, pre, vol } = this.c, fb = 0.7 + size * 0.28, d = 0.1 + damp * 0.6, P = this.pl.length, pd = Math.min(P - 1, Math.round(pre * 0.001 * this.sr));
    if (this.xl.length < n) { this.xl = new Float32Array(n); this.xr = new Float32Array(n); }
    const xl = this.xl, xr = this.xr;
    for (let i = 0; i < n; i++) {
      this.pl[this.pi] = il[i]; this.pr[this.pi] = ir[i];
      const j = this.pi - pd < 0 ? this.pi - pd + P : this.pi - pd;
      xl[i] = this.pl[j]; xr[i] = this.pr[j];
      if (++this.pi >= P) this.pi = 0;
    }
    this.hp.run(xl, xr, n);
    this.side(xl, ol, n, this.cL, this.aL, fb, d, vol); this.side(xr, or, n, this.cR, this.aR, fb, d, vol);
  }
  side(x, o, n, C, A, fb, d, vol) {
    for (let i = 0; i < n; i++) {
      const xi = x[i] * 0.03 + 1e-18; let s = 0;
      for (let k = 0; k < 8; k++) { const c = C[k], y = c.b[c.i]; c.lp = y * (1 - d) + c.lp * d; c.b[c.i] = xi + c.lp * fb; if (++c.i >= c.b.length) c.i = 0; s += y; }
      for (let k = 0; k < 4; k++) { const a = A[k], y = a.b[a.i]; a.b[a.i] = s + y * 0.5; if (++a.i >= a.b.length) a.i = 0; s = y - s; }
      o[i] += s * vol;
    }
  }
}

/** Eco da mesa: no tempo da música, com lado a lado (ping-pong) e repetições cada vez mais abafadas. */
export class AuxDelay {
  constructor(sr, cfg) { this.sr = sr; this.N = Math.round(sr * 4); this.l = new Float32Array(this.N); this.r = new Float32Array(this.N); this.i = 0; this.fl = 0; this.fr = 0; this.set(cfg); }
  set(c) { this.c = { ...AUX_DEF.dly, bpm: 90, ...(c || {}) }; this.d = Math.max(64, Math.min(this.N - 1, Math.round(this.c.beats * 60 / this.c.bpm * this.sr))); this.a = Math.exp(-2 * Math.PI * Math.min(18000, this.c.tone) / this.sr); }
  process(il, ir, ol, or, n) {
    const { fb, ping, vol } = this.c, N = this.N, a = this.a;
    for (let i = 0; i < n; i++) {
      let j = this.i - this.d; if (j < 0) j += N;
      const yl = this.l[j], yr = this.r[j];
      this.fl = (1 - a) * yl + a * this.fl + 1e-18; this.fr = (1 - a) * yr + a * this.fr + 1e-18;
      if (ping) { this.l[this.i] = (il[i] + ir[i]) * 0.6 + this.fr * fb; this.r[this.i] = this.fl * (fb > 0 ? Math.min(0.98, fb + 0.25) : 0); }
      else { this.l[this.i] = il[i] + this.fl * fb; this.r[this.i] = ir[i] + this.fr * fb; }
      if (++this.i >= N) this.i = 0;
      ol[i] += this.fl * vol; or[i] += this.fr * vol;
    }
  }
}

// ---------- a mesa inteira
const NEW_AUTO = ['pan', 'hp', 'eco'];
/** Alguma coisa da mesa muda o som desta linha do tempo? (se não, o caminho antigo é usado, igual sempre foi) */
export function deskOn(tl) {
  if (!tl || tl.deskOff) return false;
  return (tl.tracks || []).some((t) => stripOn(t.strip) || NEW_AUTO.some((k) => t.auto?.[k]?.some((p) => Math.abs(p.v - AUTO_DEF[k]) > 0.001)))
    || stripOn(tl.master?.strip) || (tl.master?.vol ?? 1) !== 1;
}
/** Grupo de destino de uma faixa, se ainda existir. */
export const busOf = (tl, tr) => (tr.strip?.out && !tr.strip.off && (tl.buses || []).find((b) => b.id === tr.strip.out)) || null;
/** Faixa que comanda o "abaixar quando toca" desta faixa. */
export const duckSrc = (tl, tr) => { const id = !tr.strip?.off && tr.strip?.duck?.src; return id && id !== tr.id ? (tl.tracks || []).find((t) => t.id === id) || null : null; };
