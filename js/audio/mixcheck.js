// Brisa Lab Studio — "Revisar mixagem" (v1.64): ouve cada bloco do Editor e sugere ajustes de
// volume, encaixe (entradas/saídas e cruzamentos), tempo (batida), tom/afinação e equalização
// para soar bem no fone, no carro, na TV e no celular. Tudo roda no aparelho, sem internet;
// a IA online (opcional) só ajuda a entender o que é cada faixa e a explicar.
// As sugestões são dados simples (patches) que o app aplica num passo só (Ctrl+Z desfaz).
import { measureLufs } from './master.js';
import { trackF0 } from './voice.js';
import { unitLen, clipDur, trackAudible, newId } from './timeline.js';
import { KEYS } from './music.js';

export const ROLES = {
  voz: { name: 'Voz / canto', icon: '🎤', target: -18, track: 'Voz', color: '#f5b6d0' },
  melodia: { name: 'Melodia (solo)', icon: '🎵', target: -19, track: 'Melodia', color: '#b7a6ff' },
  harmonia: { name: 'Acordes / fundo', icon: '🎹', target: -24, track: 'Acordes e fundo', color: '#7fb8ff' },
  baixo: { name: 'Grave / baixo', icon: '🎸', target: -22, track: 'Grave', color: '#ffb38a' },
  ritmo: { name: 'Batida / percussão', icon: '🥁', target: -21, track: 'Batida', color: '#ffe08a' },
  ambiente: { name: 'Ambiente / natureza', icon: '🌿', target: -28, track: 'Ambiente', color: '#9be38f' },
  efeito: { name: 'Efeito', icon: '✨', target: -24, track: 'Efeitos', color: '#e7a6ff' },
  mistura: { name: 'Música pronta', icon: '🎚️', target: -19, track: 'Música', color: '#8fd3c7' },
};
export const CATS = {
  pedido: { name: 'O que você pediu', icon: '📌' },
  organizar: { name: 'Organizar as faixas', icon: '🗂' },
  mono: { name: 'Mono, TV e celular (estéreo)', icon: '📺' },
  volume: { name: 'Volume entre as faixas', icon: '🔊' },
  encaixe: { name: 'Encaixe de um som para outro', icon: '🔗' },
  tempo: { name: 'Tempo (no ritmo da batida)', icon: '⏱' },
  tom: { name: 'Tom e afinação', icon: '🎼' },
  eq: { name: 'Equalização (carro, TV e celular)', icon: '🎛' },
  final: { name: 'Volume final e trechos', icon: '📈' },
};
export const MONITORS = [
  { id: 'fone', name: '🎧 Fone' },
  { id: 'carro', name: '🚗 Carro' },
  { id: 'tv', name: '📺 TV' },
  { id: 'celular', name: '📱 Celular' },
];

const db = (x) => 20 * Math.log10(Math.max(1e-9, x));
const fmtDb = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1).replace('.', ',') + ' dB';
const fmtS = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(r < 10 && r % 1 ? 1 : 0).replace('.', ','); };
const hpVal = (hz) => +(Math.log2(hz / 20) / 7.3).toFixed(3); // inverso de hpHz em clipfx.js

// ---------------------------------------------------------------- análise de um bloco
/** Trecho que realmente toca (do ponto de corte até o fim da 1ª passagem), no máximo maxSec. */
export function playedWindow(c, data, sr, maxSec = 90) {
  const [a, b] = data, u = a.length;
  const n = Math.max(1, Math.min(u, Math.round(clipDur(c) * sr), Math.round(maxSec * sr)));
  const o = Math.round((c.off || 0) * sr) % u;
  if (o === 0 && n === u) return [a, b];
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = (i + o) % u; l[i] = a[k]; r[i] = b[k]; }
  return [l, r];
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

const BANDS = [['sub', 20, 60], ['low', 60, 150], ['lowmid', 150, 400], ['mid', 400, 2000], ['pres', 2000, 5000], ['air', 5000, 16000]];

/** Mede tudo o que a revisão precisa de um trecho estéreo. */
export function analyzeAudio(l, r, sr) {
  const n = l.length;
  const f = { dur: n / sr };
  f.lufs = measureLufs([[l, r]], sr);
  let pk = 0, sl = 0, sr2 = 0, slr = 0;
  for (let i = 0; i < n; i++) { const x = l[i], y = r[i]; const ax = Math.abs(x), ay = Math.abs(y); if (ax > pk) pk = ax; if (ay > pk) pk = ay; sl += x * x; sr2 += y * y; slr += x * y; }
  f.peak = pk; f.peakDb = db(pk);
  f.corr = sl > 1e-12 && sr2 > 1e-12 ? slr / Math.sqrt(sl * sr2) : 1;
  // envelope a cada 10 ms (dB)
  const hop = Math.round(sr / 100), F = Math.max(1, Math.floor(n / hop));
  const env = new Float32Array(F);
  let emax = -200;
  for (let k = 0; k < F; k++) {
    let s = 0; const a0 = k * hop;
    for (let i = a0; i < a0 + hop && i < n; i++) { const m = (l[i] + r[i]) * 0.5; s += m * m; }
    env[k] = 10 * Math.log10(s / hop + 1e-12); if (env[k] > emax) emax = env[k];
  }
  // silêncio digital (−120 dB) não pode virar "ataque" gigante: piso 60 dB abaixo do máximo
  for (let k = 0; k < F; k++) if (env[k] < emax - 60) env[k] = emax - 60;
  f.env = env; f.envHop = hop / sr; f.envMax = emax;
  let quiet = 0; for (let k = 0; k < F; k++) if (env[k] < emax - 45) quiet++;
  f.silent = quiet / F;
  // bordas (3 ms) para achar cortes secos que estalam
  const edge = (a0) => { let s = 0, m = Math.max(1, Math.round(sr * 0.003)); for (let i = 0; i < m; i++) { const k = Math.min(n - 1, Math.max(0, a0 + i)); const x = (l[k] + r[k]) * 0.5; s += x * x; } return 10 * Math.log10(s / m + 1e-12); };
  f.edgeIn = edge(0); f.edgeOut = edge(n - Math.round(sr * 0.003));
  // ataques (onsets): subida rápida de energia
  const ons = [];
  for (let k = 3; k < F - 1; k++) {
    const rise = env[k] - Math.min(env[k - 1], env[k - 2], env[k - 3]);
    if (rise < 6 || env[k] < emax - 30) continue;
    let isMax = true;
    for (let j = Math.max(3, k - 5); j <= Math.min(F - 2, k + 5); j++) if (j !== k && env[j] - Math.min(env[j - 1], env[j - 2], env[j - 3]) > rise) { isMax = false; break; }
    if (!isMax) continue;
    if (ons.length && k * hop / sr - ons[ons.length - 1].t < 0.08) continue;
    // ponto exato: onde passa da metade da subida
    let t = k, half = env[k] - rise / 2;
    while (t > 1 && env[t - 1] > half) t--;
    ons.push({ t: t * hop / sr, s: rise, sharp: rise >= 12 });
  }
  // o próprio começo conta como ataque se o som já entra forte
  if (F > 3 && env[0] > emax - 12 && (!ons.length || ons[0].t > 0.1)) ons.unshift({ t: 0, s: 12, sharp: false, edge: true });
  f.onsets = ons;
  f.onsetRate = ons.length / Math.max(0.5, f.dur);
  // espectro médio, bandas, chroma e afinação
  const N = 4096, half = N / 2, re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(half);
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const chroma = new Float64Array(12); let tr = 0, ti = 0, tw = 0, flatS = 0, flatK = 0;
  const frames = Math.min(64, Math.max(1, Math.floor(n / N)));
  const step = n > N ? (n - N) / Math.max(1, frames - 1) : 0;
  const binHz = sr / N, k80 = Math.ceil(80 / binHz), k4k = Math.floor(4200 / binHz), k100 = Math.ceil(100 / binHz), k8k = Math.floor(8000 / binHz);
  const mag = new Float64Array(half);
  for (let fr = 0; fr < frames; fr++) {
    const a0 = Math.round(fr * step);
    let e = 0;
    for (let i = 0; i < N; i++) { const k = a0 + i; const x = k < n ? (l[k] + r[k]) * 0.5 : 0; re[i] = x * win[i]; im[i] = 0; e += x * x; }
    if (e / N < 1e-9) continue;
    fft(re, im);
    let mx = 0;
    for (let k = 0; k < half; k++) { const p = re[k] * re[k] + im[k] * im[k]; P[k] += p; mag[k] = Math.sqrt(p); if (k >= k80 && k <= k4k && mag[k] > mx) mx = mag[k]; }
    // planura espectral (ruído ≈ 1, tom puro ≈ 0)
    let lg = 0, ar = 0, cnt = 0;
    for (let k = k100; k <= k8k; k++) { const p = mag[k] * mag[k] + 1e-18; lg += Math.log(p); ar += p; cnt++; }
    if (cnt) { flatS += Math.exp(lg / cnt) / (ar / cnt); flatK++; }
    // picos → notas
    const thr = mx * 0.03;
    for (let k = k80 + 1; k < k4k; k++) {
      const m = mag[k];
      if (m < thr || m < mag[k - 1] || m < mag[k + 1] || m < mag[k - 2] || m < mag[k + 2]) continue;
      const y0 = Math.log(mag[k - 1] + 1e-18), y1 = Math.log(m), y2 = Math.log(mag[k + 1] + 1e-18), den = y0 - 2 * y1 + y2;
      const dk = Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, 0.5 * (y0 - y2) / den)) : 0;
      const hz = (k + dk) * binHz;
      const midi = 69 + 12 * Math.log2(hz / 440), near = Math.round(midi);
      const w = Math.sqrt(m / mx);
      chroma[((near % 12) + 12) % 12] += w;
      const ph = 2 * Math.PI * (midi - near);
      tr += w * Math.cos(ph); ti += w * Math.sin(ph); tw += w;
    }
  }
  let tot = 0; for (let k = 1; k < half; k++) tot += P[k];
  f.bands = {};
  for (const [name, lo, hi] of BANDS) { let s = 0; for (let k = Math.max(1, Math.ceil(lo / binHz)); k <= Math.min(half - 1, Math.floor(hi / binHz)); k++) s += P[k]; f.bands[name] = tot > 0 ? s / tot : 0; }
  let cs = 0; for (let k = 1; k < half; k++) cs += P[k] * k * binHz; f.centroid = tot > 0 ? cs / tot : 0;
  f.flat = flatK ? flatS / flatK : 1;
  const csum = chroma.reduce((x, y) => x + y, 0);
  f.chroma = Array.from(chroma, (x) => (csum > 0 ? x / csum : 0));
  f.tuning = tw > 0 ? (Math.atan2(ti, tr) / (2 * Math.PI)) * 100 : 0; // centésimos em relação a A = 440
  f.tuneR = tw > 0 ? Math.hypot(tr, ti) / tw : 0; // 1 = afinação bem definida
  // é uma voz/instrumento de uma nota por vez? (YIN em até 20 s)
  const mm = Math.min(n, Math.round(sr * 20)), m = new Float32Array(mm);
  for (let i = 0; i < mm; i++) m[i] = (l[i] + r[i]) * 0.5;
  let voiced = 0, active = 0, f0s = [];
  try {
    const t = trackF0(m, sr);
    const ehop = t.hop / sr;
    for (let k = 0; k < t.f0.length; k++) {
      const ek = Math.min(F - 1, Math.round((k * ehop) / f.envHop));
      if (env[ek] < emax - 35) continue;
      active++; if (t.f0[k] > 0) { voiced++; f0s.push(t.f0[k]); }
    }
  } catch { /* trecho curto demais */ }
  f.voiced = active ? voiced / active : 0;
  f0s.sort((x, y) => x - y);
  f.f0 = f0s.length ? f0s[f0s.length >> 1] : 0;
  // chroma da melodia (mais confiável que os picos quando é uma nota por vez)
  if (f.voiced > 0.45 && f0s.length > 20) {
    const ch = new Float64Array(12); let a = 0, b = 0;
    for (const hz of f0s) { const midi = 69 + 12 * Math.log2(hz / 440), near = Math.round(midi); ch[((near % 12) + 12) % 12]++; const ph = 2 * Math.PI * (midi - near); a += Math.cos(ph); b += Math.sin(ph); }
    f.chroma = Array.from(ch, (x) => x / f0s.length);
    f.tuning = (Math.atan2(b, a) / (2 * Math.PI)) * 100; f.tuneR = Math.hypot(a, b) / f0s.length;
  }
  f.tonal = f.flat < 0.3 && csum > 0;
  f.stereo = stereoSegments(l, r, sr);
  return f;
}

