// Brisa Lab Studio — mudar o tom e o timbre de uma voz gravada, no aparelho, sem IA.
// Técnica: PSOLA (sobreposição sincronizada com cada ciclo da voz).
//  1. acha a altura (f0) da voz a cada 10 ms (YIN) e marca cada pulso das cordas vocais;
//  2. recorta um "grão" de ~2 ciclos em volta de cada pulso e recoloca os grãos com outro espaçamento:
//     mais perto = voz mais aguda, mais longe = mais grave. O formato de cada grão (a "boca") não muda,
//     então a voz não fica com cara de esquilo nem de robô;
//  3. para o timbre, cada grão é encolhido/esticado sozinho (formantes sobem/descem sem mudar o tom);
//  4. trechos sem tom (s, f, x, respiração) passam quase intactos.
// A entonação natural (subidas, descidas, tremidinhas) é mantida; "Entonação" só aumenta ou diminui a variação.
import { biquadCoefs } from './dsp.js';

export const VOICE_DEF = { vPitch: 0, vForm: 0, vExpr: 1,
  vTune: 0, vSpeed: 0.5, vKey: 0, vScale: 'major' }; // v2.1: afinação automática (força, rapidez, tom e escala)
/** Escalas da afinação automática (notas permitidas a partir do tom). */
export const TUNE_SCALES = {
  major: { name: 'Maior', n: [0, 2, 4, 5, 7, 9, 11] }, minor: { name: 'Menor', n: [0, 2, 3, 5, 7, 8, 10] },
  penta: { name: 'Pentatônica maior', n: [0, 2, 4, 7, 9] }, minorPenta: { name: 'Pentatônica menor', n: [0, 3, 5, 7, 10] },
  harmMinor: { name: 'Menor harmônica', n: [0, 2, 3, 5, 7, 8, 11] }, chroma: { name: 'Todas as notas (cromática)', n: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

export const VOICE_CONTROLS = [
  { key: 'vPitch', label: 'Tom (mais grave ↔ mais agudo)', min: -12, max: 12, step: 0.5, fmt: 'st' },
  { key: 'vForm', label: 'Timbre (mais encorpado ↔ mais leve)', min: -6, max: 6, step: 0.25, fmt: 'st' },
  { key: 'vExpr', label: 'Entonação (monótona ↔ expressiva)', min: 0, max: 2, step: 0.05, fmt: 'pct' },
];

export const VOICE_PRESETS = {
  natural: { name: 'Voz original', fx: {} },
  grave: { name: '⬇️ Um pouco mais grave', fx: { vPitch: -2, vForm: -0.75 } },
  aguda: { name: '⬆️ Um pouco mais aguda', fx: { vPitch: 2, vForm: 0.75 } },
  narrador: { name: '🎙️ Narrador grave', fx: { vPitch: -3, vForm: -1.25, vExpr: 1.1 } },
  calma: { name: '🧘 Calma (meditação)', fx: { vPitch: -1, vForm: -0.5, vExpr: 0.65 } },
  masculina: { name: '👨 Mais masculina', fx: { vPitch: -5, vForm: -2.5 } },
  feminina: { name: '👩 Mais feminina', fx: { vPitch: 5, vForm: 2.5 } },
  jovem: { name: '🧒 Mais jovem', fx: { vPitch: 6, vForm: 3.5 } },
  madura: { name: '🧓 Mais madura', fx: { vPitch: -2, vForm: -1.5, vExpr: 0.85 } },
  timbre: { name: '🎭 Outra pessoa (mesmo tom)', fx: { vForm: -2 } },
  expressiva: { name: '💬 Mais expressiva', fx: { vExpr: 1.45 } },
};

export const voiceOn = (fx) => !!fx && ((fx.vPitch || 0) !== 0 || (fx.vForm || 0) !== 0 || (fx.vExpr ?? 1) !== 1 || (fx.vTune || 0) > 0);

// ---------- filtros sem atraso (ida e volta), para os pulsos ficarem no lugar certo
function biqRun(x, co) {
  const [b0, b1, b2, a1, a2] = co;
  const n = x.length, y = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) { const xi = x[i], v = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function lowpassZero(x, f, sr, order = 2) {
  const co = biquadCoefs('lp', f, 0.707, sr);
  let y = x;
  for (let k = 0; k < order; k++) { y = biqRun(y, co); y.reverse(); y = biqRun(y, co); y.reverse(); }
  return y;
}

// ---------- altura da voz (YIN) num sinal reduzido para ~8 kHz
export function trackF0(m, sr) {
  const D = Math.max(1, Math.round(sr / 8000)), sd = sr / D;
  // tira zumbido de tomada/vento (< 70 Hz) e o que passaria de ~3,4 kHz
  let lp = biqRun(m, biquadCoefs('hp', 70, 0.707, sr));
  if (D > 1) lp = lowpassZero(lp, sd * 0.42, sr, 1);
  const nd = Math.floor(m.length / D), x = new Float32Array(nd);
  for (let i = 0; i < nd; i++) x[i] = lp[i * D];
  const hop = Math.max(1, Math.round(sd * 0.01)), W = Math.round(sd * 0.03);
  const tMin = Math.max(2, Math.floor(sd / 900)), tMax = Math.ceil(sd / 65);
  const F = Math.max(1, Math.ceil(nd / hop));
  const f0 = new Float32Array(F), ap = new Float32Array(F).fill(1), en = new Float32Array(F);
  const d = new Float32Array(tMax + 2);
  for (let f = 0; f < F; f++) {
    const a = Math.min(Math.max(0, f * hop - (W >> 1)), Math.max(0, nd - W - tMax - 2));
    if (a + W + tMax + 1 > nd) continue;
    let e = 0;
    for (let j = 0; j < W; j++) e += x[a + j] * x[a + j];
    en[f] = Math.sqrt(e / W);
    if (e < 1e-9) continue;
    let cum = 0, best = -1;
    d[0] = 1;
    for (let t = 1; t <= tMax + 1; t++) {
      let s = 0;
      for (let j = 0; j < W; j++) { const df = x[a + j] - x[a + j + t]; s += df * df; }
      cum += s; d[t] = cum > 0 ? s * t / cum : 1;
    }
    for (let t = tMin; t <= tMax; t++) {
      if (d[t] < 0.15) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; best = t; break; }
    }
    if (best < 0) { let mv = 2; for (let t = tMin; t <= tMax; t++) if (d[t] < mv) { mv = d[t]; best = t; } }
    // erro de "meia altura": se 2× ou 3× o período é bem mais parecido, o período real é esse
    for (let k = 3; k >= 2; k--) {
      const c = Math.round(best * k);
      if (c + 1 > tMax) continue;
      let bc = c; for (let t = c - 2; t <= c + 2; t++) if (t > 0 && t <= tMax && d[t] < d[bc]) bc = t;
      if (d[bc] < 0.1 && d[bc] < d[best] * 0.5) { best = bc; break; }
    }
    const y0 = d[best - 1], y1 = d[best], y2 = d[best + 1];
    const den = y0 - 2 * y1 + y2;
    const tau = best + (Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, 0.5 * (y0 - y2) / den)) : 0);
    if (best >= tMax - 1) continue; // mais grave que voz (zumbido de tomada etc.)
    f0[f] = sd / tau; ap[f] = y1;
  }
  // o que é voz: periódico e não silêncio
  let emax = 0; for (let f = 0; f < F; f++) if (en[f] > emax) emax = en[f];
  const v = new Uint8Array(F);
  // piso de ruído (zumbido, chiado da sala): os 5% de quadros mais baixos
  const es = Array.from(en).filter((e) => e > 0).sort((a, b) => a - b);
  const nf = es.length ? es[Math.floor(es.length * 0.05)] : 0;
  const eMin = Math.max(emax * 0.01, nf * 2);
  for (let f = 0; f < F; f++) v[f] = f0[f] > 0 && ap[f] < 0.3 && en[f] > eMin ? 1 : 0;
  // corrige saltos de oitava (erro clássico) comparando com a vizinhança
  const lf = new Float32Array(F);
  for (let f = 0; f < F; f++) lf[f] = v[f] ? Math.log2(f0[f]) : NaN;
  const med = (arr) => { arr.sort((p, q) => p - q); return arr[arr.length >> 1]; };
  for (let f = 0; f < F; f++) {
    if (!v[f]) continue;
    const nb = [];
    for (let k = f - 6; k <= f + 6; k++) if (k >= 0 && k < F && v[k]) nb.push(lf[k]);
    if (nb.length < 5) continue;
    const md = med(nb), dv = lf[f] - md;
    if (Math.abs(dv) > 0.6) {
      if (Math.abs(dv - 1) < 0.35) lf[f] -= 1;
      else if (Math.abs(dv + 1) < 0.35) lf[f] += 1;
      else v[f] = 0;
    }
  }
  // suaviza (mediana de 3) sem apagar a entonação
  const sm = lf.slice();
  for (let f = 1; f < F - 1; f++) if (v[f - 1] && v[f] && v[f + 1]) sm[f] = med([lf[f - 1], lf[f], lf[f + 1]]);
  // trechos de voz curtos demais (< 40 ms) viram sem tom; buracos curtos (≤ 30 ms) são preenchidos
  for (let f = 0; f < F;) {
    if (!v[f]) { f++; continue; }
    let g = f; while (g < F && v[g]) g++;
    if (g - f < 4) for (let k = f; k < g; k++) v[k] = 0;
    f = g;
  }
  for (let f = 1; f < F;) {
    if (v[f] || !v[f - 1]) { f++; continue; }
    let g = f; while (g < F && !v[g]) g++;
    if (g < F && g - f <= 3 && Math.abs(sm[g] - sm[f - 1]) < 0.3) for (let k = f; k < g; k++) { v[k] = 1; sm[k] = sm[f - 1] + (sm[g] - sm[f - 1]) * (k - f + 1) / (g - f + 1); }
    f = g;
  }
  const out = new Float32Array(F);
  for (let f = 0; f < F; f++) out[f] = v[f] ? Math.pow(2, sm[f]) : 0;
  return { hop: hop * D, f0: out };
}

