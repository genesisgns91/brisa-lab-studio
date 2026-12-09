// Brisa Lab Studio — efeitos pontuais (one-shots): sons que aparecem poucas vezes
// ao longo do áudio, como um gongo, um trovão distante ou o canto de um pássaro.
// Os sintetizados são gerados por código; os marcados com 🎙️ usam gravações CC0 de samples/fx/.
import { rng, biquadCoefs, reverb } from './dsp.js';
import { SAMPLE_FX } from './sample-data.js';

const TAU = Math.PI * 2;

export const EFFECTS = [
  { id: 'tigelaFx', name: 'Tigela tibetana (toque)', icon: '🥣', group: 'Meditação', dur: 10 },
  { id: 'gongoFx', name: 'Gongo', icon: '🔔', group: 'Meditação', dur: 10 },
  { id: 'sinoTemplo', name: 'Sino de templo', icon: '🛕', group: 'Meditação', dur: 8 },
  { id: 'om', name: 'Om (voz sintetizada)', icon: '🕉️', group: 'Meditação', dur: 7 },
  { id: 'carrilhao', name: 'Carrilhão de vento', icon: '🎐', group: 'Meditação', dur: 6 },
  { id: 'brilho', name: 'Brilho mágico', icon: '✨', group: 'Transições', dur: 4 },
  { id: 'whoosh', name: 'Whoosh suave', icon: '💨', group: 'Transições', dur: 3 },
  { id: 'riser', name: 'Subida (riser)', icon: '📈', group: 'Transições', dur: 6 },
  { id: 'impacto', name: 'Impacto cinematográfico', icon: '💥', group: 'Transições', dur: 6 },
  { id: 'harpaGliss', name: 'Glissando de harpa', icon: '🪉', group: 'Transições', dur: 5 },
  { id: 'kalimbaFrase', name: 'Frase de kalimba', icon: '🎶', group: 'Transições', dur: 5 },
  { id: 'trovaoFx', name: 'Trovão distante', icon: '⛈️', group: 'Natureza', dur: 9 },
  { id: 'gota', name: 'Gota d\'água', icon: '💧', group: 'Natureza', dur: 3 },
  { id: 'rajada', name: 'Rajada de vento', icon: '🌬️', group: 'Natureza', dur: 7 },
  { id: 'ondaFx', name: 'Onda quebrando', icon: '🌊', group: 'Natureza', dur: 8 },
  { id: 'passaro', name: 'Canto de pássaro', icon: '🐦', group: 'Natureza', dur: 4 },
  { id: 'coruja', name: 'Coruja', icon: '🦉', group: 'Natureza', dur: 4 },
  { id: 'lobo', name: 'Uivo distante', icon: '🐺', group: 'Natureza', dur: 7 },
  { id: 'coracao', name: 'Batida de coração', icon: '❤️', group: 'Corpo', dur: 3 },
  { id: 'respiro', name: 'Respiração', icon: '🫁', group: 'Corpo', dur: 6 },
  { id: 'tigelaFriccao', name: 'Tigela cantando (friccionada)', icon: '🥣', group: 'Meditação', dur: 12 },
  { id: 'drilbu', name: 'Drilbu (sino ritual tibetano)', icon: '🔔', group: 'Meditação', dur: 7 },
  { id: 'damaruFx', name: 'Damaru (rufo ritual)', icon: '🪘', group: 'Meditação', dur: 4 },
  { id: 'dungchenFx', name: 'Dungchen (trompa tibetana)', icon: '📯', group: 'Meditação', dur: 9 },
  { id: 'chuvaBastao', name: 'Pau de chuva', icon: '🌧️', group: 'Natureza', dur: 7 },
  // gravações reais (CC0) — ficam em samples/fx/
  ...SAMPLE_FX.map((e) => ({ ...e, name: '🎙️ ' + e.name, group: e.group === 'Meditação' ? 'Meditação (real)' : e.group })),
];
export const effectById = (id) => EFFECTS.find((e) => e.id === id);