/**
 * Estéreo trecho a trecho (janelas de ~0,7 s a cada 1,5 s): correlação dos lados, atraso entre eles
 * (voz dobrada com atraso = "metálica" e fraca no mono) e graves abertos. null se o áudio é mono.
 */
export function stereoSegments(l, r, sr) {
  const n = l.length;
  let diff = 0, tot = 0; for (let i = 0; i < n; i += 7) { const d = l[i] - r[i]; diff += d * d; tot += l[i] * l[i] + r[i] * r[i]; }
  if (tot <= 0 || diff / tot < 1e-5) return null; // os dois lados iguais: nada a medir
  const N = n >= 32768 ? 32768 : 1 << Math.ceil(Math.log2(Math.max(2048, n)));
  const hop = Math.max(N, Math.round(sr * 1.5)), maxLag = Math.round(sr * 0.035), minLag = Math.max(1, Math.round(sr * 0.0003));
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const lr = new Float64Array(N), li = new Float64Array(N), rr = new Float64Array(N), ri = new Float64Array(N);
  const binHz = sr / N, kb = Math.max(1, Math.floor(150 / binHz));
  const segs = [];
  for (let a0 = 0; a0 + Math.min(N, n) <= n && segs.length < 80; a0 += hop) {
    let el = 0, er = 0;
    for (let i = 0; i < N; i++) { const k = a0 + i, x = k < n ? l[k] : 0, y = k < n ? r[k] : 0; lr[i] = x * win[i]; rr[i] = y * win[i]; li[i] = ri[i] = 0; el += lr[i] * lr[i]; er += rr[i] * rr[i]; }
    if (el + er < 1e-7 * N) continue; // silêncio
    fft(lr, li); fft(rr, ri);
    // graves abertos: |L−R|² / |L+R|² abaixo de 150 Hz
    let bs = 0, bm = 0;
    for (let k = 1; k <= kb; k++) { const dr = lr[k] - rr[k], di = li[k] - ri[k], sr_ = lr[k] + rr[k], si = li[k] + ri[k]; bs += dr * dr + di * di; bm += sr_ * sr_ + si * si; }
    // correlação cruzada: X = L·conj(R); xc = ifft(X) (via conj(fft(conj X)))
    for (let k = 0; k < N; k++) { const xr = lr[k] * rr[k] + li[k] * ri[k], xi = li[k] * rr[k] - lr[k] * ri[k]; lr[k] = xr; li[k] = -xi; }
    fft(lr, li);
    const norm = Math.sqrt(el * er) * N || 1;
    const xc = (lag) => lr[(lag + N) % N] / norm; // xc(lag) = Σ l[i+lag]·r[i]
    let best = 0, bl = 0;
    for (let lag = minLag; lag <= maxLag; lag++) for (const s2 of [lag, -lag]) { const v = xc(s2); if (v > best) { best = v; bl = s2; } }
    segs.push({ t: a0 / sr, d: Math.min(N, n - a0) / sr, c0: xc(0), best, lagMs: (bl / sr) * 1000, bal: 10 * Math.log10((el + 1e-12) / (er + 1e-12)), bass: bm > 0 ? bs / bm : 0, e: 10 * Math.log10((el + er) / N + 1e-12) });
  }
  return segs.length ? segs : null;
}

/** Mede um bloco da linha do tempo (o trecho que toca). */
export function analyzeClip(c, data, sr) {
  const [l, r] = playedWindow(c, data, sr);
  return analyzeAudio(l, r, sr);
}

