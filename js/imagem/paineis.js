// Brisa Lab Studio — painéis do editor de imagens (v2.0): ajustes de foto, curvas, cores separadas, efeitos,
// tamanhos de arte e lista das artes do projeto.
import { ADJ_GROUPS, HSL_BANDS, IMG_FX, adjDefault, hasAdj, histogram, curveLut } from './ajustes.js';
import { SIZE_GROUPS, MAX_SIDE } from './artes.js';

const sgn = (v) => (v > 0 ? '+' : '') + Math.round(v * 100), pct = (v) => Math.round(v * 100) + '%';
const fmtOf = (c) => (c.max > 1 ? (v) => String(Math.round(v)) + (c.max >= 90 ? '°' : '') : c.min < 0 ? sgn : pct);
const openState = {}; // grupos abertos continuam abertos quando o painel é redesenhado
const det = (h, id, title, on, open, ...kids) => h('details', { class: 'ced-sec ced-det' + (on ? ' has' : ''), 'data-g': id, open: (openState[id] ?? open) || null, ontoggle: (e) => { openState[id] = e.target.open; } }, h('summary', {}, h('h4', {}, title), on ? h('i', { class: 'ced-on' }, '●') : null), ...kids);

/** Ajustes de uma imagem. o = { h, slider, color, adj, changed, rerender, img, skip } */
export function adjPanel({ h, slider, color, adj: a, changed, rerender, img, skip = [], title = '' }) {
  const ctl = (c) => (c.type === 'color' ? color(c.label, a[c.key] || c.def, (v) => { a[c.key] = v; changed(); })
    : slider(c.label, a[c.key] ?? adjDefault(c.key), c.min, c.max, c.step, (v) => { a[c.key] = v; changed(); }, fmtOf(c)));
  const out = ADJ_GROUPS.map((g, i) => { const cs = g.c.filter((c) => !skip.includes(c.key)); return det(h, title + g.id, g.t, cs.some((c) => a[c.key]), i === 0, h('div', { class: 'ced-sls one' }, cs.map(ctl))); });
  out.push(det(h, title + 'curva', '📈 Curvas', !!a.curve && hasAdj({ curve: a.curve }), false, curveEditor(h, a, changed, img)));
  out.push(det(h, title + 'hsl', '🌈 Cada cor separada', !!a.hsl && hasAdj({ hsl: a.hsl }), false, hslEditor(h, slider, a, changed)));
  const on = IMG_FX.filter((f) => Object.keys(f.on).some((k) => a[k]));
  out.push(det(h, title + 'fx', `✨ Efeitos${on.length ? ` (${on.length})` : ''}`, !!on.length, false,
    h('p', { class: 'hint' }, 'Cada efeito liga e desliga sozinho. Junte quantos quiser e regule cada um.'),
    h('div', { class: 'vfxgrid small' }, IMG_FX.map((f) => { const is = on.includes(f); return h('button', { type: 'button', class: 'vfxtile' + (is ? ' on' : ''), 'data-fx': f.id, 'aria-pressed': String(is), onclick: () => { if (is) for (const k in f.on) delete a[k]; else Object.assign(a, f.on); changed(); rerender(); } }, h('span', {}, f.ic), h('small', {}, f.t)); })),
    ...on.map((f) => h('div', { class: 'ced-fx' }, h('b', {}, f.ic + ' ' + f.t), h('div', { class: 'ced-sls one' }, f.c.map(ctl))))));
  out.push(h('div', { class: 'ced-line' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { for (const k in a) delete a[k]; changed(); rerender(); } }, '↺ Zerar estes ajustes')));
  return out;
}
function hslEditor(h, slider, a, changed) {
  const box = h('div', { class: 'ced-hsl' }); let cur = openState.band || 'r';
  const draw = () => {
    const v = a.hsl?.[cur] || [0, 0, 0], set = (i) => (x) => { ((a.hsl ||= {})[cur] ||= [0, 0, 0])[i] = x; changed(); };
    box.replaceChildren(h('div', { class: 'ced-sw' }, HSL_BANDS.map(([k, t, , c]) => h('button', { type: 'button', title: t, 'aria-label': t, class: k === cur ? 'on' : '', style: `background:${c}`, onclick: () => { cur = openState.band = k; draw(); } }))),
      h('b', {}, HSL_BANDS.find((b) => b[0] === cur)[1]), h('div', { class: 'ced-sls one' }, slider('Mudar o tom', v[0], -1, 1, 0.01, set(0), sgn), slider('Saturação', v[1], -1, 1, 0.01, set(1), sgn), slider('Luz', v[2], -1, 1, 0.01, set(2), sgn)));
  };
  draw(); return box;
}
function curveEditor(h, a, changed, img) {
  const N = 240, cv = h('canvas', { width: N * 2, height: N * 2, class: 'ced-curve', 'aria-label': 'Curva: toque para criar um ponto, arraste para mudar, dois toques para apagar' }), g = cv.getContext('2d');
  let ch = openState.ch || 'rgb', hist = null, drag = -1; const COL = { rgb: '#ffffff', r: '#ff6b6b', g: '#5fe08a', b: '#6ea8ff' };
  const pts = () => (a.curve?.[ch]?.length ? a.curve[ch] : [[0, 0], [1, 1]]), own = () => { a.curve ||= {}; if (!a.curve[ch]?.length) a.curve[ch] = [[0, 0], [1, 1]]; return a.curve[ch]; };
  const draw = () => {
    const S = N * 2; g.clearRect(0, 0, S, S); hist ||= img ? histogram(img) : []; g.fillStyle = 'rgba(255,255,255,0.13)'; hist.forEach((v, i) => g.fillRect(i / 64 * S, S - v * S * 0.9, S / 64 + 1, v * S * 0.9));
    g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; g.beginPath(); for (const f of [0.25, 0.5, 0.75]) { g.moveTo(f * S, 0); g.lineTo(f * S, S); g.moveTo(0, f * S); g.lineTo(S, f * S); } g.moveTo(0, S); g.lineTo(S, 0); g.stroke();
    for (const k of ['r', 'g', 'b', 'rgb']) { if (k !== ch && !a.curve?.[k]) continue; const L = curveLut(k === ch ? pts() : a.curve[k]); g.globalAlpha = k === ch ? 1 : 0.35; g.strokeStyle = COL[k]; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 256; i++) g.lineTo(i / 255 * S, S - L[i] * S); g.stroke(); } g.globalAlpha = 1;
    for (const [x, y] of pts()) { g.fillStyle = COL[ch]; g.strokeStyle = '#0a0f1e'; g.lineWidth = 3; g.beginPath(); g.arc(x * S, S - y * S, 11, 0, 7); g.fill(); g.stroke(); }
  };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height))]; };
  cv.addEventListener('pointerdown', (e) => { const p = at(e), P = own(); drag = P.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.07); if (drag < 0) { P.push(p); P.sort((x, y) => x[0] - y[0]); drag = P.indexOf(p); } cv.setPointerCapture(e.pointerId); e.preventDefault(); draw(); changed(); });
  cv.addEventListener('pointermove', (e) => { if (drag < 0) return; const p = at(e), P = own(), lo = drag ? P[drag - 1][0] + 0.02 : 0, hi = drag < P.length - 1 ? P[drag + 1][0] - 0.02 : 1; P[drag] = [Math.max(lo, Math.min(hi, p[0])), p[1]]; draw(); changed(); });
  const end = () => { drag = -1; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', (e) => { const p = at(e), P = own(), i = P.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.09); if (i > 0 && i < P.length - 1) { P.splice(i, 1); draw(); changed(); } });
  const tabs = h('div', { class: 'ced-line wrap' }), bar = () => tabs.replaceChildren(...[['rgb', 'Tudo'], ['r', 'Vermelho'], ['g', 'Verde'], ['b', 'Azul']].map(([v, t]) => h('button', { type: 'button', class: 'ced-ib wide' + (ch === v ? ' on' : ''), onclick: () => { ch = openState.ch = v; bar(); draw(); } }, t)), h('button', { type: 'button', class: 'ced-ib wide', title: 'Voltar esta curva à linha reta', onclick: () => { if (a.curve) delete a.curve[ch]; draw(); changed(); } }, '↺'));
  bar(); draw(); return h('div', { class: 'ced-curvebox' }, tabs, cv, h('p', { class: 'hint' }, 'Toque na linha para criar um ponto e arraste. Para cima clareia, para baixo escurece. Dois toques apagam o ponto.'));
}

