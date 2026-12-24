// Brisa Lab Studio — editor de capa (capa do vídeo 1280×720 e capa do canal 2560×1440).
// v1.96: a imagem e cada texto ou forma são peças que se clicam e se arrastam direto na prévia.
// v1.97: os textos e as formas da capa são os MESMOS do editor de vídeo (mesmas fontes, estilos, contorno,
// brilho, degradê, 3D, reflexo, fundo do texto…) e são desenhados pelo mesmo código (video/elements.js).
// Assim um texto feito no Vídeo pode ir para a capa igualzinho, e vice-versa.
// v2.0: a mesma tela virou editor de imagens: artes em qualquer tamanho, várias imagens em camadas, ajustes de foto,
// efeitos, fundos desenhados e transparência (motor em js/imagem/).
import { FONTS, fontCss, drawText, drawShape, drawImageEl, elementBox, OVERLAY_FRAMES } from './video/elements.js';
import { counterText } from './video/elements-mais.js';
import { applyAdj, hasAdj, perspective, srcW, srcH } from './imagem/ajustes.js';
import { drawGradient, drawPattern, artTemplate, isArtTemplate } from './imagem/artes.js';
import { newLayer } from './video/visuals.js';
import * as CN from './canal.js';

export const CAPA_SIZES = { video: { W: 1280, H: 720 }, canal: { W: CN.BANNER.W, H: CN.BANNER.H } };
const C = CN.CORES;
const uid = () => 'c' + Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Tamanho de uma capa fixa ('video' | 'canal') ou de uma arte livre (o próprio documento, com W e H). */
export const dims = (k) => (typeof k === 'string' ? CAPA_SIZES[k] : k?.W ? { W: k.W, H: k.H } : CAPA_SIZES[k?.kind]) || CAPA_SIZES.video;
export const isArt = (doc) => !!doc?.W;
const M_OF = (k) => { const d = dims(k); return Math.min(d.W, d.H); };
/** Tamanho do texto do editor de vídeo para uma letra de px pixels numa capa (o vídeo usa M·0,12·size). */
const sizeFor = (px, kind) => px / (M_OF(kind) * 0.12);
const STILL = { t0: 0, t1: null, anIn: 'nenhuma', anOut: 'nenhuma', kf: null, fx: [], intensity: 0 };

export function textDef(o = {}) {
  const n = newLayer('texto');
  return { ...n, ...STILL, id: uid(), name: 'Texto', text: 'Seu texto', bind: null, autoInk: false, subtle: false, font: 'fell', italic: true, bold: false,
    color: '#FFFFFF', opacity: 1, shadow: 0, x: 0.5, y: 0.5, size: 0.6, align: 'center', hidden: false, ...o };
}
export function shapeDef(o = {}) {
  const n = newLayer('forma');
  return { ...n, ...STILL, id: uid(), name: 'Forma', shape: 'retangulo', w: 0.5, h: 0.2, size: 1, radius: 0.04, color: C.papel, opacity: 0.94, shadow: 0,
    fit: null, padX: 0.03, padY: 0.02, hidden: false, ...o };
}
/** Camada de imagem (foto, PNG, recorte ou pintura à mão). */
export function imageDef(o = {}) {
  return { ...newLayer('imagem'), ...STILL, id: uid(), name: 'Imagem', x: 0.5, y: 0.5, size: 1, shadow: 0, opacity: 1, adj: {}, persH: 0, persV: 0, hidden: false, ...o };
}
export const bgDef = (o = {}) => ({ src: 'video', mediaId: null, t: 0.37, zoom: 1, fx: 0.5, fy: 0.5, bright: 0, contrast: 0, sat: 0, warm: 0,
  blur: 0, vignette: 0, veil: 0, veilColor: C.papel, color: C.papel, ...o });
