// Brisa Lab Studio — mais efeitos por bloco (v1.68): dinâmica, movimento, lo-fi, ritmo, espaço e cor.
// Tudo é feito no aparelho, sem bibliotecas, e de forma circular (o fim emenda no começo),
// para o bloco continuar repetindo sem corte:
//  - modulações (tremolo, chorus, phaser...) têm um número inteiro de ciclos no tamanho do bloco;
//  - atrasos leem o sinal "dando a volta" (índice módulo n);
//  - filtros e detectores de volume são aquecidos com o final do próprio sinal.
import { biquadCoefs, reverb, rng, TAU } from './dsp.js';

/** Valores padrão (desligado) das chaves novas. */
export const MORE_DEF = {
  sub: 0, pres: 0, air: 0, monoLow: false,
  comp: 0, gate: 0, gain: 0,
  chorus: 0, flanger: 0, phaser: 0, vib: 0, sweep: 0, modRate: 0.5,
  trem: 0, apan: 0, stutter: 0, pulseDiv: 1, bpm: 0,
  crush: 0, vinyl: 0, wow: 0,
  pingpong: false, swell: 0, shimmer: 0,
  driveType: 'fita', exc: 0,
};

/** Efeitos que seguem a batida (precisam do BPM do projeto). */
export const PULSE_KEYS = ['trem', 'apan', 'stutter'];
/** Efeitos que usam "Velocidade do movimento". */
export const MOD_KEYS = ['chorus', 'flanger', 'phaser', 'vib', 'sweep'];

export const PULSE_DIVS = [
  { v: 16, t: '4 compassos (onda bem lenta)' }, { v: 8, t: '2 compassos' }, { v: 4, t: '1 compasso' },
  { v: 2, t: 'Meio compasso' }, { v: 1, t: '1 batida' }, { v: 0.5, t: '½ batida' }, { v: 0.25, t: '¼ de batida (rápido)' },
];
export const DRIVE_TYPES = [{ v: 'fita', t: '📼 Fita (macio)' }, { v: 'valvula', t: '💡 Válvula (quente)' }, { v: 'fuzz', t: '⚡ Fuzz (sujo)' }];

/** Limpa chaves auxiliares que só valem com o efeito ligado. */
export function cleanMore(out) {
  if (!MOD_KEYS.some((k) => out[k] > 0)) delete out.modRate;
  if (!PULSE_KEYS.some((k) => out[k] > 0)) { delete out.pulseDiv; delete out.bpm; }
  if (!(out.drive > 0)) delete out.driveType;
  return out;
}

