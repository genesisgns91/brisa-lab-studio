// Brisa Lab Studio — v1.96: tela do editor de capa.
// Prévia grande no centro (clicar, arrastar, puxar as alças), barra de ferramentas em cima,
// texto da capa logo abaixo da prévia e um painel ao lado que mostra só os ajustes da peça escolhida.
import * as CN from './canal.js';
import { CAPA_SIZES, TEMPLATES, templateItems, textDef, shapeDef, bgDef, layout, drawBg, drawItems, drawGuides, textOf, fontList } from './capa-editor.js';

const C = CN.CORES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SWATCHES = [['#FFFFFF', 'Branco'], [C.papel, 'Papel'], [C.nevoa, 'Névoa'], ['#D9B48A', 'Areia'], ['#A9C6C4', 'Verde-água'], ['#6C78A0', 'Crepúsculo'],
  [C.sepia, 'Sépia'], [C.nanquim, 'Nanquim'], ['#2E3548', 'Noite'], ['#000000', 'Preto'], [C.moletom, 'Vermelho do moletom']];
const BG_SRCS = [['arquivo', 'Imagem enviada'], ['video', 'Momento do vídeo'], ['fundo', 'Pintura do fundo'], ['cor', 'Cor lisa']];
const SHAPES = [['rect', 'Retângulo'], ['pill', 'Pílula'], ['ellipse', 'Elipse'], ['band', 'Faixa suave']];
const MEMO = {}; // histórico e seleção por tipo de capa (o cartão é recriado a cada renderExport)
let active = null; // editor que recebe o teclado e o colar

// teclado e colar: só quando a pessoa está mexendo na capa (último clique dentro do editor)
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { if (active && !active.root.contains(e.target)) active.focused = false; }, true);
  document.addEventListener('keydown', (e) => { if (active?.focused && active.root.isConnected) active.key(e); }, true);
  document.addEventListener('paste', (e) => {
    if (!active?.focused || !active.root.isConnected) return;
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); active.useFile(f); }
  });
}

/**
 * env = { ui: { h, slider, select, toggle }, doc, c, pub, bindText(bind), getBase(bg, kind) → { img, msg },
 *   storeImage(file) → id, listImages() → [{ id, name, blob }], save(doc, base), persist(), setKind(k), toast, toastAct, fontsReady }
 */
