// Brisa Lab Studio — esticar/encurtar um áudio sem mudar o tom, e mudar o tom sem mudar a duração (v2.1).
// Roda no worker. Três jeitos:
//  musica: vocoder de fase com travamento nos picos (acordes, voz com banda, instrumentos longos);
//  ritmo: WSOLA, que recorta e emenda pedaços parecidos (bateria e percussão: ataques secos);
//  disco: como girar o disco mais rápido (o tom muda junto).
import { biquadCoefs } from './dsp.js';

export const WARP_MODES = [
  { v: 'musica', t: '🎹 Música, voz, instrumentos' },
  { v: 'ritmo', t: '🥁 Batida e percussão' },
  { v: 'disco', t: '💿 Disco (o tom muda junto)' },
];
export const warpOn = (w) => !!w && (Math.abs((w.r || 1) - 1) > 1e-4 || Math.abs(w.st || 0) > 1e-3);

/** FFT complexa no lugar (tamanho potência de 2). */
export function makeFFT(N) {
  const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), rev = new Uint32Array(N), bits = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  return (re, im, inv = false) => {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= N; s <<= 1) {
      const h = s >> 1, st = N / s;
      for (let i = 0; i < N; i += s) for (let k = 0, q = 0; k < h; k++, q += st) {
        const c = cos[q], d = inv ? sin[q] : -sin[q], a = i + k, b = a + h;
        const x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
    if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
  };
}
export const hann = (N) => Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));

/** Vocoder de fase: devolve [l, r] com outN amostras. */
function vocoder(l, r, outN, sr) {
  const n = l.length, N = sr > 60000 ? 8192 : 4096, H = N / 4, K = N / 2 + 1, ratio = n / outN;
  const fft = makeFFT(N), w = hann(N);
  const oL = new Float32Array(outN + N), oR = new Float32Array(outN + N), norm = new Float32Array(outN + N);
  const re = new Float64Array(N), im = new Float64Array(N), re2 = new Float64Array(N), im2 = new Float64Array(N);
  const aL = [new Float64Array(K), new Float64Array(K)], aR = [new Float64Array(K), new Float64Array(K)];
  const mag = new Float64Array(K), old = new Float64Array(K), rc = new Float64Array(K).fill(1), rs = new Float64Array(K);
  const pcr = [new Float64Array(K), new Float64Array(K)], pci = [new Float64Array(K), new Float64Array(K)]; // o quadro anterior como saiu (L e R)
  const load = (p, a, b) => { p = Math.round(p); for (let i = 0; i < N; i++) { const j = p + i; const q = j >= 0 && j < n ? w[i] : 0; a[i] = q ? l[j] * q : 0; b[i] = q ? r[j] * q : 0; } fft(a, b); };
  const peaks = new Int32Array(K);
  let first = true;
  for (let t = -N / 2; t < outN; t += H) {
    const ta = t * ratio + (ratio - 1) * N / 2; // centro do quadro alinhado
    load(ta, re, im); load(ta - H, re2, im2);
    let flux = 0, sum = 0;
    for (let k = 0; k < K; k++) {
      const m = (N - k) % N;
      // separa L e R do pacote L + iR
      aL[0][k] = (re[k] + re[m]) / 2; aL[1][k] = (im[k] - im[m]) / 2; aR[0][k] = (im[k] + im[m]) / 2; aR[1][k] = (re[m] - re[k]) / 2;
      const e = Math.sqrt(aL[0][k] ** 2 + aL[1][k] ** 2 + aR[0][k] ** 2 + aR[1][k] ** 2);
      mag[k] = e; if (e > old[k]) flux += e - old[k]; sum += e; old[k] = e;
    }
    const attack = first || (sum > 1e-3 && flux > sum * 0.62);
    if (attack) { rc.fill(1); rs.fill(0); }
    else {
      let np = 0;
      for (let k = 2; k < K - 2; k++) if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1] && mag[k] > mag[k - 2] && mag[k] >= mag[k + 2]) peaks[np++] = k;
      if (!np) peaks[np++] = 1;
      for (let q = 0; q < np; q++) {
        const k = peaks[q], m = (N - k) % N;
        // referência: o canal mais forte neste pico
        const L1 = aL[0][k], L2 = aL[1][k], R1 = aR[0][k], R2 = aR[1][k], useL = L1 * L1 + L2 * L2 >= R1 * R1 + R2 * R2;
        const xr = useL ? L1 : R1, xi = useL ? L2 : R2;
        const yr = useL ? (re2[k] + re2[m]) / 2 : (im2[k] + im2[m]) / 2, yi = useL ? (im2[k] - im2[m]) / 2 : (re2[m] - re2[k]) / 2;
        // giro = fase de saída anterior − fase do quadro H antes (as duas no mesmo canal de referência)
        const ref = useL ? 0 : 1;
        const or = pcr[ref][k], oi = pci[ref][k];
        let a = or * yr + oi * yi, b = oi * yr - or * yi; const g = Math.hypot(a, b);
        if (g > 1e-12) { a /= g; b /= g; } else { a = rc[k]; b = rs[k]; }
        const lo = q ? (peaks[q - 1] + k + 1) >> 1 : 0, hi = q < np - 1 ? (k + peaks[q + 1] + 1) >> 1 : K;
        for (let j = lo; j < hi; j++) { rc[j] = a; rs[j] = b; }
      }
    }
    // aplica o giro (o mesmo nos dois lados: o estéreo não muda) e remonta
    for (let k = 0; k < K; k++) {
      const c = rc[k], s = rs[k];
      const lr = aL[0][k] * c - aL[1][k] * s, li = aL[0][k] * s + aL[1][k] * c, rr = aR[0][k] * c - aR[1][k] * s, ri = aR[0][k] * s + aR[1][k] * c;
      pcr[0][k] = lr; pci[0][k] = li; pcr[1][k] = rr; pci[1][k] = ri;
      re[k] = lr - ri; im[k] = li + rr;
      if (k && k < N / 2) { re[N - k] = lr + ri; im[N - k] = rr - li; }
    }
    fft(re, im, true);
    for (let i = 0; i < N; i++) { const j = t + i; if (j < 0) continue; if (j >= outN) break; oL[j] += re[i] * w[i]; oR[j] += im[i] * w[i]; norm[j] += w[i] * w[i]; }
    first = false;
  }
  for (let i = 0; i < outN; i++) { const q = norm[i] > 0.05 ? norm[i] : 0.05; oL[i] /= q; oR[i] /= q; }
  return [oL.slice(0, outN), oR.slice(0, outN)];
}

