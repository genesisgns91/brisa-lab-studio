// Brisa Lab Studio — v2.0: mais peças para textos e formas do vídeo.
//  - formas novas (setas curvas, balões, cantos de foco, faixa, barra de progresso, desenho à mão…);
//  - áreas que mudam a imagem de baixo (desfocar rosto, pixelar, lupa, holofote…), com qualquer forma;
//  - textos animados por palavra ou letra, karaokê e contadores.
// Tudo é peça avulsa: nada aqui é um pacote pronto.
const TAU = Math.PI * 2;
const c01 = (x) => Math.max(0, Math.min(1, x));

// ------------------------------------------------------------------ formas
const line = (ctx, p, rx, ry) => { p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * rx, y * ry)); };
const closed = (p) => (ctx, rx, ry) => { ctx.beginPath(); line(ctx, p, rx, ry); ctx.closePath(); };
/** Faixa grossa ao longo de uma linha de pontos (para formas "de traço" poderem ter cor, degradê e contorno). */
function ribbon(ctx, pts, w, cap = true) {
  if (pts.length < 2) { if (pts[0] && cap) { ctx.moveTo(pts[0][0] + w / 2, pts[0][1]); ctx.arc(pts[0][0], pts[0][1], w / 2, 0, TAU); } return; }
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / d) * w / 2, ny = ((b[0] - a[0]) / d) * w / 2; L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]); }
  ctx.moveTo(L[0][0], L[0][1]); for (const p of L) ctx.lineTo(p[0], p[1]);
  if (cap) { const z = pts[n - 1], y = pts[n - 2], a = Math.atan2(z[1] - y[1], z[0] - y[0]); ctx.arc(z[0], z[1], w / 2, a + Math.PI / 2, a - Math.PI / 2, true); }
  for (const p of R.reverse()) ctx.lineTo(p[0], p[1]);
  if (cap) { const z = pts[0], y = pts[1], a = Math.atan2(z[1] - y[1], z[0] - y[0]); ctx.arc(z[0], z[1], w / 2, a + Math.PI / 2, a - Math.PI / 2, true); }
  ctx.closePath();
}
const cut = (pts, p) => { // só a parte já desenhada do traço
  if (p >= 1) return pts; let T = 0; const d = pts.map((q, i) => (i ? (T += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1])) : 0)), lim = T * p, out = [];
  for (let i = 0; i < pts.length; i++) { if (d[i] <= lim) out.push(pts[i]); else { const a = pts[i - 1], u = (lim - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]); out.push([a[0] + (pts[i][0] - a[0]) * u, a[1] + (pts[i][1] - a[1]) * u]); break; } } return out;
};
const curve = (f, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const head = (ctx, x, y, a, s) => { ctx.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.lineTo(x + Math.cos(a + 2.35) * s, y + Math.sin(a + 2.35) * s); ctx.lineTo(x + Math.cos(a - 2.35) * s, y + Math.sin(a - 2.35) * s); ctx.closePath(); };
const rr = (ctx, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
const thick = (o, rx, ry) => Math.min(rx, ry) * (0.08 + 0.5 * (o.ring ?? 0.25));

export const MORE_SHAPES = {
  setaCurva: { name: 'Seta curva', icon: '↪️', w: 0.4, h: 0.3 }, setaDupla: { name: 'Seta dupla', icon: '↔️', w: 0.5, h: 0.2 }, setaMao: { name: 'Seta à mão', icon: '➰', w: 0.45, h: 0.3 },
  circuloMao: { name: 'Círculo à mão', icon: '⭕', w: 0.45, h: 0.32 }, sublinhado: { name: 'Sublinhado', icon: '〰️', w: 0.5, h: 0.08 }, marcaTexto: { name: 'Marca-texto', icon: '🖍️', w: 0.5, h: 0.12 },
  cantos: { name: 'Cantos de foco', icon: '⛶', w: 0.45, h: 0.35 }, certo: { name: 'Certo', icon: '✔️', w: 0.25, h: 0.22 }, errado: { name: 'Errado', icon: '✖️', w: 0.22, h: 0.22 },
  faixa: { name: 'Faixa', icon: '🎗️', w: 0.6, h: 0.16 }, etiqueta: { name: 'Etiqueta', icon: '🏷️', w: 0.45, h: 0.16 }, explosao: { name: 'Explosão', icon: '💥', w: 0.45, h: 0.35 }, balaoPensar: { name: 'Pensamento', icon: '💭', w: 0.4, h: 0.34 },
  alfinete: { name: 'Alfinete de mapa', icon: '📍', w: 0.18, h: 0.26 }, play: { name: 'Play', icon: '▶️', w: 0.2, h: 0.2 }, sino: { name: 'Sino', icon: '🔔', w: 0.2, h: 0.22 }, joinha: { name: 'Joinha', icon: '👍', w: 0.22, h: 0.22 },
  progresso: { name: 'Barra de progresso', icon: '▰', w: 1.2, h: 0.03 }, progressoAnel: { name: 'Anel de progresso', icon: '⏳', w: 0.3, h: 0.3 }, livre: { name: 'Desenho à mão', icon: '✍️', hidden: true },
};
const HAND = {
  setaMao: (rx, ry) => curve((u) => [(-1 + 1.75 * u) * rx, (0.55 - 1.5 * Math.sin(u * Math.PI * 0.75) + 0.75 * u) * ry]),
  circuloMao: (rx, ry) => curve((u) => { const a = -2.2 + u * 7.1, k = 0.9 + 0.1 * Math.sin(a * 0.7); return [Math.cos(a) * rx * k * (1 - 0.06 * u), Math.sin(a) * ry * k]; }, 70),
  sublinhado: (rx, ry) => curve((u) => [(-1 + 2 * u) * rx, Math.sin(u * 9) * ry * 0.35 * (1 - u * 0.4)], 50),
  setaCurva: (rx, ry) => curve((u) => { const a = Math.PI * (1 - 0.92 * u); return [Math.cos(a) * rx * 0.85, ry * 0.7 - Math.sin(a) * ry * 1.35]; }),
};
const DRAW = {
  setaDupla: closed([[-1, 0], [-0.55, -1], [-0.55, -0.38], [0.55, -0.38], [0.55, -1], [1, 0], [0.55, 1], [0.55, 0.38], [-0.55, 0.38], [-0.55, 1]]),
  certo: closed([[-1, 0.1], [-0.68, -0.25], [-0.28, 0.2], [0.7, -0.95], [1, -0.6], [-0.26, 0.95]]),
  errado: closed([[-1, -0.65], [-0.65, -1], [0, -0.35], [0.65, -1], [1, -0.65], [0.35, 0], [1, 0.65], [0.65, 1], [0, 0.35], [-0.65, 1], [-1, 0.65], [-0.35, 0]]),
  faixa: closed([[-1, -0.6], [1, -0.6], [0.88, 0.1], [1, 0.8], [-1, 0.8], [-0.88, 0.1]]),
  etiqueta: closed([[-1, 0], [-0.8, -1], [1, -1], [1, 1], [-0.8, 1]]),
  marcaTexto: closed([[-1, -0.7], [0.96, -1], [1, 0.75], [-0.97, 1]]),
  explosao: (ctx, rx, ry) => { ctx.beginPath(); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i * TAU) / 26, k = i % 2 ? 0.66 + 0.06 * Math.sin(i * 3) : 0.86 + 0.14 * Math.sin(i * 5.1); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * ry * k); } ctx.closePath(); },
  play: closed([[-0.75, -1], [1, 0], [-0.75, 1]]),
  balaoPensar: (ctx, rx, ry) => { ctx.beginPath(); for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU, k = 0.8 + 0.2 * Math.abs(Math.sin(a * 4.5)); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, (-0.25 + Math.sin(a) * 0.75 * k) * ry); } ctx.closePath(); for (const [x, y, r] of [[-0.5, 0.7, 0.14], [-0.74, 0.93, 0.07]]) { ctx.moveTo((x + r) * rx, y * ry); ctx.ellipse(x * rx, y * ry, r * rx, r * ry, 0, 0, TAU); } },
  alfinete: (ctx, rx, ry) => { const r = Math.min(rx, ry * 0.7), cy = -ry + r; ctx.beginPath(); ctx.arc(0, cy, r, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(0, ry); ctx.closePath(); ctx.moveTo(r * 0.4, cy); ctx.arc(0, cy, r * 0.4, 0, TAU); },
  sino: (ctx, rx, ry) => { ctx.beginPath(); ctx.moveTo(-rx, ry * 0.55); ctx.quadraticCurveTo(-rx * 0.7, ry * 0.3, -rx * 0.68, -ry * 0.2); ctx.quadraticCurveTo(-rx * 0.6, -ry * 0.85, 0, -ry * 0.9); ctx.quadraticCurveTo(rx * 0.6, -ry * 0.85, rx * 0.68, -ry * 0.2); ctx.quadraticCurveTo(rx * 0.7, ry * 0.3, rx, ry * 0.55); ctx.closePath(); ctx.moveTo(rx * 0.28, ry * 0.7); ctx.arc(0, ry * 0.7, rx * 0.28, 0, Math.PI); ctx.closePath(); },
  joinha: (ctx, rx, ry) => { ctx.beginPath(); rr(ctx, -rx, -ry * 0.1, rx * 0.42, ry * 1.1, rx * 0.08); ctx.moveTo(-rx * 0.45, -ry * 0.05); ctx.quadraticCurveTo(rx * 0.0, -ry * 0.4, rx * 0.02, -ry * 0.95); ctx.quadraticCurveTo(rx * 0.42, -ry * 1.05, rx * 0.36, -ry * 0.2); ctx.lineTo(rx * 0.85, -ry * 0.2); ctx.quadraticCurveTo(rx * 1.08, -ry * 0.05, rx * 0.92, ry * 0.25); ctx.lineTo(rx * 0.72, ry * 0.85); ctx.quadraticCurveTo(rx * 0.65, ry, rx * 0.4, ry); ctx.lineTo(-rx * 0.45, ry * 0.92); ctx.closePath(); },
  cantos: (ctx, rx, ry, o) => { const t = thick(o, rx, ry) * 0.5, l = Math.min(rx, ry) * 0.55; ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = sx * rx, y = sy * ry; ctx.moveTo(x, y); ctx.lineTo(x - sx * l, y); ctx.lineTo(x - sx * l, y - sy * t); ctx.lineTo(x - sx * t, y - sy * t); ctx.lineTo(x - sx * t, y - sy * l); ctx.lineTo(x, y - sy * l); ctx.closePath(); } },
  progresso: (ctx, rx, ry, o) => { const p = c01(o._p ?? 0.6); ctx.beginPath(); rr(ctx, -rx, -ry, Math.max(ry * 0.2, 2 * rx * p), 2 * ry, (o.radius ?? 0) * ry); },
  progressoAnel: (ctx, rx, ry, o) => { const r = Math.min(rx, ry), r2 = r * (1 - Math.max(0.05, Math.min(0.9, o.ring ?? 0.25))), a = -Math.PI / 2, b = a + TAU * Math.max(0.002, c01(o._p ?? 0.7)); ctx.beginPath(); ctx.arc(0, 0, r, a, b); ctx.arc(0, 0, r2, b, a, true); ctx.closePath(); },
  livre: (ctx, rx, ry, o) => { ctx.beginPath(); const all = o.pts || [], n = all.length, tr = o._tr ?? 1, w = Math.max(1, (o.pen || 0.012) * (o._M || 1080)); all.forEach((s, i) => { const p = c01(tr * n - i); if (p <= 0) return; ribbon(ctx, cut(s.map(([x, y]) => [x * rx, y * ry]), p), w); }); },
};
/** Desenha a forma nova no contexto (só o caminho). Devolve false se a forma não é daqui. */
export function morePath(ctx, o, w, h) {
  const rx = w / 2, ry = h / 2, H = HAND[o.shape];
  if (H) {
    const t = o.shape === 'sublinhado' ? Math.max(1.5, ry * 0.45) : thick(o, rx, ry) * 0.55, pts = cut(H(rx, ry), c01(o._tr ?? 1)); ctx.beginPath(); ribbon(ctx, pts, t);
    if (/^seta/.test(o.shape) && (o._tr ?? 1) > 0.12 && pts.length > 2) { const z = pts[pts.length - 1], y = pts[Math.max(0, pts.length - 4)]; const g = Math.atan2(z[1] - y[1], z[0] - y[0]), k = t * 2.6; head(ctx, z[0] + Math.cos(g) * k * 0.7, z[1] + Math.sin(g) * k * 0.7, g, k); }
    return true;
  }
  if (!DRAW[o.shape]) return false; DRAW[o.shape](ctx, rx, ry, o); return true;
}
/** Formas que podem ser "desenhadas na hora" (o traço aparece aos poucos). */
export const canTrace = (s) => !!HAND[s] || s === 'livre';
export const usesTime = (s) => s === 'progresso' || s === 'progressoAnel' || canTrace(s);
/** Dados de tempo que as formas novas usam: progresso (0..1) e quanto do traço já apareceu. */
export function shapeTime(o, t, a, b, M) {
  if (!usesTime(o.shape)) return o;
  return { ...o, _M: M * (o.size ?? 1), _p: c01((t - a) / Math.max(0.05, b - a)), _tr: canTrace(o.shape) && o.trace > 0 ? c01((t - a) / o.trace) : 1 };
}