// ---------- utilidades
const cycFreq = (hz, n, sr) => Math.max(1, Math.round(hz * n / sr)) / n; // ciclos por amostra (inteiro no bloco)
function biqC(x, type, f, q, sr, gain = 0) {
  const [b0, b1, b2, a1, a2] = biquadCoefs(type, Math.min(f, sr * 0.45), q, sr, gain);
  const n = x.length, out = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const warm = Math.min(n, Math.round(sr * 0.5));
  for (let k = n - warm; k < n; k++) { const xi = x[k], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; }
  for (let i = 0; i < n; i++) { const xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
/** Leitura circular com interpolação linear (d em amostras, pode ser fracionário). */
const tap = (x, n, p) => { p %= n; if (p < 0) p += n; const k = p | 0, f = p - k; return x[k] * (1 - f) + x[k + 1 < n ? k + 1 : 0] * f; };

// ---------- equalizador extra (sub, presença, ar)
export function eqMore(x, fx, sr) {
  if (fx.sub) x = biqC(x, 'peak', 55, 0.9, sr, fx.sub);
  if (fx.pres) x = biqC(x, 'peak', 3000, 0.9, sr, fx.pres);
  if (fx.air) x = biqC(x, 'hs', 12000, 0.707, sr, fx.air);
  return x;
}

// ---------- saturação por tipo + "brilho" (exciter)
export function saturate(x, drive, type) {
  const n = x.length, y = new Float32Array(n);
  if (type === 'valvula') { // assimétrica: harmônicos pares, mais "quente"
    const k = 1 + drive * 6, b = 0.25 * drive, off = Math.tanh(b), norm = 1 / (Math.tanh(k + b) - off || 1);
    for (let i = 0; i < n; i++) y[i] = (Math.tanh(x[i] * k + b) - off) * norm * (1 - drive * 0.4);
  } else if (type === 'fuzz') { // corte duro arredondado
    const k = 2 + drive * 18;
    for (let i = 0; i < n; i++) { const v = x[i] * k; y[i] = (v / (1 + Math.abs(v))) * (0.9 - drive * 0.45); }
  } else {
    const k = 1 + drive * 5, norm = 1 / Math.tanh(k);
    for (let i = 0; i < n; i++) y[i] = Math.tanh(x[i] * k) * norm * (1 - drive * 0.35);
  }
  return y;
}
export function exciter(x, amt, sr) {
  const hi = biqC(x, 'hp', 3200, 0.707, sr), n = x.length, y = new Float32Array(n), k = 2 + amt * 6;
  for (let i = 0; i < n; i++) y[i] = x[i] + Math.tanh(hi[i] * k) * amt * 0.35;
  return y;
}

// ---------- lo-fi: bits e taxa de amostragem baixa
export function crush(x, amt) {
  const n = x.length, y = new Float32Array(n);
  const bits = 16 - amt * 12, q = Math.pow(2, bits - 1), hold = 1 + Math.floor(amt * amt * 10);
  let v = 0;
  for (let i = 0; i < n; i++) { if (i % hold === 0) v = Math.round(x[i] * q) / q; y[i] = v; }
  return y;
}

// ---------- dinâmica (sobre os dois lados juntos, para não mexer no estéreo)
function envelope(a, b, sr, atk, rel) {
  const n = a.length, env = new Float32Array(n);
  const ca = Math.exp(-1 / (sr * atk)), cr = Math.exp(-1 / (sr * rel));
  let e = 0;
  const step = (i) => { const v = Math.max(Math.abs(a[i]), Math.abs(b[i])); e = v > e ? ca * e + (1 - ca) * v : cr * e + (1 - cr) * v; return e; };
  const warm = Math.min(n, Math.round(sr * 0.6));
  for (let k = n - warm; k < n; k++) step(k);
  for (let i = 0; i < n; i++) env[i] = step(i);
  return env;
}
/** Compressor: deixa o volume mais constante (partes baixas sobem, picos descem). */
export function compress(a, b, amt, sr) {
  const env = envelope(a, b, sr, 0.008, 0.18), n = a.length;
  const thr = Math.pow(10, (-8 - amt * 24) / 20), ratio = 1.5 + amt * 4.5, slope = 1 - 1 / ratio;
  const makeup = Math.pow(10, (amt * 24 * slope * 0.55) / 20);
  const oa = new Float32Array(n), ob = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const e = env[i];
    const g = e > thr ? Math.pow(thr / e, slope) : 1;
    oa[i] = a[i] * g * makeup; ob[i] = b[i] * g * makeup;
  }
  return [oa, ob];
}
/** Portão de ruído: abaixa o chiado/ruído de fundo entre as frases. */
export function gate(a, b, amt, sr) {
  const env = envelope(a, b, sr, 0.002, 0.05), n = a.length;
  const thr = Math.pow(10, (-62 + amt * 32) / 20), floor = Math.pow(10, (-6 - amt * 30) / 20);
  const ca = Math.exp(-1 / (sr * 0.003)), cr = Math.exp(-1 / (sr * 0.12));
  const oa = new Float32Array(n), ob = new Float32Array(n);
  let g = 1;
  const step = (i) => { const t = env[i] > thr ? 1 : floor; g = t > g ? ca * g + (1 - ca) * t : cr * g + (1 - cr) * t; return g; };
  const warm = Math.min(n, Math.round(sr * 0.5));
  for (let k = n - warm; k < n; k++) step(k);
  for (let i = 0; i < n; i++) { const gg = step(i); oa[i] = a[i] * gg; ob[i] = b[i] * gg; }
  return [oa, ob];
}

// ---------- movimento (modulação)
/** Chorus: 3 vozes levemente desafinadas (som mais "cheio" e largo). */
export function chorus(x, amt, rate, sr, side = 0) {
  const n = x.length, y = new Float32Array(n), w = cycFreq(rate * 0.8 + 0.1, n, sr) * TAU;
  const base = 0.016 * sr, dep = 0.005 * sr;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let v = 0; v < 3; v++) s += tap(x, n, i - base - dep * (0.5 + 0.5 * Math.sin(w * i + v * 2.094 + side * 1.57)) - v * 0.003 * sr);
    y[i] = x[i] * (1 - amt * 0.35) + s * (amt * 0.42);
  }
  return y;
}
/** Flanger: atraso curtinho que varia (som de "avião passando"). */
export function flanger(x, amt, rate, sr, side = 0) {
  const n = x.length, w = cycFreq(rate * 0.5 + 0.05, n, sr) * TAU, fb = 0.35 + amt * 0.4;
  const dly = (i) => (0.0007 + 0.0045 * (0.5 + 0.5 * Math.sin(w * i + side * 1.57))) * sr;
  let y = Float32Array.from(x);
  for (let pass = 0; pass < 3; pass++) { const p = new Float32Array(n); for (let i = 0; i < n; i++) p[i] = x[i] + fb * tap(y, n, i - dly(i)); y = p; }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (x[i] + amt * tap(y, n, i - dly(i))) / (1 + amt * 0.6);
  return out;
}
/** Phaser: 6 filtros passa-tudo que se movem (som que "gira"). */
export function phaser(x, amt, rate, sr, side = 0) {
  const n = x.length, w = cycFreq(rate * 0.6 + 0.05, n, sr) * TAU, st = new Float32Array(12);
  let fbv = 0;
  const step = (i) => {
    const f = 250 * Math.pow(12, 0.5 + 0.5 * Math.sin(w * i + side * 1.2));
    const t = Math.tan(Math.PI * Math.min(f, sr * 0.45) / sr), a = (t - 1) / (t + 1);
    let s = x[i] + fbv * 0.55;
    for (let k = 0; k < 6; k++) { const xp = st[k * 2], yp = st[k * 2 + 1]; const yv = a * s + xp - a * yp; st[k * 2] = s; st[k * 2 + 1] = yv; s = yv; }
    fbv = s;
    return x[i] * (1 - amt * 0.5) + s * amt * 0.5;
  };
  const warm = Math.min(n, Math.round(sr * 0.3));
  for (let k = n - warm; k < n; k++) step(k);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = step(i);
  return y;
}
/** Vibrato (tom ondulando) e fita gasta (wow/flutter): atraso modulado, só o sinal molhado. */
export function pitchWobble(x, vib, wow, rate, sr, side = 0) {
  const n = x.length;
  const wv = cycFreq(rate * 4 + 2, n, sr) * TAU, ww = cycFreq(0.55, n, sr) * TAU, wf = cycFreq(6.3, n, sr) * TAU;
  const base = 0.008 * sr, dv = vib * 0.0035 * sr, dw = wow * 0.0028 * sr, df = wow * 0.0004 * sr;
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = tap(x, n, i - base - dv * Math.sin(wv * i) - dw * Math.sin(ww * i + side * 0.3) - df * Math.sin(wf * i));
  return y;
}
/** Filtro que anda (auto-wah): passa-banda ressonante varrendo graves ↔ agudos. */
export function sweep(x, amt, rate, sr, side = 0) {
  const n = x.length, w = cycFreq(rate * 0.8 + 0.05, n, sr) * TAU;
  let lp = 0, bp = 0;
  const step = (i) => {
    const f = 220 * Math.pow(18, 0.5 - 0.5 * Math.cos(w * i + side * 0.8));
    const g = 2 * Math.sin(Math.PI * Math.min(f, sr / 6) / sr), q = 0.35;
    const hp = x[i] - lp - q * bp; bp += g * hp; lp += g * bp;
    return x[i] * (1 - amt) + (lp * 0.6 + bp * 0.9) * amt;
  };
  const warm = Math.min(n, Math.round(sr * 0.2));
  for (let k = n - warm; k < n; k++) step(k);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = step(i);
  return y;
}

