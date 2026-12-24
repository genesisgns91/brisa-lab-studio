// Brisa Lab Studio — tela do editor de capa.
// Prévia grande no centro (clicar, arrastar, puxar as alças, girar), barra de ferramentas em cima,
// texto da capa logo abaixo da prévia e um painel ao lado que mostra só os ajustes da peça escolhida.
// v1.97: o painel de texto/forma é o mesmo do editor de vídeo (vem do app por env.itemPanel).
import * as CN from './canal.js';
// v2.0: a mesma tela é um editor de imagens completo: artes em qualquer tamanho, camadas de imagem, ferramentas de mão
// (js/imagem/ferramentas.js), ajustes de foto (js/imagem/paineis.js), seleção múltipla, grupos, zoom e exportação.
import { TEMPLATES, templateItems, artOf, artsOf, textDef, shapeDef, imageDef, bgDef, drawBg, drawItems, drawGuides, finish, textOf, fromVideoLayer, capaM, dims, isArt, hasPhoto, resizeArt, PICS } from './capa-editor.js';
import { SHAPES } from './video/elements.js';
import { perspective, paletteOf, mk, srcW, srcH } from './imagem/ajustes.js';
import { ART_TEMPLATES, PATTERNS } from './imagem/artes.js';
import { createTools } from './imagem/ferramentas.js';
import { adjPanel, sizePicker, artsWindow } from './imagem/paineis.js';

const C = CN.CORES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SWATCHES = [['#FFFFFF', 'Branco'], [C.papel, 'Papel'], [C.nevoa, 'Névoa'], ['#D9B48A', 'Areia'], ['#A9C6C4', 'Verde-água'], ['#6C78A0', 'Crepúsculo'],
  [C.sepia, 'Sépia'], [C.nanquim, 'Nanquim'], ['#2E3548', 'Noite'], ['#000000', 'Preto'], [C.moletom, 'Vermelho do moletom']];
const BG_SRCS = [['arquivo', 'Imagem enviada'], ['video', 'Momento do vídeo'], ['fundo', 'Pintura do fundo'], ['cor', 'Cor lisa'], ['degrade', 'Degradê'], ['padrao', 'Desenho'], ['nada', 'Transparente']];
const EMOJI = '😀 😂 😍 😱 🤯 😎 🥳 😴 🤔 👍 👏 🙏 💪 👉 👇 👀 ❤️ 💔 🔥 ✨ ⭐ 💥 ⚡ 💯 ✅ ❌ ❗ ❓ 🎉 🎁 🏆 🎯 💰 💡 📌 📢 🔔 ⏰ 📅 📍 🎵 🎧 🎤 🎸 🎬 📷 🎮 ⚽ 🚗 ✈️ 🏖 🌴 🌸 🌙 ☀️ 🌈 🍕 🍔 🍰 ☕ 🐶 🐱 🐇 🦋'.split(' ');
let clip = null, styleClip = null; // copiar e colar entre artes
const MEMO = {}; // histórico e seleção por tipo de capa (o cartão é recriado a cada renderExport)
let active = null; // editor que recebe o teclado e o colar

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { if (active && !active.root.contains(e.target)) active.focused = false; }, true);
  document.addEventListener('keydown', (e) => { if (active?.focused && active.root.isConnected) active.key(e); }, true);
  document.addEventListener('paste', (e) => {
    if (!active?.focused || !active.root.isConnected) return;
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); active.useFile(f); } else if (!/INPUT|TEXTAREA/.test(e.target.tagName) && active.pasteItems()) e.preventDefault();
  });
}

/**
 * env = { ui: { h, slider }, doc, c, pub, bindText(bind), getBase(bg, kind) → { img, msg }, storeImage(file) → id, listImages(),
 *   save(doc, base), listSaved(kind), redownload(m), persist(), setKind(k), toast, toastAct, fontsReady, fontCss, videoTexts(), itemPanel(o, hooks), loadFills(items) }
 */
