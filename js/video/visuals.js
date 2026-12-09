// Brisa Lab Studio — efeitos visuais reativos ao som (desenho em canvas 2D).
// Tudo depende só do tempo dentro do loop e da tabela de análise, então o
// vídeo fecha o loop perfeitamente.
import { rng } from '../audio/dsp.js';
import { applyVfx } from './vfx.js';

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
  texto: { name: 'Texto / título', def: common({ y: 0.14, size: 0.5, intensity: 0.2, text: 'Brisa Lab', font: 'serif' }),
    extra: [{ key: 'text', label: 'Texto', type: 'text' },
      { key: 'font', label: 'Fonte', type: 'select', options: [{ v: 'serif', t: 'Elegante' }, { v: 'sans', t: 'Moderna' }, { v: 'mono', t: 'Máquina de escrever' }] }] },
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
};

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
  const iw = img.videoWidth || img.width, ih = img.videoHeight || img.height;
  if (!iw || !ih) return;
  if (mode === 'fill') { ctx.drawImage(img, 0, 0, W, H); return; }
  const s = mode === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
  const w = iw * s, h = ih * s;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

function drawBackground(ctx, W, H, t, L, fd, bg, bgLayers, frameIdx) {
  const ph = TAU * t / L;
  const S = Math.min(W, H) / 1080;
  if (!bgLayers.length) {
    const a = ph;
    const g = ctx.createLinearGradient(W / 2 + Math.cos(a) * W, H / 2 + Math.sin(a) * H, W / 2 - Math.cos(a) * W, H / 2 - Math.sin(a) * H);
    g.addColorStop(0, bg.gradA); g.addColorStop(1, bg.gradB);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const zoom = 1 + bg.zoom * 0.08 * (0.5 - 0.5 * Math.cos(ph)) + bg.pulse * 0.035 * fd.bass;
    const qShake = Math.max(1, Math.round(L * 5)) / L;
    const sx = bg.zoom * 0.015 * W * Math.sin(ph) + bg.shake * 0.006 * W * fd.bass * Math.sin(TAU * qShake * t);
    const sy = bg.zoom * 0.01 * H * Math.sin(2 * ph) + bg.shake * 0.006 * H * fd.bass * Math.cos(TAU * qShake * 1.3 * t);
    const canF = supportsFilter(ctx);
    if (bg.fit === 'contain-blur') {
      ctx.save();
      if (canF) ctx.filter = `blur(${Math.round(40 * S)}px) brightness(0.6)`;
      for (const l of bgLayers) { ctx.globalAlpha = l.a; drawImageFit(ctx, l.img, W, H, 'cover'); }
      ctx.restore();
      if (!canF) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H); }
    }
    ctx.save();
    ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
    if (bg.blur > 0 && canF) ctx.filter = `blur(${(bg.blur * 20 * S).toFixed(1)}px)`;
    for (const l of bgLayers) {
      ctx.globalAlpha = l.a;
      const mode = l.fit === 'fill' ? (bg.fit === 'cover' ? 'fill' : 'contain') : bg.fit === 'contain-blur' ? 'contain' : bg.fit;
      drawImageFit(ctx, l.img, W, H, mode);
    }
    ctx.restore();
  }
  if (bg.darken > 0) { ctx.fillStyle = `rgba(0,0,0,${bg.darken * 0.75})`; ctx.fillRect(0, 0, W, H); }
  if (bg.tintAmt > 0) { ctx.fillStyle = rgba(bg.tint, bg.tintAmt * 0.45); ctx.fillRect(0, 0, W, H); }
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
  texto(ctx, W, H, t, L, fd, o, S) {
    if (!o.text) return;
    const fam = o.font === 'sans' ? 'system-ui, "Segoe UI", Roboto, sans-serif' : o.font === 'mono' ? '"Courier New", monospace' : 'Georgia, "Times New Roman", serif';
    const px = Math.round(Math.min(W, H) * 0.12 * o.size * (1 + fd.bass * o.intensity * 0.08));
    ctx.save();
    ctx.font = `${o.font === 'serif' ? 'italic ' : ''}500 ${px}px ${fam}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18 * S;
    ctx.fillStyle = rgba(o.color, o.opacity);
    const lines = String(o.text).split('\n');
    lines.forEach((ln, i) => ctx.fillText(ln, W * o.x, H * o.y + (i - (lines.length - 1) / 2) * px * 1.2));
    ctx.restore();
  },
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

export function drawScene(ctx, W, H, t, L, fd, scene, bgLayers) {
  const S = Math.min(W, H) / 1080;
  fd = reactFd(fd, scene.react);
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawBackground(ctx, W, H, t, L, fd, scene.bg, bgLayers, fd.f);
  for (const layer of scene.layers) {
    if (!layer.on || !DRAW[layer.type]) continue;
    ctx.save();
    DRAW[layer.type](ctx, W, H, t, L, fd, layer, S);
    ctx.restore();
  }
  drawPost(ctx, W, H, scene.bg, fd.f);
  ctx.restore();
  if (scene.fx?.length) applyVfx(ctx, W, H, t, L, fd, scene.fx, fd.f || Math.floor(t * 30));
}