/** Um texto do editor de vídeo vira peça da capa (parado: sem animação de entrada/saída). */
export function fromVideoLayer(l, name) {
  const o = { ...newLayer(l.type === 'forma' ? 'forma' : 'texto'), ...JSON.parse(JSON.stringify(l)) };
  if (o.cnt) { const a = o.t0 || 0, b = o.t1 ?? a + 10; o.text = counterText(o, o.cnt === 'numero' ? b : a, a, b); }
  for (const k of ['tx', 'cnt', 'ak', 'trace']) delete o[k]; // v2.0: a capa é parada: nada de palavra por palavra, contador ou traço que se desenha
  return { ...o, ...STILL, fx: (o.fx || []).filter(() => false), id: uid(), name: name || (o.type === 'texto' ? 'Texto do vídeo' : 'Forma do vídeo'), bind: null, hidden: false };
}

// ------------------------------------------------------------------ medir
let mctx = null;
const mc = () => (mctx ||= (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(8, 8) : document.createElement('canvas')).getContext('2d'));
function textWidth(o, text, kind) {
  const g = mc(), px = Math.max(4, Math.round(M_OF(kind) * 0.12 * o.size));
  g.font = `${o.italic ? 'italic ' : ''}${o.bold ? '700' : '500'} ${px}px ${fontCss(o.font)}`;
  if ('letterSpacing' in g) g.letterSpacing = `${((o.spacing || 0) * px).toFixed(1)}px`;
  return g.measureText(o.upper ? text.toUpperCase() : text).width;
}
/** Texto que aparece: o digitado ou, se vazio e ligado ao canal, o do cartão do canal. */
export function textOf(it, bindText) {
  const t = String(it.text ?? '');
  return it.bind && !t.trim() ? (bindText?.(it.bind) || '') : t;
}