// ---------------------------------------------------------------- o que é cada faixa
const median = (a) => { const b = Array.from(a).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const KW = [
  ['efeito', /\b(efeito|sfx|fx\b|whoosh|swoosh|woosh|impacto|impact|riser|transicao|sweep|boom|hit\b|reverse|reverso|glitch|zap|swell|subida|queda)/],
  ['voz', /\b(voz|vozes|vocal|vocais|canto|cantad|cantor|frase|fala|narra|mantra|coro|coral|choir|vox|letra|refrao|verso|sing|voice|kirtan|monges?|reza|oracao)/],
  ['ritmo', /\b(bateria|drums?|kick|bumbo|caixa|snare|hats?|chimbal|perc|tambor|batida|beat|pandeiro|tabla|clap|palma|shaker|conga|djembe|bongo|cajon|groove|ritmo)/],
  ['baixo', /\b(baixo|bass|808|sub\b|contrabaixo)/],
  ['ambiente', /\b(chuva|rain|mar\b|ondas|ocean|vento|wind|passaro|aves?|birds?|agua|water|rio|riacho|floresta|forest|fogo|fogueira|fire|natureza|grilos?|noite|cidade|cafe|trovao|cachoeira|fonte)/],
  ['harmonia', /\b(pad|drone|tanpura|acordes?|chords?|textura|cama|fundo|strings?|cordas|orgao|organ|harmonio|atmosfera)/],
  ['melodia', /\b(piano|flauta|flute|violao|guitar|guitarra|sitar|sax|violino|violin|kalimba|handpan|melod|solo|lead|bansuri|ocarina|harpa|harp|teclado|synth|shakuhachi|erhu|oud|trompete|trumpet|clarinete|cello|viola)/],
];
export function roleFromName(...names) {
  const s = norm(names.filter(Boolean).join(' '));
  for (const [r, re] of KW) if (re.test(s)) return r;
  return null;
}

/** Papel de um bloco: pelo tipo, pelo nome (do bloco e da faixa) e, se precisar, pelo som. */
export function guessRole(c, f, trackName = '') {
  if (c.mixRole && ROLES[c.mixRole]) return c.mixRole; // a pessoa já disse o que é
  if (c.kind === 'som') return 'ambiente';
  if (c.kind === 'efeito') return 'efeito';
  if (c.kind === 'musica' || c.kind === 'mix' || c.kind === 'proj') return 'mistura';
  if (c.kind === 'inst') {
    if (c.inst?.inst === 'kit') return 'ritmo';
    return roleFromName(c.inst?.name, c.inst?.inst, trackName) || 'melodia';
  }
  const byName = roleFromName(c.name, trackName);
  if (byName) return byName;
  if (!f) return 'melodia';
  const lowish = f.bands.sub + f.bands.low;
  if (lowish > 0.55 && f.centroid < 350) return 'baixo';
  if (f.onsetRate > 1.6 && f.flat > 0.18 && f.voiced < 0.45) return 'ritmo';
  // efeito: curto, um golpe ou uma "subida" (muda muito de volume), sem melodia (whoosh, impacto, riser…)
  if (f.dur < 4.5 && f.onsets.length <= 2 && f.voiced < 0.4 && f.envMax - median(f.env) > 10) return 'efeito';
  if (f.flat > 0.35 && f.onsetRate < 0.8) return 'ambiente';
  // voz: tem tom, mas com consoantes (quadros sem tom) e brilho de fala/canto
  if (f.voiced > 0.35 && f.voiced < 0.85 && f.f0 > 80 && f.f0 < 700 && f.bands.pres + f.bands.air > 0.04) return 'voz';
  if (f.voiced >= 0.45) return 'melodia';
  if (f.onsetRate < 0.5 && f.dur > 4) return 'harmonia';
  return 'melodia';
}

// ---------------------------------------------------------------- tom (Krumhansl-Kessler)
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function corr(a, b) {
  const n = 12; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; }
  return sa > 0 && sb > 0 ? s / Math.sqrt(sa * sb) : 0;
}
const profile = (tonic, minor) => Array.from({ length: 12 }, (_, i) => (minor ? MIN : MAJ)[((i - tonic) % 12 + 12) % 12]);
export function detectKey(chroma) {
  let best = { tonic: 0, minor: false, r: -2 };
  for (let t = 0; t < 12; t++) for (const minor of [false, true]) { const r = corr(chroma, profile(t, minor)); if (r > best.r) best = { tonic: t, minor, r }; }
  return best;
}
export const keyName = (k) => {
  const PT = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
  return PT[k.tonic] + (k.minor ? ' menor' : ' maior') + ' (' + KEYS[k.tonic] + (k.minor ? 'm' : '') + ')';
};
/** Encaixe do bloco no tom: nota de 0 a 1 se ele for transposto k semitons. */
function fitShift(chroma, key, k) {
  const rot = Array.from({ length: 12 }, (_, i) => chroma[((i - k) % 12 + 12) % 12]);
  return corr(rot, profile(key.tonic, key.minor));
}

const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10, 11] }; // menor natural + sensível (harmônica)
function inScale(chroma, key, k) {
  const set = new Set((key.minor ? SCALE.min : SCALE.maj).map((i) => (i + key.tonic) % 12));
  let s = 0; for (let i = 0; i < 12; i++) if (set.has(((i + k) % 12 + 12) % 12)) s += chroma[i];
  return s;
}

// ---------------------------------------------------------------- organizar faixas por tipo
const ROLE_ORDER = ['voz', 'melodia', 'harmonia', 'baixo', 'ritmo', 'efeito', 'ambiente', 'mistura'];
/** Faixas fixas: com automação, pan, solo/mudo ou ligadas ao Sons/Música ficam como estão. */
const fixedTrack = (tl, tr) => !!(tr.link || tr.mute || tr.solo || tr.pan || (tr.auto && Object.values(tr.auto).some((a) => a?.length)));
/** Uma faixa por tipo (Voz, Melodia, Batida, Efeitos…); blocos que tocam juntos vão para "Voz 2" etc. Não muda o tempo de nada. */
export function organizePlan(tl, roles) {
  const fixed = new Set(tl.tracks.filter((t) => fixedTrack(tl, t)).map((t) => t.id));
  const movable = tl.clips.filter((c) => !fixed.has(c.track) && !c.link);
  const lanes = []; // { role, n, ends: fim do último bloco, ids }
  for (const ro of ROLE_ORDER) {
    const list = movable.filter((c) => (roles.get(c.id) || 'melodia') === ro).sort((a, b) => a.start - b.start);
    const mine = [];
    for (const c of list) {
      let lane = mine.find((l) => l.end <= c.start + 0.03);
      if (!lane) { lane = { role: ro, n: mine.length + 1, end: 0, ids: [] }; mine.push(lane); }
      lane.ids.push(c.id); lane.end = c.start + clipDur(c);
    }
    lanes.push(...mine);
  }
  const counts = {}; for (const l of lanes) counts[l.role] = (counts[l.role] || 0) + 1;
  // já está organizado? (cada faixa só com um tipo, sem faixas vazias sobrando)
  const byTr = new Map(); for (const c of movable) { if (!byTr.has(c.track)) byTr.set(c.track, new Set()); byTr.get(c.track).add(roles.get(c.id) || 'melodia'); }
  const empty = tl.tracks.filter((t) => !fixed.has(t.id) && !tl.clips.some((c) => c.track === t.id)).length;
  const mixed = [...byTr.values()].filter((s) => s.size > 1).length;
  const sameShape = byTr.size === lanes.length && !mixed && empty === 0;
  // e com os nomes e a ordem certos (Voz, Melodia… nessa ordem)
  const want = lanes.map((l) => ROLES[l.role].track + (counts[l.role] > 1 ? ' ' + l.n : ''));
  const have = tl.tracks.filter((t) => !fixed.has(t.id)).map((t) => t.name);
  const named = want.length === have.length && want.every((n, i) => n === have[i]);
  return { lanes, counts, mixed, empty, fixed: fixed.size, done: (sameShape && named) || !movable.length, moving: movable.length };
}
function applyOrganize(tl, plan) {
  const fixed = tl.tracks.filter((t) => fixedTrack(tl, t));
  const oldVol = new Map(tl.tracks.map((t) => [t.id, t.vol ?? 1]));
  const tracks = [];
  for (const l of plan.lanes) {
    const r = ROLES[l.role];
    const tr = { id: newId(), name: r.track + ((plan.counts[l.role] || 0) > 1 ? ' ' + l.n : ''), vol: 1, mute: false, color: r.color, role: l.role };
    for (const id of l.ids) { const c = tl.clips.find((x) => x.id === id); if (!c) continue; c.vol = +((c.vol ?? 1) * (oldVol.get(c.track) ?? 1)).toFixed(4); c.track = tr.id; }
    tracks.push(tr);
  }
  tl.tracks = [...tracks, ...fixed];
  if (!tl.tracks.length) tl.tracks.push({ id: newId(), name: 'Faixa 1', vol: 1, mute: false });
}

// ---------------------------------------------------------------- o que a pessoa contou (texto livre)
const ACTS = [
  ['mono', /\b(mono|tv|televis|celular|caixinha|smartphone|alto-?falante|esquerd|direit|lados?\b|estereo|stereo|fone|separad|dividid|cancel|some no|sumindo|metalic)/],
  ['alto', /\b(alt[oa]s?\b|estour|grit|forte demais|muito forte|cobre|cobrindo|abafa os)/],
  ['baixo', /\b(baix[oa]s?\b|baixinh|nao (da|se) (pra |para )?ouv|fraco|fraca|escondid|sumi[du]|quase nao)/],
  ['graves', /\b(grave|graves|embol|bumbo|boom|retumb|zumbid)/],
  ['agudos', /\b(estrident|chiad|agud|fin[oa] demais|sibil|s+ chiando)/],
  ['abafado', /\b(abafad|sem brilho|embaçad|longe demais|apagad)/],
  ['estalo', /\b(estal|tic\b|clique|click|corte sec|emenda|encaixe|pul[ao]|troca)/],
  ['tempo', /\b(atrasad|adiantad|fora do tempo|fora do ritmo|ritmo|sincron|descompass|batida)/],
  ['tom', /\b(desafin|fora do tom|tom\b|nota|harmoni|escala)/],
];
const ACT_TXT = { mono: 'mono/TV', alto: 'volume alto', baixo: 'volume baixo', graves: 'graves', agudos: 'agudos', abafado: 'som abafado', estalo: 'emendas/estalos', tempo: 'tempo', tom: 'tom e afinação' };
const WHO = [['voz', /\b(voz|vozes|vocal|vocais|canto|cantor|frase|coro|mantra)/], ['ritmo', /\b(bateria|batida|percuss|tambor)/], ['baixo', /\b(contrabaixo|o baixo\b|bass)/],
  ['efeito', /\b(efeito|whoosh|impacto)/], ['ambiente', /\b(chuva|natureza|ambiente|passaro|vento|mar)/], ['melodia', /\b(piano|flauta|violao|guitarra|melodia|instrumento)/]];
