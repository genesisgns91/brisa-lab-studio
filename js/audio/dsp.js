// Brisa Lab Studio — primitivas de DSP (sem dependências).
// Tudo é "circular": o fim do buffer emenda perfeitamente no começo.
// Técnica: eventos são somados com índice módulo N, modulações têm número
// inteiro de ciclos no loop e filtros recursivos são "aquecidos" com o final
// do próprio sinal antes de processar o início.

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;

/** Frequência ajustada para caber um número inteiro de ciclos no loop. */
export function qf(freq, L) {
  return Math.max(1, Math.round(freq * L)) / L;
}

export function white(n, r) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
}

/** Executa um processador com estado de forma circular. fn(i) retorna a amostra i. */
export function circ(n, warm, fn) {
  const out = new Float32Array(n);
  warm = Math.min(warm, n);
  for (let k = n - warm; k < n; k++) fn(k);
  for (let i = 0; i < n; i++) out[i] = fn(i);
  return out;
}

export function pink(n, r, sr) {
  const w = white(n, r);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return circ(n, sr * 2, (i) => {
    const x = w[i];
    b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.969 * b2 + x * 0.153852; b3 = 0.8665 * b3 + x * 0.3104856;
    b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
    const y = b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362; b6 = x * 0.115926;
    return y * 0.11;
  });
}

export function brown(n, r, sr) {
  const w = white(n, r);
  let s = 0, hp = 0, prev = 0;
  const a = 1 - TAU * 18 / sr;
  return circ(n, sr * 3, (i) => {
    s = s * 0.9985 + w[i] * 0.06;
    // passa-alta suave em ~18 Hz para remover DC
    hp = a * (hp + s - prev); prev = s;
    return hp * 1.6;
  });
}

// ---------- filtros biquad (RBJ) ----------
export function biquadCoefs(type, f, q, sr, gainDb = 0) {
  f = Math.min(Math.max(f, 10), sr * 0.45);
  const w0 = TAU * f / sr, c = Math.cos(w0), s = Math.sin(w0), al = s / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  const A = Math.pow(10, gainDb / 40);
  switch (type) {
    case 'lp': b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'hp': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'ls': { const sq = 2 * Math.sqrt(A) * al;
      b0 = A * ((A + 1) - (A - 1) * c + sq); b1 = 2 * A * ((A - 1) - (A + 1) * c); b2 = A * ((A + 1) - (A - 1) * c - sq);
      a0 = (A + 1) + (A - 1) * c + sq; a1 = -2 * ((A - 1) + (A + 1) * c); a2 = (A + 1) + (A - 1) * c - sq; break; }
    case 'hs': { const sq = 2 * Math.sqrt(A) * al;
      b0 = A * ((A + 1) + (A - 1) * c + sq); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - sq);
      a0 = (A + 1) - (A - 1) * c + sq; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - sq; break; }
    case 'peak': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
    default: throw new Error('filtro ' + type);
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/** Filtro estático circular. */
export function filt(x, type, f, q, sr, gainDb) {
  const [b0, b1, b2, a1, a2] = biquadCoefs(type, f, q, sr, gainDb);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return circ(x.length, sr * 2, (i) => {
    const xi = x[i];
    const y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = xi; y2 = y1; y1 = y;
    return y;
  });
}

/** Filtro com frequência variável: fFn(i) dá a frequência na amostra i (circular). */
export function filtVar(x, type, fFn, q, sr, block = 64) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, co = null;
  return circ(x.length, sr * 2, (i) => {
    if (co === null || i % block === 0) co = biquadCoefs(type, fFn(i), q, sr);
    const xi = x[i];
    const y = co[0] * xi + co[1] * x1 + co[2] * x2 - co[3] * y1 - co[4] * y2;
    x2 = x1; x1 = xi; y2 = y1; y1 = y;
    return y;
  });
}

export function onePoleLP(x, f, sr) {
  const a = Math.exp(-TAU * f / sr);
  let y = 0;
  return circ(x.length, sr * 2, (i) => (y = (1 - a) * x[i] + a * y));
}

