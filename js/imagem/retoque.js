// Brisa Lab Studio — retoque de imagem (v2.0): pincéis, seleção, remover fundo e apagar objetos.
// Tudo por código, no próprio aparelho. As funções recebem e devolvem telas (canvas) ou máscaras (Uint8Array 0..255).
import { mk, copyOf, blurCanvas, applyAdj, boxH, boxV } from './ajustes.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const G = (c) => c.getContext('2d', { willReadFrequently: true });
const rgbOf = (hex) => { const n = parseInt(String(hex || '#000').replace('#', '').slice(0, 6), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };

// ------------------------------------------------------------------ pincéis
export const BRUSHES = [
  { v: 'redondo', t: 'Redondo macio', hard: 0.3 }, { v: 'duro', t: 'Caneta', hard: 1 }, { v: 'lapis', t: 'Lápis', hard: 1 }, { v: 'marcador', t: 'Marca-texto', hard: 1 },
  { v: 'caligrafia', t: 'Caligrafia', hard: 1 }, { v: 'spray', t: 'Spray', hard: 0.5 }, { v: 'giz', t: 'Giz', hard: 0.8 }, { v: 'neon', t: 'Neon', hard: 0.6 },
];
const tips = new Map();
/** Ponta do pincel já pintada na cor (com guarda, para não recriar a cada ponto). */
function tip(kind, r, hard, color) {
  const R = Math.max(0.5, r), key = [kind, R.toFixed(1), hard, color].join('|'); let c = tips.get(key); if (c) return c;
  if (tips.size > 40) tips.clear();
  const s = Math.ceil(R * 2 + 4); c = mk(s, s); const g = G(c), m = s / 2, [cr, cg, cb] = rgbOf(color), rg = (a) => `rgba(${cr},${cg},${cb},${a})`;
  if (kind === 'caligrafia') { g.translate(m, m); g.rotate(-Math.PI / 4); g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, R, Math.max(0.6, R * 0.22), 0, 0, 7); g.fill(); }
  else if (kind === 'marcador') { g.translate(m, m); g.rotate(-0.35); g.fillStyle = color; g.fillRect(-R * 0.35, -R, R * 0.7, R * 2); }
  else if (hard >= 0.98) { g.fillStyle = color; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill(); }
  else { const q = g.createRadialGradient(m, m, R * hard * 0.9, m, m, R); q.addColorStop(0, rg(1)); q.addColorStop(0.5, rg(0.45)); q.addColorStop(1, rg(0)); g.fillStyle = q; g.fillRect(0, 0, s, s); }
  if (kind === 'giz' || kind === 'lapis') { const im = g.getImageData(0, 0, s, s), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] *= Math.random() < (kind === 'giz' ? 0.45 : 0.25) ? 0.1 : 1; g.putImageData(im, 0, 0); }
  tips.set(key, c); return c;
}
/** Traço contínuo: acumula pontos numa tela própria (para a opacidade valer para o traço todo). */
export class Stroke {
  constructor(w, h, o) { this.o = o; this.cv = mk(w, h); this.g = G(this.cv); this.last = null; this.left = 0; this.box = [w, h, 0, 0]; }
  dab(x, y, pr = 1) {
    const { kind = 'redondo', r, hard = 0.5, color = '#000000' } = this.o, R = Math.max(0.5, r * (0.35 + 0.65 * pr)), g = this.g;
    if (kind === 'spray') { const n = Math.ceil(6 + R * 0.5); g.fillStyle = color; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R, s = Math.max(0.6, R * 0.03 * (0.5 + Math.random())); g.globalAlpha = 0.5; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, 7); g.fill(); } g.globalAlpha = 1; }
    else { const t = tip(kind, R, hard, color); g.globalAlpha = kind === 'redondo' && hard < 0.9 ? 0.45 : kind === 'giz' ? 0.5 : 1; if (kind === 'giz') { g.save(); g.translate(x, y); g.rotate(Math.random() * 7); g.drawImage(t, -t.width / 2, -t.height / 2); g.restore(); } else g.drawImage(t, x - t.width / 2, y - t.height / 2); g.globalAlpha = 1; }
    const b = this.box; b[0] = Math.min(b[0], x - R); b[1] = Math.min(b[1], y - R); b[2] = Math.max(b[2], x + R); b[3] = Math.max(b[3], y + R);
  }
  to(x, y, pr = 1) {
    if (!this.last) { this.last = [x, y]; this.dab(x, y, pr); return; }
    const [x0, y0] = this.last, d = Math.hypot(x - x0, y - y0), step = Math.max(0.7, this.o.r * (this.o.kind === 'spray' ? 0.5 : this.o.kind === 'redondo' ? 0.18 : 0.12)); let t = step - this.left;
    while (t <= d) { this.dab(x0 + (x - x0) * t / d, y0 + (y - y0) * t / d, pr); t += step; }
    this.left = d - (t - step); this.last = [x, y];
  }
}
/** Junta o traço à base. mode: 'pintar' | 'apagar' | 'revelar' (mostra "over" onde passou) */
export function mergeStroke(base, st, { mode = 'pintar', op = 1, over = null, sel = null, blend = 'source-over', neon = false } = {}) {
  const out = copyOf(base), g = G(out); let s = st.cv;
  if (sel) { s = copyOf(s); const q = G(s); q.globalCompositeOperation = 'destination-in'; q.drawImage(sel, 0, 0); }
  if (mode === 'revelar') { const m = copyOf(over), q = G(m); q.globalCompositeOperation = 'destination-in'; q.drawImage(s, 0, 0); s = m; g.globalCompositeOperation = 'source-atop'; }
  else if (mode === 'apagar') g.globalCompositeOperation = 'destination-out'; else g.globalCompositeOperation = blend;
  g.globalAlpha = op;
  if (neon) { g.save(); g.shadowColor = st.o.color; g.shadowBlur = st.o.r * 2.6; g.drawImage(s, 0, 0); g.drawImage(s, 0, 0); g.restore(); const c = copyOf(s), q = G(c); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); g.globalAlpha = op * 0.75; g.drawImage(c, 0, 0); }
  else g.drawImage(s, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return out;
}
/** Versão "tratada" da imagem, revelada pelos pincéis de retoque. */
export function retouchSource(kind, base) {
  const u = Math.max(base.width, base.height) / 1000;
  if (kind === 'desfocar') return blurCanvas(base, 9 * u);
  return applyAdj(base, { nitidez: { sharp: 0.9 }, clarear: { exp: 0.3 }, escurecer: { exp: -0.3 }, colorir: { sat: 0.6 }, descolorir: { sat: -1 }, alisar: { smooth: 1 } }[kind] || {}, 1e5);
}