/** Lista de tamanhos. onPick(nome, w, h, fundo) */
export function sizePicker(h, onPick, { cur, label = 'Criar' } = {}) {
  const w = h('input', { type: 'number', min: 16, max: MAX_SIDE, value: String(cur?.W || 1080), 'aria-label': 'Largura em pixels' }), hh = h('input', { type: 'number', min: 16, max: MAX_SIDE, value: String(cur?.H || 1080), 'aria-label': 'Altura em pixels' });
  return h('div', { class: 'ced-sizes' }, SIZE_GROUPS.map(([t, list]) => h('section', {}, h('h4', {}, t), h('div', { class: 'ced-szgrid' }, list.map(([n, a, b, bg]) => { const k = 34 / Math.max(a, b); return h('button', { type: 'button', class: 'ced-size' + (cur?.W === a && cur?.H === b ? ' on' : ''), onclick: () => onPick(n, a, b, bg) }, h('i', { style: `width:${Math.max(6, a * k)}px;height:${Math.max(6, b * k)}px` }), h('b', {}, n), h('small', {}, `${a}×${b}`)); })))),
    h('section', {}, h('h4', {}, 'Outro tamanho (em pixels)'), h('div', { class: 'ced-line wrap ced-own' }, w, h('span', {}, '×'), hh, h('button', { type: 'button', class: 'btn primary', 'data-op': 'tamanho', onclick: () => { const v = (i) => Math.max(16, Math.min(MAX_SIDE, Math.round(+i.value || 1080))); onPick('Tamanho livre', v(w), v(hh)); } }, label))));
}
/** Janela "Artes": criar por tamanho e abrir as que já existem. */
export function artsWindow({ h, arts, thumb, onNew, onOpen, onDelete, onDup, onRename }) {
  const close = () => { m.remove(); document.removeEventListener('keydown', esc, true); }, esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const list = h('div', { class: 'ced-arts' }), draw = () => list.replaceChildren(...arts().map((d) => { const c = h('canvas', { width: 220, height: 150 }); thumb(d, c); return h('div', { class: 'ced-art' }, h('button', { type: 'button', class: 'ced-artb', title: 'Abrir ' + d.name, onclick: () => { close(); onOpen(d); } }, c), h('input', { type: 'text', value: d.name, 'aria-label': 'Nome da arte', onchange: (e) => onRename(d, e.target.value.trim() || d.name) }), h('small', {}, `${d.W}×${d.H}`), h('button', { type: 'button', class: 'ced-ib', title: 'Duplicar', 'aria-label': 'Duplicar ' + d.name, onclick: () => { onDup(d); draw(); } }, '⧉'), h('button', { type: 'button', class: 'ced-ib', title: 'Apagar', 'aria-label': 'Apagar ' + d.name, onclick: () => { onDelete(d); draw(); } }, '🗑')); }));
  const m = h('div', { class: 'modal ced-modal', role: 'dialog', 'aria-label': 'Artes', onclick: (e) => { if (e.target === m) close(); } }, h('div', { class: 'modalbox wide' }, h('div', { class: 'row fxshead' }, h('h3', {}, '🎨 Criar uma imagem'), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: close }, '✕')),
    arts().length ? h('div', {}, h('h4', {}, 'Suas artes neste projeto'), list) : null, sizePicker(h, (n, a, b, bg) => { close(); onNew(n, a, b, bg); })));
  draw(); document.addEventListener('keydown', esc, true); document.body.append(m);
}
/** Um PDF de uma página com a imagem dentro (dpi define o tamanho no papel). */
export async function pdfFrom(jpeg, w, h, dpi) {
  const img = new Uint8Array(await jpeg.arrayBuffer()), W = (w / dpi * 72).toFixed(2), H = (h / dpi * 72).toFixed(2), enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const add = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, x) => { off[n] = len; add(`${n} 0 obj\n${x}\nendobj\n`); }, draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>`); obj(4, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  off[5] = len; add(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>stream\n`); add(img); add('\nendstream\nendobj\n');
  const x = len; add(`xref\n0 6\n0000000000 65535 f \n${off.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