// ---------- ritmo (segue o BPM do projeto)
export function pulse(a, b, fx, sr) {
  const n = a.length, bpm = fx.bpm > 0 ? fx.bpm : 90, hz = bpm / 60 / (fx.pulseDiv || 1);
  const w = cycFreq(hz, n, sr), oa = new Float32Array(n), ob = new Float32Array(n);
  const edge = Math.min(0.12, 0.006 * sr * w * 2 + 0.02); // borda suave (fração do ciclo)
  for (let i = 0; i < n; i++) {
    const ph = (w * i) % 1;
    let gl = 1, gr = 1;
    if (fx.trem > 0) { const g = 1 - fx.trem * (0.5 - 0.5 * Math.cos(TAU * ph)); gl *= g; gr *= g; }
    if (fx.stutter > 0) {
      const on = ph < 0.5 ? (ph < edge ? ph / edge : ph > 0.5 - edge ? (0.5 - ph) / edge : 1) : 0;
      const g = 1 - fx.stutter * (1 - (0.5 - 0.5 * Math.cos(Math.PI * on)));
      gl *= g; gr *= g;
    }
    if (fx.apan > 0) { const p = Math.sin(TAU * ph) * fx.apan; gl *= p > 0 ? 1 - p : 1; gr *= p < 0 ? 1 + p : 1; }
    oa[i] = a[i] * gl; ob[i] = b[i] * gr;
  }
  return [oa, ob];
}