/** Lê o pedido da pessoa: o que está ruim, em qual som e em que momento. */
export function parseHint(text, T = 0) {
  const raw = String(text || '').trim();
  const s = norm(raw);
  const acts = new Set(), who = new Set(), said = [];
  const s2 = s.replace(/alto-?falantes?/g, ' falante ');
  for (const [a, re] of ACTS) if (re.test(a === 'mono' ? s : s2)) { acts.add(a); said.push(ACT_TXT[a]); }
  for (const [r, re] of WHO) if (re.test(s)) who.add(r);
  let t0 = null, t1 = null;
  const tm = [...s.matchAll(/(\d{1,2}):(\d{2})/g)].map((m) => +m[1] * 60 + +m[2]);
  const secs = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*(s\b|seg)/g)].map((m) => parseFloat(m[1].replace(',', '.')));
  const pts = tm.length ? tm : secs;
  if (pts.length >= 2) { t0 = Math.min(pts[0], pts[1]); t1 = Math.max(pts[0], pts[1]); }
  else if (pts.length === 1) { t0 = Math.max(0, pts[0] - 2); t1 = pts[0] + 15; }
  else if (/\b(inicio|comeco|comecinho|abertura|intro)/.test(s)) { t0 = 0; t1 = Math.max(20, Math.min(45, T * 0.25)); }
  else if (/\b(final|fim\b|termin|encerr)/.test(s)) { t1 = T + 1; t0 = Math.max(0, T - Math.max(20, Math.min(45, T * 0.25))); }
  if (t0 !== null) said.push(t0 === 0 && !pts.length ? 'no começo' : `de ${fmtS(t0)} a ${fmtS(Math.min(t1, T || t1))}`);
  if (who.size) said.push([...who].map((r) => ROLES[r].name.toLowerCase()).join(' e '));
  return { raw, acts, who, t0, t1, said: said.length ? said : ['tudo'] };
}
function makeHint(text, aiActs, tl, live, roleOf, names) {
  const T = Math.max(0, ...live.map((c) => c.start + clipDur(c)));
  const h = parseHint(text, T);
  const ids = new Set(), aiMap = new Map(); // ids citados pelo nome; ações que a IA ligou a blocos
  const s = norm(h.raw);
  if (s) for (const c of live) { const nm = norm(names?.get(c.id) || c.name || '').replace(/\s*\(.*\)$/, '').trim(); if (nm.length > 2 && s.includes(nm)) ids.add(c.id); }
  for (const a of aiActs || []) { h.acts.add(a.act); if (!aiMap.has(a.clip)) aiMap.set(a.clip, []); aiMap.get(a.clip).push(a); }
  const inTime = (c, t0 = h.t0, t1 = h.t1) => t0 === null || (c.start < t1 && c.start + clipDur(c) > t0);
  const scope = (c) => inTime(c) && (ids.size ? ids.has(c.id) : h.who.size ? h.who.has(roleOf(c)) : true);
  h.ids = ids;
  h.wants = (act, c) => (aiMap.get(c.id) || []).some((a) => a.act === act) || (h.acts.has(act) && scope(c));
  return h;
}

// ---------------------------------------------------------------- revisão
const wrap = (x, p) => { x %= p; if (x > p / 2) x -= p; if (x < -p / 2) x += p; return x; };

/**
 * Monta a lista de ajustes sugeridos.
 * @param tl linha do tempo
 * @param feats Map id -> medidas (analyzeClip)
 * @param roles Map id -> papel
 * @param env { mastering, loud }
 */
