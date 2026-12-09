// Brisa Lab Studio — sons de natureza, ruídos e meditação, 100% gerados por código.
import {
  rng, TAU, qf, white, pink, brown, circ, filt, filtVar, onePoleLP, smoothMod,
  addWrap, addWrapStereo, normRms, reverb, scale, resampleCirc,
} from './dsp.js';
import { SOUNDS2, GEN2 } from './nature2.js';
import { SOUNDS3, GEN3, HIDE_SYNTH, REMAP_TO_REAL } from './nature3.js';

export const FREQS = [
  { v: 174, t: '174 Hz' }, { v: 285, t: '285 Hz' }, { v: 396, t: '396 Hz' }, { v: 417, t: '417 Hz' },
  { v: 432, t: '432 Hz' }, { v: 528, t: '528 Hz' }, { v: 639, t: '639 Hz' }, { v: 741, t: '741 Hz' },
  { v: 852, t: '852 Hz' }, { v: 963, t: '963 Hz' }, { v: 136.1, t: '136,1 Hz (OM)' }, { v: 110, t: '110 Hz' },
];
export const BEATS = [
  { v: 2, t: 'Delta 2 Hz (sono profundo)' }, { v: 4, t: 'Theta 4 Hz (transe)' },
  { v: 6, t: 'Theta 6 Hz (meditação)' }, { v: 8, t: 'Alfa 8 Hz (relaxar)' },
  { v: 10, t: 'Alfa 10 Hz (calma)' }, { v: 14, t: 'Beta 14 Hz (foco)' }, { v: 40, t: 'Gama 40 Hz (concentração)' },
];

const amt = (label = 'Intensidade') => ({ key: 'amt', label, type: 'range', def: 0.5 });

export const SOUNDS = [
  { id: 'chuva', name: 'Chuva', group: 'Chuva', icon: '🌧️', controls: [amt('Intensidade')] },
  { id: 'chuvaTelhado', name: 'Chuva no telhado', group: 'Chuva', icon: '🏠', controls: [amt('Intensidade')] },
  { id: 'trovoes', name: 'Trovões', group: 'Chuva', icon: '⛈️', controls: [amt('Frequência')] },
  { id: 'ondas', name: 'Ondas do mar', group: 'Água', icon: '🌊', controls: [amt('Tamanho')] },
  { id: 'riacho', name: 'Riacho', group: 'Água', icon: '🏞️', controls: [amt('Correnteza')] },
  { id: 'gotas', name: 'Gotas na caverna', group: 'Água', icon: '💧', controls: [amt('Quantidade')] },
  { id: 'vento', name: 'Vento', group: 'Vento', icon: '🌬️', controls: [amt('Força')] },
  { id: 'folhas', name: 'Vento nas árvores', group: 'Vento', icon: '🌳', controls: [amt('Força')] },
  { id: 'lareira', name: 'Fogo / lareira', group: 'Fogo', icon: '🔥', controls: [amt('Estalos')] },
  { id: 'passaros', name: 'Pássaros', group: 'Pássaros', icon: '🐦', controls: [amt('Quantidade')] },
  { id: 'grilos', name: 'Grilos (noite)', group: 'Insetos', icon: '🦗', controls: [amt('Quantidade')] },
  { id: 'coracao', name: 'Batimento cardíaco', group: 'Meditação', icon: '🫀', controls: [amt('Ritmo')] },
  { id: 'branco', name: 'Ruído branco', group: 'Ruídos', icon: '⚪', controls: [] },
  { id: 'rosa', name: 'Ruído rosa', group: 'Ruídos', icon: '🌸', controls: [] },
  { id: 'marrom', name: 'Ruído marrom', group: 'Ruídos', icon: '🟤', controls: [amt('Profundidade')] },
  { id: 'ventilador', name: 'Ventilador', group: 'Ruídos', icon: '🌀', controls: [amt('Velocidade')] },
  { id: 'biblioteca', name: 'Biblioteca silenciosa', group: 'Foco', icon: '📚', controls: [amt('Movimento')] },
  { id: 'relogio', name: 'Relógio (tique-taque)', group: 'Foco', icon: '🕰️', controls: [] },
  { id: 'tigelas', name: 'Tigelas tibetanas', group: 'Meditação', icon: '🥣', controls: [amt('Toques')] },
  { id: 'om', name: 'Mantra OM (sintetizado)', group: 'Meditação', icon: '🕉️', controls: [{ key: 'freq', label: 'Nota', type: 'select', def: 136.1, options: FREQS }] },
  { id: 'binaural', name: 'Batida binaural (fones)', group: 'Frequências', icon: '🎧', controls: [
    { key: 'freq', label: 'Portadora', type: 'select', def: 432, options: FREQS },
    { key: 'beat', label: 'Onda cerebral', type: 'select', def: 6, options: BEATS }] },
  { id: 'isocronico', name: 'Tom isocrônico', group: 'Frequências', icon: '〰️', controls: [
    { key: 'freq', label: 'Tom', type: 'select', def: 432, options: FREQS },
    { key: 'beat', label: 'Pulso', type: 'select', def: 10, options: BEATS }] },
  { id: 'tom', name: 'Frequência pura', group: 'Frequências', icon: '🔔', controls: [
    { key: 'freq', label: 'Frequência', type: 'select', def: 528, options: FREQS }] },
];

export function soundById(id) { return SOUNDS.find((s) => s.id === id); }

// ------------------------------------------------------------------
// Utilidades de eventos
function decayNoise(len, r, tau, sr) {
  const ev = new Float32Array(len);
  for (let i = 0; i < len; i++) ev[i] = (r() * 2 - 1) * Math.exp(-i / (tau * sr));
  return ev;
}
function sineBurst(len, f0, f1, tau, sr, attack = 0.002) {
  const ev = new Float32Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr, k = i / len;
    const f = f0 + (f1 - f0) * k;
    ph += TAU * f / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t / tau);
    ev[i] = Math.sin(ph) * env;
  }
  return ev;
}
function bandEvent(ev, f, q, sr) {
  // filtra um evento curto (não circular)
  const out = new Float32Array(ev.length);
  const a = TAU * f / sr, al = Math.sin(a) / (2 * q), c = Math.cos(a), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < ev.length; i++) {
    const x = ev[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y;
  }
  return out;
}
function stereoNoise(n, r, sr, kind) {
  const g = kind === 'pink' ? pink : kind === 'brown' ? brown : white;
  return [g(n, r, sr), g(n, r, sr)];
}