// ------------------------------------------------------------------ modelos
export const TEMPLATES = [
  { v: 'manual', t: 'Do manual', d: 'Título no alto em papel' },
  { v: 'manuscrita', t: 'Manuscrita', d: 'Letra cursiva grande e transparente' },
  { v: 'faixa', t: 'Faixa com selo', d: 'Faixa escura e selo colorido', only: 'video' },
  { v: 'centro', t: 'Título central', d: 'Título grande no meio' },
  { v: 'limpa', t: 'Só a imagem', d: 'Sem texto' },
];
/** Monta as peças de um modelo. ctx = { c (canal), pub (kit), kind, legacy (c.thumb ou c.banner) }. */
export function templateItems(v, { c, pub = {}, kind = 'video', legacy = {}, bindText, doc } = {}) {
  if (isArtTemplate(v)) return artOf(v, doc || kind).items;
  if (v === 'limpa') return [];
  const { W, H } = CAPA_SIZES[kind];
  const k = W / 1280, S = CN.BANNER.safe, kb = W / CN.BANNER.W;
  const box = kind === 'video' ? { x: 0, y: 0, w: W, h: H } : { x: S.x * kb, y: S.y * kb, w: S.w * kb, h: S.h * kb };
  const titleBind = kind === 'video' ? 'title' : 'name';
  const subBind = kind === 'video' ? 'sub' : 'tagline';
  const bt = (b) => bindText?.(b) || (b === 'title' ? CN.chapterTitle(c || {}) : b === 'name' ? CN.CANAL.name : '');
  const script = legacy.script || {};
  if (v === 'manuscrita') {
    // como a referência "Om Ganesha" feita no editor de vídeo: letra manuscrita, branca, transparente, no meio
    const it = textDef({ name: 'Texto manuscrito', bind: titleBind, text: script.text || '', font: 'hand', italic: false, align: 'center', color: script.color || '#FFFFFF',
      opacity: script.alpha ?? 0.62, shadow: script.shadow || 0, x: (box.x + box.w / 2) / W, y: (box.y + box.h * clamp(script.y ?? 0.5, 0.1, 0.9)) / H });
    const txt = textOf(it, bt) || 'Om Ganesha';
    const want = box.w * clamp(script.width ?? 0.8, 0.3, 0.95);
    it.size = clamp(it.size * want / Math.max(1, textWidth(it, txt, kind)), 0.2, 4);
    return [it];
  }
  if (v === 'faixa') {
    const pos = pub.pos || 'centro';
    const y0 = pos === 'topo' ? 0 : pos === 'baixo' ? 0.5 : 0.22;
    const band = shapeDef({ name: 'Faixa escura', shape: 'faixaSuave', x: 0.5, y: y0 + 0.25, w: W / M_OF(kind), h: 0.5 * H / M_OF(kind), color: '#000000', opacity: 0.55, radius: 0 });
    const title = textDef({ name: 'Texto da faixa', text: (pub.thumb || (pub.title || '').split(/[|—–-]|\p{Extended_Pictographic}/u)[0] || 'Seu título').trim(), font: 'serif', bold: true, italic: false,
      size: sizeFor(92 * k, kind), upper: true, color: pub.color || '#ffffff', shadow: 0.6, shadowBlur: 0.45, x: 0.5, y: y0 + 0.22 });
    const out = [band, title];
    if (pub.sub) out.push(textDef({ name: 'Selo', text: pub.sub, font: 'sans', bold: true, italic: false, size: sizeFor(46 * k, kind), color: '#0b1220', x: 0.5, y: y0 + 0.36,
      box: 1, boxColor: pub.accent || '#8fd3c7', boxRadius: 1 }));
    return out;
  }
  if (v === 'centro') {
    const t = textDef({ name: 'Título', bind: titleBind, text: '', font: 'fell', italic: true, size: sizeFor(kind === 'video' ? 96 : 150 * kb * 1.6, kind), x: (box.x + box.w / 2) / W, y: (box.y + box.h * 0.45) / H, autoInk: true, shadow: 0.25, shadowBlur: 0.6 });
    const s = textDef({ name: 'Linha de baixo', bind: subBind, text: '', font: 'karla', italic: false, size: t.size * 0.32, upper: kind === 'video', spacing: 0.08, subtle: true, autoInk: true,
      x: t.x, y: t.y + (t.size * 0.12 * M_OF(kind) * 0.95) / H });
    return [t, s];
  }
  // do manual
  if (kind === 'canal') {
    const px = (legacy.size || 112) * kb;
    const ink = legacy.ink === 'papel' ? C.papel : legacy.ink === 'nanquim' ? C.nanquim : null;
    const name = textDef({ name: 'Nome do canal', bind: 'name', text: legacy.name && legacy.name !== CN.CANAL.name ? legacy.name : '', font: 'fell', italic: true, size: sizeFor(px, kind),
      x: (box.x + box.w / 2) / W, y: (box.y + box.h * 0.42) / H, autoInk: !ink, color: ink || C.nanquim });
    const tag = textDef({ name: 'Frase de apoio', bind: 'tagline', text: '', font: 'karla', italic: false, size: sizeFor(40 * kb, kind), subtle: true, x: name.x, y: (box.y + box.h * 0.42 + px * 0.95) / H,
      autoInk: !ink, color: ink === C.papel ? C.papel : C.sepia, hidden: legacy.tag === false });
    return [name, tag];
  }
  const th = legacy;
  const M = 64 * k, px = (th.size || 64) * k, fpx = (th.fsize || 24) * k;
  const center = th.align === 'center';
  const ink = th.ink === 'papel' ? C.papel : th.ink === 'nanquim' ? C.nanquim : th.ink && String(th.ink).startsWith('#') ? th.ink : null;
  const title = textDef({ name: 'Título', bind: 'title', text: th.title || '', font: 'fell', italic: true, size: sizeFor(px, kind), align: center ? 'center' : 'left',
    x: center ? 0.5 : M / W, y: (M + px * 0.6) / H, autoInk: !ink, color: ink || C.nanquim, opacity: th.inkAlpha ?? 1 });
  const sub = textDef({ name: 'Linha de baixo', bind: 'sub', text: th.sub == null ? '' : th.sub, font: 'karla', italic: false, size: sizeFor(fpx, kind), align: title.align, x: title.x,
    y: (M + px * 1.2 + fpx * 0.75) / H, upper: th.upper !== false, spacing: 0.04, autoInk: !ink, subtle: true, color: ink || C.sepia, opacity: th.inkAlpha ?? 1 });
  if (th.sub != null && !String(th.sub).trim()) sub.hidden = true;
  const labelOn = th.label ?? (CN.sceneMode(c?.cat, c?.mode) === 'max');
  const paper = shapeDef({ name: 'Papel atrás do texto', fit: [title.id, sub.id], padX: 0.9 * fpx / M_OF(kind), padY: 0.55 * fpx / M_OF(kind), color: th.labelColor || C.papel,
    opacity: th.labelAlpha ?? 0.94, radius: 0.02, hidden: !labelOn });
  return [paper, title, sub];
}

