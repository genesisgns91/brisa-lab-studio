// Brisa Lab Studio — efeitos de vídeo aplicados ao quadro inteiro (filtros, câmera,
// retrô, luz), no espírito dos editores de vídeo para celular. Tudo depende só do
// tempo dentro do loop (ciclos inteiros), então o vídeo continua fechando o loop.
import { rng } from '../audio/dsp.js';
import { gradeFast } from './gl-grade.js';

const TAU = Math.PI * 2;

const C = {
  amount: { key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 },
  speed: { key: 'speed', label: 'Velocidade', min: 0.2, max: 3, step: 0.1 },
};
export const VFX_TYPES = {
  filtro: { name: 'Filtro de cor', icon: '🎨', group: 'Cor', def: { amount: 0.7, preset: 'cinema' },
    controls: [C.amount, { key: 'preset', label: 'Filtro', type: 'select', options: [
      { v: 'cinema', t: 'Cinema (laranja e azul)' }, { v: 'quente', t: 'Quente' }, { v: 'frio', t: 'Frio' }, { v: 'vintage', t: 'Vintage' },
      { v: 'pb', t: 'Preto e branco' }, { v: 'sepia', t: 'Sépia' }, { v: 'sonho', t: 'Sonho (pastel)' }, { v: 'noite', t: 'Noite' }, { v: 'neon', t: 'Neon vibrante' }, { v: 'dourado', t: 'Dourado' },
      { v: 'tealOrange', t: 'Blockbuster (azul e laranja forte)' }, { v: 'moody', t: 'Melancólico (escuro e frio)' }, { v: 'pastel', t: 'Pastel suave' }, { v: 'filme', t: 'Filme analógico' },
      { v: 'desbotado', t: 'Desbotado (matte)' }, { v: 'vivo', t: 'Cores vivas' }, { v: 'outono', t: 'Outono' }, { v: 'floresta', t: 'Floresta (verde)' }, { v: 'lavanda', t: 'Lavanda' }, { v: 'contraste', t: 'Contraste alto' }] }] },
  lut: { name: 'LUT importado (.cube)', icon: '🎞️', group: 'Cor', def: { amount: 1, lutId: null, lutName: '' }, controls: [C.amount] },
  curvas: { name: 'Curvas e tons (avançado)', icon: '📈', group: 'Cor', def: { amount: 1, sombras: 0, meios: 0, luzes: 0, corSombra: '#1d4f7a', tomSombra: 0, corLuz: '#ffb36b', tomLuz: 0 },
    controls: [C.amount, { key: 'sombras', label: 'Sombras (escuros)', min: -1, max: 1, step: 0.01 }, { key: 'meios', label: 'Meios-tons', min: -1, max: 1, step: 0.01 }, { key: 'luzes', label: 'Luzes (claros)', min: -1, max: 1, step: 0.01 },
      { key: 'corSombra', label: 'Cor nas sombras', type: 'color' }, { key: 'tomSombra', label: 'Quanto de cor nas sombras', min: 0, max: 1, step: 0.01 },
      { key: 'corLuz', label: 'Cor nas luzes', type: 'color' }, { key: 'tomLuz', label: 'Quanto de cor nas luzes', min: 0, max: 1, step: 0.01 }] },
  ajustes: { name: 'Ajustes de imagem', icon: '🎚️', group: 'Cor', def: { amount: 1, bright: 1, contrast: 1, sat: 1, hue: 0, temp: 0, fade: 0 },
    controls: [{ key: 'bright', label: 'Brilho', min: 0.4, max: 1.6, step: 0.01 }, { key: 'contrast', label: 'Contraste', min: 0.5, max: 1.8, step: 0.01 },
      { key: 'sat', label: 'Saturação', min: 0, max: 2.5, step: 0.01 }, { key: 'hue', label: 'Matiz (graus)', min: -180, max: 180, step: 1 },
      { key: 'temp', label: 'Temperatura (frio ↔ quente)', min: -1, max: 1, step: 0.01 }, { key: 'fade', label: 'Desbotado (pretos lavados)', min: 0, max: 1, step: 0.01 }] },
  duotone: { name: 'Duas cores (duotone)', icon: '🌗', group: 'Cor', def: { amount: 0.8, color: '#1b1f5e', color2: '#ffb86b' },
    controls: [C.amount, { key: 'color', label: 'Cor das sombras', type: 'color' }, { key: 'color2', label: 'Cor das luzes', type: 'color' }] },
  arcoIris: { name: 'Cores girando', icon: '🌈', group: 'Cor', def: { amount: 0.6, speed: 1 }, controls: [C.amount, C.speed] },
  pulsoCor: { name: 'Pulso de cor na batida', icon: '💗', group: 'Luz', def: { amount: 0.5, color: '#ff5fa2', react: 1 },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  neblina: { name: 'Neblina', icon: '🌫️', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#dfe8ff' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }] },
  raios: { name: 'Raios de luz', icon: '☀️', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#fff1c9', angle: 0.25 },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }, { key: 'angle', label: 'Direção', min: -1, max: 1, step: 0.01 }] },
  vibracao: { name: 'Vibração', icon: '〰️', group: 'Câmera', def: { amount: 0.4, speed: 1, react: 0.6 },
    controls: [C.amount, { key: 'speed', label: 'Rapidez', min: 0.2, max: 3, step: 0.1 }, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  zoomLento: { name: 'Zoom lento (vai e volta)', icon: '🔭', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  rotacao: { name: 'Giro suave', icon: '🔄', group: 'Câmera', def: { amount: 0.4, speed: 1 }, controls: [C.amount, C.speed] },
  ondulacao: { name: 'Ondulação (água)', icon: '🌊', group: 'Estilo', def: { amount: 0.4, speed: 1, react: 0.3 },
    controls: [C.amount, C.speed, { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 }] },
  moldura: { name: 'Moldura', icon: '🖼️', group: 'Estilo', def: { amount: 1, color: '#f4efe6', size: 0.3, radius: 0.3 },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }, { key: 'size', label: 'Espessura', min: 0, max: 1, step: 0.01 }, { key: 'radius', label: 'Cantos arredondados', min: 0, max: 1, step: 0.01 }] },
  glitch: { name: 'Glitch na batida', icon: '⚡', group: 'Retrô', def: { amount: 0.5, react: 0.8 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  brilhoSuave: { name: 'Brilho suave (glow)', icon: '🌟', group: 'Luz', def: { amount: 0.5, react: 0.4, size: 0.5 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }, { key: 'size', label: 'Espalhamento', min: 0, max: 1, step: 0.01 }] },
  luzes: { name: 'Vazamento de luz', icon: '🌅', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#ff9a52', color2: '#ff5fa2' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' }] },
  flash: { name: 'Flash na batida', icon: '💥', group: 'Luz', def: { amount: 0.35, color: '#ffffff' },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }] },
  estrelas: { name: 'Brilhos cintilantes', icon: '✨', group: 'Luz', def: { amount: 0.6, count: 40, color: '#fff6d8' },
    controls: [C.amount, { key: 'count', label: 'Quantidade', min: 5, max: 150, step: 5 }, { key: 'color', label: 'Cor', type: 'color' }] },
  zoomBatida: { name: 'Zoom na batida', icon: '🔍', group: 'Câmera', def: { amount: 0.4 }, controls: [C.amount] },
  tremor: { name: 'Tremor na batida', icon: '📳', group: 'Câmera', def: { amount: 0.3 }, controls: [C.amount] },
  balanco: { name: 'Câmera flutuando', icon: '🎈', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  caleidoscopio: { name: 'Caleidoscópio', icon: '🔮', group: 'Estilo', def: { amount: 1, spin: 0.3 },
    controls: [C.amount, { key: 'spin', label: 'Giro', min: 0, max: 1, step: 0.01 }] },
  espelho: { name: 'Espelho', icon: '🪞', group: 'Estilo', def: { amount: 1, mode: 'h' },
    controls: [C.amount, { key: 'mode', label: 'Direção', type: 'select', options: [{ v: 'h', t: 'Esquerda → direita' }, { v: 'v', t: 'Cima → baixo' }] }] },
  pixel: { name: 'Pixelado (mosaico)', icon: '👾', group: 'Estilo', def: { amount: 0.3 }, controls: [C.amount] },
  rgb: { name: 'Separação RGB', icon: '🌈', group: 'Retrô', def: { amount: 0.4, react: 0.5 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  vhs: { name: 'Fita VHS', icon: '📼', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  filmeAntigo: { name: 'Filme antigo', icon: '🎞️', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  bordas: { name: 'Desfoque nas bordas', icon: '🫧', group: 'Estilo', def: { amount: 0.5, size: 0.5 },
    controls: [C.amount, { key: 'size', label: 'Área nítida', min: 0.1, max: 0.9, step: 0.01 }] },
  cinema: { name: 'Barras de cinema', icon: '🎬', group: 'Estilo', def: { amount: 0.5 }, controls: [C.amount] },
  bokeh: { name: 'Luzes desfocadas (bokeh)', icon: '🔆', group: 'Luz', def: { amount: 0.6, speed: 1, count: 18, color: '#ffd59a', react: 0.3 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 4, max: 50, step: 1 }, { key: 'color', label: 'Cor', type: 'color' }, { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 }] },
  neve: { name: 'Neve caindo', icon: '❄️', group: 'Clima', def: { amount: 0.6, speed: 1, count: 120, wind: 0.2 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 20, max: 400, step: 10 }, { key: 'wind', label: 'Vento', min: -1, max: 1, step: 0.05 }] },
  chuvaFx: { name: 'Chuva na tela', icon: '🌧️', group: 'Clima', def: { amount: 0.5, speed: 1, count: 160, wind: 0.15 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 30, max: 500, step: 10 }, { key: 'wind', label: 'Vento', min: -1, max: 1, step: 0.05 }] },
  poeira: { name: 'Poeira dourada no ar', icon: '🌟', group: 'Clima', def: { amount: 0.6, speed: 1, count: 70, color: '#ffe2a6' },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 10, max: 200, step: 5 }, { key: 'color', label: 'Cor', type: 'color' }] },
  aurora: { name: 'Aurora boreal', icon: '🌌', group: 'Luz', def: { amount: 0.55, speed: 1, color: '#46f0b0', color2: '#8a6bff' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor 1', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' }] },
  crt: { name: 'TV antiga (linhas)', icon: '📺', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  vinhetaCor: { name: 'Vinheta colorida', icon: '⭕', group: 'Cor', def: { amount: 0.5, size: 0.5, color: '#3a1d6e' },
    controls: [C.amount, { key: 'size', label: 'Tamanho', min: 0, max: 1, step: 0.01 }, { key: 'color', label: 'Cor', type: 'color' }] },
  respirarLuz: { name: 'Luz respirando', icon: '🫁', group: 'Luz', def: { amount: 0.4, speed: 0.5 }, controls: [C.amount, C.speed] },
};
export const VFX_GROUPS = ['Cor', 'Luz', 'Clima', 'Câmera', 'Estilo', 'Retrô'];

export function newVfx(type) {
  return { id: Math.random().toString(36).slice(2, 9), type, on: true, ...JSON.parse(JSON.stringify(VFX_TYPES[type].def)) };
}

const PRESET_FILTERS = {
  cinema: ['contrast(1.12) saturate(1.1)', [['#ff9b4a', 'soft-light', 0.35], ['#1d6f8a', 'soft-light', 0.25]]],
  quente: ['sepia(0.3) saturate(1.25) hue-rotate(-8deg)', [['#ff9e57', 'soft-light', 0.3]]],
  frio: ['saturate(0.95) hue-rotate(12deg)', [['#4a86ff', 'soft-light', 0.35]]],
  vintage: ['sepia(0.45) contrast(0.9) brightness(1.05) saturate(0.85)', [['#f3d9a4', 'multiply', 0.18]]],
  pb: ['grayscale(1) contrast(1.15)', []],
  sepia: ['sepia(0.95) contrast(1.05)', []],
  sonho: ['brightness(1.08) saturate(0.85) contrast(0.88)', [['#ffc6e8', 'screen', 0.15]]],
  noite: ['brightness(0.78) saturate(0.7) hue-rotate(18deg)', [['#1b2b6b', 'soft-light', 0.45]]],
  neon: ['saturate(1.8) contrast(1.2)', [['#a24bff', 'soft-light', 0.25]]],
  dourado: ['sepia(0.25) saturate(1.3) contrast(1.05)', [['#ffc65a', 'soft-light', 0.4]]],
  tealOrange: ['contrast(1.2) saturate(1.25)', [['#ff8a3d', 'soft-light', 0.45], ['#00707a', 'soft-light', 0.4]]],
  moody: ['brightness(0.85) contrast(1.15) saturate(0.7)', [['#1a3346', 'soft-light', 0.5], ['#0b1420', 'multiply', 0.15]]],
  pastel: ['brightness(1.1) contrast(0.8) saturate(0.75)', [['#ffd6f0', 'soft-light', 0.3], ['#c8f0ff', 'screen', 0.08]]],
  filme: ['sepia(0.18) contrast(1.08) saturate(0.9)', [['#2a4d3a', 'soft-light', 0.25], ['#ffd9a0', 'soft-light', 0.25]]],
  desbotado: ['contrast(0.78) brightness(1.06) saturate(0.8)', [['#3a3550', 'screen', 0.12]]],
  vivo: ['saturate(1.6) contrast(1.1)', []],
  outono: ['sepia(0.2) saturate(1.35) hue-rotate(-14deg)', [['#ff7a2f', 'soft-light', 0.35]]],
  floresta: ['saturate(1.15) hue-rotate(-6deg) contrast(1.05)', [['#2f8a4a', 'soft-light', 0.35]]],
  lavanda: ['saturate(0.85) brightness(1.05)', [['#b08cff', 'soft-light', 0.4]]],
  contraste: ['contrast(1.45) saturate(1.1)', []],
};
// LUT 3D (.cube): guardado reamostrado numa grade 64×64×64 (busca rápida por pixel)
export const LUTS = new Map(); // id -> Uint8Array(64^3*3)
export function parseCube(text) {
  let N = 0, dmin = [0, 0, 0], dmax = [1, 1, 1]; const vals = [];
  for (const raw of text.split(/\r?\n/)) {
    const ln = raw.trim(); if (!ln || ln[0] === '#') continue;
    const up = ln.toUpperCase();
    if (up.startsWith('LUT_3D_SIZE')) { N = parseInt(ln.split(/\s+/)[1], 10); continue; }
    if (up.startsWith('DOMAIN_MIN')) { dmin = ln.split(/\s+/).slice(1, 4).map(Number); continue; }
    if (up.startsWith('DOMAIN_MAX')) { dmax = ln.split(/\s+/).slice(1, 4).map(Number); continue; }
    if (/^[A-Z_]/.test(up)) continue;
    const p = ln.split(/\s+/).map(Number); if (p.length >= 3 && p.every(Number.isFinite)) vals.push(p[0], p[1], p[2]);
  }
  if (!N || N < 2 || N > 256 || vals.length < N * N * N * 3) throw new Error('Arquivo .cube inválido (só LUT 3D).');
  const G = 64, out = new Uint8Array(G * G * G * 3);
  const src = (r, g, b, c) => vals[((b * N + g) * N + r) * 3 + c];
  for (let bi = 0; bi < G; bi++) for (let gi = 0; gi < G; gi++) for (let ri = 0; ri < G; ri++) {
    const fr = ((ri / (G - 1)) - dmin[0]) / ((dmax[0] - dmin[0]) || 1) * (N - 1), fg = ((gi / (G - 1)) - dmin[1]) / ((dmax[1] - dmin[1]) || 1) * (N - 1), fb = ((bi / (G - 1)) - dmin[2]) / ((dmax[2] - dmin[2]) || 1) * (N - 1);
    const r0 = Math.max(0, Math.min(N - 2, Math.floor(fr))), g0 = Math.max(0, Math.min(N - 2, Math.floor(fg))), b0 = Math.max(0, Math.min(N - 2, Math.floor(fb)));
    const kr = Math.max(0, Math.min(1, fr - r0)), kg = Math.max(0, Math.min(1, fg - g0)), kb = Math.max(0, Math.min(1, fb - b0));
    for (let c = 0; c < 3; c++) {
      const v = ((src(r0, g0, b0, c) * (1 - kr) + src(r0 + 1, g0, b0, c) * kr) * (1 - kg) + (src(r0, g0 + 1, b0, c) * (1 - kr) + src(r0 + 1, g0 + 1, b0, c) * kr) * kg) * (1 - kb)
        + ((src(r0, g0, b0 + 1, c) * (1 - kr) + src(r0 + 1, g0, b0 + 1, c) * kr) * (1 - kg) + (src(r0, g0 + 1, b0 + 1, c) * (1 - kr) + src(r0 + 1, g0 + 1, b0 + 1, c) * kr) * kg) * kb;
      out[((bi * G + gi) * G + ri) * 3 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  }
  return out;
}
// curvas: tabela de tons (sombras/meios/luzes) + cor nas sombras e nas luzes, aplicada pixel a pixel
const curveCache = { sig: '', lut: null };
function hexRgb3(hex) { const n = parseInt(String(hex || '#000000').replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function curveLut(o) {
  const sig = [o.amount, o.sombras, o.meios, o.luzes, o.corSombra, o.tomSombra, o.corLuz, o.tomLuz].join('|');
  if (curveCache.sig === sig) return curveCache.lut;
  const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const cs = hexRgb3(o.corSombra), cl = hexRgb3(o.corLuz), A = o.amount ?? 1;
  const g = Math.pow(2, -(o.meios || 0) * 0.9);
  for (let i = 0; i < 256; i++) {
    let x = i / 255;
    x = x + (o.sombras || 0) * 0.35 * Math.pow(1 - x, 2.2);      // levanta/abaixa os escuros
    x = x + (o.luzes || 0) * 0.35 * Math.pow(x, 2.2);            // levanta/abaixa os claros
    x = Math.pow(Math.max(0, Math.min(1, x)), g);                // meios-tons (gama)
    const ws = Math.pow(1 - x, 1.5) * (o.tomSombra || 0), wl = Math.pow(x, 1.5) * (o.tomLuz || 0);
    for (let c = 0; c < 3; c++) {
      const y = x + ws * (cs[c] / 255 - 0.5) * 0.7 + wl * (cl[c] / 255 - 0.5) * 0.7;
      lut[c][i] = Math.round(255 * ((1 - A) * (i / 255) + A * Math.max(0, Math.min(1, y))));
    }
  }
  curveCache.sig = sig; curveCache.lut = lut; return lut;
}

function rgba(hex, a) {
  const hh = hex.replace('#', '');
  const n = parseInt(hh.length === 3 ? hh.split('').map((c) => c + c).join('') : hh, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const scratch = new Map();
function canvasFor(name, W, H) {
  let c = scratch.get(name);
  if (!c) { c = document.createElement('canvas'); scratch.set(name, c); }
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}
let filterOK = null;
function canFilter(ctx) {
  if (filterOK === null) { try { ctx.filter = 'blur(1px)'; filterOK = ctx.filter === 'blur(1px)'; ctx.filter = 'none'; } catch { filterOK = false; } }
  return filterOK;
}
function snapshot(ctx, W, H) {
  const c = canvasFor('snap', W, H);
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.filter = 'none';
  g.drawImage(ctx.canvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function redraw(ctx, src, W, H, alpha = 1, filter = 'none', op = 'source-over') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; if (filter !== 'none' && canFilter(ctx)) ctx.filter = filter;
  ctx.drawImage(src, 0, 0, W, H); ctx.restore();
}
const qL = (f, L) => Math.max(1, Math.round(f * L)) / L;

// partículas que fecham o loop: cada uma percorre a tela um número inteiro de vezes por loop
function loopParticles(n, seed, L, speed) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) out.push({ x: r(), ph: r(), cyc: Math.max(1, Math.round(L * speed * (0.04 + r() * 0.05))), s: r(), w: r() * TAU, k: r() });
  return out;
}
const FX = {
  bokeh(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 91, L, o.speed * 0.5);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1;
      const x = (p.x + 0.04 * Math.sin(TAU * (q + p.w))) * W, y = (1.1 - q * 1.2) * H;
      const rad = M * (0.03 + p.s * 0.07) * (1 + o.react * fd.bass * 0.4);
      const a = o.amount * 0.35 * Math.sin(Math.PI * q) * (0.5 + p.k * 0.5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.7, rgba(o.color, a * 0.6)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  neve(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 17, L, o.speed * 1.4);
    ctx.save(); ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 0.85 * o.amount + 0.1)})`;
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1, y = (q * 1.1 - 0.05) * H;
      const x = ((p.x + o.wind * q * 0.3 + 0.015 * Math.sin(TAU * (q * 3 + p.w))) % 1 + 1) % 1 * W;
      ctx.globalAlpha = 0.4 + p.k * 0.6; ctx.beginPath(); ctx.arc(x, y, (1 + p.s * 3) * S * 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  chuvaFx(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 23, L, o.speed * 4);
    ctx.save(); ctx.strokeStyle = `rgba(210,225,255,${0.25 + 0.45 * o.amount})`; ctx.lineCap = 'round';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1, y = (q * 1.2 - 0.1) * H, len = (18 + p.s * 30) * S;
      const x = ((p.x + o.wind * q * 0.2) % 1 + 1) % 1 * W;
      ctx.lineWidth = (0.8 + p.k * 1.2) * S; ctx.globalAlpha = 0.4 + p.k * 0.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + o.wind * len * 0.5, y + len); ctx.stroke();
    }
    ctx.restore();
  },
  poeira(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 57, L, o.speed * 0.4);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1;
      const x = (p.x + 0.06 * Math.sin(TAU * (q * 2 + p.w))) * W, y = ((p.s + 0.08 * Math.sin(TAU * (q + p.k))) % 1) * H;
      const tw = 0.5 + 0.5 * Math.sin(TAU * (q * 3 + p.w));
      ctx.fillStyle = rgba(o.color, o.amount * (0.25 + 0.6 * tw) * (0.4 + p.k * 0.6));
      ctx.beginPath(); ctx.arc(x, y, (0.8 + p.k * 2.4) * S * 1.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  aurora(ctx, W, H, t, L, fd, o, S) {
    const f = qL(0.03 * o.speed, L), ph = TAU * f * t;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let band = 0; band < 3; band++) {
      const col = band % 2 ? o.color2 : o.color;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * W;
        const y = H * (0.22 + band * 0.08) + Math.sin(i * 0.35 + ph * (1 + band * 0.5) + band) * H * 0.06 + Math.sin(i * 0.12 - ph) * H * 0.05;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.6, rgba(col, 0.28 * o.amount)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; if (canFilter(ctx)) ctx.filter = `blur(${Math.round(18 * S)}px)`; ctx.fill(); ctx.filter = 'none';
    }
    ctx.restore();
  },
  crt(ctx, W, H, t, L, fd, o, S) {
    ctx.save(); ctx.globalAlpha = 0.28 * o.amount; ctx.fillStyle = '#000';
    const step = Math.max(2, Math.round(4 * S));
    for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, Math.max(1, step / 2));
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.7 * o.amount})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(90,255,170,${0.12 * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
  vinhetaCor(ctx, W, H, t, L, fd, o) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.15 + o.size * 0.45), W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, 0.9 * o.amount));
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  respirarLuz(ctx, W, H, t, L, fd, o) {
    const f = qL(0.1 * o.speed, L), v = 0.5 - 0.5 * Math.cos(TAU * f * t);
    ctx.save(); ctx.globalCompositeOperation = v > 0.5 ? 'screen' : 'multiply';
    ctx.fillStyle = v > 0.5 ? `rgba(255,240,220,${(v - 0.5) * 0.5 * o.amount})` : `rgba(40,40,60,${(0.5 - v) * 0.6 * o.amount})`;
    ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  lut(ctx, W, H, t, L, fd, o) {
    const T = LUTS.get(o.lutId); if (!T) return;
    let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
    const px = d.data, A = Math.max(0, Math.min(1, o.amount ?? 1)), B = 1 - A;
    for (let i = 0; i < px.length; i += 4) {
      const k = (((px[i + 2] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i] >> 2)) * 3;
      if (A >= 0.999) { px[i] = T[k]; px[i + 1] = T[k + 1]; px[i + 2] = T[k + 2]; }
      else { px[i] = px[i] * B + T[k] * A; px[i + 1] = px[i + 1] * B + T[k + 1] * A; px[i + 2] = px[i + 2] * B + T[k + 2] * A; }
    }
    ctx.putImageData(d, 0, 0);
  },
  curvas(ctx, W, H, t, L, fd, o) {
    const [lr, lg, lb] = curveLut(o);
    let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) { px[i] = lr[px[i]]; px[i + 1] = lg[px[i + 1]]; px[i + 2] = lb[px[i + 2]]; }
    ctx.putImageData(d, 0, 0);
  },
  filtro(ctx, W, H, t, L, fd, o) {
    const [filter, overlays] = PRESET_FILTERS[o.preset] || PRESET_FILTERS.cinema;
    if (canFilter(ctx)) redraw(ctx, snapshot(ctx, W, H), W, H, o.amount, filter);
    for (const [col, op, a] of overlays) { ctx.save(); ctx.globalCompositeOperation = op; ctx.fillStyle = rgba(col, a * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (!canFilter(ctx) && o.preset === 'pb') { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = rgba('#808080', o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
  ajustes(ctx, W, H, t, L, fd, o) {
    if (canFilter(ctx) && (o.bright !== 1 || o.contrast !== 1 || o.sat !== 1 || o.hue)) {
      const src = snapshot(ctx, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.restore();
      redraw(ctx, src, W, H, o.amount, `brightness(${o.bright}) contrast(${o.contrast}) saturate(${o.sat}) hue-rotate(${o.hue}deg)`);
    }
    if (o.temp) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rgba(o.temp > 0 ? '#ff8a2a' : '#2a7bff', Math.abs(o.temp) * 0.55 * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (o.fade > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighten'; ctx.fillStyle = rgba('#3a3a46', o.fade * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
  duotone(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    const k = canvasFor('duo', W, H), g = k.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = o.color2; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighten'; g.fillStyle = o.color; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    redraw(ctx, k, W, H, o.amount);
  },
  arcoIris(ctx, W, H, t, L, fd, o) {
    if (!canFilter(ctx)) return;
    const f = qL(0.05 * o.speed, L);
    const src = snapshot(ctx, W, H);
    redraw(ctx, src, W, H, o.amount, `hue-rotate(${Math.round(360 * ((f * t) % 1))}deg) saturate(1.2)`);
  },
  pulsoCor(ctx, W, H, t, L, fd, o) {
    const k = (1 - o.react) * 0.35 + o.react * Math.max(0, fd.bass - 0.2) / 0.8;
    if (k <= 0.01) return;
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, Math.min(0.9, k * o.amount)));
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  neblina(ctx, W, H, t, L, fd, o) {
    const f = qL(0.03 * o.speed, L);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const a = TAU * (f * t * (i % 2 ? 1 : -1) + i / 5);
      const x = W * (0.5 + 0.6 * Math.sin(a)), y = H * (0.55 + 0.3 * Math.sin(a * 1 + i));
      const r = Math.max(W, H) * (0.35 + 0.1 * i / 5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(o.color, 0.22 * o.amount)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  },
  raios(ctx, W, H, t, L, fd, o) {
    const f = qL(0.04 * o.speed, L);
    const ox = W * (0.5 + o.angle * 0.6), oy = -H * 0.15;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const ph = TAU * (f * t + i / 7);
      const ang = Math.PI / 2 + o.angle * 0.5 + (i - 3) * 0.12 + 0.03 * Math.sin(ph);
      const len = Math.hypot(W, H) * 1.2, wdt = 0.03 + 0.025 * (0.5 + 0.5 * Math.sin(ph * 2));
      const a = o.amount * (0.12 + 0.1 * Math.sin(ph) + 0.08 * fd.level);
      if (a <= 0) continue;
      const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
      g.addColorStop(0, rgba(o.color, Math.min(0.8, a))); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang - wdt) * len, oy + Math.sin(ang - wdt) * len);
      ctx.lineTo(ox + Math.cos(ang + wdt) * len, oy + Math.sin(ang + wdt) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  vibracao(ctx, W, H, t, L, fd, o, S) {
    const k = o.amount * (1 - o.react + o.react * fd.bass * 1.5) * 14 * S;
    if (k < 0.2) return;
    const f = qL(4 + 10 * o.speed, L);
    const dx = k * Math.sin(TAU * f * t), dy = k * Math.sin(TAU * f * 1.31 * t + 1);
    const src = snapshot(ctx, W, H);
    const z = 1 + k / Math.min(W, H) * 2.5;
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  zoomLento(ctx, W, H, t, L, fd, o) {
    const f = qL(0.04 * o.speed, L);
    const z = 1 + o.amount * 0.15 * (0.5 - 0.5 * Math.cos(TAU * f * t));
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  rotacao(ctx, W, H, t, L, fd, o) {
    const f = qL(0.03 * o.speed, L);
    const a = Math.sin(TAU * f * t) * 0.06 * o.amount;
    const z = 1 + Math.abs(Math.sin(a)) * 1.2 + 0.02;
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  ondulacao(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H);
    const f = qL(0.25 * o.speed, L);
    const amp = (4 + 16 * o.amount * (1 - o.react + o.react * fd.level * 3)) * S;
    const strip = Math.max(2, Math.round(4 * S));
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.globalCompositeOperation = 'source-over';
    for (let y = 0; y < H; y += strip) {
      const dx = amp * Math.sin(TAU * (f * t) + y / (40 * S));
      ctx.drawImage(src, 0, y, W, strip, dx, y, W, strip);
    }
    ctx.restore();
  },
  moldura(ctx, W, H, t, L, fd, o, S) {
    const b = (8 + o.size * 70) * S, r = o.radius * 80 * S;
    ctx.save(); ctx.globalAlpha = o.amount; ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.rect(0, 0, W, H);
    const x = b, y = b, w = W - 2 * b, hh = H - 2 * b;
    ctx.moveTo(x + r, y); ctx.arcTo(x, y, x, y + hh, r); ctx.arcTo(x, y + hh, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x + w, y, r); ctx.arcTo(x + w, y, x, y, r); ctx.closePath();
    ctx.fill('evenodd'); ctx.restore();
  },
  glitch(ctx, W, H, t, L, fd, o, S, frame) {
    const k = o.amount * ((1 - o.react) * 0.3 + o.react * Math.max(0, fd.bass - 0.45) / 0.55);
    if (k < 0.04) return;
    const r = rng(frame * 13 + 5);
    const src = snapshot(ctx, W, H);
    const n = 2 + Math.floor(k * 8);
    for (let i = 0; i < n; i++) {
      const y = r() * H, hh = (6 + r() * 50) * S, dx = (r() - 0.5) * 120 * S * k;
      ctx.drawImage(src, 0, y, W, hh, dx, y, W, hh);
    }
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(0.6, k);
    ctx.drawImage(src, 6 * S * k * 3, 0, W, H); ctx.restore();
  },
  brilhoSuave(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const a = o.amount * (0.6 + o.react * fd.bass * 0.8);
    redraw(ctx, snapshot(ctx, W, H), W, H, Math.min(1, a * 0.8), `blur(${Math.round((6 + 30 * (o.size ?? 0.5)) * S)}px) brightness(1.25)`, 'screen');
  },
  luzes(ctx, W, H, t, L, fd, o) {
    const f = qL(0.05 * o.speed, L);
    const spots = [[o.color, 0.15, 0.2, 0], [o.color2, 0.85, 0.75, 0.33], [o.color, 0.7, 0.1, 0.66]];
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const [col, x0, y0, ph] of spots) {
      const a = TAU * (f * t + ph);
      const x = W * (x0 + 0.18 * Math.sin(a)), y = H * (y0 + 0.15 * Math.cos(a * 1));
      const r = Math.max(W, H) * (0.45 + 0.15 * Math.sin(a + 1));
      const k = o.amount * (0.35 + 0.25 * Math.sin(a * 2 + ph * 5) + 0.15 * fd.level);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col, Math.max(0, k))); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  },
  flash(ctx, W, H, t, L, fd, o) {
    const k = Math.max(0, fd.bass - 0.55) / 0.45;
    if (k <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba(o.color, Math.min(0.8, k * k * o.amount)); ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  estrelas(ctx, W, H, t, L, fd, o, S) {
    const r = rng(4242), n = o.count | 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = o.color;
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, f = qL(0.1 + r() * 0.35, L), ph = r();
      const tw = Math.max(0, Math.sin(TAU * (f * t + ph))) ** 6;
      const s = (3 + r() * 9) * S * (0.4 + tw) * (1 + fd.level * 0.5);
      if (tw < 0.02) continue;
      ctx.globalAlpha = Math.min(1, tw * o.amount);
      ctx.beginPath();
      ctx.moveTo(x, y - s * 2); ctx.quadraticCurveTo(x, y, x + s * 2, y); ctx.quadraticCurveTo(x, y, x, y + s * 2); ctx.quadraticCurveTo(x, y, x - s * 2, y); ctx.quadraticCurveTo(x, y, x, y - s * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  zoomBatida(ctx, W, H, t, L, fd, o) {
    const z = 1 + o.amount * 0.09 * fd.bass ** 1.5;
    if (z < 1.001) return;
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  tremor(ctx, W, H, t, L, fd, o, S) {
    const k = o.amount * Math.max(0, fd.bass - 0.3) * 30 * S;
    if (k < 0.3) return;
    const f = qL(9, L);
    const dx = k * Math.sin(TAU * f * t), dy = k * Math.cos(TAU * f * 1.37 * t);
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(1.03, 1.03); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  balanco(ctx, W, H, t, L, fd, o) {
    const f = qL(0.06 * o.speed, L);
    const a = TAU * f * t;
    const src = snapshot(ctx, W, H);
    const z = 1.06 + 0.04 * o.amount;
    ctx.save(); ctx.globalCompositeOperation = 'copy';
    ctx.translate(W / 2 + Math.sin(a) * W * 0.015 * o.amount, H / 2 + Math.sin(2 * a) * H * 0.012 * o.amount);
    ctx.rotate(Math.sin(a) * 0.012 * o.amount); ctx.scale(z, z);
    ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  caleidoscopio(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    const k = canvasFor('kal', W, H), g = k.getContext('2d');
    g.clearRect(0, 0, W, H);
    const f = qL(0.02 + o.spin * 0.08, L);
    const R = Math.hypot(W, H) / 2, slices = 8;
    g.save(); g.translate(W / 2, H / 2); g.rotate(TAU * f * t * (o.spin > 0 ? 1 : 0));
    for (let i = 0; i < slices; i++) {
      g.save(); g.rotate((TAU / slices) * i); if (i % 2) g.scale(1, -1);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / slices - 0.01, Math.PI / slices + 0.01); g.closePath(); g.clip();
      g.drawImage(src, -W * 0.25, -H / 2, W, H);
      g.restore();
    }
    g.restore();
    redraw(ctx, k, W, H, o.amount);
  },
  espelho(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalAlpha = o.amount;
    if (o.mode === 'v') { ctx.beginPath(); ctx.rect(0, H / 2, W, H / 2); ctx.clip(); ctx.translate(0, H); ctx.scale(1, -1); }
    else { ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip(); ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, 0, 0, W, H); ctx.restore();
  },
  pixel(ctx, W, H, t, L, fd, o) {
    const block = Math.max(2, Math.round(2 + o.amount * 30 * Math.min(W, H) / 1080));
    const w = Math.max(1, Math.round(W / block)), hh = Math.max(1, Math.round(H / block));
    const sm = canvasFor('pix', w, hh), g = sm.getContext('2d');
    g.imageSmoothingEnabled = true; g.drawImage(ctx.canvas, 0, 0, w, hh);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(sm, 0, 0, W, H); ctx.restore();
  },
  rgb(ctx, W, H, t, L, fd, o, S) {
    const d = (2 + o.amount * 10 * (1 - o.react + o.react * fd.bass * 1.6)) * S;
    if (d < 0.5) return;
    const src = snapshot(ctx, W, H);
    const red = canvasFor('red', W, H), rg = red.getContext('2d');
    const cy = canvasFor('cyan', W, H), cg = cy.getContext('2d');
    for (const [g, col] of [[rg, '#ff0000'], [cg, '#00ffff']]) {
      g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(cy, -d, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(red, d, 0); ctx.restore();
  },
  vhs(ctx, W, H, t, L, fd, o, S, frame) {
    const r = rng(frame * 31 + 7);
    const src = snapshot(ctx, W, H);
    // faixas deslocadas
    const bands = 2 + Math.floor(r() * 3);
    for (let i = 0; i < bands; i++) {
      if (r() > o.amount) continue;
      const y = r() * H, hh = (4 + r() * 30) * S, dx = (r() - 0.5) * 40 * S * o.amount;
      ctx.drawImage(src, 0, y, W, hh, dx, y, W, hh);
    }
    // linhas de varredura
    ctx.save(); ctx.globalAlpha = 0.18 * o.amount; ctx.fillStyle = '#000';
    const step = Math.max(2, Math.round(3 * S));
    for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, Math.max(1, step / 2));
    ctx.restore();
    // ruído de cor e faixa de rolagem
    const yb = ((t / L) * qL(0.5, L) * L % 1) * H;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const g = ctx.createLinearGradient(0, yb - 40 * S, 0, yb + 40 * S);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.08 * o.amount})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, yb - 40 * S, W, 80 * S);
    ctx.fillStyle = `rgba(255,0,120,${0.05 * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
  filmeAntigo(ctx, W, H, t, L, fd, o, S, frame) {
    const r = rng(frame * 17 + 3);
    ctx.save();
    // tremulação de brilho
    ctx.fillStyle = `rgba(0,0,0,${(0.05 + r() * 0.12) * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#e8d2a8', 0.35 * o.amount); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // arranhões verticais
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * o.amount})`; ctx.lineWidth = Math.max(1, S);
    const n = Math.floor(r() * 3 * o.amount + 0.5);
    for (let i = 0; i < n; i++) { const x = r() * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (r() - 0.5) * 10 * S, H); ctx.stroke(); }
    // poeira
    ctx.fillStyle = `rgba(20,15,10,${0.6 * o.amount})`;
    for (let i = 0; i < 12 * o.amount; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * H, (0.8 + r() * 2.5) * S, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  bordas(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const src = snapshot(ctx, W, H);
    const b = canvasFor('blur', W, H), g = b.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.filter = `blur(${Math.round(4 + o.amount * 18 * S)}px)`; g.drawImage(src, 0, 0); g.filter = 'none';
    // máscara: centro nítido
    g.globalCompositeOperation = 'destination-out';
    const rad = Math.min(W, H) * (0.2 + o.size * 0.6);
    const gr = g.createRadialGradient(W / 2, H / 2, rad * 0.6, W / 2, H / 2, rad * 1.2);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    ctx.drawImage(b, 0, 0);
  },
  cinema(ctx, W, H, t, L, fd, o) {
    const target = W / H > 1 ? W / 2.39 : H * 0.82;
    const bar = Math.max(0, (H - target) / 2) * o.amount * 2;
    const b = W / H > 1 ? bar : (H - target) / 2 * o.amount;
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); ctx.restore();
  },
};

// efeitos que só mudam a cor de cada pixel (sem tempo, som nem vizinhos): podem virar uma tabela de cores
const COLOR_ONLY = new Set(['filtro', 'ajustes', 'curvas', 'lut', 'duotone']);
const colorKey = (o) => JSON.stringify(o, (k, v) => (k === 'on' || k === 't0' || k === 't1' || k === 'anIn' || k === 'anOut' || k === 'anDur' ? undefined : v));
const runColor = (g, w, h, o) => FX[o.type](g, w, h, 0, 1, null, o, 1, 0);

/** Aplica os efeitos de vídeo ativos ao quadro que já está no canvas. */
export function applyVfx(ctx, W, H, t, L, fd, list, frame = 0) {
  const S = Math.min(W, H) / 1080;
  const act = (list || []).filter((o) => o.on && FX[o.type] && o.amount > 0 && !(o.type === 'lut' && !LUTS.get(o.lutId)));
  for (let i = 0; i < act.length; i++) {
    const o = act[i];
    if (COLOR_ONLY.has(o.type)) {
      // junta os efeitos de cor seguidos e aplica todos de uma vez pela placa de vídeo
      let j = i; while (j < act.length && COLOR_ONLY.has(act[j].type)) j++;
      if (gradeFast(ctx, W, H, act.slice(i, j), colorKey, runColor)) { i = j - 1; continue; }
    }
    ctx.save();
    try { FX[o.type](ctx, W, H, t, L, fd, o, S, frame); } catch (e) { console.warn('efeito', o.type, e); }
    ctx.restore();
  }
}
