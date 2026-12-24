// Brisa Lab Studio — v2.0: ferramentas avulsas da tela Vídeo que valem no loop e na montagem:
// texto por palavra e contadores, áreas (desfocar rosto, lupa…), desenho à mão, seguir um ponto, tela dividida,
// legendas em arquivo SRT, medidores de cor e salvar um quadro como imagem.
import { REGIONS, TEXT_MOVES, COUNTERS, COUNT_FMT, canTrace } from './elements-mais.js';
import { track } from './mont-analise.js';

// ------------------------------------------------------------------ legendas em arquivo (SRT / VTT)
const tm = (s) => { const m = /(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})/.exec(s); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, '0') / 1000 : null; };
export function parseSrt(txt) {
  const out = [];
  for (const b of String(txt).replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n{2,}/)) {
    const l = b.split('\n'), i = l.findIndex((x) => x.includes('-->')); if (i < 0) continue;
    const [a, z] = l[i].split('-->').map(tm), text = l.slice(i + 1).join('\n').replace(/<[^>]+>|\{\\[^}]+\}/g, '').trim(); if (a != null && z > a && text) out.push({ t0: a, t1: z, text });
  }
  return out;
}
export function toSrt(list) {
  const f = (t) => { const ms = Math.round(t * 1000), p = (n, k = 2) => String(n).padStart(k, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  return list.map((c, i) => `${i + 1}\n${f(c.t0)} --> ${f(c.t1)}\n${c.text}\n`).join('\n');
}

// ------------------------------------------------------------------ medidores de cor
export function drawScopes(src, hist, wave, vec) {
  const W = 160, H = 90, c = (drawScopes.c ||= document.createElement('canvas')); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data;
  const R = new Uint32Array(256), G = new Uint32Array(256), B = new Uint32Array(256); let dark = 0, burn = 0;
  const w = wave.getContext('2d'), v = vec.getContext('2d'), ww = (wave.width = 320), wh = (wave.height = 160), vs = (vec.width = 160); vec.height = 160;
  v.strokeStyle = 'rgba(255,255,255,.18)'; v.beginPath(); v.arc(80, 80, 74, 0, 7); v.moveTo(80, 6); v.lineTo(80, 154); v.moveTo(6, 80); v.lineTo(154, 80); v.stroke(); v.strokeStyle = 'rgba(255,190,150,.6)'; v.beginPath(); v.moveTo(80, 80); v.lineTo(80 - 74 * 0.55, 80 - 74 * 0.84); v.stroke(); // linha do tom de pele
  w.fillStyle = 'rgba(110,231,210,.28)';
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], y = 0.2126 * r + 0.7152 * gg + 0.0722 * b; R[r]++; G[gg]++; B[b]++; if (y < 4) dark++; if (y > 251) burn++;
    w.fillRect((p % W) * (ww / W), wh - 1 - (y / 255) * (wh - 2), 2, 1.5);
    if (p % 2) { v.fillStyle = `rgba(${r},${gg},${b},.55)`; v.fillRect(80 + ((b - y) / 1.8556 / 255) * vs, 80 - ((r - y) / 1.5748 / 255) * vs, 1.5, 1.5); }
  }
  const q = hist.getContext('2d'), hw = (hist.width = 512), hh = (hist.height = 130), mx = Math.max(1, ...[R, G, B].map((a) => [...a].sort((x, y) => y - x)[4])); q.globalCompositeOperation = 'lighter';
  for (const [a, col] of [[R, 'rgba(255,70,70,.75)'], [G, 'rgba(70,220,110,.75)'], [B, 'rgba(80,130,255,.8)']]) { q.fillStyle = col; q.beginPath(); q.moveTo(0, hh); for (let i = 0; i < 256; i++) q.lineTo((i / 255) * hw, hh - Math.min(1, Math.sqrt(a[i] / mx)) * hh); q.lineTo(hw, hh); q.fill(); }
  return { dark: dark / (W * H), burn: burn / (W * H) };
}

const LAYOUTS = [
  ['▯▯', 'Dois lado a lado', [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]]], ['⬒', 'Dois, um em cima', [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]]], ['▯▯▯', 'Três lado a lado', [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]]],
  ['◧', 'Um grande e dois', [[0, 0, 0.62, 1], [0.62, 0, 0.38, 0.5], [0.62, 0.5, 0.38, 0.5]]], ['⊞', 'Quatro', [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]]], ['◳', 'No canto (reação)', [[0.68, 0.04, 0.29, 0.29]]],
];