export function capaEditor(env) {
  const { h, slider } = env.ui;
  const doc = env.doc, kind = doc.kind, art = isArt(doc);
  let { W, H } = dims(doc), M = capaM(doc), k = W / 1280;
  const fitDs = () => Math.min(2, 1280 / Math.max(W, H)); // artes grandes: a prévia desenha menor e o arquivo sai no tamanho cheio
  let ds = fitDs();
  const memo = (MEMO[kind] ||= {});
  if (memo.doc !== doc) Object.assign(memo, { doc, sel: null, hist: { past: [], fut: [], last: JSON.stringify(doc) }, baseVer: 0, recent: null, multi: [], zoom: 1, tools: null });
  memo.multi ||= []; memo.zoom = 1; memo.home ||= 'modelos';
  const hist = memo.hist;
  const bindText = env.bindText;
  const selItem = () => doc.items.find((x) => x.id === memo.sel) || null;
  /** Todos os escolhidos: o principal e os somados com Shift. */
  const selAll = () => { const a = [selItem(), ...memo.multi.map((id) => doc.items.find((x) => x.id === id))].filter(Boolean); return [...new Set(a)]; };
  const pick1 = (id) => { memo.sel = id; memo.multi = []; };

  // ---------------- prévia
  const cv = h('canvas', { width: Math.round(W * ds), height: Math.round(H * ds), class: 'ced-cv', 'aria-label': 'Prévia da capa: clique numa peça para editar, arraste para mover' });
  const g = cv.getContext('2d', { willReadFrequently: true });
  const bgc = document.createElement('canvas'); bgc.width = cv.width; bgc.height = cv.height;
  const bgg = bgc.getContext('2d');
  const empty = h('div', { class: 'ced-empty' });
  const stage = h('div', { class: 'ced-stage' }, cv, empty);
  let base = null, baseKey = null, bgKey = '', L = new Map(), snapLines = [], hover = null, raf = 0, fast = false, fastT = 0;
  const miniJobs = [];

  async function ensureBase() {
    const b = doc.bg;
    const key = [b.src, b.src === 'arquivo' ? b.mediaId : '', b.src === 'video' ? b.t : '', memo.baseVer].join('|');
    if (key === baseKey) return;
    baseKey = key;
    if (!hasPhoto(b)) { base = null; bgKey = ''; empty.replaceChildren(); stage.classList.remove('loading'); return; }
    empty.replaceChildren(); stage.classList.add('loading');
    const r = await env.getBase(b, kind).catch(() => ({ img: null, msg: 'Não consegui abrir a imagem.' }));
    if (key !== baseKey) return;
    stage.classList.remove('loading');
    base = r.img || null; bgKey = '';
    if (!base && hasPhoto(b)) empty.replaceChildren(h('div', {}, h('b', {}, '🖼 ' + (r.msg || 'Sem imagem')),
      h('p', {}, 'Arraste uma imagem para cá, cole com Ctrl+V ou'), h('button', { class: 'btn primary', type: 'button', onclick: () => pick.click() }, '⬆ Enviar imagem')));
  }
  function paint() {
    raf = 0;
    const cap = fast ? 760 : 1600, bk = JSON.stringify(doc.bg) + '|' + baseKey + '|' + cap;
    if (bk !== bgKey || E.live) { bgg.setTransform(1, 0, 0, 1, 0, 0); bgg.clearRect(0, 0, bgc.width, bgc.height); drawBg(bgg, doc, E.live || base, ds, cap); bgKey = E.live ? '' : bk; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bgc, 0, 0);
    L = drawItems(g, doc, { sc: ds, bindText, cap });
    finish(cv, doc, cap);
    overlay();
    if (base || !hasPhoto(doc.bg)) { const jobs = miniJobs.splice(0); if (jobs.length) Promise.resolve(env.fontsReady).then(() => jobs.forEach((job) => job())); } // miniaturas dos modelos com a imagem já pronta
  }
  const settle = () => { clearTimeout(fastT); fastT = setTimeout(() => { fast = false; req(); }, 240); };
  /** quick: enquanto a pessoa mexe, os ajustes são calculados menores; ao parar, em tamanho cheio. */
  function req(quick) { if (quick === true) { fast = true; settle(); } if (!raf) raf = requestAnimationFrame(paint); }
  async function refresh() { await env.fontsReady; await env.loadFills?.(doc.items); await ensureBase(); req(); }
  /** A arte mudou de tamanho: refaz as telas da prévia. */
  function resized() { ({ W, H } = dims(doc)); M = capaM(doc); k = W / 1280; ds = fitDs() * Math.min(memo.zoom, 3); if (Math.max(W, H) * ds > 4096) ds = 4096 / Math.max(W, H); ds = Math.min(ds, Math.max(1, fitDs())); cv.width = bgc.width = Math.round(W * ds); cv.height = bgc.height = Math.round(H * ds); bgKey = ''; if (sizeTag) sizeTag.textContent = `${W}×${H}`; req(); }
  // ---------------- zoom
  let fitW = 0, fitH = 0, zT = 0;
  function setZoom(z, cx, cy) {
    z = clamp(z, 1, 8); const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect(); if (memo.zoom === 1) { fitW = r.width; fitH = r.height; }
    cx ??= sr.left + sr.width / 2; cy ??= sr.top + sr.height / 2; const fx = clamp((cx - r.left) / r.width, 0, 1), fy = clamp((cy - r.top) / r.height, 0, 1);
    memo.zoom = Math.abs(z - 1) < 0.02 ? 1 : z; const on = memo.zoom !== 1; stage.classList.toggle('zoomed', on);
    Object.assign(cv.style, on ? { width: fitW * memo.zoom + 'px', height: fitH * memo.zoom + 'px', maxWidth: 'none', maxHeight: 'none' } : { width: '', height: '', maxWidth: '', maxHeight: '' }); stage.style.height = on ? fitH + 'px' : '';
    if (on) { stage.scrollLeft = fx * fitW * memo.zoom - (cx - sr.left); stage.scrollTop = fy * fitH * memo.zoom - (cy - sr.top); }
    zoomB.textContent = Math.round(memo.zoom * 100) + '%'; clearTimeout(zT); zT = setTimeout(resized, 160); req();
  }
  const cssK = () => cv.width / Math.max(1, cv.clientWidth); // px do canvas por px da tela
  const boxOf = (id) => L.get(id) || null;
  /** Pontos das alças (já girados junto com a peça). */
  function handles(it) {
    const b = boxOf(it.id); if (!b) return [];
    const hw = b.w / 2, hh = b.h / 2, rot = b.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
    const at = (dx, dy) => [b.cx + dx * c - dy * s, b.cy + dx * s + dy * c];
    const pts = [['nw', -hw, -hh], ['ne', hw, -hh], ['sw', -hw, hh], ['se', hw, hh]];
    if (it.lock) return [];
    if (it.type === 'forma' && it.shape !== 'circulo' && it.shape !== 'quadrado') pts.push(['w', -hw, 0], ['e', hw, 0], ['n', 0, -hh], ['s', 0, hh]);
    const out = pts.map(([n, dx, dy]) => [n, ...at(dx, dy)]);
    if (it.shape !== 'faixaSuave') out.push(['rot', ...at(0, -hh - 26 * cssK() / ds)]);
    return out;
  }
  function overlay() {
    const s = ds, ck = cssK();
    if (doc.guides) drawGuides(g, doc, ds);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const outline = (b, color, dash) => {
      g.save(); g.translate(b.cx * s, b.cy * s); g.rotate(b.rot || 0);
      g.strokeStyle = color; g.lineWidth = 1.5 * ck; g.setLineDash(dash ? [6 * ck, 4 * ck] : []);
      g.strokeRect(-b.w / 2 * s, -b.h / 2 * s, b.w * s, b.h * s); g.restore();
    };
    for (const x of selAll().slice(1)) { const b = boxOf(x.id); if (b) outline(b, '#8fd3c7', true); }
    if (hover && hover !== memo.sel) { const b = boxOf(hover); if (b) outline(b, 'rgba(143,211,199,0.7)'); }
    const it = selItem(), tooling = tools.tool !== 'mover';
    if (it) {
      const b = tools.cropping ? null : boxOf(it.id);
      if (b) {
        outline(b, '#8fd3c7', true);
        const r = 6 * ck;
        if (!tooling && !memo.multi.length) for (const [n, x, y] of handles(it)) {
          g.fillStyle = '#fff'; g.strokeStyle = '#2a8f80'; g.lineWidth = 1.5 * ck; g.setLineDash([]); g.beginPath();
          if (n === 'rot') g.arc(x * s, y * s, r * 1.1, 0, Math.PI * 2); else g.rect(x * s - r, y * s - r, 2 * r, 2 * r);
          g.fill(); g.stroke();
        }
      }
    } else if (memo.sel === 'bg' && !tooling) { g.strokeStyle = '#8fd3c7'; g.lineWidth = 1.5 * ck; g.setLineDash([6 * ck, 4 * ck]); g.strokeRect(1, 1, cv.width - 2, cv.height - 2); g.setLineDash([]); }
    g.strokeStyle = '#ff5fa2'; g.lineWidth = 1.2 * ck; g.setLineDash([]);
    for (const ln of snapLines) { g.beginPath(); if (ln.x != null) { g.moveTo(ln.x * s, 0); g.lineTo(ln.x * s, cv.height); } else { g.moveTo(0, ln.y * s); g.lineTo(cv.width, ln.y * s); } g.stroke(); }
    g.restore();
    tools.overlay(g, ds, ck);
  }

  // ---------------- histórico
  let cT = 0;
  function commit() {
    clearTimeout(cT); cT = 0;
    const s = JSON.stringify(doc);
    if (s === hist.last) { updTop(); return; }
    hist.past.push(hist.last); if (hist.past.length > 80) hist.past.shift();
    hist.last = s; hist.fut = []; env.persist(); updTop();
  }
  const commitLater = () => { clearTimeout(cT); cT = setTimeout(commit, 400); updTop(true); };
  function restore(s) {
    const o = JSON.parse(s);
    for (const key of Object.keys(doc)) delete doc[key];
    Object.assign(doc, o); hist.last = s; env.persist();
    if (memo.sel && memo.sel !== 'bg' && !selItem()) memo.sel = null;
    tools.reset(); resized(); refresh(); panel(); updTop();
  }
  function undo() { if (cT) commit(); if (!hist.past.length) return env.toast('Nada para desfazer'); hist.fut.push(hist.last); restore(hist.past.pop()); }
  function redo() { if (!hist.fut.length) return env.toast('Nada para refazer'); hist.past.push(hist.last); restore(hist.fut.pop()); }
  /** Mudança vinda de um controle: redesenha já e guarda no histórico quando a pessoa para de mexer. */
  const changed = (re = false) => { req(true); if (re) { commit(); panel(true); } else commitLater(); };

  // ---------------- ponte com as ferramentas de mão
  const E = { h, slider, doc, cv, stage, memo, env, live: null, base: () => base, selItem, req, refresh, resized, cssK, perspective, commit: () => commit(), panel: () => panel(), posOf: (e) => posOf(e), toggle: env.ui.toggle, ibtn: (...a) => ibtn(...a), swatches: (c, f) => swatches(c, f, { quiet: true }),
    colorAt: (p) => { const c = mk(cv.width, cv.height), q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(bgc, 0, 0); drawItems(q, doc, { sc: ds, bindText }); finish(c, doc); const d = q.getImageData(clamp(Math.floor(p.x * ds), 0, c.width - 1), clamp(Math.floor(p.y * ds), 0, c.height - 1), 1, 1).data; return d[3] ? '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('') : null; } };
  // ---------------- arrastar na prévia
  const posOf = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const local = (b, p) => { const c = Math.cos(-(b.rot || 0)), s = Math.sin(-(b.rot || 0)), dx = p.x - b.cx, dy = p.y - b.cy; return { x: dx * c - dy * s, y: dx * s + dy * c }; };
  function hitItem(p) {
    for (let i = doc.items.length - 1; i >= 0; i--) {
      const it = doc.items[i]; if (it.hidden || it.lock) continue;
      const b = boxOf(it.id); if (!b || b.empty) continue;
      const m = 4 / ds * cssK(), q = local(b, p);
      if (Math.abs(q.x) <= b.w / 2 + m && Math.abs(q.y) <= b.h / 2 + m) return it;
    }
    return null;
  }
  function hitHandle(it, p) {
    const r = 11 * cssK() / ds;
    return handles(it).find(([, x, y]) => Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r)?.[0] || null;
  }
  function snapTargets(skip) {
    const S = CN.BANNER.safe, kb = W / CN.BANNER.W, mg = Math.min(W, H) * 0.05;
    const xs = art ? [0, mg, W / 2, W - mg, W] : kind === 'video' ? [64 * k, W / 2, W - 64 * k] : [S.x * kb, W / 2, (S.x + S.w) * kb];
    const ys = art ? [0, mg, H / 2, H - mg, H] : kind === 'video' ? [64 * k, H / 2, H - 64 * k] : [S.y * kb, H / 2, (S.y + S.h) * kb];
    for (const it of doc.items) { if (it.hidden || skip.has(it.id)) continue; const b = boxOf(it.id); if (!b || b.empty) continue; xs.push(b.x, b.cx, b.x + b.w); ys.push(b.y, b.cy, b.y + b.h); }
    return { xs, ys };
  }
  function snap(b, dx, dy, skip) {
    const thr = 7 * cssK() / ds, { xs, ys } = snapTargets(skip);
    snapLines = [];
    let bx = null, by = null;
    for (const off of [0, b.w / 2, b.w]) for (const x of xs) { const d = x - (b.x + dx + off); if (Math.abs(d) < thr && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, x }; }
    for (const off of [0, b.h / 2, b.h]) for (const y of ys) { const d = y - (b.y + dy + off); if (Math.abs(d) < thr && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, y }; }
    if (bx) { dx += bx.d; snapLines.push({ x: bx.x }); }
    if (by) { dy += by.d; snapLines.push({ y: by.y }); }
    return [dx, dy];
  }
  const groupOf = (it) => [...new Set([it, ...(it.gid ? doc.items.filter((x) => x.gid === it.gid) : [])].flatMap((x) => [x, ...(x.type === 'forma' && x.fit?.length ? x.fit.map((id) => doc.items.find((y) => y.id === id)).filter(Boolean) : [])]))];
  const moving = () => [...new Set(selAll().flatMap(groupOf))];
  const fingers = new Map(); let pinch = null;
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    active = api; api.focused = true;
    if (e.pointerType === 'touch') { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { tools.cancel(); if (drag) { drag = null; snapLines = []; restore(hist.last); } const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: memo.zoom, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; e.preventDefault(); return; } }
    if (document.activeElement?.blur && document.activeElement !== document.body) document.activeElement.blur(); // o clique na prévia não tira o foco do campo sozinho
    const p = posOf(e);
    if (tools.down(e, p)) { cv.setPointerCapture(e.pointerId); e.preventDefault(); req(); return; }
    const cur = memo.multi.length ? null : selItem();
    const hd = cur && hitHandle(cur, p);
    if (hd) drag = { mode: hd === 'rot' ? 'rot' : 'resize', hd, it: cur, p0: p, o0: JSON.parse(JSON.stringify(cur)), b0: { ...boxOf(cur.id) } };
    else {
      const it = hitItem(p);
      const prev = memo.sel + memo.multi.join();
      if (e.shiftKey && it) { // Shift soma ou tira da seleção
        const ids = selAll().map((x) => x.id), n = ids.includes(it.id) ? ids.filter((x) => x !== it.id) : [...ids, it.id]; memo.sel = n[0] || null; memo.multi = n.slice(1);
        if (!n.includes(it.id)) { panel(); req(); return; }
      } else if (!it || !selAll().includes(it)) pick1(it ? it.id : 'bg');
      if (it) { const grp = [...new Set([...moving(), ...groupOf(it)])]; drag = { mode: 'move', it, p0: p, start: grp.map((x) => [x, x.x, x.y]), b0: { ...boxOf(it.id) }, skip: new Set(grp.map((x) => x.id)) }; }
      else drag = { mode: 'pan', p0: p, fx: doc.bg.fx ?? 0.5, fy: doc.bg.fy ?? 0.5 };
      if (prev !== memo.sel + memo.multi.join()) panel();
    }
    cv.setPointerCapture(e.pointerId); e.preventDefault(); req();
  });
  const CURS = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', e: 'ew-resize', w: 'ew-resize', n: 'ns-resize', s: 'ns-resize', rot: 'grab' };
  cv.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; stage.scrollLeft -= x - pinch.x; stage.scrollTop -= y - pinch.y; pinch.x = x; pinch.y = y; setZoom(pinch.z * d / pinch.d, x, y); return; }
    const p = posOf(e);
    if (tools.move(e, p)) { cv.style.cursor = tools.tool === 'mao' ? 'grab' : tools.tool === 'cortar' ? 'move' : 'crosshair'; return; }
    if (!drag) {
      const it = hitItem(p), cur = selItem(), hd = cur && hitHandle(cur, p);
      cv.style.cursor = hd ? CURS[hd] : it ? 'move' : memo.sel === 'bg' ? 'grab' : 'default';
      const hv = it?.id || null; if (hv !== hover) { hover = hv; req(); }
      return;
    }
    let dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
    if (drag.mode === 'move') {
      if (!e.altKey) [dx, dy] = snap(drag.b0, dx, dy, drag.skip);
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      for (const [x, x0, y0] of drag.start) { x.x = x0 + dx / W; x.y = y0 + dy / H; }
    } else if (drag.mode === 'pan') {
      const b = doc.bg, sd = (b.rot90 || 0) & 1, iw = base && (sd ? srcH(base) : srcW(base)), ih = base && (sd ? srcW(base) : srcH(base));
      if (iw && ih) {
        const s = Math.max(W / iw, H / ih) * Math.max(1, b.zoom || 1), dw = iw * s, dh = ih * s;
        if (dw > W + 1) b.fx = clamp(drag.fx - dx / (dw - W), 0, 1);
        if (dh > H + 1) b.fy = clamp(drag.fy - dy / (dh - H), 0, 1);
      }
    } else if (drag.mode === 'rot') {
      const b = drag.b0; let a = Math.atan2(p.y - b.cy, p.x - b.cx) * 180 / Math.PI + 90;
      a = ((a + 540) % 360) - 180;
      if (!e.shiftKey) for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(a - s) < 4) a = s; // ímã no reto
      drag.it.rot = Math.round(a);
    } else resize(drag, p, e.shiftKey);
    req();
  });
  const endDrag = () => { if (!drag) return; const had = drag.mode; drag = null; snapLines = []; commit(); req(); if (had === 'resize' || had === 'rot') panel(true); else syncInputs(); };
  const lift = (e) => { fingers.delete(e.pointerId); if (pinch) { if (!fingers.size) pinch = null; return true; } return false; };
  cv.addEventListener('pointerup', (e) => { if (lift(e)) return; if (!drag && tools.up(e)) return; endDrag(); });
  cv.addEventListener('pointercancel', (e) => { if (lift(e)) return; tools.cancel(); endDrag(); });
  cv.addEventListener('pointerleave', () => { tools.leave(); if (hover) { hover = null; req(); } });
  cv.addEventListener('dblclick', (e) => { if (tools.tool !== 'mover') return; const it = hitItem(posOf(e)); if (it?.type === 'texto') { memo.sel = it.id; panel(); setTimeout(focusText, 0); } });
  cv.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(memo.zoom * Math.exp(-e.deltaY * 0.004), e.clientX, e.clientY); return; }
    if (memo.sel !== 'bg' || !hasPhoto(doc.bg) || memo.zoom > 1 || tools.tool !== 'mover') return;
    e.preventDefault();
    doc.bg.zoom = clamp((doc.bg.zoom || 1) * Math.exp(-e.deltaY * 0.0015), 1, 4); changed(); syncInputs();
  }, { passive: false });
  function resize(d, p, free) {
    const it = d.it, o = d.o0, b = d.b0, hd = d.hd;
    if (it.fit) { it.fit = null; env.toast('A forma agora fica solta do texto (dá para ligar de novo no painel).'); }
    const q = local(b, p), r = b.rot || 0;
    if (hd.length === 1) { // lados: só largura ou altura (formas)
      const sz = M * (o.size ?? 1);
      if (hd === 'e' || hd === 'w') { const nw = Math.max(8, hd === 'e' ? q.x + b.w / 2 : b.w / 2 - q.x); it.w = nw / sz; const sh = (nw - b.w) / 2 * (hd === 'e' ? 1 : -1); it.x = o.x + sh * Math.cos(r) / W; it.y = o.y + sh * Math.sin(r) / H; }
      else { const nh = Math.max(8, hd === 's' ? q.y + b.h / 2 : b.h / 2 - q.y); it.h = nh / sz; const sh = (nh - b.h) / 2 * (hd === 's' ? 1 : -1); it.x = o.x - sh * Math.sin(r) / W; it.y = o.y + sh * Math.cos(r) / H; }
      return;
    }
    // cantos: aumenta e diminui por igual e o canto oposto fica parado (Shift numa forma: muda só largura/altura)
    const sx = hd.includes('w') ? -1 : 1, sy = hd.includes('n') ? -1 : 1;
    const opp = { x: -sx * b.w / 2, y: -sy * b.h / 2 };
    const rx = Math.max(0.05, (q.x - opp.x) * sx / b.w), ry = Math.max(0.05, (q.y - opp.y) * sy / b.h);
    let nw, nh;
    if (free && it.type === 'forma') { it.w = o.w * rx; it.h = o.h * ry; nw = b.w * rx; nh = b.h * ry; }
    else { const ratio = Math.max(rx, ry); it.size = clamp((o.size ?? 1) * ratio, 0.03, 12); nw = b.w * ratio; nh = b.h * ratio; }
    const ncx = opp.x + sx * nw / 2, ncy = opp.y + sy * nh / 2;
    const wx = b.cx + ncx * Math.cos(r) - ncy * Math.sin(r), wy = b.cy + ncx * Math.sin(r) + ncy * Math.cos(r);
    it.x = o.x + (wx - b.cx) / W; it.y = o.y + (wy - b.cy) / H;
  }

  // ---------------- soltar / enviar imagem
  const pick = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) useFile(f, true); } });
  const pickLayer = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async (e) => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs) await addImage(f); } });
  /** Imagem numa camada própria (foto, logo, PNG transparente), por cima do que já existe. */
  async function addImage(f, at) {
    let id = f; if (f instanceof Blob) { if (!f.type.startsWith('image/')) return env.toast('Isso não é uma imagem.'); memo.recent = null; try { id = await env.storeImage(f); } catch (err) { return env.toast('Não consegui guardar a imagem: ' + err.message); } }
    const it = imageDef({ name: (f.name || 'Imagem').replace(/\.[a-z0-9]+$/i, '').slice(0, 24), mediaId: id, ...(at || {}) }); doc.items.push(it); await env.loadFills?.([it]); const pic = PICS.get(id); if (!pic) { doc.items.pop(); return env.toast('Não consegui abrir esta imagem.'); }
    const a = srcW(pic) / srcH(pic); if (!at?.size) it.size = Math.min(1.5, a >= 1 ? 1.4 * W / M : 1.4 * H / M); tools.setTool('mover'); pick1(it.id); commit(); refresh(); panel(); return it;
  }
  async function useFile(f, asBg = !art) {
    if (!asBg) return addImage(f);
    if (!f.type.startsWith('image/')) return env.toast('Isso não é uma imagem.');
    memo.recent = null;
    let id; try { id = await env.storeImage(f); } catch (err) { return env.toast('Não consegui guardar a imagem: ' + err.message); }
    Object.assign(doc.bg, { src: 'arquivo', mediaId: id, zoom: 1, fx: 0.5, fy: 0.5, rot90: 0, ang2: 0 }); delete doc.bg.orig;
    pick1('bg'); tools.setTool('mover'); commit(); await refresh(); panel();
    env.toast(art ? 'Imagem de fundo trocada.' : 'Imagem na capa e guardada no projeto. Quando terminar, toque em "⬇ Baixar capa" para ter o arquivo.', 6000);
  }
  stage.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items || [])].some((x) => x.kind === 'file')) { e.preventDefault(); stage.classList.add('drop'); } });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', (e) => { stage.classList.remove('drop'); const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); active = api; api.focused = true; useFile(f); } });

  // ---------------- peças
  const focusText = () => { const i = textBar.querySelector('.solo input, .solo textarea'); i?.focus(); i?.select(); };
  function addText(o = {}) {
    const it = textDef({ name: 'Texto ' + (doc.items.filter((x) => x.type === 'texto').length + 1), text: 'Seu texto', font: 'hand', italic: false, color: '#FFFFFF', opacity: 0.85, shadow: 0.25, size: 0.9, ...o });
    tools.setTool('mover'); doc.items.push(it); pick1(it.id); commit(); refresh(); panel();
    setTimeout(focusText, 30);
    return it;
  }
  function addShape(o = {}) {
    if (o instanceof Event) o = {};
    const it = shapeDef({ name: 'Forma ' + (doc.items.filter((x) => x.type === 'forma').length + 1), x: 0.5, y: 0.5, w: 0.7, h: 0.22, radius: 0.08, ...o });
    const firstText = doc.items.findIndex((x) => x.type === 'texto');
    doc.items.splice(firstText < 0 || o.shape ? doc.items.length : firstText, 0, it); // atrás dos textos
    tools.setTool('mover'); pick1(it.id); commit(); req(); panel();
  }
  const uid2 = () => 'c' + Math.random().toString(36).slice(2, 9);
  /** Põe cópias na arte (duplicar e colar), mantendo ligações e grupos entre elas. */
  function place(list, dx = 0.02, dy = 0.03, after = null) {
    const ids = new Map(list.map((x) => [x.id, uid2()])), gs = new Map(), out = list.map((x) => { const n = JSON.parse(JSON.stringify(x)); n.id = ids.get(x.id); n.x += dx; n.y += dy; if (after) n.name = x.name + ' (cópia)'; if (n.gid) { if (!gs.has(n.gid)) gs.set(n.gid, uid2()); n.gid = gs.get(n.gid); } if (n.fit) { n.fit = n.fit.map((id) => ids.get(id)).filter(Boolean); if (!n.fit.length) n.fit = null; } return n; });
    doc.items.splice(after ? doc.items.indexOf(after) + 1 : doc.items.length, 0, ...out); memo.sel = out[0].id; memo.multi = out.slice(1).map((x) => x.id); commit(); refresh(); panel();
  }
  const dup = (it) => { const l = selAll().includes(it) ? selAll() : [it]; place(l, 0.02, 0.03, l[l.length - 1]); };
  function del(it) {
    const l = selAll().includes(it) ? selAll() : [it];
    doc.items = doc.items.filter((x) => !l.includes(x));
    for (const s of doc.items) if (s.fit) s.fit = s.fit.filter((id) => !l.some((x) => x.id === id));
    pick1(null); commit(); req(); panel();
    env.toastAct(l.length > 1 ? `${l.length} elementos apagados.` : `"${it.name}" apagado.`, 'Desfazer', undo);
  }
  function group() { const l = selAll(); if (l.length < 2) return env.toast('Escolha dois ou mais elementos (Shift + clique) para agrupar.'); const on = l.every((x) => x.gid && x.gid === l[0].gid), g2 = uid2(); for (const x of l) if (on) delete x.gid; else x.gid = g2; commit(); panel(); env.toast(on ? 'Grupo desfeito.' : 'Agrupados: agora andam juntos.'); }
  /** Alinha os escolhidos entre si (ou um só com a arte). */
  function align(how) {
    const l = selAll(), bs = l.map((x) => boxOf(x.id)).filter(Boolean); if (!bs.length) return; const one = l.length === 1;
    const x0 = one ? 0 : Math.min(...bs.map((b) => b.x)), x1 = one ? W : Math.max(...bs.map((b) => b.x + b.w)), y0 = one ? 0 : Math.min(...bs.map((b) => b.y)), y1 = one ? H : Math.max(...bs.map((b) => b.y + b.h));
    const mv = (it, dx, dy) => { for (const x of one ? groupOf(it) : [it]) { x.x += dx / W; x.y += dy / H; } };
    if (how === 'dh' || how === 'dv') { const h2 = how === 'dh', o = l.map((it) => [it, boxOf(it.id)]).sort((a, b) => (h2 ? a[1].cx - b[1].cx : a[1].cy - b[1].cy)), sum = o.reduce((a, [, b]) => a + (h2 ? b.w : b.h), 0), gap = ((h2 ? x1 - x0 : y1 - y0) - sum) / (o.length - 1); let at = h2 ? x0 : y0; for (const [it, b] of o) { mv(it, h2 ? at - b.x : 0, h2 ? 0 : at - b.y); at += (h2 ? b.w : b.h) + gap; } }
    else for (const it of l) { const b = boxOf(it.id); mv(it, how === 'l' ? x0 - b.x : how === 'r' ? x1 - b.x - b.w : how === 'c' ? (x0 + x1) / 2 - b.cx : 0, how === 't' ? y0 - b.y : how === 'b' ? y1 - b.y - b.h : how === 'm' ? (y0 + y1) / 2 - b.cy : 0); }
    commit(); req(); panel(true);
  }
  const alignBar = () => { const n = selAll().length; return h('div', { class: 'ced-line wrap' }, [['l', '⇤', 'Alinhar à esquerda'], ['c', '↔', 'Centralizar na largura'], ['r', '⇥', 'Alinhar à direita'], ['t', '⤒', 'Alinhar em cima'], ['m', '↕', 'Centralizar na altura'], ['b', '⤓', 'Alinhar embaixo'], ...(n > 2 ? [['dh', '⋯', 'Mesmo espaço entre eles, na horizontal'], ['dv', '⋮', 'Mesmo espaço entre eles, na vertical']] : [])].map(([v, t, tip]) => ibtn(t, tip + (n > 1 ? ' (entre os escolhidos)' : ' da arte'), false, () => align(v)))); };
  const STYLE_KEYS = ['color', 'color2', 'color3', 'opacity', 'grad', 'fillMode', 'gradDir', 'use3', 'stroke', 'strokeColor', 'stroke2', 'stroke2Color', 'shadow', 'shadowColor', 'shadowBlur', 'shadowX', 'shadowY', 'glow', 'glowColor', 'shine', 'longSh', 'longAng', 'depth', 'd3Ang', 'd3Color', 'tiltX', 'tiltY', 'refl', 'reflGap', 'blend', 'font', 'bold', 'italic', 'upper', 'spacing', 'lineH', 'box', 'boxColor', 'boxRadius', 'radius', 'mask', 'adj', 'autoInk'];
  function pasteStyle() { if (!styleClip) return env.toast('Copie um estilo primeiro.'); for (const it of selAll()) for (const q of STYLE_KEYS) if (q in styleClip && (q in it || it.type === styleClip.type)) it[q] = JSON.parse(JSON.stringify(styleClip[q])); commit(); refresh(); panel(); }
  function move(it, dir) {
    const i = doc.items.indexOf(it), j = clamp(i + dir, 0, doc.items.length - 1);
    if (i === j) return; doc.items.splice(i, 1); doc.items.splice(j, 0, it); commit(); req(); panel();
  }
  const tplCtx = () => ({ c: env.c, pub: env.pub, kind, doc, legacy: kind === 'video' ? env.c.thumb : env.c.banner, bindText });
  function applyTemplate(v) {
    const typed = {}; for (const it of doc.items) if (it.bind && String(it.text || '').trim()) typed[it.bind] ??= it.text;
    const am = ART_TEMPLATES.some((t) => t.v === v) ? artOf(v, art ? doc : kind) : null;
    doc.items = am ? am.items : templateItems(v, tplCtx());
    if (am?.bg && (!hasPhoto(doc.bg) || (!art && !base))) Object.assign(doc.bg, { use3: false, padY: 0.5, ang: 0 }, am.bg); // com uma foto de fundo, ela fica
    for (const it of doc.items) if (it.bind && typed[it.bind]) it.text = typed[it.bind]; // o que a pessoa escreveu continua
    doc.tpl = v; pick1(null); tools.reset(); commit(); refresh(); panel();
    env.toastAct('Modelo aplicado. Tudo continua editável.', 'Desfazer', undo);
  }

  // ---------------- controles próprios da capa
  const sl = (label, val, min, max, step, onv, fmt) => { const el = slider(label, val, min, max, step, (v) => { onv(v); changed(); }, fmt); el.classList.add('ced-sl'); return el; };
  const pct = (v) => Math.round(v * 100) + '%';
  const sgn = (v) => (v > 0 ? '+' : '') + Math.round(v * 100);
  function swatches(cur, onPick, { label = 'Cor', quiet = false } = {}) { // quiet: cor da ferramenta, não muda a arte
    const wrap = h('div', { class: 'ced-sw', role: 'group', 'aria-label': label });
    const mark = (v) => { for (const b of wrap.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === v); };
    for (const [v, t] of SWATCHES) wrap.append(h('button', { type: 'button', 'data-v': v, title: t, 'aria-label': t, style: `background:${v}`, onclick: () => { onPick(v); mark(v); if (!quiet) changed(); } }));
    const inp = h('input', { type: 'color', value: cur && cur.startsWith('#') ? cur : '#ffffff', title: 'Outra cor', 'aria-label': 'Outra cor', oninput: (e) => { onPick(e.target.value); mark(''); if (!quiet) changed(); } });
    wrap.append(h('label', { class: 'ced-more', title: 'Outra cor' }, inp));
    mark(cur);
    return wrap;
  }
  const ibtn = (txt, title, on, fn, cls = '') => h('button', { type: 'button', class: 'ced-ib' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), title, 'aria-label': title, 'aria-pressed': String(!!on), onclick: fn }, txt);
  const sec = (title, ...kids) => h('section', { class: 'ced-sec' }, h('h4', {}, title), ...kids);
  const hooks = { changed: () => changed(), rerender: () => { commit(); refresh(); panel(true); }, swatches, sec, ibtn };

  const palette = () => { try { return base || doc.items.some((x) => x.type === 'imagem') ? paletteOf(cv) : []; } catch { return []; } };
  const more = (it) => sec('Mais', alignBar(), h('div', { class: 'ced-line wrap' },
    ibtn(it.lock ? '🔒 Travado' : '🔓 Travar', 'Travado não se mexe nem se escolhe na prévia', it.lock, () => { it.lock = !it.lock; commit(); req(); panel(); }, 'wide'),
    ibtn('🖌 Copiar estilo', 'Copia cor, letra, contorno, sombra e efeitos', false, () => { styleClip = JSON.parse(JSON.stringify(it)); env.toast('Estilo copiado. Escolha outro elemento e toque em "Colar estilo".'); }, 'wide'),
    ibtn('📋 Colar estilo', 'Aplica o estilo copiado', false, pasteStyle, 'wide')), it.gid ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { memo.multi = doc.items.filter((x) => x.gid === it.gid && x !== it).map((x) => x.id); req(); panel(); } }, 'Escolher o grupo todo') : null);
  function multiPanel() {
    const l = selAll(), first = l[0], size0 = l.map((x) => [x, x.size ?? 1, x.x, x.y]), cx = l.reduce((a, x) => a + x.x, 0) / l.length, cy = l.reduce((a, x) => a + x.y, 0) / l.length, same = l.every((x) => x.gid && x.gid === first.gid);
    return [sec(`${l.length} elementos escolhidos`, h('p', { class: 'hint' }, 'Arraste para mover todos juntos. Shift + clique soma ou tira um elemento.'), alignBar(),
      h('div', { class: 'ced-line wrap' }, ibtn(same ? '⛓ Desagrupar' : '⛓ Agrupar', 'Ctrl+G', same, group, 'wide'), ibtn('⧉ Duplicar', 'Ctrl+D', false, () => dup(first), 'wide'), ibtn('📋 Colar estilo', 'Aplica o estilo copiado em todos', false, pasteStyle, 'wide'), ibtn('🗑 Apagar', 'Delete', false, () => del(first), 'wide danger'))),
    sec('Todos de uma vez', sl('Tamanho', 1, 0.2, 3, 0.01, (v) => { for (const [x, z, x0, y0] of size0) { x.size = z * v; x.x = cx + (x0 - cx) * v; x.y = cy + (y0 - cy) * v; } }, pct), sl('Transparência', first.opacity ?? 1, 0, 1, 0.01, (v) => { for (const x of l) x.opacity = v; }, pct),
      l.some((x) => x.type !== 'imagem') ? swatches(first.color, (v) => { for (const x of l) if (x.type !== 'imagem') { x.color = v; x.autoInk = false; } }) : null)];
  }
  const adjBlock = (o, img, skip, title) => { o.adj ||= {}; return adjPanel({ h, slider, color: env.ui.color, adj: o.adj, changed: () => changed(), rerender: () => { commit(); panel(true); }, img, skip, title }); };
  const cutBar = () => h('div', { class: 'ced-line wrap' }, ibtn('🧍 Pessoa (IA)', 'Deixa só a pessoa, tira o fundo', false, () => tools.cutout('pessoa'), 'wide'), ibtn('⬜ Fundo liso', 'Tira um fundo de uma cor só', false, () => tools.cutout('liso'), 'wide'), ibtn('⬚ Escolher à mão', 'Varinha, laço, retângulo ou pincel', false, () => tools.setTool('selecionar'), 'wide'));
  function imagePanel(it) {
    const pic = PICS.get(it.mediaId), i = doc.items.indexOf(it);
    return [sec('Imagem', h('div', { class: 'ced-line wrap' },
      ibtn('⌗ Cortar', 'Cortar (C)', false, () => tools.setTool('cortar'), 'wide'), ibtn('↻ 90°', 'Girar 90 graus', false, () => { it.rot = ((((it.rot || 0) + 90) + 180) % 360 + 360) % 360 - 180; changed(true); }, 'wide'), ibtn('⇋ Espelhar', 'Espelhar na horizontal', it.flipH, () => { it.flipH = !it.flipH; changed(true); }, 'wide'), ibtn('⇅ Virar', 'Virar de cabeça para baixo', it.flipV, () => { it.flipV = !it.flipV; changed(true); }, 'wide'),
      ibtn('🔁 Trocar foto', 'Outra foto no mesmo lugar', false, () => swapPhoto(it), 'wide'), ibtn('⛶ Cobrir a arte', 'Aumenta até cobrir tudo', false, () => { const b = boxOf(it.id); it.size *= Math.max(W / b.w, H / b.h); it.x = it.y = 0.5; it.rot = 0; changed(true); }, 'wide'),
      it.origId ? ibtn('↺ Voltar à original', 'Desfaz recortes de fundo, pinturas e retoques desta foto', false, async () => { it.mediaId = it.origId; delete it.origId; commit(); await refresh(); panel(); }, 'wide') : null)),
    sec('Tirar o fundo', cutBar()), ...(env.itemPanel?.(it, hooks) || []),
    h('section', { class: 'ced-sec' }, h('h4', {}, 'Perspectiva'), sl('Lados', it.persH || 0, -1, 1, 0.01, (v) => { it.persH = v; }, sgn), sl('Topo e base', it.persV || 0, -1, 1, 0.01, (v) => { it.persV = v; }, sgn)),
    h('h4', { class: 'ced-big' }, 'Ajustes da foto'), ...adjBlock(it, pic, [], 'i'), more(it), arrange(it, i)];
  }
  function swapPhoto(it) { const f = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const file = f.files[0]; f.remove(); if (!file) return; memo.recent = null; const id = await env.storeImage(file); if (it.type === 'forma') Object.assign(it, { fillImg: id, fillMode: 'imagem', grad: false, fill: true, imgZoom: 1, imgX: 0, imgY: 0 }); else { it.mediaId = id; delete it.origId; } commit(); await refresh(); panel(); } }); document.body.append(f); f.click(); }
  function itemPanel(it) {
    if (it.type === 'imagem') return imagePanel(it);
    const pal = palette(), extra = [];
    if (pal.length) extra.push(sec('Cores que já estão na arte', h('div', { class: 'ced-sw' }, pal.map((c) => h('button', { type: 'button', title: c, 'aria-label': 'Usar a cor ' + c, style: `background:${c}`, onclick: () => { it.color = c; it.autoInk = false; changed(true); } })))));
    if (it.type === 'texto') extra.push(sec('Texto em curva', sl('Curvar (para cima ↔ para baixo)', it.arc || 0, -1, 1, 0.01, (v) => { it.arc = Math.abs(v) < 0.02 ? 0 : v; }, sgn)));
    if (it.type === 'forma') extra.push(sec('Foto dentro da forma', h('button', { type: 'button', class: 'btn ' + (it.photo && !it.fillImg ? 'primary' : 'ghost'), onclick: () => swapPhoto(it) }, it.fillImg ? '🔁 Trocar a foto' : '🖼 Pôr uma foto aqui dentro')));
    if (it.type === 'texto') {
      extra.push(sec('Cor automática pelo fundo',
        h('div', { class: 'ced-line' }, ibtn(it.autoInk ? 'Ligada' : 'Desligada', 'Letra clara em fundo escuro e escura em fundo claro (manual da marca)', it.autoInk, () => { it.autoInk = !it.autoInk; changed(true); }, 'wide')),
        h('p', { class: 'hint' }, it.autoInk ? 'Ligada: a cor escolhida em Estilo não vale. Desligue para escolher a cor.' : 'Desligada: vale a cor escolhida em Estilo.')));
      if (it.bind) extra.push(h('p', { class: 'hint' }, `Ligado ao cartão 🐇 Canal: se apagar o texto, volta a ser "${bindText(it.bind)}".`));
    }
    if (it.type === 'forma') {
      extra.push(sec('Acompanhar o texto',
        h('div', { class: 'ced-line' }, ibtn(it.fit?.length ? 'Ligado' : 'Desligado', 'A forma cresce e anda junto com os textos que ficam em cima dela', !!it.fit?.length, () => {
          if (it.fit?.length) it.fit = null;
          else {
            const sb = boxOf(it.id);
            const ov = doc.items.filter((x) => x.type === 'texto' && !x.hidden && (() => { const b = boxOf(x.id); return b && sb && b.x < sb.x + sb.w && b.x + b.w > sb.x && b.y < sb.y + sb.h && b.y + b.h > sb.y; })()).map((x) => x.id);
            if (!ov.length) return env.toast('Ponha a forma por baixo de um texto antes.');
            it.fit = ov;
          }
          changed(true);
        }, 'wide')),
        it.fit?.length ? [sl('Folga dos lados', it.padX ?? 0.03, 0, 0.2, 0.001, (v) => { it.padX = v; }, (v) => Math.round(v * M / k) + ' px'),
          sl('Folga em cima e embaixo', it.padY ?? 0.02, 0, 0.2, 0.001, (v) => { it.padY = v; }, (v) => Math.round(v * M / k) + ' px')] : null));
    }
    return [...(it.photo && !it.fillImg ? extra.splice(extra.length - (it.type === 'forma' ? 2 : 1), 1) : []), ...(env.itemPanel?.(it, hooks) || []), ...extra, more(it), arrange(it)];
  }
  function arrange(it) {
    const i = doc.items.indexOf(it);
    const center = (axis) => { const b = boxOf(it.id); if (!b) return; for (const x of groupOf(it)) { if (axis === 'x') x.x += (W / 2 - b.cx) / W; else x.y += (H / 2 - b.cy) / H; } changed(); };
    return sec('Posição e camada',
      h('div', { class: 'ced-line wrap' },
        ibtn('↔ Centro', 'Centralizar na largura da capa', false, () => center('x'), 'wide'),
        ibtn('↕ Meio', 'Centralizar na altura da capa', false, () => center('y'), 'wide'),
        ibtn('⟲ Reto', 'Tirar o giro', !it.rot, () => { it.rot = 0; changed(true); }, 'wide'),
        ibtn('⬆ Frente', 'Trazer para a frente', false, () => move(it, 1), 'wide'), ibtn('⬇ Trás', 'Mandar para trás', false, () => move(it, -1), 'wide')),
      h('div', { class: 'ced-line wrap' },
        ibtn('⧉ Duplicar', 'Duplicar (Ctrl+D)', false, () => dup(it), 'wide'),
        ibtn(it.hidden ? '👁 Mostrar' : '🙈 Esconder', it.hidden ? 'Mostrar na capa' : 'Esconder da capa (sem apagar)', it.hidden, () => { it.hidden = !it.hidden; commit(); req(); panel(); }, 'wide'),
        ibtn('🗑 Apagar', 'Apagar (Delete)', false, () => del(it), 'wide danger')),
      h('p', { class: 'hint' }, `Camada ${i + 1} de ${doc.items.length}. Arraste na prévia para mover (Shift trava na reta, Alt desliga o ímã), puxe os cantos para o tamanho e a bolinha de cima para girar.`));
  }
  function bgPanel() {
    const b = doc.bg, setb = (key) => (v) => { b[key] = v; };
    const box = h('div', { class: 'ced-recent' });
    (memo.recent ||= env.listImages()).then((list) => {
      box.replaceChildren(...list.map((m) => {
        const url = URL.createObjectURL(m.blob);
        return h('button', { type: 'button', class: 'ced-thumb' + (b.src === 'arquivo' && b.mediaId === m.id ? ' on' : ''), title: m.name, onclick: () => { Object.assign(b, { src: 'arquivo', mediaId: m.id, zoom: 1, fx: 0.5, fy: 0.5, rot90: 0, ang2: 0 }); delete b.orig; commit(); refresh(); panel(); } },
          h('img', { src: url, alt: m.name, onload: () => setTimeout(() => URL.revokeObjectURL(url), 1000) }));
      }));
    }).catch(() => {});
    return [
      sec(art ? 'Fundo' : 'Imagem da capa',
        h('button', { class: 'btn primary ced-up', type: 'button', onclick: () => pick.click() }, '⬆ Enviar imagem do computador ou celular'),
        h('p', { class: 'hint' }, 'Também dá para arrastar o arquivo para a prévia ou colar com Ctrl+V. A imagem fica guardada no projeto; as que você já enviou aparecem aqui.'),
        box,
        h('div', { class: 'ced-line wrap' }, BG_SRCS.map(([v, t]) => ibtn(t, t, b.src === v, () => { if (v === 'arquivo' && !b.mediaId) return pick.click(); b.src = v; commit(); refresh(); panel(); }, 'wide'))),
        b.src === 'video' ? [sl('Momento do vídeo', b.t ?? 0.37, 0, 1, 0.005, (v) => { b.t = v; clearTimeout(memo.tT); memo.tT = setTimeout(refresh, 220); }, pct),
          h('button', { class: 'btn ghost', type: 'button', onclick: () => { memo.baseVer++; refresh(); } }, '↻ Atualizar o quadro do vídeo')] : null,
        b.src === 'cor' ? swatches(b.color, setb('color'), { label: 'Cor do fundo' }) : null,
        b.src === 'nada' ? h('p', { class: 'hint' }, 'Sem fundo: baixe em PNG ou WebP para o arquivo sair transparente (logotipos, figurinhas).') : null,
        b.src === 'padrao' ? h('div', { class: 'ced-line wrap' }, PATTERNS.map(([v, t]) => ibtn(t, t, (b.pad || 'bolinhas') === v, () => { b.pad = v; changed(true); }, 'wide'))) : null,
        b.src === 'degrade' ? h('div', { class: 'ced-line wrap' }, ibtn('↘ Reto', 'Degradê reto', b.gradKind !== 'radial', () => { b.gradKind = 'reto'; changed(true); }, 'wide'), ibtn('◎ Redondo', 'Do centro para fora', b.gradKind === 'radial', () => { b.gradKind = 'radial'; changed(true); }, 'wide'), ibtn('3 cores', 'Uma cor no meio', b.use3, () => { b.use3 = !b.use3; changed(true); }, 'wide')) : null,
        ['degrade', 'padrao'].includes(b.src) ? [h('span', { class: 'hint' }, 'Cor 1'), swatches(b.color, setb('color'), { label: 'Cor 1' }), h('span', { class: 'hint' }, 'Cor 2'), swatches(b.color2 || '#6C78A0', setb('color2'), { label: 'Cor 2' }),
          (b.src === 'degrade' && b.use3) || (b.src === 'padrao' && b.pad === 'malha') ? [h('span', { class: 'hint' }, 'Cor 3'), swatches(b.color3 || '#ff7ad9', setb('color3'), { label: 'Cor 3' })] : null,
          b.src === 'padrao' ? sl('Tamanho do desenho', b.padSize ?? 0.3, 0, 1, 0.01, setb('padSize'), pct) : null, sl('Direção', b.ang || 0, 0, 360, 1, setb('ang'), (v) => v + '°'), b.src === 'padrao' ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { b.padSeed = 1 + Math.floor(Math.random() * 1e6); changed(); } }, '🎲 Variar') : null] : null),
      hasPhoto(b) ? sec('Girar, cortar e tirar o fundo', h('div', { class: 'ced-line wrap' }, ibtn('⌗ Cortar', 'Escolher a parte da foto que aparece (C)', false, () => tools.setTool('cortar'), 'wide'), ibtn('↻ 90°', 'Girar 90 graus', false, () => { b.rot90 = ((b.rot90 || 0) + 1) % 4; changed(true); }, 'wide'), ibtn('⇋ Espelhar', 'Espelhar na horizontal', b.flipH, () => { b.flipH = !b.flipH; changed(true); }, 'wide'), ibtn('⇅ Virar', 'De cabeça para baixo', b.flipV, () => { b.flipV = !b.flipV; changed(true); }, 'wide'),
        ibtn('⧉ Virar camada', 'A foto deixa de ser fundo e vira uma camada solta', false, () => tools.bgToLayer(), 'wide'), b.orig ? ibtn('↺ Voltar à original', 'Desfaz pinturas e retoques desta foto', false, async () => { Object.assign(b, b.orig); delete b.orig; commit(); await refresh(); panel(); }, 'wide') : null),
        sl('Endireitar', b.ang2 || 0, -45, 45, 0.5, setb('ang2'), (v) => v + '°'), cutBar()) : null,
      hasPhoto(b) ? sec('Enquadrar',
        sl('Aproximar', b.zoom || 1, 1, 4, 0.01, setb('zoom'), pct),
        sl('Esquerda ↔ direita', b.fx ?? 0.5, 0, 1, 0.01, setb('fx'), pct),
        sl('Alto ↔ baixo', b.fy ?? 0.5, 0, 1, 0.01, setb('fy'), pct),
        h('p', { class: 'hint' }, 'Ou arraste a imagem na prévia e use a roda do mouse para aproximar.')) : null,
      hasPhoto(b) ? sec('Ajustes da imagem',
        sl('Brilho', b.bright || 0, -0.6, 0.6, 0.01, setb('bright'), sgn),
        sl('Contraste', b.contrast || 0, -0.6, 0.8, 0.01, setb('contrast'), sgn),
        sl('Saturação', b.sat || 0, -1, 1, 0.01, setb('sat'), sgn),
        sl('Temperatura (fria ↔ quente)', b.warm || 0, -1, 1, 0.01, setb('warm'), sgn),
        sl('Desfoque', b.blur || 0, 0, 1, 0.01, setb('blur'), pct),
        sl('Vinheta (cantos escuros)', b.vignette || 0, 0, 0.9, 0.01, setb('vignette'), pct)) : null,
      ...(hasPhoto(b) ? [h('h4', { class: 'ced-big' }, 'Mais ajustes da foto'), ...adjBlock(b, base, ['bright', 'contrast', 'sat', 'warm'], 'b')] : []),
      sec('Véu de cor por cima',
        swatches(b.veilColor, setb('veilColor'), { label: 'Cor do véu' }),
        sl('Intensidade do véu', b.veil || 0, 0, 0.9, 0.01, setb('veil'), pct)),
      h('div', { class: 'ced-line' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => { const d = bgDef(); for (const key of ['bright', 'contrast', 'sat', 'warm', 'blur', 'vignette', 'veil', 'zoom', 'fx', 'fy']) b[key] = d[key]; commit(); req(); panel(); } }, '↺ Zerar ajustes da imagem'))];
  }
  const HOMES = [['modelos', 'Modelos'], ['elementos', 'Elementos'], ['camadas', 'Camadas'], ['arte', 'Arte e arquivo']];
  function homePanel() {
    const tab = HOMES.some(([v]) => v === memo.home) ? memo.home : 'modelos';
    return [h('div', { class: 'ced-homes', role: 'tablist' }, HOMES.map(([v, t]) => h('button', { type: 'button', role: 'tab', 'data-home': v, class: v === tab ? 'on' : '', 'aria-selected': String(v === tab), onclick: () => { memo.home = v; panel(); } }, t))), ...(tab === 'elementos' ? elementsPanel() : tab === 'camadas' ? layersPanel() : tab === 'arte' ? artPanel() : modelsPanel())];
  }
  function elementsPanel() {
    const box = h('div', { class: 'ced-recent' });
    (memo.recent ||= env.listImages()).then((list) => box.replaceChildren(...list.map((m) => { const url = URL.createObjectURL(m.blob); return h('button', { type: 'button', class: 'ced-thumb', title: 'Pôr ' + m.name, onclick: () => addImage(m.id, { name: m.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 24) }) }, h('img', { src: url, alt: m.name, onload: () => setTimeout(() => URL.revokeObjectURL(url), 1000) })); }))).catch(() => {});
    return [sec('Imagens em camadas', h('button', { class: 'btn primary ced-up', type: 'button', onclick: () => pickLayer.click() }, '＋ Pôr imagens por cima (foto, logo, PNG)'), box),
      sec('Lugar para foto', h('div', { class: 'ced-line wrap' }, [['retangulo', '▭ Retangular', 0.6, 0.42], ['quadrado', '◻ Quadrada', 0.5, 0.5], ['circulo', '◯ Redonda', 0.5, 0.5], ['coracao', '♥ Coração', 0.5, 0.5], ['estrela', '★ Estrela', 0.5, 0.5], ['hexagono', '⬢ Hexágono', 0.5, 0.45]].map(([v, t, w, hh]) => ibtn(t, 'Moldura que recebe uma foto', false, () => addShape({ name: 'Foto', shape: v, w, h: hh, color: '#8aa0b8', fillMode: 'imagem', photo: true, opacity: 1 }), 'wide')))),
      sec('Formas', h('div', { class: 'vfxgrid small' }, Object.entries(SHAPES).filter(([, x]) => !x.hidden).map(([v, x]) => h('button', { type: 'button', class: 'vfxtile', 'data-shape': v, onclick: () => { const wide = ['retangulo', 'fita', 'linha', 'seta', 'onda', 'sublinhado', 'diagonal', 'circuloMao', 'marcaTexto', 'faixa', 'etiqueta', 'setaDupla', 'setaMao'].includes(v); addShape({ name: x.name, shape: v, w: wide ? 0.6 : 0.4, h: wide ? 0.2 : 0.4, color: v === 'certo' ? '#2dc653' : ['errado', 'circuloMao', 'setaMao', 'sublinhado', 'setaCurva', 'play'].includes(v) ? '#e63946' : v === 'selo' ? '#ffd60a' : '#ffffff', opacity: 1 }); } }, h('span', {}, x.icon), h('small', {}, x.name))))),
      sec('Figurinhas', h('div', { class: 'ced-emoji' }, EMOJI.map((e) => h('button', { type: 'button', title: 'Pôr ' + e, onclick: () => { const it = textDef({ name: 'Figurinha ' + e, text: e, font: 'sans', italic: false, size: 1.8, color: '#ffffff' }); doc.items.push(it); pick1(it.id); commit(); refresh(); panel(); } }, e))), h('p', { class: 'hint' }, 'O desenho das figurinhas é o do seu aparelho.'))];
  }
  function layersPanel() {
    const list = h('div', { class: 'ced-lays' }), rev = [...doc.items].reverse();
    const row = (it) => { const r = h('div', { class: 'ced-lay' + (selAll().includes(it) ? ' on' : '') + (it.hidden ? ' off' : ''), 'data-id': it.id },
      h('button', { type: 'button', class: 'ced-grip', title: 'Arraste para mudar a ordem', 'aria-label': 'Arrastar ' + it.name }, '⠿'), h('span', { class: 'ic' }, it.type === 'texto' ? 'T' : it.type === 'imagem' ? (it.paint ? '🖌' : '🖼') : '▭'),
      h('button', { type: 'button', class: 'nm', title: 'Escolher (Shift soma)', onclick: (e) => { if (e.shiftKey) { const ids = selAll().map((x) => x.id), n = ids.includes(it.id) ? ids.filter((x) => x !== it.id) : [...ids, it.id]; memo.sel = n[0] || null; memo.multi = n.slice(1); if (n.length < 2 && !n.length) pick1(null); } else pick1(it.id); req(); panel(); } }, (it.gid ? '⛓ ' : '') + (it.type === 'texto' ? textOf(it, bindText).trim().split('\n')[0].slice(0, 26) || it.name : it.name)),
      ibtn('▲', 'Para a frente', false, () => { move(it, 1); }), ibtn('▼', 'Para trás', false, () => { move(it, -1); }), ibtn(it.lock ? '🔒' : '🔓', it.lock ? 'Destravar' : 'Travar', it.lock, () => { it.lock = !it.lock; commit(); req(); panel(); }), ibtn(it.hidden ? '◌' : '👁', it.hidden ? 'Mostrar' : 'Esconder', false, () => { it.hidden = !it.hidden; commit(); req(); panel(); }));
      const grip = r.firstChild; grip.addEventListener('pointerdown', (e) => { e.preventDefault(); grip.setPointerCapture(e.pointerId); r.classList.add('drag'); const mv = (v) => { const o = [...list.children].find((x) => { const b = x.getBoundingClientRect(); return x !== r && v.clientY > b.top && v.clientY < b.bottom; }); if (o) { const b = o.getBoundingClientRect(); v.clientY < b.top + b.height / 2 ? o.before(r) : o.after(r); } }; const upf = () => { grip.removeEventListener('pointermove', mv); const ord = [...list.children].map((x) => x.dataset.id).reverse(); doc.items.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)); commit(); req(); panel(); }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', upf, { once: true }); });
      return r; };
    list.append(...rev.map(row));
    return [sec('Camadas (a de cima fica na frente)', doc.items.length ? list : h('p', { class: 'hint' }, 'Ainda não há camadas. Use Camada, Texto, Forma ou Elementos.'), h('div', { class: 'ced-lay bg' }, h('span', { class: 'ic' }, '🖼'), h('button', { type: 'button', class: 'nm', onclick: () => { pick1('bg'); req(); panel(); } }, 'Fundo'))),
      h('div', { class: 'ced-line wrap' }, ibtn('Escolher tudo', 'Ctrl+A', false, () => { selectAll(); }, 'wide'), ibtn('⛓ Agrupar', 'Ctrl+G', false, group, 'wide'))];
  }
  const selectAll = () => { const l = doc.items.filter((x) => !x.lock && !x.hidden); if (!l.length) return; memo.sel = l[0].id; memo.multi = l.slice(1).map((x) => x.id); req(); panel(); };
  function artPanel() {
    const scales = [['0.5', 'Metade'], ['1', 'Normal'], ['2', 'Dobro']].filter(([v]) => Math.max(W, H) * v <= 8000), cur = String(doc.scale || 1);
    return [sec('Arquivo', h('div', { class: 'ced-line wrap' }, scales.map(([v, t]) => ibtn(`${t} (${Math.round(W * v)}×${Math.round(H * v)})`, 'Tamanho do arquivo baixado', cur === v, () => { doc.scale = +v; commit(); panel(); }, 'wide'))),
      sl('Qualidade do JPG e do WebP', doc.q ?? 0.94, 0.4, 1, 0.01, (v) => { doc.q = v; }, pct), h('div', { class: 'ced-line wrap' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => env.toVideo(doc, base, 'fundo') }, '🎬 Usar como fundo do vídeo'), h('button', { type: 'button', class: 'btn ghost', onclick: () => env.toVideo(doc, base, 'camada') }, '🎬 Pôr por cima do vídeo'))),
    h('h4', { class: 'ced-big' }, 'Ajustes da arte inteira'), h('p', { class: 'hint' }, 'Valem para tudo: fundo, fotos, textos e formas juntos.'), ...adjBlock(doc, cv, [], 'a'),
    h('details', { class: 'ced-sec ced-det' }, h('summary', {}, h('h4', {}, art ? `Tamanho da arte: ${W}×${H}` : 'Fazer esta capa em outro tamanho')), art ? h('p', { class: 'hint' }, 'Os elementos se ajustam ao formato novo. Para ficar com os dois, faça uma cópia.') : null,
      art ? h('label', { class: 'tgl' }, h('input', { type: 'checkbox', checked: memo.copySize !== false, onchange: (e) => { memo.copySize = e.target.checked; } }), h('span', { class: 'sw' }), h('span', {}, 'Fazer uma cópia no tamanho novo')) : null,
      sizePicker(h, (n, a, b) => { if (!art || memo.copySize !== false) env.copyArt(doc, n, a, b); else { resizeArt(doc, a, b); tools.reset(); commit(); resized(); refresh(); panel(); } }, { cur: doc, label: 'Usar este tamanho' }))];
  }
  function modelsPanel() {
    const grid = h('div', { class: 'ced-tpls' });
    const grid2 = h('div', { class: 'ced-tpls' }), mh = clamp(Math.round(256 * H / W), 90, 380);
    for (const t of [...TEMPLATES.filter((x) => (art ? x.v === 'limpa' : !x.only || x.only === kind)), ...ART_TEMPLATES]) {
      const gen = ART_TEMPLATES.includes(t), mini = h('canvas', { width: gen || art ? Math.round(mh * W / H) : 256, height: gen || art ? mh : 144 });
      (gen ? grid2 : grid).append(h('button', { type: 'button', class: 'ced-tpl' + (doc.tpl === t.v ? ' on' : ''), title: t.d, onclick: () => applyTemplate(t.v) }, mini, h('b', {}, t.t), h('small', {}, t.d)));
      miniJobs.push(() => {
        const mg = mini.getContext('2d');
        if (gen) { try { const am = artOf(t.v, art ? doc : kind), d2 = { ...doc, adj: null, items: am.items, bg: !hasPhoto(doc.bg) || !base ? bgDef(am.bg || {}) : doc.bg }; if (d2.bg === doc.bg) mg.drawImage(bgc, 0, 0, mini.width, mini.height); else drawBg(mg, d2, null, mini.width / W); drawItems(mg, d2, { sc: mini.width / W, bindText }); } catch (e) { console.warn('modelo', t.v, e); } return; }
        mg.drawImage(bgc, 0, 0, mini.width, mini.height);
        try { drawItems(mg, { ...doc, items: templateItems(t.v, tplCtx()) }, { sc: mini.width / W, bindText }); } catch { /* prévia pequena é só enfeite */ }
      });
    }
    req();
    const vts = env.videoTexts?.() || [];
    const saved = h('div', { class: 'ced-saved' });
    env.listSaved?.(kind).then((list) => {
      saved.replaceChildren(...(list.length ? list.map((m) => {
        const url = URL.createObjectURL(m.blob);
        return h('div', { class: 'ced-savedit' }, h('img', { src: url, alt: m.name, onload: () => setTimeout(() => URL.revokeObjectURL(url), 1000) }),
          h('small', {}, m.name), h('button', { type: 'button', class: 'ced-ib', title: 'Baixar de novo este arquivo', 'aria-label': 'Baixar de novo ' + m.name, onclick: () => env.redownload(m) }, '⬇'));
      }) : [h('p', { class: 'hint' }, art ? 'Nada baixado ainda. Use "⬇ Baixar imagem" lá em cima.' : 'Nenhuma capa baixada ainda. Use "⬇ Baixar capa" lá em cima.')]));
    }).catch(() => {});
    return [
      vts.length ? sec('Textos que você fez no Vídeo',
        h('p', { class: 'hint' }, 'Traz o texto com a mesma letra, cor, transparência e efeitos, no mesmo lugar da tela.'),
        h('div', { class: 'ced-vtexts' }, vts.map((l) => h('button', { type: 'button', class: 'ced-vtext', title: 'Pôr este texto na capa', onclick: () => {
          const n = fromVideoLayer(l, String(l.text || 'Texto').split('\n')[0].slice(0, 24));
          doc.items.push(n); pick1(n.id); commit(); refresh(); panel();
          env.toast('Texto do vídeo na capa. Pode ajustar à vontade: o do vídeo não muda.');
        } }, h('span', { style: `font-family:${env.fontCss(l.font)};${l.italic ? 'font-style:italic;' : ''}${l.bold ? 'font-weight:700;' : ''}` }, (l.upper ? String(l.text).toUpperCase() : String(l.text)).split('\n')[0].slice(0, 28) || 'Texto'), h('small', {}, '＋ Pôr na capa'))))) : null,
      sec('Modelos', h('p', { class: 'hint' }, 'Um ponto de partida: troca só os textos e formas (a imagem fica). Depois tudo continua editável.'), grid),
      sec('Modelos para outros segmentos', h('p', { class: 'hint' }, 'Vendas, eventos, música, jogos, comida, convites… Onde aparece um quadro colorido, toque nele e ponha a sua foto.'), grid2),
      sec(art ? 'Versões que você já baixou' : 'Capas que você já baixou', saved),
      sec('Como editar', h('ul', { class: 'ced-tips' },
        h('li', {}, art ? 'Tudo o que você muda fica guardado sozinho no projeto. "⬇ Baixar imagem" gera o arquivo (vai para a pasta Downloads).' : 'Tudo o que você muda fica guardado sozinho no projeto. "⬇ Baixar capa" gera o arquivo para subir no YouTube (vai para a pasta Downloads).'),
        h('li', {}, 'Clique num texto, forma ou na imagem para ver os ajustes dela aqui.'),
        h('li', {}, 'Arraste para mover; puxe os cantos para o tamanho e a bolinha de cima para girar.'),
        h('li', {}, 'Dois cliques num texto para escrever. Delete apaga, Ctrl+Z desfaz, Ctrl+D duplica, setas movem.')))];
  }

  const tools = createTools(E);

  // ---------------- texto logo abaixo da prévia
  const textBar = h('div', { class: 'ced-textbar' });
  function textInput(it, solo) {
    const multi = String(it.text || '').includes('\n');
    const inp = h(multi ? 'textarea' : 'input', { type: multi ? null : 'text', rows: multi ? 2 : null, value: textOf(it, bindText), placeholder: it.bind ? bindText(it.bind) : 'Escreva aqui', 'data-id': it.id, 'aria-label': 'Texto: ' + it.name,
      onfocus: () => { if (memo.sel !== it.id && !solo) { pick1(it.id); req(); panel(true); } },
      onkeydown: (e) => { if (e.key === 'Enter' && !multi) { e.preventDefault(); e.target.blur(); } },
      oninput: (e) => { const v = e.target.value; it.text = it.bind && v.trim() === bindText(it.bind) ? '' : v; changed(); renderLayers(); } });
    return h('label', { class: 'ced-tin' + (solo ? ' solo' : '') }, h('span', {}, 'T ' + it.name), inp,
      solo ? h('span', { class: 'ced-szb' },
        ibtn('A−', 'Letra menor', false, () => { it.size = Math.max(0.05, it.size / 1.08); changed(); }),
        ibtn('A+', 'Letra maior', false, () => { it.size = Math.min(12, it.size * 1.08); changed(); })) : null);
  }
  function renderTextBar() {
    const it = selItem();
    const texts = it?.type === 'texto' ? [it] : doc.items.filter((x) => x.type === 'texto' && !x.hidden);
    textBar.replaceChildren(...(texts.length ? texts.slice(0, 4).map((x) => textInput(x, x === it)) : [h('p', { class: 'hint' }, art ? 'Sem texto na arte. Use "T Texto" para escrever.' : 'Sem texto na capa. Use "T Texto" para escrever.')]));
  }
  function syncInputs() {
    for (const inp of textBar.querySelectorAll('[data-id]')) {
      const it = doc.items.find((x) => x.id === inp.dataset.id);
      if (it && document.activeElement !== inp) inp.value = textOf(it, bindText);
    }
    clearTimeout(memo.pT); if (memo.sel === 'bg' || selItem()) memo.pT = setTimeout(() => panel(true), 160);
  }

  // ---------------- camadas
  const layers = h('div', { class: 'ced-layers', role: 'listbox', 'aria-label': 'Peças da capa' });
  function renderLayers() {
    const chip = (id, ic, t, hidden) => h('button', { type: 'button', role: 'option', class: 'ced-layer' + (memo.sel === id ? ' on' : '') + (hidden ? ' off' : ''), 'aria-selected': String(memo.sel === id), title: t, onclick: () => { pick1(memo.sel === id && id !== 'bg' ? null : id); active = api; api.focused = true; req(); panel(); } }, h('span', {}, ic), h('span', { class: 'nm' }, t));
    layers.replaceChildren(chip('bg', '🖼', 'Imagem'),
      ...[...doc.items].reverse().map((it) => chip(it.id, it.type === 'texto' ? 'T' : it.type === 'imagem' ? (it.paint ? '🖌' : '🖼') : '▭', it.type === 'texto' ? (textOf(it, bindText).trim().split('\n')[0].slice(0, 22) || it.name) : it.name, it.hidden)),
      doc.items.length ? h('button', { type: 'button', class: 'ced-layer all', title: 'Ordem, travar e esconder camadas', onclick: () => { memo.home = 'camadas'; pick1(null); req(); panel(); } }, h('span', {}, '≣'), h('span', { class: 'nm' }, 'Camadas')) : '');
  }

  // ---------------- barra de cima
  const undoB = h('button', { type: 'button', class: 'ced-ib', title: 'Desfazer (Ctrl+Z)', 'aria-label': 'Desfazer', onclick: undo }, '↶');
  const redoB = h('button', { type: 'button', class: 'ced-ib', title: 'Refazer (Ctrl+Shift+Z)', 'aria-label': 'Refazer', onclick: redo }, '↷');
  const guideB = h('button', { type: 'button', class: 'ced-ib wide' + (doc.guides ? ' on' : ''), 'aria-pressed': String(!!doc.guides), title: kind === 'video' ? 'Margem e terços (não vão no arquivo)' : 'Área que aparece em todos os aparelhos (não vai no arquivo)', onclick: () => { doc.guides = !doc.guides; guideB.classList.toggle('on', doc.guides); guideB.setAttribute('aria-pressed', String(doc.guides)); env.persist(); req(); } }, '▦ Guias');
  const status = h('span', { class: 'ced-status', title: 'O que você faz na capa fica guardado no projeto sozinho (também no celular, se a sincronização estiver ligada)' }, '✓ Guardado no projeto');
  function updTop(pending) { undoB.disabled = !hist.past.length && !cT; redoB.disabled = !hist.fut.length; status.textContent = pending ? '… guardando' : '✓ Guardado no projeto'; status.classList.toggle('busy', !!pending); }
  const fmtSel = h('select', { class: 'ced-fmt', 'aria-label': 'Formato do arquivo', title: 'JPG: menor, o YouTube aceita. PNG: sem perda e com fundo transparente. WebP: pequeno e transparente. PDF: para imprimir.', onchange: (e) => { doc.fmt = e.target.value; env.persist(); } },
    [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['pdf', 'PDF']].map(([v, t]) => h('option', { value: v, selected: (doc.fmt || 'jpg') === v }, t)));
  const saveB = h('button', { type: 'button', class: 'btn primary ced-save', title: art ? 'Gera o arquivo e baixa no aparelho' : 'Gera o arquivo da capa no tamanho certo para o YouTube e baixa no aparelho', onclick: async () => {
    if (cT) commit(); await ensureBase();
    saveB.disabled = true;
    try { await env.save(doc, base); if (!memo.sel) panel(); } finally { saveB.disabled = false; }
  } }, art ? '⬇ Baixar imagem' : kind === 'video' ? '⬇ Baixar capa' : '⬇ Baixar capa do canal');
  const zoomB = h('button', { type: 'button', class: 'ced-ib', title: 'Voltar a ver a arte inteira (0)', 'aria-label': 'Zoom', onclick: () => setZoom(1) }, '100%');
  const zoomBox = h('div', { class: 'ced-zoom' }, h('button', { type: 'button', class: 'ced-ib', title: 'Afastar (−)', 'aria-label': 'Afastar', onclick: () => setZoom(memo.zoom / 1.4) }, '−'), zoomB, h('button', { type: 'button', class: 'ced-ib', title: 'Aproximar (+)', 'aria-label': 'Aproximar', onclick: () => setZoom(memo.zoom * 1.4) }, '＋'));
  let sizeTag = null;
  const seg = h('div', { class: 'ced-seg', role: 'tablist' }, [['video', '🎬 Vídeo', '1280×720'], ['canal', '🏞 Canal', '2560×1440']].map(([v, t, s]) => h('button', { type: 'button', role: 'tab', class: kind === v ? 'on' : '', 'aria-selected': String(kind === v), title: v === 'video' ? 'Capa do vídeo (thumbnail)' : 'Capa do canal (banner)', onclick: () => { if (kind !== v) env.setKind(v); } }, t, h('small', {}, s))),
    h('button', { type: 'button', role: 'tab', class: art ? 'on' : '', 'data-arts': '1', 'aria-selected': String(art), title: 'Criar uma imagem em qualquer tamanho ou abrir outra arte', onclick: () => openArts() }, art ? '🎨 ' + doc.name.slice(0, 16) : '🎨 Outra arte', sizeTag = h('small', {}, art ? `${W}×${H}` : 'qualquer tamanho')));
  const openArts = () => artsWindow({ h, arts: () => artsOf(env.c), onNew: (n, a, b, bg) => env.newArt(n, a, b, bg), onOpen: (d) => env.setKind(d.kind), onDelete: (d) => env.delArt(d), onDup: (d) => env.dupArt(d), onRename: (d, n) => { d.name = n; env.persist(); },
    thumb: async (d, c) => { const s = Math.min(220 / d.W, 150 / d.H); c.width = d.W * s; c.height = d.H * s; await env.loadFills(d.items); const r = hasPhoto(d.bg) ? await env.getBase(d.bg, d.kind).catch(() => null) : null, q = c.getContext('2d', { willReadFrequently: true }); drawBg(q, d, r?.img, s, 400); drawItems(q, d, { sc: s, bindText, cap: 400 }); } });
  const top = h('div', { class: 'ced-top' }, seg,
    h('div', { class: 'ced-tools' },
      h('button', { type: 'button', class: 'ced-tool', onclick: () => pick.click(), title: art ? 'Imagem de fundo' : 'Enviar uma imagem para a capa' }, h('span', {}, '⬆'), 'Imagem'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => pickLayer.click(), title: 'Pôr outra imagem por cima (foto, logo, PNG transparente)' }, h('span', {}, '＋'), 'Camada'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => addText(), title: 'Pôr um texto novo' }, h('span', {}, 'T'), 'Texto'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => addShape(), title: 'Pôr uma forma (papel, faixa, selo)' }, h('span', {}, '▭'), 'Forma'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => { memo.home = 'elementos'; pick1(null); req(); panel(); }, title: 'Formas, figurinhas e lugares para foto' }, h('span', {}, '★'), 'Elementos'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => { memo.home = 'modelos'; pick1(null); req(); panel(); }, title: 'Modelos, textos do vídeo e capas já baixadas' }, h('span', {}, '✨'), 'Modelos')),
    h('div', { class: 'ced-acts' }, undoB, redoB, zoomBox, guideB, status, fmtSel, saveB));

  // ---------------- painel
  const insp = h('div', { 'aria-live': 'polite' }), side = h('aside', { class: 'ced-insp' }, tools.strip, insp); // opções da ferramenta em cima, ajustes da peça embaixo
  E.onTool = () => { side.scrollTop = 0; };
  function panel(keepText = false) {
    const it = selItem(), many = it && memo.multi.length;
    const head = many ? `⛶  ${selAll().length} elementos` : it ? (it.type === 'texto' ? 'T  ' : it.type === 'imagem' ? '🖼  ' : '▭  ') + it.name : memo.sel === 'bg' ? '🖼  Imagem' : art ? '🎨  ' + doc.name : '✨  Capa';
    const y = side.scrollTop;
    insp.replaceChildren(h('div', { class: 'ced-head' }, h('b', {}, head),
      memo.sel ? h('button', { type: 'button', class: 'ced-ib', title: 'Fechar (Esc)', 'aria-label': 'Tirar a seleção', onclick: () => { pick1(null); req(); panel(); } }, '✕') : null),
    ...(many ? multiPanel() : it ? itemPanel(it) : memo.sel === 'bg' ? bgPanel() : homePanel()).filter(Boolean));
    side.scrollTop = memo.lastSel === memo.sel ? y : 0; memo.lastSel = memo.sel;
    if (!keepText || !textBar.contains(document.activeElement)) renderTextBar();
    renderLayers(); updTop(!!cT); tools.strip_();
  }

  // ---------------- teclado
  const api = { root: null, focused: false, useFile, pasteItems: () => { if (!clip?.length) return false; place(clip); return true; }, openArts: () => openArts(), go: (tool, home) => { if (tool) tools.setTool(tool); if (home) { memo.home = home; pick1(null); req(); } panel(); active = api; api.focused = true; }, refresh: () => { req(); syncInputs(); renderLayers(); } };
  api.key = (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !['range', 'checkbox', 'color'].includes(e.target.type);
    const mod = e.ctrlKey || e.metaKey, kz = e.key.toLowerCase();
    if (mod && (kz === 'z' || kz === 'y') && !typing) { e.preventDefault(); e.stopPropagation(); (kz === 'y' || e.shiftKey) ? redo() : undo(); return; }
    if (typing || document.querySelector('.modal')) return;
    const eat = () => { e.preventDefault(); e.stopPropagation(); };
    if (tools.key(e)) { eat(); return; }
    if (mod && kz === 'a') { eat(); selectAll(); return; }
    if (mod && (kz === 'c' || kz === 'x') && selItem()) { eat(); clip = JSON.parse(JSON.stringify(selAll())); if (kz === 'x') del(selItem()); else env.toast('Copiado. Ctrl+V cola aqui ou em outra arte.'); return; }
    if (mod && kz === 'g') { eat(); group(); return; }
    if (!mod && (e.key === '+' || e.key === '=')) { eat(); setZoom(memo.zoom * 1.4); return; }
    if (!mod && e.key === '-') { eat(); setZoom(memo.zoom / 1.4); return; }
    if (!mod && e.key === '0') { eat(); setZoom(1); return; }
    const it = selItem();
    if (e.key === 'Escape' && memo.sel) { e.stopPropagation(); pick1(null); req(); panel(); return; }
    if (!it) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); del(it); return; }
    if (mod && kz === 'd') { e.preventDefault(); e.stopPropagation(); dup(it); return; }
    const st = (e.shiftKey ? 10 : 1) * k;
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    if (mv) { e.preventDefault(); e.stopPropagation(); for (const x of moving()) { x.x += mv[0] / W; x.y += mv[1] / H; } changed(); }
    if (e.key === 'Enter' && it.type === 'texto') { e.preventDefault(); focusText(); }
  };

  const root = h('div', { class: 'ced', 'data-kind': kind },
    top,
    h('div', { class: 'ced-body' }, h('div', { class: 'ced-main' }, h('div', { class: 'ced-work' }, tools.rail, stage), textBar, layers), side),
    pick, pickLayer);
  root.addEventListener('pointerdown', () => { active = api; api.focused = true; });
  api.root = root;
  active = api;
  panel();
  refresh();
  return api;
}