/** Curva suave e circular (soma de senos com ciclos inteiros). Valor ~[-1, 1]. */
export function smoothMod(L, r, minPeriod, maxPeriod, parts = 4) {
  const comps = [];
  for (let k = 0; k < parts; k++) {
    const period = minPeriod + r() * (maxPeriod - minPeriod);
    comps.push({ f: qf(1 / period, L), ph: r() * TAU, a: 1 / (k + 1) });
  }
  const norm = comps.reduce((s, c) => s + c.a, 0);
  return (t) => {
    let v = 0;
    for (const c of comps) v += c.a * Math.sin(TAU * c.f * t + c.ph);
    return v / norm;
  };
}

/** Soma um evento (Float32Array) no buffer com volta circular. */
export function addWrap(buf, ev, start, gain = 1) {
  const n = buf.length;
  let i = ((Math.floor(start) % n) + n) % n;
  for (let k = 0; k < ev.length; k++) {
    buf[i] += ev[k] * gain;
    if (++i >= n) i = 0;
  }
}

export function addWrapStereo(L, R, ev, start, pan, gain = 1) {
  const p = (pan + 1) * Math.PI / 4;
  addWrap(L, ev, start, gain * Math.cos(p));
  addWrap(R, ev, start, gain * Math.sin(p));
}

export function peak(...chs) {
  let m = 0;
  for (const c of chs) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; }
  return m;
}

export function scale(chs, g) {
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= g;
}

export function normalize(chs, target = 0.5) {
  const p = peak(...chs);
  if (p > 0) scale(chs, target / p);
  return chs;
}

export function rms(chs) {
  let s = 0, n = 0;
  for (const c of chs) { for (let i = 0; i < c.length; i++) s += c[i] * c[i]; n += c.length; }
  return Math.sqrt(s / Math.max(1, n));
}

/** Normaliza pelo RMS (volume percebido parecido entre sons), limitando o pico. */
export function normRms(chs, targetRms = 0.12, maxPeak = 0.9) {
  const r = rms(chs);
  if (r <= 0) return chs;
  let g = targetRms / r;
  const p = peak(...chs) * g;
  if (p > maxPeak) g *= maxPeak / p;
  scale(chs, g);
  return chs;
}

/** Reverb circular simples (Schroeder/Freeverb reduzido). */
export function reverb(x, sr, { size = 0.8, damp = 0.4, mix = 0.3, seedOffset = 0 } = {}) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round((d + seedOffset) * sr / 44100));
  const aps = [556, 441, 341, 225].map((d) => Math.round((d + seedOffset) * sr / 44100));
  const n = x.length;
  const fb = 0.7 + size * 0.28;
  const cb = combs.map((d) => ({ buf: new Float32Array(d), i: 0, lp: 0 }));
  const ab = aps.map((d) => ({ buf: new Float32Array(d), i: 0 }));
  const warm = Math.min(n, Math.round(sr * (1.5 + size * 5)));
  const wet = circ(n, warm, (i) => {
    const xi = x[i] * 0.015;
    let s = 0;
    for (const c of cb) {
      const o = c.buf[c.i];
      c.lp = o * (1 - damp) + c.lp * damp;
      c.buf[c.i] = xi + c.lp * fb;
      if (++c.i >= c.buf.length) c.i = 0;
      s += o;
    }
    for (const a of ab) {
      const o = a.buf[a.i];
      a.buf[a.i] = s + o * 0.5;
      if (++a.i >= a.buf.length) a.i = 0;
      s = o - s;
    }
    return s;
  });
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = x[i] * (1 - mix) + wet[i] * mix * 3;
  return out;
}

export function softClip(chs, drive = 1) {
  const k = Math.tanh(drive);
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * drive) / k;
}

/** Reamostra um sinal circular de tamanho m para tamanho n (interpolação Hermite). */
export function resampleCirc(x, n) {
  const m = x.length, out = new Float32Array(n), ratio = m / n;
  for (let i = 0; i < n; i++) {
    const p = i * ratio, k = Math.floor(p), f = p - k;
    const y0 = x[(k - 1 + m) % m], y1 = x[k % m], y2 = x[(k + 1) % m], y3 = x[(k + 2) % m];
    const c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
    out[i] = ((c3 * f + c2) * f + c1) * f + y1;
  }
  return out;
}