// ------------------------------------------------------------------
const GEN = {
  branco(n, sr, L, r) { return normRms(stereoNoise(n, r, sr, 'white'), 0.1); },
  rosa(n, sr, L, r) { return normRms(stereoNoise(n, r, sr, 'pink'), 0.1); },
  marrom(n, sr, L, r, p) {
    const [a, b] = stereoNoise(n, r, sr, 'brown');
    const f = 300 + (1 - p.amt) * 1500;
    return normRms([filt(a, 'lp', f, 0.6, sr), filt(b, 'lp', f, 0.6, sr)], 0.12);
  },

  chuva(n, sr, L, r, p) {
    const I = p.amt;
    const [a, b] = stereoNoise(n, r, sr, 'pink');
    const mod = smoothMod(L, r, 6, 25);
    const g = (i) => 0.75 + 0.25 * mod(i / sr);
    const lo = 900 + I * 800;
    const out = [a, b].map((x) => {
      let y = filt(x, 'hp', lo, 0.7, sr);
      y = filt(y, 'lp', 7000 + I * 4000, 0.7, sr);
      for (let i = 0; i < n; i++) y[i] *= g(i);
      return y;
    });
    // gotas individuais
    const dens = 60 + I * 340;
    const count = Math.round(dens * L);
    for (let k = 0; k < count; k++) {
      const big = r() < 0.08;
      const len = Math.round(sr * (big ? 0.03 : 0.008));
      let ev = decayNoise(len, r, big ? 0.006 : 0.0015, sr);
      ev = bandEvent(ev, 2000 + r() * 6000, big ? 3 : 1.2, sr);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.8 - 0.9, (big ? 0.5 : 0.18) * (0.3 + r()));
    }
    return normRms(out, 0.1);
  },

  chuvaTelhado(n, sr, L, r, p) {
    const I = p.amt;
    const [a, b] = stereoNoise(n, r, sr, 'brown');
    const out = [a, b].map((x) => filt(filt(x, 'lp', 1500, 0.7, sr), 'peak', 400, 1, sr, 4));
    const count = Math.round((150 + I * 450) * L);
    for (let k = 0; k < count; k++) {
      const len = Math.round(sr * 0.025);
      let ev = decayNoise(len, r, 0.004, sr);
      ev = bandEvent(ev, 600 + r() * 1800, 2.5, sr);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.6 - 0.8, 0.35 * (0.3 + r()));
    }
    // goteira ocasional
    const drips = Math.round(L / 3);
    for (let k = 0; k < drips; k++) {
      const ev = sineBurst(Math.round(sr * 0.12), 900 + r() * 700, 1500 + r() * 900, 0.03, sr);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.4 - 0.7, 0.35);
    }
    return normRms(out, 0.1);
  },

  trovoes(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const count = Math.max(1, Math.round(L / (40 - p.amt * 28)));
    for (let k = 0; k < count; k++) {
      const dur = 5 + r() * 7;
      const len = Math.round(sr * dur);
      const near = r() < 0.35;
      const src = brown(len, r, sr);
      const ev = new Float32Array(len);
      // várias "ondas" de estrondo
      const bumps = 3 + Math.floor(r() * 5);
      const bt = Array.from({ length: bumps }, () => [r() * dur * 0.6, 0.4 + r() * 1.6, 0.3 + r()]);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        let e = 0;
        for (const [t0, w, g] of bt) if (t > t0) e += g * Math.exp(-(t - t0) / w) * Math.min(1, (t - t0) / 0.15);
        e *= Math.min(1, (dur - t) / 1.5);
        ev[i] = src[i] * e;
      }
      let lp = filtEvent(ev, near ? 900 : 300, sr);
      if (near) {
        const crack = bandEvent(decayNoise(Math.round(sr * 0.6), r, 0.12, sr), 1800, 0.5, sr);
        for (let i = 0; i < crack.length; i++) lp[i] += crack[i] * 1.2;
      }
      const pos = r() * n, pan = r() * 1.4 - 0.7;
      addWrapStereo(out[0], out[1], lp, pos, pan, near ? 1 : 0.7);
    }
    const res = out.map((x) => reverb(x, sr, { size: 0.9, mix: 0.25 }));
    return normRms(res, 0.09, 0.95);
  },

  ondas(n, sr, L, r, p) {
    const size = p.amt;
    const period = 9 + (1 - size) * 5;
    const waves = Math.max(1, Math.round(L / period));
    const T = L / waves;
    const mkEnv = (offset) => {
      const params = Array.from({ length: waves }, () => ({ jitter: (r() - 0.5) * T * 0.25, amp: 0.6 + r() * 0.4, rise: 0.35 + r() * 0.15 }));
      return (t) => {
        let e = 0;
        for (let w = 0; w < waves; w++) {
          const pr = params[w];
          let x = ((t - w * T - pr.jitter - offset) % L + L) % L; // tempo desde início da onda
          if (x > T * 1.6) continue;
          const pk = T * pr.rise;
          const v = x < pk ? Math.pow(Math.sin((x / pk) * Math.PI / 2), 2) : Math.exp(-(x - pk) / (T * 0.28));
          e += v * pr.amp;
        }
        return e;
      };
    };
    const envs = [mkEnv(0), mkEnv(0.35)];
    const out = envs.map((env) => {
      const x = pink(n, r, sr);
      const ev = new Float32Array(n);
      for (let i = 0; i < n; i++) ev[i] = env(i / sr);
      const y = filtVar(x, 'lp', (i) => 250 + 4500 * Math.pow(Math.min(1.2, ev[i]), 2), 0.6, sr);
      const deep = filt(brown(n, r, sr), 'lp', 220, 0.7, sr);
      for (let i = 0; i < n; i++) y[i] = y[i] * (0.12 + ev[i] * (0.6 + size * 0.6)) + deep[i] * 0.35;
      return y;
    });
    return normRms(out, 0.11);
  },

  riacho(n, sr, L, r, p) {
    const I = p.amt;
    const [a, b] = stereoNoise(n, r, sr, 'pink');
    const mod = smoothMod(L, r, 0.4, 3, 5);
    const out = [a, b].map((x, ch) => {
      const y = filtVar(x, 'bp', (i) => 900 + 500 * mod(i / sr + ch * 0.7), 1.2, sr);
      scale([y], 0.6 + I * 0.5);
      return y;
    });
    const count = Math.round((120 + I * 380) * L);
    for (let k = 0; k < count; k++) {
      const f0 = 350 + Math.pow(r(), 1.5) * 1900;
      const tau = 0.008 + r() * 0.03;
      const ev = sineBurst(Math.round(sr * tau * 5), f0, f0 * (1.6 + r()), tau, sr, 0.001);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.8 - 0.9, 0.08 * (0.3 + r()));
    }
    return normRms(out, 0.1);
  },

  gotas(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const count = Math.round(L * (0.6 + p.amt * 3));
    const notes = [523, 587, 659, 784, 880, 1046, 1175].map((f) => f * (0.8 + r() * 0.1));
    for (let k = 0; k < count; k++) {
      const f0 = notes[Math.floor(r() * notes.length)] * (r() < 0.3 ? 0.5 : 1);
      const ev = sineBurst(Math.round(sr * 0.25), f0, f0 * 2.2, 0.035, sr, 0.0008);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.6 - 0.8, 0.4 * (0.4 + r()));
    }
    const amb = stereoNoise(n, r, sr, 'brown').map((x) => filt(x, 'lp', 400, 0.7, sr));
    const res = out.map((x, i) => {
      const y = reverb(x, sr, { size: 0.95, damp: 0.25, mix: 0.55, seedOffset: i * 23 });
      for (let j = 0; j < n; j++) y[j] += amb[i][j] * 0.15;
      return y;
    });
    return normRms(res, 0.08, 0.9);
  },

  vento(n, sr, L, r, p) {
    const F = p.amt;
    const gust = smoothMod(L, r, 4, 20, 5);
    const out = [0, 1].map((ch) => {
      const x = ch ? brown(n, r, sr) : brown(n, r, sr);
      const pk = pink(n, r, sr);
      for (let i = 0; i < n; i++) x[i] = x[i] * 0.7 + pk[i] * 0.5;
      const g = (i) => Math.max(0, 0.55 + 0.45 * gust(i / sr + ch * 0.4));
      const y = filtVar(x, 'bp', (i) => 250 + (500 + F * 700) * g(i), 0.9, sr);
      const wh = filtVar(pk, 'bp', (i) => 600 + 900 * g(i), 12, sr);
      for (let i = 0; i < n; i++) { const gi = g(i); y[i] = y[i] * (0.25 + gi * (0.8 + F)) + wh[i] * gi * gi * 0.25 * F; }
      return y;
    });
    return normRms(out, 0.11);
  },

  folhas(n, sr, L, r, p) {
    const F = p.amt;
    const gust = smoothMod(L, r, 3, 14, 5);
    const out = [0, 1].map((ch) => {
      const x = pink(n, r, sr);
      const flick = onePoleLP(white(n, r), 25, sr);
      const g = (i) => Math.max(0.05, 0.5 + 0.5 * gust(i / sr + ch * 0.6));
      let y = filt(x, 'hp', 1500, 0.7, sr);
      y = filt(y, 'lp', 9000, 0.7, sr);
      const body = filtVar(brown(n, r, sr), 'bp', (i) => 300 + 400 * g(i), 0.8, sr);
      for (let i = 0; i < n; i++) {
        const gi = g(i);
        y[i] = y[i] * gi * (0.6 + 8 * Math.abs(flick[i])) * (0.5 + F) + body[i] * gi * 0.6;
      }
      return y;
    });
    return normRms(out, 0.1);
  },

  lareira(n, sr, L, r, p) {
    const C = p.amt;
    const flick = smoothMod(L, r, 0.3, 2, 6);
    const out = [0, 1].map(() => {
      const rum = filt(brown(n, r, sr), 'lp', 180, 0.8, sr);
      const hiss = filt(pink(n, r, sr), 'bp', 3500, 0.8, sr);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) { const f = 0.7 + 0.3 * flick(i / sr); y[i] = rum[i] * f * 0.9 + hiss[i] * f * 0.12; }
      return y;
    });
    const count = Math.round(L * (4 + C * 26));
    for (let k = 0; k < count; k++) {
      const pos = r() * n, pan = r() * 1.6 - 0.8;
      const cluster = 1 + Math.floor(r() * (r() < 0.3 ? 8 : 2));
      for (let c = 0; c < cluster; c++) {
        const big = r() < 0.15;
        const len = Math.round(sr * (big ? 0.04 : 0.006));
        let ev = decayNoise(len, r, big ? 0.006 : 0.0008, sr);
        ev = bandEvent(ev, big ? 900 + r() * 1500 : 2500 + r() * 5000, big ? 4 : 1, sr);
        addWrapStereo(out[0], out[1], ev, pos + c * sr * (0.005 + r() * 0.05), pan, (big ? 0.9 : 0.6) * (0.3 + r()));
      }
    }
    return normRms(out, 0.1, 0.95);
  },

  passaros(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const birds = 2 + Math.round(p.amt * 5);
    for (let b = 0; b < birds; b++) {
      const kind = Math.floor(r() * 4);
      const base = 2200 + r() * 2800;
      const pan = r() * 1.8 - 0.9;
      const dist = 0.3 + r() * 0.7;
      const phrases = Math.round(L / (4 + r() * 10) * (0.4 + p.amt));
      for (let k = 0; k < phrases; k++) {
        const t0 = r() * n;
        const notes = 2 + Math.floor(r() * 6);
        let t = t0;
        for (let j = 0; j < notes; j++) {
          let ev;
          if (kind === 0) { // assobio descendente
            const d = 0.08 + r() * 0.15;
            ev = sineBurst(Math.round(sr * d), base * (1.1 + r() * 0.2), base * (0.7 + r() * 0.1), d / 2.5, sr, 0.01);
          } else if (kind === 1) { // trinado
            const d = 0.3 + r() * 0.4, len = Math.round(sr * d);
            ev = new Float32Array(len); let ph = 0;
            for (let i = 0; i < len; i++) { const tt = i / sr; const f = base * (1 + 0.08 * Math.sin(TAU * 28 * tt)); ph += TAU * f / sr; ev[i] = Math.sin(ph) * Math.sin(Math.PI * i / len) * (0.5 + 0.5 * Math.sin(TAU * 28 * tt)); }
          } else if (kind === 2) { // chilro ascendente
            const d = 0.04 + r() * 0.05;
            ev = sineBurst(Math.round(sr * d * 2), base * 0.8, base * 1.5, d / 2, sr, 0.004);
          } else { // gorjeio com vibrato
            const d = 0.15 + r() * 0.25, len = Math.round(sr * d);
            ev = new Float32Array(len); let ph = 0; const vf = 8 + r() * 10, f1 = base * (0.6 + r() * 0.3);
            for (let i = 0; i < len; i++) { const tt = i / sr; const f = f1 * (1 + 0.12 * Math.sin(TAU * vf * tt)); ph += TAU * f / sr; ev[i] = (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * Math.pow(Math.sin(Math.PI * i / len), 0.7); }
          }
          addWrapStereo(out[0], out[1], ev, t, pan, 0.25 * dist);
          t += ev.length + sr * (0.04 + r() * 0.12);
        }
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.7, damp: 0.5, mix: 0.3, seedOffset: i * 17 }));
    const amb = stereoNoise(n, r, sr, 'pink').map((x) => filt(filt(x, 'lp', 2500, 0.7, sr), 'hp', 200, 0.7, sr));
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += amb[c][i] * 0.05;
    return normRms(res, 0.07, 0.9);
  },

  grilos(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const count = 2 + Math.round(p.amt * 6);
    for (let c = 0; c < count; c++) {
      const f = qf(3800 + r() * 1400, L);
      const chirpPeriod = L / Math.max(1, Math.round(L / (0.6 + r() * 0.9)));
      const pulses = 2 + Math.floor(r() * 3);
      const pulseRate = 25 + r() * 15;
      const pan = r() * 1.8 - 0.9, gain = 0.3 + r() * 0.7, ph0 = r() * chirpPeriod;
      const pl = Math.cos((pan + 1) * Math.PI / 4), pr = Math.sin((pan + 1) * Math.PI / 4);
      const restEvery = 2 + Math.floor(r() * 5); // pausas ocasionais
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const tc = ((t + ph0) % chirpPeriod);
        const idx = Math.floor((t + ph0) / chirpPeriod);
        if (idx % restEvery === restEvery - 1) continue;
        const pt = tc * pulseRate;
        if (pt >= pulses) continue;
        const env = Math.pow(Math.sin(Math.PI * (pt % 1)), 2);
        const v = Math.sin(TAU * f * t) * env * gain;
        out[0][i] += v * pl; out[1][i] += v * pr;
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.6, mix: 0.25, seedOffset: i * 11 }));
    const amb = stereoNoise(n, r, sr, 'brown').map((x) => filt(x, 'lp', 300, 0.7, sr));
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += amb[c][i] * 0.2;
    return normRms(res, 0.06, 0.8);
  },

  coracao(n, sr, L, r, p) {
    const bpm = 52 + p.amt * 28;
    const beats = Math.max(1, Math.round(L * bpm / 60));
    const T = n / beats;
    const one = new Float32Array(n);
    const thump = (f, d, g) => { const len = Math.round(sr * d); const ev = new Float32Array(len); for (let i = 0; i < len; i++) { const t = i / sr; ev[i] = Math.sin(TAU * f * t * (1 - t * 0.6)) * Math.min(1, t / 0.008) * Math.exp(-t / (d / 4)) * g; } return ev; };
    for (let b = 0; b < beats; b++) {
      addWrap(one, thump(55, 0.18, 1), b * T);
      addWrap(one, thump(48, 0.16, 0.6), b * T + sr * 0.28);
    }
    const lp = filt(one, 'lp', 160, 0.7, sr);
    const amb = filt(brown(n, r, sr), 'lp', 250, 0.7, sr);
    const out = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) { out[0][i] = lp[i] + amb[i] * 0.15; out[1][i] = lp[i] + amb[i] * 0.15; }
    return normRms(out, 0.12, 0.95);
  },

  ventilador(n, sr, L, r, p) {
    const V = p.amt;
    const rot = qf(12 + V * 14, L) * 3; // passagem de pás
    const hum = qf(100 + V * 20, L);
    const out = [0, 1].map(() => {
      const b = filt(brown(n, r, sr), 'lp', 900 + V * 900, 0.7, sr);
      const pk = filt(pink(n, r, sr), 'lp', 3000 + V * 3000, 0.7, sr);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const am = 1 + 0.05 * Math.sin(TAU * rot * t);
        y[i] = (b[i] * 0.8 + pk[i] * 0.35) * am + 0.004 * Math.sin(TAU * hum * t) + 0.002 * Math.sin(TAU * hum * 2 * t);
      }
      return y;
    });
    return normRms(out, 0.11);
  },

  biblioteca(n, sr, L, r, p) {
    const hum = qf(120, L);
    const out = [0, 1].map(() => {
      const b = filt(brown(n, r, sr), 'lp', 350, 0.7, sr);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) y[i] = b[i] * 0.6 + 0.0015 * Math.sin(TAU * hum * i / sr);
      return y;
    });
    const ev = Math.round(L / (25 - p.amt * 17));
    for (let k = 0; k < ev; k++) {
      const pan = r() * 1.6 - 0.8, pos = r() * n;
      const type = r();
      if (type < 0.6) { // virar página
        const len = Math.round(sr * (0.25 + r() * 0.2));
        const e = new Float32Array(len);
        for (let i = 0; i < len; i++) { const x = i / len; e[i] = (r() * 2 - 1) * Math.pow(Math.sin(Math.PI * x), 2) * (0.6 + 0.4 * Math.sin(TAU * 18 * x)); }
        addWrapStereo(out[0], out[1], bandEvent(e, 2500 + r() * 2000, 0.8, sr), pos, pan, 0.25);
      } else if (type < 0.85) { // lápis
        const len = Math.round(sr * (0.6 + r() * 1.2));
        const e = new Float32Array(len);
        for (let i = 0; i < len; i++) { const x = i / sr; e[i] = (r() * 2 - 1) * Math.max(0, Math.sin(TAU * 6 * x)) * Math.min(1, x * 10) * Math.min(1, (len - i) / sr * 10); }
        addWrapStereo(out[0], out[1], bandEvent(e, 5000, 1.5, sr), pos, pan, 0.06);
      } else { // cadeira/passo distante
        addWrapStereo(out[0], out[1], bandEvent(decayNoise(Math.round(sr * 0.15), r, 0.03, sr), 300, 2, sr), pos, pan, 0.25);
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.75, damp: 0.5, mix: 0.3, seedOffset: i * 13 }));
    return normRms(res, 0.05, 0.6);
  },

  relogio(n, sr, L, r) {
    const ticks = Math.max(1, Math.round(L));
    const T = n / ticks;
    const out = new Float32Array(n);
    for (let k = 0; k < ticks; k++) {
      const ev = bandEvent(decayNoise(Math.round(sr * 0.03), r, 0.003, sr), k % 2 ? 2600 : 3400, 6, sr);
      addWrap(out, ev, k * T, 1);
    }
    const y = reverb(out, sr, { size: 0.5, mix: 0.2 });
    return normRms([y, Float32Array.from(y)], 0.04, 0.5);
  },

  tigelas(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const hits = Math.max(1, Math.round(L / (22 - p.amt * 14)));
    const roots = [110, 130.8, 146.8, 164.8, 196, 220];
    const ratios = [1, 2.76, 5.4, 8.9];
    for (let h = 0; h < hits; h++) {
      const f0 = roots[Math.floor(r() * roots.length)] * (r() < 0.5 ? 1 : 2);
      const dur = 14 + r() * 8;
      const len = Math.round(sr * dur);
      const evL = new Float32Array(len), evR = new Float32Array(len);
      ratios.forEach((ra, j) => {
        const f = f0 * ra, beat = 0.6 + r() * 2.2;
        const amp = [1, 0.5, 0.25, 0.12][j], tau = dur / (1.5 + j * 1.4);
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const e = amp * Math.min(1, t / 0.004) * Math.exp(-t / tau);
          evL[i] += e * Math.sin(TAU * f * t) * (0.75 + 0.25 * Math.cos(TAU * beat * t));
          evR[i] += e * Math.sin(TAU * f * t + 0.6) * (0.75 + 0.25 * Math.sin(TAU * beat * t));
        }
      });
      const pos = Math.floor((h / hits) * n + r() * n / hits * 0.5);
      const fade = Math.round(sr * 1.5);
      for (let i = len - fade; i < len; i++) { const g = (len - i) / fade; evL[i] *= g; evR[i] *= g; }
      addWrap(out[0], evL, pos, 0.5);
      addWrap(out[1], evR, pos, 0.5);
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.85, mix: 0.3, seedOffset: i * 19 }));
    return normRms(res, 0.09, 0.9);
  },

  om(n, sr, L, r, p) {
    const f0 = qf(p.freq || 136.1, L);
    const breaths = Math.max(1, Math.round(L / 9));
    const BT = L / breaths;
    const voices = [0, 0.7, -0.6, 1.3].map((c) => ({ f: f0 * Math.pow(2, c / 1200 * 4), ph: r() * TAU }));
    const H = 18;
    const src = new Float32Array(n);
    // fonte "vocal": harmônicos com 1/n e vibrato muito leve
    for (const v of voices) {
      for (let h = 1; h <= H; h++) {
        const fh = qf(v.f * h, L);
        if (fh > sr / 2.2) break;
        const a = 1 / h, w = TAU * fh / sr, cw = Math.cos(w), sw = Math.sin(w);
        let c = Math.cos(v.ph * h), s = Math.sin(v.ph * h);
        for (let i = 0; i < n; i++) {
          src[i] += a * s;
          const c2 = c * cw - s * sw; s = s * cw + c * sw; c = c2;
          if ((i & 4095) === 0) { const m = 1 / Math.hypot(c, s); c *= m; s *= m; }
        }
      }
    }
    // envelope de respiração e transição O -> M (formantes)
    const env = (t) => { const x = (t % BT) / BT; return Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.05)), 0.8); };
    const om = (t) => { const x = (t % BT) / BT; return Math.min(1, Math.max(0, (x - 0.45) / 0.3)); };
    const f1 = filtVar(src, 'bp', (i) => 450 - 150 * om(i / sr), 6, sr);
    const f2 = filtVar(src, 'bp', (i) => 800 - 500 * om(i / sr), 7, sr);
    const nas = filt(src, 'lp', 300, 0.8, sr);
    const y = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr, m = om(t);
      y[i] = (f1[i] * (1 - m * 0.6) + f2[i] * 0.5 * (1 - m) + nas[i] * (0.25 + m * 0.9)) * env(t);
    }
    // sub-oitava suave
    const sub = qf(f0 / 2, L);
    for (let i = 0; i < n; i++) y[i] += 0.25 * Math.sin(TAU * sub * i / sr) * env(i / sr);
    const a = reverb(y, sr, { size: 0.9, mix: 0.35, seedOffset: 0 });
    const b = reverb(y, sr, { size: 0.9, mix: 0.35, seedOffset: 31 });
    return normRms([a, b], 0.1, 0.9);
  },

  binaural(n, sr, L, r, p) {
    const fc = qf(p.freq || 432, L), fb = qf(p.beat || 6, L);
    const a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      a[i] = Math.sin(TAU * fc * t);
      b[i] = Math.sin(TAU * (fc + fb) * t);
    }
    return normRms([a, b], 0.08, 0.3);
  },

  isocronico(n, sr, L, r, p) {
    const fc = qf(p.freq || 432, L), fr = qf(p.beat || 10, L);
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const pulse = Math.pow(0.5 - 0.5 * Math.cos(TAU * fr * t), 2);
      a[i] = Math.sin(TAU * fc * t) * pulse;
    }
    return normRms([a, Float32Array.from(a)], 0.06, 0.3);
  },

  tom(n, sr, L, r, p) {
    const fc = qf(p.freq || 528, L), sw = qf(0.1, L);
    const a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr, s = Math.sin(TAU * fc * t) + 0.08 * Math.sin(TAU * fc * 2 * t);
      a[i] = s * (0.9 + 0.1 * Math.sin(TAU * sw * t));
      b[i] = s * (0.9 + 0.1 * Math.cos(TAU * sw * t));
    }
    return normRms([a, b], 0.07, 0.3);
  },
};