// ---------- espaço
/** Eco pingue-pongue: as repetições pulam de um lado para o outro. */
export function pingPong(a, b, mix, time, fb, sr) {
  const n = a.length, d = Math.max(1, Math.min(n - 1, Math.round(time * sr)));
  const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = (a[i] + b[i]) * 0.5;
  let L = new Float32Array(n), R = new Float32Array(n);
  const passes = Math.min(10, 2 + Math.ceil(Math.log(0.001) / Math.log(Math.max(0.05, fb)) * d / n));
  for (let p = 0; p < passes; p++) {
    const nl = new Float32Array(n), nr = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = (i - d + n * 8) % n; nl[i] = m[j] + fb * R[j]; nr[i] = fb * L[j]; }
    L = nl; R = nr;
  }
  const oa = new Float32Array(n), ob = new Float32Array(n);
  for (let i = 0; i < n; i++) { oa[i] = a[i] + mix * L[i]; ob[i] = b[i] + mix * R[i]; }
  return [oa, ob];
}
/** Reverb ao contrário: o som "cresce" antes de cada nota (efeito de sonho). */
export function swell(x, amt, sr, seedOffset = 0) {
  const r = x.slice().reverse();
  const wet = reverb(r, sr, { size: 0.9, damp: 0.3, mix: 1, seedOffset }).reverse();
  const n = x.length, y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = x[i] + wet[i] * amt * 0.55;
  return y;
}
/** Oitava acima por grãos (para o brilho do "shimmer"). */
function octaveUp(x) {
  // dois "grãos" que leem o sinal em velocidade dobrada, cruzando suavemente (a emenda cai no silêncio do outro)
  const n = x.length, G = 2048, H = G / 2, y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t1 = i % G, t2 = (i + H) % G;
    const w1 = Math.sin(Math.PI * t1 / G) ** 2;
    y[i] = tap(x, n, i - (G - t1)) * w1 + tap(x, n, i - (G - t2)) * (1 - w1);
  }
  return y;
}
/** Shimmer: reverb enorme com uma oitava acima, brilhando (muito usado em música de meditação). */
export function shimmer(x, amt, sr, seedOffset = 0) {
  const up = biqC(octaveUp(x), 'hp', 400, 0.707, sr);
  const wet = reverb(up, sr, { size: 0.97, damp: 0.25, mix: 1, seedOffset });
  const n = x.length, y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = x[i] + wet[i] * amt * 0.45;
  return y;
}