/** WSOLA: pedaços de ~40 ms emendados onde a onda é mais parecida. */
function wsola(l, r, outN, sr) {
  const n = l.length, W = Math.round(sr * 0.04) & ~1, H = W / 2, S = Math.round(sr * 0.012), ratio = n / outN;
  const oL = new Float32Array(outN + W), oR = new Float32Array(outN + W), w = hann(W);
  const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = l[i] + r[i];
  let prev = 0;
  for (let t = 0, first = true; t < outN; t += H) {
    const want = Math.round(t * ratio); let best = want;
    if (!first) {
      const nat = prev + H; // continuação natural do pedaço anterior
      let bs = -Infinity;
      const score = (p, st) => { let c = 0, e = 1e-9; for (let i = 0; i < W; i += st) { const a = m[p + i] || 0, b = m[nat + i] || 0; c += a * b; e += a * a; } return c / Math.sqrt(e); };
      for (let p = Math.max(0, want - S); p <= want + S; p += 4) { const v = score(p, 8); if (v > bs) { bs = v; best = p; } }
      bs = -Infinity; const c0 = best; for (let p = Math.max(0, c0 - 4); p <= c0 + 4; p++) { const v = score(p, 3); if (v > bs) { bs = v; best = p; } }
    }
    for (let i = 0; i < W; i++) { const j = best + i, g = first && i < H ? 1 : w[i]; if (j < n) { oL[t + i] += l[j] * g; oR[t + i] += r[j] * g; } }
    prev = best; first = false;
  }
  return [oL.slice(0, outN), oR.slice(0, outN)];
}

/** Muda o tamanho por interpolação (o tom acompanha). */
function resample(x, outN, sr) {
  const n = x.length, k = n / outN;
  if (k > 1.02) { // vai subir o tom: tira antes o que viraria chiado
    const f = Math.min(sr * 0.45, sr * 0.47 / k), y = Float32Array.from(x);
    for (const q of [0.54, 1.31]) { const [b0, b1, b2, a1, a2] = biquadCoefs('lp', f, q, sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = y[i], z = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = z; y[i] = z; } }
    x = y;
  }
  const o = new Float32Array(outN), g = (i) => (i >= 0 && i < n ? x[i] : 0);
  for (let i = 0; i < outN; i++) {
    const p = i * k, j = Math.floor(p), f = p - j, y0 = g(j - 1), y1 = g(j), y2 = g(j + 1), y3 = g(j + 2);
    o[i] = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
  }
  return o;
}