function filtEvent(ev, f, sr) {
  const a = Math.exp(-TAU * f / sr);
  const out = new Float32Array(ev.length);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < ev.length; i++) { y1 = (1 - a) * ev[i] + a * y1; y2 = (1 - a) * y1 + a * y2; out[i] = y2 * 2; }
  return out;
}

/** Gera um som circular. Retorna [esquerda, direita] Float32Array de tamanho n. */
// ------------------------------------------------------------------
// Sons adicionais (v2)
SOUNDS.push(
  { id: 'garoa', name: 'Garoa fina', group: 'Chuva', icon: '🌦️', controls: [amt('Intensidade')] },
  { id: 'chuvaFloresta', name: 'Chuva na floresta', group: 'Chuva', icon: '🌲', controls: [amt('Intensidade')] },
  { id: 'cachoeira', name: 'Cachoeira', group: 'Água', icon: '💦', controls: [amt('Força')] },
  { id: 'baleias', name: 'Canto de baleias', group: 'Animais', icon: '🐋', controls: [amt('Quantidade')] },
  { id: 'paudechuva', name: 'Pau de chuva', group: 'Meditação', icon: '🎋', controls: [amt('Velocidade')] },
  { id: 'nevasca', name: 'Nevasca', group: 'Vento', icon: '❄️', controls: [amt('Força')] },
  { id: 'sapos', name: 'Sapos na lagoa', group: 'Sapos e rãs', icon: '🐸', controls: [amt('Quantidade')] },
  { id: 'corujas', name: 'Corujas', group: 'Pássaros', icon: '🦉', controls: [amt('Quantidade')] },
  { id: 'cigarras', name: 'Cigarras (verão)', group: 'Insetos', icon: '☀️', controls: [amt('Quantidade')] },
  { id: 'gaivotas', name: 'Gaivotas', group: 'Pássaros', icon: '🕊️', controls: [amt('Quantidade')] },
  { id: 'azul', name: 'Ruído azul', group: 'Ruídos', icon: '🔵', controls: [] },
  { id: 'violeta', name: 'Ruído violeta', group: 'Ruídos', icon: '🟣', controls: [] },
  { id: 'cinza', name: 'Ruído cinza', group: 'Ruídos', icon: '🩶', controls: [] },
  { id: 'verde', name: 'Ruído verde', group: 'Ruídos', icon: '🟢', controls: [] },
  { id: 'trem', name: 'Viagem de trem', group: 'Viagem e cidade', icon: '🚆', controls: [amt('Velocidade')] },
  { id: 'aviao', name: 'Cabine de avião', group: 'Viagem e cidade', icon: '✈️', controls: [amt('Potência')] },
  { id: 'cidade', name: 'Cidade ao longe', group: 'Viagem e cidade', icon: '🌃', controls: [amt('Movimento')] },
  { id: 'teclado', name: 'Teclado digitando', group: 'Foco', icon: '⌨️', controls: [amt('Velocidade')] },
  { id: 'sinosVento', name: 'Sinos de vento', group: 'Sinos', icon: '🎐', controls: [amt('Vento')] },
  { id: 'gongo', name: 'Gongo', group: 'Meditação', icon: '🪘', controls: [amt('Toques')] },
  { id: 'tanpura', name: 'Tanpura (drone indiano)', group: 'Meditação', icon: '🪕', controls: [{ key: 'freq', label: 'Nota base', type: 'select', def: 136.1, options: FREQS }] },
  { id: 'tambor', name: 'Tambor xamânico', group: 'Meditação', icon: '🥁', controls: [amt('Ritmo')] },
  { id: 'didgeridoo', name: 'Didgeridoo', group: 'Meditação', icon: '🪵', controls: [amt('Movimento')] },
);

