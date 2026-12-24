// Brisa Lab Studio — tela do editor de capa.
// Prévia grande no centro (clicar, arrastar, puxar as alças, girar), barra de ferramentas em cima,
// texto da capa logo abaixo da prévia e um painel ao lado que mostra só os ajustes da peça escolhida.
// v1.97: o painel de texto/forma é o mesmo do editor de vídeo (vem do app por env.itemPanel).
import * as CN from './canal.js';
import { CAPA_SIZES, TEMPLATES, templateItems, textDef, shapeDef, bgDef, drawBg, drawItems, drawGuides, textOf, fromVideoLayer, capaM } from './capa-editor.js';

const C = CN.CORES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SWATCHES = [['#FFFFFF', 'Branco'], [C.papel, 'Papel'], [C.nevoa, 'Névoa'], ['#D9B48A', 'Areia'], ['#A9C6C4', 'Verde-água'], ['#6C78A0', 'Crepúsculo'],
  [C.sepia, 'Sépia'], [C.nanquim, 'Nanquim'], ['#2E3548', 'Noite'], ['#000000', 'Preto'], [C.moletom, 'Vermelho do moletom']];
const BG_SRCS = [['arquivo', 'Imagem enviada'], ['video', 'Momento do vídeo'], ['fundo', 'Pintura do fundo'], ['cor', 'Cor lisa']];
const MEMO = {}; // histórico e seleção por tipo de capa (o cartão é recriado a cada renderExport)
let active = null; // editor que recebe o teclado e o colar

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
 * env = { ui: { h, slider }, doc, c, pub, bindText(bind), getBase(bg, kind) → { img, msg }, storeImage(file) → id, listImages(),
 *   save(doc, base), listSaved(kind), redownload(m), persist(), setKind(k), toast, toastAct, fontsReady, fontCss, videoTexts(), itemPanel(o, hooks), loadFills(items) }
 */