// ------------------------------------------------------------------ seleção
export function maskCanvas(m, w, h) { const c = mk(w, h), g = G(c), im = g.createImageData(w, h); for (let i = 0; i < m.length; i++) im.data[i * 4 + 3] = m[i]; g.putImageData(im, 0, 0); return c; }
export function canvasMask(c) { const d = G(c).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3]; return m; }
export function combine(a, b, mode) { if (!a || mode === 'nova') return b; const o = new Uint8Array(b.length); for (let i = 0; i < o.length; i++) o[i] = mode === 'somar' ? Math.max(a[i], b[i]) : Math.min(a[i], 255 - b[i]); return o; }
export const invert = (m) => m.map((v) => 255 - v);
export function maskBox(m, w, h) { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1]; }
/** Suaviza (feather) e cresce (>0) ou encolhe (<0) a seleção, em pixels. */
export function softenMask(m, w, h, feather = 0, grow = 0) {
  let a = Float32Array.from(m), t = new Float32Array(a.length);
  if (grow) { const r = Math.max(1, Math.round(Math.abs(grow))); boxH(a, t, w, h, r); boxV(t, a, w, h, r); const cut = grow > 0 ? 8 : 247; for (let i = 0; i < a.length; i++) a[i] = grow > 0 ? (a[i] > cut ? 255 : a[i] * 20) : (a[i] >= cut ? 255 : 0); }
  if (feather >= 1) { const r = Math.max(1, Math.round(feather / 1.7)); for (let p = 0; p < 2; p++) { boxH(a, t, w, h, r); boxV(t, a, w, h, r); } }
  return Uint8Array.from(a, (v) => clamp(Math.round(v), 0, 255));
}
/** Varinha: pontos de cor parecida a partir de um ou mais lugares. contig = só o que está encostado. */
export function floodMask(cv, seeds, tol = 0.15, contig = true) {
  const w = cv.width, h = cv.height, d = G(cv).getImageData(0, 0, w, h).data, m = new Uint8Array(w * h), T = (tol * 255) ** 2 * 1.4;
  const near = (i, R) => { const a = d[i + 3], r = d[i] - R[0], g = d[i + 1] - R[1], b = d[i + 2] - R[2], q = a - R[3]; if (a < 8 && R[3] < 8) return true; return 0.35 * r * r + 0.5 * g * g + 0.3 * b * b + q * q <= T; };
  for (const [sx, sy] of seeds) {
    const x0 = clamp(Math.floor(sx), 0, w - 1), y0 = clamp(Math.floor(sy), 0, h - 1), p = y0 * w + x0, R = [...d.slice(p * 4, p * 4 + 4)];
    if (!contig) { for (let i = 0; i < m.length; i++) if (!m[i] && near(i * 4, R)) m[i] = 255; continue; }
    if (m[p]) continue;
    const st = [p]; m[p] = 255;
    while (st.length) { const q = st.pop(), x = q % w; if (x > 0 && !m[q - 1] && near((q - 1) * 4, R)) { m[q - 1] = 255; st.push(q - 1); } if (x < w - 1 && !m[q + 1] && near((q + 1) * 4, R)) { m[q + 1] = 255; st.push(q + 1); } if (q >= w && !m[q - w] && near((q - w) * 4, R)) { m[q - w] = 255; st.push(q - w); } if (q < m.length - w && !m[q + w] && near((q + w) * 4, R)) { m[q + w] = 255; st.push(q + w); } }
  }
  return m;
}
/** Fundo liso: a partir de vários pontos da borda da imagem. */
export function plainBgMask(cv, tol) { const w = cv.width, h = cv.height, s = []; for (let i = 0; i <= 8; i++) { const x = i / 8 * (w - 1), y = i / 8 * (h - 1); s.push([x, 0], [x, h - 1], [0, y], [w - 1, y]); } const corner = [...G(cv).getImageData(0, 0, 1, 1).data]; const d = G(cv); return floodMask(cv, s.filter(([x, y], i) => { if (i < 4) return true; const p = d.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; return Math.hypot(p[0] - corner[0], p[1] - corner[1], p[2] - corner[2]) < 60; }), tol); }
/** Aplica a máscara na transparência: keep = fica só o selecionado; senão apaga o selecionado. */
export function cutByMask(cv, m, keep) { const o = copyOf(cv), g = G(o), im = g.getImageData(0, 0, o.width, o.height), d = im.data; for (let i = 0; i < m.length; i++) d[i * 4 + 3] = d[i * 4 + 3] * (keep ? m[i] : 255 - m[i]) / 255; g.putImageData(im, 0, 0); return o; }
export function fillMask(cv, m, color) { const o = copyOf(cv), g = G(o), s = maskCanvas(m, cv.width, cv.height), q = G(s); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, s.width, s.height); g.drawImage(s, 0, 0); return o; }
/** Afina a máscara da IA (256×256) nas bordas reais da foto (filtro guiado pela luz). */
export function refineMask(cv, a, mw, mh) {
  const k = Math.min(1, 640 / Math.max(cv.width, cv.height)), w = Math.max(1, Math.round(cv.width * k)), h = Math.max(1, Math.round(cv.height * k)), n = w * h;
  const d = G(copyOf(cv, w, h)).getImageData(0, 0, w, h).data, I = new Float32Array(n), p = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, fx = clamp((x + 0.5) * mw / w - 0.5, 0, mw - 1.001), fy = clamp((y + 0.5) * mh / h - 0.5, 0, mh - 1.001), x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0; I[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255; p[i] = (a[y0 * mw + x0] * (1 - u) + a[y0 * mw + x0 + 1] * u) * (1 - v) + (a[(y0 + 1) * mw + x0] * (1 - u) + a[(y0 + 1) * mw + x0 + 1] * u) * v; }
  const r = Math.max(2, Math.round(Math.max(w, h) / 90)), box = (s) => { const t = new Float32Array(n), o = new Float32Array(n); boxH(s, t, w, h, r); boxV(t, o, w, h, r); return o; }, mul = (A, B) => A.map((v, i) => v * B[i]);
  const mI = box(I), mp = box(p), cI = box(mul(I, I)), cIp = box(mul(I, p)), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) { A[i] = (cIp[i] - mI[i] * mp[i]) / (cI[i] - mI[i] * mI[i] + 0.0006); B[i] = mp[i] - A[i] * mI[i]; }
  const mA = box(A), mB = box(B), out = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const v = clamp((mA[i] * I[i] + mB[i] - 0.22) / 0.36, 0, 1); out[i] = v * v * (3 - 2 * v) * 255; }
  return canvasMask(copyOf(maskCanvas(out, w, h), cv.width, cv.height));
}