function tone(len, sr, fFn, envFn, harm = [1]) {
  const ev = new Float32Array(len); let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr; ph += TAU * fFn(t) / sr;
    let v = 0; for (let h = 0; h < harm.length; h++) v += harm[h] * Math.sin(ph * (h + 1));
    ev[i] = v * envFn(t);
  }
  return ev;
}

Object.assign(GEN, {
  garoa(n, sr, L, r, p) {
    const [a, b] = stereoNoise(n, r, sr, 'pink');
    const out = [a, b].map((x) => filt(filt(x, 'hp', 2500, 0.7, sr), 'lp', 9000, 0.7, sr));
    scale(out, 0.5);
    const count = Math.round((40 + p.amt * 140) * L);
    for (let k = 0; k < count; k++) {
      const ev = bandEvent(decayNoise(Math.round(sr * 0.006), r, 0.0012, sr), 3000 + r() * 6000, 1.5, sr);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.8 - 0.9, 0.12 * (0.3 + r()));
    }
    return normRms(out, 0.07);
  },
  chuvaFloresta(n, sr, L, r, p) {
    const base = GEN.chuva(n, sr, L, r, { amt: p.amt * 0.6 });
    scale(base, 0.6);
    const count = Math.round((20 + p.amt * 60) * L);
    for (let k = 0; k < count; k++) {
      const big = r() < 0.3;
      let ev = decayNoise(Math.round(sr * (big ? 0.05 : 0.02)), r, big ? 0.01 : 0.004, sr);
      ev = bandEvent(ev, 500 + r() * 1500, big ? 5 : 2.5, sr);
      addWrapStereo(base[0], base[1], ev, r() * n, r() * 1.8 - 0.9, (big ? 0.35 : 0.15) * (0.3 + r()));
    }
    const res = base.map((x, i) => reverb(x, sr, { size: 0.6, damp: 0.5, mix: 0.2, seedOffset: i * 9 }));
    return normRms(res, 0.1);
  },
  cachoeira(n, sr, L, r, p) {
    const mod = smoothMod(L, r, 2, 9, 5);
    const out = [0, 1].map((ch) => {
      const w = white(n, r), pk = pink(n, r, sr), br = brown(n, r, sr);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) y[i] = (w[i] * 0.25 + pk[i] * 0.9 + br[i] * (0.5 + p.amt)) * (0.85 + 0.15 * mod(i / sr + ch));
      return filt(filt(y, 'lp', 7000, 0.7, sr), 'peak', 300, 0.8, sr, 3 + p.amt * 4);
    });
    return normRms(out, 0.12);
  },
  baleias(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const calls = Math.max(1, Math.round(L / (14 - p.amt * 8)));
    for (let k = 0; k < calls; k++) {
      const d = 2 + r() * 4, f0 = 120 + r() * 500, f1 = f0 * (0.5 + r() * 1.5), vib = 3 + r() * 4;
      const ev = tone(Math.round(sr * d), sr, (t) => f0 + (f1 - f0) * (t / d) + 6 * Math.sin(TAU * vib * t),
        (t) => Math.sin(Math.PI * t / d) ** 1.5, [1, 0.35, 0.12]);
      addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.4 - 0.7, 0.4);
    }
    const amb = stereoNoise(n, r, sr, 'brown').map((x) => filt(x, 'lp', 250, 0.7, sr));
    const res = out.map((x, i) => { const y = reverb(filt(x, 'lp', 2500, 0.7, sr), sr, { size: 0.97, damp: 0.6, mix: 0.6, seedOffset: i * 29 }); for (let j = 0; j < n; j++) y[j] += amb[i][j] * 0.25; return y; });
    return normRms(res, 0.09, 0.9);
  },
  paudechuva(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const T = 3.5 - p.amt * 1.5, waves = Math.max(1, Math.round(L / T)), Tn = n / waves;
    for (let w = 0; w < waves; w++) {
      const grains = 900, pan = (w % 2 ? 0.4 : -0.4);
      for (let g = 0; g < grains; g++) {
        const x = r(), env = Math.sin(Math.PI * x) ** 0.8;
        if (r() > env) continue;
        const ev = bandEvent(decayNoise(Math.round(sr * 0.004), r, 0.0008, sr), 3000 + r() * 5000, 3, sr);
        addWrapStereo(out[0], out[1], ev, w * Tn + x * Tn, pan + (x - 0.5) * 0.8, 0.12 * (0.4 + r()));
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.5, mix: 0.2, seedOffset: i * 7 }));
    return normRms(res, 0.07, 0.9);
  },
  nevasca(n, sr, L, r, p) {
    const base = GEN.vento(n, sr, L, r, { amt: 0.6 + p.amt * 0.4 });
    const gust = smoothMod(L, r, 2, 8, 4);
    for (let c = 0; c < 2; c++) {
      const wh = filtVar(pink(n, r, sr), 'bp', (i) => 900 + 700 * gust(i / sr + c), 18, sr);
      const hiss = filt(white(n, r), 'hp', 5000, 0.7, sr);
      for (let i = 0; i < n; i++) { const g = Math.max(0, gust(i / sr + c)); base[c][i] += wh[i] * g * 0.6 + hiss[i] * 0.03 * (0.5 + g); }
    }
    return normRms(base, 0.11);
  },
  sapos(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const frogs = 2 + Math.round(p.amt * 6);
    for (let f = 0; f < frogs; f++) {
      const f0 = 180 + r() * 350, rate = 18 + r() * 30, pan = r() * 1.8 - 0.9, g = 0.3 + r() * 0.7;
      const calls = Math.round(L / (1.5 + r() * 5));
      for (let k = 0; k < calls; k++) {
        const d = 0.15 + r() * 0.45;
        const ev = tone(Math.round(sr * d), sr, () => f0, (t) => Math.max(0, Math.sin(TAU * rate * t)) ** 2 * Math.sin(Math.PI * t / d), [1, 0.6, 0.4, 0.25, 0.15]);
        addWrapStereo(out[0], out[1], ev, r() * n, pan, 0.25 * g);
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.6, mix: 0.25, seedOffset: i * 5 }));
    const amb = stereoNoise(n, r, sr, 'brown').map((x) => filt(x, 'lp', 300, 0.7, sr));
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += amb[c][i] * 0.15;
    return normRms(res, 0.07, 0.9);
  },
  corujas(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const owls = 1 + Math.round(p.amt * 2);
    for (let o = 0; o < owls; o++) {
      const f0 = 330 + r() * 150, pan = r() * 1.6 - 0.8;
      const calls = Math.max(1, Math.round(L / (12 + r() * 14) * (0.5 + p.amt)));
      for (let k = 0; k < calls; k++) {
        let t0 = r() * n;
        const hoots = 2 + Math.floor(r() * 3);
        for (let h = 0; h < hoots; h++) {
          const d = h === hoots - 1 ? 0.7 : 0.3;
          const ev = tone(Math.round(sr * d), sr, (t) => f0 * (1 - 0.06 * t / d), (t) => Math.min(1, t / 0.06) * Math.min(1, (d - t) / 0.12), [1, 0.15]);
          addWrapStereo(out[0], out[1], ev, t0, pan, 0.35);
          t0 += sr * (d + 0.18 + r() * 0.2);
        }
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.85, damp: 0.5, mix: 0.4, seedOffset: i * 3 }));
    const amb = GEN.grilos(n, sr, L, r, { amt: 0.15 });
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += amb[c][i] * 0.35;
    return normRms(res, 0.07, 0.9);
  },
  cigarras(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const count = 1 + Math.round(p.amt * 4);
    for (let c = 0; c < count; c++) {
      const len = Math.round(sr * (6 + r() * 10)), am = 120 + r() * 90, fc = 4200 + r() * 2500;
      let ev = white(len, r);
      ev = bandEvent(ev, fc, 4, sr);
      for (let i = 0; i < len; i++) { const t = i / sr, x = i / len; ev[i] *= (0.6 + 0.4 * Math.sin(TAU * am * t)) * Math.sin(Math.PI * x) ** 0.6 * (x > 0.8 ? 1 - (x - 0.8) * 3 : 1); }
      const reps = Math.max(1, Math.round(L / (15 + r() * 15)));
      for (let k = 0; k < reps; k++) addWrapStereo(out[0], out[1], ev, r() * n, r() * 1.6 - 0.8, 0.4);
    }
    const amb = GEN.folhas(n, sr, L, r, { amt: 0.2 });
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += amb[c][i] * 0.2;
    return normRms(out, 0.07, 0.9);
  },
  gaivotas(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const calls = Math.max(1, Math.round(L / (8 - p.amt * 5)));
    for (let k = 0; k < calls; k++) {
      let t0 = r() * n; const pan = r() * 1.6 - 0.8, f0 = 1100 + r() * 500;
      for (let j = 0; j < 1 + Math.floor(r() * 4); j++) {
        const d = 0.25 + r() * 0.2;
        const ev = tone(Math.round(sr * d), sr, (t) => f0 * (1 + 0.4 * Math.sin(Math.PI * t / d)) * (1 - 0.35 * t / d) + 20 * Math.sin(TAU * 25 * t),
          (t) => Math.min(1, t / 0.02) * Math.exp(-t / (d * 0.7)), [1, 0.5, 0.3, 0.2, 0.1]);
        addWrapStereo(out[0], out[1], bandEvent(ev, 1800, 0.6, sr), t0, pan, 0.3);
        t0 += sr * (d + 0.08 + r() * 0.15);
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.7, mix: 0.35, seedOffset: i * 13 }));
    const waves = GEN.ondas(n, sr, L, r, { amt: 0.3 });
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += waves[c][i] * 0.25;
    return normRms(res, 0.08, 0.9);
  },
  azul(n, sr, L, r) { return normRms([0, 1].map(() => { const x = pink(n, r, sr); const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = x[i] - x[(i - 1 + n) % n]; return filt(y, 'lp', 16000, 0.7, sr); }), 0.08); },
  violeta(n, sr, L, r) { return normRms([0, 1].map(() => { const x = white(n, r); const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = x[i] - x[(i - 1 + n) % n]; return filt(y, 'lp', 16000, 0.7, sr); }), 0.06); },
  cinza(n, sr, L, r) { return normRms([0, 1].map(() => filt(filt(pink(n, r, sr), 'peak', 3000, 0.6, sr, -10), 'ls', 120, 0.7, sr, 6)), 0.1); },
  verde(n, sr, L, r) { return normRms([0, 1].map(() => filt(pink(n, r, sr), 'bp', 500, 0.45, sr)), 0.1); },
  trem(n, sr, L, r, p) {
    const out = [0, 1].map(() => { const b = filt(brown(n, r, sr), 'lp', 400, 0.7, sr); const pk = filt(pink(n, r, sr), 'lp', 2500, 0.7, sr); const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = b[i] * 0.9 + pk[i] * 0.2; return y; });
    const period = 1.6 - p.amt * 0.8, cycles = Math.max(1, Math.round(L / period)), T = n / cycles;
    for (let k = 0; k < cycles; k++) {
      for (const off of [0, 0.12]) {
        const ev = bandEvent(decayNoise(Math.round(sr * 0.08), r, 0.015, sr), 180 + r() * 80, 2.5, sr);
        addWrapStereo(out[0], out[1], ev, k * T + off * sr, 0, 0.9);
        addWrapStereo(out[0], out[1], ev, k * T + T * 0.5 + off * sr, 0.1, 0.7);
      }
    }
    return normRms(out, 0.11);
  },
  aviao(n, sr, L, r, p) {
    const f = qf(95 + p.amt * 40, L), f2 = qf(f * 1.007, L);
    const out = [0, 1].map(() => { const b = filt(brown(n, r, sr), 'lp', 500 + p.amt * 300, 0.7, sr); const pk = filt(pink(n, r, sr), 'lp', 1800, 0.7, sr); const y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; y[i] = b[i] + pk[i] * 0.35 + 0.006 * (Math.sin(TAU * f * t) + Math.sin(TAU * f2 * t)); } return y; });
    return normRms(out, 0.12);
  },
  cidade(n, sr, L, r, p) {
    const out = [0, 1].map(() => filt(brown(n, r, sr), 'lp', 350, 0.7, sr));
    scale(out, 0.6);
    const cars = Math.round(L / (8 - p.amt * 5));
    for (let k = 0; k < cars; k++) {
      const d = 3 + r() * 4, len = Math.round(sr * d), dir = r() < 0.5 ? 1 : -1;
      let ev = pink(len, r, sr); ev = bandEvent(ev, 400 + r() * 400, 0.7, sr);
      const L2 = new Float32Array(len), R2 = new Float32Array(len);
      for (let i = 0; i < len; i++) { const x = i / len, e = Math.exp(-((x - 0.5) ** 2) / 0.04), pan = dir * (x * 2 - 1); L2[i] = ev[i] * e * (1 - pan) * 0.5; R2[i] = ev[i] * e * (1 + pan) * 0.5; }
      const pos = r() * n; addWrap(out[0], L2, pos, 0.8); addWrap(out[1], R2, pos, 0.8);
    }
    const horns = Math.round(L / 40 * (0.5 + p.amt));
    for (let k = 0; k < horns; k++) {
      const ev = tone(Math.round(sr * 0.5), sr, () => 420 + r() * 0, (t) => Math.min(1, t / 0.02) * Math.min(1, (0.5 - t) / 0.05), [1, 0.5, 0.33, 0.25]);
      addWrapStereo(out[0], out[1], bandEvent(ev, 600, 0.8, sr), r() * n, r() * 1.4 - 0.7, 0.05);
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.8, mix: 0.3, seedOffset: i * 17 }));
    return normRms(res, 0.09);
  },
  teclado(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    let t = 0; const speed = 4 + p.amt * 7;
    while (t < n) {
      const burst = 5 + Math.floor(r() * 25);
      for (let k = 0; k < burst && t < n; k++) {
        const space = r() < 0.15;
        let ev = decayNoise(Math.round(sr * 0.03), r, space ? 0.008 : 0.004, sr);
        ev = bandEvent(ev, space ? 900 : 2000 + r() * 2500, space ? 2 : 3, sr);
        addWrapStereo(out[0], out[1], ev, t, (r() - 0.5) * 0.5, space ? 0.6 : 0.4 * (0.6 + r()));
        t += sr * (1 / speed) * (0.5 + r());
      }
      t += sr * (0.8 + r() * 3);
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.4, mix: 0.15, seedOffset: i * 5 }));
    const amb = stereoNoise(n, r, sr, 'brown').map((x) => filt(x, 'lp', 300, 0.7, sr));
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) res[c][i] += amb[c][i] * 0.08;
    return normRms(res, 0.06, 0.8);
  },
  sinosVento(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const notes = [0, 2, 4, 7, 9, 12, 14].map((s) => 880 * Math.pow(2, s / 12));
    const gusts = Math.max(1, Math.round(L / (10 - p.amt * 6)));
    for (let g = 0; g < gusts; g++) {
      const c0 = r() * n, hits = 2 + Math.floor(r() * (4 + p.amt * 8));
      for (let k = 0; k < hits; k++) {
        const f = notes[Math.floor(r() * notes.length)], d = 3.5;
        const ev = tone(Math.round(sr * d), sr, () => f, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 1.1), [1, 0, 0, 0, 0.3]);
        addWrapStereo(out[0], out[1], ev, c0 + r() * sr * 2.5, r() * 1.6 - 0.8, 0.15 * (0.4 + r()));
      }
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.8, mix: 0.3, seedOffset: i * 21 }));
    return normRms(res, 0.06, 0.85);
  },
  gongo(n, sr, L, r, p) {
    const out = [new Float32Array(n), new Float32Array(n)];
    const hits = Math.max(1, Math.round(L / (35 - p.amt * 20)));
    const ratios = [1, 1.47, 2.09, 2.56, 3.2, 3.9, 4.7, 5.6];
    for (let h = 0; h < hits; h++) {
      const f0 = 70 + r() * 30, d = 18, len = Math.round(sr * d);
      const a = new Float32Array(len), b = new Float32Array(len);
      ratios.forEach((ra, j) => {
        const f = f0 * ra * (1 + (r() - 0.5) * 0.01), amp = 1 / (1 + j * 0.6), bloom = 0.05 + j * 0.25, tau = d / (2 + j * 0.8);
        for (let i = 0; i < len; i++) { const t = i / sr; const e = amp * (1 - Math.exp(-t / bloom)) * Math.exp(-t / tau); a[i] += e * Math.sin(TAU * f * t); b[i] += e * Math.sin(TAU * f * t + j); }
      });
      const fade = Math.round(sr * 2); for (let i = len - fade; i < len; i++) { const g = (len - i) / fade; a[i] *= g; b[i] *= g; }
      const pos = (h / hits) * n + r() * sr;
      addWrap(out[0], a, pos, 0.4); addWrap(out[1], b, pos, 0.4);
    }
    const res = out.map((x, i) => reverb(x, sr, { size: 0.9, mix: 0.3, seedOffset: i * 15 }));
    return normRms(res, 0.09, 0.9);
  },
  tanpura(n, sr, L, r, p) {
    const f0 = p.freq || 136.1;
    const strings = [f0 * 1.5 / 2, f0, f0, f0 / 2]; // Pa, Sa, Sa, Sa grave
    const cycle = 4.4, cycles = Math.max(1, Math.round(L / cycle)), T = n / cycles;
    const out = [new Float32Array(n), new Float32Array(n)];
    const evs = strings.map((f) => {
      const d = 5, len = Math.round(sr * d);
      const ev = new Float32Array(len);
      for (let h = 1; h <= 20; h++) {
        const fh = f * h; if (fh > 8000) break;
        const amp = 1 / h, peakT = 0.3 + h * 0.08; // "jawari": harmônicos que florescem
        const w = TAU * fh / sr, cw = Math.cos(w), sw = Math.sin(w);
        let c = 1, sn = 0, e = 0;
        for (let i = 0; i < len; i++) {
          if ((i & 63) === 0) { const t = i / sr; e = amp * Math.exp(-((t - peakT) ** 2) / 1.2) * Math.exp(-t / 3); }
          ev[i] += e * sn;
          const c2 = c * cw - sn * sw; sn = sn * cw + c * sw; c = c2;
        }
      }
      const fade = Math.round(sr * 0.5); for (let i = len - fade; i < len; i++) ev[i] *= (len - i) / fade;
      return ev;
    });
    for (let c = 0; c < cycles; c++) evs.forEach((ev, k) => addWrapStereo(out[0], out[1], ev, c * T + k * T / 4, (k - 1.5) * 0.3, 0.12));
    const res = out.map((x, i) => reverb(x, sr, { size: 0.8, mix: 0.3, seedOffset: i * 11 }));
    return normRms(res, 0.1, 0.9);
  },
  tambor(n, sr, L, r, p) {
    const bps = 2 + p.amt * 2.5, beats = Math.max(1, Math.round(L * bps)), T = n / beats;
    const one = new Float32Array(n);
    for (let b = 0; b < beats; b++) {
      const acc = b % 4 === 0 ? 1 : 0.7, d = 0.5, len = Math.round(sr * d);
      const ev = new Float32Array(len);
      for (let i = 0; i < len; i++) { const t = i / sr; ev[i] = (Math.sin(TAU * 62 * t * (1 - t * 0.4)) + (r() - 0.5) * 0.4 * Math.exp(-t / 0.01)) * Math.exp(-t / 0.15) * Math.min(1, t / 0.002); }
      addWrap(one, ev, b * T + (r() - 0.5) * sr * 0.006, acc);
    }
    const a = reverb(filt(one, 'lp', 900, 0.7, sr), sr, { size: 0.7, mix: 0.3 });
    const b2 = reverb(filt(one, 'lp', 900, 0.7, sr), sr, { size: 0.7, mix: 0.3, seedOffset: 17 });
    return normRms([a, b2], 0.12, 0.95);
  },
  didgeridoo(n, sr, L, r, p) {
    const f0 = qf(68 + r() * 8, L);
    const src = new Float32Array(n);
    for (let h = 1; h <= 30; h++) { const fh = qf(f0 * h, L); const a = 1 / h; for (let i = 0; i < n; i++) src[i] += a * Math.sin(TAU * fh * i / sr); }
    const mod = smoothMod(L, r, 0.6, 3 - p.amt * 1.5, 5);
    const breath = qf(0.5 + p.amt * 0.6, L);
    const f1 = filtVar(src, 'bp', (i) => 600 + 500 * mod(i / sr), 5, sr);
    const f2 = filtVar(src, 'bp', (i) => 1500 + 700 * mod(i / sr + 1.3), 6, sr);
    const low = filt(src, 'lp', 250, 0.8, sr);
    const y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; const pulse = 0.75 + 0.25 * Math.sin(TAU * breath * t) ** 2; y[i] = (low[i] * 0.8 + f1[i] * 0.9 + f2[i] * 0.4) * pulse; }
    const a = reverb(y, sr, { size: 0.6, mix: 0.2 }), b = reverb(y, sr, { size: 0.6, mix: 0.2, seedOffset: 23 });
    return normRms([a, b], 0.11, 0.9);
  },
});