export function capaEditor(env) {
  const { h, slider } = env.ui;
  const doc = env.doc, kind = doc.kind, { W, H } = CAPA_SIZES[kind], M = capaM(kind);
  const ds = kind === 'canal' ? 0.5 : 1; // a capa do canal é grande: a prévia desenha na metade
  const k = W / 1280;
  const memo = (MEMO[kind] ||= {});
  if (memo.doc !== doc) Object.assign(memo, { doc, sel: null, hist: { past: [], fut: [], last: JSON.stringify(doc) }, baseVer: 0, recent: null });
  const hist = memo.hist;
  const bindText = env.bindText;
  const selItem = () => doc.items.find((x) => x.id === memo.sel) || null;

  // ---------------- prévia
  const cv = h('canvas', { width: Math.round(W * ds), height: Math.round(H * ds), class: 'ced-cv', 'aria-label': 'Prévia da capa: clique numa peça para editar, arraste para mover' });
  const g = cv.getContext('2d', { willReadFrequently: true });
  const bgc = document.createElement('canvas'); bgc.width = cv.width; bgc.height = cv.height;
  const bgg = bgc.getContext('2d');
  const empty = h('div', { class: 'ced-empty' });
  const stage = h('div', { class: 'ced-stage' }, cv, empty);
  let base = null, baseKey = null, bgKey = '', L = new Map(), snapLines = [], hover = null, raf = 0;
  const miniJobs = [];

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
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  async function refresh() { await env.fontsReady; await env.loadFills?.(doc.items); await ensureBase(); req(); }
  const cssK = () => cv.width / Math.max(1, cv.clientWidth); // px do canvas por px da tela
  const boxOf = (id) => L.get(id) || null;
  /** Pontos das alças (já girados junto com a peça). */
  function handles(it) {
    const b = boxOf(it.id); if (!b) return [];
    const hw = b.w / 2, hh = b.h / 2, rot = b.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
    const at = (dx, dy) => [b.cx + dx * c - dy * s, b.cy + dx * s + dy * c];
    const pts = [['nw', -hw, -hh], ['ne', hw, -hh], ['sw', -hw, hh], ['se', hw, hh]];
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
    if (hover && hover !== memo.sel) { const b = boxOf(hover); if (b) outline(b, 'rgba(143,211,199,0.7)'); }
    const it = selItem();
    if (it) {
      const b = boxOf(it.id);
      if (b) {
        outline(b, '#8fd3c7', true);
        const r = 6 * ck;
        for (const [n, x, y] of handles(it)) {
          g.fillStyle = '#fff'; g.strokeStyle = '#2a8f80'; g.lineWidth = 1.5 * ck; g.setLineDash([]); g.beginPath();
          if (n === 'rot') g.arc(x * s, y * s, r * 1.1, 0, Math.PI * 2); else g.rect(x * s - r, y * s - r, 2 * r, 2 * r);
          g.fill(); g.stroke();
        }
      }
    } else if (memo.sel === 'bg') { g.strokeStyle = '#8fd3c7'; g.lineWidth = 1.5 * ck; g.setLineDash([6 * ck, 4 * ck]); g.strokeRect(1, 1, cv.width - 2, cv.height - 2); g.setLineDash([]); }
    g.strokeStyle = '#ff5fa2'; g.lineWidth = 1.2 * ck; g.setLineDash([]);
    for (const ln of snapLines) { g.beginPath(); if (ln.x != null) { g.moveTo(ln.x * s, 0); g.lineTo(ln.x * s, cv.height); } else { g.moveTo(0, ln.y * s); g.lineTo(cv.width, ln.y * s); } g.stroke(); }
    g.restore();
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
    refresh(); panel(); updTop();
  }
  function undo() { if (cT) commit(); if (!hist.past.length) return env.toast('Nada para desfazer'); hist.fut.push(hist.last); restore(hist.past.pop()); }
  function redo() { if (!hist.fut.length) return env.toast('Nada para refazer'); hist.past.push(hist.last); restore(hist.fut.pop()); }
  /** Mudança vinda de um controle: redesenha já e guarda no histórico quando a pessoa para de mexer. */
  const changed = (re = false) => { req(); commitLater(); if (re) panel(true); };

  // ---------------- arrastar na prévia
  const posOf = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const local = (b, p) => { const c = Math.cos(-(b.rot || 0)), s = Math.sin(-(b.rot || 0)), dx = p.x - b.cx, dy = p.y - b.cy; return { x: dx * c - dy * s, y: dx * s + dy * c }; };
  function hitItem(p) {
    for (let i = doc.items.length - 1; i >= 0; i--) {
      const it = doc.items[i]; if (it.hidden) continue;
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
    const S = CN.BANNER.safe, kb = W / CN.BANNER.W;
    const xs = kind === 'video' ? [64 * k, W / 2, W - 64 * k] : [S.x * kb, W / 2, (S.x + S.w) * kb];
    const ys = kind === 'video' ? [64 * k, H / 2, H - 64 * k] : [S.y * kb, H / 2, (S.y + S.h) * kb];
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
  const groupOf = (it) => [it, ...(it.type === 'forma' && it.fit?.length ? it.fit.map((id) => doc.items.find((x) => x.id === id)).filter(Boolean) : [])];
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    active = api; api.focused = true;
    if (document.activeElement?.blur && document.activeElement !== document.body) document.activeElement.blur(); // o clique na prévia não tira o foco do campo sozinho
    const p = posOf(e);
    const cur = selItem();
    const hd = cur && hitHandle(cur, p);
    if (hd) drag = { mode: hd === 'rot' ? 'rot' : 'resize', hd, it: cur, p0: p, o0: JSON.parse(JSON.stringify(cur)), b0: { ...boxOf(cur.id) } };
    else {
      const it = hitItem(p);
      const prev = memo.sel;
      memo.sel = it ? it.id : 'bg';
      if (it) { const grp = groupOf(it); drag = { mode: 'move', it, p0: p, start: grp.map((x) => [x, x.x, x.y]), b0: { ...boxOf(it.id) }, skip: new Set(grp.map((x) => x.id)) }; }
      else drag = { mode: 'pan', p0: p, fx: doc.bg.fx ?? 0.5, fy: doc.bg.fy ?? 0.5 };
      if (prev !== memo.sel) panel();
    }
    cv.setPointerCapture(e.pointerId); e.preventDefault(); req();
  });
  const CURS = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', e: 'ew-resize', w: 'ew-resize', n: 'ns-resize', s: 'ns-resize', rot: 'grab' };
  cv.addEventListener('pointermove', (e) => {
    const p = posOf(e);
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
      const b = doc.bg, iw = base?.naturalWidth || base?.width, ih = base?.naturalHeight || base?.height;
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
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('pointerleave', () => { if (hover) { hover = null; req(); } });
  cv.addEventListener('dblclick', (e) => { const it = hitItem(posOf(e)); if (it?.type === 'texto') { memo.sel = it.id; panel(); setTimeout(focusText, 0); } });
  cv.addEventListener('wheel', (e) => {
    if (memo.sel !== 'bg' || doc.bg.src === 'cor') return;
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
  const pick = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) useFile(f); } });
  async function useFile(f) {
    if (!f.type.startsWith('image/')) return env.toast('Isso não é uma imagem.');
    memo.recent = null;
    let id; try { id = await env.storeImage(f); } catch (err) { return env.toast('Não consegui guardar a imagem: ' + err.message); }
    Object.assign(doc.bg, { src: 'arquivo', mediaId: id, zoom: 1, fx: 0.5, fy: 0.5 });
    memo.sel = 'bg'; commit(); await refresh(); panel();
    env.toast('Imagem na capa e guardada no projeto. Quando terminar, toque em "⬇ Baixar capa" para ter o arquivo.', 6000);
  }
  stage.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items || [])].some((x) => x.kind === 'file')) { e.preventDefault(); stage.classList.add('drop'); } });
  stage.addEventListener('dragleave', () => stage.classList.remove('drop'));
  stage.addEventListener('drop', (e) => { stage.classList.remove('drop'); const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); active = api; api.focused = true; useFile(f); } });

  // ---------------- peças
  const focusText = () => { const i = textBar.querySelector('.solo input, .solo textarea'); i?.focus(); i?.select(); };
  function addText(o = {}) {
    const it = textDef({ name: 'Texto ' + (doc.items.filter((x) => x.type === 'texto').length + 1), text: 'Seu texto', font: 'hand', italic: false, color: '#FFFFFF', opacity: 0.85, shadow: 0.25, size: 0.9, ...o });
    doc.items.push(it); memo.sel = it.id; commit(); refresh(); panel();
    setTimeout(focusText, 30);
    return it;
  }
  function addShape() {
    const it = shapeDef({ name: 'Forma ' + (doc.items.filter((x) => x.type === 'forma').length + 1), x: 0.5, y: 0.5, w: 0.7, h: 0.22, radius: 0.08 });
    const firstText = doc.items.findIndex((x) => x.type === 'texto');
    doc.items.splice(firstText < 0 ? doc.items.length : firstText, 0, it); // atrás dos textos
    memo.sel = it.id; commit(); req(); panel();
  }
  function dup(it) {
    const n = JSON.parse(JSON.stringify(it)); n.id = 'c' + Math.random().toString(36).slice(2, 9); n.x += 0.02; n.y += 0.03; n.name = it.name + ' (cópia)';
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
  const tplCtx = () => ({ c: env.c, pub: env.pub, kind, legacy: kind === 'video' ? env.c.thumb : env.c.banner, bindText });
  function applyTemplate(v) {
    const typed = {}; for (const it of doc.items) if (it.bind && String(it.text || '').trim()) typed[it.bind] ??= it.text;
    doc.items = templateItems(v, tplCtx());
    for (const it of doc.items) if (it.bind && typed[it.bind]) it.text = typed[it.bind]; // o que a pessoa escreveu continua
    doc.tpl = v; memo.sel = null; commit(); refresh(); panel();
    env.toastAct('Modelo aplicado. Tudo continua editável.', 'Desfazer', undo);
  }

  // ---------------- controles próprios da capa
  const sl = (label, val, min, max, step, onv, fmt) => { const el = slider(label, val, min, max, step, (v) => { onv(v); changed(); }, fmt); el.classList.add('ced-sl'); return el; };
  const pct = (v) => Math.round(v * 100) + '%';
  const sgn = (v) => (v > 0 ? '+' : '') + Math.round(v * 100);
  function swatches(cur, onPick, { label = 'Cor' } = {}) {
    const wrap = h('div', { class: 'ced-sw', role: 'group', 'aria-label': label });
    const mark = (v) => { for (const b of wrap.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === v); };
    for (const [v, t] of SWATCHES) wrap.append(h('button', { type: 'button', 'data-v': v, title: t, 'aria-label': t, style: `background:${v}`, onclick: () => { onPick(v); mark(v); changed(); } }));
    const inp = h('input', { type: 'color', value: cur && cur.startsWith('#') ? cur : '#ffffff', title: 'Outra cor', 'aria-label': 'Outra cor', oninput: (e) => { onPick(e.target.value); mark(''); changed(); } });
    wrap.append(h('label', { class: 'ced-more', title: 'Outra cor' }, inp));
    mark(cur);
    return wrap;
  }
  const ibtn = (txt, title, on, fn, cls = '') => h('button', { type: 'button', class: 'ced-ib' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), title, 'aria-label': title, 'aria-pressed': String(!!on), onclick: fn }, txt);
  const sec = (title, ...kids) => h('section', { class: 'ced-sec' }, h('h4', {}, title), ...kids);
  const hooks = { changed: () => changed(), rerender: () => { commit(); refresh(); panel(true); }, swatches, sec, ibtn };

  function itemPanel(it) {
    const extra = [];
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
    return [...(env.itemPanel?.(it, hooks) || []), ...extra, arrange(it)];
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
        return h('button', { type: 'button', class: 'ced-thumb' + (b.src === 'arquivo' && b.mediaId === m.id ? ' on' : ''), title: m.name, onclick: () => { Object.assign(b, { src: 'arquivo', mediaId: m.id, zoom: 1, fx: 0.5, fy: 0.5 }); commit(); refresh(); panel(); } },
          h('img', { src: url, alt: m.name, onload: () => setTimeout(() => URL.revokeObjectURL(url), 1000) }));
      }));
    }).catch(() => {});
    return [
      sec('Imagem da capa',
        h('button', { class: 'btn primary ced-up', type: 'button', onclick: () => pick.click() }, '⬆ Enviar imagem do computador ou celular'),
        h('p', { class: 'hint' }, 'Também dá para arrastar o arquivo para a prévia ou colar com Ctrl+V. A imagem fica guardada no projeto; as que você já enviou aparecem aqui.'),
        box,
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
      grid.append(h('button', { type: 'button', class: 'ced-tpl' + (doc.tpl === t.v ? ' on' : ''), title: t.d, onclick: () => applyTemplate(t.v) }, mini, h('b', {}, t.t), h('small', {}, t.d)));
      miniJobs.push(() => {
        const mg = mini.getContext('2d');
        mg.drawImage(bgc, 0, 0, 256, 144);
        try { drawItems(mg, { ...doc, items: templateItems(t.v, tplCtx()) }, { sc: 256 / W, bindText }); } catch { /* prévia pequena é só enfeite */ }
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
      }) : [h('p', { class: 'hint' }, 'Nenhuma capa baixada ainda. Use "⬇ Baixar capa" lá em cima.')]));
    }).catch(() => {});
    return [
      vts.length ? sec('Textos que você fez no Vídeo',
        h('p', { class: 'hint' }, 'Traz o texto com a mesma letra, cor, transparência e efeitos, no mesmo lugar da tela.'),
        h('div', { class: 'ced-vtexts' }, vts.map((l) => h('button', { type: 'button', class: 'ced-vtext', title: 'Pôr este texto na capa', onclick: () => {
          const n = fromVideoLayer(l, String(l.text || 'Texto').split('\n')[0].slice(0, 24));
          doc.items.push(n); memo.sel = n.id; commit(); refresh(); panel();
          env.toast('Texto do vídeo na capa. Pode ajustar à vontade: o do vídeo não muda.');
        } }, h('span', { style: `font-family:${env.fontCss(l.font)};${l.italic ? 'font-style:italic;' : ''}${l.bold ? 'font-weight:700;' : ''}` }, (l.upper ? String(l.text).toUpperCase() : String(l.text)).split('\n')[0].slice(0, 28) || 'Texto'), h('small', {}, '＋ Pôr na capa'))))) : null,
      sec('Modelos', h('p', { class: 'hint' }, 'Um ponto de partida: troca só os textos e formas (a imagem fica). Depois tudo continua editável.'), grid),
      sec('Capas que você já baixou', saved),
      sec('Como editar', h('ul', { class: 'ced-tips' },
        h('li', {}, 'Tudo o que você muda fica guardado sozinho no projeto. "⬇ Baixar capa" gera o arquivo para subir no YouTube (vai para a pasta Downloads).'),
        h('li', {}, 'Clique num texto, forma ou na imagem para ver os ajustes dela aqui.'),
        h('li', {}, 'Arraste para mover; puxe os cantos para o tamanho e a bolinha de cima para girar.'),
        h('li', {}, 'Dois cliques num texto para escrever. Delete apaga, Ctrl+Z desfaz, Ctrl+D duplica, setas movem.')))];
  }

  // ---------------- texto logo abaixo da prévia
  const textBar = h('div', { class: 'ced-textbar' });
  function textInput(it, solo) {
    const multi = String(it.text || '').includes('\n');
    const inp = h(multi ? 'textarea' : 'input', { type: multi ? null : 'text', rows: multi ? 2 : null, value: textOf(it, bindText), placeholder: it.bind ? bindText(it.bind) : 'Escreva aqui', 'data-id': it.id, 'aria-label': 'Texto: ' + it.name,
      onfocus: () => { if (memo.sel !== it.id && !solo) { memo.sel = it.id; req(); panel(true); } },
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
    textBar.replaceChildren(...(texts.length ? texts.slice(0, 4).map((x) => textInput(x, x === it)) : [h('p', { class: 'hint' }, 'Sem texto na capa. Use "T Texto" para escrever.')]));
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
    const chip = (id, ic, t, hidden) => h('button', { type: 'button', role: 'option', class: 'ced-layer' + (memo.sel === id ? ' on' : '') + (hidden ? ' off' : ''), 'aria-selected': String(memo.sel === id), title: t, onclick: () => { memo.sel = memo.sel === id && id !== 'bg' ? null : id; active = api; api.focused = true; req(); panel(); } }, h('span', {}, ic), h('span', { class: 'nm' }, t));
    layers.replaceChildren(chip('bg', '🖼', 'Imagem'),
      ...[...doc.items].reverse().map((it) => chip(it.id, it.type === 'texto' ? 'T' : '▭', it.type === 'texto' ? (textOf(it, bindText).trim().split('\n')[0].slice(0, 22) || it.name) : it.name, it.hidden)));
  }

  // ---------------- barra de cima
  const undoB = h('button', { type: 'button', class: 'ced-ib', title: 'Desfazer (Ctrl+Z)', 'aria-label': 'Desfazer', onclick: undo }, '↶');
  const redoB = h('button', { type: 'button', class: 'ced-ib', title: 'Refazer (Ctrl+Shift+Z)', 'aria-label': 'Refazer', onclick: redo }, '↷');
  const guideB = h('button', { type: 'button', class: 'ced-ib wide' + (doc.guides ? ' on' : ''), 'aria-pressed': String(!!doc.guides), title: kind === 'video' ? 'Margem e terços (não vão no arquivo)' : 'Área que aparece em todos os aparelhos (não vai no arquivo)', onclick: () => { doc.guides = !doc.guides; guideB.classList.toggle('on', doc.guides); guideB.setAttribute('aria-pressed', String(doc.guides)); env.persist(); req(); } }, '▦ Guias');
  const status = h('span', { class: 'ced-status', title: 'O que você faz na capa fica guardado no projeto sozinho (também no celular, se a sincronização estiver ligada)' }, '✓ Guardado no projeto');
  function updTop(pending) { undoB.disabled = !hist.past.length && !cT; redoB.disabled = !hist.fut.length; status.textContent = pending ? '… guardando' : '✓ Guardado no projeto'; status.classList.toggle('busy', !!pending); }
  const fmtSel = h('select', { class: 'ced-fmt', 'aria-label': 'Formato do arquivo', title: 'JPG: menor, o YouTube aceita. PNG: sem perda.', onchange: (e) => { doc.fmt = e.target.value; env.persist(); } },
    [['jpg', 'JPG'], ['png', 'PNG']].map(([v, t]) => h('option', { value: v, selected: (doc.fmt || 'jpg') === v }, t)));
  const saveB = h('button', { type: 'button', class: 'btn primary ced-save', title: 'Gera o arquivo da capa no tamanho certo para o YouTube e baixa no aparelho', onclick: async () => {
    if (cT) commit(); await ensureBase();
    saveB.disabled = true;
    try { await env.save(doc, base); if (!memo.sel) panel(); } finally { saveB.disabled = false; }
  } }, kind === 'video' ? '⬇ Baixar capa' : '⬇ Baixar capa do canal');
  const seg = h('div', { class: 'ced-seg', role: 'tablist' }, [['video', '🎬 Vídeo', '1280×720'], ['canal', '🏞 Canal', '2560×1440']].map(([v, t, s]) => h('button', { type: 'button', role: 'tab', class: kind === v ? 'on' : '', 'aria-selected': String(kind === v), title: v === 'video' ? 'Capa do vídeo (thumbnail)' : 'Capa do canal (banner)', onclick: () => { if (kind !== v) env.setKind(v); } }, t, h('small', {}, s))));
  const top = h('div', { class: 'ced-top' }, seg,
    h('div', { class: 'ced-tools' },
      h('button', { type: 'button', class: 'ced-tool', onclick: () => pick.click(), title: 'Enviar uma imagem para a capa' }, h('span', {}, '⬆'), 'Imagem'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => addText(), title: 'Pôr um texto novo' }, h('span', {}, 'T'), 'Texto'),
      h('button', { type: 'button', class: 'ced-tool', onclick: addShape, title: 'Pôr uma forma (papel, faixa, selo)' }, h('span', {}, '▭'), 'Forma'),
      h('button', { type: 'button', class: 'ced-tool', onclick: () => { memo.sel = null; req(); panel(); }, title: 'Modelos, textos do vídeo e capas já baixadas' }, h('span', {}, '✨'), 'Modelos')),
    h('div', { class: 'ced-acts' }, undoB, redoB, guideB, status, fmtSel, saveB));

  // ---------------- painel
  const insp = h('aside', { class: 'ced-insp', 'aria-live': 'polite' });
  function panel(keepText = false) {
    const it = selItem();
    const head = it ? (it.type === 'texto' ? 'T  ' : '▭  ') + it.name : memo.sel === 'bg' ? '🖼  Imagem' : '✨  Capa';
    const y = insp.scrollTop;
    insp.replaceChildren(h('div', { class: 'ced-head' }, h('b', {}, head),
      memo.sel ? h('button', { type: 'button', class: 'ced-ib', title: 'Fechar (Esc)', 'aria-label': 'Tirar a seleção', onclick: () => { memo.sel = null; req(); panel(); } }, '✕') : null),
    ...(it ? itemPanel(it) : memo.sel === 'bg' ? bgPanel() : homePanel()));
    insp.scrollTop = memo.lastSel === memo.sel ? y : 0; memo.lastSel = memo.sel;
    if (!keepText || !textBar.contains(document.activeElement)) renderTextBar();
    renderLayers(); updTop(!!cT);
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
    if (mv) { e.preventDefault(); e.stopPropagation(); for (const x of groupOf(it)) { x.x += mv[0] / W; x.y += mv[1] / H; } changed(); }
    if (e.key === 'Enter' && it.type === 'texto') { e.preventDefault(); focusText(); }
  };

  const root = h('div', { class: 'ced', 'data-kind': kind },
    top,
    h('div', { class: 'ced-body' }, h('div', { class: 'ced-main' }, stage, textBar, layers), insp),
    pick);
  root.addEventListener('pointerdown', () => { active = api; api.focused = true; });
  api.root = root;
  active = api;
  panel();
  refresh();
  return api;
}