/** Modelo geral montado para o tamanho da arte: { bg, items }. O texto diminui sozinho se não couber. */
export function artOf(v, docOrKind) {
  const { W, H } = dims(docOrKind), key = typeof docOrKind === 'string' ? docOrKind : { W, H };
  return artTemplate(v, { W, H, shape: shapeDef, text: (o, max = 0.86) => {
    const t = textDef(o), w = Math.max(...String(t.text).split('\n').map((l) => textWidth(t, l, key)));
    if (w > max * W) t.size *= (max * W) / w;
    return t;
  } });
}
/** Converte as peças da v1.96 (pixels) para as peças do editor de vídeo. */
function upgradeV1(doc) {
  const kind = doc.kind, { W, H } = CAPA_SIZES[kind], M = M_OF(kind);
  const ids = new Map();
  doc.items = doc.items.map((it) => {
    if (it.type === 'text') {
      const lines = 1, h = lines * it.size * 1.18;
      const n = textDef({ name: it.name, bind: it.bind, text: it.text, font: it.font, bold: (it.weight || 400) >= 600, italic: !!it.italic, size: sizeFor(it.size, kind),
        align: it.align || 'left', x: it.x / W, y: (it.y + h / 2) / H, upper: !!it.upper, spacing: it.spacing || 0, autoInk: it.color === 'auto', subtle: !!it.subtle,
        color: it.color === 'auto' ? C.nanquim : it.color, opacity: it.alpha ?? 1, shadow: it.shadow || 0, stroke: it.stroke || 0, strokeColor: it.strokeColor || '#000000',
        box: it.box ? (it.boxAlpha ?? 0.94) : 0, boxColor: it.boxColor || C.papel, boxRadius: it.boxRadius || 0, hidden: !!it.hidden });
      ids.set(it.id, n.id); return n;
    }
    const shape = it.shape === 'band' ? 'faixaSuave' : it.shape === 'ellipse' ? 'elipse' : 'retangulo';
    const n = shapeDef({ name: it.name, shape, x: (it.x + it.w / 2) / W, y: (it.y + it.h / 2) / H, w: it.w / M, h: it.h / M, color: it.color, opacity: it.alpha ?? 1,
      radius: it.shape === 'pill' ? 1 : Math.min(1, (it.radius || 0) * 2 / Math.max(1, Math.min(it.w, it.h))), padX: (it.padX ?? 22) / M, padY: (it.padY ?? 14) / M, hidden: !!it.hidden });
    n._fit = it.fit; return n;
  });
  for (const n of doc.items) if (n._fit !== undefined) { n.fit = n._fit ? n._fit.map((id) => ids.get(id)).filter(Boolean) : null; delete n._fit; }
  doc.v = 2;
}
/** Arte livre: fica em c.capa junto com as capas (chave 'a…'), então é guardada e sincronizada do mesmo jeito. */
export function newArt(c, { name = 'Minha arte', W = 1080, H = 1080, bg = 'cor', items = [] } = {}) {
  c.capa ||= {}; const key = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return (c.capa[key] = { v: 2, kind: key, name, W: Math.round(W), H: Math.round(H), bg: bgDef(typeof bg === 'object' ? bg : { src: bg, color: '#ffffff', color2: '#A9C6C4' }), items, fmt: bg === 'nada' ? 'png' : 'jpg', guides: false, tpl: null, at: Date.now() });
}
export const artsOf = (c) => Object.values(c.capa || {}).filter((d) => d?.W).sort((a, b) => (b.at || 0) - (a.at || 0));
/** Capa nova (ou a que já existia, convertida das opções antigas da v1.93–v1.96). Fica em c.capa[kind]. */
export function capaDoc(c, kind, pub = {}, bindText) {
  c.capa ||= {};
  const d = c.capa[kind];
  if (!d && !CAPA_SIZES[kind]) return capaDoc(c, 'video', pub, bindText);
  if (d?.items) {
    d.kind = kind; d.bg = bgDef(d.bg);
    if ((d.v || 1) < 2) upgradeV1(d);
    return d;
  }
  const legacy = kind === 'video' ? (c.thumb || {}) : (c.banner || {});
  const style = legacy.style || 'manual';
  const tpl = style === 'manuscrita' ? 'manuscrita' : style === 'faixa' && kind === 'video' ? 'faixa' : 'manual';
  const bg = bgDef({ src: legacy.src || 'video', mediaId: legacy.mediaId || null, t: legacy.t ?? 0.37, fy: legacy.fy ?? 0.5, veil: kind === 'canal' ? (legacy.veil || 0) : 0 });
  c.capa[kind] = { v: 2, kind, bg, items: templateItems(tpl, { c, pub, kind, legacy, bindText }), fmt: legacy.fmt || 'jpg', guides: !!legacy.guides, tpl };
  return c.capa[kind];
}