/** w = { r: velocidade (1,2 = 20% mais rápido), st: semitons, m: modo }. */
export function applyWarp(l, r, w, sr) {
  const rate = Math.max(0.25, Math.min(4, w.r || 1)), st = Math.max(-24, Math.min(24, w.st || 0)), n = l.length;
  const outN = Math.max(1, Math.round(n / rate)), p = Math.pow(2, st / 12);
  if (w.m === 'disco') { // tom segue a velocidade; "tom" extra entra como em música
    let a = resample(l, outN, sr), b = resample(r, outN, sr);
    if (Math.abs(st) > 1e-3) [a, b] = applyWarp(a, b, { r: 1, st, m: 'musica' }, sr);
    return [a, b];
  }
  const mid = Math.max(1, Math.round(outN * p)); // estica para o tamanho que, ao mudar o tom, volta para o pedido
  let a = l, b = r;
  if (Math.abs(mid / n - 1) > 1e-4) [a, b] = w.m === 'ritmo' ? wsola(l, r, mid, sr) : vocoder(l, r, mid, sr);
  if (mid !== outN) { a = resample(a, outN, sr); b = resample(b, outN, sr); }
  return [a === l ? l.slice() : a, b === r ? r.slice() : b];
}

// ---------- tirar ruído de fundo (chiado, ar-condicionado, zumbido): porta espectral
/** amt 0..1. O "retrato" do ruído são os momentos mais silenciosos do próprio áudio, faixa por faixa. */
export function denoise(l, r, amt, sr) {
  const n = l.length, N = 2048, H = 512, K = N / 2 + 1, fft = makeFFT(N), w = hann(N);
  if (amt <= 0 || n < N * 2) return [l, r];
  const re = new Float64Array(N), im = new Float64Array(N), F = Math.ceil((n + N) / H);
  const load = (t) => { for (let i = 0; i < N; i++) { const j = t + i, q = j >= 0 && j < n ? w[i] : 0; re[i] = q ? l[j] * q : 0; im[i] = q ? r[j] * q : 0; } fft(re, im); };
  const pw = (k) => { const m = (N - k) % N; return (re[k] ** 2 + im[k] ** 2 + re[m] ** 2 + im[m] ** 2) / 2; };
  // 1) piso de ruído por frequência: 12% dos quadros mais baixos (sem contar silêncio digital)
  const every = Math.max(1, Math.floor(F / 900)), S = Array.from({ length: K }, () => []);
  for (let f = 4; f < F - 4; f += every) { load(f * H - N / 2); let e = 0; const row = new Float64Array(K); for (let k = 0; k < K; k++) { row[k] = pw(k); e += row[k]; } if (e > 1e-9) for (let k = 0; k < K; k++) S[k].push(row[k]); }
  if (!S[1].length) return [l, r];
  const fl = new Float64Array(K);
  for (let k = 0; k < K; k++) { const a = Float64Array.from(S[k]).sort(); fl[k] = a[Math.floor(a.length * 0.12)] * 2.2; }
  // 2) abaixa cada faixa que está perto do piso
  const oL = new Float32Array(n), oR = new Float32Array(n), g = new Float64Array(K).fill(1), raw = new Float64Array(K);
  const over = 1.5 + amt * 3.5, floor = Math.pow(10, -(6 + amt * 26) / 20), rel = 0.72;
  for (let f = 0; f < F; f++) {
    const t = f * H - N / 2; load(t);
    for (let k = 0; k < K; k++) { const p = pw(k) + 1e-20; raw[k] = Math.max(floor, 1 - Math.min(1, over * fl[k] / p)); }
    for (let k = 0; k < K; k++) { const s = (raw[Math.max(0, k - 1)] + 2 * raw[k] + raw[Math.min(K - 1, k + 1)]) / 4; g[k] = s > g[k] ? s * 0.8 + g[k] * 0.2 : g[k] * rel + s * (1 - rel); }
    for (let k = 0; k < K; k++) { re[k] *= g[k]; im[k] *= g[k]; if (k && k < N / 2) { re[N - k] *= g[k]; im[N - k] *= g[k]; } }
    fft(re, im, true);
    for (let i = 0; i < N; i++) { const j = t + i; if (j < 0) continue; if (j >= n) break; oL[j] += re[i] * w[i] / 1.5; oR[j] += im[i] * w[i] / 1.5; }
  }
  return [oL, oR];
}

