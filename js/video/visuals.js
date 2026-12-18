// Brisa Lab Studio — efeitos visuais reativos ao som (desenho em canvas 2D).
// Tudo depende só do tempo dentro do loop e da tabela de análise, então o
// vídeo fecha o loop perfeitamente.
import { rng } from '../audio/dsp.js';
import { applyVfx } from './vfx.js';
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
      drawMediaLayers(ctx, W, H, t, L, fd, ob, bgLayers.slice(i, j));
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
    const qShake = Math.max(1, Math.round(L * 5)) / L;
    const sx = bg.zoom * 0.015 * W * Math.sin(ph) + bg.shake * 0.006 * W * fd.bass * Math.sin(TAU * qShake * t);
    const sy = bg.zoom * 0.01 * H * Math.sin(2 * ph) + bg.shake * 0.006 * H * fd.bass * Math.cos(TAU * qShake * 1.3 * t);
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
    if (mt && MOTIONS[mt]?.oneWay && p > 0.85) pass(motionAt(mt, A, p - 1, q, L, msp), Math.sin(((p - 0.85) / 0.15) * Math.PI / 2) ** 2);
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
      ctx.save(); ctx.rotate((k % 2 ? -1 : 1) * ph * (k + 1) * 0.5 + k);
      const col = mixHex(o.color, o.color2, k / Math.max(1, o.rings - 1), o.opacity * (0.55 + 0.45 * Math.min(1, e + 0.2)));
      ctx.strokeStyle = col; ctx.shadowColor = col;
      for (let i = 0; i < petals; i++) {
        ctx.rotate(TAU / petals);
        const len = rr * (0.55 + 0.25 * e + 0.05 * Math.sin(ph * 3 + i));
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
  return { ...fd, bands: sc(fd.bands), peaks: sc(fd.peaks), wave: fd.wave.map((v) => v * g), level, bass };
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
  if (lastL < 0) drawPost(ctx, W, H, scene.bg, fd.f);
  stack.forEach(([k, o], i) => {
    if (k === 'fx') { const x = fxNow(o, t, L); if (x) list.push(x); return; }
    flush();
    if (k === 'bg') { drawBgAt(ctx, W, H, t, L, fd, o, bgLayers); if (i === lastL) drawPost(ctx, W, H, scene.bg, fd.f); return; }
    if (o.on && DRAW[o.type]) {
      ctx.save();
      if (o.type === 'texto' || o.type === 'forma' || o.type === 'imagem') DRAW[o.type](ctx, W, H, t, L, fd, o, S);
      else wrapLayer(ctx, W, H, t, L, fd, o, S, () => DRAW[o.type](ctx, W, H, t, L, fd, o, S));
      ctx.restore();
    }
    if (i === lastL) drawPost(ctx, W, H, scene.bg, fd.f);
  });
  ctx.restore();
  flush();
}
