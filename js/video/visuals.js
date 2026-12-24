// Brisa Lab Studio — efeitos visuais reativos ao som (desenho em canvas 2D).
// Tudo depende só do tempo dentro do loop e da tabela de análise, então o
// vídeo fecha o loop perfeitamente.
import { rng } from '../audio/dsp.js';
import { applyVfx } from './vfx.js';
import { SOM_TYPES, SOM_DRAW } from './viz-som.js';
import { animated } from './anima.js';
import { TEXT_DEF, SHAPE_DEF, IMAGE_DEF, drawText, drawShape, drawImageEl, wrapLayer, timing } from './elements.js';

const TAU = Math.PI * 2;

const common = (o) => ({ on: true, color: '#ffffff', color2: '#9fd8ff', x: 0.5, y: 0.5, size: 0.6, opacity: 0.85, intensity: 0.7, ...o });

export const LAYER_TYPES = {
  barras: { name: 'Barras de espectro', def: common({ y: 0.86, size: 0.7, count: 64, mirror: false }),
    extra: [{ key: 'count', label: 'Quantidade', type: 'range', min: 16, max: 128, step: 4 }, { key: 'mirror', label: 'Espelhar', type: 'check' }] },
  classico: { name: 'Clássico (LED com picos)', def: common({ y: 0.86, size: 0.6, color: '#36f2a0', color2: '#ff5a5a', count: 32 }),
    extra: [{ key: 'count', label: 'Colunas', type: 'range', min: 12, max: 64, step: 2 }] },
  onda: { name: 'Linha de onda', def: common({ y: 0.5, size: 0.8, thick: 3 }),
    extra: [{ key: 'thick', label: 'Espessura', type: 'range', min: 1, max: 12, step: 1 }] },
  circulo: { name: 'Círculo radial', def: common({ size: 0.45, mode: 'barras' }),
    extra: [{ key: 'mode', label: 'Estilo', type: 'select', options: [{ v: 'barras', t: 'Barras' }, { v: 'onda', t: 'Onda' }, { v: 'pontos', t: 'Pontos' }] }] },
  pulso: { name: 'Pulso suave (graves)', def: common({ size: 0.5, opacity: 0.5, color: '#ffd9a8' }), extra: [] },
  montanhas: { name: 'Montanhas de som', def: common({ y: 0.9, size: 0.9, opacity: 0.55 }), extra: [] },
  formas: { name: 'Formas abstratas', def: common({ size: 0.5, opacity: 0.7, color: '#b48cff', color2: '#5ee7ff', count: 3 }),
    extra: [{ key: 'count', label: 'Camadas', type: 'range', min: 1, max: 6, step: 1 }] },
  mandala: { name: 'Mandala', def: common({ size: 0.55, opacity: 0.75, color: '#ffd27a', color2: '#ff8a3d', count: 12, rings: 3 }),
    extra: [{ key: 'count', label: 'Pétalas', type: 'range', min: 4, max: 24, step: 1 }, { key: 'rings', label: 'Anéis', type: 'range', min: 1, max: 6, step: 1 }] },
  particulas: { name: 'Partículas / vaga-lumes', def: common({ size: 0.5, opacity: 0.8, color: '#fff3c4', count: 60, style: 'bokeh' }),
    extra: [{ key: 'count', label: 'Quantidade', type: 'range', min: 10, max: 300, step: 10 },
      { key: 'style', label: 'Estilo', type: 'select', options: [{ v: 'bokeh', t: 'Bokeh' }, { v: 'vagalumes', t: 'Vaga-lumes' }, { v: 'poeira', t: 'Poeira subindo' }, { v: 'neve', t: 'Neve' }] }] },
  chuva: { name: 'Chuva visual', def: common({ size: 0.5, opacity: 0.35, color: '#cfe8ff', count: 220, angle: 0.15 }),
    extra: [{ key: 'count', label: 'Gotas', type: 'range', min: 40, max: 600, step: 20 }, { key: 'angle', label: 'Inclinação', type: 'range', min: -0.6, max: 0.6, step: 0.05 }] },
  texto: { name: 'Texto', def: common({ ...TEXT_DEF, y: 0.14, size: 0.5, intensity: 0, color2: '#ffd9a8' }), extra: [] },
  imagem: { name: 'Imagem', def: common({ ...IMAGE_DEF, size: 0.6, intensity: 0, opacity: 1 }), extra: [] },
  forma: { name: 'Forma', def: common({ ...SHAPE_DEF, size: 1, intensity: 0, color: '#ffd9a8', color2: '#9d8cff', opacity: 0.9 }), extra: [] },
};

export const COMMON_CONTROLS = [
  { key: 'color', label: 'Cor', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' },
  { key: 'x', label: 'Posição X', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'y', label: 'Posição Y', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'size', label: 'Tamanho', type: 'range', min: 0.05, max: 1.5, step: 0.01 },
  { key: 'opacity', label: 'Transparência', type: 'range', min: 0, max: 1, step: 0.01 },
  { key: 'intensity', label: 'Intensidade', type: 'range', min: 0, max: 1.5, step: 0.01 },
];

export const BG_DEFAULTS = {
  fit: 'cover', zoom: 0.3, pulse: 0.2, shake: 0, darken: 0.15, blur: 0, tint: '#1a2a4a', tintAmt: 0,
  vignette: 0.4, grain: 0.15, gradA: '#141b2d', gradB: '#3b2f5c',
  // v1.16: edição da mídia (enquadramento, cor, vídeo) e movimento animado
  posX: 0, posY: 0, scale: 1, rot: 0, flipH: false, flipV: false,
  bright: 1, contrast: 1, sat: 1, hue: 0,
  vloop: 'normal', vspeed: 1, vstart: 0, vend: 0, vramp: 'nenhuma', vrampAmt: 0.6, stab: false, stabAmt: 0.8, vaudio: false, vavol: 0.8,
  motion: 'nenhum', mAmt: 0.5, mSpeed: 1, hand: 0,
};
/** Valores da edição da mídia que voltam ao padrão com "Restaurar". */
export const MEDIA_EDIT_KEYS = ['posX', 'posY', 'scale', 'rot', 'flipH', 'flipV', 'bright', 'contrast', 'sat', 'hue', 'vloop', 'vspeed', 'vstart', 'vend', 'vramp', 'vrampAmt', 'stab', 'stabAmt', 'motion', 'mAmt', 'mSpeed', 'hand'];

/** Movimentos animados do fundo. oneWay: vai num sentido só (a volta é uma emenda suave). */
export const MOTIONS = {
  nenhum: { name: 'Parado', icon: '⏸️' },
  zoomIn: { name: 'Zoom in', icon: '🔍', oneWay: true },
  zoomOut: { name: 'Zoom out', icon: '🔎', oneWay: true },
  zoomVV: { name: 'Zoom vai e volta', icon: '🔭' },
  panLR: { name: 'Mover →', icon: '➡️', oneWay: true },
  panRL: { name: 'Mover ←', icon: '⬅️', oneWay: true },
  panUp: { name: 'Subir ↑', icon: '⬆️', oneWay: true },
  panDown: { name: 'Descer ↓', icon: '⬇️', oneWay: true },
  panVV: { name: 'Vai e volta ↔', icon: '↔️' },
  deriva: { name: 'Flutuar em círculo', icon: '🌀' },
  balanco: { name: 'Balançar', icon: '🎐' },
  respirar: { name: 'Respirar (pulsar)', icon: '🫁' },
  tremer: { name: 'Tremer', icon: '📳' },
  terremoto: { name: 'Terremoto', icon: '💥' },
  kenBurns: { name: 'Ken Burns ↘', icon: '🧭', oneWay: true },
  mergulho: { name: 'Mergulho (zoom girando)', icon: '🌀', oneWay: true },
  orbita: { name: 'Órbita', icon: '🪐' },
  inclinar: { name: 'Inclinar ↺↻', icon: '📐' },
  zoomPulso: { name: 'Zoom em pulsos', icon: '🥁' },
  subirZoom: { name: 'Subir com zoom ↑', icon: '🚁', oneWay: true },
};

/** Posição da câmera do fundo no instante t (z = zoom, x/y em fração da tela, r = giro). */
function motionAt(type, A, p, q, L, sp) {
  const c = (x) => 0.5 - 0.5 * Math.cos(TAU * x);
  if (MOTIONS[type]?.oneWay) p = 0.1 + 0.8 * p; // margem para a emenda do loop
  const nz = (f1, f2, ph) => Math.sin(TAU * f1 * q + ph) * 0.6 + Math.sin(TAU * f2 * q + ph * 2.3) * 0.4;
  switch (type) {
    case 'zoomIn': return { z: 1 + A * 0.3 * p, x: 0, y: 0, r: 0 };
    case 'zoomOut': return { z: 1 + A * 0.3 * (1 - p), x: 0, y: 0, r: 0 };
    case 'zoomVV': return { z: 1 + A * 0.3 * c(p), x: 0, y: 0, r: 0 };
    case 'panLR': return { z: 1 + A * 0.3, x: (0.5 - p) * A * 0.22, y: 0, r: 0 };
    case 'panRL': return { z: 1 + A * 0.3, x: (p - 0.5) * A * 0.22, y: 0, r: 0 };
    case 'panUp': return { z: 1 + A * 0.3, x: 0, y: (p - 0.5) * A * 0.22, r: 0 };
    case 'panDown': return { z: 1 + A * 0.3, x: 0, y: (0.5 - p) * A * 0.22, r: 0 };
    case 'panVV': return { z: 1 + A * 0.25, x: Math.sin(TAU * p) * A * 0.11, y: 0, r: 0 };
    case 'deriva': return { z: 1 + A * 0.16, x: Math.cos(TAU * p) * A * 0.06, y: Math.sin(TAU * p) * A * 0.06, r: 0 };
    case 'balanco': return { z: 1 + A * 0.12, x: 0, y: 0, r: Math.sin(TAU * p) * A * 0.06 };
    case 'respirar': return { z: 1 + A * 0.1 * c(p), x: 0, y: 0, r: 0 };
    case 'tremer': {
      const f1 = Math.max(1, Math.round(L * 1.7 * sp)), f2 = Math.max(1, Math.round(L * 3.1 * sp));
      return { z: 1 + A * 0.05, x: A * 0.012 * nz(f1, f2, 0), y: A * 0.012 * nz(f2, f1 * 2, 1.7), r: A * 0.004 * nz(f1, f2, 3.1) };
    }
    case 'terremoto': {
      const f1 = Math.max(1, Math.round(L * 7 * sp)), f2 = Math.max(1, Math.round(L * 11 * sp));
      return { z: 1 + A * 0.12, x: A * 0.04 * nz(f1, f2, 0), y: A * 0.04 * nz(f2, f1, 1.1), r: A * 0.012 * nz(f2, f1, 2.2) };
    }
    case 'kenBurns': return { z: 1.05 + A * 0.25 * p, x: (0.5 - p) * A * 0.12, y: (0.5 - p) * A * 0.08, r: 0 };
    case 'mergulho': return { z: 1.05 + A * 0.4 * p, x: 0, y: 0, r: A * 0.06 * (p - 0.5) };
    case 'orbita': return { z: 1 + A * 0.22, x: Math.cos(TAU * p) * A * 0.08, y: Math.sin(TAU * p) * A * 0.05, r: Math.sin(TAU * p) * A * 0.02 };
    case 'inclinar': return { z: 1 + A * 0.18, x: 0, y: 0, r: Math.sin(TAU * p) * A * 0.09 };
    case 'zoomPulso': { const u = (p * 4) % 1; return { z: 1.02 + A * 0.12 * Math.exp(-u * 6), x: 0, y: 0, r: 0 }; }
    case 'subirZoom': return { z: 1.1 + A * 0.3 * p, x: 0, y: (p - 0.5) * A * 0.14, r: 0 };
    default: return { z: 1, x: 0, y: 0, r: 0 };
  }
}

export function newLayer(type) {
  return { id: Math.random().toString(36).slice(2, 9), type, ...JSON.parse(JSON.stringify(LAYER_TYPES[type].def)) };
}

function rgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const cacheR = new Map();
function rands(key, count, seed) {
  const k = key + count + ':' + seed;
  if (!cacheR.has(k)) { const r = rng(seed); cacheR.set(k, Array.from({ length: count }, () => [r(), r(), r(), r(), r(), r()])); }
  return cacheR.get(k);
}

let grainTiles = null;
function grain() {
  if (grainTiles) return grainTiles;
  const r = rng(99);
  grainTiles = [0, 1, 2, 3].map(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); const im = g.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = 100 + r() * 155; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  });
  return grainTiles;
}