// ---------- marcas: um ponto por pulso da voz (ou a cada 5 ms onde não há tom)
function pitchMarks(m, sr, tr) {
  const n = m.length, Pu = Math.round(sr * 0.005);
  const lp = lowpassZero(m, 1000, sr, 1);
  const f0At = (p) => tr.f0[Math.min(tr.f0.length - 1, Math.max(0, Math.round(p / tr.hop)))];
  const marks = [];
  let t = 0, prevV = false, pol = 1;
  while (t < n) {
    const f = f0At(t);
    if (f > 0) {
      const P = sr / f;
      if (!prevV) { // começo de trecho com tom: escolhe a polaridade e acha o primeiro pulso
        let mx = -1, mn = 1, imx = t, imn = t;
        const end = Math.min(n, Math.round(t + P));
        for (let i = Math.round(t); i < end; i++) { if (lp[i] > mx) { mx = lp[i]; imx = i; } if (lp[i] < mn) { mn = lp[i]; imn = i; } }
        pol = mx >= -mn ? 1 : -1; t = pol > 0 ? imx : imn;
      } else { // segue o pulso, com folga pequena para não "pular"
        const a = Math.max(0, Math.round(t - 0.15 * P)), b = Math.min(n - 1, Math.round(t + 0.15 * P));
        let bv = -Infinity, bi = t;
        for (let i = a; i <= b; i++) { const vv = pol * lp[i]; if (vv > bv) { bv = vv; bi = i; } }
        t = bi;
      }
      marks.push({ p: t, P, f });
      t += P; prevV = true;
    } else {
      marks.push({ p: t, P: Pu, f: 0 });
      t += Pu; prevV = false;
    }
  }
  return marks;
}

