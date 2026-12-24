// Brisa Lab Studio — artes (v2.0): tamanhos prontos, fundos desenhados por código e modelos para vários segmentos.
// O padrão do canal (Do manual, Manuscrita…) continua em capa-editor.js; aqui ficam os pontos de partida para o resto.
import { mk } from './ajustes.js';

export const SIZE_GROUPS = [
  ['YouTube e vídeo', [['Capa de vídeo (thumbnail)', 1280, 720], ['Full HD', 1920, 1080], ['Capa de canal', 2560, 1440], ['Shorts, Reels, TikTok', 1080, 1920], ['Tela final / 4K', 3840, 2160]]],
  ['Redes sociais', [['Post quadrado', 1080, 1080], ['Post retrato', 1080, 1350], ['Story', 1080, 1920], ['Pinterest', 1000, 1500], ['Capa do Facebook', 1640, 624], ['Capa do X', 1500, 500], ['Capa do LinkedIn', 1584, 396], ['Banner da Twitch', 1200, 480], ['Foto de perfil', 800, 800]]],
  ['Música e podcast', [['Capa de álbum / single', 3000, 3000], ['Capa de podcast', 3000, 3000], ['Spotify Canvas (imagem)', 1080, 1920]]],
  ['Impressos', [['Folha A4 em pé', 2480, 3508], ['Folha A4 deitada', 3508, 2480], ['Panfleto A5', 1748, 2480], ['Cartão de visita', 1063, 591], ['Convite 10×15 cm', 1181, 1772], ['Capa de livro / e-book', 1600, 2560]]],
  ['Marca e tela', [['Logotipo (fundo transparente)', 1200, 1200, 'nada'], ['Figurinha (fundo transparente)', 512, 512, 'nada'], ['Papel de parede do PC', 2560, 1440], ['Papel de parede do celular', 1440, 3120], ['Slide de apresentação', 1920, 1080]]],
];
export const MAX_SIDE = 6000;