// ------------------------------------------------------------------ apagar objeto (preencher com o que está em volta)
/** PatchMatch em várias escalas numa janela em volta da máscara; o último passo copia os pontos em resolução cheia. */
export async function inpaint(cv, mask, onStep) {
  const W = cv.width, H = cv.height, bb = maskBox(mask, W, H); if (!bb) return cv;
  const pad = Math.max(24, Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.9), x0 = Math.max(0, Math.floor(bb[0] - pad)), y0 = Math.max(0, Math.floor(bb[1] - pad)), x1 = Math.min(W, Math.ceil(bb[2] + pad)), y1 = Math.min(H, Math.ceil(bb[3] + pad)), cw = x1 - x0, ch = y1 - y0;
  const crop = mk(cw, ch); G(crop).drawImage(cv, -x0, -y0); const mc = mk(cw, ch); G(mc).drawImage(maskCanvas(mask, W, H), -x0, -y0);
  const top = Math.min(1, 260 / Math.max(cw, ch)), scales = []; for (let s = top; s * Math.min(cw, ch) > 18 && scales.length < 6; s /= 2) scales.unshift(s); if (!scales.length) scales.push(top);
  const P = 3; let nnf = null, pw = 0, ph = 0, prev = null, lw = 0, lh = 0;
  for (let li = 0; li < scales.length; li++) {
    const s = scales[li], w = Math.max(8, Math.round(cw * s)), h = Math.max(8, Math.round(ch * s)), n = w * h;
    const d = Float32Array.from(G(copyOf(crop, w, h)).getImageData(0, 0, w, h).data), mm = canvasMask(copyOf(mc, w, h)), hole = new Uint8Array(n); for (let i = 0; i < n; i++) hole[i] = mm[i] > 10 ? 1 : 0;
    const bad = new Uint8Array(n); // centro de retalho que encosta no buraco ou na borda: não serve de fonte
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let b = x < P || y < P || x >= w - P || y >= h - P; for (let j = -P; j <= P && !b; j++) for (let i = -P; i <= P; i++) if (hole[(y + j) * w + x + i]) { b = true; break; } bad[y * w + x] = b ? 1 : 0; }
    const src = []; for (let i = 0; i < n; i++) if (!bad[i]) src.push(i);
    if (prev) { const up = G(copyOf(prev, w, h)).getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) if (hole[i]) for (let c = 0; c < 3; c++) d[i * 4 + c] = up[i * 4 + c]; }
    else diffuse(d, hole, w, h);
    if (!src.length) { prev = toCanvas(d, w, h); nnf = null; continue; }
    const list = []; for (let i = 0; i < n; i++) { if (hole[i]) { list.push(i); continue; } const x = i % w, y = (i / w) | 0; let t = false; for (let j = -P; j <= P && !t; j++) for (let q = -P; q <= P; q++) { const X = x + q, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && hole[Y * w + X]) { t = true; break; } } if (t) list.push(i); }
    const nn = new Int32Array(n).fill(-1), cost = new Float32Array(n);
    const dist = (a, b, lim) => { const ax = a % w, ay = (a / w) | 0, bx = b % w, by = (b / w) | 0; let s2 = 0, cnt = 0; for (let j = -P; j <= P; j++) { const Y = ay + j; if (Y < 0 || Y >= h) continue; for (let i = -P; i <= P; i++) { const X = ax + i; if (X < 0 || X >= w) continue; const p = (Y * w + X) * 4, q = ((by + j) * w + bx + i) * 4, wt = hole[Y * w + X] ? 0.6 : 1.4, r = d[p] - d[q], g = d[p + 1] - d[q + 1], b2 = d[p + 2] - d[q + 2]; s2 += wt * (r * r + g * g + b2 * b2); cnt += wt; } if (s2 > lim * 49 * 1.4) return Infinity; } return s2 / cnt; };
    for (const p of list) { let c = -1; if (nnf) { const x = p % w, y = (p / w) | 0, ox = Math.min(pw - 1, (x * pw / w) | 0), oy = Math.min(ph - 1, (y * ph / h) | 0), q = nnf[oy * pw + ox]; if (q >= 0) { const X = Math.round((q % pw) * w / pw), Y = Math.round(((q / pw) | 0) * h / ph); if (X < w && Y < h && !bad[Y * w + X]) c = Y * w + X; } } nn[p] = c >= 0 ? c : src[(Math.random() * src.length) | 0]; cost[p] = dist(p, nn[p], Infinity); }
    const EM = li === scales.length - 1 ? 3 : 5;
    for (let em = 0; em < EM; em++) {
      if (em) for (const p of list) cost[p] = dist(p, nn[p], Infinity);
      for (let it = 0; it < 3; it++) {
        const dir = it % 2 ? -1 : 1;
        for (let z = dir > 0 ? 0 : list.length - 1; z >= 0 && z < list.length; z += dir) {
          const p = list[z], x = p % w;
          for (const o of [dir, dir * w]) { const q = p - o; if (q < 0 || q >= n || nn[q] < 0 || (Math.abs(o) === 1 && Math.abs((q % w) - x) !== 1)) continue; const c = nn[q] + o; if (c < 0 || c >= n || bad[c]) continue; const e = dist(p, c, cost[p]); if (e < cost[p]) { cost[p] = e; nn[p] = c; } }
          for (let R = Math.max(w, h); R >= 1; R /= 2.6) { const X = clamp(Math.round((nn[p] % w) + (Math.random() * 2 - 1) * R), 0, w - 1), Y = clamp(Math.round(((nn[p] / w) | 0) + (Math.random() * 2 - 1) * R), 0, h - 1), c = Y * w + X; if (bad[c]) continue; const e = dist(p, c, cost[p]); if (e < cost[p]) { cost[p] = e; nn[p] = c; } }
        }
      }
      const nd = new Map(); // votação: cada ponto do buraco é a média do que os retalhos vizinhos sugerem
      for (const p of list) { if (!hole[p]) continue; const x = p % w, y = (p / w) | 0; let r = 0, g = 0, b = 0, t = 0; for (let j = -P; j <= P; j++) for (let i = -P; i <= P; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = nn[Y * w + X]; if (q < 0) continue; const s2 = (q - j * w - i) * 4, wt = Math.exp(-cost[Y * w + X] / 500) + 1e-4; r += d[s2] * wt; g += d[s2 + 1] * wt; b += d[s2 + 2] * wt; t += wt; } if (t) nd.set(p, [r / t, g / t, b / t]); }
      for (const [p, v] of nd) { d[p * 4] = v[0]; d[p * 4 + 1] = v[1]; d[p * 4 + 2] = v[2]; }
    }
    prev = toCanvas(d, w, h); nnf = nn; pw = w; ph = h; lw = w; lh = h;
    onStep?.((li + 1) / scales.length); await new Promise((r) => setTimeout(r));
  }
  // resolução cheia: copia pontos reais da foto nos deslocamentos encontrados e casa a cor com o resultado pequeno
  const out = copyOf(cv), og = G(out), im = og.getImageData(x0, y0, cw, ch), D = im.data, S = G(crop).getImageData(0, 0, cw, ch).data, M = canvasMask(mc), U = G(copyOf(prev, cw, ch)).getImageData(0, 0, cw, ch).data;
  const low = nnf ? G(copyOf(copyOf(crop, lw, lh), cw, ch)).getImageData(0, 0, cw, ch).data : null, sx = cw / Math.max(1, lw), sy = ch / Math.max(1, lh);
  const soft = softenMask(M, cw, ch, Math.max(1.5, 2 * sx), Math.max(1, sx));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, a = M[i] > 10 ? 255 : soft[i]; if (!a) continue; const p = i * 4; let R = U[p], Gg = U[p + 1], B = U[p + 2];
    if (nnf) { const lx = Math.min(lw - 1, (x / sx) | 0), ly = Math.min(lh - 1, (y / sy) | 0), q = nnf[ly * lw + lx]; if (q >= 0) { const X = clamp(Math.round(x + ((q % lw) - lx) * sx), 0, cw - 1), Y = clamp(Math.round(y + (((q / lw) | 0) - ly) * sy), 0, ch - 1), z = Y * cw + X; if (M[z] <= 10) { R += S[z * 4] - low[z * 4]; Gg += S[z * 4 + 1] - low[z * 4 + 1]; B += S[z * 4 + 2] - low[z * 4 + 2]; } } }
    const k = a / 255; D[p] += (R - D[p]) * k; D[p + 1] += (Gg - D[p + 1]) * k; D[p + 2] += (B - D[p + 2]) * k;
  }
  og.putImageData(im, x0, y0); return out;
}
function toCanvas(d, w, h) { const c = mk(w, h), g = G(c), im = g.createImageData(w, h); im.data.set(d); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); return c; }
function diffuse(d, hole, w, h) { // começo: preenche de fora para dentro com a média dos vizinhos
  let left = []; for (let i = 0; i < hole.length; i++) if (hole[i]) left.push(i); const done = Uint8Array.from(hole, (v) => (v ? 0 : 1));
  while (left.length) { const next = [], fill = []; for (const p of left) { const x = p % w, y = (p / w) | 0; let r = 0, g = 0, b = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h || !done[Y * w + X]) continue; const q = (Y * w + X) * 4; r += d[q]; g += d[q + 1]; b += d[q + 2]; n++; } if (n) fill.push([p, r / n, g / n, b / n]); else next.push(p); } if (!fill.length) break; for (const [p, r, g, b] of fill) { d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; done[p] = 1; } left = next; }
}