function cubic(x, s) {
  const i = Math.floor(s), u = s - i;
  if (i < 1 || i + 2 >= x.length) return i >= 0 && i < x.length ? x[i] : 0;
  const y0 = x[i - 1], y1 = x[i], y2 = x[i + 1], y3 = x[i + 2];
  return y1 + 0.5 * u * (y2 - y0 + u * (2 * y0 - 5 * y1 + 4 * y2 - y3 + u * (3 * (y1 - y2) + y3 - y0)));
}

function rmsEnv(chs, n, fr, hop) {
  const F = Math.ceil(n / hop) + 1, out = new Float32Array(F);
  for (let f = 0; f < F; f++) {
    const a = Math.max(0, f * hop - (fr >> 1)), b = Math.min(n, a + fr);
    let s = 0, c = 0;
    for (const x of chs) for (let i = a; i < b; i++) { s += x[i] * x[i]; c++; }
    out[f] = c ? Math.sqrt(s / c) : 0;
  }
  return out;
}

/**
 * Afinação automática: para cada momento, quantos semitons faltam até a nota mais próxima da escala.
 * vSpeed 0 = corrige devagar (natural, mantém o vibrato); 1 = na hora (efeito "robotizado" de trap/pop).
 */
function tuneCurve(tr, fx, sr, amt) {
  const F = tr.f0.length, out = new Float32Array(F), allow = (TUNE_SCALES[fx.vScale] || TUNE_SCALES.major).n, key = ((+fx.vKey || 0) % 12 + 12) % 12;
  const dt = tr.hop / sr, sp = Math.max(0, Math.min(1, fx.vSpeed ?? 0.5)), tau = 0.22 * Math.pow(0.012, sp), k = sp >= 0.99 ? 1 : 1 - Math.exp(-dt / tau);
  let cur = 0, note = null, center = null;
  for (let f = 0; f < F; f++) {
    if (!(tr.f0[f] > 0)) { note = null; center = null; out[f] = cur; continue; }
    const m = 69 + 12 * Math.log2(tr.f0[f] / 440);
    // centro da nota (média curta): o vibrato gira em volta dele e não vira troca de nota
    center = center === null || Math.abs(m - center) > 0.9 ? m : center + (m - center) * 0.25;
    let best = null, bd = 99;
    for (let q = Math.floor(center) - 2; q <= Math.ceil(center) + 2; q++) { if (!allow.includes(((q - key) % 12 + 12) % 12)) continue; let d = Math.abs(q - center); if (q === note) d -= 0.15; if (d < bd) { bd = d; best = q; } }
    if (note === null || best !== note) { if (note === null) cur = (best - m) * amt * (sp >= 0.99 ? 1 : 0.5); note = best; }
    const want = (best - (sp > 0.8 ? m : center)) * amt;
    cur += (want - cur) * k; out[f] = cur;
  }
  return out;
}