// biblioteca ampliada (v1.9)
SOUNDS.push(...SOUNDS2); Object.assign(GEN, GEN2);
SOUNDS.push(...SOUNDS3); Object.assign(GEN, GEN3);
// sintéticos que não soaram naturais: escondidos das listas ou trocados por gravação real
for (const s of SOUNDS) {
  if (HIDE_SYNTH.includes(s.id)) s.hidden = true;
  const rec = REMAP_TO_REAL[s.id];
  if (rec) {
    s.rec = rec; s.real = true; s.hidden = true; // a versão real já aparece na lista
    GEN[s.id] = (n, sr, L, r, p, smp) => GEN3[SOUNDS3.find((x) => x.rec === rec).id](n, sr, L, r, p, smp);
  }
}
/** Sons que aparecem nas listas (os escondidos continuam tocando em projetos antigos). */
export const visibleSounds = () => SOUNDS.filter((s) => !s.hidden);

/** Ordem dos grupos na interface. */
export const SOUND_GROUPS = ['Chuva', 'Água', 'Vento', 'Fogo', 'Pássaros', 'Sapos e rãs', 'Insetos', 'Animais', 'Sinos', 'Mantras e templos', 'Meditação', 'Frequências', 'Ruídos', 'Foco', 'Viagem e cidade'];
SOUNDS.sort((a, b) => SOUND_GROUPS.indexOf(a.group) - SOUND_GROUPS.indexOf(b.group) || (b.real ? 1 : 0) - (a.real ? 1 : 0));

