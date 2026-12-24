// Brisa Lab Studio — v1.96: editor de capa (capa do vídeo 1280×720 e capa do canal 2560×1440).
// Um lugar só para montar a capa: a imagem e cada texto ou forma são peças que se clicam e se arrastam
// direto na prévia; o painel ao lado mostra só os ajustes da peça escolhida. Os estilos antigos
// (do manual, manuscrita, faixa com selo) viraram "Modelos" que montam as peças e continuam editáveis.
// Só canvas 2D e fontes que já vêm com o app (nada de serviço externo).
import { FONTS, fontCss } from './video/elements.js';
import * as CN from './canal.js';

export const CAPA_SIZES = { video: { W: 1280, H: 720 }, canal: { W: CN.BANNER.W, H: CN.BANNER.H } };
const C = CN.CORES;
const uid = () => 'i' + Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const textDef = (o = {}) => ({ id: uid(), type: 'text', name: 'Texto', text: 'Seu texto', bind: null, font: 'fell', weight: 400, italic: false,
  size: 64, color: 'auto', alpha: 1, x: 64, y: 64, align: 'left', upper: false, spacing: 0, lines: 1, w: 0,
  shadow: 0, stroke: 0, strokeColor: '#000000', box: false, boxColor: C.papel, boxAlpha: 0.94, boxPad: 0.35, boxRadius: 0, subtle: false, hidden: false, ...o });
export const shapeDef = (o = {}) => ({ id: uid(), type: 'shape', name: 'Forma', shape: 'rect', x: 100, y: 100, w: 400, h: 160,
  color: C.papel, alpha: 0.94, radius: 0, soft: 0, fit: null, padX: 22, padY: 14, hidden: false, ...o });
export const bgDef = (o = {}) => ({ src: 'video', mediaId: null, t: 0.37, zoom: 1, fx: 0.5, fy: 0.5, bright: 0, contrast: 0, sat: 0, warm: 0,
  blur: 0, vignette: 0, veil: 0, veilColor: C.papel, color: C.papel, ...o });
const BG_ADJ = ['bright', 'contrast', 'sat', 'warm', 'blur', 'vignette', 'veil'];

// ------------------------------------------------------------------ modelos
let mctx = null;
const mc = () => (mctx ||= (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(8, 8) : document.createElement('canvas')).getContext('2d'));
const fontOf = (it, size = it.size) => `${it.italic ? 'italic ' : ''}${it.weight || 400} ${size}px ${fontCss(it.font)}`;
function widthOf(it, text, size) { const g = mc(); g.font = fontOf(it, size); if ('letterSpacing' in g) g.letterSpacing = (it.spacing || 0) * size + 'px'; return g.measureText(text).width; }

export const TEMPLATES = [
  { v: 'manual', t: 'Do manual', d: 'Título no alto em papel' },
  { v: 'manuscrita', t: 'Manuscrita', d: 'Letra cursiva grande e transparente' },
  { v: 'faixa', t: 'Faixa com selo', d: 'Faixa escura e selo colorido', only: 'video' },
  { v: 'centro', t: 'Título central', d: 'Título grande no meio' },
  { v: 'limpa', t: 'Só a imagem', d: 'Sem texto' },
];

