// Brisa Lab Studio — masterização final: medição de loudness (LUFS, ITU-R BS.1770),
// pico real estimado (true peak), compressor suave e limitador. Tudo é circular:
// o bloco é tratado como um loop, então a emenda continua perfeita.
import { biquadCoefs } from './dsp.js';

export const MASTER_DEFAULTS = { on: true, target: -14, comp: 0.3, warmth: 0, width: 1, ceiling: -1 };

export const TARGETS = [
  { v: -14, t: 'YouTube / streaming (−14 LUFS)' },
  { v: -16, t: 'Equilibrado (−16 LUFS)' },
  { v: -18, t: 'Suave (−18 LUFS)' },
  { v: -20, t: 'Para dormir (−20 LUFS)' },
  { v: -24, t: 'Bem baixo (−24 LUFS)' },
];

// filtro "K" (pré-filtro de prateleira + passa-altas), coeficientes para qualquer taxa
function kWeight(x, sr) {
  const shelf = biquadCoefs('hs', 1681.97, 0.7072, sr, 4.0);
  const hp = biquadCoefs('hp', 38.13, 0.5003, sr);
  const run = (inp, [b0, b1, b2, a1, a2]) => {
    const y = new Float32Array(inp.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    // aquecimento circular (o bloco é um loop)
    const warm = Math.min(inp.length, Math.round(sr * 0.5));
    for (let i = inp.length - warm; i < inp.length; i++) { const v = b0 * inp[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = inp[i]; y2 = y1; y1 = v; }
    for (let i = 0; i < inp.length; i++) { const v = b0 * inp[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = inp[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  };
  return run(run(x, shelf), hp);
}

/** Loudness integrado (LUFS) com portas absoluta (−70) e relativa (−10). Aceita vários blocos. */
export function measureLufs(blocks, sr) {
  const powers = [];
  for (const [l, r] of blocks) {
    const kl = kWeight(l, sr), kr = kWeight(r, sr);
    const win = Math.round(0.4 * sr), hop = Math.round(0.1 * sr);
    if (kl.length < win) { let s = 0; for (let i = 0; i < kl.length; i++) s += kl[i] * kl[i] + kr[i] * kr[i]; powers.push(s / Math.max(1, kl.length)); continue; }
    // somas acumuladas para janelas rápidas
    const cs = new Float64Array(kl.length + 1);
    for (let i = 0; i < kl.length; i++) cs[i + 1] = cs[i] + kl[i] * kl[i] + kr[i] * kr[i];
    for (let s = 0; s + win <= kl.length; s += hop) powers.push((cs[s + win] - cs[s]) / win);
  }
  const L = (p) => -0.691 + 10 * Math.log10(p + 1e-20);
  const abs = powers.filter((p) => L(p) > -70);
  if (!abs.length) return -70;
  const mean = abs.reduce((a, b) => a + b, 0) / abs.length;
  const rel = L(mean) - 10;
  const gated = abs.filter((p) => L(p) > rel);
  return L(gated.reduce((a, b) => a + b, 0) / Math.max(1, gated.length));
}

/** Pico real aproximado (sobreamostragem 4× por interpolação cúbica), em dBTP. */
export function truePeak(blocks) {
  let pk = 0;
  for (const chs of blocks) for (const x of chs) {
    const n = x.length;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(x[i]); if (a > pk) pk = a;
      if (a < pk * 0.7) continue; // só investiga perto dos picos
      const y0 = x[(i - 1 + n) % n], y1 = x[i], y2 = x[(i + 1) % n], y3 = x[(i + 2) % n];
      for (const t of [0.25, 0.5, 0.75]) {
        const v = y1 + 0.5 * t * (y2 - y0 + t * (2 * y0 - 5 * y1 + 4 * y2 - y3 + t * (3 * (y1 - y2) + y3 - y0)));
        if (Math.abs(v) > pk) pk = Math.abs(v);
      }
    }
  }
  return 20 * Math.log10(pk + 1e-12);
}

/** Compressor suave (RMS, joelho largo), circular. amount 0..1. */
function compress(chs, sr, amount) {
  if (amount <= 0.01) return;
  const [l, r] = chs, n = l.length;
  const thr = -18 - amount * 8, ratio = 1.5 + amount * 2.5, knee = 8;
  const att = Math.exp(-1 / (0.03 * sr)), rel = Math.exp(-1 / (0.3 * sr));
  let env = 0;
  const gains = new Float32Array(n);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const p = (l[i] * l[i] + r[i] * r[i]) * 0.5;
      env = p > env ? att * env + (1 - att) * p : rel * env + (1 - rel) * p;
      if (pass) {
        const db = 10 * Math.log10(env + 1e-12);
        const over = db - thr;
        let red = 0;
        if (over > knee / 2) red = over * (1 - 1 / ratio);
        else if (over > -knee / 2) red = ((over + knee / 2) ** 2 / (2 * knee)) * (1 - 1 / ratio);
        gains[i] = Math.pow(10, -red / 20);
      }
    }
  }
  // ganho de compensação moderado (o volume final é acertado pelo LUFS depois)
  for (let i = 0; i < n; i++) { l[i] *= gains[i]; r[i] *= gains[i]; }
}

/** Limitador com antecipação (lookahead), circular. */
function limit(chs, sr, ceilingDb) {
  const ceil = Math.pow(10, ceilingDb / 20) * 0.98; // margem para o pico entre amostras
  const [l, r] = chs, n = l.length;
  const look = Math.max(1, Math.round(0.002 * sr));
  const need = new Float32Array(n);
  let any = false;
  for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(l[i]), Math.abs(r[i])); need[i] = a > ceil ? ceil / a : 1; if (need[i] < 1) any = true; }
  if (!any) return;
  // mínimo numa janela à frente (circular)
  const g = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) if (need[i] < 1) for (let k = 0; k <= look; k++) { const j = (i - k + n) % n; if (need[i] < g[j]) g[j] = need[i]; }
  // soltura suave (2 voltas para fechar o loop)
  const relC = Math.exp(-1 / (0.08 * sr));
  let cur = 1;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    cur = g[i] < cur ? g[i] : relC * cur + (1 - relC) * g[i];
    if (pass) g[i] = Math.min(cur, g[i]);
  }
  for (let i = 0; i < n; i++) { l[i] *= g[i]; r[i] *= g[i]; }
}