export function createExtras(A) {
  const { h, slider, select, toggle, color, toast, modal, vid, fmtTime } = A;
  const btn = (t, fn, cls = '', x = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn, ...x }, t), hint = (t) => h('p', { class: 'hint' }, t), ch = () => A.vchanged(), re = () => { A.vchanged(); A.renderVideo(); };
  const pct = (v) => Math.round(v * 100) + '%', sec = (v) => v.toFixed(2).replace('.', ',') + ' s';
  const fold = (id, title, on, ...kids) => h('details', { class: 'pgroup pdet', open: on || vid.open?.[id] || null, ontoggle: (e) => { (vid.open ||= {})[id] = e.target.open; } }, h('summary', { class: 'wgroup' }, title), ...kids);
  const numIn = (label, v, on) => h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label), h('input', { type: 'number', class: 'title', step: 'any', value: v, onchange: (e) => { const x = parseFloat(e.target.value); if (isFinite(x)) { on(x); ch(); } } }));

  function textBox(o) {
    return [fold('tx', '💬 Animação por palavra ou letra', !!o.tx, select('Como o texto aparece', TEXT_MOVES, o.tx || '', (v) => { if (v) o.tx = v; else delete o.tx; re(); }),
      o.tx === 'karaoke' || o.tx === 'caixa' ? color('Cor do destaque', o.hlColor || '#ffcf3f', (v) => { o.hlColor = v; ch(); }) : null,
      o.tx && !/karaoke|caixa|onda/.test(o.tx) ? slider('Tempo entre uma e outra', o.txStep ?? (/letras|cair/.test(o.tx) ? 0.045 : 0.16), 0.01, 0.6, 0.005, (v) => { o.txStep = v; ch(); }, sec) : null,
      o.tx ? hint('O tempo segue o começo e o fim do texto na linha do tempo.') : null),
    fold('cnt', '🔢 Contador e cronômetro', !!o.cnt, select('Tipo', COUNTERS, o.cnt || '', (v) => { if (v) { o.cnt = v; o.cntFmt ||= v === 'numero' ? 'mil' : 'ms'; } else delete o.cnt; re(); }),
      o.cnt ? select('Como mostrar', COUNT_FMT.map((f) => ({ v: f.v, t: 'Ex.: ' + f.t })), o.cntFmt || 'n', (v) => { o.cntFmt = v; ch(); }) : null,
      o.cnt === 'numero' ? h('div', { class: 'grid2' }, numIn('De', o.cntFrom ?? 0, (v) => { o.cntFrom = v; }), numIn('Até', o.cntTo ?? 100, (v) => { o.cntTo = v; }), slider('Demora', o.cntDur || 2, 0.2, 20, 0.1, (v) => { o.cntDur = v; ch(); }, sec)) : null,
      o.cnt ? hint('Escreva {n} no texto para escolher onde o número fica. Ex.: "Faltam {n}".') : null)];
  }
  const setReg = (o, v) => { if (v) Object.assign(o, { reg: v, fill: false, stroke: 0, shadow: 0, opacity: 1, regAmt: o.regAmt ?? (v === 'lupa' ? 0.3 : 0.6), regSoft: o.regSoft ?? 0.15 }); else { delete o.reg; o.fill = true; } };
  function shapeBox(o) {
    return [canTrace(o.shape) ? slider('Desenhar aos poucos', o.trace || 0, 0, 8, 0.1, (v) => { o.trace = v; ch(); }, (v) => (v < 0.05 ? 'não' : sec(v))) : null,
      o.shape === 'livre' ? slider('Grossura do traço', o.pen || 0.012, 0.002, 0.08, 0.001, (v) => { o.pen = v; ch(); }, (v) => String(Math.round(v * 1000))) : null,
      /^progresso/.test(o.shape) ? hint('Enche do começo ao fim do tempo desta forma na linha do tempo.') : null,
      ['setaCurva', 'setaMao', 'circuloMao', 'cantos', 'progressoAnel'].includes(o.shape) ? slider('Espessura', o.ring ?? 0.25, 0.03, 0.9, 0.01, (v) => { o.ring = v; ch(); }, pct) : null,
      fold('reg', '🔍 Mudar o que está embaixo (desfocar, lupa…)', !!o.reg, select('O que esta área faz', [{ v: '', t: 'Nada (forma comum)' }, ...REGIONS.map((r) => ({ v: r.v, t: r.ic + ' ' + r.t + ': ' + r.d }))], o.reg || '', (v) => { setReg(o, v); re(); }),
        o.reg ? h('div', { class: 'grid2' }, slider('Força', o.regAmt ?? 0.6, 0.05, 1, 0.01, (v) => { o.regAmt = v; ch(); }, pct), slider('Borda suave', o.regSoft ?? 0.15, 0, 1, 0.01, (v) => { o.regSoft = v; ch(); }, pct)) : null)];
  }
  function newShape(shape, o = {}) { const sc = A.state.scene, n = { ...A.newLayer('forma'), shape, ...o }; sc.layers.push(n); vid.sel = { k: 'layer', id: n.id }; vid.panel = true; return n; }
  function specialTiles() {
    const tile = (ic, t, d, fn) => h('button', { type: 'button', class: 'vfxtile', title: d, onclick: fn }, h('span', {}, ic), h('small', {}, t));
    return [h('span', { class: 'wgroup' }, 'Áreas especiais'), h('div', { class: 'vfxgrid regtiles' }, REGIONS.map((r) => tile(r.ic, r.t, r.d, () => { const n = newShape('elipse', { w: 0.35, h: 0.35 }); setReg(n, r.v); re(); toast(r.t + ': arraste na prévia até o lugar certo. Em Animação dá para seguir um ponto que se move.'); })), tile('✍️', 'Desenhar à mão', 'Risque direto na prévia', () => draw()))];
  }

  // ---------------------------------------------------------------- desenhar na prévia
  function draw() {
    if (vid.drawing) return; A.previewPause(); vid.sel = null; vid.big = false; A.renderVideo();
    const cv = A.canvas(), box = cv.parentElement, strokes = [], pen = { c: vid.penC || '#ffcf3f', w: vid.penW || 0.012 }; vid.drawing = true; cv.classList.add('drawing');
    const ov = h('canvas', { class: 'drawing', width: cv.width, height: cv.height, style: `position:absolute;left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${cv.offsetWidth}px;height:${cv.offsetHeight}px;z-index:7;touch-action:none` }), g = ov.getContext('2d'), M = Math.min(cv.width, cv.height);
    const paint = () => { g.clearRect(0, 0, ov.width, ov.height); g.strokeStyle = pen.c; g.lineWidth = pen.w * M; g.lineCap = g.lineJoin = 'round'; for (const s of strokes) { g.beginPath(); s.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]); g.stroke(); } };
    const pt = (e) => { const r = ov.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * ov.width, ((e.clientY - r.top) / r.height) * ov.height]; }; let on = null;
    ov.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ov.setPointerCapture(e.pointerId); on = [pt(e)]; strokes.push(on); paint(); });
    ov.addEventListener('pointermove', (e) => { if (!on) return; const p = pt(e), l = on[on.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) { on.push(p); paint(); } }); const up = () => { on = null; }; ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
    const end = (ok) => {
      ov.remove(); bar.remove(); vid.drawing = false; cv.classList.remove('drawing'); document.removeEventListener('keydown', esc, true); if (!ok || !strokes.length) { A.renderVideo(); return; }
      const all = strokes.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(4, x1 - x0), hh = Math.max(4, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = (v) => Math.round(v * 1000) / 1000;
      const smooth = (s) => s.map((p, i) => (i && i < s.length - 1 ? [(s[i - 1][0] + 2 * p[0] + s[i + 1][0]) / 4, (s[i - 1][1] + 2 * p[1] + s[i + 1][1]) / 4] : p));
      const pts = strokes.map((s) => smooth(smooth(s)).map(([x, y]) => [r((x - cx) / (w / 2)), r((y - cy) / (hh / 2))])), L = A.previewLen(), t = A.previewTime();
      newShape('livre', { pts, pen: pen.w, w: r(w / M), h: r(hh / M), x: r(cx / cv.width), y: r(cy / cv.height), color: pen.c, size: 1, trace: Math.min(2, 0.4 + all.length / 90), shadow: 0, opacity: 1, ...(t > 0.1 ? { t0: Math.round(t * 100) / 100, t1: Math.min(L, t + 5) >= L - 0.05 ? null : Math.round((t + 5) * 100) / 100 } : {}) }); re(); toast('Desenho pronto. Ele aparece aos poucos; dá para mudar cor, grossura e tempo.');
    };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } }; document.addEventListener('keydown', esc, true);
    const bar = h('div', { class: 'drawbar' }, h('input', { type: 'color', value: pen.c, 'aria-label': 'Cor do traço', oninput: (e) => { pen.c = vid.penC = e.target.value; paint(); } }), h('input', { type: 'range', min: 0.003, max: 0.05, step: 0.001, value: pen.w, 'aria-label': 'Grossura', oninput: (e) => { pen.w = vid.penW = +e.target.value; paint(); } }),
      btn('↶', () => { strokes.pop(); paint(); }, 'ghost small', { title: 'Desfazer o último risco', 'aria-label': 'Desfazer o último risco' }), btn('Pronto', () => end(true), 'primary small'), btn('Cancelar', () => end(false), 'ghost small'));
    box.append(ov); (innerWidth < 1200 ? document.body : box).append(bar); toast('Risque na prévia e toque em Pronto.');
  }

  // ---------------------------------------------------------------- seguir um ponto do vídeo
  async function follow(o) {
    if (vid.tracking) return; A.previewPause(); const L = A.previewLen(), t0 = A.previewTime(), [a, b] = A.elSpan(o, L), end = Math.min(b, t0 + 60), step = 0.1, n = Math.floor((end - t0) / step); if (t0 < a || n < 3) { toast('Pare o cursor onde o elemento já aparece.'); return; }
    vid.tracking = true; const say = (p) => toast(`Seguindo o ponto… ${Math.round(p * 100)}%`, 4000); say(0); let rd = null;
    try {
      const MB = await import('../../vendor/mediabunny.min.mjs'), [W, H] = A.FORMATS[A.state.aspect || '16:9'].ar, k = 320 / Math.max(W, H), w = Math.round(W * k), hh = Math.round(H * k), times = Array.from({ length: n }, (_, i) => t0 + i * step), cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const g = cv.getContext('2d', { willReadFrequently: true });
      rd = await A.bgSource().exportReader(MB, L, times, { w: w * 2, h: hh * 2 }); const sc = { ...A.state.scene, bg: { ...A.state.scene.bg, grain: 0 }, layers: [], fx: [] }, p0 = A.posed(o, t0, L);
      const pts = await track(async (i) => { const l = await rd.next(i); if (!l) return null; A.drawScene(g, w, hh, times[i], L, A.EMPTY_FD, sc, l); return cv; }, n, p0.x, p0.y, { onProgress: say });
      if (pts.length < 4) { toast('Perdi o ponto logo no começo. Coloque o centro do elemento em algo com contraste (um olho, um logotipo) e tente de novo.', 7000); return; }
      const keep = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const l = keep[keep.length - 1], nx = pts[i + 1], u = (i - l.i) / (nx.i - l.i); if (Math.hypot(pts[i].x - (l.x + (nx.x - l.x) * u), pts[i].y - (l.y + (nx.y - l.y) * u)) > 0.0015 || pts[i].i - l.i >= 10) keep.push(pts[i]); } keep.push(pts[pts.length - 1]);
      const te = times[keep[keep.length - 1].i]; o.kf = [...(o.kf || []).filter((q) => q.t < t0 - 0.05 || q.t > te + 0.05), ...keep.map((p) => ({ t: Math.round(times[p.i] * 100) / 100, x: Math.round(p.x * 1e4) / 1e4, y: Math.round(p.y * 1e4) / 1e4, size: p0.size ?? 1, rot: p0.rot || 0, opacity: p0.opacity ?? 1, e: 'linear' }))].sort((x, y) => x.t - y.t); o.kfLoop = false;
      re(); toast(pts.length < n ? `Segui até ${fmtTime(te)} e perdi o ponto ali. Vá até esse tempo, acerte a posição e toque em Seguir de novo.` : 'Pronto: o elemento acompanha o ponto.', 7000);
    } catch (e) { console.warn(e); toast('Não consegui seguir: ' + e.message, 6000); } finally { rd?.close?.(); vid.tracking = false; }
  }
  const trackBox = (o) => h('div', { class: 'pgroup' }, h('span', { class: 'wgroup' }, '🎯 Seguir algo que se move'), hint('Ponha o centro deste elemento em cima do que quer seguir (rosto, objeto), no ponto em que começa, e toque em Seguir.'), btn('🎯 Seguir a partir daqui', () => follow(o), 'small trackbtn'));

  // ---------------------------------------------------------------- tela dividida
  function applySplit(cells) {
    const L = A.previewLen(), t = A.previewTime(), l = A.state.scene.layers.filter((o) => o.type === 'imagem' && o.mediaId && A.elSpan(o, L)[0] <= t + 0.05 && A.elSpan(o, L)[1] > t); if (l.length < cells.length) { const n = cells.length - l.length; A.toastAct(`Falta${n > 1 ? 'm' : ''} ${n} ${n > 1 ? 'imagens ou vídeos' : 'imagem ou vídeo'} por cima. Adicione e toque no modelo de novo.`, 'Adicionar', () => A.pickOverlayFiles()); return; }
    const cv = A.canvas(), W = cv.width, H = cv.height, M = Math.min(W, H);
    cells.forEach(([x, y, w, hh], i) => { const o = l[i]; Object.assign(o, { cropL: 0, cropR: 0, cropT: 0, cropB: 0, rot: 0, mask: 'nenhuma' }); delete o.kf; const [w1, h1] = A.imageSize({ ...o, size: 1 }, M), ar = (w * W) / (hh * H), r = w1 / h1; if (r > ar) o.cropL = o.cropR = Math.round((1 - ar / r) * 500) / 1000; else o.cropT = o.cropB = Math.round((1 - r / ar) * 500) / 1000; const [w2] = A.imageSize({ ...o, size: 1 }, M); Object.assign(o, { size: Math.round(((w * W) / w2) * 1.002 * 1e4) / 1e4, x: x + w / 2, y: y + hh / 2 }); });
    re(); toast('Tela dividida. Cada parte continua sendo um item seu: dá para mexer em qualquer uma.');
  }
  const splitBox = () => h('div', {}, h('span', { class: 'wgroup' }, 'Dividir a tela'), h('div', { class: 'vfxgrid small splitgrid' }, LAYOUTS.map(([ic, t, c]) => h('button', { type: 'button', class: 'vfxtile', onclick: () => applySplit(c) }, h('span', {}, ic), h('small', {}, t)))), hint('Encaixa na tela as imagens e os vídeos por cima que aparecem no ponto do cursor.'));

  // ---------------------------------------------------------------- legendas: arquivo e lista
  function capTools(style) {
    const sc = A.state.scene, L = A.previewLen(), caps = sc.layers.filter((l) => l.cap).sort((a, b) => (a.t0 || 0) - (b.t0 || 0));
    const inp = h('input', { type: 'file', accept: '.srt,.vtt,text/plain', class: 'hidden', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const l = parseSrt(await f.text()); if (!l.length) { toast('Não achei legendas nesse arquivo.'); return; } const ok = l.filter((c) => c.t0 < L); sc.layers = sc.layers.filter((x) => !x.cap); for (const c of ok) sc.layers.push({ ...A.newLayer('texto'), ...JSON.parse(JSON.stringify(style)), text: c.text, t0: Math.round(c.t0 * 100) / 100, t1: Math.round(Math.min(L, c.t1) * 100) / 100, cap: true }); vid.open = { ...(vid.open || {}), caps: true }; re(); toast(`${ok.length} legendas importadas.` + (ok.length < l.length ? ` ${l.length - ok.length} ficaram depois do fim do vídeo.` : '')); } });
    const all = (fn) => { caps.forEach(fn); re(); };
    return fold('caps', `📄 Arquivo de legendas (SRT) e lista${caps.length ? ' · ' + caps.length : ''}`, false,
      h('div', { class: 'row' }, btn('📂 Importar SRT ou VTT', () => inp.click(), 'small srtin'), inp, caps.length ? btn('⬇ Baixar SRT', () => A.download(new Blob([toSrt(caps.map((c) => ({ t0: c.t0 || 0, t1: c.t1 ?? L, text: c.text })))], { type: 'text/plain' }), 'legendas.srt'), 'small') : null, btn('＋ Legenda aqui', () => { const t = Math.round(A.previewTime() * 100) / 100, n = { ...A.newLayer('texto'), ...JSON.parse(JSON.stringify(style)), text: 'Escreva aqui', t0: t, t1: Math.min(L, t + 2.5), cap: true }; sc.layers.push(n); vid.sel = { k: 'layer', id: n.id }; re(); }, 'small')),
      caps.length ? select('Animação de todas as legendas', TEXT_MOVES, caps[0].tx || '', (v) => all((c) => { if (v) c.tx = v; else delete c.tx; })) : null, caps.length && /karaoke|caixa/.test(caps[0].tx || '') ? color('Cor do destaque', caps[0].hlColor || '#ffcf3f', (v) => { for (const c of caps) c.hlColor = v; ch(); }) : null,
      caps.length ? h('div', { class: 'grid2' }, slider('Altura de todas', caps[0].y ?? 0.86, 0.05, 0.95, 0.01, (v) => { for (const c of caps) c.y = v; ch(); }, pct), slider('Tamanho de todas', caps[0].size ?? 0.3, 0.1, 1.5, 0.01, (v) => { for (const c of caps) c.size = v; ch(); }, pct)) : null,
      caps.length ? h('div', { class: 'caplist' }, caps.map((c) => h('div', { class: 'caprow' }, h('button', { type: 'button', class: 'chip small', title: 'Ir até esta legenda', onclick: () => A.seekTo((c.t0 || 0) + 0.05) }, fmtTime(c.t0 || 0)), h('input', { type: 'text', value: c.text, 'aria-label': 'Texto da legenda', onchange: (e) => { c.text = e.target.value; ch(); } }), h('button', { type: 'button', class: 'fxi', 'aria-label': 'Abrir ajustes', title: 'Abrir ajustes', onclick: () => { vid.sel = { k: 'layer', id: c.id }; A.renderVideo(); } }, '⚙')))) : null);
  }

  function scopesBox() {
    const a = h('canvas', {}), b = h('canvas', {}), c = h('canvas', {}), msg = h('p', { class: 'hint' }), box = h('div', { class: 'scopes' }, a, b, c);
    const el = fold('scopes', '📊 Medidores de cor e luz', false, box, msg, hint('Em cima: quanto há de vermelho, verde e azul do escuro (esquerda) ao claro. Embaixo: luz de cada parte da tela e direção das cores (a linha laranja é o tom de pele).'));
    const loop = () => { if (!el.isConnected) return; if (el.open && A.canvas()) { try { const r = drawScopes(A.canvas(), a, b, c); msg.textContent = r.burn > 0.03 ? `⚠️ ${pct(r.burn)} da imagem está estourada (branco puro).` : r.dark > 0.25 ? `⚠️ ${pct(r.dark)} da imagem está preta, sem detalhe.` : '✓ Luz dentro do limite.'; } catch {} } setTimeout(loop, 300); }; setTimeout(loop, 60); return el;
  }
  async function snapshot() {
    const [W, H] = A.FORMATS[A.state.aspect || '16:9'].sizes['1080p'], cv = document.createElement('canvas'); cv.width = W; cv.height = H; A.previewPause(); const t = A.previewTime(), L = A.previewLen(); await A.loadOverlays();
    A.drawScene(cv.getContext('2d', { alpha: false }), W, H, t, L, A.frameNow(t), A.state.scene, A.bgSource().previewLayers(t, L)); const bl = await new Promise((r) => cv.toBlob(r, 'image/png')); const name = `quadro-${fmtTime(t).replace(':', 'm')}s.png`, id = 'm' + Date.now(); await A.db.set('media', id, { name, type: 'image/png', blob: bl, added: Date.now() }); A.download(bl, name); toast(`Quadro salvo em PNG (${W}×${H}). Ele também está nas suas mídias, para usar na capa ou no vídeo.`, 6000);
  }
  return { textBox, shapeBox, specialTiles, draw, follow, trackBox, splitBox, applySplit, LAYOUTS, capTools, scopesBox, snapshot };
}