// ---------- graves no centro (som firme em celular, carro e caixa mono)
export function monoLow(a, b, sr) {
  const n = a.length, s = new Float32Array(n);
  for (let i = 0; i < n; i++) s[i] = (a[i] - b[i]) * 0.5;
  const sl = biqC(biqC(s, 'lp', 160, 0.707, sr), 'lp', 160, 0.707, sr);
  const oa = new Float32Array(n), ob = new Float32Array(n);
  for (let i = 0; i < n; i++) { oa[i] = a[i] - sl[i]; ob[i] = b[i] + sl[i]; }
  return [oa, ob];
}

// ---------- disco de vinil (chiado + estalos), gerado com semente fixa
export function vinyl(a, b, amt, sr) {
  const n = a.length, r = rng(9173), oa = Float32Array.from(a), ob = Float32Array.from(b);
  let h = 0, lpv = 0;
  const hiss = amt * 0.012, rate = (2 + amt * 10) / sr;
  // aquece o filtro do chiado
  for (let i = 0; i < n; i++) {
    const wn = r() * 2 - 1; lpv += 0.25 * (wn - lpv); h = lpv * hiss;
    oa[i] += h; ob[i] += h * 0.9;
  }
  const pops = Math.round(n * rate);
  for (let k = 0; k < pops; k++) {
    const at = Math.floor(r() * n), g = (0.04 + r() * r() * 0.25) * amt, len = 8 + Math.floor(r() * 40), sgn = r() > 0.5 ? 1 : -1, side = r();
    for (let j = 0; j < len; j++) { const v = sgn * g * Math.exp(-j / (len * 0.25)) * (j % 2 ? -0.6 : 1); const p = (at + j) % n; oa[p] += v * (side > 0.3 ? 1 : 0.4); ob[p] += v * (side < 0.7 ? 1 : 0.4); }
  }
  return [oa, ob];
}

/**
 * Aplica os efeitos novos por etapa. Chamado por applyClipFx (clipfx.js):
 * 'pre' (portão), 'dyn' (compressor), 'mod' (movimento), 'space' (shimmer/swell) e 'post' (ritmo, mono, vinil, ganho).
 */
export function stageMore(stage, a, b, fx, sr) {
  if (stage === 'pre') {
    if (fx.gate > 0) [a, b] = gate(a, b, fx.gate, sr);
  } else if (stage === 'dyn') {
    if (fx.comp > 0) [a, b] = compress(a, b, fx.comp, sr);
  } else if (stage === 'mod') {
    const R = fx.modRate ?? 0.5;
    if (fx.chorus > 0) { a = chorus(a, fx.chorus, R, sr, 0); b = chorus(b, fx.chorus, R, sr, 1); }
    if (fx.flanger > 0) { a = flanger(a, fx.flanger, R, sr, 0); b = flanger(b, fx.flanger, R, sr, 1); }
    if (fx.phaser > 0) { a = phaser(a, fx.phaser, R, sr, 0); b = phaser(b, fx.phaser, R, sr, 1); }
    if (fx.vib > 0 || fx.wow > 0) { a = pitchWobble(a, fx.vib, fx.wow, R, sr, 0); b = pitchWobble(b, fx.vib, fx.wow, R, sr, 1); }
    if (fx.sweep > 0) { a = sweep(a, fx.sweep, R, sr, 0); b = sweep(b, fx.sweep, R, sr, 1); }
  } else if (stage === 'space') {
    if (fx.swell > 0) { a = swell(a, fx.swell, sr, 0); b = swell(b, fx.swell, sr, 31); }
    if (fx.shimmer > 0) { a = shimmer(a, fx.shimmer, sr, 0); b = shimmer(b, fx.shimmer, sr, 17); }
  } else if (stage === 'post') {
    if (PULSE_KEYS.some((k) => fx[k] > 0)) [a, b] = pulse(a, b, fx, sr);
    if (fx.monoLow) [a, b] = monoLow(a, b, sr);
    if (fx.vinyl > 0) [a, b] = vinyl(a, b, fx.vinyl, sr);
    if (fx.gain) { const g = Math.pow(10, fx.gain / 20), n = a.length, oa = new Float32Array(n), ob = new Float32Array(n); for (let i = 0; i < n; i++) { oa[i] = a[i] * g; ob[i] = b[i] * g; } a = oa; b = ob; }
  }
  return [a, b];
}
