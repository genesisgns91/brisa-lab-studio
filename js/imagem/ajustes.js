// Brisa Lab Studio — ajustes de foto e efeitos de imagem (v2.0), feitos por código, sem biblioteca.
// Cada ajuste é uma peça separada com a própria intensidade (nada de pacotes prontos): a imagem original nunca é
// alterada, o resultado é recalculado a partir dela. Usado na imagem de fundo, em cada camada e na arte inteira.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const S = (key, label, min = -1, max = 1, step = 0.01) => ({ key, label, min, max, step });
const P = (key, label) => S(key, label, 0, 1);

/** Controles por grupo. O painel é montado a partir desta lista. */
export const ADJ_GROUPS = [
  { id: 'luz', t: '☀️ Luz', c: [S('exp', 'Exposição'), S('bright', 'Brilho'), S('contrast', 'Contraste'), S('hi', 'Áreas claras'), S('sh', 'Áreas escuras'), S('wh', 'Brancos'), S('bl', 'Pretos')] },
  { id: 'cor', t: '🎨 Cor', c: [S('sat', 'Saturação'), S('vib', 'Vibração (só cores fracas)'), S('warm', 'Temperatura (fria ↔ quente)'), S('tint', 'Matiz (verde ↔ magenta)'), S('hue', 'Girar todas as cores', -180, 180, 1)] },
  { id: 'detalhe', t: '🔍 Nitidez e detalhe', c: [P('sharp', 'Nitidez'), S('clar', 'Clareza (relevo dos detalhes)'), P('smooth', 'Suavizar (tira ruído e alisa a pele)'), P('grain', 'Grão de filme')] },
  { id: 'niveis', t: '📊 Níveis', c: [S('lvB', 'Ponto preto', 0, 0.6), S('lvG', 'Meios-tons (gama)', -1, 1), S('lvW', 'Ponto branco', 0, 0.6), P('lift', 'Pretos lavados')] },
];
/** Oito famílias de cor (mudar só o vermelho, só o azul…). */
export const HSL_BANDS = [['r', 'Vermelhos', 0, '#ff5a5a'], ['o', 'Laranjas', 30, '#ff9a3c'], ['y', 'Amarelos', 58, '#ffe14d'], ['g', 'Verdes', 120, '#4ecb5e'], ['c', 'Cianos', 180, '#3fd0d6'], ['b', 'Azuis', 225, '#4b7bff'], ['p', 'Roxos', 272, '#9a5cff'], ['m', 'Rosas', 320, '#ff5cc0']];
/** Efeitos: um toque liga com um valor inicial, os controles regulam. */
export const IMG_FX = [
  { id: 'pb', t: 'Preto e branco', ic: '⚫', on: { pb: 1 }, c: [P('pb', 'Intensidade')] },
  { id: 'sepia', t: 'Sépia', ic: '📜', on: { sepia: 0.8 }, c: [P('sepia', 'Intensidade')] },
  { id: 'duo', t: 'Duas cores', ic: '🌓', on: { duo: 1 }, c: [P('duo', 'Intensidade'), { key: 'duoA', label: 'Cor das sombras', type: 'color', def: '#1b1464' }, { key: 'duoB', label: 'Cor das luzes', type: 'color', def: '#ffd166' }] },
  { id: 'split', t: 'Tons nas sombras e luzes', ic: '🎭', on: { splitS: 0.35, splitH: 0.35 }, c: [P('splitS', 'Cor nas sombras'), { key: 'splitSC', label: 'Qual cor (sombras)', type: 'color', def: '#0b5c7a' }, P('splitH', 'Cor nas luzes'), { key: 'splitHC', label: 'Qual cor (luzes)', type: 'color', def: '#ffb066' }] },
  { id: 'fblur', t: 'Desfoque', ic: '🫧', on: { fblur: 0.25 }, c: [P('fblur', 'Quanto desfoca')] },
  { id: 'mblur', t: 'Desfoque de movimento', ic: '💨', on: { mblur: 0.35 }, c: [P('mblur', 'Força'), S('mAng', 'Direção', 0, 180, 1)] },
  { id: 'zblur', t: 'Desfoque de zoom', ic: '🌀', on: { zblur: 0.35 }, c: [P('zblur', 'Força'), S('zx', 'Centro ↔', 0, 1), S('zy', 'Centro ↕', 0, 1)] },
  { id: 'tilt', t: 'Foco numa faixa (miniatura)', ic: '🏙', on: { tilt: 0.5 }, c: [P('tilt', 'Desfoque fora do foco'), S('tiltY', 'Altura do foco', 0, 1), S('tiltH', 'Largura do foco', 0.02, 0.8), S('tiltA', 'Inclinação do foco', -90, 90, 1)] },
  { id: 'bloom', t: 'Luz que transborda', ic: '✨', on: { bloom: 0.5 }, c: [P('bloom', 'Força')] },
  { id: 'vig', t: 'Cantos escuros', ic: '🔘', on: { vig: 0.5 }, c: [P('vig', 'Força'), { key: 'vigC', label: 'Cor dos cantos', type: 'color', def: '#000000' }] },
  { id: 'feather', t: 'Bordas que somem', ic: '🌫', on: { feather: 0.3 }, c: [P('feather', 'Quanto some')] },
  { id: 'pixel', t: 'Pixelado', ic: '👾', on: { pixel: 0.3 }, c: [P('pixel', 'Tamanho do quadradinho')] },
  { id: 'half', t: 'Retícula (gibi)', ic: '🗞', on: { half: 0.35 }, c: [P('half', 'Tamanho do ponto'), P('halfMix', 'Misturar com a foto')] },
  { id: 'poster', t: 'Poucas cores (pôster)', ic: '🖼', on: { poster: 0.6 }, c: [P('poster', 'Quanto reduz')] },
  { id: 'thr', t: 'Só preto e branco puro', ic: '◩', on: { thr: 0.5 }, c: [P('thr', 'Onde corta')] },
  { id: 'sketch', t: 'Desenho a lápis', ic: '✏️', on: { sketch: 1 }, c: [P('sketch', 'Intensidade')] },
  { id: 'oil', t: 'Pintura a óleo', ic: '🎨', on: { oil: 0.5 }, c: [P('oil', 'Tamanho da pincelada')] },
  { id: 'emb', t: 'Relevo', ic: '🪙', on: { emb: 0.7 }, c: [P('emb', 'Intensidade')] },
  { id: 'rgb', t: 'Cores separadas (3D)', ic: '🔴', on: { rgb: 0.35 }, c: [P('rgb', 'Distância'), S('rgbA', 'Direção', 0, 180, 1)] },
  { id: 'glitch', t: 'Falha digital', ic: '📺', on: { glitch: 0.4 }, c: [P('glitch', 'Força'), S('glitchS', 'Variação', 1, 40, 1)] },
  { id: 'scan', t: 'Linhas de TV', ic: '📼', on: { scan: 0.4 }, c: [P('scan', 'Força')] },
  { id: 'inv', t: 'Negativo', ic: '🎞', on: { inv: 1 }, c: [P('inv', 'Intensidade')] },
];
const DEF = { mAng: 0, zx: 0.5, zy: 0.5, tiltY: 0.5, tiltH: 0.25, tiltA: 0, halfMix: 0, rgbA: 0, glitchS: 7, duoA: '#1b1464', duoB: '#ffd166', splitSC: '#0b5c7a', splitHC: '#ffb066', vigC: '#000000' };
export const adjDefault = (key) => DEF[key] ?? 0;
const isParam = (k) => k in DEF;
/** Há algum ajuste ligado? */
export function hasAdj(a) {
  if (!a) return false;
  for (const k in a) {
    if (isParam(k)) continue;
    const v = a[k];
    if (k === 'hsl') { if (v && Object.values(v).some((x) => x?.some((n) => n))) return true; }
    else if (k === 'curve') { if (v && Object.values(v).some((p) => p?.length && !isLinear(p))) return true; }
    else if (v) return true;
  }
  return false;
}
const isLinear = (p) => p.every(([x, y]) => Math.abs(x - y) < 0.004) && p[0][0] < 0.004 && p[p.length - 1][0] > 0.996;

