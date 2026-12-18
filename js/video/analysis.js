// Análise de áudio offline e circular: uma tabela por quadro de vídeo.
// A prévia e o MP4 usam a mesma tabela, então o que você vê é o que exporta,
// e o último quadro do loop emenda com o primeiro.

const BANDS = 64;
const WAVE = 256;
const FFT_N = 2048;

function fftMag(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

export function analyze([l, r], sr, fps) {
  const n = l.length;
  const L = n / sr;
  const frames = Math.max(1, Math.round(L * fps));
  const bands = new Float32Array(frames * BANDS);
  const wave = new Float32Array(frames * WAVE);
  const level = new Float32Array(frames);
  const bass = new Float32Array(frames);
  const hann = new Float32Array(FFT_N);
  for (let i = 0; i < FFT_N; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FFT_N - 1));
  // limites das bandas (log 30 Hz – 16 kHz)
  const edges = [];
  for (let b = 0; b <= BANDS; b++) edges.push(Math.max(1, Math.round(30 * Math.pow(16000 / 30, b / BANDS) * FFT_N / sr)));
  const re = new Float32Array(FFT_N), im = new Float32Array(FFT_N);
  const bassBin = Math.round(150 * FFT_N / sr);
  for (let f = 0; f < frames; f++) {
    const center = Math.round((f / frames) * n);
    let sum = 0;
    for (let i = 0; i < FFT_N; i++) {
      const idx = (((center - FFT_N / 2 + i) % n) + n) % n;
      const v = (l[idx] + r[idx]) * 0.5;
      re[i] = v * hann[i]; im[i] = 0; sum += v * v;
    }
    level[f] = Math.sqrt(sum / FFT_N);
    for (let w = 0; w < WAVE; w++) {
      const idx = (((center - WAVE * 2 + w * 4) % n) + n) % n;
      wave[f * WAVE + w] = (l[idx] + r[idx]) * 0.5;
    }
    fftMag(re, im);
    let bs = 0;
    for (let k = 1; k <= bassBin; k++) bs += re[k] * re[k] + im[k] * im[k];
    bass[f] = Math.sqrt(bs / bassBin);
    for (let b = 0; b < BANDS; b++) {
      const a = edges[b], z = Math.max(a + 1, edges[b + 1]);
      let m = 0;
      for (let k = a; k < z && k < FFT_N / 2; k++) m = Math.max(m, Math.hypot(re[k], im[k]));
      const dbv = 20 * Math.log10(m / (FFT_N / 4) + 1e-9);
      // inclinação leve para agudos aparecerem
      const tilt = (b / BANDS) * 12;
      bands[f * BANDS + b] = Math.max(0, Math.min(1, (dbv + tilt + 72) / 60));
    }
  }
  // normalizações
  const norm = (arr) => { let m = 0; for (const v of arr) m = Math.max(m, v); if (m > 0) for (let i = 0; i < arr.length; i++) arr[i] /= m; };
  norm(level); norm(bass);
  let wm = 0; for (const v of wave) wm = Math.max(wm, Math.abs(v));
  if (wm > 0) for (let i = 0; i < wave.length; i++) wave[i] /= wm;
  // suavização circular (subida rápida, descida lenta), 2 voltas para fechar o círculo
  const smooth = (arr, stride, decay) => {
    const out = new Float32Array(arr.length);
    for (let s = 0; s < stride; s++) {
      let v = 0;
      for (let pass = 0; pass < 2; pass++) {
        for (let f = 0; f < frames; f++) {
          const x = arr[f * stride + s];
          v = x > v ? v + (x - v) * 0.6 : v * decay + x * (1 - decay);
          if (pass) out[f * stride + s] = v;
        }
      }
    }
    return out;
  };
  const dec = Math.pow(0.5, 30 / fps / 4); // meia-vida ~4 quadros a 30 fps
  const sb = smooth(bands, BANDS, dec);
  const peaks = new Float32Array(bands.length);
  // picos que caem devagar (estilo media player clássico)
  for (let b = 0; b < BANDS; b++) {
    let p = 0, hold = 0;
    for (let pass = 0; pass < 2; pass++) for (let f = 0; f < frames; f++) {
      const x = sb[f * BANDS + b];
      if (x >= p) { p = x; hold = Math.round(fps * 0.25); } else if (hold > 0) hold--; else p = Math.max(x, p - 0.9 / fps);
      if (pass) peaks[f * BANDS + b] = p;
    }
  }
  // v1.77: forma de onda e picos guardados em 8 bits (¼ da memória): 1 h a 30 qps cai de ~140 MB para ~55 MB.
  // A diferença (1/255) não aparece nos visualizadores. frameAt devolve números normais (0–1 / −1–1).
  // As bandas continuam em Float32 (outros efeitos leem a tabela inteira direto).
  const q8 = (arr) => { const o = new Uint8Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = Math.round(Math.max(0, Math.min(1, arr[i])) * 255); return o; };
  const w8 = new Int8Array(wave.length); for (let i = 0; i < wave.length; i++) w8[i] = Math.round(Math.max(-1, Math.min(1, wave[i])) * 127);
  return {
    frames, fps, L, BANDS, WAVE,
    bands: sb, peaks: q8(peaks), wave: w8, level: smooth(level, 1, dec), bass: smooth(bass, 1, Math.pow(0.5, 30 / fps / 3)),
  };
}
const toF = (src, a, n, k) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = src[a + i] * k; return o; };

/** Dados do quadro para o tempo t (segundos, já dentro do loop). */
export function frameAt(an, t) {
  const f = ((Math.floor((t / an.L) * an.frames) % an.frames) + an.frames) % an.frames;
  return {
    f, an,
    bands: an.bands instanceof Float32Array ? an.bands.subarray(f * an.BANDS, (f + 1) * an.BANDS) : toF(an.bands, f * an.BANDS, an.BANDS, 1 / 255),
    peaks: an.peaks instanceof Float32Array ? an.peaks.subarray(f * an.BANDS, (f + 1) * an.BANDS) : toF(an.peaks, f * an.BANDS, an.BANDS, 1 / 255),
    wave: an.wave instanceof Float32Array ? an.wave.subarray(f * an.WAVE, (f + 1) * an.WAVE) : toF(an.wave, f * an.WAVE, an.WAVE, 1 / 127),
    level: an.level[f], bass: an.bass[f],
  };
}