export const FX_CONTROLS = [
  { key: 'pitch', label: 'Altura', min: -12, max: 12, step: 1, def: 0, fmt: 'st' },
  { key: 'tone', label: 'Timbre (escuro ↔ brilhante)', min: 0, max: 1, step: 0.05, def: 0.5 },
  { key: 'decay', label: 'Duração', min: 0.4, max: 1.6, step: 0.05, def: 1 },
  { key: 'space', label: 'Ambiente (reverb)', min: 0, max: 1, step: 0.05, def: 0.4 },
  { key: 'pan', label: 'Posição (esquerda ↔ direita)', min: -1, max: 1, step: 0.05, def: 0, fmt: 'pan' },
];
export const defaultFxParams = () => Object.fromEntries(FX_CONTROLS.map((c) => [c.key, c.def]));

// filtro linear (não circular)
function lin(x, type, f, q, sr) {
  const [b0, b1, b2, a1, a2] = biquadCoefs(type, Math.min(f, sr * 0.45), q, sr);
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const xi = x[i]; const o = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = o; y[i] = o; }
  return y;
}
function linVar(x, type, fFn, q, sr) {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = null;
  for (let i = 0; i < x.length; i++) {
    if ((i & 63) === 0) c = biquadCoefs(type, Math.min(sr * 0.45, Math.max(20, fFn(i))), q, sr);
    const xi = x[i]; const o = c[0] * xi + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = xi; y2 = y1; y1 = o; y[i] = o;
  }
  return y;
}
const noise = (n, r) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; return a; };
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
function bell(out, sr, t0, f, partials, decay, gain, r) {
  // partials: [razão, amplitude, decaimento relativo]
  const s0 = Math.round(t0 * sr);
  for (const [ratio, amp, dr] of partials) {
    const fr = f * ratio * (1 + (r() - 0.5) * 0.002), d = decay * dr, len = Math.min(out.length - s0, Math.round(d * 6 * sr));
    const ph = r() * TAU, beat = 0.3 + r() * 1.2;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      out[s0 + i] += Math.sin(TAU * fr * t + ph) * amp * gain * env(t, 0.002, d) * (1 + 0.15 * Math.sin(TAU * beat * t));
    }
  }
}
function pluck(out, sr, t0, f, gain, r, damp = 0.996) {
  const p = Math.max(2, Math.round(sr / f)), buf = new Float32Array(p);
  for (let i = 0; i < p; i++) buf[i] = r() * 2 - 1;
  const s0 = Math.round(t0 * sr), len = Math.min(out.length - s0, sr * 4);
  let k = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const v = buf[k]; const nv = (v + last) * 0.5 * damp; last = v; buf[k] = nv; k = (k + 1) % p;
    out[s0 + i] += v * gain;
  }
}