export function review(tl, feats, roles, env = {}) {
  const items = [], notes = [];
  const trOf = (c) => tl.tracks.find((t) => t.id === c.track);
  const live = tl.clips.filter((c) => { const tr = trOf(c); return tr && trackAudible(tl, tr) && !c.mute && feats.get(c.id) && feats.get(c.id).lufs > -60; });
  const name = (c) => env.names?.get(c.id) || c.name || c.id;
  const add = (it) => items.push({ on: true, ...it });
  const roleOf = (c) => roles.get(c.id) || 'melodia';
  const hasVoz = live.some((c) => roleOf(c) === 'voz');
  const gainOf = (c) => (c.vol ?? 1) * (trOf(c)?.vol ?? 1);
  const hint = makeHint(env.hint, env.aiActs, tl, live, roleOf, env.names);

  // ---------- 0) organizar: uma faixa para cada tipo de som
  const plan = organizePlan(tl, roles);
  if (!plan.done) {
    const parts = ROLE_ORDER.filter((r) => plan.counts[r]).map((r) => `${ROLES[r].icon} ${ROLES[r].track}${plan.counts[r] > 1 ? ' (' + plan.counts[r] + ')' : ''}`);
    add({ cat: 'organizar', clip: null, organize: plan, title: `🗂 Separar em faixas por tipo: ${parts.join(', ')}`,
      why: `Junta os recortes do mesmo tipo na mesma faixa (cada faixa com nome e cor), na ordem voz → instrumentos → grave → batida → efeitos → ambiente. Nenhum bloco muda de lugar no tempo e o volume de cada um é mantido.`
        + (!plan.mixed && !plan.empty ? ' Suas faixas ganham nome e cor pelo tipo e ficam em ordem.' : '')
        + (plan.mixed ? ` Hoje ${plan.mixed} faixa${plan.mixed > 1 ? 's misturam' : ' mistura'} tipos diferentes.` : '') + (plan.empty ? ` ${plan.empty} faixa${plan.empty > 1 ? 's vazias somem' : ' vazia some'}.` : '')
        + (plan.fixed ? ` Faixas com curvas, pan, mudo/solo ou ligadas ao Sons ficam como estão.` : '') });
  }

  // ---------- 1) volume: cada papel na sua altura (a voz/melodia na frente, o fundo atrás)
  const want = new Map();
  for (const c of live) {
    const f = feats.get(c.id), ro = roleOf(c);
    let tgt = ROLES[ro].target;
    if (ro === 'melodia' && hasVoz) tgt -= 3; // a voz é a principal
    if (ro === 'mistura' && hasVoz) tgt -= 4;
    const eff = f.lufs + db(gainOf(c));
    want.set(c.id, { tgt, eff, nv: (c.vol ?? 1) * Math.pow(10, (tgt - eff) / 20) });
  }
  // tudo junto pode subir/descer (a exportação ajusta o volume final): mexe o mínimo possível
  // (a mudança "do meio" fica em zero) e nenhum bloco passa do máximo do controle (1,5)
  const ch = live.map((c) => db(want.get(c.id).nv / Math.max(1e-4, c.vol ?? 1))).sort((a, b) => a - b);
  let off = ch.length ? -ch[ch.length >> 1] : 0;
  let top = 0; for (const w of want.values()) top = Math.max(top, db(w.nv) + off);
  if (top > db(1.5)) off -= top - db(1.5);
  const shift = Math.pow(10, off / 20);
  for (const c of live) {
    const w = want.get(c.id), nv = Math.max(0.02, Math.min(1.5, w.nv * shift)), dd = db(nv / Math.max(1e-4, c.vol ?? 1));
    w.final = nv;
    const ro = roleOf(c);
    if (Math.abs(dd) < (ro === 'efeito' ? 4 : 1.5)) { w.final = c.vol ?? 1; continue; }
    add({ cat: 'volume', clip: c.id, patch: { vol: +nv.toFixed(3) },
      title: `${ROLES[ro].icon} ${name(c)}: ${dd > 0 ? 'subir' : 'baixar'} ${fmtDb(dd)}`,
      why: (dd > 0 ? `Mais baixo do que o ideal para ${ROLES[ro].name.toLowerCase()}: fica escondido atrás dos outros sons.` : `Mais alto do que o ideal para ${ROLES[ro].name.toLowerCase()}: cobre os outros sons.`)
        + (nv >= 1.49 && dd > 0 ? ' (Já no máximo do volume; se ainda ficar baixo, baixe um pouco os outros.)' : '') });
  }
  const nvol = (c) => want.get(c.id)?.final ?? c.vol ?? 1;

  // ---------- 2) encaixe: estalos nos cortes e cruzamentos entre blocos da mesma faixa
  for (const c of live) {
    const f = feats.get(c.id), g = db(nvol(c) * (trOf(c)?.vol ?? 1));
    const p = {};
    if ((c.fadeIn ?? 0) < 0.008 && f.edgeIn + g > -50 && c.kind !== 'efeito') p.fadeIn = 0.015;
    if ((c.fadeOut ?? 0) < 0.008 && f.edgeOut + g > -50) p.fadeOut = 0.02;
    if (Object.keys(p).length) add({ cat: 'encaixe', clip: c.id, patch: p, title: `${ROLES[roleOf(c)].icon} ${name(c)}: suavizar ${p.fadeIn && p.fadeOut ? 'o começo e o fim' : p.fadeIn ? 'o começo' : 'o fim'}`, why: 'O corte está no meio do som e pode dar um estalo ("tic"). Uma entrada/saída de poucos milésimos tira o estalo sem mudar o som.' });
  }
  const byTrack = new Map();
  for (const c of live) { if (!byTrack.has(c.track)) byTrack.set(c.track, []); byTrack.get(c.track).push(c); }
  for (const list of byTrack.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i], ea = a.start + clipDur(a), ov = ea - b.start;
      if (ov > 0.06 && ov < Math.min(clipDur(a), clipDur(b)) * 0.8) {
        const x = +Math.min(ov, 3).toFixed(2);
        if ((a.fadeOut ?? 0) < x * 0.6 || (b.fadeIn ?? 0) < x * 0.6) add({ cat: 'encaixe', clip: b.id, patch: { fadeIn: x }, extra: [{ clip: a.id, patch: { fadeOut: x } }],
          title: `🔗 Cruzar ${name(a)} → ${name(b)} (${x.toString().replace('.', ',')} s)`, why: 'Os dois tocam juntos por um instante e somam volume. Um cruzamento (um sai enquanto o outro entra) deixa a passagem lisa.' });
      } else if (ov < -0.03 && ov > -0.3 && roleOf(a) === roleOf(b) && ['voz', 'melodia', 'harmonia', 'baixo'].includes(roleOf(a))) {
        const fa = feats.get(a.id), fb = feats.get(b.id);
        if (fa.edgeOut > fa.envMax - 25 && fb.edgeIn > fb.envMax - 25)
          add({ cat: 'encaixe', clip: b.id, on: false, patch: { start: +ea.toFixed(3) }, title: `🔗 Fechar o buraco de ${(-ov).toFixed(2).replace('.', ',')} s antes de ${name(b)}`, why: 'O som para de repente e volta logo depois: parece um corte errado. Encostar os blocos deixa contínuo.' });
      }
    }
  }

  // ---------- 3) tempo: blocos fora da batida
  const tempoSrc = live.some((c) => c.kind === 'inst' || c.kind === 'musica' || (c.kind === 'mix' && c.music));
  const rhythmic = live.filter((c) => !['ambiente', 'efeito'].includes(roleOf(c)));
  let B = tempoSrc ? 60 / (tl.bpm || 70) : 0, bpmEst = null;
  const T = Math.min(600, Math.max(...live.map((c) => c.start + clipDur(c)), 1));
  const onsAbs = []; // ataques na linha do tempo
  for (const c of rhythmic) {
    const f = feats.get(c.id), u = unitLen(c), d = clipDur(c), win = f.dur;
    for (let rep = 0; rep * win < d && rep < 64; rep++) for (const o of f.onsets) {
      const t = c.start + rep * win + o.t; if (t >= c.start + d || t > T) break;
      onsAbs.push({ t, s: o.s, c: c.id, rep });
    }
    void u;
  }
  // o bloco de referência (a batida principal, ou o que tem mais ataques) manda no tempo e não é movido
  let refId = null;
  if (!tempoSrc) {
    const cnt = new Map(); for (const o of onsAbs) cnt.set(o.c, (cnt.get(o.c) || 0) + 1);
    let bv = 0;
    for (const c of rhythmic) { const v = (cnt.get(c.id) || 0) * (roleOf(c) === 'ritmo' ? 3 : 1); if (v > bv && (cnt.get(c.id) || 0) >= 8) { bv = v; refId = c.id; } }
  }
  if (!tempoSrc && onsAbs.length >= 12) {
    const R = 100, L = Math.ceil(T * R) + 4, e = new Float32Array(L);
    const src = refId ? onsAbs.filter((o) => o.c === refId) : onsAbs;
    for (const o of src) { const k = Math.round(o.t * R); for (const [d, w] of [[-2, 0.25], [-1, 0.6], [0, 1], [1, 0.6], [2, 0.25]]) if (k + d >= 0 && k + d < L) e[k + d] += o.s * w; }
    const ac = (lag) => { let s = 0; for (let i = 0; i + lag < L; i++) s += e[i] * e[i + lag]; return s; };
    const a0 = ac(0);
    let best = 0, bl = 0;
    for (let lag = 33; lag <= 100; lag++) { const v = ac(lag); if (v > best) { best = v; bl = lag; } }
    // 2 ou 3 batidas juntas também "batem": fica com o menor período que bate quase igual
    for (const k of [4, 3, 2]) {
      const L0 = Math.round(bl / k); if (L0 < 20) continue;
      let v = 0, lb = L0; for (let lag = L0 - 1; lag <= L0 + 1; lag++) { const x = ac(lag); if (x > v) { v = x; lb = lag; } }
      if (v >= best * 0.75) { bl = lb; break; }
    }
    if (bl && a0 > 0 && best / a0 > 0.25) {
      let bpm = 60 / (bl / R);
      while (bpm < 70) bpm *= 2; while (bpm > 150) bpm /= 2;
      // ajuste fino: o andamento em que os ataques ficam mais alinhados (erro de 1% vira 1/4 de batida em 30 s)
      let bestR = -1, fine = bpm;
      for (let x = bpm - 3; x <= bpm + 3; x += 0.02) {
        const half = 30 / x; let cx = 0, cy = 0;
        for (const o of src) { const ph = 2 * Math.PI * o.t / half; cx += o.s * Math.cos(ph); cy += o.s * Math.sin(ph); }
        const rr = Math.hypot(cx, cy); if (rr > bestR) { bestR = rr; fine = x; }
      }
      bpmEst = Math.round(fine); B = 60 / fine;
      if (Math.abs(bpmEst - (tl.bpm || 70)) >= 2) add({ cat: 'tempo', clip: null, tlPatch: { bpm: bpmEst }, title: `⏱ Andamento das suas faixas: ~${bpmEst} BPM (a grade está em ${tl.bpm || 70})`, why: 'Ajusta a grade e o ímã do Editor para a batida que eu ouvi nas suas faixas. Assim, ao mover e cortar, os blocos grudam no tempo certo.' });
    } else notes.push('Não achei uma batida constante nas faixas (normal em música calma ou sem percussão). Não mexi no tempo.');
  }
  if (B > 0) {
    // fase da grade: onde a MAIORIA dos ataques da referência já cai (pico do histograma, não a média)
    const phSrc = refId ? onsAbs.filter((o) => o.c === refId) : onsAbs;
    if (refId) { const rc = live.find((c) => c.id === refId); notes.push(`⏱ Usei "${name(rc)}" como referência da batida: os outros blocos se encaixam nela (ela não é movida).`); }
    const P = B / 2, NB = 48, hist = new Float64Array(NB);
    for (const o of phSrc) hist[Math.floor(((o.t % P) / P) * NB) % NB] += o.s;
    let pb = 0, pv = -1;
    for (let k = 0; k < NB; k++) { let v = 0; for (let d = -2; d <= 2; d++) v += hist[(k + d + NB) % NB] * (3 - Math.abs(d)); if (v > pv) { pv = v; pb = k; } }
    let px = 0, py = 0;
    for (const o of phSrc) { const ph = 2 * Math.PI * ((o.t % P) / P); const dk = wrap(((o.t % P) / P) * NB - (pb + 0.5), NB); if (Math.abs(dk) <= 3) { px += o.s * Math.cos(ph); py += o.s * Math.sin(ph); } }
    const phase = tempoSrc ? 0 : ((Math.atan2(py, px) / (2 * Math.PI)) * P + P) % P;
    for (const c of rhythmic) {
      if (c.kind !== 'audio' || c.id === refId) continue; // instrumentos do app já nascem na batida; a referência fica
      const f = feats.get(c.id);
      const os = f.onsets.filter((o) => !o.edge && o.t < Math.min(f.dur, 16)).slice(0, 16);
      if (!os.length) continue;
      let sx = 0, sy = 0, sw = 0;
      for (const o of os) { const ph = 2 * Math.PI * ((c.start + o.t - phase) / (B / 2)); sx += o.s * Math.cos(ph); sy += o.s * Math.sin(ph); sw += o.s; }
      const Rc = Math.hypot(sx, sy) / sw;
      const mu = (Math.atan2(sy, sx) / (2 * Math.PI)) * (B / 2); // desvio médio (s)
      const ro = roleOf(c);
      const single = os.length < 3;
      if (!single && Rc < 0.55) continue; // ataques espalhados: é solto de propósito (rubato)
      if (single && !os[0].sharp) continue;
      const d = single ? wrap(c.start + os[0].t - phase, B / 2) : mu;
      if (Math.abs(d) < 0.02 || Math.abs(d) > B / 4.5) continue;
      const ns = +(c.start - d).toFixed(3);
      if (ns < 0) continue;
      const ms = Math.round(Math.abs(d) * 1000);
      add({ cat: 'tempo', clip: c.id, on: ['ritmo', 'baixo'].includes(ro) && Rc > 0.7 && !single, patch: { start: ns },
        title: `${ROLES[ro].icon} ${name(c)}: ${d > 0 ? 'adiantar' : 'atrasar'} ${ms} ms`, why: `Os ataques deste bloco caem ${d > 0 ? 'depois' : 'antes'} da batida (${single ? 'a 1ª nota' : 'em média'}). Mover ${ms} ms encaixa no tempo das outras faixas.` + (ro === 'voz' ? ' Em voz, às vezes o atraso é proposital: ouça antes.' : '') });
    }
  }

  // ---------- 4) tom e afinação
  const tonalRoles = ['voz', 'melodia', 'harmonia', 'baixo', 'mistura'];
  const tonal = live.filter((c) => tonalRoles.includes(roleOf(c)) && feats.get(c.id).tonal !== false && feats.get(c.id).chroma.some((x) => x > 0));
  let key = null, refTune = 0;
  if (tonal.length) {
    const ch = new Array(12).fill(0);
    let tx = 0, ty = 0;
    // a voz (ou o que é principal) e os instrumentos do app pesam mais: o resto se ajusta a eles
    const RW = { voz: 3, mistura: 2, melodia: 1.5, harmonia: 1.5, baixo: 1 };
    const wOf = (c) => Math.sqrt(Math.min(60, clipDur(c))) * (c.kind === 'inst' ? 2 : RW[roleOf(c)] || 1);
    for (const c of tonal) {
      const f = feats.get(c.id), w = wOf(c);
      for (let i = 0; i < 12; i++) ch[i] += f.chroma[i] * w;
      if (f.tuneR > 0.35) { const ph = 2 * Math.PI * f.tuning / 100; tx += w * f.tuneR * Math.cos(ph); ty += w * f.tuneR * Math.sin(ph); }
    }
    // tom em que mais blocos já se encaixam sem mexer (um pedaço fora do tom não puxa o tom de todos)
    let bestK = null, bestS = -Infinity;
    for (let t = 0; t < 12; t++) for (const minor of [false, true]) {
      const k = { tonic: t, minor };
      let sc = 0; for (const c of tonal) sc += wOf(c) * fitShift(feats.get(c.id).chroma, k, 0);
      sc += 0.5 * corr(ch, profile(t, minor)); // desempate pelo conjunto
      if (sc > bestS) { bestS = sc; bestK = k; }
    }
    key = { ...bestK, r: corr(ch, profile(bestK.tonic, bestK.minor)) };
    refTune = tx || ty ? (Math.atan2(ty, tx) / (2 * Math.PI)) * 100 : 0;
    if (tempoSrc) { // os instrumentos do app seguem o tom do projeto
      const pk = { tonic: tl.key ?? key.tonic, minor: key.minor };
      if (pk.tonic !== key.tonic) { const r2 = corr(ch, profile(pk.tonic, !key.minor)); if (r2 > key.r - 0.1) Object.assign(pk, { minor: !key.minor }); }
      key = { ...pk, r: corr(ch, profile(pk.tonic, pk.minor)) }; refTune = 0;
    }
    for (const c of live) if (c.kind === 'inst' && c.inst && c.inst.inst !== 'kit' && c.inst.key !== undefined && c.inst.key !== tl.key)
      add({ cat: 'tom', clip: c.id, patch: { inst: { key: tl.key } }, title: `🎼 ${name(c)}: passar para o tom do projeto (${KEYS[tl.key]})`, why: `Está em ${KEYS[c.inst.key]} e o resto do projeto em ${KEYS[tl.key]}: as notas brigam.` });
    for (const c of tonal) {
      if (c.kind !== 'audio') continue;
      const f = feats.get(c.id);
      if (clipDur(c) < 1.2) continue;
      // quanto das notas cai dentro da escala do tom, se o bloco for transposto k semitons
      const fit0 = inScale(f.chroma, key, 0);
      let bk = 0, bf = fit0;
      for (const k of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) { const v = inScale(f.chroma, key, k); if (v > bf + 0.03) { bf = v; bk = k; } }
      const mono = f.voiced > 0.5;
      let semi = 0;
      if (bk && bf - fit0 > 0.2 && bf > 0.8) semi = bk;
      let cents = 0;
      if (f.tuneR > 0.45) { const dv = wrap(f.tuning - refTune, 100); if (Math.abs(dv) > 18) cents = -dv; }
      if (!semi && !cents) continue;
      const cur = c.fx?.vPitch || 0;
      const v = +(cur + semi + cents / 100).toFixed(2);
      if (Math.abs(v) > 12) continue;
      const ro = roleOf(c);
      const parts = [];
      if (semi) parts.push(`${semi > 0 ? 'subir' : 'descer'} ${Math.abs(semi)} semitom${Math.abs(semi) > 1 ? 's' : ''}`);
      if (cents) parts.push(`afinar ${cents > 0 ? '+' : '−'}${Math.round(Math.abs(cents))} centésimos`);
      add({ cat: 'tom', clip: c.id, listen: true, on: mono && (semi ? bf - fit0 > 0.3 : Math.abs(cents) > 25), patch: { fx: { vPitch: v } },
        title: `${ROLES[ro].icon} ${name(c)}: ${parts.join(' e ')}`,
        why: (semi ? `As notas deste trecho combinam mais com ${keyName(key)} se ele for ${semi > 0 ? 'para cima' : 'para baixo'}.` : 'Está um pouco desafinado em relação às outras faixas (gravado em outra afinação).')
          + (mono ? ' Funciona bem em voz ou instrumento de uma nota por vez.' : ' Tem várias notas juntas: pode soar artificial, ouça antes de aplicar.') });
    }
  }

  // ---------- 5) equalização para carro, TV e celular
  const HP = { voz: 90, melodia: 70, harmonia: 60, ambiente: 80, efeito: 50, ritmo: 0, baixo: 0, mistura: 0 };
  for (const c of live) {
    const f = feats.get(c.id), ro = roleOf(c), b = f.bands, fx = c.fx || {}, p = {}, why = [];
    let pre = true;
    if (HP[ro] && !(fx.hp > 0.01) && b.sub + b.low > (ro === 'voz' ? 0.08 : 0.18)) {
      p.hp = hpVal(HP[ro]); why.push(`tirar o grave abaixo de ${HP[ro]} Hz (no carro vira "embolo"/zumbido e não faz falta neste som)`);
    }
    if (!['baixo', 'ritmo', 'mistura'].includes(ro) && b.lowmid > (ro === 'voz' ? 0.62 : 0.5) && !(fx.low < 0)) { p.low = -3; why.push('tirar um pouco do "abafado" (200–400 Hz), que se acumula com os outros sons'); }
    if (ro === 'voz' && b.pres < 0.06 && !(fx.high > 0)) { p.high = 2.5; why.push('dar presença à voz para ela ser entendida em caixinhas pequenas (TV, celular)'); }
    else if (ro !== 'ritmo' && b.pres + b.air > 0.45 && !(fx.high < 0)) { p.high = -2.5; why.push('suavizar o agudo que fica "estridente" no volume alto do carro'); }
    if (ro === 'baixo' && b.sub > 0.4 && !(fx.drive > 0)) { p.drive = 0.18; why.push('o grave é tão fundo que some na TV e no celular; uma leve saturação faz ele aparecer sem mudar no fone'); }
    if (!['ambiente', 'mistura'].includes(ro) && f.corr < 0.1 && f.corr > -0.2 && (fx.width ?? 1) > 0.75) { p.width = 0.7; why.push('o estéreo está muito aberto: em TVs e caixinhas com os alto-falantes juntos ele perde o foco'); }
    if (!Object.keys(p).length) continue;
    if (p.high > 0 || p.drive) pre = true;
    add({ cat: 'eq', clip: c.id, listen: true, on: pre, patch: { fx: p }, title: `${ROLES[ro].icon} ${name(c)}: ${Object.keys(p).map((k) => ({ hp: 'cortar graves', low: 'menos abafado', high: p.high > 0 ? 'mais presença' : 'agudo mais suave', drive: 'grave audível', width: 'estéreo seguro', phase: 'estéreo seguro' }[k])).join(', ')}`, why: why.join('; ') + '.' });
  }

  // ---------- 5b) mono, TV e celular: trecho a trecho (só onde há problema; o resto do estéreo fica como está)
  for (const c of live) {
    const f = feats.get(c.id), segs = f.stereo; if (!segs) continue;
    const ro = roleOf(c), asked = hint.wants('mono', c);
    const u = unitLen(c), off = c.off || 0;
    const kindOf = (g) => {
      if (g.e < f.envMax - 40) return null;
      if (g.c0 < (asked ? -0.1 : -0.3)) return 'inv';
      if (g.best > (asked ? 0.3 : 0.45) && g.best > g.c0 + (asked ? 0.12 : 0.2) && Math.abs(g.bal) < 15) return 'haas';
      if (asked && g.c0 < 0.55 && !['ambiente', 'mistura'].includes(ro)) return 'wide';
      return null;
    };
    // junta trechos vizinhos com o mesmo problema (e o mesmo lado atrasado)
    const runs = [];
    for (const g of segs) {
      const k = kindOf(g); if (!k) continue;
      const side = k === 'haas' ? (g.lagMs < 0 ? 'R' : 'L') : '';
      const last = runs[runs.length - 1];
      if (last && last.k === k && last.side === side && g.t - last.t1 < 1.6) { last.t1 = g.t + g.d; last.n++; last.lag = (last.lag * (last.n - 1) + Math.abs(g.lagMs)) / last.n; }
      else runs.push({ k, side, t0: g.t, t1: g.t + g.d, n: 1, lag: Math.abs(g.lagMs) });
    }
    const dur = Math.min(f.dur, clipDur(c));
    const zones = [];
    for (const z of runs) {
      if (z.n < (asked ? 1 : 2) && z.k !== 'inv') continue; // um trecho isolado só conta se a pessoa pediu
      const t0 = Math.max(0, z.t0 - 0.2), t1 = Math.min(dur, z.t1 + 0.2);
      const src0 = +((off + t0) % u).toFixed(2), src1 = +Math.min(u, src0 + (t1 - t0)).toFixed(2);
      const at = `de ${fmtS(c.start + t0)} a ${fmtS(c.start + t1)}`;
      if (z.k === 'haas') zones.push({ z: { t0: src0, t1: src1, [z.side === 'R' ? 'gr' : 'gl']: 0.35 }, txt: `${at}: voz/som dobrado com ${z.lag.toFixed(0).replace('.', ',')} ms de atraso no lado ${z.side === 'R' ? 'direito' : 'esquerdo'} — no mono fica "metálico" e fraco. Baixo o lado atrasado só nesse trecho (no fone o som continua vindo dos dois lados).` });
      else if (z.k === 'inv') zones.push({ z: { t0: src0, t1: src1, inv: true }, txt: `${at}: os dois lados estão em fase invertida — no mono esse trecho quase some. Desinverto o lado direito só nesse trecho.` });
      else zones.push({ z: { t0: src0, t1: src1, w: 0.55 }, txt: `${at}: estéreo muito aberto (vozes separadas para a esquerda e a direita). Aproximo do centro só nesse trecho, para somar melhor no mono.` });
    }
    // graves abertos (no carro e na TV embolam ou somem)
    const bassy = segs.filter((g) => g.bass > 0.25).length / segs.length > 0.4 && f.bands.sub + f.bands.low > 0.08;
    if (!zones.length && !(bassy && !(c.fx?.bassMono > 0))) continue;
    const patch = { fx: {} };
    if (zones.length) patch.fx.ms = [...(c.fx?.ms || []).filter((o) => !zones.some((n) => n.z.t0 < o.t1 && n.z.t1 > o.t0)), ...zones.map((n) => n.z)];
    if (bassy && !(c.fx?.bassMono > 0)) patch.fx.bassMono = 150;
    const why = [...zones.map((n) => n.txt), bassy && patch.fx.bassMono ? 'Os graves estão abertos nos dois lados: deixo os graves (abaixo de 150 Hz) no centro, como nas mixagens profissionais.' : null].filter(Boolean);
    add({ cat: 'mono', clip: c.id, listen: true, hint: asked, on: true, patch,
      title: `${ROLES[ro].icon} ${name(c)}: ${zones.length ? `deixar compatível com mono/TV em ${zones.length} trecho${zones.length > 1 ? 's' : ''}` : 'graves no centro'}`, why: why.join(' ') });
  }
  if (hint.acts.has('mono') && !items.some((it) => it.cat === 'mono')) notes.push('📺 Procurei problemas de mono/TV (voz dobrada com atraso, fase invertida, estéreo muito aberto) nos blocos que você citou e não encontrei. Toque "Ouvir como → TV" para conferir; se ainda soar ruim, diga o minuto exato no campo de pedido.');

  // ---------- 5c) o que a pessoa contou: marca e, se preciso, cria os ajustes pedidos
  if (hint.raw) {
    for (const it of items) {
      const c = it.clip && live.find((x) => x.id === it.clip);
      const map = { volume: it.patch?.vol !== undefined ? (it.patch.vol > (c?.vol ?? 1) ? 'baixo' : 'alto') : null, encaixe: 'estalo', tempo: 'tempo', tom: 'tom', mono: 'mono',
        eq: it.patch?.fx?.hp || it.patch?.fx?.low < 0 ? 'graves' : it.patch?.fx?.high < 0 ? 'agudos' : it.patch?.fx?.high > 0 ? 'abafado' : null };
      const act = map[it.cat];
      if (act && (c ? hint.wants(act, c) : hint.acts.has(act))) { it.hint = true; it.on = true; }
    }
    for (const c of live) for (const [act, dbv] of [['alto', -3], ['baixo', 3]]) {
      if (!hint.wants(act, c) || hint.who.size === 0 && !hint.ids.size) continue; // só quando a pessoa disse QUAL som
      if (items.some((it) => it.cat === 'volume' && it.clip === c.id && it.hint)) continue;
      const ex = items.find((it) => it.cat === 'volume' && it.clip === c.id);
      const nv = +Math.max(0.02, Math.min(1.5, (ex?.patch.vol ?? c.vol ?? 1) * Math.pow(10, dbv / 20))).toFixed(3);
      if (ex) { ex.on = false; }
      add({ cat: 'volume', clip: c.id, hint: true, patch: { vol: nv }, title: `${ROLES[roleOf(c)].icon} ${name(c)}: ${dbv > 0 ? 'subir' : 'baixar'} ${fmtDb(dbv)} (você pediu)`, why: 'Pelas medidas ele já estava no nível do papel dele, mas você ouviu diferente: ajuste a mais, a seu pedido.' });
    }
    notes.unshift('📌 Pelo que você contou, olhei com mais atenção: ' + hint.said.join(', ') + '.');
  }

  // ---------- 6) final: trechos muito mais altos/baixos e volume da exportação
  const Tt = Math.max(...live.map((c) => c.start + clipDur(c)), 0);
  if (Tt > 20) {
    const stepS = Math.max(2, Tt / 600), W = [];
    const pw = (c) => Math.pow(10, (feats.get(c.id).lufs + 0.691) / 10) * Math.pow(nvol(c) * (trOf(c)?.vol ?? 1), 2);
    for (let t = stepS / 2; t < Tt; t += stepS) {
      let s = 0;
      for (const c of live) {
        if (roleOf(c) === 'efeito') continue;
        const rel = t - c.start, d = clipDur(c); if (rel < 0 || rel > d) continue;
        let g = 1; if (c.fadeIn > 0 && rel < c.fadeIn) g *= rel / c.fadeIn; if (c.fadeOut > 0 && rel > d - c.fadeOut) g *= (d - rel) / c.fadeOut;
        s += pw(c) * g * g;
      }
      W.push({ t, db: s > 0 ? 10 * Math.log10(s) : null });
    }
    const core = W.filter((w) => w.db !== null && w.t > Tt * 0.08 && w.t < Tt * 0.92).map((w) => w.db).sort((a, b) => a - b);
    if (core.length > 4) {
      const med = core[core.length >> 1];
      let run = null;
      const flush = () => {
        if (run && run.t1 - run.t0 >= 3) {
          const ex = run.sum / run.k - med;
          const inside = live.filter((c) => c.start >= run.t0 - 1 && c.start + clipDur(c) <= run.t1 + 1 && roleOf(c) !== 'efeito');
          add({ cat: 'final', clip: null, on: false, seek: run.t0, extra: inside.map((c) => ({ clip: c.id, patch: { vol: +Math.max(0.02, nvol(c) * Math.pow(10, -ex * 0.7 / 20)).toFixed(3) } })),
            title: `📈 De ${fmtS(run.t0)} a ${fmtS(run.t1)} fica ${fmtDb(ex)} mais alto que o resto`, why: inside.length ? `É o trecho em que mais sons tocam juntos. Baixar os ${inside.length} bloco(s) que estão só nele deixa o volume mais constante (no carro dá aquele "pulo").` : 'Vários sons se somam aqui. Baixe um pouco os blocos desse trecho para o volume ficar constante.' });
        }
        run = null;
      };
      for (const w of W) {
        if (w.db !== null && w.db - med > 5) { if (!run) run = { t0: w.t - stepS / 2, sum: 0, k: 0 }; run.t1 = w.t + stepS / 2; run.sum += w.db; run.k++; } else flush();
      }
      flush();
    }
  }
  if (env.mastering && env.mastering.on === false) add({ cat: 'final', clip: null, envPatch: { masterOn: true }, title: '📈 Ligar a masterização na exportação', why: 'Sem ela o volume final fica diferente do padrão do YouTube e pode estourar no carro.' });
  notes.push(`Na exportação o volume final é ajustado para ${env.loud ?? -14} LUFS${(env.loud ?? -14) === -14 ? ' (padrão do YouTube)' : ''} com limitador em −1 dB: fica igual em qualquer aparelho, sem estourar.`);

  const summary = {
    clips: live.length,
    roles: Object.fromEntries(Object.keys(ROLES).map((r) => [r, live.filter((c) => roleOf(c) === r).length]).filter(([, n]) => n)),
    key: key ? keyName(key) : null, keyConf: key?.r ?? 0,
    tune: Math.round(refTune), bpm: tempoSrc ? tl.bpm : bpmEst,
  };
  // o que já foi aplicado ou deixado de lado (e o bloco não mudou desde então) não volta
  let hidden = 0;
  if (!env.showAll) {
    const seen = seenKeys(tl);
    if (seen.size) {
      const keep = items.filter((it) => !seen.has(seenKey(it)));
      hidden = items.length - keep.length;
      items.length = 0; items.push(...keep);
    }
  }
  summary.hidden = hidden;
  return { items, notes, summary };
}