// ---------- achar os ataques (para fatiar uma batida) e o andamento
/** Lista de ataques em segundos. sens 0..1 (mais = acha também os fracos). */
export function findOnsets(l, r, sr, sens = 0.5) {
  const N = 1024, H = 256, n = l.length, F = Math.floor((n - N) / H), K = N / 2, fft = makeFFT(N), w = hann(N);
  if (F < 4) return [0];
  // energia em 20 faixas de frequência (menos sensível ao chiado que cada linha do espectro)
  const B = 20, ed = Array.from({ length: B + 1 }, (_, i) => Math.round(1 + (K - 1) * (Math.exp(4.2 * i / B) - 1) / (Math.exp(4.2) - 1)));
  for (let i = 1; i <= B; i++) ed[i] = Math.max(ed[i], ed[i - 1] + 1);
  const re = new Float64Array(N), im = new Float64Array(N), E = new Float32Array(F * B), fx = new Float32Array(F); let top = 1e-9;
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < N; i++) { re[i] = (l[f * H + i] + r[f * H + i]) * w[i]; im[i] = 0; }
    fft(re, im);
    for (let b = 0; b < B; b++) { let s = 0; const z = Math.min(K, ed[b + 1]); for (let k = ed[b]; k < z; k++) s += re[k] * re[k] + im[k] * im[k]; s = Math.sqrt(s / Math.max(1, z - ed[b])); E[f * B + b] = s; if (s > top) top = s; }
  }
  for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) E[f * B + b] = Math.log1p(200 * E[f * B + b] / top);
  for (let f = 2; f < F; f++) { let s = 0; for (let b = 0; b < B; b++) { const d = E[f * B + b] - Math.max(E[(f - 1) * B + b], E[(f - 2) * B + b]) ; if (d > 0.08) s += d; } fx[f] = s / B; }
  let mx = 0; for (const v of fx) if (v > mx) mx = v;
  const out = [], R = 24, thr = 0.32 - sens * 0.26, gap = Math.round(0.06 * sr / H), W = 7;
  const isTop = (f) => { for (let k = Math.max(0, f - W); k <= Math.min(F - 1, f + W); k++) if (fx[k] > fx[f]) return false; return true; };
  let last = -1e9;
  for (let f = 1; f < F - 1; f++) {
    if (f - last < gap || !isTop(f)) continue;
    let s = 0, c = 0; for (let k = Math.max(0, f - R); k < Math.min(F, f + R); k++) { s += fx[k]; c++; }
    if (fx[f] > s / c * (2.3 - sens * 0.9) && fx[f] > mx * thr) {
      // volta até o começo da subida, para não cortar o ataque
      const c0 = f * H + N / 2; let e = 0; for (let i = c0; i < Math.min(n, c0 + 480); i++) e = Math.max(e, Math.abs(l[i]) + Math.abs(r[i]));
      let p = c0; const lo = Math.max(0, c0 - 900); for (let i = lo; i < c0 + 240 && i < n; i++) if (Math.abs(l[i]) + Math.abs(r[i]) > e * 0.25) { p = i; break; }
      out.push(Math.max(0, p - Math.round(sr * 0.002)) / sr); last = f;
    }
  }
  if (!out.length || out[0] > 0.04) out.unshift(0); else out[0] = 0;
  return out;
}
/** Andamento provável (BPM) pelos ataques; hint puxa para o andamento do projeto quando há dúvida (dobro/metade). */
export function findBpm(l, r, sr, hint = 0) {
  const H = 512, n = Math.min(l.length, sr * 90), F = Math.floor(n / H) - 1; if (F < 200) return 0;
  const e = new Float32Array(F); let p1 = 0, h = 0;
  for (let f = 0; f < F; f++) { let s = 0; for (let i = 0; i < H; i++) { const x = l[f * H + i] + r[f * H + i]; s += Math.abs(x - h); h = x; } const v = Math.log1p(40 * s / H); e[f] = Math.max(0, v - p1); p1 = v; }
  const fr = sr / H, ac = (lag) => { const a = Math.floor(lag), u = lag - a; let s = 0; for (let f = 0; f + a + 1 < F; f++) s += e[f] * (e[f + a] * (1 - u) + e[f + a + 1] * u); return s / (F - a); };
  let best = 0, bs = 0; const val = (b) => { const L = fr * 60 / b; return ac(L) + 0.5 * ac(L * 2) + 0.25 * ac(L * 4); };
  for (let b = 60; b <= 190; b += 0.5) { const v = val(b) * Math.exp(-0.5 * (Math.log2(b / (hint || 110)) / 0.9) ** 2); if (v > bs) { bs = v; best = b; } }
  // ajuste fino: em intervalos longos (várias batidas) um erro pequeno de BPM aparece muito
  const c = best; bs = -1;
  for (let b = c - 0.6; b <= c + 0.6; b += 0.02) { const L = fr * 60 / b; let v = 0; for (const k of [4, 8, 16]) if (L * k < F * 0.7) v += ac(L * k); if (v > bs) { bs = v; best = b; } }
  return Math.round(best * 10) / 10;
}