// ------------------------------------------------------------------ ferramentas de tela
export function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
export const srcW = (i) => i.naturalWidth || i.videoWidth || i.width;
export const srcH = (i) => i.naturalHeight || i.videoHeight || i.height;
export function copyOf(src, w = srcW(src), h = srcH(src)) { const c = mk(w, h); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c; }
const rgbOf = (hex) => { const n = parseInt(String(hex || '#000').replace('#', '').slice(0, 6), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };

/** Desfoque rápido (3 passadas de caixa ≈ gaussiano) em um ImageData, com as cores pesadas pela transparência. */
export function blurData(d, w, h, r) {
  r = Math.round(r); if (r < 1) return d;
  const n = w * h, px = d, buf = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)], tmp = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) { const a = px[j + 3] / 255; buf[0][i] = px[j] * a; buf[1][i] = px[j + 1] * a; buf[2][i] = px[j + 2] * a; buf[3][i] = a; }
  const rr = Math.max(1, Math.round(r / 1.7));
  for (const b of buf) for (let p = 0; p < 3; p++) { boxH(b, tmp, w, h, rr); boxV(tmp, b, w, h, rr); }
  for (let i = 0, j = 0; i < n; i++, j += 4) { const a = buf[3][i]; if (a > 0.0005) { px[j] = buf[0][i] / a; px[j + 1] = buf[1][i] / a; px[j + 2] = buf[2][i] / a; } px[j + 3] = a * 255; }
  return px;
}
export function boxH(s, t, w, h, r) {
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const o = y * w, a = s[o], b = s[o + w - 1]; let v = a * (r + 1);
    for (let i = 0; i < r; i++) v += s[o + Math.min(i, w - 1)];
    for (let x = 0; x < w; x++) { v += (x + r < w ? s[o + x + r] : b) - (x - r - 1 >= 0 ? s[o + x - r - 1] : a); t[o + x] = v * k; }
  }
}
export function boxV(s, t, w, h, r) {
  const k = 1 / (2 * r + 1), v = new Float32Array(w), last = (h - 1) * w;
  for (let x = 0; x < w; x++) { v[x] = s[x] * (r + 1); for (let i = 0; i < r; i++) v[x] += s[Math.min(i, h - 1) * w + x]; }
  for (let y = 0; y < h; y++) {
    const o = y * w, add = y + r < h ? (y + r) * w : last, sub = y - r - 1 >= 0 ? (y - r - 1) * w : 0;
    for (let x = 0; x < w; x++) { v[x] += s[add + x] - s[sub + x]; t[o + x] = v[x] * k; }
  }
}
/** Cópia desfocada. Raios grandes são feitos em tamanho menor (mesmo resultado visual, bem mais rápido). */
export function blurCanvas(src, r) {
  const w = srcW(src), h = srcH(src), f = r > 6 ? Math.min(8, Math.ceil(r / 5)) : 1;
  const c = copyOf(src, Math.max(1, w / f), Math.max(1, h / f)), g = c.getContext('2d');
  const im = g.getImageData(0, 0, c.width, c.height); blurData(im.data, c.width, c.height, r / f); g.putImageData(im, 0, 0);
  return f === 1 ? c : copyOf(c, w, h);
}