// ---------------------------------------------------------------- memória do que já foi revisto
// Cada sugestão que a pessoa aplicou ou deixou desmarcada fica guardada no projeto (tl.mixDone),
// presa ao estado do bloco depois de aplicar. Enquanto o bloco não mudar, ela não volta na próxima
// revisão (antes voltavam sempre: pedido com as suas palavras, volume recalculado pelo "meio", papel
// que mudava…). Se a pessoa mexer no bloco, a memória dele é esquecida e ele é revisto do zero.
const slotOf = (it) => it.clip ? it.clip : it.organize ? '_org' : it.tlPatch ? '_bpm' : it.envPatch ? '_master' : '_fin';
const keyOf = (it) => it.cat + (it.hint && it.cat === 'volume' ? '!' : '') + (it.seek !== undefined && !it.clip ? '@' + Math.round(it.seek) : '');
function slotSig(tl, slot) {
  if (slot === '_org') return JSON.stringify([tl.tracks.map((t) => [t.id, t.name]), tl.clips.map((c) => [c.id, c.track])]);
  if (slot === '_bpm') return String(tl.bpm);
  if (slot === '_master') return 'x';
  if (slot === '_fin') return JSON.stringify(tl.clips.map((c) => [c.id, c.start, c.off, c.dur, c.reps]));
  const c = tl.clips.find((x) => x.id === slot);
  return c ? JSON.stringify(c, (k, v) => (k === 'track' ? undefined : v)) : null;
}
/** As sugestões já vistas (aplicadas ou deixadas de lado) que ainda valem: Set de "slot|chave". */
export function seenKeys(tl) {
  const out = new Set();
  for (const [slot, r] of Object.entries(tl.mixDone || {})) {
    if (!r || r.sig !== slotSig(tl, slot)) continue; // o bloco mudou depois: revisa de novo
    for (const k of r.keys || []) out.add(slot + '|' + k);
  }
  return out;
}
export const seenKey = (it) => slotOf(it) + '|' + keyOf(it);
function remember(tl, items, prev) {
  // prev = memória que ainda valia ANTES de aplicar (os blocos mudam ao aplicar)
  const done = {};
  for (const [slot, r] of Object.entries(prev)) done[slot] = { keys: [...r.keys] };
  for (const it of items) {
    const slot = slotOf(it), k = keyOf(it);
    const r = done[slot] || (done[slot] = { keys: [] });
    if (!r.keys.includes(k)) r.keys.push(k);
  }
  for (const slot of Object.keys(done)) { const sig = slotSig(tl, slot); if (sig === null) delete done[slot]; else done[slot].sig = sig; }
  tl.mixDone = done;
}