function saturate(chs, amount) {
  if (amount <= 0.01) return;
  const d = 1 + amount * 2;
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * d) / d * (1 + amount * 0.5);
}

function stereoWidth(chs, w) {
  if (Math.abs(w - 1) < 0.01) return;
  const [l, r] = chs;
  for (let i = 0; i < l.length; i++) { const m = (l[i] + r[i]) * 0.5, s = (l[i] - r[i]) * 0.5 * w; l[i] = m + s; r[i] = m - s; }
}

/**
 * Masteriza os blocos (mesmo ganho para todos, para não mudar o volume entre variações).
 * Retorna o relatório { before, after, peak, gain }.
 */
export function masterBlocks(blocks, sr, opt = MASTER_DEFAULTS) {
  const o = { ...MASTER_DEFAULTS, ...opt };
  const before = measureLufs(blocks, sr);
  if (!o.on) {
    // só acerta o volume (sem processar)
    const g = Math.pow(10, (o.target - before) / 20);
    let pk = 0; for (const b of blocks) for (const c of b) for (let i = 0; i < c.length; i++) pk = Math.max(pk, Math.abs(c[i]));
    const gg = Math.min(g, Math.pow(10, o.ceiling / 20) / (pk || 1));
    for (const b of blocks) for (const c of b) for (let i = 0; i < c.length; i++) c[i] *= gg;
    return { before, after: measureLufs(blocks, sr), peak: truePeak(blocks), gain: 20 * Math.log10(gg) };
  }
  for (const b of blocks) { stereoWidth(b, o.width); saturate(b, o.warmth); compress(b, sr, o.comp); }
  // volume até o alvo, limitador, e uma correção fina
  let gain = 0;
  for (let it = 0; it < 2; it++) {
    const now = measureLufs(blocks, sr);
    const g = Math.pow(10, (o.target - now) / 20);
    gain += 20 * Math.log10(g);
    for (const b of blocks) { for (const c of b) for (let i = 0; i < c.length; i++) c[i] *= g; limit(b, sr, o.ceiling); }
  }
  return { before, after: measureLufs(blocks, sr), peak: truePeak(blocks), gain };
}
