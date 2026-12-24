// Brisa Lab Studio — ferramentas de mão do editor de imagens (v2.0): cortar, selecionar, pincel, borracha,
// retoques, balde, conta-gotas e mão. Conversa com a tela (capa-ui.js) só pelo objeto E.
import { copyOf, mk, srcW, srcH } from './ajustes.js';
import * as R from './retoque.js';
import { PICS, imageDef, itemMatrix, bgMatrix, bgDef, hasPhoto, drawBg, setCrop, resizeArt, isArt, dims } from '../capa-editor.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EDIT_MAX = 2400; // lado máximo ao pintar/retocar: folga sobre 1080p sem pesar no celular
const ICON = {
  mover: '<path d="M6 3.500v14l3.800-3.600 2.700 6 2.400-1.100-2.600-5.800h5.200z"/>', cortar: '<path d="M7 2.500V17h14.500M2.500 7H17v14.500"/>', selecionar: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><path d="M9 12h6M12 9v6"/>',
  pincel: '<path d="M20 4 10.500 13.500M8.500 13c2 0 3 1.300 3 3 0 3-3 4.500-7.500 4 1.500-1 1.500-2 1.700-3.700C5.900 14.300 7 13 8.500 13z"/>', borracha: '<path d="m9 20-5.200-5.200a1.500 1.500 0 0 1 0-2.100L12.500 4a1.500 1.500 0 0 1 2.100 0l5.200 5.200a1.500 1.500 0 0 1 0 2.100L11 20zM8 8.500l7.500 7.500M8 20h12"/>',
  retocar: '<rect x="2.500" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M12 10.500v3M10.500 12h3"/>', balde: '<path d="m5 11 7-7 8 8-7.500 7.500a1.500 1.500 0 0 1-2.100 0L5 13.600a1.800 1.800 0 0 1 0-2.600zM4.500 12.500h15M9 3l3 3"/><path d="M20.500 16c1 1.600 1.500 2.500 1.500 3.300a1.500 1.500 0 0 1-3 0c0-.8.500-1.700 1.500-3.300z"/>',
  gotas: '<path d="m13 7 4 4M11 9l4.500 4.500M14 6l1.800-1.800a2.500 2.500 0 0 1 3.500 3.500L17.500 9.500M12 10l-7.500 7.500V20H7l7.500-7.500"/>', mao: '<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11m0-5.500v-1a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V12m0-2.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.500a6 6 0 0 1-4.600-2.200L4.300 15a1.600 1.600 0 0 1 2.400-2.100L8 14"/>',
};
export const TOOLS = [['mover', 'Mover', 'V'], ['cortar', 'Cortar', 'C'], ['selecionar', 'Selecionar', 'W'], ['pincel', 'Pincel', 'B'], ['borracha', 'Borracha', 'E'], ['retocar', 'Retocar', 'R'], ['balde', 'Balde', 'G'], ['gotas', 'Pegar cor', 'I'], ['mao', 'Mão', 'H']];
const SELS = [['varinha', '🪄 Cor parecida'], ['ret', '▭ Retângulo'], ['elipse', '◯ Oval'], ['laco', '➰ Laço'], ['pincelSel', '🖌 Pintando']];
const RETS = [['corretivo', '🩹 Apagar defeito'], ['carimbo', '📍 Carimbo (copiar de um lugar)'], ['alisar', '🧴 Alisar'], ['desfocar', '🫧 Desfocar'], ['nitidez', '🔍 Nitidez'], ['clarear', '☀️ Clarear'], ['escurecer', '🌑 Escurecer'], ['colorir', '🍭 Mais cor'], ['descolorir', '⚪ Tirar cor']];
const RATIOS = [['livre', 'Livre', 0], ['1:1', '1:1', 1], ['16:9', '16:9', 16 / 9], ['9:16', '9:16', 9 / 16], ['4:5', '4:5', 0.8], ['3:2', '3:2', 1.5], ['2:3', '2:3', 2 / 3]];