/** Monta as peças de um modelo. ctx = { c (canal), pub (kit), kind, legacy (c.thumb ou c.banner) }. */
export function templateItems(v, { c, pub = {}, kind = 'video', legacy = {} } = {}) {
  const { W, H } = CAPA_SIZES[kind];
  const k = W / 1280, S = CN.BANNER.safe, kb = W / CN.BANNER.W;
  const box = kind === 'video' ? { x: 0, y: 0, w: W, h: H } : { x: S.x * kb, y: S.y * kb, w: S.w * kb, h: S.h * kb };
  const titleBind = kind === 'video' ? 'title' : 'name';
  const script = legacy.script || {};
  if (v === 'limpa') return [];
  if (v === 'manuscrita') {
    const f = { sacramento: 'sacramento', dancing: 'dancing', vibes: 'vibes' }[script.font] || 'sacramento';
    const it = textDef({ name: 'Texto manuscrito', bind: titleBind, text: script.text || '', font: f, weight: f === 'dancing' ? 500 : 400, italic: false,
      align: 'center', color: script.color || '#FFFFFF', alpha: script.alpha ?? 0.72, stroke: Math.max(0, (script.weight ?? 1)) * 0.35, strokeColor: script.color || '#FFFFFF', shadow: script.shadow || 0 });
    const txt = it.text || (kind === 'video' ? CN.chapterTitle(c) : (legacy.name ?? CN.CANAL.name));
    const want = box.w * clamp(script.width ?? 0.72, 0.3, 0.95);
    it.size = Math.round(clamp(want / Math.max(1, widthOf(it, txt, 100)) * 100, 20, box.h * 0.95));
    it.x = box.x + box.w / 2; it.y = box.y + box.h * clamp(script.y ?? 0.5, 0.1, 0.9) - it.size * 0.6;
    return [it];
  }
  if (v === 'faixa') {
    const pos = pub.pos || 'centro';
    const y0 = pos === 'topo' ? 0 : pos === 'baixo' ? H * 0.5 : H * 0.22;
    const band = shapeDef({ name: 'Faixa escura', shape: 'band', x: 0, y: y0, w: W, h: H * 0.5, color: '#000000', alpha: 0.55 });
    const title = textDef({ name: 'Texto da faixa', text: (pub.thumb || (pub.title || '').split(/[|—–-]|\p{Extended_Pictographic}/u)[0] || 'Seu título').trim(), font: 'serif', weight: 700,
      size: 92, align: 'center', upper: true, color: pub.color || '#ffffff', shadow: 0.6, x: W / 2, lines: 3, w: W * 0.84, y: y0 + H * 0.25 - 92 * 0.95 });
    const out = [band, title];
    if (pub.sub) out.push(textDef({ name: 'Selo', text: pub.sub, font: 'sans', weight: 600, size: 46, align: 'center', color: '#0b1220', x: W / 2, y: title.y + 92 * 1.2 + 20,
      box: true, boxColor: pub.accent || '#8fd3c7', boxAlpha: 1, boxPad: 0.55, boxRadius: 1 }));
    return out;
  }
  if (v === 'centro') {
    const t = textDef({ name: 'Título', bind: titleBind, font: 'fell', italic: true, size: Math.round((kind === 'video' ? 96 : 150) * (kind === 'video' ? k : kb * 1.6)), align: 'center', x: box.x + box.w / 2, shadow: 0.25, text: '' });
    t.y = box.y + box.h / 2 - t.size * 0.75;
    const s = textDef({ name: 'Linha de baixo', bind: kind === 'video' ? 'sub' : 'tagline', font: 'karla', weight: 500, size: Math.round(t.size * 0.32), align: 'center', upper: kind === 'video', spacing: 0.08, subtle: true, x: t.x, y: t.y + t.size * 1.25, text: '' });
    return [t, s];
  }
  // do manual
  if (kind === 'canal') {
    const size = Math.round((legacy.size || 112) * kb);
    const name = textDef({ name: 'Nome do canal', bind: 'name', text: legacy.name && legacy.name !== CN.CANAL.name ? legacy.name : '', font: 'fell', italic: true, size, align: 'center', x: box.x + box.w / 2,
      color: legacy.ink === 'papel' ? C.papel : legacy.ink === 'nanquim' ? C.nanquim : 'auto' });
    const tag = textDef({ name: 'Frase de apoio', bind: 'tagline', text: '', font: 'karla', weight: 500, size: Math.round(40 * kb), align: 'center', subtle: true, x: name.x,
      color: name.color, hidden: legacy.tag === false });
    const blockH = size * 0.8 + (tag.hidden ? 0 : tag.size * 1.7);
    name.y = box.y + (box.h - blockH) / 2 - size * 0.08; tag.y = name.y + size * 1.15 + tag.size * 0.2;
    return [name, tag];
  }
  const th = legacy;
  const M = 64 * k, size = Math.round((th.size || 64) * k), fsize = Math.round((th.fsize || 24) * k);
  const center = th.align === 'center';
  const ink = th.ink === 'papel' ? C.papel : th.ink === 'nanquim' ? C.nanquim : th.ink && String(th.ink).startsWith('#') ? th.ink : 'auto';
  const title = textDef({ name: 'Título', bind: 'title', text: th.title || '', font: 'fell', italic: true, size, align: center ? 'center' : 'left', x: center ? W / 2 : M, y: M,
    color: ink, alpha: th.inkAlpha ?? 1, lines: th.lines === 2 ? 2 : 1, w: W * 0.6 - M });
  const sub = textDef({ name: 'Linha de baixo', bind: 'sub', text: th.sub == null ? '' : th.sub, font: 'karla', weight: 500, size: fsize, align: title.align, x: title.x,
    y: M + size * 1.15 * (title.lines) + fsize * 0.35, upper: th.upper !== false, color: ink, alpha: th.inkAlpha ?? 1, subtle: true });
  if (th.sub != null && !String(th.sub).trim()) sub.hidden = true;
  const labelOn = th.label ?? (CN.sceneMode(c?.cat, c?.mode) === 'max');
  const paper = shapeDef({ name: 'Papel atrás do texto', fit: [title.id, sub.id], padX: Math.round(0.9 * fsize), padY: Math.round(0.55 * fsize), color: th.labelColor || C.papel,
    alpha: th.labelAlpha ?? 0.94, radius: 2 * k, hidden: !labelOn });
  return [paper, title, sub];
}