export function capaEditor(env) {
  const { h, slider, select } = env.ui;
  const doc = env.doc, kind = doc.kind, { W, H } = CAPA_SIZES[kind];
  const ds = kind === 'canal' ? 0.5 : 1; // a capa do canal é grande: a prévia desenha na metade
  const k = W / 1280;
  const memo = (MEMO[kind] ||= {});
  if (memo.doc !== doc) Object.assign(memo, { doc, sel: null, hist: { past: [], fut: [], last: JSON.stringify(doc) }, baseVer: 0 });
  const hist = memo.hist;
  const bindText = env.bindText;
  const selItem = () => doc.items.find((x) => x.id === memo.sel) || null;

  // ---------------- prévia
  const cv = h('canvas', { width: Math.round(W * ds), height: Math.round(H * ds), class: 'ced-cv', 'aria-label': 'Prévia da capa: clique numa peça para editar, arraste para mover' });
  const g = cv.getContext('2d');
  const bgc = document.createElement('canvas'); bgc.width = cv.width; bgc.height = cv.height;
  const bgg = bgc.getContext('2d', { willReadFrequently: true });
  const empty = h('div', { class: 'ced-empty' });
  const stage = h('div', { class: 'ced-stage' }, cv, empty);
  let base = null, baseKey = null, bgKey = '', L = new Map(), snapLines = [], hover = null, raf = 0;

  async function ensureBase() {
    const b = doc.bg;
    const key = [b.src, b.src === 'arquivo' ? b.mediaId : '', b.src === 'video' ? b.t : '', memo.baseVer].join('|');
    if (key === baseKey) return;
    baseKey = key;
    empty.replaceChildren(); stage.classList.add('loading');
    const r = await env.getBase(b, kind).catch(() => ({ img: null, msg: 'Não consegui abrir a imagem.' }));
    if (key !== baseKey) return;
    stage.classList.remove('loading');
    base = r.img || null; bgKey = '';
    if (!base && b.src !== 'cor') empty.replaceChildren(h('div', {}, h('b', {}, '🖼 ' + (r.msg || 'Sem imagem')),
      h('p', {}, 'Arraste uma imagem para cá, cole com Ctrl+V ou'), h('button', { class: 'btn primary', type: 'button', onclick: () => pick.click() }, '⬆ Enviar imagem')));
  }
  function paint() {
    raf = 0;
    const bk = JSON.stringify(doc.bg) + '|' + baseKey;
    if (bk !== bgKey) { bgg.setTransform(1, 0, 0, 1, 0, 0); bgg.clearRect(0, 0, bgc.width, bgc.height); drawBg(bgg, doc, base, ds); bgKey = bk; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bgc, 0, 0);
    L = drawItems(g, doc, { sc: ds, bindText });
    overlay();
    if (base || doc.bg.src === 'cor') for (const job of miniJobs.splice(0)) job(); // miniaturas dos modelos com a imagem já pronta
  }
  const miniJobs = [];
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  async function refresh() { await env.fontsReady; await ensureBase(); req(); }
  const cssK = () => cv.width / Math.max(1, cv.clientWidth); // px do canvas por px da tela
  function boxOf(id) { const b = L.get(id); return b && { x: b.hx, y: b.hy, w: b.hw, h: b.hh }; }
  function handles(it) {
    const b = boxOf(it.id); if (!b) return [];
    const pts = [['nw', b.x, b.y], ['ne', b.x + b.w, b.y], ['sw', b.x, b.y + b.h], ['se', b.x + b.w, b.y + b.h]];
    if (it.type === 'shape' || (it.lines || 1) > 1) pts.push(['w', b.x, b.y + b.h / 2], ['e', b.x + b.w, b.y + b.h / 2]);
    if (it.type === 'shape') pts.push(['n', b.x + b.w / 2, b.y], ['s', b.x + b.w / 2, b.y + b.h]);
    return pts;
  }
  function overlay() {
    const s = ds, ck = cssK();
    if (doc.guides) drawGuides(g, doc, ds);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.lineWidth = 1.5 * ck;
    if (hover && hover !== memo.sel) { const b = boxOf(hover); if (b) { g.strokeStyle = 'rgba(143,211,199,0.7)'; g.setLineDash([]); g.strokeRect(b.x * s, b.y * s, b.w * s, b.h * s); } }
    const it = selItem();
    if (it) {
      const b = boxOf(it.id);
      if (b) {
        g.strokeStyle = '#8fd3c7'; g.setLineDash([6 * ck, 4 * ck]); g.strokeRect(b.x * s, b.y * s, b.w * s, b.h * s); g.setLineDash([]);
        const r = 6 * ck;
        for (const [, x, y] of handles(it)) { g.fillStyle = '#fff'; g.strokeStyle = '#2a8f80'; g.beginPath(); g.rect(x * s - r, y * s - r, 2 * r, 2 * r); g.fill(); g.stroke(); }
      }
    } else if (memo.sel === 'bg') { g.strokeStyle = '#8fd3c7'; g.setLineDash([6 * ck, 4 * ck]); g.strokeRect(1, 1, cv.width - 2, cv.height - 2); g.setLineDash([]); }
    g.strokeStyle = '#ff5fa2'; g.lineWidth = 1.2 * ck;
    for (const ln of snapLines) { g.beginPath(); if (ln.x != null) { g.moveTo(ln.x * s, 0); g.lineTo(ln.x * s, cv.height); } else { g.moveTo(0, ln.y * s); g.lineTo(cv.width, ln.y * s); } g.stroke(); }
    g.restore();
  }

  // ---------------- histórico
  let cT = 0;
  function commit() {
    clearTimeout(cT); cT = 0;
    const s = JSON.stringify(doc);
    if (s === hist.last) return;
    hist.past.push(hist.last); if (hist.past.length > 80) hist.past.shift();
    hist.last = s; hist.fut = []; env.persist(); updTop();
  }
  const commitLater = () => { clearTimeout(cT); cT = setTimeout(commit, 400); };
  function restore(s) {
    const o = JSON.parse(s);
    for (const key of Object.keys(doc)) delete doc[key];
    Object.assign(doc, o); hist.last = s; env.persist();
    if (memo.sel && memo.sel !== 'bg' && !selItem()) memo.sel = null;
    refresh(); panel(); updTop();
  }
  function undo() { if (cT) commit(); if (!hist.past.length) return env.toast('Nada para desfazer'); hist.fut.push(hist.last); restore(hist.past.pop()); }
  function redo() { if (!hist.fut.length) return env.toast('Nada para refazer'); hist.past.push(hist.last); restore(hist.fut.pop()); }
  /** Mudança vinda de um controle: redesenha já e guarda no histórico quando a pessoa para de mexer. */
  const changed = (re = false) => { req(); commitLater(); if (re) panel(); };

  // ---------------- arrastar na prévia
  const posOf = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  function hitItem(p) {
    for (let i = doc.items.length - 1; i >= 0; i--) {
      const it = doc.items[i]; if (it.hidden) continue;
      const b = boxOf(it.id); if (!b) continue;
      const m = 4 / ds * cssK();
      if (p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m) return it;
    }
    return null;
  }
  function hitHandle(it, p) {
    const r = 11 * cssK() / ds;
    return handles(it).find(([, x, y]) => Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r)?.[0] || null;
  }
  function snapTargets(skip) {
    const S = CN.BANNER.safe, kb = W / CN.BANNER.W;
    const xs = kind === 'video' ? [64 * k, W / 2, W - 64 * k] : [S.x * kb, W / 2, (S.x + S.w) * kb];
    const ys = kind === 'video' ? [64 * k, H / 2, H - 64 * k] : [S.y * kb, H / 2, (S.y + S.h) * kb];
    for (const it of doc.items) { if (it.hidden || skip.has(it.id)) continue; const b = boxOf(it.id); if (!b) continue; xs.push(b.x, b.x + b.w / 2, b.x + b.w); ys.push(b.y, b.y + b.h / 2, b.y + b.h); }
    return { xs, ys };
  }
  function snap(b, dx, dy, skip) {
    const thr = 7 * cssK() / ds, { xs, ys } = snapTargets(skip);
    snapLines = [];
    let bx = null, by = null;
    for (const [off] of [[0], [b.w / 2], [b.w]]) for (const x of xs) { const d = x - (b.x + dx + off); if (Math.abs(d) < thr && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, x }; }
    for (const [off] of [[0], [b.h / 2], [b.h]]) for (const y of ys) { const d = y - (b.y + dy + off); if (Math.abs(d) < thr && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, y }; }
    if (bx) { dx += bx.d; snapLines.push({ x: bx.x }); }
    if (by) { dy += by.d; snapLines.push({ y: by.y }); }
    return [dx, dy];
  }
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    active = api; api.focused = true;
    if (document.activeElement?.blur && document.activeElement !== document.body) document.activeElement.blur(); // tira o foco do campo (o clique na prévia não muda o foco sozinho)
    const p = posOf(e);
    const cur = selItem();
    const hd = cur && hitHandle(cur, p);
    if (hd) drag = { mode: 'resize', hd, it: cur, p0: p, o0: JSON.parse(JSON.stringify(cur)), b0: boxOf(cur.id) };
    else {
      const it = hitItem(p);
      const prev = memo.sel;
      memo.sel = it ? it.id : 'bg';
      if (it) {
        const group = [it, ...(it.type === 'shape' && it.fit?.length ? it.fit.map((id) => doc.items.find((x) => x.id === id)).filter(Boolean) : [])];
        drag = { mode: 'move', it, p0: p, start: group.map((x) => [x, x.x, x.y]), b0: boxOf(it.id), skip: new Set(group.map((x) => x.id)) };
      } else drag = { mode: 'pan', p0: p, fx: doc.bg.fx ?? 0.5, fy: doc.bg.fy ?? 0.5 };
      if (prev !== memo.sel) panel();
    }
    cv.setPointerCapture(e.pointerId); e.preventDefault(); req();
  });
  cv.addEventListener('pointermove', (e) => {
    const p = posOf(e);
    if (!drag) {
      const it = hitItem(p), cur = selItem(), hd = cur && hitHandle(cur, p);
      cv.style.cursor = hd ? ({ nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', e: 'ew-resize', w: 'ew-resize', n: 'ns-resize', s: 'ns-resize' })[hd] : it ? 'move' : memo.sel === 'bg' ? 'grab' : 'default';
      const hv = it?.id || null; if (hv !== hover) { hover = hv; req(); }
      return;
    }
    let dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
    if (drag.mode === 'move') {
      if (!e.altKey) [dx, dy] = snap(drag.b0, dx, dy, drag.skip);
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      for (const [x, x0, y0] of drag.start) { x.x = x0 + dx; x.y = y0 + dy; }
    } else if (drag.mode === 'pan') {
      const b = doc.bg, iw = base?.naturalWidth || base?.width, ih = base?.naturalHeight || base?.height;
      if (iw && ih) {
        const s = Math.max(W / iw, H / ih) * Math.max(1, b.zoom || 1), dw = iw * s, dh = ih * s;
        if (dw > W + 1) b.fx = clamp(drag.fx - dx / (dw - W), 0, 1);
        if (dh > H + 1) b.fy = clamp(drag.fy - dy / (dh - H), 0, 1);
      }
    } else resize(drag, p, e.shiftKey);
    req();
  });
  const endDrag = () => { if (!drag) return; const had = drag.mode; drag = null; snapLines = []; commit(); req(); if (had === 'resize') panel(); else syncInputs(); };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('pointerleave', () => { if (hover) { hover = null; req(); } });
  cv.addEventListener('dblclick', (e) => { const it = hitItem(posOf(e)); if (it?.type === 'text') { memo.sel = it.id; panel(); setTimeout(() => { const i = textBar.querySelector('input'); i?.focus(); i?.select(); }, 0); } });
  cv.addEventListener('wheel', (e) => {
    if (memo.sel !== 'bg' || doc.bg.src === 'cor') return;
    e.preventDefault();
    doc.bg.zoom = clamp((doc.bg.zoom || 1) * Math.exp(-e.deltaY * 0.0015), 1, 4); changed(); syncInputs();
  }, { passive: false });
  function resize(d, p, keep) {
    const it = d.it, o = d.o0, b = d.b0, hd = d.hd;
    if (it.type === 'shape') {
      let { x, y, w, h: hh } = o;
      if (hd.includes('e')) w = Math.max(10, p.x - x);
      if (hd.includes('s')) hh = Math.max(10, p.y - y);
      if (hd.includes('w')) { const r = o.x + o.w; x = Math.min(r - 10, p.x); w = r - x; }
      if (hd.includes('n')) { const bt = o.y + o.h; y = Math.min(bt - 10, p.y); hh = bt - y; }
      if (keep && hd.length === 2) { const r = o.w / o.h; if (w / hh > r) hh = w / r; else w = hh * r; if (hd.includes('n')) y = o.y + o.h - hh; if (hd.includes('w')) x = o.x + o.w - w; }
      if (it.fit) { it.fit = null; env.toast('A forma agora fica solta do texto (pode ligar de novo no painel).'); }
      Object.assign(it, { x, y, w, h: hh });
      return;
    }
    // texto: os cantos mudam o tamanho da letra; os lados mudam a largura (quando quebra em linhas)
    if (hd === 'e' || hd === 'w') { it.w = Math.max(it.size, (hd === 'e' ? p.x - b.x : b.x + b.w - p.x)); return; }
    const ox = hd.includes('w') ? b.x + b.w : b.x, oy = hd.includes('n') ? b.y + b.h : b.y;
    const ratio = Math.max(Math.abs(p.x - ox) / Math.max(1, b.w), Math.abs(p.y - oy) / Math.max(1, b.h));
    it.size = clamp(Math.round(o.size * ratio), 6, Math.round(H * 0.9));
    if (o.w) it.w = o.w * it.size / o.size;
    it.x = o.x; it.y = o.y;
    const nb = layout({ ...doc, items: [it] }, bindText).get(it.id);
    const nx = hd.includes('w') ? nb.hx + nb.hw : nb.hx, ny = hd.includes('n') ? nb.hy + nb.hh : nb.hy;
    it.x += ox - nx; it.y += oy - ny;
  }

  // ---------------- soltar / enviar imagem
  const pick = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) useFile(f); } });
  async function useFile(f) {
    if (!f.type.startsWith('image/')) return env.toast('Isso não é uma imagem.');
    memo.recent = null;
    let id; try { id = await env.storeImage(f); } catch (err) { return env.toast('Não consegui guardar a imagem: ' + err.message); }
    Object.assign(doc.bg, { src: 'arquivo', mediaId: id, zoom: 1, fx: 0.5, fy: 0.5 });
    memo.sel = 'bg'; commit(); await refresh(); panel();
    env.toast('Imagem na capa. Arraste na prévia para enquadrar e use a roda do mouse para aproximar.');
  }
  stage.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items || [])].some((x) => x.kind === 'file')) { e.preventDefault(); stage.classList.add('drop'); } });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', (e) => { stage.classList.remove('drop'); const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); active = api; api.focused = true; useFile(f); } });

  // ---------------- peças
  function addText() {
    const it = textDef({ name: 'Texto ' + (doc.items.filter((x) => x.type === 'text').length + 1), text: 'Seu texto', font: 'fell', italic: true, size: Math.round(72 * k), align: 'center', x: W / 2, y: H / 2 - 42 * k });
    doc.items.push(it); memo.sel = it.id; commit(); req(); panel();
    setTimeout(() => { const i = textBar.querySelector('input'); i?.focus(); i?.select(); }, 30);
  }
  function addShape() {
    const it = shapeDef({ name: 'Forma ' + (doc.items.filter((x) => x.type === 'shape').length + 1), x: W * 0.3, y: H * 0.38, w: W * 0.4, h: H * 0.24, radius: 12 * k });
    const firstText = doc.items.findIndex((x) => x.type === 'text');
    doc.items.splice(firstText < 0 ? doc.items.length : firstText, 0, it); // atrás dos textos
    memo.sel = it.id; commit(); req(); panel();
  }
  function dup(it) {
    const n = JSON.parse(JSON.stringify(it)); n.id = 'i' + Math.random().toString(36).slice(2, 9); n.x += 24 * k; n.y += 24 * k; n.name = it.name + ' (cópia)';
    if (n.fit) n.fit = null;
    doc.items.splice(doc.items.indexOf(it) + 1, 0, n); memo.sel = n.id; commit(); req(); panel();
  }
  function del(it) {
    doc.items = doc.items.filter((x) => x !== it);
    for (const s of doc.items) if (s.fit) s.fit = s.fit.filter((id) => id !== it.id);
    memo.sel = null; commit(); req(); panel();
    env.toastAct(`"${it.name}" apagado.`, 'Desfazer', undo);
  }
  function move(it, dir) {
    const i = doc.items.indexOf(it), j = clamp(i + dir, 0, doc.items.length - 1);
    if (i === j) return; doc.items.splice(i, 1); doc.items.splice(j, 0, it); commit(); req(); panel();
  }
  function applyTemplate(v) {
    const keepBg = JSON.parse(JSON.stringify(doc.bg));
    const typed = {}; for (const it of doc.items) if (it.bind && String(it.text || '').trim()) typed[it.bind] ??= it.text;
    doc.items = templateItems(v, { c: env.c, pub: env.pub, kind, legacy: kind === 'video' ? env.c.thumb : env.c.banner });
    for (const it of doc.items) if (it.bind && typed[it.bind]) it.text = typed[it.bind]; // o que a pessoa escreveu continua
    doc.bg = keepBg; doc.tpl = v; memo.sel = null; commit(); req(); panel();
    env.toastAct('Modelo aplicado. Tudo continua editável.', 'Desfazer', undo);
  }

  // ---------------- controles
  const ctl = (label, ...kids) => h('div', { class: 'ced-row' }, h('span', { class: 'ced-lbl' }, label), h('div', { class: 'ced-ctl' }, ...kids));
  const sl = (label, val, min, max, step, onv, fmt) => { const el = slider(label, val, min, max, step, (v) => { onv(v); changed(); }, fmt); el.classList.add('ced-sl'); return el; };
  const pct = (v) => Math.round(v * 100) + '%';
  const sgn = (v) => (v > 0 ? '+' : '') + Math.round(v * 100);
  function swatches(cur, onPick, { auto = false, label = 'Cor' } = {}) {
    const wrap = h('div', { class: 'ced-sw', role: 'group', 'aria-label': label });
    const mark = (v) => { for (const b of wrap.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === v); };
    const pickIt = (v) => { onPick(v); mark(v); changed(); };
    if (auto) wrap.append(h('button', { type: 'button', class: 'auto', 'data-v': 'auto', title: 'Automática: clara no fundo escuro e escura no fundo claro', onclick: () => pickIt('auto') }, 'A'));
    for (const [v, t] of SWATCHES) wrap.append(h('button', { type: 'button', 'data-v': v, title: t, 'aria-label': t, style: `background:${v}`, onclick: () => pickIt(v) }));
    const inp = h('input', { type: 'color', value: cur && cur.startsWith('#') ? cur : '#ffffff', title: 'Outra cor', 'aria-label': 'Outra cor', oninput: (e) => { onPick(e.target.value); mark(''); changed(); } });
    wrap.append(h('label', { class: 'ced-more', title: 'Outra cor' }, inp));
    mark(cur);
    return wrap;
  }
  const ibtn = (txt, title, on, fn, cls = '') => h('button', { type: 'button', class: 'ced-ib' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), title, 'aria-label': title, 'aria-pressed': String(!!on), onclick: fn }, txt);
  const sec = (title, ...kids) => h('section', { class: 'ced-sec' }, h('h4', {}, title), ...kids);

  function textPanel(it) {
    const fonts = fontList();
    const bound = it.bind ? bindText(it.bind) : '';
    return [
      sec('Letra',
        h('div', { class: 'ced-line' },
          h('select', { class: 'ced-font', 'aria-label': 'Fonte', onchange: (e) => { it.font = e.target.value; changed(); } }, fonts.map((f) => h('option', { value: f.v, selected: f.v === it.font, style: `font-family:${f.css}` }, f.t)))),
        h('div', { class: 'ced-line' },
          ibtn('B', 'Negrito', it.weight >= 600, () => { it.weight = it.weight >= 600 ? 400 : 700; changed(true); }, 'b'),
          ibtn('I', 'Itálico', it.italic, () => { it.italic = !it.italic; changed(true); }, 'i'),
          ibtn('AA', 'Tudo em maiúsculas', it.upper, () => { it.upper = !it.upper; changed(true); }),
          h('span', { class: 'ced-gap' }),
          ...[['left', '⇤', 'Alinhar à esquerda'], ['center', '↔', 'Centralizar o texto'], ['right', '⇥', 'Alinhar à direita']].map(([v, t, ti]) => ibtn(t, ti, it.align === v, () => {
            const b = L.get(it.id); if (b) it.x = v === 'left' ? b.x : v === 'center' ? b.x + b.w / 2 : b.x + b.w;
            it.align = v; changed(true);
          }))),
        sl('Tamanho', it.size, 6, Math.round(H * 0.6), 1, (v) => { it.size = v; }, (v) => Math.round(v / k) + ' px'),
        sl('Espaço entre letras', it.spacing || 0, -0.05, 0.5, 0.01, (v) => { it.spacing = v; }, (v) => (v * 100).toFixed(0)),
        h('div', { class: 'ced-line' }, h('span', { class: 'ced-lbl' }, 'Linhas'),
          ...[1, 2, 3].map((n) => ibtn(n === 1 ? 'Uma' : 'Até ' + n, n === 1 ? 'Sempre em uma linha' : `Quebra em até ${n} linhas`, (it.lines || 1) === n, () => { it.lines = n; if (n > 1 && !(it.w > 0)) it.w = W * 0.6; changed(true); }, 'wide'))),
        (it.lines || 1) > 1 ? sl('Largura antes de quebrar', it.w || W * 0.6, it.size, W, 1, (v) => { it.w = v; }, (v) => Math.round(v / k) + ' px') : null),
      sec('Cor e transparência',
        swatches(it.color, (v) => { it.color = v; }, { auto: true, label: 'Cor das letras' }),
        sl('Transparência das letras', it.alpha ?? 1, 0.05, 1, 0.01, (v) => { it.alpha = v; }, pct)),
      sec('Efeitos',
        sl('Sombra', it.shadow || 0, 0, 1, 0.01, (v) => { it.shadow = v; }, pct),
        sl('Contorno', it.stroke || 0, 0, 1, 0.01, (v) => { it.stroke = v; }, pct),
        (it.stroke || 0) > 0 ? swatches(it.strokeColor, (v) => { it.strokeColor = v; }, { label: 'Cor do contorno' }) : null),
      sec('Papel atrás do texto',
        h('div', { class: 'ced-line' }, ibtn(it.box ? 'Ligado' : 'Desligado', 'Papel atrás deste texto', it.box, () => { it.box = !it.box; changed(true); }, 'wide')),
        it.box ? [
          swatches(it.boxColor, (v) => { it.boxColor = v; }, { label: 'Cor do papel' }),
          sl('Transparência do papel', it.boxAlpha ?? 0.94, 0, 1, 0.01, (v) => { it.boxAlpha = v; }, pct),
          sl('Folga em volta', it.boxPad ?? 0.35, 0.05, 1.2, 0.01, (v) => { it.boxPad = v; }, pct),
          sl('Cantos arredondados', it.boxRadius || 0, 0, 1, 0.01, (v) => { it.boxRadius = v; }, pct)] : null),
      it.bind ? h('p', { class: 'hint' }, `Ligado ao cartão 🐇 Canal: se apagar o texto, volta a ser "${bound}".`) : null,
      arrange(it)];
  }
  function shapePanel(it) {
    return [
      sec('Forma', h('div', { class: 'ced-line wrap' }, SHAPES.map(([v, t]) => ibtn(t, t, it.shape === v, () => { it.shape = v; changed(true); }, 'wide'))),
        it.shape === 'rect' ? sl('Cantos arredondados', it.radius || 0, 0, Math.round(H * 0.25), 1, (v) => { it.radius = v; }, (v) => Math.round(v / k) + ' px') : null,
        it.shape !== 'band' ? sl('Bordas suaves', it.soft || 0, 0, 1, 0.01, (v) => { it.soft = v; }, pct) : null),
      sec('Cor e transparência', swatches(it.color, (v) => { it.color = v; }, { label: 'Cor da forma' }),
        sl('Transparência', it.alpha ?? 1, 0, 1, 0.01, (v) => { it.alpha = v; }, pct)),
      sec('Acompanhar o texto',
        h('div', { class: 'ced-line' }, ibtn(it.fit?.length ? 'Ligado' : 'Desligado', 'A forma cresce e anda junto com os textos que ficam em cima dela', !!it.fit?.length, () => {
          if (it.fit?.length) it.fit = null;
          else {
            const ov = doc.items.filter((x) => x.type === 'text' && !x.hidden && (() => { const b = L.get(x.id); return b && b.x < it.x + it.w && b.x + b.w > it.x && b.y < it.y + it.h && b.y + b.h > it.y; })()).map((x) => x.id);
            if (!ov.length) return env.toast('Ponha a forma por baixo de um texto antes.');
            it.fit = ov;
          }
          changed(true);
        }, 'wide')),
        it.fit?.length ? [sl('Folga dos lados', it.padX ?? 22, 0, Math.round(120 * k), 1, (v) => { it.padX = v; }, (v) => Math.round(v / k) + ' px'),
          sl('Folga em cima e embaixo', it.padY ?? 14, 0, Math.round(120 * k), 1, (v) => { it.padY = v; }, (v) => Math.round(v / k) + ' px')] : null),
      arrange(it)];
  }
  function arrange(it) {
    const i = doc.items.indexOf(it);
    return sec('Posição e camada',
      h('div', { class: 'ced-line wrap' },
        ibtn('↔ Centro', 'Centralizar na largura da capa', false, () => { const b = L.get(it.id); if (b) { const d = W / 2 - (b.x + b.w / 2); it.x += d; if (it.fit) for (const id of it.fit) { const t = doc.items.find((x) => x.id === id); if (t) t.x += d; } } changed(); }, 'wide'),
        ibtn('↕ Meio', 'Centralizar na altura da capa', false, () => { const b = L.get(it.id); if (b) { const d = H / 2 - (b.y + b.h / 2); it.y += d; if (it.fit) for (const id of it.fit) { const t = doc.items.find((x) => x.id === id); if (t) t.y += d; } } changed(); }, 'wide'),
        ibtn('⬆ Frente', 'Trazer para a frente', false, () => move(it, 1), 'wide'), ibtn('⬇ Trás', 'Mandar para trás', false, () => move(it, -1), 'wide')),
      h('div', { class: 'ced-line wrap' },
        ibtn('⧉ Duplicar', 'Duplicar (Ctrl+D)', false, () => dup(it), 'wide'),
        ibtn(it.hidden ? '👁 Mostrar' : '🙈 Esconder', it.hidden ? 'Mostrar na capa' : 'Esconder da capa (sem apagar)', it.hidden, () => { it.hidden = !it.hidden; commit(); req(); panel(); }, 'wide'),
        ibtn('🗑 Apagar', 'Apagar (Delete)', false, () => del(it), 'wide danger')),
      h('p', { class: 'hint' }, `Camada ${i + 1} de ${doc.items.length}. Arraste na prévia para mover (Shift trava na reta, Alt desliga o ímã) e puxe as alças para mudar o tamanho.`));
  }
  let recentBox = null;
  function bgPanel() {
    const b = doc.bg, setb = (key) => (v) => { b[key] = v; };
    recentBox = h('div', { class: 'ced-recent' });
    (memo.recent ||= env.listImages()).then((list) => {
      if (!recentBox.isConnected && !recentBox.parentNode) return;
      recentBox.replaceChildren(...list.slice(0, 12).map((m) => {
        const url = URL.createObjectURL(m.blob);
        return h('button', { type: 'button', class: 'ced-thumb' + (b.src === 'arquivo' && b.mediaId === m.id ? ' on' : ''), title: m.name, onclick: () => { Object.assign(b, { src: 'arquivo', mediaId: m.id, zoom: 1, fx: 0.5, fy: 0.5 }); commit(); refresh(); panel(); } },
          h('img', { src: url, alt: m.name, onload: () => setTimeout(() => URL.revokeObjectURL(url), 1000) }));
      }));
    }).catch(() => {});
    return [
      sec('Imagem da capa',
        h('button', { class: 'btn primary ced-up', type: 'button', onclick: () => pick.click() }, '⬆ Enviar imagem do computador ou celular'),
        h('p', { class: 'hint' }, 'Também dá para arrastar o arquivo para a prévia ou colar com Ctrl+V.'),
        recentBox,
        h('div', { class: 'ced-line wrap' }, BG_SRCS.map(([v, t]) => ibtn(t, t, b.src === v, () => { if (v === 'arquivo' && !b.mediaId) return pick.click(); b.src = v; commit(); refresh(); panel(); }, 'wide'))),
        b.src === 'video' ? [sl('Momento do vídeo', b.t ?? 0.37, 0, 1, 0.005, (v) => { b.t = v; clearTimeout(memo.tT); memo.tT = setTimeout(refresh, 220); }, pct),
          h('button', { class: 'btn ghost', type: 'button', onclick: () => { memo.baseVer++; refresh(); } }, '↻ Atualizar o quadro do vídeo')] : null,
        b.src === 'cor' ? swatches(b.color, setb('color'), { label: 'Cor do fundo' }) : null),
      b.src !== 'cor' ? sec('Enquadrar',
        sl('Aproximar', b.zoom || 1, 1, 4, 0.01, setb('zoom'), pct),
        sl('Esquerda ↔ direita', b.fx ?? 0.5, 0, 1, 0.01, setb('fx'), pct),
        sl('Alto ↔ baixo', b.fy ?? 0.5, 0, 1, 0.01, setb('fy'), pct),
        h('p', { class: 'hint' }, 'Ou arraste a imagem na prévia e use a roda do mouse para aproximar.')) : null,
      sec('Ajustes da imagem',
        sl('Brilho', b.bright || 0, -0.6, 0.6, 0.01, setb('bright'), sgn),
        sl('Contraste', b.contrast || 0, -0.6, 0.8, 0.01, setb('contrast'), sgn),
        sl('Saturação', b.sat || 0, -1, 1, 0.01, setb('sat'), sgn),
        sl('Temperatura (fria ↔ quente)', b.warm || 0, -1, 1, 0.01, setb('warm'), sgn),
        sl('Desfoque', b.blur || 0, 0, 1, 0.01, setb('blur'), pct),
        sl('Vinheta (cantos escuros)', b.vignette || 0, 0, 0.9, 0.01, setb('vignette'), pct)),
      sec('Véu de cor por cima',
        swatches(b.veilColor, setb('veilColor'), { label: 'Cor do véu' }),
        sl('Intensidade do véu', b.veil || 0, 0, 0.9, 0.01, setb('veil'), pct)),
      h('div', { class: 'ced-line' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => { const d = bgDef(); for (const key of ['bright', 'contrast', 'sat', 'warm', 'blur', 'vignette', 'veil', 'zoom', 'fx', 'fy']) b[key] = d[key]; commit(); req(); panel(); } }, '↺ Zerar ajustes da imagem'))];
  }
  function homePanel() {
    const grid = h('div', { class: 'ced-tpls' });
    for (const t of TEMPLATES.filter((x) => !x.only || x.only === kind)) {
      const mini = h('canvas', { width: 256, height: 144 });
      const btn = h('button', { type: 'button', class: 'ced-tpl' + (doc.tpl === t.v ? ' on' : ''), title: t.d, onclick: () => applyTemplate(t.v) }, mini, h('b', {}, t.t), h('small', {}, t.d));
      grid.append(btn);
      miniJobs.push(() => {
        const mg = mini.getContext('2d'), sc = 256 / W;
        mg.drawImage(bgc, 0, 0, 256, 144);
        const tmp = { ...doc, items: templateItems(t.v, { c: env.c, pub: env.pub, kind, legacy: kind === 'video' ? env.c.thumb : env.c.banner }) };
        try { drawItems(mg, tmp, { sc, bindText }); } catch { /* prévia pequena é só enfeite */ }
      });
    }
    req();
    return [
      sec('Modelos', h('p', { class: 'hint' }, 'Um ponto de partida: troca só os textos e formas (a imagem fica). Depois tudo continua editável.'), grid),
      sec('Como editar', h('ul', { class: 'ced-tips' },
        h('li', {}, 'Clique num texto, forma ou na imagem para ver os ajustes dela aqui.'),
        h('li', {}, 'Arraste para mover; puxe as alças dos cantos para aumentar ou diminuir.'),
        h('li', {}, 'Dois cliques num texto para escrever. Delete apaga, Ctrl+Z desfaz, Ctrl+D duplica, setas movem.')))];
  }

  // ---------------- texto logo abaixo da prévia
  const textBar = h('div', { class: 'ced-textbar' });
  function textInput(it, solo) {
    const val = () => (String(it.text ?? '').trim() ? it.text : it.bind ? bindText(it.bind) : '');
    const inp = h('input', { type: 'text', value: val(), placeholder: it.bind ? bindText(it.bind) : 'Escreva aqui', 'data-id': it.id, 'aria-label': 'Texto: ' + it.name,
      onfocus: () => { if (memo.sel !== it.id && !solo) { memo.sel = it.id; req(); panel(true); } },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
      oninput: (e) => { const v = e.target.value; it.text = it.bind && v.trim() === bindText(it.bind) ? '' : v; changed(); } });
    return h('label', { class: 'ced-tin' + (solo ? ' solo' : '') }, h('span', {}, (it.type === 'text' ? 'T ' : '') + it.name), inp,
      solo ? h('span', { class: 'ced-szb' },
        ibtn('A−', 'Letra menor', false, () => { it.size = Math.max(6, Math.round(it.size / 1.08)); changed(); syncInputs(); }),
        ibtn('A+', 'Letra maior', false, () => { it.size = Math.min(Math.round(H * 0.9), Math.round(it.size * 1.08)); changed(); syncInputs(); })) : null);
  }
  function renderTextBar() {
    const it = selItem();
    const texts = it?.type === 'text' ? [it] : doc.items.filter((x) => x.type === 'text' && !x.hidden);
    textBar.replaceChildren(...(texts.length ? texts.slice(0, 4).map((x) => textInput(x, x === it)) : [h('p', { class: 'hint' }, 'Sem texto na capa. Use "＋ Texto" para escrever.')]));
  }
  function syncInputs() {
    for (const inp of textBar.querySelectorAll('input[data-id]')) {
      const it = doc.items.find((x) => x.id === inp.dataset.id);
      if (it && document.activeElement !== inp) inp.value = String(it.text ?? '').trim() ? it.text : it.bind ? bindText(it.bind) : '';
    }
    clearTimeout(memo.pT); if (memo.sel === 'bg' || selItem()) memo.pT = setTimeout(() => panel(true), 160);
  }

  // ---------------- camadas
  const layers = h('div', { class: 'ced-layers', role: 'listbox', 'aria-label': 'Peças da capa' });
  function renderLayers() {
    const chip = (id, ic, t, hidden) => h('button', { type: 'button', role: 'option', class: 'ced-layer' + (memo.sel === id ? ' on' : '') + (hidden ? ' off' : ''), 'aria-selected': String(memo.sel === id), title: t, onclick: () => { memo.sel = memo.sel === id && id !== 'bg' ? null : id; active = api; api.focused = true; req(); panel(); } }, h('span', {}, ic), h('span', { class: 'nm' }, t));
    layers.replaceChildren(chip('bg', '🖼', 'Imagem'),
      ...[...doc.items].reverse().map((it) => chip(it.id, it.type === 'text' ? 'T' : '▭', it.type === 'text' ? (textOf({ ...it, upper: false }, bindText).trim().slice(0, 22) || it.name) : it.name, it.hidden)));
  }

  // ---------------- barra de cima
  const undoB = h('button', { type: 'button', class: 'ced-ib', title: 'Desfazer (Ctrl+Z)', 'aria-label': 'Desfazer', onclick: undo }, '↶');
  const redoB = h('button', { type: 'button', class: 'ced-ib', title: 'Refazer (Ctrl+Shift+Z)', 'aria-label': 'Refazer', onclick: redo }, '↷');
  const guideB = h('button', { type: 'button', class: 'ced-ib wide' + (doc.guides ? ' on' : ''), 'aria-pressed': String(!!doc.guides), title: kind === 'video' ? 'Margem e terços (não vão no arquivo)' : 'Área que aparece em todos os aparelhos (não vai no arquivo)', onclick: () => { doc.guides = !doc.guides; guideB.classList.toggle('on', doc.guides); guideB.setAttribute('aria-pressed', String(doc.guides)); env.persist(); req(); } }, '▦ Guias');
  function updTop() { undoB.disabled = !hist.past.length && !cT; redoB.disabled = !hist.fut.length; }
  const fmtSel = h('select', { class: 'ced-fmt', 'aria-label': 'Formato do arquivo', onchange: (e) => { doc.fmt = e.target.value; env.persist(); } },
    [['jpg', 'JPG'], ['png', 'PNG']].map(([v, t]) => h('option', { value: v, selected: (doc.fmt || 'jpg') === v }, t)));
  const saveB = h('button', { type: 'button', class: 'btn primary ced-save', onclick: async () => { if (cT) commit(); await ensureBase(); env.save(doc, base); } }, '⬇ Salvar capa');
  const seg = h('div', { class: 'ced-seg', role: 'tablist' }, [['video', '🎬 Vídeo', '1280×720'], ['canal', '🏞 Canal', '2560×1440']].map(([v, t, s]) => h('button', { type: 'button', role: 'tab', class: kind === v ? 'on' : '', 'aria-selected': String(kind === v), title: v === 'video' ? 'Capa do vídeo (thumbnail)' : 'Capa do canal (banner)', onclick: () => { if (kind !== v) env.setKind(v); } }, t, h('small', {}, s))));
  const top = h('div', { class: 'ced-top' }, seg,
    h('div', { class: 'ced-tools' },
      h('button', { type: 'button', class: 'ced-tool', onclick: () => pick.click(), title: 'Enviar uma imagem para a capa' }, h('span', {}, '⬆'), 'Imagem'),
      h('button', { type: 'button', class: 'ced-tool', onclick: addText, title: 'Pôr um texto novo' }, h('span', {}, 'T'), 'Texto'),
      h('button', { type: 'button', class: 'ced-tool', onclick: addShape, title: 'Pôr uma forma (papel, faixa, selo)' }, h('span', {}, '▭'), 'Forma'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => { memo.sel = null; req(); panel(); }, title: 'Modelos prontos para começar' }, h('span', {}, '✨'), 'Modelos')),
    h('div', { class: 'ced-acts' }, undoB, redoB, guideB, fmtSel, saveB));

  // ---------------- painel
  const insp = h('aside', { class: 'ced-insp', 'aria-live': 'polite' });
  function panel(keepText = false) {
    const it = selItem();
    const head = it ? (it.type === 'text' ? 'T  ' : '▭  ') + it.name : memo.sel === 'bg' ? '🖼  Imagem' : '✨  Capa';
    const y = insp.scrollTop;
    insp.replaceChildren(h('div', { class: 'ced-head' }, h('b', {}, head),
      memo.sel ? h('button', { type: 'button', class: 'ced-ib', title: 'Fechar (Esc)', 'aria-label': 'Tirar a seleção', onclick: () => { memo.sel = null; req(); panel(); } }, '✕') : null),
    ...(it?.type === 'text' ? textPanel(it) : it ? shapePanel(it) : memo.sel === 'bg' ? bgPanel() : homePanel()));
    insp.scrollTop = memo.lastSel === memo.sel ? y : 0; memo.lastSel = memo.sel;
    if (!keepText || !textBar.contains(document.activeElement)) renderTextBar();
    renderLayers(); updTop();
  }

  // ---------------- teclado
  const api = { root: null, focused: false, useFile, refresh: () => { req(); syncInputs(); renderLayers(); } };
  api.key = (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !['range', 'checkbox', 'color'].includes(e.target.type);
    const mod = e.ctrlKey || e.metaKey, kz = e.key.toLowerCase();
    if (mod && (kz === 'z' || kz === 'y') && !typing) { e.preventDefault(); e.stopPropagation(); (kz === 'y' || e.shiftKey) ? redo() : undo(); return; }
    if (typing) return;
    const it = selItem();
    if (e.key === 'Escape' && memo.sel) { e.stopPropagation(); memo.sel = null; req(); panel(); return; }
    if (!it) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); del(it); return; }
    if (mod && kz === 'd') { e.preventDefault(); e.stopPropagation(); dup(it); return; }
    const st = (e.shiftKey ? 10 : 1) * k;
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    if (mv) {
      e.preventDefault(); e.stopPropagation();
      const grp = [it, ...(it.fit || []).map((id) => doc.items.find((x) => x.id === id)).filter(Boolean)];
      for (const x of grp) { x.x += mv[0]; x.y += mv[1]; }
      changed();
    }
    if (e.key === 'Enter' && it.type === 'text') { e.preventDefault(); const i = textBar.querySelector('input'); i?.focus(); i?.select(); }
  };

  const root = h('div', { class: 'ced', 'data-kind': kind },
    top,
    h('div', { class: 'ced-body' },
      h('div', { class: 'ced-main' }, stage, textBar, layers),
      insp),
    pick);
  root.addEventListener('pointerdown', () => { active = api; api.focused = true; });
  api.root = root;
  active = api;
  panel();
  refresh();
  return api;
}