let filterOK = null;
function supportsFilter(ctx) {
  if (filterOK === null) { try { ctx.filter = 'blur(1px)'; filterOK = ctx.filter === 'blur(1px)'; ctx.filter = 'none'; } catch { filterOK = false; } }
  return filterOK;
}

function drawImageFit(ctx, img, W, H, mode) {
  if (!img) return;
  const iw = img.videoWidth || img.width, ih = img.videoHeight || img.height;
  if (!iw || !ih) return;
  if (mode === 'fill') { ctx.drawImage(img, 0, 0, W, H); return; }
  const s = mode === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
  const w = iw * s, h = ih * s;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

/** Desenha a mídia do fundo com enquadramento, posição, escala, giro e espelho. */
function drawMedia(ctx, img, W, H, mode, bg, st) {
  if (!img) return;
  const iw = img.videoWidth || img.width, ih = img.videoHeight || img.height;
  if (!iw || !ih) return;
  const rot = ((bg.rot || 0) % 360 + 360) % 360, side = rot === 90 || rot === 270;
  const bw = side ? H : W, bh = side ? W : H;
  let sw, sh;
  if (mode === 'fill') { sw = bw; sh = bh; } else {
    const k = mode === 'contain' ? Math.min(bw / iw, bh / ih) : Math.max(bw / iw, bh / ih);
    sw = iw * k; sh = ih * k;
  }
  const sc = bg.scale || 1;
  ctx.save();
  ctx.translate(W / 2 + (bg.posX || 0) * W * 0.5, H / 2 + (bg.posY || 0) * H * 0.5);
  if (rot) ctx.rotate(rot * Math.PI / 180);
  ctx.scale((bg.flipH ? -1 : 1) * sc, (bg.flipV ? -1 : 1) * sc);
  if (st) { ctx.scale(st.z, st.z); ctx.translate(st.dx * sw, st.dy * sh); }
  ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();
}

/** Recorte das transições com forma (cortinas, losango, coração, relógio...). p: 0 = nada da mídia nova … 1 = tela toda. */
function clipShape(ctx, W, H, c) {
  const p = Math.max(0, Math.min(1, c.p)), D = Math.hypot(W, H);
  ctx.beginPath();
  switch (c.k) {
    case 'wipe': if (c.dir === 'l') ctx.rect(W * (1 - p), 0, W * p, H); else if (c.dir === 'u') ctx.rect(0, H * (1 - p), W, H * p); else ctx.rect(0, 0, W, H * p); break;
    case 'diag': { const d = p * (W + H); ctx.moveTo(0, 0); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.closePath(); break; }
    case 'abrir': ctx.rect(W / 2 * (1 - p), 0, W * p, H); break;
    case 'box': ctx.rect(W / 2 * (1 - p), H / 2 * (1 - p), W * p, H * p); break;
    case 'losango': ctx.moveTo(W / 2, H / 2 - p * H); ctx.lineTo(W / 2 + p * W, H / 2); ctx.lineTo(W / 2, H / 2 + p * H); ctx.lineTo(W / 2 - p * W, H / 2); ctx.closePath(); break;
    case 'coracao': { const r = Math.max(0.5, p * D * 1.15); ctx.save(); ctx.translate(W / 2, H / 2 + r * 0.1); ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.3, 0, -r * 0.75, -r * 1.05, 0, -r * 0.4); ctx.bezierCurveTo(r * 0.75, -r * 1.05, r * 1.3, 0, 0, r * 0.9); ctx.restore(); break; }
    case 'estrela': { const R = Math.max(0.5, p * D * 1.1); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.5 : R; ctx.lineTo(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr); } ctx.closePath(); break; }
    case 'relogio': if (p > 0.001) { ctx.moveTo(W / 2, H / 2); ctx.arc(W / 2, H / 2, D, -Math.PI / 2, -Math.PI / 2 + p * TAU); ctx.closePath(); } break;
    case 'persiana': { const n = 8; for (let i = 0; i < n; i++) ctx.rect(0, i * H / n, W, H / n * p); break; }
    case 'listras': { const n = 10; for (let i = 0; i < n; i++) ctx.rect(i * W / n, i % 2 ? 0 : H * (1 - p), W / n + 1, H * p); break; }
    case 'xadrez': { const nx = 8, ny = Math.max(2, Math.round(8 * H / W)), cw = W / nx, ch = H / ny;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const r = (Math.sin((x * 12.9898 + y * 78.233) * 43.17) * 43758.5453) % 1, k = Math.max(0, Math.min(1, (p - Math.abs(r) * 0.6) / 0.4)); if (k > 0) ctx.rect(x * cw + cw * (1 - k) / 2, y * ch + ch * (1 - k) / 2, cw * k + 0.5, ch * k + 0.5); } break; }
    default: ctx.rect(0, 0, W, H);
  }
  ctx.clip();
}

function drawBackground(ctx, W, H, t, L, fd, bg, bgLayers, frameIdx) {
  const ph = TAU * t / L;
  const S = Math.min(W, H) / 1080;
  if (!bgLayers.length) {
    const a = ph;
    const g = ctx.createLinearGradient(W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * H, W / 2 - Math.cos(a) * W, H / 2 - Math.sin(a) * H);
    g.addColorStop(0, bg.gradA); g.addColorStop(1, bg.gradB);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (bgLayers.some((l) => l.o)) {
    // sequência de mídias: cada uma com a própria edição
    let i = 0, flash = null;
    if (bgLayers.some((l) => l.tr)) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    while (i < bgLayers.length) {
      const o = bgLayers[i].o, tr = bgLayers[i].tr; let j = i; while (j < bgLayers.length && bgLayers[j].o === o) j++;
      const ob = o ? { ...o, darken: 0, tintAmt: 0 } : bg;
      if (tr) {
        ctx.save();
        if (tr.dx || tr.dy) ctx.translate((tr.dx || 0) * W, (tr.dy || 0) * H);
        if (tr.sc || tr.rot) { ctx.translate(W / 2, H / 2); if (tr.rot) ctx.rotate(tr.rot); if (tr.sc) ctx.scale(tr.sc, tr.sc); ctx.translate(-W / 2, -H / 2); }
        if (tr.wipe != null) { ctx.beginPath(); ctx.rect(0, 0, W * tr.wipe, H); ctx.clip(); }
        if (tr.clip) clipShape(ctx, W, H, tr.clip);
        if (tr.iris != null) { ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.max(0.5, tr.iris * Math.hypot(W, H) / 2), 0, TAU); ctx.clip(); }
        if (tr.blur) ob.blur = Math.max(ob.blur || 0, tr.blur * 0.8);
        if (tr.fl) flash = tr.fl;
      }
      // v2.0: na montagem por cenas o movimento corre no tempo da própria cena
      const sl = bgLayers[i].len ? bgLayers[i] : null;
      drawMediaLayers(ctx, W, H, sl ? sl.u : t, sl ? sl.len : L, fd, ob, bgLayers.slice(i, j));
      if (tr) ctx.restore();
      i = j;
    }
    if (flash?.a > 0.001) { ctx.fillStyle = rgba(flash.c, flash.a); ctx.fillRect(0, 0, W, H); }
  } else drawMediaLayers(ctx, W, H, t, L, fd, bg, bgLayers);
  if (bg.darken > 0) { ctx.fillStyle = `rgba(0,0,0,${bg.darken * 0.75})`; ctx.fillRect(0, 0, W, H); }
  if (bg.tintAmt > 0) { ctx.fillStyle = rgba(bg.tint, bg.tintAmt * 0.45); ctx.fillRect(0, 0, W, H); }
}

function drawMediaLayers(ctx, W, H, t, L, fd, bg, bgLayers) {
  const ph = TAU * t / L;
  const S = Math.min(W, H) / 1080;
  {
    const zoom = 1 + bg.zoom * 0.08 * (0.5 - 0.5 * Math.cos(ph)) + bg.pulse * 0.035 * fd.bass;
    const qShake = Math.max(1, Math.round(L * 5)) / L, qShake2 = Math.max(1, Math.round(L * 6.5)) / L; // ciclos inteiros por loop
    const sx = bg.zoom * 0.015 * W * Math.sin(ph) + bg.shake * 0.006 * W * fd.bass * Math.sin(TAU * qShake * t);
    const sy = bg.zoom * 0.01 * H * Math.sin(2 * ph) + bg.shake * 0.006 * H * fd.bass * Math.cos(TAU * qShake2 * t);
    const canF = supportsFilter(ctx);
    const colorF = (bg.bright ?? 1) !== 1 || (bg.contrast ?? 1) !== 1 || (bg.sat ?? 1) !== 1 || (bg.hue || 0) !== 0
      ? `brightness(${bg.bright ?? 1}) contrast(${bg.contrast ?? 1}) saturate(${bg.sat ?? 1}) hue-rotate(${bg.hue || 0}deg)` : '';
    if (bg.fit === 'contain-blur') {
      ctx.save();
      if (canF) ctx.filter = `blur(${Math.round(40 * S)}px) brightness(0.6) ${colorF}`;
      for (const l of bgLayers) { ctx.globalAlpha = l.a; drawImageFit(ctx, l.img, W, H, 'cover'); }
      ctx.restore();
      if (!canF) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H); }
    }
    // movimento animado: ciclos inteiros por loop (fecha o loop sem pulo)
    const mt = bg.motion && bg.motion !== 'nenhum' ? bg.motion : null;
    const A = bg.mAmt ?? 0.5, msp = bg.mSpeed ?? 1;
    const cyc = Math.max(1, Math.round((L * msp) / 20));
    const q = ((t / L) % 1 + 1) % 1, p = (q * cyc) % 1;
    const hand = bg.hand || 0;
    const handM = hand ? motionAt('tremer', hand, 0, q, L, 0.6) : null;
    const mode = bg.fit === 'contain-blur' ? 'contain' : bg.fit;
    const pass = (m, alphaMul) => {
      ctx.save();
      ctx.translate(W / 2 + sx + (m.x + (handM?.x || 0)) * W, H / 2 + sy + (m.y + (handM?.y || 0)) * H);
      if (m.r || handM?.r) ctx.rotate(m.r + (handM?.r || 0));
      const z = zoom * m.z * (handM ? handM.z : 1);
      ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      const f = [bg.blur > 0 ? `blur(${(bg.blur * 20 * S).toFixed(1)}px)` : '', colorF].filter(Boolean).join(' ');
      if (f && canF) ctx.filter = f;
      for (const l of bgLayers) { ctx.globalAlpha = l.a * alphaMul; drawMedia(ctx, l.img, W, H, mode, bg, l.st); }
      ctx.restore();
    };
    const m0 = mt ? motionAt(mt, A, p, q, L, msp) : { z: 1, x: 0, y: 0, r: 0 };
    pass(m0, 1);
    // nos movimentos de um sentido só, o fim do ciclo se funde com o começo do próximo
    if (mt && MOTIONS[mt]?.oneWay && p > 0.85 && !(bg.mont && cyc === 1)) pass(motionAt(mt, A, p - 1, q, L, msp), Math.sin(((p - 0.85) / 0.15) * Math.PI / 2) ** 2);
  }
}

function drawPost(ctx, W, H, bg, frameIdx) {
  if (bg.vignette > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${bg.vignette * 0.85})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (bg.grain > 0) {
    const tiles = grain();
    const tile = tiles[frameIdx % 4];
    ctx.save();
    ctx.globalAlpha = bg.grain * 0.22; ctx.globalCompositeOperation = 'overlay';
    const pat = ctx.createPattern(tile, 'repeat');
    const r = rng(frameIdx + 7);
    ctx.translate(-Math.floor(r() * 256), -Math.floor(r() * 256));
    ctx.fillStyle = pat; ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }
}

function grad(ctx, x0, y0, x1, y1, c1, c2, a) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(c1, a)); g.addColorStop(1, rgba(c2, a));
  return g;
}