export const PATTERNS = [['bolinhas', 'Bolinhas'], ['listras', 'Listras'], ['xadrez', 'Xadrez'], ['grade', 'Quadriculado'], ['raios', 'Raios de sol'], ['ondas', 'Ondas'], ['triangulos', 'Triângulos'], ['confete', 'Confete'], ['estrelas', 'Céu estrelado'], ['bokeh', 'Luzes desfocadas'], ['malha', 'Cores fundidas'], ['papel', 'Papel com textura']];
const rgb = (hex) => { const n = parseInt(String(hex || '#000').replace('#', '').slice(0, 6), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgba = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Fundo degradê: 2 ou 3 cores, reto (com ângulo) ou redondo. */
export function drawGradient(g, W, H, b) {
  const cs = b.use3 ? [b.color, b.color3 || '#ff7ad9', b.color2] : [b.color, b.color2 || '#6C78A0']; let q;
  if (b.gradKind === 'radial') q = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
  else { const a = (b.ang ?? 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r = (Math.abs(W * c) + Math.abs(H * s)) / 2; q = g.createLinearGradient(W / 2 - c * r, H / 2 - s * r, W / 2 + c * r, H / 2 + s * r); }
  cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
}
export function drawPattern(g, W, H, b) {
  const M = Math.min(W, H), s = M * (0.02 + (b.padSize ?? 0.3) * 0.28), c1 = b.color, c2 = b.color2 || '#6C78A0', R = Math.hypot(W, H), r = rng(b.padSeed || 5), k = b.pad || 'bolinhas';
  g.save(); g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2; g.strokeStyle = c2;
  if (['bolinhas', 'listras', 'xadrez', 'grade', 'ondas', 'triangulos'].includes(k)) {
    g.translate(W / 2, H / 2); g.rotate((b.ang || 0) * Math.PI / 180); const n = Math.ceil(R / 2 / s) + 1;
    if (k === 'bolinhas') for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { g.beginPath(); g.arc((x + (y & 1 ? 0.5 : 0)) * s, y * s, s * 0.22, 0, 7); g.fill(); }
    if (k === 'listras') for (let x = -n; x <= n; x++) if (x & 1) g.fillRect(x * s, -R, s, R * 2);
    if (k === 'xadrez') for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if ((x + y) & 1) g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
    if (k === 'grade') { g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); for (let x = -n; x <= n; x++) { g.moveTo(x * s, -R); g.lineTo(x * s, R); g.moveTo(-R, x * s); g.lineTo(R, x * s); } g.stroke(); }
    if (k === 'ondas') { g.lineWidth = s * 0.22; for (let y = -n; y <= n; y++) { g.beginPath(); for (let x = -R / 2; x <= R / 2; x += s / 8) g.lineTo(x, y * s + Math.sin(x / s * 3.1416) * s * 0.28); g.stroke(); } }
    if (k === 'triangulos') for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { g.globalAlpha = 0.15 + r() * 0.75; const o = y & 1 ? s / 2 : 0; g.beginPath(); g.moveTo(x * s + o, y * s); g.lineTo((x + 1) * s + o, y * s); g.lineTo((x + 0.5) * s + o, (y + 1) * s); g.closePath(); g.fill(); }
  } else if (k === 'raios') {
    g.translate(W / 2, H * (b.padY ?? 0.5)); g.rotate((b.ang || 0) * Math.PI / 180); const n = Math.max(6, Math.round(34 - (b.padSize ?? 0.3) * 28));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a, a + Math.PI / n); g.closePath(); g.fill(); }
  } else if (k === 'confete') {
    const cs = [c2, '#ffd166', '#ef476f', '#06d6a0', '#4d96ff']; for (let i = 0; i < 260 * (1.3 - (b.padSize ?? 0.3)); i++) { g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 7); g.fillStyle = cs[i % 5]; const q = s * (0.12 + r() * 0.2); if (i % 3) g.fillRect(-q, -q * 0.4, q * 2, q * 0.8); else { g.beginPath(); g.arc(0, 0, q * 0.6, 0, 7); g.fill(); } g.restore(); }
  } else if (k === 'estrelas') {
    for (let i = 0; i < 520; i++) { const q = M * 0.0012 * (0.6 + r() ** 4 * 5) * (0.6 + (b.padSize ?? 0.3) * 1.6); g.globalAlpha = 0.25 + r() * 0.75; g.beginPath(); g.arc(r() * W, r() * H, q, 0, 7); g.fill(); }
  } else if (k === 'bokeh') {
    for (let i = 0; i < 46; i++) { const q = s * (0.35 + r() * 1.1), x = r() * W, y = r() * H, a = 0.06 + r() * 0.22; const z = g.createRadialGradient(x, y, q * 0.7, x, y, q); z.addColorStop(0, rgba(c2, a)); z.addColorStop(0.85, rgba(c2, a * 1.5)); z.addColorStop(1, rgba(c2, 0)); g.fillStyle = z; g.fillRect(x - q, y - q, q * 2, q * 2); }
  } else if (k === 'malha') {
    const cs = [c2, b.color3 || '#ff7ad9', c1, c2, b.color3 || '#ff7ad9']; for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H, q = M * (0.45 + (b.padSize ?? 0.3)) * (0.7 + r() * 0.6), z = g.createRadialGradient(x, y, 0, x, y, q); z.addColorStop(0, rgba(cs[i % 5], 0.8)); z.addColorStop(1, rgba(cs[i % 5], 0)); g.fillStyle = z; g.fillRect(0, 0, W, H); }
  } else if (k === 'papel') {
    const t = mk(180, 180), q = t.getContext('2d'), im = q.createImageData(180, 180); for (let i = 0; i < im.data.length; i += 4) { const v = r(); [im.data[i], im.data[i + 1], im.data[i + 2]] = rgb(c2); im.data[i + 3] = v * v * 70 * (0.4 + (b.padSize ?? 0.3) * 2); } q.putImageData(im, 0, 0);
    for (const z of [1, 3.7]) { g.save(); g.globalAlpha = z === 1 ? 1 : 0.6; const p = g.createPattern(t, 'repeat'); g.scale(z * M / 900, z * M / 900); g.fillStyle = p; g.fillRect(0, 0, W * 900 / M, H * 900 / M); g.restore(); }
  }
  g.restore();
}