/** Aplica os itens marcados (muda tl e devolve quantos blocos mudaram). */
export function applyItems(tl, items, env = {}) {
  const touched = new Set();
  const prev = Object.fromEntries(Object.entries(tl.mixDone || {}).filter(([slot, r]) => r && r.sig === slotSig(tl, slot)));
  const patchClip = (id, p) => {
    const c = tl.clips.find((x) => x.id === id); if (!c) return false;
    for (const [k, v] of Object.entries(p)) {
      if (k === 'fx') c.fx = { ...(c.fx || {}), ...v };
      else if (k === 'inst') Object.assign(c.inst, v);
      else c[k] = v;
    }
    touched.add(id);
    return true;
  };
  let org = null;
  const skipped = [];
  for (const it of items) {
    if (!it.on) continue;
    if (it.organize) { org = it.organize; continue; }
    let ok = true;
    if (it.clip && it.patch) ok = patchClip(it.clip, it.patch) && ok;
    for (const x of it.extra || []) ok = patchClip(x.clip, x.patch) && ok;
    if (!ok) skipped.push(it);
    if (it.tlPatch) Object.assign(tl, it.tlPatch);
    if (it.envPatch?.masterOn && env.mastering) env.mastering.on = true;
  }
  if (org) { applyOrganize(tl, org); for (const l of org.lanes) for (const id of l.ids) touched.add(id); }
  env.touched = [...touched]; env.skipped = skipped; // para a tela confirmar o que mudou
  // guarda o que foi visto (aplicado ou deixado desmarcado) para não voltar na próxima revisão
  if (env.remember !== false) remember(tl, items.filter((it) => !skipped.includes(it)), prev);
  return touched.size;
}