/**
 * Muda tom/timbre/entonação. chs = [l, r] (Float32Array). Devolve novos arrays do mesmo tamanho.
 * fx.vPitch em semitons, fx.vForm em semitons (formantes), fx.vExpr: 1 = entonação original.
 */
export function voiceShift(chs, sr, fx) {
  const pitch = Math.max(-12, Math.min(12, +fx.vPitch || 0));
  const form = Math.max(-6, Math.min(6, +fx.vForm || 0));
  const expr = Math.max(0, Math.min(2, fx.vExpr ?? 1));
  const n = chs[0].length;
  const tune = Math.max(0, Math.min(1, +fx.vTune || 0));
  if (!n || (pitch === 0 && form === 0 && expr === 1 && !tune)) return chs.map((x) => x.slice());
  const pf = Math.pow(2, pitch / 12), ff = Math.pow(2, form / 12);
  const m = new Float32Array(n);
  for (const x of chs) for (let i = 0; i < n; i++) m[i] += x[i] / chs.length;
  const tr = trackF0(m, sr);
  // tom central da pessoa (para a entonação)
  const vs = []; for (const f of tr.f0) if (f > 0) vs.push(Math.log(f));
  vs.sort((a, b) => a - b);
  const center = vs.length ? Math.exp(vs[vs.length >> 1]) : 150;
  const target = (f) => Math.max(45, Math.min(1200, center * Math.pow(f / center, expr) * pf));
  const fixAt = tune ? tuneCurve(tr, fx, sr, tune) : null; // correção em semitons, quadro a quadro
  const marks = pitchMarks(m, sr, tr);
  // ao encolher grãos (timbre mais leve) tira antes o que viraria chiado
  const src = ff > 1.03 ? chs.map((x) => lowpassZero(x, Math.min(sr * 0.45, sr * 0.47 / ff), sr, 1)) : chs;
  const out = chs.map(() => new Float32Array(n));
  let ts = 0, k = 0;
  while (ts < n && marks.length) {
    while (k + 1 < marks.length && Math.abs(marks[k + 1].p - ts) <= Math.abs(marks[k].p - ts)) k++;
    const mk = marks[k];
    let Ps, Ha;
    if (mk.f > 0) {
      Ps = sr / (fixAt ? Math.max(45, Math.min(1400, target(mk.f) * Math.pow(2, fixAt[Math.min(fixAt.length - 1, Math.round(ts / tr.hop))] / 12))) : target(mk.f));
      Ha = Math.min(Math.max(Ps * ff, mk.P), 1.5 * mk.P);
    } else { Ps = mk.P; Ha = mk.P * ff; }
    const Ho = Ha / ff;
    const o0 = Math.max(0, Math.ceil(ts - Ho)), o1 = Math.min(n - 1, Math.floor(ts + Ho));
    for (let o = o0; o <= o1; o++) {
      const j = o - ts, w = 0.5 + 0.5 * Math.cos(Math.PI * j / Ho);
      const s = mk.p + j * ff;
      for (let c = 0; c < src.length; c++) out[c][o] += w * cubic(src[c], s);
    }
    ts += Math.max(8, Ps);
  }
  // volume igual ao original, trecho a trecho (grãos mais juntos somam mais)
  const fr = Math.round(sr * 0.03), hop = Math.round(sr * 0.01);
  const ei = rmsEnv(chs, n, fr, hop), eo = rmsEnv(out, n, fr, hop);
  let emax = 0; for (const e of ei) if (e > emax) emax = e;
  const floor = emax * 0.003 + 1e-6;
  const g = new Float32Array(ei.length);
  for (let f = 0; f < g.length; f++) g[f] = Math.max(0.25, Math.min(4, (ei[f] + floor) / (eo[f] + floor)));
  const gs = g.slice();
  for (let f = 0; f < g.length; f++) { let s = 0, c = 0; for (let q = f - 2; q <= f + 2; q++) if (q >= 0 && q < g.length) { s += g[q]; c++; } gs[f] = s / c; }
  for (let i = 0; i < n; i++) {
    const p = i / hop, f = Math.floor(p), u = p - f;
    const gg = gs[Math.min(f, gs.length - 1)] * (1 - u) + gs[Math.min(f + 1, gs.length - 1)] * u;
    for (const x of out) x[i] *= gg;
  }
  return out;
}