// ------------------------------------------------------------------ caixas e desenho
const lum = (hex) => { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0; return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
let hasF = null;
const hasFilter = () => (hasF ??= (() => { try { return 'filter' in mc(); } catch { return false; } })());

// ------------------------------------------------------------------ imagens das camadas
export const PICS = new Map(); // mediaId → imagem aberta (a tela de edição carrega e solta)
const PROC = new Map(); // última versão tratada de cada camada
/** Imagem com perspectiva e ajustes aplicados. cap = maior lado (a prévia usa menos para ficar leve). */
function treated(id, img, adj, ph, pv, cap) {
  if (!hasAdj(adj) && !ph && !pv) return img;
  const key = JSON.stringify([adj, ph, pv, cap]), old = PROC.get(id); if (old && old.img === img && old.key === key) return old.cv;
  const cv = applyAdj(ph || pv ? perspective(img, ph, pv) : img, adj, cap); PROC.set(id, { img, key, cv }); if (PROC.size > 40) PROC.delete(PROC.keys().next().value);
  return cv;
}
const withPic = (it, pic, fn) => { OVERLAY_FRAMES.set(it.id, pic); try { return fn(); } finally { OVERLAY_FRAMES.delete(it.id); } };
/** Matriz que leva um ponto da imagem (em pixels dela) para a arte. */
export function itemMatrix(doc, it) {
  const img = PICS.get(it.mediaId); if (!img) return null;
  const b = layout({ ...doc, items: [it] }).get(it.id), iw = srcW(img), ih = srcH(img), sw = Math.max(1, (1 - it.cropL - it.cropR) * iw), sh = Math.max(1, (1 - it.cropT - it.cropB) * ih);
  return new DOMMatrix().translate(b.cx, b.cy).rotate(it.rot || 0).scale(it.flipH ? -1 : 1, it.flipV ? -1 : 1).translate(-b.w / 2, -b.h / 2).scale(b.w / sw, b.h / sh).translate(-it.cropL * iw, -it.cropT * ih);
}
/** Muda o recorte de uma camada sem mexer no tamanho nem no lugar do que continua aparecendo. */
export function setCrop(doc, it, r) {
  const img = PICS.get(it.mediaId); if (!img) return;
  const { W, H } = dims(doc), M = M_OF(doc), b = layout({ ...doc, items: [it] }).get(it.id), kw = b.w / Math.max(0.01, 1 - it.cropL - it.cropR), kh = b.h / Math.max(0.01, 1 - it.cropT - it.cropB);
  const mid = (o) => [((1 - o.cropR + o.cropL) / 2 - 0.5) * kw * (it.flipH ? -1 : 1), ((1 - o.cropB + o.cropT) / 2 - 0.5) * kh * (it.flipV ? -1 : 1)], a = mid(it), n = mid(r), dx = n[0] - a[0], dy = n[1] - a[1], q = (it.rot || 0) * Math.PI / 180;
  it.x += (dx * Math.cos(q) - dy * Math.sin(q)) / W; it.y += (dx * Math.sin(q) + dy * Math.cos(q)) / H; Object.assign(it, r);
  it.size = Math.max(kw * (1 - r.cropL - r.cropR), kh * (1 - r.cropT - r.cropB)) / (M * 0.5);
}
/** Muda o tamanho da arte. crop = { x, y, w, h } em pixels: corta; sem crop, os elementos se ajustam ao novo formato. */
export function resizeArt(doc, W2, H2, crop) {
  const { W, H } = dims(doc), M = M_OF(doc); W2 = Math.round(W2); H2 = Math.round(H2); const M2 = Math.min(W2, H2);
  if (crop) for (const it of doc.items) { it.x = (it.x * W - crop.x) / W2; it.y = (it.y * H - crop.y) / H2; it.size = (it.size ?? 1) * M / M2; if (it.fit) { it.padX *= M / M2; it.padY *= M / M2; } }
  else for (const it of doc.items) if (it.type === 'forma' && (it.w * (it.size ?? 1) * M > W * 0.8 || it.shape === 'faixaSuave')) it.w *= (W2 / M2) / (W / M); // o que ocupava a largura toda continua ocupando
  doc.W = W2; doc.H = H2;
}

/** Caixas de todas as peças em pixels da capa: { cx, cy, w, h, rot, x, y } (x,y = canto de cima à esquerda sem giro). */
export function layout(doc, bindText) {
  const { W, H } = dims(doc), M = M_OF(doc), g = mc(), L = new Map();
  for (const it of doc.items) {
    if (it.type !== 'texto') continue;
    const text = textOf(it, bindText);
    const b = elementBox(g, W, H, { ...it, text: text || ' ' });
    L.set(it.id, { ...b, x: b.cx - b.w / 2, y: b.cy - b.h / 2, empty: !text.trim() });
  }
  for (const it of doc.items) {
    if (it.type !== 'imagem') continue;
    const pic = PICS.get(it.mediaId), b = pic ? withPic(it, pic, () => elementBox(g, W, H, it)) : elementBox(g, W, H, it);
    L.set(it.id, { ...b, x: b.cx - b.w / 2, y: b.cy - b.h / 2 });
  }
  for (const it of doc.items) {
    if (it.type !== 'forma') continue;
    if (it.fit?.length) {
      const bs = it.fit.map((id) => doc.items.find((x) => x.id === id)).filter((x) => x && !x.hidden && L.get(x.id) && !L.get(x.id).empty).map((x) => L.get(x.id));
      if (bs.length) {
        const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y)), x1 = Math.max(...bs.map((b) => b.x + b.w)), y1 = Math.max(...bs.map((b) => b.y + b.h));
        const px = it.padX * M, py = it.padY * M;
        it.x = (x0 + x1) / 2 / W; it.y = (y0 + y1) / 2 / H; it.size = 1; it.rot = 0;
        it.w = (x1 - x0 + 2 * px) / M; it.h = (y1 - y0 + 2 * py) / M;
      }
    }
    const b = it.shape === 'faixaSuave' ? { cx: it.x * W, cy: it.y * H, w: it.w * M * (it.size ?? 1), h: it.h * M * (it.size ?? 1), rot: (it.rot || 0) * Math.PI / 180 } : elementBox(g, W, H, it);
    L.set(it.id, { ...b, x: b.cx - b.w / 2, y: b.cy - b.h / 2 });
  }
  return L;
}
function areaLum(ctx, sc, b) {
  try {
    const x = Math.max(0, Math.round(b.x * sc)), y = Math.max(0, Math.round(b.y * sc));
    const w = Math.max(1, Math.min(ctx.canvas.width - x, Math.round(b.w * sc))), hh = Math.max(1, Math.min(ctx.canvas.height - y, Math.round(b.h * sc)));
    const d = ctx.getImageData(x, y, w, hh).data;
    let s = 0, n = 0; for (let i = 0; i < d.length; i += 32) { s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; }
    return n ? s / n : 255;
  } catch { return 255; }
}
export const hasPhoto = (b) => !['cor', 'degrade', 'padrao', 'nada'].includes(b.src);
/** Matriz que leva um ponto da foto de fundo para a arte (enquadramento, giro de 90°, espelho e endireitar). */
export function bgMatrix(doc, base) {
  const { W, H } = dims(doc), b = doc.bg, iw = srcW(base), ih = srcH(base); if (!iw || !ih) return null;
  const q = (((b.rot90 || 0) % 4) + 4) % 4, ow = q & 1 ? ih : iw, oh = q & 1 ? iw : ih;
  const s = Math.max(W / ow, H / oh) * Math.max(1, b.zoom || 1), x = (W - ow * s) * clamp(b.fx ?? 0.5, 0, 1), y = (H - oh * s) * clamp(b.fy ?? 0.5, 0, 1);
  const a = (b.ang2 || 0) * Math.PI / 180, f = Math.abs(Math.cos(a)) + Math.max(W / H, H / W) * Math.abs(Math.sin(a));
  let m = new DOMMatrix(); if (a) m = m.translate(W / 2, H / 2).rotate(b.ang2).scale(f).translate(-W / 2, -H / 2);
  return m.translate(x, y).scale(s).translate(ow / 2, oh / 2).scale(b.flipH ? -1 : 1, b.flipV ? -1 : 1).rotate(q * 90).translate(-iw / 2, -ih / 2);
}
/** Imagem de fundo com enquadramento e ajustes. base = imagem (ou canvas do momento do vídeo) ou null. */
export function drawBg(ctx, doc, base, sc = 1, cap = 1600) {
  const { W, H } = dims(doc), b = doc.bg;
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  if (b.src === 'nada') { ctx.restore(); return; }
  if (b.src === 'degrade') drawGradient(ctx, W, H, b); else if (b.src === 'padrao') drawPattern(ctx, W, H, b);
  else { ctx.fillStyle = b.src === 'cor' ? b.color : C.papel; ctx.fillRect(0, 0, W, H); }
  if (base && hasPhoto(b)) {
    const m0 = bgMatrix(doc, base);
    if (m0) {
      const im = treated('bg:' + doc.kind, base, b.adj, 0, 0, cap), blur = (b.blur || 0) * W / 1280 * 12, iw = srcW(base), ih = srcH(base);
      ctx.save(); ctx.transform(m0.a, m0.b, m0.c, m0.d, m0.e, m0.f); ctx.imageSmoothingQuality = 'high';
      const px = Math.hypot(m0.a, m0.b), m = blur > 0.2 ? blur * 2 / px : 0; // amplia um pouco para o desfoque não clarear as bordas
      if (hasFilter()) {
        ctx.filter = `brightness(${1 + (b.bright || 0)}) contrast(${1 + (b.contrast || 0)}) saturate(${1 + (b.sat || 0)})${blur > 0.2 ? ` blur(${blur * sc}px)` : ''}`;
        ctx.drawImage(im, -m, -m, iw + 2 * m, ih + 2 * m); ctx.filter = 'none'; ctx.restore();
      } else { ctx.drawImage(im, 0, 0, iw, ih); ctx.restore(); if (b.bright || b.contrast || b.sat) pixelAdjust(ctx, b); }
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
const hexA = (hex, a) => { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0; return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** Peças por cima do fundo já desenhado em ctx (sc = escala da tela). Usa o desenho do editor de vídeo. */
export function drawItems(ctx, doc, { sc = 1, bindText, L = layout(doc, bindText), cap = 1600 } = {}) {
  const { W, H } = dims(doc), S = Math.min(W, H) / 1080;
  for (const it of doc.items) {
    if (it.hidden) continue;
    const b = L.get(it.id); if (!b) continue;
    ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (it.type === 'forma' && it.shape === 'faixaSuave') {
      ctx.globalAlpha = clamp(it.opacity ?? 1, 0, 1);
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, hexA(it.color, 0)); g.addColorStop(0.5, hexA(it.color, 1)); g.addColorStop(1, hexA(it.color, 0));
      ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
    } else if (it.type === 'imagem') {
      const pic = PICS.get(it.mediaId);
      if (pic) { ctx.imageSmoothingQuality = 'high'; const im = treated(it.id, pic, it.adj, it.persH, it.persV, cap); withPic(it, im, () => drawImageEl(ctx, W, H, 0, 10, null, it, S)); }
      else { ctx.setLineDash([12, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(140,150,170,0.9)'; ctx.strokeRect(b.x, b.y, b.w, b.h); }
    } else if (it.type === 'forma') drawShape(ctx, W, H, /^progresso/.test(it.shape) ? 6 : 0, 10, null, it, S); // barra de progresso: parada em 60%
    else if (!b.empty) {
      let o = { ...it, text: textOf(it, bindText) };
      if (it.autoInk) {
        const under = it.box > 0.01 ? lum(it.boxColor) * it.box + areaLum(ctx, sc, b) * (1 - it.box) : areaLum(ctx, sc, b);
        o.color = under < 120 ? C.papel : it.subtle ? C.sepia : C.nanquim;
      }
      drawText(ctx, W, H, 0, 10, null, o, S);
    }
    ctx.restore();
  }
  return L;
}
/** Ajustes da arte inteira (doc.adj), por cima de tudo o que já foi desenhado. */
export function finish(cv, doc, cap = 1600) {
  if (!hasAdj(doc.adj)) return;
  const r = applyAdj(cv, doc.adj, cap), g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(r, 0, 0, cv.width, cv.height); g.restore();
}
/** Arte completa (para salvar). scale = 1 é o tamanho normal; 2 = o dobro. */
export function renderCapa(cv, doc, base, bindText, scale = 1) {
  const { W, H } = dims(doc);
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const g = cv.getContext('2d', { willReadFrequently: true });
  drawBg(g, doc, base, scale, 4096);
  drawItems(g, doc, { sc: scale, bindText, cap: 4096 });
  finish(cv, doc, 8192);
  return cv;
}
export function drawGuides(ctx, doc, sc) {
  const { W, H } = dims(doc);
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  if (doc.kind === 'canal') CN.drawBannerGuides(ctx, W, H); else if (doc.kind === 'video') CN.drawThumbGuides(ctx, W, H);
  else artGuides(ctx, W, H);
  ctx.restore();
}
export const capaM = M_OF;
export const fontList = () => FONTS;
/** Guias de uma arte livre: margem de 5%, terços e centro. */
function artGuides(g, W, H) {
  const k = Math.max(W, H) / 1280, m = Math.min(W, H) * 0.05; g.lineWidth = 1.5 * k;
  const ln = (x0, y0, x1, y1) => { for (const [c, d] of [['rgba(0,0,0,0.45)', 0], ['rgba(255,255,255,0.75)', 8 * k]]) { g.strokeStyle = c; g.setLineDash(d ? [d, d] : []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
  for (const f of [1 / 3, 1 / 2, 2 / 3]) { ln(W * f, 0, W * f, H); ln(0, H * f, W, H * f); }
  ln(m, m, W - m, m); ln(m, H - m, W - m, H - m); ln(m, m, m, H - m); ln(W - m, m, W - m, H - m);
}