function sampleBands(bands, count) {
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const p = (i / count) * (bands.length - 1), k = Math.floor(p), f = p - k;
    out[i] = bands[k] * (1 - f) + (bands[Math.min(k + 1, bands.length - 1)]) * f;
  }
  return out;
}

const DRAW = {
  barras(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, w = W * o.size, x0 = W * o.x - w / 2, y = H * o.y, maxH = H * 0.3 * o.size * o.intensity;
    const v = sampleBands(fd.bands, n);
    const bw = w / n, gap = bw * 0.28;
    ctx.fillStyle = grad(ctx, 0, y, 0, y - maxH, o.color, o.color2, o.opacity);
    for (let i = 0; i < n; i++) {
      const h = Math.max(2 * S, v[i] * maxH);
      const x = x0 + i * bw + gap / 2, bwi = bw - gap;
      if (o.mirror) roundRect(ctx, x, y - h / 2, bwi, h, bwi / 2);
      else roundRect(ctx, x, y - h, bwi, h, Math.min(bwi / 2, h / 2));
    }
  },
  classico(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, w = W * o.size, x0 = W * o.x - w / 2, y = H * o.y, maxH = H * 0.32 * o.size * Math.max(0.3, o.intensity);
    const v = sampleBands(fd.bands, n), pk = sampleBands(fd.peaks, n);
    const bw = w / n, segs = 16, sh = maxH / segs;
    for (let i = 0; i < n; i++) {
      const lit = Math.round(v[i] * segs * Math.min(1, o.intensity * 1.2));
      for (let s = 0; s < lit; s++) {
        ctx.fillStyle = mixHex(o.color, o.color2, s / segs, o.opacity);
        ctx.fillRect(x0 + i * bw + bw * 0.1, y - (s + 1) * sh + sh * 0.15, bw * 0.8, sh * 0.7);
      }
      const p = Math.round(pk[i] * segs * Math.min(1, o.intensity * 1.2));
      ctx.fillStyle = rgba(o.color2, o.opacity);
      ctx.fillRect(x0 + i * bw + bw * 0.1, y - (p + 1) * sh - sh * 0.2, bw * 0.8, sh * 0.35);
    }
  },
  onda(ctx, W, H, t, L, fd, o, S) {
    const w = W * o.size, x0 = W * o.x - w / 2, y = H * o.y, amp = H * 0.15 * o.size * o.intensity;
    ctx.save();
    ctx.lineWidth = o.thick * S * 1.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = grad(ctx, x0, 0, x0 + w, 0, o.color, o.color2, o.opacity);
    ctx.shadowColor = rgba(o.color2, o.opacity); ctx.shadowBlur = 16 * S;
    ctx.beginPath();
    const n = fd.wave.length;
    for (let i = 0; i < n; i++) {
      const edge = Math.sin(Math.PI * i / (n - 1));
      const px = x0 + (i / (n - 1)) * w, py = y + fd.wave[i] * amp * edge;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke(); ctx.restore();
  },
  circulo(ctx, W, H, t, L, fd, o, S) {
    const cx = W * o.x, cy = H * o.y, R = Math.min(W, H) * 0.25 * o.size, len = Math.min(W, H) * 0.18 * o.intensity * o.size;
    const rot = TAU * t / L;
    const n = 96, v = sampleBands(fd.bands, n / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.shadowColor = rgba(o.color2, o.opacity); ctx.shadowBlur = 12 * S;
    if (o.mode === 'onda') {
      ctx.beginPath(); ctx.lineWidth = 3 * S;
      ctx.strokeStyle = grad(ctx, -R, -R, R, R, o.color, o.color2, o.opacity);
      const m = fd.wave.length;
      for (let i = 0; i <= m; i++) {
        const a = (i / m) * TAU, k = i % m;
        const wv = fd.wave[k] * (1 - Math.abs((k / m) * 2 - 1) ** 8);
        const rr = R + wv * len;
        i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.stroke();
    } else {
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const k = i < n / 2 ? i : n - 1 - i;
        const a = (i / n) * TAU, h = 3 * S + v[k] * len;
        ctx.strokeStyle = mixHex(o.color, o.color2, v[k], o.opacity);
        if (o.mode === 'pontos') {
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath(); ctx.arc(Math.cos(a) * (R + h), Math.sin(a) * (R + h), 2.5 * S + v[k] * 4 * S, 0, TAU); ctx.fill();
        } else {
          ctx.lineWidth = Math.max(2 * S, (TAU * R / n) * 0.55);
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * (R + h), Math.sin(a) * (R + h)); ctx.stroke();
        }
      }
    }
    ctx.restore();
  },
  pulso(ctx, W, H, t, L, fd, o, S) {
    const cx = W * o.x, cy = H * o.y;
    const R = Math.min(W, H) * 0.45 * o.size * (1 + fd.bass * o.intensity * 0.35);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    const a = o.opacity * (0.3 + 0.7 * Math.min(1, fd.bass * o.intensity + 0.15));
    g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.45, rgba(o.color2, a * 0.35)); g.addColorStop(1, rgba(o.color2, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2); ctx.restore();
  },
  montanhas(ctx, W, H, t, L, fd, o, S) {
    const w = W * o.size, x0 = W * o.x - w / 2, y = H * o.y, maxH = H * 0.35 * o.size * o.intensity;
    const half = sampleBands(fd.bands, 24);
    const pts = [...[...half].reverse(), ...half];
    for (let layer = 0; layer < 2; layer++) {
      const k = layer ? 0.6 : 1;
      ctx.beginPath(); ctx.moveTo(x0, y);
      for (let i = 0; i < pts.length; i++) {
        const px = x0 + (i / (pts.length - 1)) * w, py = y - pts[i] * maxH * k;
        const prevX = x0 + ((i - 0.5) / (pts.length - 1)) * w;
        i ? ctx.quadraticCurveTo(prevX, y - pts[i - 1] * maxH * k, (prevX + px) / 2 + w / (pts.length - 1) / 4, (py + y - pts[i - 1] * maxH * k) / 2) : ctx.lineTo(px, py);
      }
      ctx.lineTo(x0 + w, y); ctx.closePath();
      ctx.fillStyle = grad(ctx, 0, y - maxH, 0, y, layer ? o.color2 : o.color, o.color2, o.opacity * (layer ? 0.8 : 0.5));
      ctx.fill();
    }
  },
  formas(ctx, W, H, t, L, fd, o, S) {
    const cx = W * o.x, cy = H * o.y, base = Math.min(W, H) * 0.3 * o.size;
    const ph = TAU * t / L;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2.2 * S;
    for (let k = 0; k < (o.count | 0); k++) {
      const R = base * (0.7 + k * 0.18);
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * TAU;
        let rr = 1;
        for (let j = 2; j <= 5; j++) {
          const amp = 0.04 + fd.bands[(j * 9 + k * 5) % 64] * o.intensity * 0.18;
          rr += amp * Math.sin(j * a + (k % 2 ? 1 : -1) * ph * ((j % 3) + 1) + k * 1.7);
        }
        const px = cx + Math.cos(a) * R * rr * (1 + fd.level * o.intensity * 0.12), py = cy + Math.sin(a) * R * rr * (1 + fd.level * o.intensity * 0.12);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      const c = mixHex(o.color, o.color2, k / Math.max(1, o.count - 1), o.opacity * 0.85);
      ctx.strokeStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 18 * S; ctx.stroke();
      ctx.fillStyle = mixHex(o.color, o.color2, k / Math.max(1, o.count - 1), o.opacity * 0.06); ctx.fill();
    }
    ctx.restore();
  },
  mandala(ctx, W, H, t, L, fd, o, S) {
    const cx = W * o.x, cy = H * o.y, R = Math.min(W, H) * 0.32 * o.size;
    const ph = TAU * t / L, P = o.count | 0;
    ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.8 * S; ctx.shadowBlur = 14 * S;
    for (let k = 0; k < (o.rings | 0); k++) {
      const rr = R * (0.35 + 0.65 * (k + 1) / o.rings);
      const e = fd.bands[(k * 11 + 4) % 64] * o.intensity;
      const petals = P + k * 2;
      // meia volta só fecha o loop se as pétalas forem pares e iguais duas a duas; senão, volta inteira
      const half = petals % 2 ? petals : petals / 2, turns = petals % 2 ? Math.ceil((k + 1) / 2) : (k + 1) * 0.5;
      ctx.save(); ctx.rotate((k % 2 ? -1 : 1) * ph * turns + k);
      const col = mixHex(o.color, o.color2, k / Math.max(1, o.rings - 1), o.opacity * (0.55 + 0.45 * Math.min(1, e + 0.2)));
      ctx.strokeStyle = col; ctx.shadowColor = col;
      for (let i = 0; i < petals; i++) {
        ctx.rotate(TAU / petals);
        const len = rr * (0.55 + 0.25 * e + 0.05 * Math.sin(ph * 3 + (i % half)));
        const wid = rr * (0.12 + 0.08 * e) * (6 / Math.max(6, petals) + 0.5);
        ctx.beginPath(); ctx.moveTo(0, rr - len);
        ctx.quadraticCurveTo(wid, rr - len / 2, 0, rr); ctx.quadraticCurveTo(-wid, rr - len / 2, 0, rr - len); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, rr + 4 * S, (1.5 + 3 * e) * S, 0, TAU); ctx.fillStyle = col; ctx.fill();
      }
      ctx.restore();
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.3);
    g.addColorStop(0, rgba(o.color, o.opacity * (0.4 + 0.5 * fd.bass * o.intensity))); g.addColorStop(1, rgba(o.color2, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.3, 0, TAU); ctx.fill();
    ctx.restore();
  },
  particulas(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('p', n, 11);
    const ph = t / L;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const [a, b, c, d, e, f] = P[i];
      const m = 1 + Math.floor(c * 3);
      let x, y, size;
      if (o.style === 'poeira' || o.style === 'neve') {
        const cyc = Math.max(1, Math.round(L * (0.008 + d * 0.02) * (o.style === 'neve' ? 2 : 1)));
        const dir = o.style === 'neve' ? 1 : -1;
        y = (((b + dir * cyc * ph) % 1) + 1) % 1;
        x = a + 0.02 * Math.sin(TAU * (m * ph + e));
        size = (o.style === 'neve' ? 2 + d * 4 : 1 + d * 2.5) * S * (0.5 + o.size);
      } else {
        x = a + 0.05 * Math.sin(TAU * (m * ph + e)); y = b + 0.04 * Math.cos(TAU * (m * ph + f));
        size = (o.style === 'bokeh' ? 10 + d * 40 : 2 + d * 4) * S * (0.4 + o.size);
      }
      const tw = 0.5 + 0.5 * Math.sin(TAU * (Math.round(2 + e * 6) * ph + f));
      const al = o.opacity * (0.25 + 0.75 * tw) * (0.35 + 0.65 * Math.min(1, fd.level * o.intensity * 1.4 + 0.1));
      const px = x * W, py = y * H;
      const col = i % 3 === 0 ? o.color2 : o.color;
      if (o.style === 'bokeh') {
        const g = ctx.createRadialGradient(px, py, 0, px, py, size);
        g.addColorStop(0, rgba(col, al * 0.35)); g.addColorStop(0.7, rgba(col, al * 0.2)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.fillRect(px - size, py - size, size * 2, size * 2);
      } else {
        ctx.fillStyle = rgba(col, al);
        if (o.style === 'vagalumes') { ctx.shadowColor = rgba(col, al); ctx.shadowBlur = 14 * S; }
        ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  },
  chuva(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('c', n, 23);
    ctx.save();
    ctx.lineCap = 'round';
    const slope = o.angle;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = P[i];
      const cyc = Math.max(1, Math.round(L * (0.7 + c * 0.9) * (0.5 + o.intensity)));
      const y = ((b + cyc * t / L) % 1);
      const len = (0.03 + d * 0.05) * H * (0.5 + o.size);
      const x = (a * (1 + Math.abs(slope)) - (slope > 0 ? slope : 0)) * W + y * H * slope;
      ctx.strokeStyle = rgba(o.color, o.opacity * (0.3 + d * 0.7));
      ctx.lineWidth = (0.8 + d * 1.6) * S;
      ctx.beginPath(); ctx.moveTo(x, y * H * 1.1 - len); ctx.lineTo(x + len * slope, y * H * 1.1); ctx.stroke();
    }
    ctx.restore();
  },
  texto(ctx, W, H, t, L, fd, o, S) { drawText(ctx, W, H, t, L, fd, o, S); },
  forma(ctx, W, H, t, L, fd, o, S) { drawShape(ctx, W, H, t, L, fd, o, S); },
  imagem(ctx, W, H, t, L, fd, o, S) { drawImageEl(ctx, W, H, t, L, fd, o, S); },
};

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
}

function mixHex(a, b, k, alpha) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const m = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgba(${m(16)},${m(8)},${m(0)},${alpha})`;
}

/** Desenha um quadro completo. */
/** Sensibilidade ao som (aba Vídeo → Áudio). */
function reactFd(fd, re) {
  if (!re || (re.gain === 1 && re.band !== 'tudo')) return fd;
  const g = re.gain ?? 1, sc = (arr) => { const o = new Float32Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = Math.min(1.2, arr[i] * g); return o; };
  const level = Math.min(1, fd.level * g);
  const bass = re.band === 'tudo' ? Math.min(1, Math.max(fd.bass * 0.4, level * 2.2) * g) : Math.min(1, fd.bass * g);
  return { ...fd, g, bands: sc(fd.bands), peaks: sc(fd.peaks), wave: fd.wave.map((v) => v * g), level, bass };
}

/**
 * Ordem de tudo o que está por cima do fundo (de trás para a frente): elementos e efeitos juntos.
 * scene.order guarda os ids nessa ordem. Um efeito muda só o que está ATRÁS dele.
 * Sem ordem salva (projetos antigos) fica como antes: elementos na ordem da lista e efeitos por cima de tudo.
 * Itens novos: elemento entra logo acima do último elemento; efeito entra na frente de tudo.
 */
export const BG_ID = '__bg';
export function sceneStack(scene) {
  const byId = new Map();
  if (scene.bg) byId.set(BG_ID, ['bg', scene.bg]);
  for (const o of scene.layers || []) if (o.id) byId.set(o.id, ['layer', o]);
  for (const o of scene.fx || []) if (o.id) byId.set(o.id, ['fx', o]);
  const out = [], seen = new Set();
  for (const id of scene.order || []) { const e = byId.get(id); if (e && !seen.has(e[1])) { seen.add(e[1]); out.push(e); } }
  // (conta o fundo também: elemento novo nunca entra escondido atrás do fundo)
  let lastL = -1; out.forEach((e, i) => { if (e[0] !== 'fx') lastL = i; });
  const newL = (scene.layers || []).filter((o) => !seen.has(o)).map((o) => ['layer', o]);
  out.splice(lastL + 1, 0, ...newL);
  for (const o of scene.fx || []) if (!seen.has(o)) out.push(['fx', o]);
  // o fundo começa atrás de tudo, mas pode ir para a frente de elementos/efeitos
  if (scene.bg && !seen.has(scene.bg)) out.unshift(['bg', scene.bg]);
  return out;
}

function fxNow(x, t, L) {
  if (!x.on) return null;
  x = animated(x, t); // v2.0: controles com quadros-chave
  if (x.t0 || x.t1 != null) { const tm = timing({ anIn: 'fade', anOut: 'fade', anDur: 0.6, ...x }, t, L); if (!tm) return null; return tm.vis < 0.999 ? { ...x, amount: (x.amount ?? 1) * tm.vis } : x; }
  return x;
}

let bgBuf = null;
/** Desenha o fundo na posição dele na ordem; com transparência, passa por uma tela à parte. */
function drawBgAt(ctx, W, H, t, L, fd, bg, bgLayers) {
  if (bg.hide) return;
  const a = bg.opacity ?? 1;
  if (a >= 0.999) { ctx.save(); drawBackground(ctx, W, H, t, L, fd, bg, bgLayers, fd.f); ctx.restore(); return; }
  if (a <= 0.001) return;
  if (!bgBuf || bgBuf.width !== W || bgBuf.height !== H) {
    bgBuf = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  }
  const b = bgBuf.getContext('2d');
  b.save(); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.filter = 'none'; b.clearRect(0, 0, W, H);
  drawBackground(b, W, H, t, L, fd, bg, bgLayers, fd.f); b.restore();
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(bgBuf, 0, 0); ctx.restore();
}

export function drawScene(ctx, W, H, t, L, fd, scene, bgLayers) {
  const S = Math.min(W, H) / 1080;
  fd = reactFd(fd, scene.react);
  const stack = sceneStack(scene);
  let lastL = -1; stack.forEach((e, i) => { if (e[0] !== 'fx') lastL = i; });
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  // efeitos seguidos são aplicados juntos (os de cor vão de uma vez pela placa de vídeo)
  let list = [];
  const flush = () => { if (list.length) applyVfx(ctx, W, H, t, L, fd, list, fd.f || Math.floor(t * 30)); list = []; };
  // v1.72: efeito "só neste item" (fx.only = id de uma imagem, texto, forma, visualizador ou do fundo):
  // o item é desenhado sozinho, recebe os efeitos dele e só então entra no vídeo. Não mexe em mais nada.
  const ids = new Set(stack.filter((e) => e[0] !== 'fx').map((e) => (e[0] === 'bg' ? BG_ID : e[1].id)));
  const own = new Map();
  for (const [k, o] of stack) if (k === 'fx' && o.only && ids.has(o.only)) { const x = fxNow(o, t, L); if (x) { if (!own.has(o.only)) own.set(o.only, []); own.get(o.only).push(x); } }
  const frame = fd.f || Math.floor(t * 30);
  if (lastL < 0) drawPost(ctx, W, H, scene.bg, fd.f);
  stack.forEach(([k, o], i) => {
    // efeito preso a um item (ou a um item que já não existe) não vale para o resto do vídeo
    if (k === 'fx') { if (o.only) return; const x = fxNow(o, t, L); if (x) list.push(x); return; }
    flush();
    const mine = own.get(k === 'bg' ? BG_ID : o.id);
    if (k === 'bg') {
      if (mine && !o.hide) drawIsolated(ctx, W, H, t, L, fd, mine, frame, null, (c) => drawBgAt(c, W, H, t, L, fd, o, bgLayers));
      else drawBgAt(ctx, W, H, t, L, fd, o, bgLayers);
      if (i === lastL) drawPost(ctx, W, H, scene.bg, fd.f); return;
    }
    if (o.on && DRAW[o.type]) {
      o = animated(o, t);
      const draw = (c) => {
        c.save();
        if (o.type === 'texto' || o.type === 'forma' || o.type === 'imagem') DRAW[o.type](c, W, H, t, L, fd, o, S);
        else wrapLayer(c, W, H, t, L, fd, o, S, () => DRAW[o.type](c, W, H, t, L, fd, o, S));
        c.restore();
      };
      if (mine) drawIsolated(ctx, W, H, t, L, fd, mine, frame, o.blend, draw); else draw(ctx);
    }
    if (i === lastL) drawPost(ctx, W, H, scene.bg, fd.f);
  });
  ctx.restore();
  flush();
}

/** Desenha um item sozinho numa tela à parte, aplica os efeitos dele e recorta pelo formato do próprio item. */
function drawIsolated(ctx, W, H, t, L, fd, list, frame, blend, draw) {
  const a = vcanvas('iso', W, H), m = vcanvas('isoMask', W, H);
  const ac = a.getContext('2d'), mc = m.getContext('2d');
  ac.setTransform(1, 0, 0, 1, 0, 0); ac.globalAlpha = 1; ac.globalCompositeOperation = 'source-over'; ac.filter = 'none'; ac.clearRect(0, 0, W, H);
  draw(ac);
  mc.setTransform(1, 0, 0, 1, 0, 0); mc.globalCompositeOperation = 'source-over'; mc.clearRect(0, 0, W, H); mc.drawImage(a, 0, 0);
  applyVfx(ac, W, H, t, L, fd, list, frame);
  ac.save(); ac.setTransform(1, 0, 0, 1, 0, 0); ac.globalAlpha = 1; ac.filter = 'none'; ac.globalCompositeOperation = 'destination-in'; ac.drawImage(m, 0, 0); ac.restore();
  ctx.save(); ctx.globalAlpha = 1; ctx.filter = 'none';
  if (blend && blend !== 'normal') { try { ctx.globalCompositeOperation = blend; } catch {} }
  ctx.drawImage(a, 0, 0); ctx.restore();
}

// ================================================================== v1.71: visualizadores novos (chuva com profundidade,
// gotas no vidro, caleidoscópios, mandalas, cosmos...). Tudo depende só de t dentro do loop (ciclos inteiros por loop).
const cycA = (t, L, f) => TAU * Math.max(1, Math.round(Math.abs(f) * L)) * Math.sign(f || 1) * t / L; // ângulo que fecha o loop
const cycU = (t, L, f, ph = 0) => ((ph + Math.max(1, Math.round(f * L)) * t / L) % 1 + 1) % 1; // fase 0..1 que fecha o loop
/** Cor da paleta: duas cores (cor → cor 2) ou arco-íris girando. */
function pal(o, k, a, t, L) {
  if (o.palette === 'arco') return `hsla(${Math.round((k * 300 + 360 * (t / L) * Math.max(1, Math.round(L / 20))) % 360)},90%,64%,${a})`;
  return mixHex(o.color, o.color2, Math.max(0, Math.min(1, k)), a);
}
const vsnap = new Map();
function vcanvas(name, W, H) {
  let c = vsnap.get(name);
  if (!c) { c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); vsnap.set(name, c); }
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}
/** Cópia do que já foi desenhado (para gotas, caleidoscópio e túnel usarem a imagem de baixo). */
function vgrab(ctx, name = 'vsnap') {
  const W = ctx.canvas.width, H = ctx.canvas.height, c = vcanvas(name, W, H), g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.filter = 'none'; g.drawImage(ctx.canvas, 0, 0); g.globalCompositeOperation = 'source-over';
  return c;
}
const PAL = { key: 'palette', label: 'Cores', type: 'select', options: [{ v: 'duas', t: 'Cor → Cor 2' }, { v: 'arco', t: 'Arco-íris girando' }] };
const SPD = { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.1 };
const vcommon = (o) => common({ speed: 1, palette: 'duas', ...o });

export const LAYER_GROUPS = [
  ['📊 Espectro e ondas', ['barras', 'classico', 'onda', 'circulo', 'montanhas', 'ondas3d', 'espiralSom', 'gradeRetro']],
  ['✏️ Linhas que seguem o som', ['linhaSom']],
  ['🌧️ Chuva e água', ['aguaSuperficie', 'chuva3d', 'gotasTela', 'ondasAgua', 'chuva']],
  ['🏜️ Terra e chão', ['chaoTerra']],
  ['🏵️ Mandalas e geometria', ['mandala', 'mandalaLotus', 'mandalaFlor', 'mandalaGeo', 'yantra', 'mandalaPontos', 'mandalaSom', 'espirografo']],
  ['🔮 Caleidoscópios e túneis', ['caleido', 'caleidoCores', 'tunelVideo', 'tunelLuz']],
  ['🌌 Luz e cosmos', ['orbe', 'galaxia', 'auroraSom', 'hiperespaco', 'raiosSol', 'pulso', 'formas']],
  ['✨ Partículas', ['particulas']],
];

Object.assign(LAYER_TYPES, {
  chuva3d: { name: 'Chuva realista (profundidade)', icon: '🌧️', def: vcommon({ size: 0.6, opacity: 0.85, color: '#d8ecff', color2: '#7f9bb8', count: 520, angle: 0.12, intensity: 0.6, splash: true, mist: 0.35, flash: 0 }),
    extra: [{ key: 'count', label: 'Gotas', type: 'range', min: 80, max: 1400, step: 20 }, { key: 'angle', label: 'Vento (inclinação)', type: 'range', min: -0.6, max: 0.6, step: 0.02 },
      { key: 'mist', label: 'Névoa no fundo', type: 'range', min: 0, max: 1, step: 0.01 }, { key: 'splash', label: 'Respingos no chão', type: 'check' }, { key: 'flash', label: 'Relâmpago nos graves', type: 'range', min: 0, max: 1, step: 0.01 }] },
  gotasTela: { name: 'Gotas na tela (vidro molhado)', icon: '💧', def: vcommon({ size: 0.5, opacity: 1, color: '#ffffff', count: 70, slide: 0.35, fog: 0.45, intensity: 0.5, speed: 1 }),
    extra: [{ key: 'count', label: 'Gotas', type: 'range', min: 10, max: 220, step: 5 }, { key: 'slide', label: 'Gotas escorrendo', type: 'range', min: 0, max: 1, step: 0.01 },
      { key: 'fog', label: 'Vidro embaçado', type: 'range', min: 0, max: 1, step: 0.01 }, SPD] },
  ondasAgua: { name: 'Ondas na água (gotas caindo)', icon: '🫧', def: vcommon({ size: 0.7, opacity: 0.9, color: '#dff4ff', color2: '#7fd0ff', count: 9, persp: true }),
    extra: [{ key: 'count', label: 'Pontos de onda', type: 'range', min: 1, max: 30, step: 1 }, { key: 'persp', label: 'Visto de lado (perspectiva)', type: 'check' }, SPD] },
  mandalaLotus: { name: 'Mandala de lótus', icon: '🪷', def: vcommon({ size: 0.6, opacity: 0.8, color: '#ffb3d1', color2: '#8a5cff', count: 10, rings: 4 }),
    extra: [{ key: 'count', label: 'Pétalas', type: 'range', min: 5, max: 24, step: 1 }, { key: 'rings', label: 'Camadas', type: 'range', min: 2, max: 7, step: 1 }, PAL, SPD] },
  mandalaFlor: { name: 'Flor da vida', icon: '🌸', def: vcommon({ size: 0.6, opacity: 0.8, color: '#fff0c2', color2: '#ffb36b', rings: 2 }),
    extra: [{ key: 'rings', label: 'Anéis', type: 'range', min: 1, max: 4, step: 1 }, PAL, SPD] },
  mandalaGeo: { name: 'Geometria sagrada', icon: '🔯', def: vcommon({ size: 0.6, opacity: 0.85, color: '#9ff3ff', color2: '#c58bff', rings: 5 }),
    extra: [{ key: 'rings', label: 'Figuras', type: 'range', min: 2, max: 9, step: 1 }, PAL, SPD] },
  yantra: { name: 'Yantra (triângulos sagrados)', icon: '🔺', def: vcommon({ size: 0.6, opacity: 0.85, color: '#ffd27a', color2: '#ff5d73' }), extra: [PAL, SPD] },
  mandalaPontos: { name: 'Mandala de pontos', icon: '🔆', def: vcommon({ size: 0.6, opacity: 0.85, color: '#ffe6a8', color2: '#4fd1c5', count: 8, rings: 10 }),
    extra: [{ key: 'count', label: 'Simetria', type: 'range', min: 4, max: 24, step: 1 }, { key: 'rings', label: 'Anéis', type: 'range', min: 4, max: 24, step: 1 }, PAL, SPD] },
  mandalaSom: { name: 'Mandala do espectro', icon: '🌺', def: vcommon({ size: 0.6, opacity: 0.8, color: '#7cf7d4', color2: '#ff7ad9', count: 8, palette: 'arco' }),
    extra: [{ key: 'count', label: 'Pétalas (simetria)', type: 'range', min: 3, max: 16, step: 1 }, PAL, SPD] },
  espirografo: { name: 'Mandala rendada (espirógrafo)', icon: '🧶', def: vcommon({ size: 0.6, opacity: 0.8, color: '#ffffff', color2: '#ffb86b', count: 7, rings: 3 }),
    extra: [{ key: 'count', label: 'Pontas', type: 'range', min: 3, max: 16, step: 1 }, { key: 'rings', label: 'Linhas', type: 'range', min: 1, max: 6, step: 1 }, PAL, SPD] },
  caleido: { name: 'Caleidoscópio do vídeo', icon: '🔮', def: vcommon({ size: 0.85, opacity: 1, color: '#ffffff', color2: '#b48cff', count: 8, ring: 0.45, speed: 0.6 }),
    extra: [{ key: 'count', label: 'Espelhos', type: 'range', min: 3, max: 16, step: 1 }, { key: 'ring', label: 'Borda brilhante', type: 'range', min: 0, max: 1, step: 0.01 }, SPD] },
  caleidoCores: { name: 'Caleidoscópio de cores', icon: '🪅', def: vcommon({ size: 0.7, opacity: 0.85, color: '#ffcf5c', color2: '#5ce1ff', count: 10, palette: 'arco', rings: 14 }),
    extra: [{ key: 'count', label: 'Espelhos', type: 'range', min: 4, max: 16, step: 2 }, { key: 'rings', label: 'Peças', type: 'range', min: 4, max: 30, step: 1 }, PAL, SPD] },
  tunelVideo: { name: 'Espelho infinito (túnel do vídeo)', icon: '🌀', def: vcommon({ size: 1, opacity: 1, color: '#ffffff', color2: '#9fd8ff', count: 7, twist: 0.15, ring: 0.3, speed: 0.6 }),
    extra: [{ key: 'count', label: 'Cópias', type: 'range', min: 3, max: 12, step: 1 }, { key: 'twist', label: 'Girar cada cópia', type: 'range', min: -0.6, max: 0.6, step: 0.01 }, { key: 'ring', label: 'Borda brilhante', type: 'range', min: 0, max: 1, step: 0.01 }, SPD] },
  tunelLuz: { name: 'Túnel de luz', icon: '🕳️', def: vcommon({ size: 0.9, opacity: 0.85, color: '#7cf7ff', color2: '#ff6bd6', count: 18, shape: 'hexagono', twist: 0.2, palette: 'arco' }),
    extra: [{ key: 'count', label: 'Anéis', type: 'range', min: 6, max: 40, step: 1 },
      { key: 'shape', label: 'Forma', type: 'select', options: [{ v: 'circulo', t: 'Círculo' }, { v: 'hexagono', t: 'Hexágono' }, { v: 'quadrado', t: 'Quadrado' }, { v: 'triangulo', t: 'Triângulo' }, { v: 'estrela', t: 'Estrela' }] },
      { key: 'twist', label: 'Torção', type: 'range', min: -1, max: 1, step: 0.01 }, PAL, SPD] },
  orbe: { name: 'Orbe de energia', icon: '🟣', def: vcommon({ size: 0.5, opacity: 0.9, color: '#c9a6ff', color2: '#3ad6ff' }), extra: [SPD] },
  galaxia: { name: 'Galáxia espiral', icon: '🌌', def: vcommon({ size: 1, opacity: 0.9, color: '#fff1d6', color2: '#7aa8ff', count: 900, rings: 3, tilt: 0.55, speed: 0.6 }),
    extra: [{ key: 'count', label: 'Estrelas', type: 'range', min: 200, max: 2500, step: 50 }, { key: 'rings', label: 'Braços', type: 'range', min: 2, max: 6, step: 1 }, { key: 'tilt', label: 'Inclinação', type: 'range', min: 0.2, max: 1, step: 0.01 }, SPD] },
  auroraSom: { name: 'Aurora que dança', icon: '🌠', def: vcommon({ y: 0.55, size: 1.1, opacity: 0.7, color: '#5dffb0', color2: '#8f6bff' }), extra: [SPD] },
  hiperespaco: { name: 'Viagem nas estrelas (hiperespaço)', icon: '🚀', def: vcommon({ size: 1, opacity: 0.9, color: '#ffffff', color2: '#8fd3ff', count: 400 }),
    extra: [{ key: 'count', label: 'Estrelas', type: 'range', min: 80, max: 1200, step: 20 }, SPD] },
  raiosSol: { name: 'Raios de sol pulsando', icon: '☀️', def: vcommon({ size: 0.7, opacity: 0.6, color: '#fff4c2', color2: '#ffb347', count: 36, speed: 0.4 }),
    extra: [{ key: 'count', label: 'Raios', type: 'range', min: 8, max: 96, step: 2 }, SPD] },
  ondas3d: { name: 'Linhas em perspectiva', icon: '🏔️', def: vcommon({ y: 0.82, size: 0.8, opacity: 0.9, color: '#ffffff', color2: '#7f6bff', count: 22, fillColor: '#05060c', cover: 0.9 }),
    extra: [{ key: 'count', label: 'Linhas', type: 'range', min: 8, max: 60, step: 1 }, { key: 'cover', label: 'Esconder as linhas de trás', type: 'range', min: 0, max: 1, step: 0.01 }, { key: 'fillColor', label: 'Cor por baixo das linhas', type: 'color' }, SPD] },
  espiralSom: { name: 'Espiral de som', icon: '🐚', def: vcommon({ size: 0.6, opacity: 0.85, color: '#ffe08a', color2: '#ff6b9a', rings: 4, palette: 'arco' }),
    extra: [{ key: 'rings', label: 'Voltas', type: 'range', min: 2, max: 10, step: 1 }, PAL, SPD] },
  gradeRetro: { name: 'Grade retrô (synthwave)', icon: '🌅', def: vcommon({ y: 0.6, size: 1, opacity: 1, color: '#ffcf4d', color2: '#ff2fb3', grid: '#b14dff' }),
    extra: [{ key: 'grid', label: 'Cor da grade', type: 'color' }, SPD] },
});
for (const [g, ks] of LAYER_GROUPS) for (const k of ks) if (LAYER_TYPES[k]) LAYER_TYPES[k].group = g;

function polyPath(ctx, n, r, rot = -Math.PI / 2, star = false) {
  ctx.beginPath();
  const m = star ? n * 2 : n;
  for (let i = 0; i <= m; i++) { const a = rot + (i / m) * TAU, rr = star && i % 2 ? r * 0.5 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
}

/** Linha com brilho barato: um traço largo e fraco por baixo (bem mais leve que shadowBlur na exportação). */
function gstroke(ctx) { ctx.save(); ctx.lineWidth *= 4; ctx.globalAlpha *= 0.16; ctx.stroke(); ctx.restore(); ctx.stroke(); }

Object.assign(DRAW, {
  chuva3d(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('c3', n, 41), slope = o.angle || 0;
    const lv = Math.min(1, (fd.level || 0) * 1.8), show = o.intensity > 0 ? 1 - o.intensity * 0.55 * (1 - lv) : 1;
    const ground = Math.min(1.05, o.y + 0.42);
    ctx.save(); ctx.lineCap = 'round';
    if (o.mist > 0.01) {
      const g = ctx.createLinearGradient(0, H, 0, H * 0.35);
      g.addColorStop(0, rgba(o.color2, o.mist * 0.55 * o.opacity)); g.addColorStop(1, rgba(o.color2, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < n; i++) {
      const [a, b, c, d, e] = P[i];
      if (e > show) continue;
      const z = Math.pow(d, 1.6); // poucas gotas perto, muitas longe
      const cyc = Math.max(1, Math.round(L * (0.55 + z * 1.7) * (0.7 + (o.speed ?? 1) * 0.3)));
      const u = (b + cyc * t / L) % 1;
      const gy = H * (ground - (1 - z) * 0.3); // chão mais alto para as gotas de longe (perspectiva)
      const y = u * (gy + H * 0.15) - H * 0.1;
      const len = H * (0.012 + z * 0.1) * (0.5 + o.size * 0.7);
      const xs0 = (a * (1 + Math.abs(slope)) - (slope > 0 ? slope : 0)) * W, x = xs0 + y * slope;
      const al = o.opacity * (0.12 + 0.88 * z);
      const yEnd = Math.min(y, gy);
      if (y - len <= gy) {
      ctx.lineWidth = (0.4 + z * z * 3.4) * S * (0.6 + o.size * 0.5);
      if (z > 0.55) { const g = ctx.createLinearGradient(0, y - len, 0, yEnd); g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, al)); ctx.strokeStyle = g; }
      else ctx.strokeStyle = mixHex(o.color2, o.color, Math.min(1, z * 1.6), al);
      ctx.beginPath(); ctx.moveTo(x - len * slope, y - len); ctx.lineTo(x + (yEnd - y) * slope, yEnd); ctx.stroke();
      }
      // respingo quando a gota chega ao chão
      if (o.splash && z > 0.25) {
        const hitU = (gy + H * 0.1) / (gy + H * 0.15), k = (u - hitU) / (1 - hitU);
        if (k >= 0 && k <= 1) {
          const R = (4 + z * 18) * S * (0.5 + o.size), aa = al * (1 - k), x = xs0 + (gy - y) * slope;
          ctx.strokeStyle = rgba(o.color, aa); ctx.lineWidth = Math.max(0.6, z * 1.6 * S);
          ctx.beginPath(); ctx.ellipse(x, gy, R * k, R * k * 0.28, 0, 0, TAU); ctx.stroke();
          ctx.fillStyle = rgba(o.color, aa);
          for (let j = 0; j < 3; j++) { const dx = (j - 1) * R * 0.5 * k, dy = -R * 1.2 * k * (1 - k) * (1.4 - Math.abs(j - 1) * 0.5); ctx.beginPath(); ctx.arc(x + dx, gy + dy, Math.max(0.6, z * 1.5 * S), 0, TAU); ctx.fill(); }
        }
      }
    }
    if (o.flash > 0.01 && fd.bass > 0.78) { ctx.fillStyle = rgba('#e9f2ff', Math.min(0.7, (fd.bass - 0.78) * 3.2 * o.flash)); ctx.globalCompositeOperation = 'screen'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  },
  gotasTela(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), src = vgrab(ctx), n = o.count | 0, P = rands('gt', n, 77);
    ctx.save(); ctx.globalAlpha = Math.min(1, o.opacity);
    const sliding = [];
    if (o.fog > 0.01) { // vidro embaçado: imagem borrada por cima; as gotas que escorrem limpam um rastro
      const sw = Math.max(8, Math.round(W / 14)), sh = Math.max(8, Math.round(H / 14));
      const b1 = vcanvas('gtb1', sw, sh), g1 = b1.getContext('2d'); g1.imageSmoothingEnabled = true; g1.drawImage(src, 0, 0, sw, sh);
      ctx.save(); ctx.globalAlpha *= Math.min(1, o.fog); ctx.imageSmoothingEnabled = true; ctx.drawImage(b1, 0, 0, W, H);
      ctx.fillStyle = 'rgba(235,242,250,' + (o.fog * 0.16).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    for (let i = 0; i < n; i++) {
      const [a, b, c, d, e, f] = P[i];
      const slide = c < (o.slide ?? 0.35);
      const rad = M * (0.004 + d * d * 0.03) * (0.45 + o.size) * (slide ? 1.15 : 1);
      let x = a * W, y = b * H;
      if (slide) {
        const u = cycU(t, L, (0.02 + e * 0.05) * Math.max(0.1, o.speed ?? 1), f);
        y = (u * 1.35 - 0.2) * H; x = a * W + Math.sin(u * TAU * 2 + f * 9) * rad * 0.8;
        sliding.push([x, y, rad, a, f]);
      }
      const rr = rad * (1 + (fd.bass || 0) * o.intensity * 0.12);
      if (y < -rr * 2 || y > H + rr * 2) continue;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 1.12, 0, 0, TAU); ctx.clip();
      ctx.translate(x, y); ctx.scale(-1, -1); const sw = rr * 9;
      ctx.drawImage(src, Math.max(0, x - sw / 2), Math.max(0, y - sw / 2), sw, sw, -rr, -rr * 1.12, rr * 2, rr * 2.24);
      ctx.restore();
      const g = ctx.createRadialGradient(x - rr * 0.2, y - rr * 0.25, rr * 0.2, x, y, rr * 1.12);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 1.12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(o.color, 0.55 + 0.35 * Math.min(1, (fd.level || 0) * o.intensity * 2));
      ctx.beginPath(); ctx.ellipse(x - rr * 0.35, y - rr * 0.45, rr * 0.22, rr * 0.13, -0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(x + rr * 0.1, y + rr * 0.6, rr * 0.5, rr * 0.18, 0, 0, TAU); ctx.fill();
    }
    // rastro das gotas que escorrem (limpa o embaçado e deixa gotinhas)
    for (const [x, y, rad, a, f] of sliding) {
      const top = Math.max(-H * 0.2, y - rad * 14);
      if (o.fog > 0.01) {
        ctx.save(); ctx.beginPath();
        for (let k = 0; k <= 10; k++) { const yy = y - (y - top) * k / 10; ctx.lineTo(a * W + Math.sin((yy / H) * 9 + f * 9) * rad * 0.8 - rad * 0.55 * (1 - k / 12), yy); }
        for (let k = 10; k >= 0; k--) { const yy = y - (y - top) * k / 10; ctx.lineTo(a * W + Math.sin((yy / H) * 9 + f * 9) * rad * 0.8 + rad * 0.55 * (1 - k / 12), yy); }
        ctx.closePath(); ctx.clip(); ctx.globalAlpha = Math.min(1, o.fog * 1.1); ctx.drawImage(src, 0, 0); ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let k = 1; k < 5; k++) { const yy = y - rad * 3 * k; ctx.beginPath(); ctx.arc(a * W + Math.sin((yy / H) * 9 + f * 9) * rad * 0.8, yy, rad * 0.16, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  },
  ondasAgua(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('oa', n, 19), M = Math.min(W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const k = 0.35 + 0.65 * Math.min(1, (fd.bass || 0) * o.intensity + 0.25);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = P[i];
      const u = cycU(t, L, (0.12 + c * 0.2) * Math.max(0.1, o.speed ?? 1), d);
      const cx = (o.x + (a - 0.5) * o.size * 1.6) * W, cy = (o.y + (b - 0.5) * o.size * (o.persp ? 0.5 : 1.2)) * H;
      const R = u * M * 0.22 * (0.5 + o.size);
      for (let j = 0; j < 3; j++) {
        const r = R * (1 - j * 0.22); if (r <= 0) continue;
        ctx.strokeStyle = mixHex(o.color, o.color2, j / 2, o.opacity * Math.pow(1 - u, 1.6) * k * (1 - j * 0.25));
        ctx.lineWidth = (3 - j * 0.7) * S * (0.6 + o.size);
        ctx.beginPath(); ctx.ellipse(cx, cy, r, o.persp ? r * 0.32 : r, 0, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  },
  mandalaLotus(ctx, W, H, t, L, fd, o, S) {
    const R = Math.min(W, H) * 0.36 * o.size, P = o.count | 0, N = o.rings | 0, sp = o.speed ?? 1;
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1.4 * S;
    for (let k = N - 1; k >= 0; k--) {
      const e = fd.bands[(k * 9 + 3) % 64] * o.intensity, open = 0.7 + 0.3 * Math.min(1, e * 1.4);
      const r1 = R * (k + 1) / N * open, r0 = r1 * 0.18, wid = (TAU * r1 / P) * 0.55;
      ctx.save(); ctx.rotate((k % 2 ? 1 : -1) * cycA(t, L, 0.008 * sp) / P * 2 + (k % 2) * Math.PI / P);
      for (let i = 0; i < P; i++) {
        ctx.rotate(TAU / P);
        const g = ctx.createLinearGradient(0, -r0, 0, -r1);
        g.addColorStop(0, pal(o, k / N, o.opacity * 0.15, t, L)); g.addColorStop(1, pal(o, (k + 1) / N, o.opacity * (0.35 + 0.4 * Math.min(1, e)), t, L));
        ctx.beginPath(); ctx.moveTo(0, -r0); ctx.bezierCurveTo(wid, -r0 - (r1 - r0) * 0.3, wid * 0.6, -r1 * 0.95, 0, -r1); ctx.bezierCurveTo(-wid * 0.6, -r1 * 0.95, -wid, -r0 - (r1 - r0) * 0.3, 0, -r0);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = pal(o, (k + 1) / N, o.opacity * 0.7, t, L); ctx.stroke();
      }
      ctx.restore();
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.22); g.addColorStop(0, rgba('#ffffff', o.opacity * (0.4 + 0.5 * (fd.bass || 0) * o.intensity))); g.addColorStop(1, pal(o, 0, 0, t, L));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.fill();
    ctx.restore();
  },
  mandalaFlor(ctx, W, H, t, L, fd, o, S) {
    const N = o.rings | 0, R = Math.min(W, H) * 0.36 * o.size, rc = R / (N + 1) * (1 + (fd.bass || 0) * o.intensity * 0.08);
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.rotate(cycA(t, L, 0.006 * (o.speed ?? 1)) / 6);
    ctx.globalCompositeOperation = 'lighter'; 
    for (let q = -N; q <= N; q++) for (let r = -N; r <= N; r++) {
      const s = -q - r; if (Math.abs(s) > N) continue;
      const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)), e = fd.bands[(dist * 13 + 5) % 64] * o.intensity;
      const c = pal(o, dist / Math.max(1, N), o.opacity * (0.45 + 0.55 * Math.min(1, e + 0.2)), t, L);
      ctx.strokeStyle = c; ctx.lineWidth = (1.2 + e * 2.5) * S;
      ctx.beginPath(); ctx.arc(rc * (q + r / 2), rc * r * Math.sqrt(3) / 2, rc, 0, TAU); gstroke(ctx);
    }
    ctx.strokeStyle = pal(o, 1, o.opacity * 0.8, t, L); ctx.lineWidth = 2 * S;
    for (const k of [1, 1.06]) { ctx.beginPath(); ctx.arc(0, 0, rc * (N + 1) * k, 0, TAU); gstroke(ctx); }
    ctx.restore();
  },
  mandalaGeo(ctx, W, H, t, L, fd, o, S) {
    const N = o.rings | 0, R = Math.min(W, H) * 0.36 * o.size, sides = [3, 6, 4, 8, 5, 12, 3, 6, 9], a0 = cycA(t, L, 0.01 * (o.speed ?? 1));
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter'; 
    for (let k = 0; k < N; k++) {
      const n = sides[k % sides.length], r = R * (1 - k / (N + 0.5)), e = fd.bands[(k * 7 + 2) % 64] * o.intensity;
      const c = pal(o, k / Math.max(1, N - 1), o.opacity * (0.5 + 0.5 * Math.min(1, e + 0.2)), t, L);
      ctx.save(); ctx.rotate((k % 2 ? -1 : 1) * a0 * (n >= 5 && n % 2 === 0 ? 2 : 1) / n); // a estrela de lados pares só se repete a cada 2 pontas
      ctx.strokeStyle = c; ctx.lineWidth = (1 + e * 3) * S;
      polyPath(ctx, n, r); gstroke(ctx);
      // estrela ligando vértices alternados
      if (n >= 5) { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + ((i * 2) % n) / n * TAU; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } gstroke(ctx); }
      ctx.fillStyle = c;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, (1.5 + e * 5) * S, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, R * 1.03, 0, TAU); ctx.strokeStyle = pal(o, 1, o.opacity * 0.6, t, L); ctx.lineWidth = 1.5 * S; gstroke(ctx);
    ctx.restore();
  },
  yantra(ctx, W, H, t, L, fd, o, S) {
    const R = Math.min(W, H) * 0.34 * o.size, a0 = cycA(t, L, 0.008 * (o.speed ?? 1)), e = (fd.level || 0) * o.intensity;
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    // portão quadrado (bhupura)
    const q = R * 1.18, gw = q * 0.28, c0 = pal(o, 1, o.opacity * 0.7, t, L);
    ctx.strokeStyle = c0; ctx.lineWidth = 1.6 * S;
    for (const s of [1, 0.94]) { ctx.save(); ctx.scale(s, s); ctx.beginPath();
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.moveTo(-q, -q); ctx.lineTo(-gw, -q); ctx.lineTo(-gw, -q - gw * 0.4); ctx.lineTo(gw, -q - gw * 0.4); ctx.lineTo(gw, -q); ctx.lineTo(q, -q); }
      gstroke(ctx); ctx.restore(); }
    // pétalas de lótus (8 e 16)
    for (const [n, r, k] of [[16, R * 1.02, 0.85], [8, R * 0.86, 0.6]]) {
      ctx.save(); ctx.rotate((n === 8 ? 1 : -1) * a0 / n); const c = pal(o, k, o.opacity * 0.75, t, L); ctx.strokeStyle = c; 
      for (let i = 0; i < n; i++) { ctx.rotate(TAU / n); const w = TAU * r / n * 0.5; ctx.beginPath(); ctx.moveTo(-w, -r * 0.84); ctx.quadraticCurveTo(-w * 0.6, -r * 1.02, 0, -r * (1.02 + e * 0.05)); ctx.quadraticCurveTo(w * 0.6, -r * 1.02, w, -r * 0.84); gstroke(ctx); }
      ctx.restore(); ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU); gstroke(ctx);
    }
    // triângulos entrelaçados: 4 para cima, 5 para baixo
    const tri = [[1, 0.66, -0.06], [1, 0.52, 0.1], [1, 0.4, -0.02], [1, 0.26, 0.08], [-1, 0.7, 0.05], [-1, 0.56, -0.1], [-1, 0.44, 0.03], [-1, 0.32, -0.08], [-1, 0.18, 0.02]];
    tri.forEach(([dir, s, dy], i) => {
      const r = R * s * (1 + fd.bands[(i * 7) % 64] * o.intensity * 0.06), c = pal(o, i / 9, o.opacity * 0.9, t, L);
      ctx.strokeStyle = c; ctx.lineWidth = (1.2 + fd.bands[(i * 7) % 64] * o.intensity * 2.5) * S;
      ctx.save(); ctx.translate(0, dy * R); if (dir < 0) ctx.rotate(Math.PI); polyPath(ctx, 3, r); gstroke(ctx); ctx.restore();
    });
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.08); g.addColorStop(0, rgba('#ffffff', o.opacity)); g.addColorStop(1, pal(o, 0, 0, t, L));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * (0.05 + 0.05 * (fd.bass || 0) * o.intensity), 0, TAU); ctx.fill();
    ctx.restore();
  },
  mandalaPontos(ctx, W, H, t, L, fd, o, S) {
    const N = o.rings | 0, sym = o.count | 0, R = Math.min(W, H) * 0.38 * o.size, a0 = cycA(t, L, 0.01 * (o.speed ?? 1));
    ctx.save(); ctx.translate(W * o.x, H * o.y);
    for (let j = 0; j < N; j++) {
      const r = R * (j + 1) / N, e = fd.bands[Math.floor(j / N * 48)] * o.intensity, n = sym * Math.max(1, Math.round((j + 1) * 1.2));
      const dot = (R / N) * (0.18 + 0.3 * Math.min(1, e)) * (j % 2 ? 0.8 : 1);
      ctx.fillStyle = pal(o, j / Math.max(1, N - 1), o.opacity * (0.45 + 0.55 * Math.min(1, e + 0.15)), t, L);
      const rot = (j % 2 ? 1 : -1) * a0 / n;
      for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(0.6, dot), 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  },
  mandalaSom(ctx, W, H, t, L, fd, o, S) {
    const N = o.count | 0, R = Math.min(W, H) * 0.38 * o.size, r0 = R * 0.22, m = 28, v = sampleBands(fd.bands, m);
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.rotate(cycA(t, L, 0.008 * (o.speed ?? 1)) / N);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    for (const layer of [1, 0.6]) {
      ctx.beginPath();
      for (let s = 0; s < N; s++) for (let i = 0; i <= m * 2; i++) {
        const k = i <= m ? i : m * 2 - i, a = (s + i / (m * 2)) * TAU / N;
        const rr = r0 + (R - r0) * layer * (0.08 + Math.min(1.1, v[Math.min(m - 1, k)] * o.intensity * 1.3)) * Math.sin(Math.PI * i / (m * 2));
        ctx[s || i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(0, 0, r0, 0, 0, R); g.addColorStop(0, pal(o, 0, o.opacity * 0.5 * layer, t, L)); g.addColorStop(1, pal(o, 1, o.opacity * 0.15 * layer, t, L));
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = pal(o, layer, o.opacity, t, L); ctx.lineWidth = 1.6 * S; gstroke(ctx);
    }
    ctx.beginPath(); ctx.arc(0, 0, r0 * (0.85 + (fd.bass || 0) * o.intensity * 0.2), 0, TAU); ctx.strokeStyle = pal(o, 0.5, o.opacity, t, L); gstroke(ctx);
    ctx.restore();
  },
  espirografo(ctx, W, H, t, L, fd, o, S) {
    const p = o.count | 0, N = o.rings | 0, R = Math.min(W, H) * 0.36 * o.size, a0 = cycA(t, L, 0.01 * (o.speed ?? 1));
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1.3 * S; 
    for (let c = 0; c < N; c++) {
      const e = Math.min(1.2, fd.bands[(c * 11 + 6) % 64] * o.intensity * 1.3), d = 0.35 + 0.55 * e + 0.08 * Math.sin(a0 + c);
      const k = p + c, col = pal(o, c / Math.max(1, N - 1), o.opacity * 0.85, t, L);
      ctx.strokeStyle = col; 
      ctx.save(); ctx.rotate((c % 2 ? -1 : 1) * a0 / k); ctx.beginPath();
      // hipotrocoide: fecha numa volta (k pontas)
      for (let i = 0; i <= 480; i++) { const th = i / 480 * TAU, x = (k - 1) * Math.cos(th) + d * k * 0.5 * Math.cos((k - 1) * th), y = (k - 1) * Math.sin(th) - d * k * 0.5 * Math.sin((k - 1) * th);
        const sc = R / (k - 1 + d * k * 0.5); ctx[i ? 'lineTo' : 'moveTo'](x * sc, y * sc); }
      gstroke(ctx); ctx.restore();
    }
    ctx.restore();
  },
  caleido(ctx, W0, H0, t, L, fd, o, S) {
    const src = vgrab(ctx), W = src.width, H = src.height, N = Math.max(3, o.count | 0), sp = o.speed ?? 1;
    const full = o.size >= 1.45, cx = W * o.x, cy = H * o.y, R = full ? Math.hypot(W, H) : Math.min(W, H) * 0.5 * o.size;
    // monta em meia resolução (bem mais leve na exportação) e amplia
    const q = 0.5, k = vcanvas('kal2', Math.ceil(W * q), Math.ceil(H * q)), g = k.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.width, k.height); g.save(); g.scale(q, q); g.translate(cx, cy);
    const z = 1.1 + (fd.bass || 0) * o.intensity * 0.25, drift = cycA(t, L, 0.015 * sp), spin = cycA(t, L, 0.01 * sp) / N * 2;
    for (let i = 0; i < N; i++) {
      g.save(); g.rotate(spin + (TAU / N) * i); if (i % 2) g.scale(1, -1);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / N - 0.004, Math.PI / N + 0.004); g.closePath(); g.clip();
      g.rotate(Math.sin(drift) * 0.3); g.scale(z, z);
      g.drawImage(src, -W / 2 + Math.cos(drift) * W * 0.12, -H / 2 + Math.sin(drift) * H * 0.12, W, H);
      g.restore();
    }
    g.restore();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, o.opacity); ctx.imageSmoothingEnabled = true;
    if (!full) { ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); }
    ctx.drawImage(k, 0, 0, W, H); ctx.restore();
    if (!full && o.ring > 0.01) { ctx.save(); ctx.strokeStyle = rgba(o.color2, o.opacity * o.ring); ctx.shadowColor = rgba(o.color2, 1); ctx.shadowBlur = 20 * S * (1 + (fd.bass || 0) * o.intensity); ctx.lineWidth = (2 + o.ring * 6) * S; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.restore(); }
  },
  caleidoCores(ctx, W, H, t, L, fd, o, S) {
    const N = Math.max(4, (o.count | 0) & ~1), R = Math.min(W, H) * 0.5 * o.size, n = o.rings | 0, P = rands('kc', n, 57);
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter';
    const spin = cycA(t, L, 0.008 * (o.speed ?? 1)) / N * 2;
    for (let s = 0; s < N; s++) {
      ctx.save(); ctx.rotate(spin + s * TAU / N); if (s % 2) ctx.scale(1, -1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, 0, TAU / N + 0.003); ctx.closePath(); ctx.clip();
      for (let i = 0; i < n; i++) {
        const [a, b, c, d, e] = P[i];
        const u = cycU(t, L, (0.03 + c * 0.05) * Math.max(0.1, o.speed ?? 1), d), r = u * R, ang = b * TAU / N + Math.sin(TAU * u + e * 6) * 0.15;
        const en = fd.bands[(i * 5) % 64] * o.intensity, sz = R * (0.03 + a * 0.08) * (0.6 + en) * (0.4 + u);
        ctx.fillStyle = pal(o, (i / n + u) % 1, o.opacity * Math.sin(Math.PI * u) * 0.8, t, L);
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
        ctx.beginPath();
        if (e < 0.33) ctx.arc(x, y, sz, 0, TAU);
        else if (e < 0.66) { ctx.moveTo(x, y - sz); ctx.lineTo(x + sz, y + sz * 0.8); ctx.lineTo(x - sz, y + sz * 0.8); ctx.closePath(); }
        else { ctx.ellipse(x, y, sz * 1.6, sz * 0.45, ang + u * 3, 0, TAU); }
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  },
  tunelVideo(ctx, W0, H0, t, L, fd, o, S) {
    const src = vgrab(ctx), W = src.width, H = src.height, n = o.count | 0, cx = W * o.x, cy = H * o.y;
    const fr = cycU(t, L, 0.08 * Math.max(0.05, o.speed ?? 1)), q = 0.72 + 0.08 * Math.min(1, o.size), pump = 1 + (fd.bass || 0) * o.intensity * 0.06;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let k = 0; k <= n; k++) {
      const s = Math.pow(q, k - fr) * pump; if (s > 2.2) continue;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((k - fr) * (o.twist || 0)); ctx.scale(s, s);
      ctx.globalAlpha = Math.min(1, o.opacity) * Math.min(1, (n - k + fr) / 1.2);
      ctx.drawImage(src, -cx, -cy, W, H);
      if (o.ring > 0.01) { ctx.strokeStyle = mixHex(o.color, o.color2, k / n, o.ring); ctx.lineWidth = (3 + o.ring * 8) * S / s; ctx.strokeRect(-cx, -cy, W, H); }
      ctx.restore();
    }
    ctx.restore();
  },
  tunelLuz(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, R = Math.hypot(W, H) * 0.55 * o.size, sh = o.shape || 'circulo', base = cycU(t, L, 0.12 * Math.max(0.05, o.speed ?? 1));
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const z = (i / n + base) % 1, r = R * Math.pow(z, 2.2); if (r < 1) continue;
      const e = fd.bands[(i * 7) % 64] * o.intensity, c = pal(o, i / n, o.opacity * Math.min(1, z * 4) * (0.5 + 0.5 * Math.min(1, e + 0.3)), t, L);
      ctx.save(); ctx.rotate((1 - z) * (o.twist || 0) * 3);
      ctx.strokeStyle = c; ctx.lineWidth = (0.6 + z * 5) * S * (1 + e);
      if (sh === 'circulo') { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); }
      else polyPath(ctx, sh === 'hexagono' ? 6 : sh === 'quadrado' ? 4 : sh === 'triangulo' ? 3 : 5, r, -Math.PI / 2, sh === 'estrela');
      gstroke(ctx); ctx.restore();
    }
    ctx.restore();
  },
  orbe(ctx, W, H, t, L, fd, o, S) {
    const R = Math.min(W, H) * 0.28 * o.size, a0 = cycA(t, L, 0.05 * (o.speed ?? 1)), b = (fd.bass || 0) * o.intensity;
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R * (1.9 + b * 0.6));
    halo.addColorStop(0, rgba(o.color, o.opacity * 0.35)); halo.addColorStop(1, rgba(o.color2, 0)); ctx.fillStyle = halo; ctx.fillRect(-R * 2.6, -R * 2.6, R * 5.2, R * 5.2);
    for (const [lay, k] of [[0, 1], [1, 0.75], [2, 0.5]]) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = i / 120 * TAU; let rr = 1;
        for (let j = 2; j <= 6; j++) rr += (0.02 + fd.bands[(j * 9 + lay * 4) % 64] * o.intensity * 0.12) * Math.sin(j * a + (lay % 2 ? -1 : 1) * a0 * (j % 3 + 1) + lay * 2);
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * k * rr * (1 + b * 0.12), Math.sin(a) * R * k * rr * (1 + b * 0.12));
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-R * 0.2 * k, -R * 0.25 * k, 0, 0, 0, R * k * 1.2);
      g.addColorStop(0, rgba('#ffffff', o.opacity * 0.5)); g.addColorStop(0.45, rgba(o.color, o.opacity * 0.35)); g.addColorStop(1, rgba(o.color2, o.opacity * 0.1));
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = rgba(lay ? o.color2 : o.color, o.opacity * 0.6); ctx.lineWidth = 1.5 * S; ctx.stroke();
    }
    ctx.restore();
  },
  galaxia(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('gx', n, 83), arms = o.rings | 0, R = Math.min(W, H) * 0.48 * o.size, rot = cycA(t, L, 0.006 * (o.speed ?? 1)) / arms;
    const lv = Math.min(1, (fd.level || 0) * o.intensity * 1.6), b = (fd.bass || 0) * o.intensity;
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.scale(1, o.tilt ?? 0.55); ctx.globalCompositeOperation = 'lighter';
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, R * (0.3 + b * 0.12)); core.addColorStop(0, rgba('#ffffff', o.opacity * (0.6 + b * 0.4))); core.addColorStop(0.3, rgba(o.color, o.opacity * 0.4)); core.addColorStop(1, rgba(o.color2, 0));
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, TAU); ctx.fill();
    const per = Math.ceil(n / arms); // braços iguais: girar um braço por loop fecha sem pulo
    for (let i = 0; i < per * arms; i++) {
      const [a, , c, d, e, f] = P[i % per];
      const r = Math.pow(a, 0.7) * R, arm = Math.floor(i / per), spread = (c - 0.5) * (0.25 + 0.9 * (1 - r / R)) * (d < 0.15 ? 3 : 1);
      const th = rot + arm * TAU / arms + (r / R) * 3.4 + spread;
      const tw = 0.55 + 0.45 * Math.sin(TAU * Math.max(1, Math.round(L * (0.2 + e * 0.5))) * t / L + f * 9);
      ctx.fillStyle = mixHex(o.color, o.color2, r / R, o.opacity * tw * (0.55 + 0.45 * lv) * (d < 0.15 ? 0.6 : 1));
      const s = Math.max(1, (1.2 + e * 2.6) * S * (0.6 + o.size * 0.6));
      ctx.fillRect(Math.cos(th) * r - s / 2, Math.sin(th) * r - s / 2, s, s);
    }
    ctx.restore();
  },
  auroraSom(ctx, W, H, t, L, fd, o, S) {
    const m = 72, v = sampleBands(fd.bands, m), w = W * o.size, x0 = W * o.x - w / 2, a0 = cycA(t, L, 0.03 * (o.speed ?? 1));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [lay, k, c1, c2] of [[0, 1, o.color, o.color2], [1, 0.7, o.color2, o.color]]) {
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1), x = x0 + u * w, base = H * o.y + Math.sin(u * 5 + a0 + lay * 2) * H * 0.06 + Math.sin(u * 13 - a0 * 2) * H * 0.02;
        const hh = H * 0.42 * k * (0.25 + Math.min(1.1, v[lay ? m - 1 - i : i] * o.intensity * 1.2)) * Math.sin(Math.PI * u);
        const g = ctx.createLinearGradient(0, base, 0, base - hh);
        g.addColorStop(0, rgba(c1, o.opacity * 0.5 * k)); g.addColorStop(0.35, rgba(c1, o.opacity * 0.22 * k)); g.addColorStop(1, rgba(c2, 0));
        ctx.fillStyle = g; ctx.fillRect(x - w / m * 0.8, base - hh, w / m * 1.6, hh + 2 * S);
      }
    }
    ctx.restore();
  },
  hiperespaco(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, P = rands('hs', n, 61), cx = W * o.x, cy = H * o.y, Rm = Math.hypot(W, H) * 0.6 * o.size;
    const len = 0.03 + Math.min(1, (fd.level || 0) * o.intensity * 1.5) * 0.22;
    ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = P[i];
      const z = cycU(t, L, (0.15 + c * 0.25) * Math.max(0.05, o.speed ?? 1), b), z0 = Math.max(0, z - len);
      const th = a * TAU, r1 = Rm * z * z * z, r0 = Rm * z0 * z0 * z0;
      ctx.strokeStyle = mixHex(o.color2, o.color, z, o.opacity * Math.min(1, z * 2.5));
      ctx.lineWidth = (0.4 + z * 2.8) * S * (0.6 + d);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0); ctx.lineTo(cx + Math.cos(th) * r1, cy + Math.sin(th) * r1); ctx.stroke();
    }
    ctx.restore();
  },
  raiosSol(ctx, W, H, t, L, fd, o, S) {
    const n = o.count | 0, v = sampleBands(fd.bands, Math.ceil(n / 2)), R = Math.hypot(W, H) * 0.5 * o.size, rot = cycA(t, L, 0.01 * (o.speed ?? 1)) / n;
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter';
    const fr = ((rot * n / TAU) % 1 + 1) % 1; // o comprimento segue o ângulo na tela, não o raio: o giro fecha o loop
    const at = (q) => v[Math.max(0, Math.min(v.length - 1, q % n < n / 2 ? q % n : n - 1 - (q % n)))];
    for (let i = 0; i < n; i++) {
      const len = R * (0.35 + Math.min(1.2, (at(i) * (1 - fr) + at(i + 1) * fr) * o.intensity * 1.4)), wd = TAU / n * 0.32;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, rgba(o.color, o.opacity * 0.7)); g.addColorStop(0.5, rgba(o.color2, o.opacity * 0.25)); g.addColorStop(1, rgba(o.color2, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len, i / n * TAU - wd, i / n * TAU + wd); ctx.closePath(); ctx.fill();
    }
    const c = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.18); c.addColorStop(0, rgba('#ffffff', o.opacity)); c.addColorStop(1, rgba(o.color, 0));
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, R * (0.12 + (fd.bass || 0) * o.intensity * 0.06), 0, TAU); ctx.fill();
    ctx.restore();
  },
  ondas3d(ctx, W, H, t, L, fd, o, S) {
    const rows = o.count | 0, w = W * o.size, x0 = W * o.x - w / 2, yb = H * o.y, depth = H * 0.45 * o.size, m = 64, a0 = cycA(t, L, 0.05 * (o.speed ?? 1));
    ctx.save(); ctx.lineJoin = 'round';
    for (let j = 0; j < rows; j++) {
      const z = j / Math.max(1, rows - 1), y = yb - depth * Math.pow(1 - z, 1.4), sc = 0.45 + 0.55 * z, ww = w * sc, xx = W * o.x - ww / 2;
      ctx.beginPath(); ctx.moveTo(xx, y);
      for (let i = 0; i <= m; i++) {
        const u = i / m, cen = Math.exp(-Math.pow((u - 0.5) / 0.18, 2)), bi = Math.floor(Math.abs(u - 0.5) * 2 * 40) + 2;
        const amp = (fd.bands[bi] || 0) * o.intensity * (0.6 + 0.4 * Math.sin(j * 0.8 + a0 + i * 0.25)) + 0.04 * Math.sin(i * 0.9 + j * 1.7 + a0 * 2);
        ctx.lineTo(xx + u * ww, y - cen * amp * H * 0.16 * sc);
      }
      ctx.lineTo(xx + ww, y); ctx.closePath();
      if ((o.cover ?? 0.9) > 0.01) { ctx.fillStyle = rgba(o.fillColor || '#05060c', o.cover ?? 0.9); ctx.fill(); }
      ctx.strokeStyle = mixHex(o.color2, o.color, z, o.opacity * (0.35 + 0.65 * z)); ctx.lineWidth = (0.8 + z * 1.4) * S; ctx.stroke();
    }
    ctx.restore();
  },
  espiralSom(ctx, W, H, t, L, fd, o, S) {
    const turns = o.rings | 0, R = Math.min(W, H) * 0.4 * o.size, n = 360, rot = cycA(t, L, 0.02 * (o.speed ?? 1));
    ctx.save(); ctx.translate(W * o.x, H * o.y); ctx.rotate(rot); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const u = i / n, th = u * turns * TAU, r = R * (0.08 + 0.92 * u), e = Math.min(1.2, fd.bands[Math.floor(u * 63)] * o.intensity * 1.3);
      const x = Math.cos(th) * r, y = Math.sin(th) * r, out = e * R * 0.12;
      ctx.strokeStyle = pal(o, u, o.opacity * (0.35 + 0.65 * Math.min(1, e + 0.1)), t, L); ctx.lineWidth = (1 + u * 2.5) * S;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(th) * out, y + Math.sin(th) * out); ctx.stroke();
    }
    ctx.restore();
  },
  gradeRetro(ctx, W, H, t, L, fd, o, S) {
    const hz = H * o.y, sz = o.size, b = (fd.bass || 0) * o.intensity, cx = W * o.x;
    ctx.save();
    // sol listrado
    const R = Math.min(W, H) * 0.22 * sz * (1 + b * 0.08);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
    const g = ctx.createLinearGradient(0, hz - R * 2, 0, hz); g.addColorStop(0, rgba(o.color, o.opacity)); g.addColorStop(1, rgba(o.color2, o.opacity));
    ctx.fillStyle = g; ctx.shadowColor = rgba(o.color2, 0.9); ctx.shadowBlur = 40 * S; ctx.beginPath(); ctx.arc(cx, hz - R * 0.35, R, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 7; i++) { const yy = hz - R * 0.35 + R * (0.05 + i * 0.13), hh = R * (0.015 + i * 0.012); ctx.fillRect(cx - R, yy, R * 2, hh); }
    ctx.restore();
    // montanhas do espectro no horizonte
    const v = sampleBands(fd.bands, 32), mw = W * 1.1 * sz;
    ctx.beginPath(); ctx.moveTo(cx - mw / 2, hz);
    for (let i = 0; i <= 64; i++) { const u = i / 64, k = Math.abs(u - 0.5) * 2, vv = v[Math.min(31, Math.floor((1 - k) * 31))]; ctx.lineTo(cx - mw / 2 + u * mw, hz - (0.02 + vv * o.intensity * 0.12 + 0.05 * Math.abs(Math.sin(i * 1.7))) * H * k); }
    ctx.lineTo(cx + mw / 2, hz); ctx.closePath(); ctx.fillStyle = rgba('#0b0418', o.opacity); ctx.fill(); ctx.strokeStyle = rgba(o.grid || o.color2, o.opacity * 0.8); ctx.lineWidth = 1.5 * S; ctx.stroke();
    // chão em grade andando
    ctx.beginPath(); ctx.rect(0, hz, W, H - hz); ctx.clip();
    ctx.fillStyle = rgba('#0b0418', o.opacity * 0.85); ctx.fillRect(0, hz, W, H - hz);
    ctx.strokeStyle = rgba(o.grid || o.color2, o.opacity * (0.6 + 0.4 * Math.min(1, b))); ctx.shadowColor = rgba(o.grid || o.color2, 1); ctx.shadowBlur = 10 * S; ctx.lineWidth = 1.4 * S;
    ctx.beginPath();
    for (let i = -14; i <= 14; i++) { ctx.moveTo(cx + i * W * 0.02, hz); ctx.lineTo(cx + i * W * 0.22, H * 1.05); }
    const ph = cycU(t, L, 0.5 * Math.max(0.05, o.speed ?? 1));
    for (let i = 0; i < 14; i++) { const z = (i + ph) / 14, yy = hz + (H - hz) * Math.pow(z, 2.4); ctx.moveTo(0, yy); ctx.lineTo(W, yy); }
    ctx.stroke();
    ctx.restore();
  },
});

// v1.76: linha que desenha com o som, superfície de água e chão de terra com poeira (js/video/viz-som.js)
Object.assign(LAYER_TYPES, SOM_TYPES);
Object.assign(DRAW, SOM_DRAW);

/** Desenha só uma camada (miniaturas do painel Visualizador). S pode ser forçado para linhas visíveis em tela pequena. */
export function drawLayer(ctx, W, H, t, L, fd, o, Sover) {
  const S = Sover ?? Math.min(W, H) / 1080;
  if (!DRAW[o.type]) return;
  ctx.save(); try { DRAW[o.type](ctx, W, H, t, L, fd, o, S); } catch (e) { console.warn('visualizador', o.type, e); } ctx.restore();
}