// ------------------------------------------------------------------ áreas que mudam a imagem de baixo
export const REGIONS = [
  { v: 'borrar', t: 'Desfocar', ic: '🌫️', d: 'Esconde rosto, placa ou nome' }, { v: 'pixel', t: 'Pixelar', ic: '🟦', d: 'Quadradinhos (censura)' }, { v: 'lupa', t: 'Lupa', ic: '🔍', d: 'Aumenta o que está embaixo' },
  { v: 'holofote', t: 'Holofote', ic: '🔦', d: 'Escurece o resto da tela' }, { v: 'focoArea', t: 'Só isto em foco', ic: '🎯', d: 'Desfoca o resto da tela' }, { v: 'corArea', t: 'Só isto colorido', ic: '🎨', d: 'O resto fica preto e branco' },
  { v: 'claro', t: 'Clarear área', ic: '💡', d: 'Ilumina esse pedaço' }, { v: 'inverterArea', t: 'Inverter cores', ic: '◑', d: 'Negativo nesse pedaço' },
];
const bufs = new Map();
function buf(k, w, h) { let c = bufs.get(k); if (!c) bufs.set(k, (c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'))); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, w, h); return [c, g]; }
/** ctx já está na posição/giro da forma; path(c) desenha o contorno dela. */
export function drawRegion(ctx, o, w, h, S, path) {
  const cv = ctx.canvas, W = cv.width, H = cv.height, k = o.regAmt ?? 0.6, T = ctx.getTransform(), alpha = ctx.globalAlpha, soft = (o.regSoft ?? 0.15) * 60 * S;
  const outside = o.reg === 'holofote' || o.reg === 'focoArea' || o.reg === 'corArea';
  const [a, g] = buf('img', W, H);
  if (o.reg === 'pixel') { const n = Math.max(3, Math.round((6 + k * 54) * S)), sw = Math.max(1, Math.round(W / n)), sh = Math.max(1, Math.round(H / n)); const [s, q] = buf('px', sw, sh); q.imageSmoothingEnabled = true; q.drawImage(cv, 0, 0, sw, sh); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, W, H); g.imageSmoothingEnabled = true; }
  else if (o.reg === 'lupa') { const z = 1 + k * 3; g.setTransform(z, 0, 0, z, T.e * (1 - z), T.f * (1 - z)); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); }
  else if (o.reg === 'holofote') { g.drawImage(cv, 0, 0); g.fillStyle = `rgba(0,0,0,${0.25 + 0.7 * k})`; g.fillRect(0, 0, W, H); }
  else { const f = { borrar: `blur(${((8 + k * 60) * S).toFixed(1)}px)`, focoArea: `blur(${((4 + k * 30) * S).toFixed(1)}px)`, corArea: `grayscale(${Math.min(1, 0.4 + k)})`, claro: `brightness(${(1 + k * 0.9).toFixed(2)})`, inverterArea: `invert(${(0.5 + k / 2).toFixed(2)})` }[o.reg] || 'none';
    if (/blur/.test(f)) { const p = Math.round(60 * S) + 8; g.filter = f; g.drawImage(cv, 0, 0, W, H, -p, -p, W + 2 * p, H + 2 * p); g.drawImage(cv, 0, 0); } else { g.filter = f; g.drawImage(cv, 0, 0); } g.filter = 'none'; }
  const [m, mg] = buf('mask', W, H);
  if (outside) { mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H); mg.globalCompositeOperation = 'destination-out'; }
  mg.setTransform(T); if (soft > 0.5) mg.filter = `blur(${soft.toFixed(1)}px)`; mg.fillStyle = '#000'; path(mg); mg.fill('evenodd');
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.shadowColor = 'transparent'; ctx.drawImage(a, 0, 0); ctx.restore();
}