// ------------------------------------------------------------------ modelos
/** Modelos gerais. "bg" só entra quando a arte ainda não tem uma foto. */
export const ART_TEMPLATES = [
  { v: 'impacto', t: 'Thumbnail de impacto', d: 'Frase forte, seta e foto' }, { v: 'promo', t: 'Promoção', d: 'Oferta com selo de desconto' }, { v: 'evento', t: 'Show ou evento', d: 'Data, nome e local' },
  { v: 'frase', t: 'Frase', d: 'Citação com autor' }, { v: 'album', t: 'Capa de álbum', d: 'Moldura fina e artista' }, { v: 'podcast', t: 'Podcast', d: 'Título em bloco e play' },
  { v: 'colagem', t: 'Colagem de 4 fotos', d: 'Espaços para as suas fotos' }, { v: 'antes', t: 'Antes e depois', d: 'Duas fotos lado a lado' }, { v: 'dicas', t: 'Lista de dicas', d: 'Título e 3 itens' },
  { v: 'convite', t: 'Convite', d: 'Letra cursiva e moldura' }, { v: 'gamer', t: 'Jogos (neon)', d: 'Letra futurista com brilho' }, { v: 'cardapio', t: 'Comida e cardápio', d: 'Prato, nome e preço' },
  { v: 'noticia', t: 'Notícia', d: 'Faixa urgente e manchete' }, { v: 'cartao', t: 'Cartão de visita', d: 'Nome, função e contato' }, { v: 'logo', t: 'Logotipo redondo', d: 'Nome em curva e símbolo' },
];
export const isArtTemplate = (v) => ART_TEMPLATES.some((t) => t.v === v);
/** ctx = { W, H, text, shape } → { bg, items }. text(o, larguraMax) já ajusta o tamanho para caber na largura (fração de W). */
export function artTemplate(v, { W, H, text, shape }) {
  const M = Math.min(W, H), wide = W / H > 1.15, tall = H / W > 1.15, sq = !wide && !tall, sw = W / M, sh = H / M; // sw/sh: arte toda, em unidades de forma
  const T = (name, t, font, x, y, size, max, o = {}) => text({ name, text: t, font, x, y, size, italic: false, bold: false, opacity: 1, shadow: 0, ...o }, max);
  const F = (name, sp, x, y, w, h, color, o = {}) => shape({ name, shape: sp, x, y, w, h, color, opacity: 1, shadow: 0, radius: 0, ...o });
  const photo = (n, x, y, w, h, o = {}) => F('Foto ' + n, 'retangulo', x, y, w, h, ['#8aa0b8', '#b89a8a', '#9ab88a', '#a58ab8'][(n - 1) % 4], { fillMode: 'imagem', photo: true, ...o });
  if (v === 'impacto') return { bg: { src: 'padrao', pad: 'raios', color: '#ffb300', color2: '#ff7a00', padSize: 0.4 }, items: [
    photo(1, wide ? 0.76 : 0.5, wide ? 0.5 : sq ? 0.74 : 0.7, sw * (wide ? 0.4 : 0.84), sh * (wide ? 0.82 : sq ? 0.42 : 0.46), { radius: 0.12, stroke: 0.35, strokeColor: '#ffffff', shadow: 0.5 }),
    T('Linha 1', 'VOCÊ NÃO VAI', 'anton', wide ? 0.29 : 0.5, wide ? 0.26 : 0.13, 1.5, wide ? 0.5 : sq ? 0.7 : 0.86, { color: '#ffffff', stroke: 0.9, strokeColor: '#111111', shadow: 0.6 }),
    T('Linha 2', 'ACREDITAR!', 'anton', wide ? 0.29 : 0.5, wide ? 0.52 : sq ? 0.36 : 0.29, 2, wide ? 0.5 : sq ? 0.74 : 0.86, { color: '#ffe600', stroke: 0.9, strokeColor: '#111111', shadow: 0.6 }),
    F('Seta', 'setaCurva', wide ? 0.42 : sq ? 0.16 : 0.24, wide ? 0.78 : sq ? 0.55 : 0.42, sq ? 0.24 : 0.4, sq ? 0.2 : 0.28, '#e60023', { stroke: 0.2, strokeColor: '#ffffff' })] };
  if (v === 'promo') return { bg: { src: 'padrao', pad: 'raios', color: '#d90429', color2: '#ef233c', padSize: 0.35 }, items: [
    T('Chamada', 'SÓ HOJE', 'righteous', 0.5, tall ? 0.13 : sq ? 0.11 : 0.14, 0.8, 0.6, { color: '#ffffff' }), T('Título', 'MEGA OFERTA', 'anton', 0.5, tall ? 0.27 : sq ? 0.31 : 0.36, 2, 0.88, { color: '#ffffff', depth: 0.35, d3Color: '#7a0014' }),
    F('Selo', 'selo', wide ? 0.78 : 0.5, wide ? 0.72 : sq ? 0.65 : 0.57, sq ? 0.42 : 0.5, sq ? 0.42 : 0.5, '#ffd60a', { shadow: 0.4, rot: -8 }), T('Desconto', '50%\nOFF', 'anton', wide ? 0.78 : 0.5, wide ? 0.72 : sq ? 0.65 : 0.57, 0.95, 0.2 * (wide ? 1 : sq ? 1.3 : 1.6), { color: '#d90429', rot: -8, lineH: 1.05 }),
    T('Detalhe', wide ? 'Frete grátis\npara todo o Brasil' : 'Frete grátis para todo o Brasil', 'poppins', wide ? 0.33 : 0.5, wide ? 0.72 : sq ? 0.92 : 0.88, 0.5, wide ? 0.46 : 0.8, { color: '#ffffff', bold: true })] };
  if (v === 'evento') return { bg: { src: 'padrao', pad: 'malha', color: '#1a0b2e', color2: '#7b2cbf', color3: '#ff4d8d', padSize: 0.35, padSeed: 9 }, items: [
    T('Data', 'SÁBADO, 20 DE JUNHO', 'oswald', 0.5, wide ? 0.1 : 0.15, wide ? 0.5 : 0.6, 0.7, { color: '#ffd6e8', bold: true, spacing: 0.15 }), T('Nome', 'NOITE\nDE VERÃO', 'bebas', 0.5, 0.46, wide ? 2.5 : 3.2, 0.86, { color: '#ffffff', lineH: 0.95, glow: 0.35, glowColor: '#ff4d8d' }),
    F('Linha', 'linha', 0.5, wide ? 0.76 : 0.72, sw * 0.4, 0.06, '#ffffff', { opacity: 0.7 }), T('Local', 'Praça Central, às 20h', 'poppins', 0.5, 0.84, 0.55, 0.8, { color: '#ffffff' }), T('Entrada', 'ENTRADA GRATUITA', 'poppins', 0.5, 0.93, 0.34, 0.6, { color: '#ffd166', bold: true, spacing: 0.1 })] };
  if (v === 'frase') return { bg: { src: 'degrade', color: '#264653', color2: '#2a9d8f', ang: 60 }, items: [
    T('Aspas', '“', 'abril', 0.5, 0.2, 2.6, 0.4, { color: '#e9c46a' }), T('Frase', 'Escreva aqui\numa frase que\ninspire alguém.', 'playfair', 0.5, 0.52, 1.1, 0.8, { color: '#ffffff', lineH: 1.3 }),
    F('Linha', 'linha', 0.5, 0.79, 0.2, 0.06, '#e9c46a'), T('Autor', 'Seu nome', 'montserrat', 0.5, 0.87, 0.42, 0.6, { color: '#ffffff', spacing: 0.15, upper: true })] };
  if (v === 'album') return { bg: { src: 'padrao', pad: 'malha', color: '#0d1b2a', color2: '#415a77', color3: '#e0a458', padSize: 0.5, padSeed: 3 }, items: [
    F('Moldura', 'moldura', 0.5, 0.5, sw * 0.9, sh * 0.9, '#ffffff', { ring: 0.03, opacity: 0.85 }), T('Título', 'Horizonte', 'cinzel', 0.5, 0.46, 1.7, 0.74, { color: '#ffffff', spacing: 0.06 }), T('Artista', 'NOME DO ARTISTA', 'montserrat', 0.5, 0.6, 0.45, 0.6, { color: '#ffffff', spacing: 0.35 })] };
  if (v === 'podcast') return { bg: { src: 'cor', color: '#ffbe0b' }, items: [
    F('Círculo', 'circulo', wide ? 0.78 : 0.5, wide ? 0.5 : sq ? 0.76 : 0.72, wide ? 0.7 : sq ? 0.4 : 0.6, wide ? 0.7 : sq ? 0.4 : 0.6, '#fb5607'), F('Play', 'play', wide ? 0.79 : 0.51, wide ? 0.5 : sq ? 0.76 : 0.72, sq ? 0.16 : 0.24, sq ? 0.17 : 0.26, '#ffffff'),
    T('Nome', 'PAPO\nABERTO', 'anton', wide ? 0.32 : 0.5, wide ? 0.42 : 0.24, 2.3, wide ? 0.5 : sq ? 0.56 : 0.84, { color: '#1b1b1b', lineH: 1.05 }), T('Frase', 'conversas sem roteiro', 'poppins', wide ? 0.32 : 0.5, wide ? 0.8 : sq ? 0.5 : 0.42, 0.5, wide ? 0.5 : 0.7, { color: '#1b1b1b' })] };
  if (v === 'colagem') { const g = 0.03, w = (sw - 3 * g) / 2, hh = (sh - 3 * g) / 2, xs = [(g + w / 2) / sw, 1 - (g + w / 2) / sw], ys = [(g + hh / 2) / sh, 1 - (g + hh / 2) / sh]; return { bg: { src: 'cor', color: '#ffffff' }, items: [photo(1, xs[0], ys[0], w, hh), photo(2, xs[1], ys[0], w, hh), photo(3, xs[0], ys[1], w, hh), photo(4, xs[1], ys[1], w, hh)] }; }
  if (v === 'antes') { const v2 = tall; return { bg: { src: 'cor', color: '#ffffff' }, items: [
    photo(1, v2 ? 0.5 : 0.2475, v2 ? 0.2475 : 0.5, v2 ? sw : sw * 0.495, v2 ? sh * 0.495 : sh), photo(2, v2 ? 0.5 : 0.7525, v2 ? 0.7525 : 0.5, v2 ? sw : sw * 0.495, v2 ? sh * 0.495 : sh),
    T('Antes', 'ANTES', 'montserrat', v2 ? 0.5 : 0.2475, v2 ? 0.43 : 0.88, 0.7, 0.3, { bold: true, color: '#ffffff', box: 0.85, boxColor: '#1b1b1b', boxRadius: 1 }), T('Depois', 'DEPOIS', 'montserrat', v2 ? 0.5 : 0.7525, v2 ? 0.93 : 0.88, 0.7, 0.3, { bold: true, color: '#1b1b1b', box: 1, boxColor: '#ffd60a', boxRadius: 1 })] }; }
  if (v === 'dicas') { const out = [T('Título', '3 dicas para\ncomeçar hoje', 'poppins', 0.5, wide ? 0.2 : 0.17, 1.2, 0.86, { bold: true, color: '#14213d', lineH: 1.1 })]; ['Escreva a primeira dica', 'Escreva a segunda dica', 'Escreva a terceira dica'].forEach((t, i) => { const y = (wide ? 0.48 : 0.42) + i * 0.18; out.push(F('Caixa ' + (i + 1), 'retangulo', 0.5, y, sw * 0.86, sh * 0.14, '#ffffff', { radius: 0.4, shadow: 0.15 }), F('Bolinha ' + (i + 1), 'circulo', 0.14, y, Math.min(0.14, sh * 0.095), Math.min(0.14, sh * 0.095), '#fca311'), T('Número ' + (i + 1), String(i + 1), 'poppins', 0.14, y, Math.min(0.6, sh * 0.42), 0.2, { bold: true, color: '#ffffff' }), T('Dica ' + (i + 1), t, 'poppins', tall ? 0.24 : 0.21, y, 0.5, 0.64, { align: 'left', color: '#14213d' })); }); return { bg: { src: 'cor', color: '#e8eef7' }, items: out }; }
  if (v === 'convite') return { bg: { src: 'padrao', pad: 'papel', color: '#fbf3e8', color2: '#c9a27e', padSize: 0.25 }, items: [
    F('Moldura', 'moldura', 0.5, 0.5, sw * 0.9, sh * 0.92, '#b08968', { ring: 0.03 }), T('Chamada', 'VOCÊ ESTÁ CONVIDADO PARA', 'cinzel', 0.5, 0.22, 0.4, 0.68, { color: '#7f5539', spacing: 0.1 }), T('Nome', 'Ana & Léo', 'vibes', 0.5, 0.42, 2.2, 0.74, { color: '#7f5539' }),
    F('Flor', 'flor', 0.5, 0.59, 0.07, 0.07, '#ddb892'), T('Data', '12 de setembro, às 17h', 'garamond', 0.5, 0.71, 0.6, 0.7, { color: '#7f5539' }), T('Local', 'Jardim das Acácias', 'garamond', 0.5, 0.8, 0.5, 0.7, { color: '#9c6644' })] };
  if (v === 'gamer') return { bg: { src: 'padrao', pad: 'grade', color: '#0a0118', color2: '#3a0ca3', padSize: 0.25 }, items: [
    F('Faixa', 'diagonal', 0.5, 0.52, sw * 0.94, 0.42, '#f72585', { opacity: 0.9, shadow: 0 }), T('Título', 'GAMEPLAY', 'orbitron', 0.5, 0.5, 2, 0.78, { bold: true, color: '#ffffff', glow: 0.6, glowColor: '#4cc9f0' }), T('Selo', 'AO VIVO', 'press', 0.5, 0.22, 0.5, 0.42, { color: '#ffffff', box: 1, boxColor: '#e60023', boxRadius: 0.2 }), T('Detalhe', 'EPISÓDIO 01', 'orbitron', 0.5, 0.8, 0.6, 0.6, { color: '#4cc9f0' })] };
  if (v === 'cardapio') return { bg: { src: 'cor', color: '#283618' }, items: [
    photo(1, wide ? 0.74 : 0.5, wide ? 0.5 : sq ? 0.31 : 0.36, wide ? 0.8 : sq ? 0.54 : 0.72, wide ? 0.8 : sq ? 0.54 : 0.72, { shape: 'circulo', stroke: 0.3, strokeColor: '#dda15e' }), T('Prato', 'Prato do Dia', 'lobster', wide ? 0.27 : 0.5, wide ? 0.32 : sq ? 0.69 : 0.7, 1.6, wide ? 0.44 : sq ? 0.6 : 0.84, { color: '#fefae0' }),
    T('Descrição', 'feito na hora, com carinho', 'caveat', wide ? 0.27 : 0.5, wide ? 0.5 : sq ? 0.81 : 0.8, 0.75, wide ? 0.42 : sq ? 0.5 : 0.8, { color: '#fefae0' }), T('Preço', 'R$ 29,90', 'poppins', wide ? 0.27 : 0.5, wide ? 0.72 : sq ? 0.92 : 0.91, sq ? 0.6 : 0.8, 0.4, { bold: true, color: '#283618', box: 1, boxColor: '#dda15e', boxRadius: 1 })] };
  if (v === 'noticia') return { bg: { src: 'degrade', color: '#1d3557', color2: '#0b132b', ang: 90 }, items: [
    F('Base', 'retangulo', 0.5, 0.79, sw, sh * 0.42, '#0b132b', { opacity: 0.85 }), T('Urgente', 'URGENTE', 'oswald', 0.06, wide ? 0.56 : 0.6, 0.6, 0.4, { align: 'left', bold: true, color: '#ffffff', box: 1, boxColor: '#e63946', boxRadius: 0 }), T('Manchete', 'Escreva aqui a manchete\nem duas linhas', 'oswald', 0.05, 0.78, wide ? 0.95 : 1.1, 0.88, { align: 'left', bold: true, color: '#ffffff', lineH: 1.15 }), T('Fonte', 'Fonte da notícia', 'poppins', 0.05, 0.94, 0.32, 0.6, { align: 'left', color: '#a8dadc' })] };
  if (v === 'cartao') return { bg: { src: 'cor', color: '#fdfcfb' }, items: [
    F('Faixa', 'retangulo', wide ? 0.05 : 0.5, wide ? 0.5 : 0.05, wide ? sw * 0.1 : sw, wide ? sh : sh * 0.1, '#0f4c5c'), T('Nome', 'Seu Nome', 'montserrat', 0.17, 0.34, 1.2, 0.74, { align: 'left', bold: true, color: '#0f4c5c' }), T('Função', 'sua profissão', 'montserrat', 0.17, 0.48, 0.6, 0.6, { align: 'left', color: '#e36414' }), T('Contato', '(00) 00000-0000\nvoce@exemplo.com', 'montserrat', 0.17, 0.74, 0.5, 0.7, { align: 'left', color: '#333333', lineH: 1.5 })] };
  if (v === 'logo') return { bg: { src: 'nada' }, items: [
    F('Círculo', 'circulo', 0.5, 0.5, 0.94, 0.94, '#1b4332'), F('Aro', 'anel', 0.5, 0.5, 0.88, 0.88, '#d8f3dc', { ring: 0.03 }), F('Símbolo', 'folha', 0.5, 0.5, 0.2, 0.32, '#95d5b2', { rot: 25 }), T('Nome em curva', 'SUA MARCA', 'montserrat', 0.5, 0.5 - 0.25 / sh, 0.85, 0.5 * M / W, { bold: true, color: '#ffffff', arc: 0.42, spacing: 0.08 }), T('Frase', 'desde 2026', 'montserrat', 0.5, 0.5 + 0.3 / sh, 0.45, 0.4 * M / W, { color: '#d8f3dc', arc: -0.24 })] };
  return { bg: null, items: [] };
}