// ------------------------------------------------------------------ curvas
/** Curva suave que não passa do ponto (monótona) → tabela de 256. */
export function curveLut(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, out = new Float32Array(256);
  if (n < 2) { for (let i = 0; i < 256; i++) out[i] = i / 255; return out; }
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / Math.max(1e-4, p[i + 1][0] - p[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  for (let i = 0, k = 0; i < 256; i++) {
    const x = i / 255;
    if (x <= p[0][0]) { out[i] = p[0][1]; continue; }
    if (x >= p[n - 1][0]) { out[i] = p[n - 1][1]; continue; }
    while (k < n - 2 && x > p[k + 1][0]) k++;
    const h = p[k + 1][0] - p[k][0], t = (x - p[k][0]) / h, t2 = t * t, t3 = t2 * t;
    out[i] = clamp((2 * t3 - 3 * t2 + 1) * p[k][1] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * p[k + 1][1] + (t3 - t2) * h * m[k + 1], 0, 1);
  }
  return out;
}
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function toneLuts(a) {
  const cv = a.curve || {}, L = {};
  for (const k of ['rgb', 'r', 'g', 'b']) L[k] = cv[k]?.length ? curveLut(cv[k]) : null;
  const ex = 2 ** ((a.exp || 0) * 2), ct = (a.contrast || 0), slope = ct >= 0 ? 1 + ct * 1.6 : 1 + ct * 0.8;
  const lb = a.lvB || 0, lw = 1 - (a.lvW || 0), gm = 2 ** (-(a.lvG || 0) * 1.2);
  const warm = a.warm || 0, tint = a.tint || 0, mul = { r: 1 + warm * 0.22 + tint * 0.08, g: 1 - tint * 0.16, b: 1 - warm * 0.26 + tint * 0.08 };
  const out = {};
  for (const ch of ['r', 'g', 'b']) {
    const t = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      let v = (i / 255) * ex * mul[ch];
      if (lb || lw < 1) v = (v - lb) / Math.max(0.05, lw - lb);
      v = Math.max(0, v); if (gm !== 1) v = v ** gm;
      v += (a.bright || 0) * 0.45;
      if (a.sh) v += a.sh * 0.32 * (1 - sm(0, 0.6, v)) * sm(-0.02, 0.2, v);
      if (a.hi) v += a.hi * 0.32 * sm(0.4, 1, v) * (a.hi > 0 ? 1 - sm(0.85, 1.05, v) * 0.6 : 1);
      if (a.bl) v += a.bl * 0.2 * (1 - sm(0, 0.35, v));
      if (a.wh) v += a.wh * 0.22 * sm(0.6, 1, v);
      if (ct) v = (v - 0.5) * slope + 0.5;
      if (a.lift) v = a.lift * 0.3 + v * (1 - a.lift * 0.3);
      v = clamp(v, 0, 1);
      if (L[ch]) v = L[ch][Math.round(v * 255)];
      if (L.rgb) v = L.rgb[Math.round(v * 255)];
      if (a.inv) v += (1 - 2 * v) * a.inv;
      t[i] = v * 255;
    }
    out[ch] = t;
  }
  return out;
}
function hueBands(hsl) { // deslocamento por grau: [matiz, saturação, luz]
  const T = new Float32Array(360 * 3), B = HSL_BANDS.map(([k, , c]) => [c, hsl[k] || [0, 0, 0]]);
  for (let h = 0; h < 360; h++) {
    for (let i = 0; i < 8; i++) {
      const c0 = B[i][0], c1 = i < 7 ? B[i + 1][0] : 360, x = h; if (x < c0 || x >= c1) continue;
      const u = sm(0, 1, (x - c0) / (c1 - c0)), A = B[i][1], Z = B[(i + 1) % 8][1];
      for (let j = 0; j < 3; j++) T[h * 3 + j] = (A[j] || 0) * (1 - u) + (Z[j] || 0) * u;
    }
  }
  return T;
}
function noise(i) { let x = (i * 374761393 + 668265263) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967295; }

// ------------------------------------------------------------------ motor
/** Aplica os ajustes numa cópia. cap = maior lado do resultado (a prévia usa menos, o arquivo usa tudo). */
export function applyAdj(src, a, cap = 4096) {
  const w0 = srcW(src), h0 = srcH(src), k = Math.min(1, cap / Math.max(w0, h0));
  let cv = copyOf(src, w0 * k, h0 * k);
  if (!hasAdj(a)) return cv;
  const w = cv.width, h = cv.height, u = Math.max(w, h) / 1000; // unidade dos raios: igual em qualquer resolução
  const g = () => cv.getContext('2d', { willReadFrequently: true });
  // 1. desfoques
  if (a.smooth) cv = surface(cv, a.smooth, u);
  if (a.fblur) cv = blurCanvas(cv, a.fblur * a.fblur * 90 * u + a.fblur * 6 * u);
  if (a.mblur) cv = smear(cv, a.mblur * 90 * u, (a.mAng || 0) * Math.PI / 180);
  if (a.zblur) cv = zoomBlur(cv, a.zblur * 0.28, a.zx ?? 0.5, a.zy ?? 0.5);
  if (a.tilt) cv = tiltShift(cv, a, u);
  // 2. luz e cor, ponto a ponto
  const lut = toneLuts(a), sat = 1 + (a.sat || 0) * (a.sat > 0 ? 1.4 : 1), vib = a.vib || 0, hue = a.hue || 0;
  const bands = a.hsl && Object.values(a.hsl).some((x) => x?.some((n) => n)) ? hueBands(a.hsl) : null;
  let im = g().getImageData(0, 0, w, h), d = im.data;
  const duoA = rgbOf(a.duoA || DEF.duoA), duoB = rgbOf(a.duoB || DEF.duoB), sS = rgbOf(a.splitSC || DEF.splitSC), sH = rgbOf(a.splitHC || DEF.splitHC);
  const colorOps = sat !== 1 || vib, lumOps = a.pb || a.sepia || a.duo || a.splitS || a.splitH || a.thr;
  const levels = a.poster ? Math.round(12 - a.poster * 10) : 0;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let r = lut.r[d[i]], gg = lut.g[d[i + 1]], b = lut.b[d[i + 2]];
    if (hue || bands) {
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), c = mx - mn; let hh = 0;
      if (c > 0) { hh = mx === r ? ((gg - b) / c) * 60 : mx === gg ? ((b - r) / c) * 60 + 120 : ((r - gg) / c) * 60 + 240; if (hh < 0) hh += 360; }
      let l = (mx + mn) / 510, s = c === 0 ? 0 : c / 255 / (1 - Math.abs(2 * l - 1) || 1);
      if (bands && c > 0) { const j = ((hh | 0) % 360) * 3, w1 = Math.min(1, s * 3); hh += bands[j] * 45 * w1; s = clamp(s * (1 + bands[j + 1] * (bands[j + 1] > 0 ? 1.2 : 1)), 0, 1); l = clamp(l + bands[j + 2] * 0.28 * w1 * (1 - Math.abs(2 * l - 1) * 0.5), 0, 1); }
      hh = (((hh + hue) % 360) + 360) % 360;
      const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((hh / 60) % 2) - 1)), m = l - C / 2, q = (hh / 60) | 0;
      r = (q === 0 || q === 5 ? C : q === 1 || q === 4 ? X : 0) + m; gg = (q === 1 || q === 2 ? C : q === 0 || q === 3 ? X : 0) + m; b = (q === 3 || q === 4 ? C : q === 2 || q === 5 ? X : 0) + m;
      r *= 255; gg *= 255; b *= 255;
    }
    if (colorOps) {
      const l = 0.3 * r + 0.59 * gg + 0.11 * b, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      const f = sat * (1 + vib * (1 - (mx - mn) / 255) * (vib > 0 ? 1.1 : 0.9));
      r = l + (r - l) * f; gg = l + (gg - l) * f; b = l + (b - l) * f;
    }
    if (lumOps) {
      let l = clamp(0.3 * r + 0.59 * gg + 0.11 * b, 0, 255);
      if (a.pb) { r += (l - r) * a.pb; gg += (l - gg) * a.pb; b += (l - b) * a.pb; }
      if (a.sepia) { const q = a.sepia; r += (Math.min(255, l * 1.12 + 18) - r) * q; gg += (l * 0.95 + 8 - gg) * q; b += (l * 0.72 - b) * q; }
      if (a.splitS) { const q = a.splitS * (1 - l / 255) ** 1.5; r += (sS[0] - r) * q; gg += (sS[1] - gg) * q; b += (sS[2] - b) * q; }
      if (a.splitH) { const q = a.splitH * (l / 255) ** 1.5 * 0.8; r += (sH[0] - r) * q; gg += (sH[1] - gg) * q; b += (sH[2] - b) * q; }
      if (a.duo) { const t = l / 255, q = a.duo; r += (duoA[0] + (duoB[0] - duoA[0]) * t - r) * q; gg += (duoA[1] + (duoB[1] - duoA[1]) * t - gg) * q; b += (duoA[2] + (duoB[2] - duoA[2]) * t - b) * q; }
      if (a.thr) { l = 0.3 * r + 0.59 * gg + 0.11 * b; r = gg = b = l > a.thr * 255 ? 255 : 0; }
    }
    if (levels) { const q = 255 / (levels - 1); r = Math.round(clamp(r, 0, 255) / q) * q; gg = Math.round(clamp(gg, 0, 255) / q) * q; b = Math.round(clamp(b, 0, 255) / q) * q; }
    d[i] = r; d[i + 1] = gg; d[i + 2] = b;
  }
  g().putImageData(im, 0, 0);
  // 3. detalhe e efeitos de área
  if (a.clar) unsharp(cv, 28 * u, a.clar * 0.7, true);
  if (a.sharp) unsharp(cv, Math.max(1, 1.2 * u), a.sharp * 2.2);
  if (a.oil) cv = kuwahara(cv, Math.max(1, Math.round((1 + a.oil * 6) * u)));
  if (a.sketch) pencil(cv, a.sketch, u);
  if (a.emb) emboss(cv, a.emb);
  if (a.bloom) { const b = applyAdj(blurCanvas(cv, 22 * u), { lvB: 0.35, sat: 0.2 }, 4096), c = g(); c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.min(1, a.bloom * 1.2); c.drawImage(b, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (a.pixel) cv = pixelate(cv, Math.max(2, (4 + a.pixel * a.pixel * 90) * u));
  if (a.half) cv = halftone(cv, Math.max(3, (4 + a.half * 22) * u), a.halfMix || 0);
  if (a.rgb) splitRgb(cv, a.rgb * 26 * u, (a.rgbA || 0) * Math.PI / 180);
  if (a.glitch) glitch(cv, a.glitch, a.glitchS || 7, u);
  if (a.scan) { const c = g(), st = Math.max(2, Math.round(3 * u)); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(0,0,0,${a.scan * 0.7})`; for (let y = 0; y < h; y += st * 2) c.fillRect(0, y, w, st); c.restore(); }
  if (a.grain) { im = g().getImageData(0, 0, w, h); d = im.data; const q = a.grain * 90, st = Math.max(1, Math.round(1.1 * u)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = (noise(((y / st) | 0) * 7919 + ((x / st) | 0)) - 0.5) * q, i = (y * w + x) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g().putImageData(im, 0, 0); }
  if (a.vig) { const c = g(), [r, gg, b] = rgbOf(a.vigC || DEF.vigC), q = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) / 2); q.addColorStop(0, `rgba(${r},${gg},${b},0)`); q.addColorStop(1, `rgba(${r},${gg},${b},${Math.min(1, a.vig)})`); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = q; c.fillRect(0, 0, w, h); c.restore(); }
  if (a.feather) fadeEdges(cv, a.feather);
  return cv;
}

function unsharp(cv, r, amt, mid = false) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), b = blurCanvas(cv, r).getContext('2d').getImageData(0, 0, w, h).data, im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let q = amt; if (mid) { const l = (d[i] + d[i + 1] + d[i + 2]) / 765; q *= 1 - (2 * l - 1) ** 2 * 0.8; }
    d[i] += (d[i] - b[i]) * q; d[i + 1] += (d[i + 1] - b[i + 1]) * q; d[i + 2] += (d[i + 2] - b[i + 2]) * q;
  }
  g.putImageData(im, 0, 0);
}
/** Suaviza sem borrar as bordas: mistura com o desfoque só onde a diferença é pequena. */
function surface(cv, amt, u) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), b = blurCanvas(cv, (2 + amt * 7) * u).getContext('2d').getImageData(0, 0, w, h).data, im = g.getImageData(0, 0, w, h), d = im.data, T = 14 + amt * 34;
  for (let i = 0; i < d.length; i += 4) {
    const df = Math.max(Math.abs(d[i] - b[i]), Math.abs(d[i + 1] - b[i + 1]), Math.abs(d[i + 2] - b[i + 2])), q = Math.min(1, amt * 1.6) * Math.exp(-((df / T) ** 2));
    d[i] += (b[i] - d[i]) * q; d[i + 1] += (b[i + 1] - d[i + 1]) * q; d[i + 2] += (b[i + 2] - d[i + 2]) * q;
  }
  g.putImageData(im, 0, 0); return cv;
}
function smear(cv, len, ang) { // soma cópias deslocadas dobrando a distância (rápido e liso)
  let cur = cv; const n = Math.max(1, Math.ceil(Math.log2(Math.max(2, len))));
  for (let i = 0; i < n; i++) {
    const s = len / 2 ** (i + 1), o = mk(cv.width, cv.height), g = o.getContext('2d'), dx = Math.cos(ang) * s / 2, dy = Math.sin(ang) * s / 2;
    g.drawImage(cur, 0, 0); g.drawImage(cur, dx, dy); g.globalAlpha = 0.5; g.drawImage(cur, -dx, -dy); cur = o;
  }
  return cur;
}
function zoomBlur(cv, amt, cx, cy) {
  let cur = cv; const w = cv.width, h = cv.height;
  for (let i = 0; i < 6; i++) { const s = 1 + amt / 2 ** (i + 1), o = mk(w, h), g = o.getContext('2d'); g.drawImage(cur, 0, 0); g.globalAlpha = 0.5; g.drawImage(cur, cx * w * (1 - s), cy * h * (1 - s), w * s, h * s); cur = o; }
  return cur;
}
function tiltShift(cv, a, u) {
  const w = cv.width, h = cv.height, b = blurCanvas(cv, a.tilt * 26 * u), g = b.getContext('2d'), m = copyOf(cv), mg = m.getContext('2d');
  const R = Math.hypot(w, h), f = (a.tiltH ?? 0.25) * h / 2, e = h * 0.18;
  mg.globalCompositeOperation = 'destination-in'; mg.translate(w / 2, (a.tiltY ?? 0.5) * h); mg.rotate((a.tiltA || 0) * Math.PI / 180);
  const q = mg.createLinearGradient(0, -f - e, 0, f + e), t = e / (2 * (f + e)); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(t, '#000'); q.addColorStop(1 - t, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)');
  mg.fillStyle = q; mg.fillRect(-R, -R * 2, R * 2, R * 4);
  g.drawImage(m, 0, 0); return b;
}
function kuwahara(cv, r) { // pintura: cada ponto recebe a média do quadrante mais liso (tabelas somadas)
  r = Math.min(r, 14); const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, W = w + 1;
  const T = [0, 1, 2, 3, 4].map(() => new Float64Array(W * (h + 1)));
  for (let y = 0; y < h; y++) { const s = [0, 0, 0, 0, 0]; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], v = [d[i], d[i + 1], d[i + 2], l, l * l], o = (y + 1) * W + x + 1; for (let c = 0; c < 5; c++) { s[c] += v[c]; T[c][o] = T[c][o - W] + s[c]; } } }
  const out = new Uint8ClampedArray(d.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, R = 0, G = 0, B = 0; const i = (y * w + x) * 4;
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - r), x1 = Math.min(w, (q & 1 ? x + r : x) + 1), y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(h, (q & 2 ? y + r : y) + 1), n = (x1 - x0) * (y1 - y0);
      const A = y1 * W + x1, Bb = y0 * W + x1, C = y1 * W + x0, D = y0 * W + x0, sum = (t) => t[A] - t[Bb] - t[C] + t[D], m = sum(T[3]) / n, v = sum(T[4]) / n - m * m;
      if (v < best) { best = v; R = sum(T[0]) / n; G = sum(T[1]) / n; B = sum(T[2]) / n; }
    }
    out[i] = R; out[i + 1] = G; out[i + 2] = B; out[i + 3] = d[i + 3];
  }
  im.data.set(out); g.putImageData(im, 0, 0); return cv;
}
function pencil(cv, amt, u) { // divide a foto em cinza pelo próprio desfoque: sobram os traços
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, b = blurCanvas(cv, 7 * u).getContext('2d').getImageData(0, 0, w, h).data;
  for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], m = 0.3 * b[i] + 0.59 * b[i + 1] + 0.11 * b[i + 2]; let v = Math.min(1, (l + 2) / (m + 2)); v = v ** 3 * 255; d[i] += (v - d[i]) * amt; d[i + 1] += (v - d[i + 1]) * amt; d[i + 2] += (v - d[i + 2]) * amt; }
  g.putImageData(im, 0, 0);
}
function emboss(cv, amt) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, s = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4, A = i - w * 4 - 4, B = i + w * 4 + 4; const v = 128 + ((s[B] + s[B + 1] + s[B + 2]) - (s[A] + s[A + 1] + s[A + 2])) * 0.9; for (let c = 0; c < 3; c++) d[i + c] = s[i + c] + (v - s[i + c]) * amt; }
  g.putImageData(im, 0, 0);
}
function pixelate(cv, s) { const w = cv.width, h = cv.height, o = mk(w, h), g = o.getContext('2d'); const sm2 = copyOf(cv, w / s, h / s); g.imageSmoothingEnabled = false; g.drawImage(sm2, 0, 0, w, h); return o; }
function halftone(cv, s, mix) {
  const w = cv.width, h = cv.height, o = mk(w, h), g = o.getContext('2d'), nx = Math.ceil(w / s) + 1, ny = Math.ceil(h / s) + 1, sm2 = mk(nx, ny), q = sm2.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cv, 0, 0, w, h, 0, 0, w / s, h / s);
  const d = q.getImageData(0, 0, nx, ny).data;
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = (y * nx + x) * 4, l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255; if (!d[i + 3]) continue; g.fillStyle = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; g.beginPath(); g.arc((x + (y % 2 ? 0.5 : 0)) * s + s / 2, y * s + s / 2, s * 0.72 * Math.sqrt(1 - l * 0.92), 0, 7); g.fill(); }
  if (mix) { g.globalAlpha = mix; g.drawImage(cv, 0, 0); g.globalAlpha = 1; }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over'; return o;
}
function splitRgb(cv, dist, ang) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, s = new Uint8ClampedArray(d), dx = Math.round(Math.cos(ang) * dist), dy = Math.round(Math.sin(ang) * dist);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = (clamp(y + dy, 0, h - 1) * w + clamp(x + dx, 0, w - 1)) * 4, b = (clamp(y - dy, 0, h - 1) * w + clamp(x - dx, 0, w - 1)) * 4; d[i] = s[a]; d[i + 2] = s[b + 2]; d[i + 3] = Math.max(s[i + 3], s[a + 3], s[b + 3]); }
  g.putImageData(im, 0, 0);
}
function glitch(cv, amt, seed, u) {
  const w = cv.width, h = cv.height, src = copyOf(cv), g = cv.getContext('2d'), n = Math.round(6 + amt * 26); let q = seed * 101;
  const rnd = () => noise(q++);
  for (let i = 0; i < n; i++) { const y = Math.floor(rnd() * h), bh = Math.max(2, Math.floor((4 + rnd() * 46) * u)), dx = (rnd() - 0.5) * amt * w * 0.22; g.clearRect(0, y, w, bh); g.drawImage(src, 0, y, w, bh, dx, y, w, bh); g.drawImage(src, 0, y, w, bh, dx > 0 ? dx - w : dx + w, y, w, bh); }
  splitRgb(cv, amt * 12 * u, 0);
}
function fadeEdges(cv, amt) {
  const w = cv.width, h = cv.height, m = mk(w, h), g = m.getContext('2d'), r = amt * Math.min(w, h) * 0.45;
  g.fillStyle = '#000'; g.fillRect(r / 2, r / 2, Math.max(1, w - r), Math.max(1, h - r));
  const b = blurCanvas(m, Math.max(1, r * 0.28)), c = cv.getContext('2d'); c.globalCompositeOperation = 'destination-in'; c.drawImage(b, 0, 0); c.globalCompositeOperation = 'source-over';
}
/** Perspectiva: aproxima ou afasta um lado (ph = lados, pv = topo/base), em fatias. */
export function perspective(src, ph = 0, pv = 0) {
  let cv = src;
  const run = (c, amt, vertical) => {
    const w = srcW(c), h = srcH(c), o = mk(w, h), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; const n = vertical ? h : w, k = Math.abs(amt) * 0.75;
    // profundidade: u' = u·z/(1+(z−1)u) deixa as distâncias corretas, não só as larguras
    const z = 1 - k;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n, f = amt > 0 ? q : 1 - q; // f: 0 = lado pequeno (longe), 1 = lado grande
      const sc = z + (1 - z) * f, sf = f / sc, sp = (amt > 0 ? sf : 1 - sf) * n; // posição na foto
      const step = Math.max(1, z / (sc * sc));
      if (vertical) g.drawImage(c, 0, clamp(sp - step / 2, 0, h - step), w, step, w * (1 - sc) / 2, i, w * sc, 1.6); else g.drawImage(c, clamp(sp - step / 2, 0, w - step), 0, step, h, i, h * (1 - sc) / 2, 1.6, h * sc);
    }
    return o;
  };
  if (ph) cv = run(cv, ph, false);
  if (pv) cv = run(cv, pv, true);
  return cv;
}
/** Cores principais de uma imagem (para usar a mesma paleta nos textos e formas). */
export function paletteOf(src, n = 6) {
  const c = copyOf(src, 48, Math.max(1, Math.round(48 * srcH(src) / srcW(src)))), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, bins = new Map();
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const k = ((d[i] >> 5) << 10) | ((d[i + 1] >> 5) << 5) | (d[i + 2] >> 5), b = bins.get(k) || [0, 0, 0, 0]; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bins.set(k, b); }
  const all = [...bins.values()].map((b) => { const r = b[0] / b[3], g = b[1] / b[3], l = b[2] / b[3]; return { c: [r, g, l], w: Math.sqrt(b[3]) * (1 + (Math.max(r, g, l) - Math.min(r, g, l)) / 60) }; }).sort((a, b) => b.w - a.w), out = [];
  for (const x of all) { if (out.every((y) => Math.hypot(x.c[0] - y[0], x.c[1] - y[1], x.c[2] - y[2]) > 48)) out.push(x.c); if (out.length >= n) break; }
  return out.map((c2) => '#' + c2.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
}
/** Histograma de luz (64 colunas, 0..1) para o painel de curvas. */
export function histogram(src) {
  const c = copyOf(src, 160, Math.max(1, Math.round(160 * srcH(src) / srcW(src)))), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, H = new Float32Array(64);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) H[Math.min(63, (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) >> 2)]++;
  const m = [...H].sort((a, b) => b - a)[2] || 1; return [...H].map((v) => Math.min(1, v / m));
}