// ------------------------------------------------------------------ textos animados e contadores
export const TEXT_MOVES = [
  { v: '', t: 'Sem animação por palavra' }, { v: 'palavras', t: 'Palavra por palavra (sobe)' }, { v: 'pop', t: 'Palavra por palavra (pop)' }, { v: 'letras', t: 'Letra por letra (aparece)' }, { v: 'cair', t: 'Letra por letra (cai)' },
  { v: 'onda', t: 'Letras em onda' }, { v: 'karaoke', t: 'Karaokê (muda a cor da palavra)' }, { v: 'caixa', t: 'Destaque atrás da palavra falada' },
];
export const COUNTERS = [{ v: '', t: 'Sem contador' }, { v: 'regressiva', t: 'Contagem regressiva' }, { v: 'progressiva', t: 'Cronômetro (tempo passando)' }, { v: 'numero', t: 'Número que sobe (de… até…)' }];
export const COUNT_FMT = [{ v: 'n', t: '10' }, { v: 'n1', t: '10,5' }, { v: 'ms', t: '0:10' }, { v: 'mil', t: '1.000' }, { v: 'pct', t: '10%' }, { v: 'rs', t: 'R$ 10,00' }];
function fmtCount(v, f) {
  if (f === 'ms') { const s = Math.max(0, Math.floor(v + 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  if (f === 'n1') return v.toFixed(1).replace('.', ','); if (f === 'mil') return Math.round(v).toLocaleString('pt-BR'); if (f === 'pct') return Math.round(v) + '%';
  if (f === 'rs') return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return String(Math.round(v));
}
/** O texto com o contador já no valor do instante t. Use {n} no texto para escolher onde o número entra. */
export function counterText(o, t, a, b) {
  if (!o.cnt) return o.text; let v;
  if (o.cnt === 'regressiva') v = o.cntFmt === 'n1' ? Math.max(0, b - t) : Math.ceil(Math.max(0, b - t) - 1e-4); else if (o.cnt === 'progressiva') v = o.cntFmt === 'n1' ? t - a : Math.floor(t - a + 1e-4);
  else { const u = c01((t - a) / Math.max(0.1, Math.min(b - a, o.cntDur || 2))); v = (o.cntFrom || 0) + ((o.cntTo ?? 100) - (o.cntFrom || 0)) * (1 - Math.pow(1 - u, 3)); }
  const s = fmtCount(v, o.cntFmt || 'n'); return /\{n\}/.test(o.text) ? o.text.replace(/\{n\}/g, s) : s;
}
/**
 * Divide as linhas em palavras ou letras com a posição de cada uma. Devolve { glyph, outline, over } para o
 * desenho do texto: cada pedaço entra na sua hora. over(ctx) pinta o karaokê por cima.
 */
export function textMove(ctx, o, lines, { top, lh, px, t, a, b }) {
  const byLetter = o.tx === 'letras' || o.tx === 'cair' || o.tx === 'onda', units = [], al = o.align || 'center';
  lines.forEach((ln, i) => {
    const W = ctx.measureText(ln).width, x0 = al === 'left' ? 0 : al === 'right' ? -W : -W / 2;
    const re = byLetter ? /\S/gu : /\S+/gu; let m; while ((m = re.exec(ln))) { const x = x0 + ctx.measureText(ln.slice(0, m.index)).width; units.push({ s: m[0], x, y: top + i * lh, w: ctx.measureText(m[0]).width }); }
  });
  const n = Math.max(1, units.length), len = Math.max(0.1, b - a), u = t - a, D = byLetter ? 0.3 : 0.38;
  const step = Math.min(o.txStep ?? (byLetter ? 0.045 : 0.16), (len * 0.7) / n), kar = o.tx === 'karaoke' || o.tx === 'caixa';
  const st = units.map((q, i) => {
    if (kar) return { a: 1, dx: 0, dy: 0, sc: 1 };
    if (o.tx === 'onda') return { a: 1, dx: 0, dy: Math.sin(u * 4.2 - i * 0.5) * px * 0.13, sc: 1 };
    const p = c01((u - i * step) / D), e = 1 - Math.pow(1 - p, 3);
    if (o.tx === 'pop') return { a: Math.min(1, p * 3), dx: 0, dy: 0, sc: p < 0.7 ? (p / 0.7) * 1.18 : 1.18 - 0.18 * ((p - 0.7) / 0.3) };
    if (o.tx === 'cair') return { a: Math.min(1, p * 2.5), dx: 0, dy: -(1 - e) * px * 0.9, sc: 1 };
    if (o.tx === 'letras') return { a: e, dx: 0, dy: 0, sc: 1 };
    return { a: e, dx: 0, dy: (1 - e) * px * 0.55, sc: 1 };
  });
  const each = (c, fn) => units.forEach((q, i) => { const s = st[i]; if (s.a <= 0.003) return; if (s.a >= 0.999 && !s.dy && s.sc === 1) { fn(q); return; } c.save(); c.globalAlpha *= s.a; const cx = q.x + q.w / 2; c.translate(cx, q.y + s.dy); c.scale(s.sc || 0.01, s.sc || 0.01); c.translate(-cx, -q.y); fn(q); c.restore(); });
  const now = kar ? Math.min(n - 1, Math.floor((u / (len * 0.96)) * n)) : -1;
  return {
    under(c) { const q = o.tx === 'caixa' && units[now]; if (!q) return; const p = px * 0.16; c.save(); c.fillStyle = o.hlColor || '#ffcf3f'; c.beginPath(); rr(c, q.x - p, q.y - px * 0.6, q.w + 2 * p, px * 1.18, px * 0.18); c.fill(); c.restore(); },
    glyph: (c, style) => { c.textAlign = 'left'; c.fillStyle = style; each(c, (q) => c.fillText(q.s, q.x, q.y)); },
    outline: (c, w, style) => { c.textAlign = 'left'; c.lineJoin = 'round'; c.miterLimit = 2; c.lineWidth = w; c.strokeStyle = style; each(c, (q) => c.strokeText(q.s, q.x, q.y)); },
    over(c) { if (o.tx !== 'karaoke') return; c.save(); c.textAlign = 'left'; c.shadowColor = 'transparent'; c.fillStyle = o.hlColor || '#ffcf3f'; units.forEach((q, i) => { if (i <= now) c.fillText(q.s, q.x, q.y); }); c.restore(); },
  };
}