export function createTools(E) {
  const { h, memo, env } = E, T = (memo.tools ||= { tool: 'mover', sel: 'varinha', selMode: 'nova', tol: 0.14, contig: true, feather: 1, ret: 'corretivo', kind: 'redondo', size: 0.035, hard: 0.3, op: 1, color: '#ff4d6d', here: false, rsize: 0.05, rop: 0.7 });
  let S = null, C = null, st = null, cur = null, src = null, last = null, busy = false;
  // saiu da tela ou fechou o app no meio de um corte: a imagem volta como estava antes
  for (const x of E.doc.items) if (x.crop0) { Object.assign(x, x.crop0); delete x.crop0; if (T.tool === 'cortar') T.tool = 'mover'; }
  const doc = () => E.doc, px = (f) => f * Math.max(dims(doc()).W, dims(doc()).H);
  const works = new WeakMap(); // versão "editável" (tamanho limitado) de cada imagem
  const work = (img) => { const k = Math.min(1, EDIT_MAX / Math.max(srcW(img), srcH(img))); if (k === 1 && img.getContext) return img; let c = works.get(img); if (!c) { c = copyOf(img, srcW(img) * k, srcH(img) * k); works.set(img, c); } return c; };

  /** Onde a ferramenta trabalha: a camada de imagem escolhida ou a foto de fundo. */
  function target() {
    const it = E.selItem(), d = doc();
    if (it?.type === 'imagem') { const img = PICS.get(it.mediaId); if (!img) return null; if (it.persH || it.persV) bakePersp(it, img); const pic = PICS.get(it.mediaId), cv = work(pic); return { id: it.id, it, cv, m: itemMatrix(d, it).scale(srcW(pic) / cv.width, srcH(pic) / cv.height) }; }
    const base = E.base(); if (!base || !hasPhoto(d.bg)) return null;
    const cv = work(base); return { id: 'bg', it: null, cv, m: bgMatrix(d, base).scale(srcW(base) / cv.width, srcH(base) / cv.height) };
  }
  function bakePersp(it, img) { const cv = E.perspective(work(img), it.persH, it.persV); const id = env.newEdit(cv); it.origId ??= it.mediaId; it.mediaId = id; it.persH = it.persV = 0; }
  const need = () => { const t = target(); if (!t) env.toast('Escolha uma imagem primeiro (toque nela ou use "⬆ Imagem").'); return t; };
  const inv = (m, p) => { const q = m.inverse().transformPoint(new DOMPoint(p.x, p.y)); return [q.x, q.y]; };
  const scaleOf = (m) => Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  /** Troca os pontos da imagem pela versão nova (a original continua guardada). */
  function put(t, cv, keepSel = true) {
    const id = env.newEdit(cv), b = doc().bg;
    if (t.it) { t.it.origId ??= t.it.mediaId; t.it.mediaId = id; } else { b.orig ??= { src: b.src, mediaId: b.mediaId }; b.src = 'arquivo'; b.mediaId = id; }
    if (!keepSel) S = null; E.live = null; E.commit(); E.refresh();
  }
  /** A foto de fundo vira uma camada (para apagar partes, girar, sobrepor…). */
  function bgToLayer() {
    const d = doc(), base = E.base(); if (!base || !hasPhoto(d.bg)) return null;
    const { W, H } = dims(d), k = Math.min(1, EDIT_MAX / Math.max(W, H)), cv = mk(W * k, H * k); drawBg(cv.getContext('2d'), d, base, k, 4096);
    const it = imageDef({ name: 'Foto', mediaId: env.newEdit(cv), size: Math.max(W, H) / (Math.min(W, H) * 0.5) }); d.items.unshift(it);
    const keep = { color: d.bg.color, color2: d.bg.color2 }; Object.assign(d.bg, bgDef(), keep, { src: isArt(d) ? 'nada' : 'cor', adj: {}, rot90: 0, flipH: false, flipV: false, ang2: 0 }); delete d.bg.orig;
    memo.sel = it.id; S = null; E.commit(); E.refresh(); E.panel(); return it;
  }
  function paintLayer() {
    const { W, H } = dims(doc()), k = Math.min(1, 2048 / Math.max(W, H)), it = imageDef({ name: 'Pintura ' + (doc().items.filter((x) => x.paint).length + 1), paint: true, mediaId: env.newEdit(mk(W * k, H * k)), size: Math.max(W, H) / (Math.min(W, H) * 0.5) });
    doc().items.push(it); memo.sel = it.id; E.panel(); return it;
  }

  // ---------------- seleção
  const selFor = (t) => (S && t && S.id === t.id && S.w === t.cv.width && S.h === t.cv.height ? S : null);
  function setSel(t, m, mode = T.selMode) { const o = selFor(t); m = R.combine(o?.m, m, o ? mode : 'nova'); S = R.maskBox(m, t.cv.width, t.cv.height) ? { id: t.id, w: t.cv.width, h: t.cv.height, m } : null; if (S) tint(); strip(); E.req(); }
  function tint() { // contorno claro e escuro + véu fora da seleção
    const { w, h: hh, m } = S, c = mk(w, hh), g = c.getContext('2d'), im = g.createImageData(w, hh), d = im.data, r = Math.max(1, Math.round(Math.max(w, hh) / 700));
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = y * w + x, on = m[i] > 127, e = on && (x < r || y < r || x >= w - r || y >= hh - r || m[i - r] <= 127 || m[i + r] <= 127 || m[i - r * w] <= 127 || m[i + r * w] <= 127), p = i * 4; if (e) { const v = ((x + y) / (r * 5) | 0) & 1 ? 255 : 0; d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; } else if (!on) { d[p] = 8; d[p + 1] = 12; d[p + 2] = 30; d[p + 3] = 110; } }
    g.putImageData(im, 0, 0); S.tint = c;
  }
  const soft = () => (T.feather > 0 ? R.softenMask(S.m, S.w, S.h, T.feather * Math.max(S.w, S.h) / 1000, 0) : S.m);
  const OPS = {
    apagar: () => { let t = target(); if (!t.it) { const m = S, m0 = t.m; const it = bgToLayer(); t = target(); if (!it || !t) return; S = null; const c = mk(t.cv.width, t.cv.height), g = c.getContext('2d'), q = t.m.inverse().multiply(m0); g.setTransform(q.a, q.b, q.c, q.d, q.e, q.f); g.drawImage(R.maskCanvas(m.m, m.w, m.h), 0, 0); S = { id: t.id, w: c.width, h: c.height, m: R.canvasMask(c) }; } const m = soft(); S = null; put(t, R.cutByMask(t.cv, m, false)); },
    manter: () => { S.m = R.invert(S.m); OPS.apagar(); },
    copiar: (cut) => {
      const t = target(), cv = R.cutByMask(t.cv, soft(), true); let n;
      if (t.it) { n = JSON.parse(JSON.stringify(t.it)); delete n.origId; n.mediaId = env.newEdit(cv); } else { const { W, H } = dims(doc()), k = Math.min(1, EDIT_MAX / Math.max(W, H)), o = mk(W * k, H * k), g = o.getContext('2d'); g.setTransform(new DOMMatrix().scale(k).multiply(t.m)); g.drawImage(cv, 0, 0); n = imageDef({ mediaId: env.newEdit(o), size: Math.max(W, H) / (Math.min(W, H) * 0.5) }); }
      n.id = 'c' + Math.random().toString(36).slice(2, 9); n.name = 'Recorte'; if (cut) { const m = soft(); put(t, R.cutByMask(t.cv, m, false)); }
      const i = t.it ? doc().items.indexOf(t.it) + 1 : 0; doc().items.splice(i, 0, n); memo.sel = n.id; S = null; trim(n); T.tool = 'mover'; E.commit(); E.refresh(); E.panel(); rail(); strip(); env.toast('Recorte numa camada nova: mova, ajuste a cor ou ponha efeitos só nela.');
    },
    preencher: () => { const t = target(); put(t, R.fillMask(t.cv, soft(), T.color)); },
    remover: async () => { const t = target(); await heal(t, R.softenMask(S.m, S.w, S.h, 0, Math.max(2, S.w / 400))); S = null; strip(); E.req(); },
    inverter: () => { S.m = R.invert(S.m); setSel(target(), S.m, 'nova'); },
    maior: () => setSel(target(), R.softenMask(S.m, S.w, S.h, 0, Math.max(1, S.w / 300)), 'nova'), menor: () => setSel(target(), R.softenMask(S.m, S.w, S.h, 0, -Math.max(1, S.w / 300)), 'nova'),
    nada: () => { S = null; strip(); E.req(); },
  };
  const op = (k, a) => { const t = target(); if (!selFor(t)) return env.toast('Selecione uma parte da imagem primeiro.'); if (busy) return; return OPS[k](a); };
  /** Tira a sobra transparente em volta de um recorte (a caixa fica do tamanho do que aparece). */
  function trim(it) { const pic = PICS.get(it.mediaId), bb = R.maskBox(R.canvasMask(copyOf(pic)), srcW(pic), srcH(pic)); if (!bb) return; const w = srcW(pic), hh = srcH(pic); setCrop(doc(), it, { cropL: Math.max(it.cropL, bb[0] / w), cropT: Math.max(it.cropT, bb[1] / hh), cropR: Math.max(it.cropR, 1 - bb[2] / w), cropB: Math.max(it.cropB, 1 - bb[3] / hh) }); }
  async function working(msg, fn) { if (busy) return; busy = true; E.stage.classList.add('loading'); env.toast(msg, 20000); await new Promise((r) => setTimeout(r, 40)); try { return await fn(); } catch (e) { console.warn('imagem', e); env.toast('Não consegui: ' + (e.message || e)); return null; } finally { busy = false; E.stage.classList.remove('loading'); } }
  async function heal(t, mask) { const r = await working('Preenchendo com o que está em volta…', () => R.inpaint(t.cv, mask)); if (r) { put(t, r); env.toast('Pronto. Se sobrou alguma marca, passe de novo ou use Ctrl+Z.'); } }
  /** Recorta a pessoa (IA no aparelho) ou o fundo liso. */
  async function cutout(kind) {
    let t = need(); if (!t) return;
    const m = await working(kind === 'pessoa' ? 'Procurando a pessoa na foto (na 1ª vez baixa a IA, uns 15 MB)…' : 'Procurando o fundo…', async () => { if (kind === 'liso') return R.invert(R.softenMask(R.plainBgMask(t.cv, T.tol), t.cv.width, t.cv.height, 0, Math.max(1, t.cv.width / 900))); const seg = await env.segmenter(), r = env.personMask(seg, t.cv); return r && R.refineMask(t.cv, r.a, r.w, r.h); });
    if (!m) return; const on = m.reduce((a, v) => a + (v > 127), 0) / m.length;
    if (on < 0.01 || on > 0.995) return env.toast(kind === 'pessoa' ? 'Não achei uma pessoa nesta imagem. Tente "Fundo liso" ou a varinha.' : 'O fundo não parece liso. Tente a varinha em ⬚ Selecionar.', 6000);
    S = { id: t.id, w: t.cv.width, h: t.cv.height, m }; const f = T.feather; T.feather = 0.8; OPS.manter(); T.feather = f; env.toast('Fundo removido. A foto original continua guardada ("↺ Voltar à original").', 5000);
  }

  // ---------------- cortar
  function startCrop() {
    const it = E.selItem(), d = doc(); C = null;
    if (it?.type === 'imagem' && PICS.get(it.mediaId)) { const o = { cropL: it.cropL, cropR: it.cropR, cropT: it.cropT, cropB: it.cropB }; it.crop0 = { ...o, x: it.x, y: it.y, size: it.size }; setCrop(d, it, { cropL: 0, cropR: 0, cropT: 0, cropB: 0 }); const p = PICS.get(it.mediaId); C = { kind: 'item', it, o, m: itemMatrix(d, it).scale(srcW(p), srcH(p)), r: { x: o.cropL, y: o.cropT, w: 1 - o.cropL - o.cropR, h: 1 - o.cropT - o.cropB } }; }
    else { const { W, H } = dims(d); if (!isArt(d) && !hasPhoto(d.bg)) return env.toast('Nada para cortar aqui. Escolha uma imagem.'); C = { kind: isArt(d) ? 'arte' : 'bg', m: new DOMMatrix().scale(W, H), r: { x: 0.08, y: 0.08, w: 0.84, h: 0.84 }, lock: isArt(d) ? 0 : W / H }; }
    C.R = C.lock || 0; C.k = Math.hypot(C.m.a, C.m.b) / Math.hypot(C.m.c, C.m.d); E.req();
  }
  function endCrop(ok) {
    if (!C) return; const c = C, d = doc(), r = c.r; C = null;
    if (c.kind === 'item') setCrop(d, c.it, ok ? { cropL: r.x, cropR: 1 - r.x - r.w, cropT: r.y, cropB: 1 - r.y - r.h } : c.o), delete c.it.crop0;
    else if (ok) { const { W, H } = dims(d), b = d.bg, base = E.base(), fit = c.kind === 'arte' ? [W * r.w, H * r.h] : [W, H];
      if (base && hasPhoto(b)) { const q = (b.rot90 || 0) & 1, iw = q ? srcH(base) : srcW(base), ih = q ? srcW(base) : srcH(base), s = Math.max(W / iw, H / ih) * Math.max(1, b.zoom || 1), x = (W - iw * s) * (b.fx ?? 0.5), y = (H - ih * s) * (b.fy ?? 0.5), g = c.kind === 'arte' ? 1 : 1 / r.w, s2 = s * g, x2 = (x - r.x * W) * g, y2 = (y - r.y * H) * g; b.zoom = s2 / Math.max(fit[0] / iw, fit[1] / ih); const dx = fit[0] - iw * s2, dy = fit[1] - ih * s2; b.fx = Math.abs(dx) > 0.5 ? clamp(x2 / dx, 0, 1) : 0.5; b.fy = Math.abs(dy) > 0.5 ? clamp(y2 / dy, 0, 1) : 0.5; }
      if (c.kind === 'arte') { resizeArt(d, fit[0], fit[1], { x: r.x * W, y: r.y * H }); E.resized(); } }
    T.tool = 'mover'; E.commit(); E.refresh(); E.panel(); rail(); strip();
  }
  function ratio(v) { C.R = v; if (v) { const n = v / C.k, r = C.r, cx = r.x + r.w / 2, cy = r.y + r.h / 2; let w = r.w, hh = w / n; if (hh > 1) { hh = 1; w = n; } if (w > 1) { w = 1; hh = 1 / n; } Object.assign(r, { w, h: hh, x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - hh / 2, 0, 1 - hh) }); } strip(); E.req(); }
  const cropPts = (r) => [['nw', r.x, r.y], ['n', r.x + r.w / 2, r.y], ['ne', r.x + r.w, r.y], ['e', r.x + r.w, r.y + r.h / 2], ['se', r.x + r.w, r.y + r.h], ['s', r.x + r.w / 2, r.y + r.h], ['sw', r.x, r.y + r.h], ['w', r.x, r.y + r.h / 2]].filter(([n]) => !C.R || n.length === 2);
  function dragCrop(p) {
    const [x, y] = inv(C.m, p), o = st.r0, r = C.r;
    if (st.hd === 'move') { r.x = clamp(o.x + x - st.x, 0, 1 - o.w); r.y = clamp(o.y + y - st.y, 0, 1 - o.h); return; }
    let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h; const mn = 0.02;
    if (st.hd.includes('w')) x0 = clamp(x, 0, x1 - mn); if (st.hd.includes('e')) x1 = clamp(x, x0 + mn, 1); if (st.hd.includes('n')) y0 = clamp(y, 0, y1 - mn); if (st.hd.includes('s')) y1 = clamp(y, y0 + mn, 1);
    if (C.R) { const n = C.R / C.k; let w = x1 - x0, hh = w / n; const room = st.hd.includes('n') ? y1 : 1 - y0; if (hh > room) { hh = room; w = hh * n; } if (st.hd.includes('w')) x0 = x1 - w; else x1 = x0 + w; if (st.hd.includes('n')) y0 = y1 - hh; else y1 = y0 + hh; }
    Object.assign(r, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }

  // ---------------- toque / mouse
  function live(cv) { const t = st.t; if (t.it) { PICS.set(t.it.mediaId, cv); } else E.live = cv; E.req(true); }
  function merged() {
    const s = st, o = { op: s.op, sel: s.selCv };
    if (s.mode === 'pintar') return R.mergeStroke(s.t.cv, s.s, { ...o, neon: T.kind === 'neon' });
    if (s.mode === 'apagar') return R.mergeStroke(s.t.cv, s.s, { ...o, mode: 'apagar' });
    return R.mergeStroke(s.t.cv, s.s, { ...o, mode: 'revelar', over: s.over });
  }
  function down(e, p) {
    if (busy) return true; const k = T.tool; if (k === 'mover') return false; cur = p;
    if (k === 'mao') { st = { hand: 1, x: e.clientX, y: e.clientY, l: E.stage.scrollLeft, t: E.stage.scrollTop }; return true; }
    if (k === 'cortar') { if (!C) startCrop(); if (!C) return true; const rr = 16 * E.cssK(); const hit = cropPts(C.r).find(([, x, y]) => { const q = C.m.transformPoint(new DOMPoint(x, y)); return Math.hypot(q.x - p.x, q.y - p.y) < rr; }); const [x, y] = inv(C.m, p); st = { crop: 1, hd: hit?.[0] || 'move', x, y, r0: { ...C.r } }; return true; }
    if (k === 'gotas') { const c = E.colorAt(p); if (c) { pickColor(c); } return true; }
    if (k === 'balde') { bucket(p); return true; }
    if (k === 'selecionar') {
      const t = need(); if (!t) return true;
      if (T.sel === 'varinha') { const [x, y] = inv(t.m, p); if (x < 0 || y < 0 || x >= t.cv.width || y >= t.cv.height) return true; setSel(t, R.floodMask(t.cv, [[x, y]], T.tol, T.contig), e.shiftKey ? 'somar' : e.altKey ? 'tirar' : T.selMode); return true; }
      if (T.sel === 'pincelSel') { const s = new R.Stroke(t.cv.width, t.cv.height, { kind: 'duro', r: px(T.rsize) / 2 / scaleOf(t.m), hard: 1, color: '#000000' }); s.to(...inv(t.m, p)); st = { selStroke: s, t, mode: e.altKey ? 'tirar' : S && T.selMode === 'nova' ? 'somar' : T.selMode }; E.req(); return true; }
      st = { shape: T.sel, t, p0: p, pts: [p], mode: e.shiftKey ? 'somar' : e.altKey ? 'tirar' : T.selMode }; return true;
    }
    // pincel, borracha e retoques
    let t;
    if (k === 'pincel') { const it = E.selItem(); if (!(it?.type === 'imagem' && (it.paint || T.here))) paintLayer(); t = target(); }
    else if (k === 'borracha') { t = need(); if (t && !t.it) { bgToLayer(); t = target(); env.toast('A foto de fundo virou uma camada para poder apagar partes.'); } } else t = need();
    if (!t) return true; const m = scaleOf(t.m), sel = selFor(t), selCv = sel ? R.maskCanvas(soft(), sel.w, sel.h) : null;
    if (k === 'retocar' && T.ret === 'carimbo') { if (e.altKey || !src || src.id !== t.id || T.setSrc) { src = { id: t.id, p: inv(t.m, p) }; T.setSrc = false; env.toast('Origem marcada. Agora pinte onde quer copiar.'); strip(); E.req(); return true; } }
    const f = k === 'retocar' ? T.rsize : T.size, r = px(f) / 2 / m, isP = k === 'pincel';
    const s = new R.Stroke(t.cv.width, t.cv.height, { kind: isP ? T.kind : 'redondo', r, hard: isP ? (T.kind === 'redondo' ? T.hard : R.BRUSHES.find((b) => b.v === T.kind).hard) : T.ret === 'corretivo' && k === 'retocar' ? 1 : T.hard, color: isP ? T.color : '#000000' });
    st = { s, t, selCv, op: k === 'retocar' ? (T.ret === 'carimbo' ? 1 : T.rop) : T.op, mode: isP ? 'pintar' : k === 'borracha' ? 'apagar' : T.ret === 'corretivo' ? 'corretivo' : 'revelar', media: t.it?.mediaId };
    const q = inv(t.m, p);
    if (st.mode === 'revelar') { if (T.ret === 'carimbo') { const o = mk(t.cv.width, t.cv.height); src.d ||= [q[0] - src.p[0], q[1] - src.p[1]]; o.getContext('2d').drawImage(t.cv, src.d[0], src.d[1]); st.over = o; } else st.over = R.retouchSource(T.ret, t.cv); }
    if (e.shiftKey && last && last.id === t.id) s.to(...last.q); // Shift: linha reta desde o último ponto
    s.to(...q, press(e)); if (st.mode !== 'corretivo') live(merged()); else E.req(); return true;
  }
  const press = (e) => (e.pointerType === 'pen' && e.pressure ? e.pressure : 1);
  function move(e, p) {
    cur = p; if (!st) { if (T.tool !== 'mover') E.req(); return T.tool !== 'mover'; }
    if (st.hand) { E.stage.scrollLeft = st.l - (e.clientX - st.x); E.stage.scrollTop = st.t - (e.clientY - st.y); return true; }
    if (st.crop) { dragCrop(p); E.req(); return true; }
    if (st.shape) { if (st.shape === 'laco') st.pts.push(p); else st.pts = [st.p0, p]; E.req(); return true; }
    const evs = e.getCoalescedEvents?.() || [], tgt = st.selStroke || st.s, list = evs.length ? evs : [e];
    for (const v of list) { const q = inv(st.t.m, E.posOf(v)); tgt.to(...q, press(v)); st.q = q; }
    if (st.s && st.mode !== 'corretivo') live(merged()); else E.req(); return true;
  }
  function up(e) {
    if (!st) return T.tool !== 'mover'; const s = st; st = null;
    if (s.shape) { const m = shapeMask(s); if (m) setSel(s.t, m, s.mode); else { S = null; strip(); } E.req(); return true; }
    if (s.selStroke) { setSel(s.t, R.canvasMask(s.selStroke.cv), s.mode); return true; }
    if (s.s) { const o = st; st = s; const out = s.mode === 'corretivo' ? null : merged(); st = o; if (s.t.it) PICS.set(s.media, s.t.cv); last = { id: s.t.id, q: s.q || s.s.last }; if (out) put(s.t, out); else heal(s.t, R.softenMask(R.canvasMask(s.s.cv), s.t.cv.width, s.t.cv.height, 0, 1)); }
    E.req(); return true;
  }
  function cancel() { if (st?.s) { if (st.t.it) PICS.set(st.media, st.t.cv); E.live = null; } st = null; E.req(true); }
  const path = (g, s) => { const [a, b] = [s.pts[0], s.pts[s.pts.length - 1]]; g.beginPath(); if (s.shape === 'laco') s.pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y)); else if (s.shape === 'ret') g.rect(a.x, a.y, b.x - a.x, b.y - a.y); else g.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, 7); };
  function shapeMask(s) { const a = s.pts[0], b = s.pts[s.pts.length - 1]; if (s.shape === 'laco' ? s.pts.length < 4 : Math.hypot(a.x - b.x, a.y - b.y) < 4) return null; const c = mk(s.t.cv.width, s.t.cv.height), g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(s.t.m.inverse()); path(g, s); g.fill(); return R.canvasMask(c); }
  function bucket(p) {
    const it = E.selItem(), d = doc(); if (it?.type === 'texto' || it?.type === 'forma') { it.color = T.color; it.autoInk = false; it.fillMode = 'cor'; E.commit(); E.req(); E.panel(); return; }
    let t = target(); if (!t) { d.bg.src = 'cor'; d.bg.color = T.color; E.commit(); E.refresh(); E.panel(); return; }
    const sel = selFor(t); if (sel) { put(t, R.fillMask(t.cv, soft(), T.color)); return; }
    const [x, y] = inv(t.m, p); if (x < 0 || y < 0 || x >= t.cv.width || y >= t.cv.height) return;
    put(t, R.fillMask(t.cv, R.softenMask(R.floodMask(t.cv, [[x, y]], T.tol, T.contig), t.cv.width, t.cv.height, 1, 1), T.color));
  }
  function pickColor(c) { T.color = c; const it = E.selItem(); if (it && it.type !== 'imagem') { it.color = c; it.autoInk = false; E.commit(); E.panel(); } else if (memo.sel === 'bg' && ['cor', 'degrade', 'padrao'].includes(doc().bg.src)) { doc().bg.color = c; E.commit(); E.panel(); } env.toast(`Cor ${c.toUpperCase()} ${it && it.type !== 'imagem' ? 'aplicada em "' + it.name + '"' : 'pronta para o pincel e o balde'}.`); strip(); E.req(); }

  // ---------------- desenho por cima da prévia
  function overlay(g, ds, ck) {
    const setM = (m) => g.setTransform(m.a * ds, m.b * ds, m.c * ds, m.d * ds, m.e * ds, m.f * ds); g.save();
    if (S && !st?.s) { const t = target(); if (selFor(t)) { setM(t.m); g.drawImage(S.tint, 0, 0); } else if (t && t.id !== S.id) S = null; }
    if (st?.shape) { g.setTransform(ds, 0, 0, ds, 0, 0); for (const [c, d] of [['#000', 0], ['#fff', 6]]) { path(g, st); g.strokeStyle = c; g.lineWidth = 1.6 * ck / ds; g.setLineDash(d ? [d * ck / ds, d * ck / ds] : []); g.stroke(); } }
    if (st?.selStroke || st?.mode === 'corretivo') { setM(st.t.m); g.globalAlpha = 0.45; const c = copyOf((st.selStroke || st.s).cv), q = c.getContext('2d'); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ff5fa2'; q.fillRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); g.globalAlpha = 1; }
    if (C && T.tool === 'cortar') {
      const { r, m } = C, P = (x, y) => m.transformPoint(new DOMPoint(x, y)), box = (x, y, w, hh) => { const q = [P(x, y), P(x + w, y), P(x + w, y + hh), P(x, y + hh)]; g.moveTo(q[0].x, q[0].y); for (const z of q.slice(1)) g.lineTo(z.x, z.y); g.closePath(); }; const { W, H } = dims(doc());
      g.setTransform(ds, 0, 0, ds, 0, 0); g.setLineDash([]); g.fillStyle = 'rgba(6,10,22,0.62)'; g.beginPath(); g.rect(0, 0, W, H); box(r.x, r.y, r.w, r.h); g.fill('evenodd');
      const l = ck / ds; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = l; g.beginPath(); for (const f of [1 / 3, 2 / 3]) { let a = P(r.x + r.w * f, r.y), b = P(r.x + r.w * f, r.y + r.h); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); a = P(r.x, r.y + r.h * f); b = P(r.x + r.w, r.y + r.h * f); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 2 * l; g.beginPath(); box(r.x, r.y, r.w, r.h); g.stroke(); g.fillStyle = '#fff'; for (const [, x, y] of cropPts(r)) { const q = P(x, y); g.fillRect(q.x - 6 * l, q.y - 6 * l, 12 * l, 12 * l); }
    }
    if (src && T.tool === 'retocar' && T.ret === 'carimbo') { const t = target(); if (t?.id === src.id) { const q = t.m.transformPoint(new DOMPoint(...src.p)); g.setTransform(ds, 0, 0, ds, 0, 0); g.setLineDash([]); g.strokeStyle = '#ff5fa2'; g.lineWidth = 2 * ck / ds; const l = 9 * ck / ds; g.beginPath(); g.moveTo(q.x - l, q.y); g.lineTo(q.x + l, q.y); g.moveTo(q.x, q.y - l); g.lineTo(q.x, q.y + l); g.stroke(); } }
    if (cur && ['pincel', 'borracha', 'retocar'].includes(T.tool) || (cur && T.tool === 'selecionar' && T.sel === 'pincelSel')) { const r = px(['pincel', 'borracha'].includes(T.tool) ? T.size : T.rsize) / 2; g.setTransform(ds, 0, 0, ds, 0, 0); g.setLineDash([]); g.lineWidth = 1.4 * ck / ds; for (const [c, d] of [['rgba(0,0,0,0.7)', 0], ['#fff', 1.4 * ck / ds]]) { g.strokeStyle = c; g.beginPath(); g.arc(cur.x, cur.y, Math.max(1, r - d), 0, 7); g.stroke(); } }
    g.restore();
  }

  // ---------------- botões
  const railEl = h('div', { class: 'ced-rail', role: 'toolbar', 'aria-label': 'Ferramentas' }), stripEl = h('div', { class: 'ced-strip' });
  function rail() { railEl.replaceChildren(...TOOLS.map(([v, t, k]) => h('button', { type: 'button', 'data-tool': v, class: 'ced-rt' + (T.tool === v ? ' on' : ''), title: `${t} (${k})`, 'aria-label': t, 'aria-pressed': String(T.tool === v), onclick: () => setTool(v) }, h('span', { html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[v]}</svg>` }), h('small', {}, t)))); }
  function setTool(v) { if (C) { const c = C; if (c.kind === 'item') { C = null; setCrop(doc(), c.it, c.o); delete c.it.crop0; } C = null; } T.tool = v; cur = null; if (v !== 'selecionar' && v !== 'pincel' && v !== 'retocar' && v !== 'balde' && v !== 'borracha') S = null; if (v === 'cortar') { startCrop(); if (!C) T.tool = 'mover'; } rail(); strip(); E.onTool?.(); E.req(true); }
  const pick = (list, key, after) => h('div', { class: 'ced-line wrap' }, list.map(([v, t]) => E.ibtn(t, t, T[key] === v, () => { T[key] = v; after?.(); strip(); E.req(); }, 'wide')));
  const sl = (l, key, a, b, s, f) => { const e = E.slider(l, T[key], a, b, s, (v) => { T[key] = v; E.req(); }, f); e.classList.add('ced-sl'); return e; };
  const pct = (v) => Math.round(v * 100) + '%', size = (key) => sl('Tamanho', key, 0.002, 0.3, 0.001, (v) => Math.round(px(v)) + ' px');
  const act = (t, tip, fn, cls = '') => E.ibtn(t, tip, false, fn, 'wide ' + cls);
  const colorPick = () => E.swatches(T.color, (v) => { T.color = v; });
  function strip() {
    const k = T.tool, out = [];
    if (k === 'cortar' && C) out.push(h('div', { class: 'ced-line wrap' }, C.kind === 'bg' ? h('span', { class: 'hint' }, 'O tamanho da capa é fixo: escolha a parte da foto que aparece.') : RATIOS.map(([v, t, r]) => E.ibtn(t, 'Proporção ' + t, C.R === r, () => ratio(r), 'wide'))), h('div', { class: 'ced-line wrap' }, h('button', { type: 'button', class: 'btn primary', 'data-op': 'cortar', onclick: () => endCrop(true) }, C.kind === 'arte' ? '✓ Cortar a arte' : '✓ Cortar'), h('button', { type: 'button', class: 'btn ghost', onclick: () => endCrop(false) }, 'Cancelar')));
    if (k === 'selecionar') {
      out.push(pick(SELS, 'sel'), h('div', { class: 'ced-line wrap' }, ...[['nova', 'Nova'], ['somar', '＋ Somar'], ['tirar', '− Tirar']].map(([v, t]) => E.ibtn(t, v === 'somar' ? 'Somar à seleção (Shift)' : v === 'tirar' ? 'Tirar da seleção (Alt)' : 'Começar outra seleção', T.selMode === v, () => { T.selMode = v; strip(); }, 'wide')), act('🧍 Pessoa (IA)', 'Seleciona a pessoa da foto', () => selPerson())),
        h('div', { class: 'ced-sls' }, T.sel === 'varinha' ? sl('Tolerância de cor', 'tol', 0.01, 0.6, 0.01, pct) : null, T.sel === 'pincelSel' ? size('rsize') : null, sl('Suavizar a borda', 'feather', 0, 40, 0.5, (v) => v + ' px')), T.sel === 'varinha' ? E.toggle('Só o que está encostado', T.contig, (v) => { T.contig = v; }) : null);
      out.push(S ? h('div', { class: 'ced-line wrap ced-ops' }, act('🗑 Apagar', 'Deixa transparente (Delete)', () => op('apagar')), act('✂ Ficar só com isto', 'Apaga todo o resto', () => op('manter')), act('⧉ Copiar para camada', 'Copia para uma camada nova (Ctrl+J)', () => op('copiar')), act('✂⧉ Recortar para camada', 'Tira daqui e põe numa camada nova', () => op('copiar', true)), act('🪄 Remover objeto', 'Apaga e preenche com o que está em volta', () => op('remover')), act('🪣 Preencher', 'Pinta com a cor escolhida', () => op('preencher')), act('◐ Inverter', 'Troca o que está e o que não está selecionado', () => op('inverter')), act('⊕', 'Crescer um pouco', () => op('maior')), act('⊖', 'Encolher um pouco', () => op('menor')), act('✕ Nada', 'Tirar a seleção (Esc)', () => op('nada'))) : h('p', { class: 'hint' }, 'Toque numa cor da imagem ou arraste para marcar uma parte. Depois escolha o que fazer com ela.'));
      if (S) out.push(colorPick());
    }
    if (k === 'pincel') out.push(pick(R.BRUSHES.map((b) => [b.v, b.t]), 'kind'), colorPick(), h('div', { class: 'ced-sls' }, size('size'), sl('Opacidade', 'op', 0.02, 1, 0.01, pct), T.kind === 'redondo' ? sl('Firmeza da borda', 'hard', 0, 1, 0.01, pct) : null), E.selItem()?.type === 'imagem' && !E.selItem().paint ? E.toggle('Pintar direto nesta imagem', T.here, (v) => { T.here = v; }) : null, h('p', { class: 'hint' }, 'A pintura fica numa camada própria. Shift + toque faz uma linha reta. [ e ] mudam o tamanho.'));
    if (k === 'borracha') out.push(h('div', { class: 'ced-sls' }, size('size'), sl('Opacidade', 'op', 0.02, 1, 0.01, pct), sl('Firmeza da borda', 'hard', 0, 1, 0.01, pct)), h('p', { class: 'hint' }, 'Apaga a camada de imagem escolhida, deixando transparente.'));
    if (k === 'retocar') out.push(pick(RETS, 'ret', () => { src = null; }), h('div', { class: 'ced-sls' }, size('rsize'), ['corretivo', 'carimbo'].includes(T.ret) ? null : sl('Força', 'rop', 0.05, 1, 0.01, pct), T.ret === 'corretivo' ? null : sl('Firmeza da borda', 'hard', 0, 1, 0.01, pct)), T.ret === 'carimbo' ? h('div', { class: 'ced-line wrap' }, act(src ? '📍 Trocar a origem' : '📍 Toque na origem', 'O próximo toque marca de onde copiar (ou Alt + clique)', () => { T.setSrc = true; src = null; strip(); })) : null, h('p', { class: 'hint' }, T.ret === 'corretivo' ? 'Pinte por cima de uma mancha, fio, pessoa ou objeto: ao soltar, o app preenche com o que está em volta.' : T.ret === 'carimbo' ? '1. Toque no lugar de onde copiar. 2. Pinte onde quer a cópia.' : 'Pinte por cima da parte que quer mudar. Passe de novo para reforçar.'));
    if (k === 'balde') out.push(colorPick(), h('div', { class: 'ced-sls' }, sl('Tolerância de cor', 'tol', 0.01, 0.6, 0.01, pct)), h('p', { class: 'hint' }, 'Toque numa área da imagem para trocar pela cor. Com um texto ou forma escolhidos, pinta o elemento.'));
    if (k === 'gotas') out.push(h('p', { class: 'hint' }, 'Toque em qualquer ponto da arte para usar aquela cor no elemento escolhido, no pincel e no balde.'), h('div', { class: 'ced-line' }, h('i', { class: 'ced-cor', style: `background:${T.color}` }), h('b', {}, T.color.toUpperCase())));
    if (k === 'mao') out.push(h('p', { class: 'hint' }, 'Arraste para andar pela imagem ampliada. Ctrl + roda do mouse ou dois dedos mudam o zoom.'));
    stripEl.replaceChildren(...out.filter(Boolean)); stripEl.hidden = !out.length;
  }
  async function selPerson() { const t = need(); if (!t) return; const m = await working('Procurando a pessoa na foto (na 1ª vez baixa a IA, uns 15 MB)…', async () => { const seg = await env.segmenter(), r = env.personMask(seg, t.cv); return r && R.refineMask(t.cv, r.a, r.w, r.h); }); if (m) { setSel(t, m); env.toast(S ? 'Pessoa selecionada.' : 'Não achei uma pessoa nesta imagem.'); } }
  function key(e) {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (C && e.key === 'Enter') { endCrop(true); return true; } if (e.key === 'Escape') { if (st) { cancel(); return true; } if (C) { endCrop(false); return true; } if (S) { op('nada'); return true; } if (T.tool !== 'mover') { setTool('mover'); return true; } return false; }
    if (S && (e.key === 'Delete' || e.key === 'Backspace')) { op('apagar'); return true; } if (S && mod && k === 'j') { op('copiar'); return true; } if (S && mod && k === 'i') { op('inverter'); return true; }
    if (mod || e.altKey) return false; if (e.key === '[' || e.key === ']') { const q = T.tool === 'retocar' ? 'rsize' : 'size'; T[q] = clamp(T[q] * (e.key === ']' ? 1.15 : 1 / 1.15), 0.002, 0.3); strip(); E.req(); return true; }
    const t = TOOLS.find((x) => x[2].toLowerCase() === k); if (t) { setTool(t[0]); return true; } return false;
  }
  rail(); strip();
  return { rail: railEl, strip: stripEl, down, move, up, cancel, overlay, key, setTool, cutout, bgToLayer, strip_: strip, leave: () => { cur = null; }, get tool() { return T.tool; }, get cropping() { return !!C; }, reset: () => { S = null; C = null; st = null; src = null; E.live = null; if (T.tool === 'cortar') T.tool = 'mover'; rail(); strip(); } };
}
