// Brisa Lab Studio — sons de natureza, ruídos e meditação, 100% gerados por código.
import {
  rng, TAU, qf, white, pink, brown, circ, filt, filtVar, onePoleLP, smoothMod,
  addWrap, addWrapStereo, normRms, reverb, scale,
} from './dsp.js';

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
  { id: 'chuva', name: 'Chuva', group: 'Água', icon: '🌧️', controls: [amt('Intensidade')] },
  { id: 'chuvaTelhado', name: 'Chuva no telhado', group: 'Água', icon: '🏠', controls: [amt('Intensidade')] },
  { id: 'trovoes', name: 'Trovões', group: 'Água', icon: '⛈️', controls: [amt('Frequência')] },
  { id: 'ondas', name: 'Ondas do mar', group: 'Água', icon: '🌊', controls: [amt('Tamanho')] },
  { id: 'riacho', name: 'Riacho', group: 'Água', icon: '🏞️', controls: [amt('Correnteza')] },
  { id: 'gotas', name: 'Gotas na caverna', group: 'Água', icon: '💧', controls: [amt('Quantidade')] },
  { id: 'vento', name: 'Vento', group: 'Ar', icon: '🌬️', controls: [amt('Força')] },
  { id: 'folhas', name: 'Vento nas árvores', group: 'Ar', icon: '🌳', controls: [amt('Força')] },
  { id: 'lareira', name: 'Fogo / lareira', group: 'Fogo', icon: '🔥', controls: [amt('Estalos')] },
  { id: 'passaros', name: 'Pássaros', group: 'Vida', icon: '🐦', controls: [amt('Quantidade')] },
  { id: 'grilos', name: 'Grilos (noite)', group: 'Vida', icon: '🦗', controls: [amt('Quantidade')] },
  { id: 'coracao', name: 'Batimento cardíaco', group: 'Vida', icon: '🫀', controls: [amt('Ritmo')] },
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
export function generateSound(id, { n, sr, seed = 1, params = {} }) {
  const fn = GEN[id];
  if (!fn) throw new Error('Som desconhecido: ' + id);
  const L = n / sr;
  const def = soundById(id);
  const p = {};
  for (const c of def?.controls || []) p[c.key] = params[c.key] ?? c.def;
  const hash = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, seed >>> 0);
  return fn(n, sr, L, rng(hash), p);
}