const GEN = {
  tigelaFriccao(n, sr, r, p, f0) {
    // baqueta girando na borda: o som cresce devagar e "canta" com batimentos
    const o = new Float32Array(n); const f = 196 * f0; const len = Math.min(n, Math.round(sr * 10 * p.decay));
    const parts = [[1, 1], [2.71, 0.35], [5.15, 0.12]]; const ph = parts.map(() => r() * TAU);
    for (let i = 0; i < len; i++) {
      const t = i / sr, grow = Math.min(1, t / (3 * p.decay)), fade = Math.min(1, (len - i) / sr / 3);
      let v = 0; parts.forEach(([k, a], j) => { v += Math.sin(TAU * f * k * t + ph[j]) * a * (1 + 0.35 * Math.sin(TAU * (0.6 + j * 0.4) * t)); });
      o[i] = v * 0.28 * grow * fade;
    }
    const x = noise(n, r), rub = lin(x, 'bp', f * 2.71, 8, sr);
    for (let i = 0; i < len; i++) o[i] += rub[i] * 0.03 * Math.min(1, i / sr / 2) * Math.min(1, (len - i) / sr / 3);
    return o;
  },
  drilbu(n, sr, r, p, f0) {
    const o = new Float32Array(n);
    const parts = [[1, 1, 1], [1.5, 0.4, 0.8], [2.42, 0.6, 0.7], [3.3, 0.3, 0.5], [4.5, 0.2, 0.35], [6.2, 0.1, 0.25]];
    bell(o, sr, 0.05, 980 * f0, parts, 1.8 * p.decay, 0.3, r);
    bell(o, sr, 1.1, 980 * f0, parts, 1.4 * p.decay, 0.15, r); // segundo toque do badalo
    return o;
  },
  damaruFx(n, sr, r, p, f0) {
    const o = new Float32Array(n); const hits = Math.round(14 * p.decay);
    for (let k = 0; k < hits; k++) {
      const t0 = 0.05 + k * (0.085 + (k > hits * 0.6 ? 0.03 : 0)), s0 = Math.round(t0 * sr), f = 230 * f0 * (1 + (k % 2) * 0.08), g = 0.5 * (0.7 + r() * 0.3);
      for (let i = 0; i < sr * 0.15 && s0 + i < n; i++) { const t = i / sr; o[s0 + i] += Math.sin(TAU * f * t * (1 + 0.5 * Math.exp(-t * 60))) * Math.exp(-t * 28) * g + (r() * 2 - 1) * Math.exp(-t * 200) * 0.25 * g; }
    }
    return o;
  },
  dungchenFx(n, sr, r, p, f0) {
    const o = new Float32Array(n); const f = 55 * f0; const len = Math.min(n, Math.round(sr * 7 * p.decay));
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr; ph += TAU * f * (1 + 0.006 * Math.sin(TAU * 2.3 * t)) / sr;
      let v = 0; for (let h = 1; h < 24; h++) v += Math.sin(ph * h) / h * (h < 4 ? 1 : 0.6);
      o[i] = v * 0.25 * Math.min(1, t / 1.2) * Math.min(1, (len - i) / sr / 1.5) * (1 + 0.2 * Math.sin(TAU * 3 * t));
    }
    const a = lin(o, 'bp', 280, 2, sr), b = lin(o, 'lp', 700, 0.7, sr);
    for (let i = 0; i < n; i++) o[i] = a[i] * 1.4 + b[i];
    return o;
  },
  chuvaBastao(n, sr, r, p) {
    // milhares de sementes caindo: grãos curtos filtrados, densidade sobe e desce
    const o = new Float32Array(n); const len = Math.min(n, Math.round(sr * 5.5 * p.decay));
    const grains = Math.round(2600 * p.decay);
    for (let k = 0; k < grains; k++) {
      const u = r(); const t0 = Math.sqrt(u) * len * (0.3 + 0.7 * r()); const s0 = Math.floor(t0);
      const env0 = Math.sin(Math.PI * s0 / len), g = 0.12 * (0.4 + r()) * env0, f = 2500 + r() * 5000;
      for (let i = 0; i < sr * 0.006 && s0 + i < n; i++) o[s0 + i] += Math.sin(TAU * f * i / sr) * Math.exp(-i / sr * 900) * g;
    }
    return lin(o, 'hp', 1200, 0.7, sr);
  },
  tigelaFx(n, sr, r, p, f0) { const o = new Float32Array(n); bell(o, sr, 0.05, 220 * f0, [[1, 1, 1], [2.71, 0.5, 0.6], [5.1, 0.25, 0.35], [8.2, 0.1, 0.2]], 3.2 * p.decay, 0.35, r); return o; },
  gongoFx(n, sr, r, p, f0) {
    const o = new Float32Array(n); const parts = [];
    for (let k = 0; k < 24; k++) parts.push([0.5 + k * 0.37 + r() * 0.2, 0.6 / (1 + k * 0.4), 0.5 + r() * 0.6]);
    bell(o, sr, 0.05, 90 * f0, parts, 3 * p.decay, 0.25, r);
    for (let i = 0; i < n; i++) { const t = i / sr; o[i] *= Math.min(1, t / 0.6 + 0.25); }
    return o;
  },
  sinoTemplo(n, sr, r, p, f0) { const o = new Float32Array(n); bell(o, sr, 0.05, 330 * f0, [[0.56, 0.7, 1.4], [0.92, 0.5, 1.1], [1.19, 0.6, 1], [1.71, 0.4, 0.7], [2, 0.5, 0.6], [2.74, 0.25, 0.45], [3, 0.2, 0.4], [3.76, 0.12, 0.3]], 2.2 * p.decay, 0.3, r); return o; },
  om(n, sr, r, p, f0) {
    const o = new Float32Array(n); const f = 110 * f0; const len = Math.round(Math.min(n / sr - 0.5, 6 * p.decay) * sr);
    let ph = 0;
    for (let i = 0; i < len; i++) { const t = i / sr; ph += TAU * f * (1 + 0.004 * Math.sin(TAU * 5 * t)) / sr; let s = 0; for (let h = 1; h < 30; h++) s += Math.sin(ph * h) / h; o[i] = s * 0.2 * Math.min(1, t / 0.6) * Math.min(1, (len - i) / sr / 1.2); }
    const a = linVar(o, 'bp', (i) => 700 - 400 * Math.min(1, i / len * 1.6), 3, sr), b = lin(o, 'bp', 1100, 4, sr), m = lin(o, 'lp', 300, 0.7, sr);
    for (let i = 0; i < n; i++) { const w = Math.min(1, i / len * 1.6); o[i] = a[i] * 1.6 + b[i] * 0.5 * (1 - w) + m[i] * w * 1.2; }
    return o;
  },
  carrilhao(n, sr, r, p, f0) {
    const o = new Float32Array(n); const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const hits = 6 + Math.floor(r() * 6);
    for (let k = 0; k < hits; k++) bell(o, sr, 0.05 + r() * 2.5 * p.decay, 880 * f0 * 2 ** (scale[Math.floor(r() * scale.length)] / 12), [[1, 1, 1], [2.76, 0.3, 0.5], [5.4, 0.12, 0.3]], 1.2, 0.12, r);
    return o;
  },
  brilho(n, sr, r, p, f0) {
    const o = new Float32Array(n);
    for (let k = 0; k < 40; k++) { const t0 = 0.05 + (k / 40) * 1.8 * p.decay + r() * 0.1; bell(o, sr, t0, 1800 * f0 * 2 ** (Math.floor(r() * 12) / 12), [[1, 1, 1]], 0.35, 0.06 * (1 - k / 50), r); }
    return o;
  },
  whoosh(n, sr, r, p) {
    const len = Math.round(Math.min(n / sr, 2.4 * p.decay) * sr), x = noise(n, r);
    const y = linVar(x, 'bp', (i) => 300 + 3500 * Math.sin(Math.PI * Math.min(1, i / len)), 1.5, sr);
    for (let i = 0; i < n; i++) y[i] *= i < len ? Math.sin(Math.PI * i / len) ** 2 * 0.5 : 0;
    return y;
  },
  riser(n, sr, r, p, f0) {
    const len = Math.round(Math.min(n / sr - 0.3, 5 * p.decay) * sr), x = noise(n, r);
    const y = linVar(x, 'bp', (i) => 200 + 5000 * (i / len) ** 2, 2, sr);
    let ph = 0;
    for (let i = 0; i < n; i++) { const u = Math.min(1, i / len); ph += TAU * 110 * f0 * 2 ** (u * 2) / sr; y[i] = i < len ? (y[i] * 0.4 + Math.sin(ph) * 0.12) * u ** 1.5 : 0; }
    return y;
  },
  impacto(n, sr, r, p, f0) {
    const o = new Float32Array(n); let ph = 0; const x = lin(noise(n, r), 'lp', 900, 0.7, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (40 + 80 * Math.exp(-t * 6)) * f0 / sr; o[i] = Math.sin(ph) * 0.8 * Math.exp(-t / (1.2 * p.decay)) + x[i] * 0.5 * Math.exp(-t / 0.4); }
    return o;
  },
  harpaGliss(n, sr, r, p, f0) {
    const o = new Float32Array(n); const sc = [0, 2, 4, 7, 9];
    for (let k = 0; k < 14; k++) pluck(o, sr, 0.05 + k * 0.07 * p.decay, 220 * f0 * 2 ** ((sc[k % 5] + 12 * Math.floor(k / 5)) / 12), 0.25, r, 0.997);
    return o;
  },
  kalimbaFrase(n, sr, r, p, f0) {
    const o = new Float32Array(n); const sc = [0, 2, 4, 7, 9, 12];
    for (let k = 0; k < 5; k++) bell(o, sr, 0.05 + k * 0.32 * p.decay + r() * 0.05, 440 * f0 * 2 ** (sc[Math.floor(r() * sc.length)] / 12), [[1, 1, 1], [5.07, 0.2, 0.1]], 0.6, 0.25, r);
    return o;
  },
  trovaoFx(n, sr, r, p) {
    let a = 0; const o = new Float32Array(n);
    for (let i = 0; i < n; i++) { a = a * 0.995 + (r() * 2 - 1) * 0.05; o[i] = a; }
    const y = lin(o, 'lp', 260, 0.7, sr); const cr = lin(noise(n, r), 'bp', 1200, 1, sr);
    const len = Math.min(n, Math.round(7 * p.decay * sr));
    for (let i = 0; i < n; i++) { const t = i / sr; const e = i < len ? env(t, 0.25, 1.6 * p.decay) : 0; y[i] = y[i] * 3 * e * (1 + 0.5 * Math.sin(TAU * 1.7 * t) * Math.sin(TAU * 0.6 * t)) + cr[i] * 0.06 * env(t, 0.02, 0.25); }
    return y;
  },
  gota(n, sr, r, p, f0) {
    const o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (900 + 1600 * Math.min(1, t / 0.04)) * f0 / sr; o[i] = Math.sin(ph) * 0.5 * env(t, 0.001, 0.05 * p.decay); }
    return o;
  },
  rajada(n, sr, r, p) {
    const len = Math.round(Math.min(n / sr, 6 * p.decay) * sr), x = noise(n, r);
    const y = linVar(x, 'bp', (i) => 400 + 900 * Math.sin(Math.PI * Math.min(1, i / len)) + 150 * Math.sin(i / sr * 3), 0.8, sr);
    for (let i = 0; i < n; i++) y[i] *= i < len ? Math.sin(Math.PI * i / len) ** 1.5 * 0.45 : 0;
    return y;
  },
  ondaFx(n, sr, r, p) {
    const len = Math.round(Math.min(n / sr, 7 * p.decay) * sr), x = noise(n, r);
    const y = linVar(x, 'lp', (i) => 300 + 4000 * Math.exp(-(((i / len) - 0.35) ** 2) / 0.02), 0.6, sr);
    for (let i = 0; i < n; i++) { const u = i / len; y[i] *= i < len ? (u < 0.35 ? (u / 0.35) ** 2 : Math.exp(-(u - 0.35) * 4)) * 0.5 : 0; }
    return y;
  },
  passaro(n, sr, r, p, f0) {
    const o = new Float32Array(n); const notes = 4 + Math.floor(r() * 5); let t0 = 0.05;
    for (let k = 0; k < notes; k++) {
      const f = (2600 + r() * 1800) * f0, d = 0.06 + r() * 0.12, s0 = Math.round(t0 * sr), len = Math.round(d * sr); let ph = 0;
      const sweep = (r() - 0.3) * 1200;
      for (let i = 0; i < len && s0 + i < n; i++) { const u = i / len; ph += TAU * (f + sweep * u + 200 * Math.sin(TAU * 30 * u)) / sr; o[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * u) * 0.3; }
      t0 += d + 0.03 + r() * 0.12 * p.decay;
    }
    return o;
  },
  coruja(n, sr, r, p, f0) {
    const o = new Float32Array(n); const hoots = [[0.1, 0.35], [0.7, 0.2], [1.05, 0.55]];
    for (const [t0, d] of hoots) { const s0 = Math.round(t0 * p.decay * sr), len = Math.round(d * sr); let ph = 0; for (let i = 0; i < len && s0 + i < n; i++) { const u = i / len; ph += TAU * (380 - 40 * u) * f0 / sr; o[s0 + i] += (Math.sin(ph) + 0.2 * Math.sin(2 * ph)) * Math.sin(Math.PI * u) ** 0.7 * 0.35; } }
    const b = lin(noise(n, r), 'bp', 400 * f0, 3, sr); for (let i = 0; i < n; i++) o[i] += b[i] * Math.abs(o[i]) * 0.5;
    return o;
  },
  lobo(n, sr, r, p, f0) {
    const o = new Float32Array(n); const len = Math.round(Math.min(n / sr - 0.5, 5 * p.decay) * sr); let ph = 0;
    for (let i = 0; i < len; i++) { const u = i / len; const f = (380 + 300 * Math.sin(Math.PI * Math.min(1, u * 1.4)) - 120 * Math.max(0, u - 0.7)) * f0; ph += TAU * f * (1 + 0.006 * Math.sin(TAU * 5.5 * i / sr)) / sr; o[i] = (Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph)) * Math.sin(Math.PI * u) ** 0.6 * 0.3; }
    return lin(o, 'lp', 2200, 0.7, sr);
  },
  coracao(n, sr, r, p, f0) {
    const o = new Float32Array(n);
    for (const [t0, g] of [[0.05, 1], [0.33, 0.7], [1.15 * p.decay, 1], [1.43 * p.decay, 0.7]]) { const s0 = Math.round(t0 * sr); let ph = 0; for (let i = 0; i < sr * 0.3 && s0 + i < n; i++) { const t = i / sr; ph += TAU * (55 + 40 * Math.exp(-t * 30)) * f0 / sr; o[s0 + i] += Math.sin(ph) * g * 0.8 * env(t, 0.004, 0.07); } }
    return o;
  },
  respiro(n, sr, r, p) {
    const x = noise(n, r); const inh = 2.2 * p.decay, exh = 2.8 * p.decay;
    const y = linVar(x, 'bp', (i) => { const t = i / sr; return t < inh ? 900 + 500 * (t / inh) : 1300 - 600 * Math.min(1, (t - inh) / exh); }, 1, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; y[i] *= (t < inh ? Math.sin(Math.PI * t / inh) : t < inh + exh ? Math.sin(Math.PI * (t - inh) / exh) * 0.9 : 0) * 0.35; }
    return y;
  },
};