/** Capa nova (ou a que já existia, convertida das opções antigas da v1.93–v1.95). Fica em c.capa[kind]. */
export function capaDoc(c, kind, pub = {}) {
  c.capa ||= {};
  if (c.capa[kind]?.items) { c.capa[kind].bg = bgDef(c.capa[kind].bg); return c.capa[kind]; }
  const legacy = kind === 'video' ? (c.thumb || {}) : (c.banner || {});
  const style = legacy.style || 'manual';
  const tpl = style === 'manuscrita' ? 'manuscrita' : style === 'faixa' && kind === 'video' ? 'faixa' : 'manual';
  const bg = bgDef({ src: legacy.src || 'video', mediaId: legacy.mediaId || null, t: legacy.t ?? 0.37, fy: legacy.fy ?? 0.5,
    veil: kind === 'canal' ? (legacy.veil || 0) : 0 });
  c.capa[kind] = { v: 1, kind, bg, items: templateItems(tpl, { c, pub, kind, legacy }), fmt: legacy.fmt || 'jpg', guides: !!legacy.guides, tpl };
  return c.capa[kind];
}

// ------------------------------------------------------------------ desenho
const lum = (hex) => { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0; return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
const hasFilter = () => { try { const g = mc(); return 'filter' in g; } catch { return false; } };

/** Texto que aparece: o digitado ou, se vazio e ligado ao canal, o do cartão do canal. */
export function textOf(it, bindText) {
  let t = String(it.text ?? '');
  if (it.bind && !t.trim()) t = bindText?.(it.bind) || '';
  return it.upper ? t.toUpperCase() : t;
}
function wrap(it, text, size) {
  if ((it.lines || 1) < 2 || !(it.w > 0)) return [text];
  const words = text.split(/\s+/).filter(Boolean), out = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (widthOf(it, t, size) > it.w && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  if (out.length > it.lines) { const rest = out.splice(it.lines - 1); out.push(rest.join(' ')); }
  return out.length ? out : [''];
}
/** Caixas de todas as peças (em px da capa). Formas com "acompanhar o texto" se ajustam aqui. */
export function layout(doc, bindText) {
  const L = new Map();
  for (const it of doc.items) {
    if (it.type !== 'text') continue;
    const text = textOf(it, bindText);
    const lines = wrap(it, text, it.size);
    const lw = lines.map((l) => widthOf(it, l, it.size));
    const w = Math.max(1, ...lw), lh = it.size * 1.18, h = lines.length * lh;
    const x = it.align === 'center' ? it.x - w / 2 : it.align === 'right' ? it.x - w : it.x;
    const pad = it.box ? it.boxPad * it.size : 0;
    L.set(it.id, { x, y: it.y, w, h, lines, lw, lh, empty: !text.trim(), hx: x - pad, hy: it.y - pad * 0.6, hw: w + 2 * pad, hh: h + pad * 1.2 });
  }
  for (const it of doc.items) {
    if (it.type !== 'shape') continue;
    if (it.fit?.length) {
      const bs = it.fit.map((id) => doc.items.find((x) => x.id === id)).filter((x) => x && !x.hidden && L.get(x.id) && !L.get(x.id).empty).map((x) => L.get(x.id));
      if (bs.length) {
        const x0 = Math.min(...bs.map((b) => b.hx)), y0 = Math.min(...bs.map((b) => b.hy)), x1 = Math.max(...bs.map((b) => b.hx + b.hw)), y1 = Math.max(...bs.map((b) => b.hy + b.hh));
        it.x = x0 - it.padX; it.y = y0 - it.padY; it.w = x1 - x0 + 2 * it.padX; it.h = y1 - y0 + 2 * it.padY;
      }
    }
    L.set(it.id, { x: it.x, y: it.y, w: it.w, h: it.h, hx: it.x, hy: it.y, hw: it.w, hh: it.h });
  }
  return L;
}
function rrect(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function areaLum(ctx, sc, b) {
  try {
    const x = Math.max(0, Math.round(b.hx * sc)), y = Math.max(0, Math.round(b.hy * sc));
    const w = Math.max(1, Math.min(ctx.canvas.width - x, Math.round(b.hw * sc))), hh = Math.max(1, Math.min(ctx.canvas.height - y, Math.round(b.hh * sc)));
    const d = ctx.getImageData(x, y, w, hh).data;
    let s = 0, n = 0; for (let i = 0; i < d.length; i += 32) { s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; }
    return n ? s / n : 255;
  } catch { return 255; }
}
/** Imagem de fundo com enquadramento e ajustes. base = imagem (ou canvas do momento do vídeo) ou null. */
export function drawBg(ctx, doc, base, sc = 1) {
  const { W, H } = CAPA_SIZES[doc.kind], b = doc.bg;
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  ctx.fillStyle = b.src === 'cor' ? b.color : C.papel; ctx.fillRect(0, 0, W, H);
  if (base && b.src !== 'cor') {
    const iw = base.naturalWidth || base.videoWidth || base.width, ih = base.naturalHeight || base.videoHeight || base.height;
    if (iw && ih) {
      const s = Math.max(W / iw, H / ih) * Math.max(1, b.zoom || 1), dw = iw * s, dh = ih * s;
      const x = (W - dw) * clamp(b.fx ?? 0.5, 0, 1), y = (H - dh) * clamp(b.fy ?? 0.5, 0, 1);
      const blur = (b.blur || 0) * W / 1280 * 12;
      const f = `brightness(${1 + (b.bright || 0)}) contrast(${1 + (b.contrast || 0)}) saturate(${1 + (b.sat || 0)})${blur > 0.2 ? ` blur(${blur * sc}px)` : ''}`;
      if (hasFilter()) {
        ctx.filter = f;
        const m = blur > 0.2 ? blur * 2 : 0; // amplia um pouco para o desfoque não clarear as bordas
        ctx.drawImage(base, x - m, y - m, dw + 2 * m, dh + 2 * m);
        ctx.filter = 'none';
      } else {
        ctx.drawImage(base, x, y, dw, dh);
        if (b.bright || b.contrast || b.sat) pixelAdjust(ctx, b);
      }
    }
  }
  if (b.warm) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = Math.min(0.6, Math.abs(b.warm) * 0.6); ctx.fillStyle = b.warm > 0 ? '#ff9a3c' : '#3c86ff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  if (b.veil > 0) { ctx.globalAlpha = Math.min(0.9, b.veil); ctx.fillStyle = b.veilColor || C.papel; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (b.vignette > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,14,10,${Math.min(0.9, b.vignette)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
function pixelAdjust(ctx, b) {
  const cv = ctx.canvas, im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data;
  const br = 1 + (b.bright || 0), ct = 1 + (b.contrast || 0), st = 1 + (b.sat || 0);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * br, g = d[i + 1] * br, bl = d[i + 2] * br;
    r = (r - 128) * ct + 128; g = (g - 128) * ct + 128; bl = (bl - 128) * ct + 128;
    const l = 0.3 * r + 0.59 * g + 0.11 * bl;
    d[i] = l + (r - l) * st; d[i + 1] = l + (g - l) * st; d[i + 2] = l + (bl - l) * st;
  }
  ctx.putImageData(im, 0, 0);
}
/** Peças (formas e textos) por cima do fundo já desenhado em ctx. sc = escala da tela. */
export function drawItems(ctx, doc, { sc = 1, bindText, L = layout(doc, bindText) } = {}) {
  for (const it of doc.items) {
    if (it.hidden) continue;
    const b = L.get(it.id); if (!b) continue;
    ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (it.type === 'shape') drawShape(ctx, it, sc);
    else if (!b.empty) drawText(ctx, it, b, sc);
    ctx.restore();
  }
  return L;
}
function drawShape(ctx, it, sc) {
  const { x, y, w, h } = it;
  ctx.globalAlpha = clamp(it.alpha ?? 1, 0, 1);
  if (it.shape === 'band') {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, hexA(it.color, 0)); g.addColorStop(0.5, hexA(it.color, 1)); g.addColorStop(1, hexA(it.color, 0));
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h); return;
  }
  const soft = (it.soft || 0) * Math.min(w, h) * 0.25;
  if (soft > 0.5 && hasFilter()) ctx.filter = `blur(${soft * sc}px)`;
  ctx.fillStyle = it.color;
  if (it.shape === 'ellipse') { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); }
  else rrect(ctx, x, y, w, h, it.shape === 'pill' ? h / 2 : (it.radius || 0));
  ctx.fill(); ctx.filter = 'none';
}
function hexA(hex, a) { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0; return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function inkOf(ctx, it, b, sc) {
  if (it.color && it.color !== 'auto') return it.color;
  const under = it.box ? lum(it.boxColor) * it.boxAlpha + areaLum(ctx, sc, b) * (1 - it.boxAlpha) : areaLum(ctx, sc, b);
  return under < 120 ? C.papel : it.subtle ? C.sepia : C.nanquim;
}
function drawText(ctx, it, b, sc) {
  const ink = inkOf(ctx, it, b, sc);
  if (it.box) {
    const pad = it.boxPad * it.size;
    ctx.globalAlpha = clamp(it.boxAlpha ?? 1, 0, 1); ctx.fillStyle = it.boxColor;
    rrect(ctx, b.hx, b.hy, b.hw, b.hh, (it.boxRadius || 0) * (b.hh / 2)); ctx.fill(); ctx.globalAlpha = 1;
    void pad;
  }
  // desenha opaco numa camada à parte e aplica a transparência de uma vez (o contorno não soma por cima da letra)
  const m = it.size * 0.6 + (it.stroke || 0) * it.size * 0.1;
  const cw = Math.ceil((b.w + 2 * m) * sc), ch = Math.ceil((b.h + 2 * m) * sc);
  if (cw < 1 || ch < 1) return;
  const off = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : Object.assign(document.createElement('canvas'), { width: cw, height: ch });
  const g = off.getContext('2d');
  g.scale(sc, sc);
  g.font = fontOf(it); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if ('letterSpacing' in g) g.letterSpacing = (it.spacing || 0) * it.size + 'px';
  g.lineJoin = 'round'; g.lineCap = 'round';
  b.lines.forEach((ln, i) => {
    const lx = m + (it.align === 'center' ? (b.w - b.lw[i]) / 2 : it.align === 'right' ? b.w - b.lw[i] : 0);
    const ly = m + i * b.lh + it.size * 0.92;
    if (it.stroke > 0) { g.lineWidth = it.stroke * it.size * 0.12; g.strokeStyle = it.strokeColor || '#000'; g.strokeText(ln, lx, ly); }
    g.fillStyle = ink; g.fillText(ln, lx, ly);
  });
  if (it.shadow > 0) { ctx.shadowColor = `rgba(20,14,10,${Math.min(0.9, it.shadow)})`; ctx.shadowBlur = it.size * 0.18 * sc; ctx.shadowOffsetY = it.size * 0.03 * sc; }
  ctx.globalAlpha = clamp(it.alpha ?? 1, 0.02, 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(off, Math.round((b.x - m) * sc), Math.round((b.y - m) * sc));
}
/** Capa completa em W×H (para salvar). */
export function renderCapa(cv, doc, base, bindText) {
  const { W, H } = CAPA_SIZES[doc.kind];
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  drawBg(g, doc, base, 1);
  drawItems(g, doc, { sc: 1, bindText });
  return cv;
}
export function drawGuides(ctx, doc, sc) {
  const { W, H } = CAPA_SIZES[doc.kind];
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  (doc.kind === 'video' ? CN.drawThumbGuides : CN.drawBannerGuides)(ctx, W, H);
  ctx.restore();
}
export const fontList = () => FONTS;
