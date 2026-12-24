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

// Tudo aqui trabalha "em fluxo", sem criar cópias do tamanho do áudio inteiro:
// num vídeo de 1 hora cada cópia tem ~700 MB e o celular travava ao masterizar.

/**
 * Potência ponderada K (filtro de prateleira + passa-altas) em pedaços de `hop` amostras.
 * Devolve um Float64Array com a soma de l²+r² filtrados por pedaço.
 */
function kHopSums(l, r, sr, hop) {
  const [s0, s1, s2, s3, s4] = biquadCoefs('hs', 1681.97, 0.7072, sr, 4.0);
  const [h0, h1, h2, h3, h4] = biquadCoefs('hp', 38.13, 0.5003, sr);
  const n = l.length, nh = Math.ceil(n / hop);
  const out = new Float64Array(nh);
  const st = new Float64Array(16); // estados: [x1,x2,y1,y2] × (prateleira, passa-altas) × 2 canais
  const step = (x, c, acc) => {
    const o = c * 8;
    const a = s0 * x + s1 * st[o] + s2 * st[o + 1] - s3 * st[o + 2] - s4 * st[o + 3];
    st[o + 1] = st[o]; st[o] = x; st[o + 3] = st[o + 2]; st[o + 2] = a;
    const y = h0 * a + h1 * st[o + 4] + h2 * st[o + 5] - h3 * st[o + 6] - h4 * st[o + 7];
    st[o + 5] = st[o + 4]; st[o + 4] = a; st[o + 7] = st[o + 6]; st[o + 6] = y;
    return acc ? y * y : 0;
  };
  // aquecimento circular (o bloco é um loop)
  const warm = Math.min(n, Math.round(sr * 0.5));
  for (let i = n - warm; i < n; i++) { step(l[i], 0, false); step(r[i], 1, false); }
  for (let i = 0; i < n; i++) out[(i / hop) | 0] += step(l[i], 0, true) + step(r[i], 1, true);
  return out;
}

/** Loudness integrado (LUFS) com portas absoluta (−70) e relativa (−10). Aceita vários blocos. */
export function measureLufs(blocks, sr) {
  const powers = [];
  const hop = Math.round(0.1 * sr), win = hop * 4;
  for (const [l, r] of blocks) {
    const hs = kHopSums(l, r, sr, hop);
    if (l.length < win) { powers.push(hs.reduce((a, b) => a + b, 0) / Math.max(1, l.length)); continue; }
    for (let k = 0; (k + 4) * hop <= l.length; k++) powers.push((hs[k] + hs[k + 1] + hs[k + 2] + hs[k + 3]) / win);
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
  const follow = (i) => { const p = (l[i] * l[i] + r[i] * r[i]) * 0.5; env = p > env ? att * env + (1 - att) * p : rel * env + (1 - rel) * p; };
  // aquece o detector com o fim do loop (a soltura de 0,3 s esquece o resto)
  if (n > 1) for (let i = Math.max(0, n - Math.round(sr * 5)); i < n; i++) follow(i);
  for (let i = 0; i < n; i++) {
    follow(i);
    const db = 10 * Math.log10(env + 1e-12);
    const over = db - thr;
    let red = 0;
    if (over > knee / 2) red = over * (1 - 1 / ratio);
    else if (over > -knee / 2) red = ((over + knee / 2) ** 2 / (2 * knee)) * (1 - 1 / ratio);
    if (red > 0) { const g = Math.pow(10, -red / 20); l[i] *= g; r[i] *= g; }
  }
  // ganho de compensação moderado (o volume final é acertado pelo LUFS depois)
}

/** Limitador com antecipação (lookahead), circular, processado em pedaços. */
function limit(chs, sr, ceilingDb) {
  const ceil = Math.pow(10, ceilingDb / 20) * 0.98; // margem para o pico entre amostras
  const [l, r] = chs, n = l.length;
  const look = Math.max(1, Math.round(0.002 * sr));
  const peakAt = (j) => { j %= n; return Math.max(Math.abs(l[j]), Math.abs(r[j])); };
  let any = false;
  for (let i = 0; i < n; i++) if (Math.abs(l[i]) > ceil || Math.abs(r[i]) > ceil) { any = true; break; }
  if (!any) return;
  const CH = 1 << 16;
  const need = new Float32Array(CH + look + 1), g = new Float32Array(CH);
  /** ganho alvo (mínimo da janela à frente) das amostras start..start+len-1 (circular). */
  const target = (start, len) => {
    for (let k = 0; k < len + look; k++) { const a = peakAt(start + k); need[k] = a > ceil ? ceil / a : 1; }
    g.fill(1, 0, len);
    for (let k = 0; k < len + look; k++) {
      if (need[k] >= 1) continue;
      for (let d = 0; d <= look; d++) { const j = k - d; if (j >= 0 && j < len && need[k] < g[j]) g[j] = need[k]; }
    }
  };
  const relC = Math.exp(-1 / (0.08 * sr));
  let cur = 1;
  // aquece a soltura com o fim do loop (fecha o loop como antes, sem passar o áudio todo duas vezes)
  const warm = Math.min(n, Math.round(sr * 1));
  for (let s = n - warm; s < n; s += CH) {
    const len = Math.min(CH, n - s); target(s, len);
    for (let k = 0; k < len; k++) cur = g[k] < cur ? g[k] : relC * cur + (1 - relC) * g[k];
  }
  for (let s = 0; s < n; s += CH) {
    const len = Math.min(CH, n - s); target(s, len);
    for (let k = 0; k < len; k++) {
      cur = g[k] < cur ? g[k] : relC * cur + (1 - relC) * g[k];
      const gg = Math.min(cur, g[k]);
      if (gg < 1) { l[s + k] *= gg; r[s + k] *= gg; }
    }
  }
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
  if (before <= -70) return { before, after: before, peak: truePeak(blocks), gain: 0 }; // silêncio: não amplifica o ruído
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