/** Gravação real: muda a altura (velocidade) e encurta/alonga o decaimento. */
function fromSample(smp, n, sr, p, f0) {
  const y = new Float32Array(n);
  const len = smp.length;
  for (let i = 0; i < n; i++) {
    const pos = i * f0; const k = Math.floor(pos);
    if (k + 1 >= len) break;
    const fr = pos - k; y[i] = smp[k] * (1 - fr) + smp[k + 1] * fr;
  }
  if (p.decay < 0.99) { // duração menor: fade exponencial mais cedo
    const keep = (len / f0) * p.decay;
    for (let i = 0; i < n; i++) { const t = i / keep; if (t > 0.5) y[i] *= Math.exp(-(t - 0.5) * 6); }
  }
  return y;
}

/** Gera um efeito pontual. Retorna [l, r] com `dur` segundos (+ cauda). */
export function renderEffect(id, params = {}, seed = 1, sr = 48000, smp = null) {
  const meta = effectById(id); if (!meta || !(GEN[id] || (meta.sample && smp))) throw new Error('efeito ' + id);
  const p = { ...defaultFxParams(), ...params };
  const dur = meta.dur * Math.max(1, p.decay) * (meta.sample ? 2 ** (Math.max(0, -p.pitch) / 12) : 1) + p.space * 2;
  const n = Math.round(dur * sr);
  const r = rng(seed * 7919 + 13);
  const f0 = 2 ** (p.pitch / 12);
  let x = meta.sample ? fromSample(smp, n, sr, p, f0) : GEN[id](n, sr, r, p, f0);
  // timbre: inclinação grave/agudo
  const tilt = (p.tone - 0.5) * 2;
  if (Math.abs(tilt) > 0.02) {
    const lo = lin(x, 'lp', 900, 0.7, sr);
    const y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const hi = x[i] - lo[i]; y[i] = lo[i] * (1 - Math.max(0, tilt) * 0.6) + hi * (1 + tilt * 0.9); }
    x = y;
  }
  // panorâmica + ambiente
  const pan = p.pan, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  let l = new Float32Array(n), rr = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = x[i] * gl * 1.41; rr[i] = x[i] * gr * 1.41; }
  if (p.space > 0.02) {
    l = reverb(l, sr, { size: 0.5 + p.space * 0.45, damp: 0.35, mix: p.space * 0.5 });
    rr = reverb(rr, sr, { size: 0.5 + p.space * 0.45, damp: 0.35, mix: p.space * 0.5, seedOffset: 23 });
  }
  // fade final curto e pico
  const fadeN = Math.round(sr * 0.3);
  let pk = 0;
  for (let i = 0; i < n; i++) { if (i > n - fadeN) { const g = (n - i) / fadeN; l[i] *= g; rr[i] *= g; } pk = Math.max(pk, Math.abs(l[i]), Math.abs(rr[i])); }
  if (pk > 0) { const g = 0.89 / pk; for (let i = 0; i < n; i++) { l[i] *= g; rr[i] *= g; } }
  return [l, rr];
}

export const effectLen = (id, params = {}) => { const m = effectById(id); const p = { ...defaultFxParams(), ...params }; return m ? m.dur * Math.max(1, p.decay) * (m.sample ? 2 ** (Math.max(0, -p.pitch) / 12) : 1) + p.space * 2 : 4; };