/** Ajustes que todo som tem (aplicados depois da geração, mantendo o loop circular). */
export const COMMON_CONTROLS = [
  { key: 'pitch', label: 'Altura (semitons)', type: 'range', min: -12, max: 12, step: 1, def: 0, fmt: 'st' },
  { key: 'bass', label: 'Graves', type: 'range', min: -12, max: 12, step: 1, def: 0, fmt: 'db' },
  { key: 'treble', label: 'Agudos', type: 'range', min: -12, max: 12, step: 1, def: 0, fmt: 'db' },
  { key: 'pan', label: 'Posição (esquerda / direita)', type: 'range', min: -1, max: 1, step: 0.05, def: 0, fmt: 'pan' },
  { key: 'width', label: 'Abertura estéreo', type: 'range', min: 0, max: 1.5, step: 0.05, def: 1 },
];

export function controlsFor(id) {
  return [...(soundById(id)?.controls || []), ...COMMON_CONTROLS];
}

export function defaultParams(id) {
  const p = { v: 0 };
  for (const c of controlsFor(id)) p[c.key] = c.def;
  return p;
}

/** Gera um som circular. Retorna [esquerda, direita] Float32Array de tamanho n. */
export function generateSound(id, { n, sr, seed = 1, params = {}, smp = null }) {
  const fn = GEN[id];
  if (!fn) throw new Error('Som desconhecido: ' + id);
  const p = {};
  for (const c of controlsFor(id)) p[c.key] = params[c.key] ?? c.def;
  const hash = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, ((seed >>> 0) + (params.v | 0) * 7919) >>> 0);
  // altura: gera mais longo/curto e reamostra (como mudar a rotação de uma fita)
  const ratio = Math.pow(2, (p.pitch || 0) / 12);
  const nGen = Math.max(1024, Math.round(n * ratio));
  let [l, r] = fn(nGen, sr, nGen / sr, rng(hash), p, smp);
  if (nGen !== n) { l = resampleCirc(l, n); r = resampleCirc(r, n); }
  if (p.bass) { l = filt(l, 'ls', 220, 0.7, sr, p.bass); r = filt(r, 'ls', 220, 0.7, sr, p.bass); }
  if (p.treble) { l = filt(l, 'hs', 3500, 0.7, sr, p.treble); r = filt(r, 'hs', 3500, 0.7, sr, p.treble); }
  const w = p.width ?? 1, pan = p.pan || 0;
  if (w !== 1 || pan) {
    const gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
    for (let i = 0; i < n; i++) {
      const m = (l[i] + r[i]) * 0.5, s = (l[i] - r[i]) * 0.5 * w;
      l[i] = (m + s) * gl; r[i] = (m - s) * gr;
    }
  }
  const pk = Math.max(peakAbs(l), peakAbs(r));
  if (pk > 0.98) { const g = 0.98 / pk; for (let i = 0; i < n; i++) { l[i] *= g; r[i] *= g; } }
  return [l, r];
}

function peakAbs(x) { let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; }