// ---------------------------------------------------------------- IA online (opcional)
/** Pede à IA para dizer o que é cada bloco e dar dicas em linguagem simples. */
export function buildAiPrompt(tl, feats, roles, summary, names = new Map(), hint = '') {
  const lines = [];
  tl.clips.forEach((c, i) => {
    const f = feats.get(c.id); if (!f) return;
    const tr = tl.tracks.find((t) => t.id === c.track);
    const st = f.stereo ? f.stereo.reduce((m, g) => (g.best - g.c0 > m.d ? { d: g.best - g.c0, g } : m), { d: -9, g: null }).g : null;
    lines.push(`c${i}: estereo=${f.stereo ? `corr=${f.corr.toFixed(2)}${st ? ` atraso_lados=${st.lagMs.toFixed(1)}ms` : ''}` : 'mono'} nome="${(names.get(c.id) || '').replace(/"/g, "'")}" faixa="${(tr?.name || '').replace(/"/g, "'")}" tipo=${c.kind} inicio=${c.start.toFixed(1)}s dur=${clipDur(c).toFixed(1)}s volume=${(f.lufs + db((c.vol ?? 1) * (tr?.vol ?? 1))).toFixed(1)}LUFS tom_por_nota=${(f.voiced * 100).toFixed(0)}% ataques_por_s=${f.onsetRate.toFixed(1)} grave=${((f.bands.sub + f.bands.low) * 100).toFixed(0)}% agudo=${((f.bands.pres + f.bands.air) * 100).toFixed(0)}% papel_estimado=${roles.get(c.id)}`);
  });
  return `Você é um engenheiro de mixagem ajudando uma pessoa leiga que montou uma música no editor cortando pedaços de áudios (instrumentos, frases, canto). Abaixo estão os blocos da linha do tempo com medidas reais.
${lines.join('\n')}
Tom estimado: ${summary.key || 'desconhecido'}. Andamento: ${summary.bpm || 'sem batida clara'} BPM.
Papéis possíveis: voz, melodia, harmonia, baixo, ritmo, ambiente, efeito, mistura.
Responda SÓ com JSON neste formato:
{"papeis":{"c0":"voz"},"resumo":"2 frases simples sobre como está a mistura","dicas":["até 4 dicas curtas e práticas, em português simples, sem termos técnicos"],"acoes":[{"bloco":"c0","acao":"mono"}]}
Em "papeis" inclua só os blocos cujo papel estimado parece errado pelo nome ou pelas medidas.${hint ? `
A pessoa explicou o problema com as palavras dela: "${String(hint).replace(/"/g, "'").slice(0, 600)}"
Em "acoes", diga em quais blocos está o problema que ela contou e qual é, usando só: mono (soa ruim na TV/celular/mono), alto, baixo, graves, agudos, abafado, estalo, tempo, tom. O "resumo" deve responder ao que ela contou.` : '\nDeixe "acoes" vazio.'}`;
}
export function parseAi(text, tl) {
  const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const roles = new Map();
  for (const [k, v] of Object.entries(j.papeis || {})) { const i = +String(k).replace(/\D/g, ''); const c = tl.clips[i]; if (c && ROLES[v]) roles.set(c.id, v); }
  const ok = new Set(Object.keys(ACT_TXT));
  const acts = (Array.isArray(j.acoes) ? j.acoes : []).map((a) => ({ clip: tl.clips[+String(a?.bloco || '').replace(/\D/g, '')]?.id, act: String(a?.acao || '') })).filter((a) => a.clip && ok.has(a.act)).slice(0, 30);
  return { roles, acts, resumo: String(j.resumo || '').slice(0, 400), dicas: (Array.isArray(j.dicas) ? j.dicas : []).slice(0, 4).map((x) => String(x).slice(0, 220)) };
}

// ---------------------------------------------------------------- "ouvir como" (carro, TV, celular)
/** Monta a cadeia de simulação entre `inp` e `out` (Web Audio). Devolve os nós para desligar. */
export function monitorChain(ctx, kind, inp, out) {
  const nodes = [];
  const bq = (type, f, q, g = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; nodes.push(n); return n; };
  let chain = [];
  if (kind === 'carro') chain = [bq('lowshelf', 90, 0.7, 7), bq('peaking', 250, 1, 2.5), bq('highshelf', 7000, 0.7, -3)];
  else if (kind === 'tv') chain = [bq('highpass', 140, 0.8), bq('peaking', 2500, 1, 2), bq('lowpass', 10000, 0.7)];
  else if (kind === 'celular') chain = [bq('highpass', 380, 0.9), bq('peaking', 2200, 1, 4), bq('lowpass', 7500, 0.7)];
  if (!chain.length) { inp.connect(out); return nodes; }
  const mono = kind === 'tv' || kind === 'celular';
  let head = inp;
  if (mono) { const m = ctx.createGain(); m.channelCount = 1; m.channelCountMode = 'explicit'; m.channelInterpretation = 'speakers'; m.gain.value = 0.8; nodes.push(m); head.connect(m); head = m; }
  for (const n of chain) { head.connect(n); head = n; }
  head.connect(out);
  return nodes;
}
