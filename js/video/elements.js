// Brisa Lab Studio — elementos do vídeo (v1.25): textos e formas com estilo completo,
// tempo na linha do tempo (aparece/some, animação de entrada e saída) e efeitos por elemento.
// Tudo depende só do tempo dentro do loop: os efeitos usam ciclos inteiros e o vídeo continua
// fechando o loop sem emenda.
import { personMask } from './ai-tools.js';

import { easeOf } from './anima.js';
import { MORE_SHAPES, morePath, shapeTime, drawRegion, counterText, textMove } from './elements-mais.js';

const TAU = Math.PI * 2;

export const FONTS = [
  { v: 'sans', t: 'Moderna', css: 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
  { v: 'serif', t: 'Elegante', css: 'Georgia, "Times New Roman", serif' },
  { v: 'classic', t: 'Clássica', css: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif' },
  { v: 'round', t: 'Arredondada', css: '"Trebuchet MS", Verdana, "Segoe UI", sans-serif' },
  { v: 'impact', t: 'Impacto (grossa)', css: 'Impact, "Arial Black", "Franklin Gothic Heavy", sans-serif' },
  { v: 'narrow', t: 'Estreita', css: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif' },
  { v: 'hand', t: 'Manuscrita', css: '"Segoe Script", "Brush Script MT", "Snell Roundhand", "Comic Sans MS", cursive' },
  { v: 'mono', t: 'Máquina de escrever', css: '"Courier New", Courier, monospace' },
  // v1.84: fontes do canal The Rabbit Hole Radio (vêm junto com o app, funcionam offline)
  { v: 'fell', t: 'IM Fell English (livro antigo)', css: '"IM Fell English", "EB Garamond", Georgia, serif' },
  { v: 'karla', t: 'Karla (informações)', css: 'Karla, system-ui, sans-serif' },
  { v: 'garamond', t: 'EB Garamond (texto longo)', css: '"EB Garamond", Georgia, serif' },
  // v1.93: letras manuscritas (também vêm junto com o app)
  { v: 'sacramento', t: 'Sacramento (manuscrita redonda)', css: '"Sacramento", cursive' },
  { v: 'dancing', t: 'Dancing Script (manuscrita pincel)', css: '"Dancing Script", cursive' },
  { v: 'vibes', t: 'Great Vibes (caligrafia)', css: '"Great Vibes", cursive' },
  // v2.0: fontes para outros segmentos (também vêm junto com o app, funcionam offline)
  { v: 'bebas', t: 'Bebas Neue (cartaz)', css: '"Bebas Neue", sans-serif' },
  { v: 'anton', t: 'Anton (thumbnail forte)', css: '"Anton", sans-serif' },
  { v: 'oswald', t: 'Oswald (notícia)', css: '"Oswald", sans-serif' },
  { v: 'montserrat', t: 'Montserrat (marca)', css: '"Montserrat", sans-serif' },
  { v: 'poppins', t: 'Poppins (redes sociais)', css: '"Poppins", sans-serif' },
  { v: 'playfair', t: 'Playfair (revista)', css: '"Playfair Display", serif' },
  { v: 'abril', t: 'Abril Fatface (título chique)', css: '"Abril Fatface", serif' },
  { v: 'cinzel', t: 'Cinzel (épico, cinema)', css: '"Cinzel", serif' },
  { v: 'lobster', t: 'Lobster (restaurante)', css: '"Lobster", cursive' },
  { v: 'pacifico', t: 'Pacifico (praia)', css: '"Pacifico", cursive' },
  { v: 'caveat', t: 'Caveat (anotação)', css: '"Caveat", cursive' },
  { v: 'marker', t: 'Permanent Marker (canetão)', css: '"Permanent Marker", cursive' },
  { v: 'bangers', t: 'Bangers (gibi)', css: '"Bangers", sans-serif' },
  { v: 'righteous', t: 'Righteous (retrô)', css: '"Righteous", sans-serif' },
  { v: 'orbitron', t: 'Orbitron (futurista)', css: '"Orbitron", sans-serif' },
  { v: 'press', t: 'Press Start 2P (videogame)', css: '"Press Start 2P", sans-serif' },
];
export const fontCss = (v) => (FONTS.find((f) => f.v === v) || FONTS[0]).css;

export const SHAPES = {
  quadrado: { name: 'Quadrado', icon: '⬛' }, retangulo: { name: 'Retângulo', icon: '▬' }, circulo: { name: 'Círculo', icon: '⚫' },
  elipse: { name: 'Elipse', icon: '⬭' }, triangulo: { name: 'Triângulo', icon: '🔺' }, losango: { name: 'Losango', icon: '🔶' },
  pentagono: { name: 'Pentágono', icon: '⬟' }, hexagono: { name: 'Hexágono', icon: '⬢' }, octogono: { name: 'Octógono', icon: '🛑' },
  estrela: { name: 'Estrela', icon: '⭐' }, coracao: { name: 'Coração', icon: '❤️' }, anel: { name: 'Anel', icon: '⭕' },
  linha: { name: 'Linha', icon: '➖' }, seta: { name: 'Seta', icon: '➡️' }, lua: { name: 'Lua', icon: '🌙' },
  balao: { name: 'Balão de fala', icon: '💬' }, nuvem: { name: 'Nuvem', icon: '☁️' }, gota: { name: 'Gota', icon: '💧' }, raio: { name: 'Raio', icon: '⚡' },
  // v2.0: formas para capas, anúncios e thumbnails
  selo: { name: 'Selo (oferta)', icon: '✹' }, fita: { name: 'Fita', icon: '🎀' }, moldura: { name: 'Moldura', icon: '🔲' },
  check: { name: 'Certo', icon: '✔️', hidden: true }, xis: { name: 'Errado', icon: '✖️', hidden: true },
  circulado: { name: 'Círculo à mão', icon: '◯', hidden: true }, onda: { name: 'Onda', icon: '🌊' }, diagonal: { name: 'Faixa inclinada', icon: '▰' },
  mais: { name: 'Mais (cruz)', icon: '➕' }, flor: { name: 'Flor', icon: '🌼' }, sol: { name: 'Sol', icon: '☀️' }, folha: { name: 'Folha', icon: '🍃' },
  ...MORE_SHAPES, // v2.0
};

// estilo comum de texto e formas
const STYLE = { blend: 'normal', lock: false, rot: 0, flipH: false, flipV: false, stroke: 0, strokeColor: '#000000', shadow: 0.55, shadowColor: '#000000', shadowBlur: 0.45, shadowX: 0, shadowY: 0,
  grad: false, t0: 0, t1: null, anIn: 'nenhuma', anOut: 'nenhuma', anDur: 0.8, fx: [] };
// v1.71: estilos extras de texto e forma (preenchimento com imagem/vídeo, contorno duplo, brilho, sombra longa, 3D, reflexo)
const LOOK = { fillMode: 'cor', gradDir: 'diagonal', use3: false, color3: '#ff7ad9', gradMove: 0, fillImg: null, imgZoom: 1, imgX: 0, imgY: 0, imgMove: 'parado',
  knockColor: '#000000', knockA: 1, stroke2: 0, stroke2Color: '#ffffff', glow: 0, glowColor: '#7fe3ff', longSh: 0, longAng: 45,
  depth: 0, d3Ang: 45, d3Color: '#6b4a2b', tiltX: 0, tiltY: 0, refl: 0, reflGap: 0, shine: 0 };
export const TEXT_DEF = { ...STYLE, ...LOOK, text: 'Brisa Lab', font: 'serif', bold: false, italic: false, align: 'center', spacing: 0, lineH: 1.2, upper: false, box: 0, boxColor: '#000000', boxRadius: 0.3 };
export const IMAGE_DEF = { ...STYLE, mediaId: null, radius: 0, shadow: 0.35, stroke: 0, strokeColor: '#ffffff', mask: 'nenhuma', cropL: 0, cropR: 0, cropT: 0, cropB: 0,
  bright: 1, contrast: 1, sat: 1, ck: false, ckColor: '#00ff00', ckTol: 0.35, ckSoft: 0.15, rmbg: false, rbCut: 0.5, rbSoft: 0.15, vstart: 0, vend: 0, vspeed: 1, vloop: 'normal', loopXf: 1, mute: true };
export const MASKS = [{ v: 'nenhuma', t: 'Sem máscara' }, { v: 'circulo', t: 'Círculo' }, { v: 'elipse', t: 'Oval' }, { v: 'coracao', t: 'Coração' }, { v: 'estrela', t: 'Estrela' }, { v: 'hexagono', t: 'Hexágono' }, { v: 'losango', t: 'Losango' }, { v: 'triangulo', t: 'Triângulo' }];
export const SHAPE_DEF = { ...STYLE, ...LOOK, shape: 'circulo', w: 0.35, h: 0.35, fill: true, radius: 0, ring: 0.25, shadow: 0.3 };

export const BLENDS = [{ v: 'normal', t: 'Normal' }, { v: 'screen', t: 'Clarear (tela)' }, { v: 'lighter', t: 'Somar luz' }, { v: 'multiply', t: 'Escurecer (multiplicar)' },
  { v: 'overlay', t: 'Sobrepor' }, { v: 'soft-light', t: 'Luz suave' }, { v: 'difference', t: 'Diferença' }, { v: 'color-dodge', t: 'Brilho forte' }];

// ------------------------------------------------------------------ quadros-chave (posição, tamanho, giro e transparência ao longo do tempo)
export const KF_KEYS = ['x', 'y', 'size', 'rot', 'opacity'];
const easeIO = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
/** Pose interpolada no tempo t. Com kfLoop (padrão), o último ponto volta ao primeiro na virada do loop. */
export function poseAt(o, t, L) {
  const kf = o.kf; if (!kf?.length) return null;
  const pick = (k) => Object.fromEntries(KF_KEYS.map((n) => [n, k[n] ?? o[n]]));
  if (kf.length === 1) return pick(kf[0]);
  const loop = o.kfLoop !== false;
  let a = null, b = null, u = 0;
  for (let i = 0; i < kf.length; i++) if (kf[i].t <= t) a = i;
  if (a === null) {
    if (!loop) return pick(kf[0]);
    const A = kf[kf.length - 1], B = kf[0], span = B.t + L - A.t; u = span > 0 ? (t + L - A.t) / span : 0; a = A; b = B;
  } else if (a === kf.length - 1) {
    if (!loop) return pick(kf[a]);
    const A = kf[a], B = kf[0], span = B.t + L - A.t; u = span > 0 ? (t - A.t) / span : 0; a = A; b = B;
  } else { const A = kf[a], B = kf[a + 1]; u = (t - A.t) / Math.max(1e-6, B.t - A.t); a = A; b = B; }
  const x = Math.max(0, Math.min(1, u)), e = a.e ? easeOf(a.e)(x) : easeIO(x), pa = pick(a), pb = pick(b);
  return Object.fromEntries(KF_KEYS.map((n) => [n, pa[n] + (pb[n] - pa[n]) * e]));
}
/** O elemento com a pose do tempo t aplicada (sem quadros-chave devolve o próprio objeto). */
export function posed(o, t, L) { const p = poseAt(o, t, L); return p ? { ...o, ...p } : o; }
/** Quadro-chave no tempo t (cria um com a pose atual se não houver um a menos de 0,05 s). */
export function keyAt(o, t, L, create = true) {
  o.kf ||= [];
  let k = o.kf.find((x) => Math.abs(x.t - t) < 0.05);
  if (!k && create) { k = { t: Math.round(t * 100) / 100, ...(poseAt(o, t, L) || Object.fromEntries(KF_KEYS.map((n) => [n, o[n] ?? (n === 'rot' ? 0 : n === 'opacity' ? 1 : n === 'size' ? 1 : 0.5)]))) }; o.kf.push(k); o.kf.sort((a, b) => a.t - b.t); }
  return k;
}

// ------------------------------------------------------------------ imagens sobrepostas (logo, foto, figurinha)
export const OVERLAY_IMAGES = new Map(); // mediaId -> ImageBitmap
export const OVERLAY_FRAMES = new Map(); // id da camada -> quadro atual (vídeo/GIF por cima)

// controles padronizados (mesmo formato dos outros painéis)
export const TEXT_GROUPS = [
  ['Texto', [{ key: 'text', label: 'Texto', type: 'text' }, { key: 'font', label: 'Fonte', type: 'select', options: FONTS.map((f) => ({ v: f.v, t: f.t })) },
    { key: 'bold', label: 'Negrito', type: 'check' }, { key: 'italic', label: 'Itálico', type: 'check' }, { key: 'upper', label: 'TUDO MAIÚSCULO', type: 'check' },
    { key: 'align', label: 'Alinhamento', type: 'select', options: [{ v: 'left', t: 'À esquerda' }, { v: 'center', t: 'No centro' }, { v: 'right', t: 'À direita' }] },
    { key: 'spacing', label: 'Espaço entre letras', min: -0.1, max: 0.6, step: 0.01 }, { key: 'lineH', label: 'Espaço entre linhas', min: 0.8, max: 2.2, step: 0.05 }]],
];
export const SHAPE_GROUPS = [
  ['Forma', [{ key: 'shape', label: 'Forma', type: 'select', options: Object.entries(SHAPES).map(([v, s]) => ({ v, t: s.icon + ' ' + s.name })) },
    { key: 'w', label: 'Largura', min: 0.02, max: 1.6, step: 0.01 }, { key: 'h', label: 'Altura', min: 0.02, max: 1.6, step: 0.01 },
    { key: 'fill', label: 'Preenchida', type: 'check' }, { key: 'radius', label: 'Cantos arredondados', min: 0, max: 1, step: 0.01 }, { key: 'ring', label: 'Espessura do anel', min: 0.05, max: 0.9, step: 0.01 }]],
];
export const STYLE_GROUPS = [
  ['Cores', [{ key: 'color', label: 'Cor', type: 'color' }, { key: 'grad', label: 'Degradê com a cor 2', type: 'check' }, { key: 'color2', label: 'Cor 2', type: 'color' }, { key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 }]],
  ['Contorno', [{ key: 'stroke', label: 'Espessura do contorno', min: 0, max: 1, step: 0.01 }, { key: 'strokeColor', label: 'Cor do contorno', type: 'color' }]],
  ['Sombra', [{ key: 'shadow', label: 'Sombra', min: 0, max: 1, step: 0.01 }, { key: 'shadowColor', label: 'Cor da sombra', type: 'color' }, { key: 'shadowBlur', label: 'Desfoque da sombra', min: 0, max: 1, step: 0.01 },
    { key: 'shadowX', label: 'Sombra para o lado', min: -1, max: 1, step: 0.01 }, { key: 'shadowY', label: 'Sombra para baixo', min: -1, max: 1, step: 0.01 }]],
  ['Posição, tamanho e giro', [{ key: 'x', label: 'Posição X', min: 0, max: 1, step: 0.01 }, { key: 'y', label: 'Posição Y', min: 0, max: 1, step: 0.01 },
    { key: 'size', label: 'Tamanho', min: 0.05, max: 2, step: 0.01 }, { key: 'rot', label: 'Girar (graus)', min: -180, max: 180, step: 1 },
    { key: 'flipH', label: 'Espelhar na horizontal', type: 'check' }, { key: 'flipV', label: 'Virar de cabeça para baixo', type: 'check' }]],
];
export const FILL_MODES = [{ v: 'cor', t: '🎨 Cor', d: 'Uma cor só' }, { v: 'degrade', t: '🌈 Degradê', d: 'Duas ou três cores' }, { v: 'imagem', t: '🖼️ Imagem dentro', d: 'Uma foto só dentro das letras/forma' },
  { v: 'video', t: '🎬 Vídeo dentro (vazado)', d: 'A tela fica coberta e o vídeo aparece só pelas letras/forma' }, { v: 'nenhum', t: '◌ Só contorno', d: 'Sem preenchimento' }];
export const fillModeOf = (o) => o.fillMode && o.fillMode !== 'cor' ? o.fillMode : (o.grad ? 'degrade' : 'cor');
export const LOOK_GROUPS = {
  degrade: [{ key: 'color', label: 'Cor 1', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' }, { key: 'use3', label: 'Usar uma 3ª cor no meio', type: 'check' }, { key: 'color3', label: 'Cor 3', type: 'color' },
    { key: 'gradDir', label: 'Direção', type: 'select', options: [{ v: 'diagonal', t: '↘ Diagonal' }, { v: 'vertical', t: '↓ De cima para baixo' }, { v: 'horizontal', t: '→ De um lado ao outro' }, { v: 'radial', t: '◎ Do centro para fora' }, { v: 'arco', t: '🌈 Arco-íris' }] },
    { key: 'gradMove', label: 'Cores andando', min: 0, max: 1, step: 0.01 }],
  imagem: [{ key: 'imgZoom', label: 'Zoom da imagem', min: 0.3, max: 4, step: 0.01 }, { key: 'imgX', label: 'Mover imagem ↔', min: -1, max: 1, step: 0.01 }, { key: 'imgY', label: 'Mover imagem ↕', min: -1, max: 1, step: 0.01 },
    { key: 'imgMove', label: 'Animação da imagem', type: 'select', options: [{ v: 'parado', t: 'Parada' }, { v: 'deslizar', t: 'Deslizando' }, { v: 'zoom', t: 'Zoom lento' }, { v: 'girar', t: 'Girando' }] }],
  video: [{ key: 'knockColor', label: 'Cor que cobre a tela', type: 'color' }, { key: 'knockA', label: 'Quanto cobre', min: 0, max: 1, step: 0.01 }],
  contorno: [{ key: 'stroke', label: 'Contorno', min: 0, max: 1, step: 0.01 }, { key: 'strokeColor', label: 'Cor do contorno', type: 'color' },
    { key: 'stroke2', label: 'Segundo contorno (duplo)', min: 0, max: 1, step: 0.01 }, { key: 'stroke2Color', label: 'Cor do 2º contorno', type: 'color' }],
  brilho: [{ key: 'glow', label: 'Brilho (neon)', min: 0, max: 1, step: 0.01 }, { key: 'glowColor', label: 'Cor do brilho', type: 'color' }, { key: 'shine', label: 'Reflexo de luz passando', min: 0, max: 1, step: 0.01 }],
  sombraLonga: [{ key: 'longSh', label: 'Sombra longa', min: 0, max: 1, step: 0.01 }, { key: 'longAng', label: 'Direção da sombra longa', min: 0, max: 360, step: 5, unit: '°' }],
  d3: [{ key: 'depth', label: 'Profundidade 3D', min: 0, max: 1, step: 0.01 }, { key: 'd3Ang', label: 'Direção do 3D', min: 0, max: 360, step: 5, unit: '°' }, { key: 'd3Color', label: 'Cor da lateral 3D', type: 'color' },
    { key: 'tiltY', label: 'Inclinar para os lados', min: -60, max: 60, step: 1, unit: '°' }, { key: 'tiltX', label: 'Inclinar para trás', min: -60, max: 60, step: 1, unit: '°' }],
  reflexo: [{ key: 'refl', label: 'Reflexo embaixo (espelho d\'água)', min: 0, max: 1, step: 0.01 }, { key: 'reflGap', label: 'Distância do reflexo', min: 0, max: 1, step: 0.01 }],
};
export const BOX_GROUP = ['Fundo do texto', [{ key: 'box', label: 'Fundo atrás do texto', min: 0, max: 1, step: 0.01 }, { key: 'boxColor', label: 'Cor do fundo', type: 'color' }, { key: 'boxRadius', label: 'Cantos do fundo', min: 0, max: 1, step: 0.01 }]];

// ------------------------------------------------------------------ tempo e animação de entrada/saída
export const ANIMS = [{ v: 'nenhuma', t: 'Nenhuma' }, { v: 'fade', t: 'Aparecer suave' }, { v: 'zoom', t: 'Crescer' }, { v: 'subir', t: 'Subir' }, { v: 'descer', t: 'Descer' },
  { v: 'esquerda', t: 'Deslizar da esquerda' }, { v: 'direita', t: 'Deslizar da direita' }, { v: 'girar', t: 'Girando' }, { v: 'desfoque', t: 'Sair do desfoque' },
  { v: 'pop', t: 'Pop (estoura)' }, { v: 'quicar', t: 'Quicar' }, { v: 'cair', t: 'Cair de cima' }, { v: 'esticar', t: 'Esticar' }, { v: 'balanco', t: 'Balançar' },
  { v: 'encolher', t: 'Encolher (vem de grande)' }, { v: 'elastico', t: 'Elástico' }, { v: 'virar', t: 'Virar (cartão)' }, { v: 'rodopio', t: 'Rodopio' }, { v: 'diagonal', t: 'Deslizar na diagonal' },
  { v: 'piscarIn', t: 'Piscar (lâmpada)' }, { v: 'tremerIn', t: 'Tremendo' }, { v: 'desfoqueZoom', t: 'Desfoque com zoom' }, { v: 'subirForte', t: 'Subir de fora da tela' }, { v: 'descerForte', t: 'Descer de fora da tela' }];
export const TIME_GROUP = ['Tempo no vídeo', [{ key: 't0', label: 'Aparece em', type: 'time' }, { key: 't1', label: 'Some em', type: 'time' },
  { key: 'anIn', label: 'Animação de entrada', type: 'select', options: ANIMS }, { key: 'anOut', label: 'Animação de saída', type: 'select', options: ANIMS },
  { key: 'anDur', label: 'Duração da animação', min: 0.1, max: 4, step: 0.1, unit: 's' }]];

/** Janela de tempo de um elemento dentro do loop (t1 null = até o fim). */
export function span(o, L) {
  const a = Math.max(0, Math.min(L, o.t0 || 0));
  const b = o.t1 == null ? L : Math.max(a, Math.min(L, o.t1));
  return [a, b];
}
const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
/** Estado de entrada/saída no tempo t: { vis (0..1), dx, dy, sc, rot, blur } ou null se escondido. */
export function timing(o, t, L) {
  const [a, b] = span(o, L);
  const full = a <= 0.001 && b >= L - 0.001;
  if (!full && (t < a || t >= b)) return null;
  const st = { vis: 1, dx: 0, dy: 0, sc: 1, sx: 1, rot: 0, blur: 0 };
  const d = Math.max(0.05, Math.min(o.anDur ?? 0.8, (b - a) / 2));
  const apply = (kind, k) => { // k: 0 = escondido … 1 = no lugar
    const e = ease(k);
    if (kind === 'fade') st.vis *= e;
    else if (kind === 'zoom') { st.sc *= 0.3 + 0.7 * e; st.vis *= e; }
    else if (kind === 'subir') { st.dy += (1 - e) * 0.12; st.vis *= e; }
    else if (kind === 'descer') { st.dy -= (1 - e) * 0.12; st.vis *= e; }
    else if (kind === 'esquerda') { st.dx -= (1 - e) * 0.25; st.vis *= e; }
    else if (kind === 'direita') { st.dx += (1 - e) * 0.25; st.vis *= e; }
    else if (kind === 'girar') { st.rot += (1 - e) * -Math.PI; st.sc *= 0.4 + 0.6 * e; st.vis *= e; }
    else if (kind === 'desfoque') { st.blur += (1 - e) * 18; st.vis *= e; }
    else if (kind === 'pop') { const x = Math.max(0, Math.min(1, k)); st.sc *= x < 0.7 ? (x / 0.7) * 1.15 : 1.15 - 0.15 * ((x - 0.7) / 0.3); st.vis *= Math.min(1, x * 3); }
    else if (kind === 'quicar') { const x = Math.max(0, Math.min(1, k)); st.dy += 0.25 * Math.abs(Math.cos(x * Math.PI * 2.5)) * (1 - x); st.vis *= Math.min(1, x * 4); }
    else if (kind === 'cair') { const x = Math.max(0, Math.min(1, k)); const b = x < 0.6 ? 1 - (x / 0.6) ** 2 : 0.12 * Math.sin(((x - 0.6) / 0.4) * Math.PI) ; st.dy -= 0.45 * Math.max(0, b); st.vis *= Math.min(1, x * 3); }
    else if (kind === 'esticar') { st.sx *= e; st.vis *= Math.min(1, e * 2); }
    else if (kind === 'encolher') { st.sc *= 1 + (1 - e) * 1.6; st.vis *= e; }
    else if (kind === 'elastico') { const x = Math.max(0, Math.min(1, k)); st.sc *= x <= 0 ? 0.01 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 10.5); st.vis *= Math.min(1, x * 4); }
    else if (kind === 'virar') { st.sx *= Math.cos((1 - e) * Math.PI / 2) || 0.001; st.vis *= Math.min(1, e * 2); }
    else if (kind === 'rodopio') { st.rot += (1 - e) * Math.PI * 4; st.sc *= 0.05 + 0.95 * e; st.vis *= Math.min(1, e * 2); }
    else if (kind === 'diagonal') { st.dx -= (1 - e) * 0.3; st.dy += (1 - e) * 0.2; st.vis *= e; }
    else if (kind === 'piscarIn') { const x = Math.max(0, Math.min(1, k)); st.vis *= x >= 0.8 ? 1 : (Math.floor(x * 12) % 2 ? 0.9 : 0.1); }
    else if (kind === 'tremerIn') { const x = Math.max(0, Math.min(1, k)); st.dx += (1 - x) * 0.03 * Math.sin(x * 70); st.rot += (1 - x) * 0.08 * Math.sin(x * 53); st.vis *= Math.min(1, x * 3); }
    else if (kind === 'desfoqueZoom') { st.blur += (1 - e) * 26; st.sc *= 1 + (1 - e) * 0.7; st.vis *= e; }
    else if (kind === 'subirForte') { st.dy += (1 - e) * 0.75; }
    else if (kind === 'descerForte') { st.dy -= (1 - e) * 0.75; }
    else if (kind === 'balanco') { const x = Math.max(0, Math.min(1, k)); st.rot += (1 - x) * 0.5 * Math.sin(x * Math.PI * 4); st.vis *= Math.min(1, x * 3); }
  };
  if (!full || o.anIn !== 'nenhuma' || o.anOut !== 'nenhuma') {
    if (o.anIn && o.anIn !== 'nenhuma' && t - a < d) apply(o.anIn, (t - a) / d);
    if (o.anOut && o.anOut !== 'nenhuma' && b - t < d) apply(o.anOut, (b - t) / d);
  }
  return st;
}

// ------------------------------------------------------------------ efeitos por elemento (padronizados)
const R = { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 };
const A = { key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 };
const V = { key: 'speed', label: 'Velocidade', min: 0.2, max: 3, step: 0.1 };
export const ELFX_TYPES = {
  pulsar: { group: 'mov', name: 'Pulsar', icon: '💓', def: { amount: 0.4, speed: 1, react: 0.6 }, controls: [A, V, R] },
  flutuar: { group: 'mov', name: 'Flutuar', icon: '🎈', def: { amount: 0.4, speed: 0.6, react: 0 }, controls: [A, V, R] },
  balancar: { group: 'mov', name: 'Balançar', icon: '🎐', def: { amount: 0.4, speed: 0.7, react: 0 }, controls: [A, V, R] },
  girar: { group: 'mov', name: 'Girar', icon: '🔄', def: { amount: 0.5, speed: 0.3, react: 0 }, controls: [A, V] },
  respirar: { group: 'luz', name: 'Respirar (some e volta)', icon: '🫁', def: { amount: 0.5, speed: 0.5, react: 0 }, controls: [A, V] },
  piscar: { group: 'luz', name: 'Piscar', icon: '✴️', def: { amount: 0.6, speed: 1, react: 0 }, controls: [A, V] },
  tremer: { group: 'mov', name: 'Tremer na batida', icon: '📳', def: { amount: 0.4, speed: 1, react: 1 }, controls: [A, R] },
  brilho: { group: 'luz', name: 'Brilho (neon)', icon: '🌟', def: { amount: 0.6, speed: 1, react: 0.4, color: '#9fe8ff' }, controls: [A, R, { key: 'color', label: 'Cor do brilho', type: 'color' }] },
  arcoiris: { group: 'cor', name: 'Cores girando', icon: '🌈', def: { amount: 0.7, speed: 0.5, react: 0 }, controls: [A, V] },
  desfoque: { group: 'luz', name: 'Desfoque', icon: '🫧', def: { amount: 0.3, speed: 1, react: 0 }, controls: [A, R] },
  sombraViva: { group: 'luz', name: 'Sombra que se move', icon: '🌗', def: { amount: 0.5, speed: 0.5, react: 0, color: '#000000' }, controls: [A, V, { key: 'color', label: 'Cor', type: 'color' }] },
  zoomLento: { group: 'mov', name: 'Zoom lento', icon: '🔍', def: { amount: 0.5, speed: 0.5, react: 0 }, controls: [A, V] },
  panoramica: { group: 'mov', name: 'Deslizar (panorâmica)', icon: '↔️', def: { amount: 0.5, speed: 0.5, react: 0 }, controls: [A, V] },
  quicar: { group: 'mov', name: 'Quicar na batida', icon: '🏀', def: { amount: 0.5, speed: 1, react: 0.8 }, controls: [A, V, R] },
  glitch: { group: 'mov', name: 'Glitch', icon: '⚡', def: { amount: 0.5, speed: 1, react: 0.4 }, controls: [A, V, R] },
  pb: { group: 'cor', name: 'Preto e branco', icon: '⚫', def: { amount: 1, speed: 1, react: 0 }, controls: [A] },
  sepia: { group: 'cor', name: 'Sépia (foto antiga)', icon: '📜', def: { amount: 0.8, speed: 1, react: 0 }, controls: [A] },
  vivo: { group: 'cor', name: 'Cores vivas', icon: '🍭', def: { amount: 0.5, speed: 1, react: 0 }, controls: [A] },
  desbotado: { group: 'cor', name: 'Desbotado', icon: '🌫️', def: { amount: 0.5, speed: 1, react: 0 }, controls: [A] },
  contraste: { group: 'cor', name: 'Contraste forte', icon: '◐', def: { amount: 0.5, speed: 1, react: 0 }, controls: [A] },
  negativo: { group: 'cor', name: 'Negativo', icon: '🎞️', def: { amount: 1, speed: 1, react: 0 }, controls: [A] },
  luzPulsa: { group: 'luz', name: 'Luz pulsando', icon: '💡', def: { amount: 0.5, speed: 0.8, react: 0.5 }, controls: [A, V, R] },
  vela: { group: 'luz', name: 'Tremeluzir (vela)', icon: '🕯️', def: { amount: 0.5, speed: 1, react: 0 }, controls: [A, V] },
  orbitar: { group: 'mov', name: 'Orbitar (em círculo)', icon: '🪐', def: { amount: 0.5, speed: 0.5, react: 0 }, controls: [A, V] },
  batimento: { group: 'mov', name: 'Batimento (coração)', icon: '❤️', def: { amount: 0.5, speed: 1, react: 0 }, controls: [A, V] },
  gelatina: { group: 'mov', name: 'Gelatina (estica e encolhe)', icon: '🍮', def: { amount: 0.5, speed: 1, react: 0.4 }, controls: [A, V, R] },
  ziguezague: { group: 'mov', name: 'Zigue-zague', icon: '〽️', def: { amount: 0.4, speed: 0.6, react: 0 }, controls: [A, V] },
  holograma: { group: 'luz', name: 'Holograma', icon: '🛸', def: { amount: 0.7, speed: 1, react: 0 }, controls: [A, V] },
  corBatida: { group: 'cor', name: 'Muda de cor na batida', icon: '🎨', def: { amount: 0.7, speed: 1, react: 1 }, controls: [A, R] },
  sumirBatida: { group: 'luz', name: 'Aparece na batida', icon: '💥', def: { amount: 0.8, speed: 1, react: 1 }, controls: [A, R] },
  maquina: { group: 'mov', name: 'Letra por letra (texto)', icon: '⌨️', def: { amount: 1, speed: 1, react: 0 }, controls: [V], only: 'texto' },
};
export const ELFX_GROUPS = [['mov', '🎬 Movimento'], ['cor', '🎨 Cor'], ['luz', '💡 Luz e foco']];
export function newElFx(type) { return { id: Math.random().toString(36).slice(2, 9), type, on: true, ...JSON.parse(JSON.stringify(ELFX_TYPES[type].def)) }; }

/** Calcula o efeito acumulado dos efeitos de um elemento no tempo t. */
function fxState(list, t, L, fd) {
  const q = (f) => (Math.max(1, Math.round(f * L)) / L); // ciclos inteiros por loop
  const s = { sc: 1, sx: 1, sy: 1, dx: 0, dy: 0, rot: 0, alpha: 1, glow: 0, glowColor: '#ffffff', hue: 0, blur: 0, shX: 0, shY: 0, shColor: null, type: 1, f: [] };
  for (const f of list || []) {
    if (!f.on) continue;
    const a = f.amount ?? 0.5, sp = f.speed ?? 1, re = f.react ?? 0;
    const snd = re * (fd?.bass ?? 0);
    switch (f.type) {
      case 'pulsar': s.sc *= 1 + a * 0.12 * (0.5 + 0.5 * Math.sin(TAU * q(sp) * t)) * (1 - re) + a * 0.35 * snd; break;
      case 'flutuar': s.dy += a * 0.03 * Math.sin(TAU * q(sp * 0.5) * t) + a * 0.03 * snd; s.dx += a * 0.012 * Math.sin(TAU * q(sp * 0.25) * t); break;
      case 'balancar': s.rot += a * 0.35 * Math.sin(TAU * q(sp * 0.5) * t) + a * 0.25 * snd; break;
      case 'girar': s.rot += TAU * Math.max(1, Math.round(sp * L / 10)) * (t / L) * (a >= 0.5 ? 1 : -1); break;
      case 'respirar': s.alpha *= 1 - a * (0.5 + 0.5 * Math.sin(TAU * q(sp * 0.5) * t)); break;
      case 'piscar': { const ph = (q(sp) * t) % 1; s.alpha *= ph < 0.5 ? 1 : 1 - a; break; }
      case 'tremer': { const k = a * 0.02 * Math.max(snd, re < 0.05 ? 0.4 : 0); s.dx += k * Math.sin(t * 91.7); s.dy += k * Math.cos(t * 77.3); break; }
      case 'brilho': s.glow = Math.max(s.glow, a * (0.6 + 0.8 * snd)); s.glowColor = f.color || '#9fe8ff'; break;
      case 'arcoiris': { const n = Math.max(1, Math.round(sp * L / 20)); s.hue += a > 0.99 ? 360 * n * (t / L) : 360 * a * (0.5 - 0.5 * Math.cos(TAU * n * t / L)); break; } // volta parcial: vai e volta para fechar o loop
      case 'desfoque': s.blur += a * 12 * (1 - re) + a * 14 * snd; break;
      case 'sombraViva': s.shX += a * 0.6 * Math.cos(TAU * q(sp * 0.3) * t); s.shY += a * 0.6 * Math.sin(TAU * q(sp * 0.3) * t); s.shColor = f.color; break;
      case 'zoomLento': s.sc *= 1 + a * 0.3 * (0.5 - 0.5 * Math.cos(TAU * q(sp * 0.05) * t)); break;
      case 'panoramica': s.dx += a * 0.08 * Math.sin(TAU * q(sp * 0.08) * t); break;
      case 'quicar': s.dy -= a * 0.05 * Math.abs(Math.sin(TAU * q(sp * 0.5) * t)) * (1 - re) + a * 0.07 * snd; break;
      case 'glitch': { const k = Math.floor(t * 12 * sp), r1 = Math.sin(k * 12.9898) * 43758.5453 % 1, on = Math.abs(r1) > 0.82 - a * 0.25 || snd > 0.55;
        if (on) { s.dx += a * 0.025 * Math.sin(k * 78.233); s.hue += 60 * a * Math.sign(Math.sin(k * 3.1)); } break; }
      case 'pb': s.f.push(`grayscale(${a.toFixed(2)})`); break;
      case 'sepia': s.f.push(`sepia(${a.toFixed(2)})`); break;
      case 'vivo': s.f.push(`saturate(${(1 + a * 1.5).toFixed(2)}) contrast(${(1 + a * 0.15).toFixed(2)})`); break;
      case 'desbotado': s.f.push(`saturate(${(1 - a * 0.7).toFixed(2)}) contrast(${(1 - a * 0.25).toFixed(2)}) brightness(${(1 + a * 0.12).toFixed(2)})`); break;
      case 'contraste': s.f.push(`contrast(${(1 + a * 1.2).toFixed(2)})`); break;
      case 'negativo': s.f.push(`invert(${a.toFixed(2)})`); break;
      case 'luzPulsa': s.f.push(`brightness(${(1 + a * 0.5 * (0.5 + 0.5 * Math.sin(TAU * q(sp * 0.5) * t)) * (1 - re) + a * 0.8 * snd).toFixed(3)})`); break;
      case 'vela': { const n = 0.5 + 0.5 * Math.sin(TAU * q(3.7 * sp) * t) * Math.sin(TAU * q(1.23 * sp) * t + 1.3); s.f.push(`brightness(${(1 - a * 0.35 * n).toFixed(3)})`); s.alpha *= 1 - a * 0.15 * n; break; }
      case 'orbitar': s.dx += a * 0.06 * Math.cos(TAU * q(sp * 0.3) * t); s.dy += a * 0.06 * Math.sin(TAU * q(sp * 0.3) * t); break;
      case 'batimento': { const u = (q(sp) * t) % 1, g = (x) => Math.exp(-x * x); s.sc *= 1 + a * 0.14 * (g((u - 0.06) / 0.045) + 0.7 * g((u - 0.24) / 0.045)); break; }
      case 'gelatina': { const w = a * (0.12 * Math.sin(TAU * q(sp) * t) * (1 - re) + 0.18 * snd); s.sx *= 1 + w; s.sy *= 1 - w; break; }
      case 'ziguezague': { const u = (q(sp * 0.5) * t) % 1; s.dx += a * 0.06 * (u < 0.5 ? 4 * u - 1 : 3 - 4 * u); break; }
      case 'holograma': { const k = Math.floor(t * 14 * sp), r1 = Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1); s.alpha *= 1 - a * (0.25 + (r1 > 0.85 ? 0.45 : 0)); s.f.push(`sepia(1) hue-rotate(150deg) saturate(${(1 + a * 3).toFixed(2)})`); s.glow = Math.max(s.glow, a * 0.6); s.glowColor = '#5ff2ff'; if (r1 > 0.9) s.dx += a * 0.01; break; }
      case 'corBatida': s.hue += a * 300 * Math.min(1, (fd?.bass ?? 0) * (re || 1) * 1.3); break;
      case 'sumirBatida': s.alpha *= 1 - a + a * Math.min(1, Math.max(0, ((fd?.bass ?? 0) - 0.25) / 0.5) * (re || 1)); break;
      case 'maquina': { const per = Math.max(2, L / Math.max(1, Math.round(sp * L / 8))); const ph = (t % per) / per; s.type = Math.min(1, ph / 0.6); break; }
    }
  }
  return s;
}

function rgba(hex, a) {
  const h = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * Prepara o contexto para desenhar um elemento (tempo, animação, efeitos, giro, espelho).
 * Devolve null se o elemento está escondido neste instante; senão um objeto com cx, cy, unit e o estado.
 */
export function beginElement(ctx, W, H, t, L, fd, o, S) {
  const tm = timing(o, t, L); if (!tm) return null;
  const fs = fxState(o.fx, t, L, fd);
  const alpha = (o.opacity ?? 1) * tm.vis * fs.alpha;
  if (alpha <= 0.002) return null;
  const M = Math.min(W, H);
  const cx = (o.x + tm.dx + fs.dx) * W, cy = (o.y + tm.dy + fs.dy) * H;
  ctx.translate(cx, cy);
  const rot = ((o.rot || 0) * Math.PI) / 180 + tm.rot + fs.rot;
  if (rot) ctx.rotate(rot);
  const sc = tm.sc * fs.sc;
  ctx.scale(sc * (tm.sx ?? 1) * fs.sx * (o.flipH ? -1 : 1), sc * fs.sy * (o.flipV ? -1 : 1));
  const filt = [];
  if (tm.blur + fs.blur > 0.2) filt.push(`blur(${((tm.blur + fs.blur) * S).toFixed(1)}px)`);
  if (fs.hue) filt.push(`hue-rotate(${Math.round(fs.hue % 360)}deg)`);
  filt.push(...fs.f);
  if (filt.length) ctx.filter = filt.join(' ');
  ctx.globalAlpha = Math.min(1, alpha);
  if (o.blend && o.blend !== 'normal') ctx.globalCompositeOperation = o.blend;
  return { M, fs, alpha };
}
function setShadow(ctx, o, S, st, M) {
  const sh = o.shadow || 0;
  if (st.fs.glow > 0.01) { ctx.shadowColor = rgba(st.fs.glowColor, Math.min(1, 0.6 + st.fs.glow * 0.4)); ctx.shadowBlur = (12 + st.fs.glow * 50) * S; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; return; }
  if (sh <= 0.01 && !st.fs.shColor) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; return; }
  ctx.shadowColor = rgba(st.fs.shColor || o.shadowColor || '#000000', Math.min(1, Math.max(sh, st.fs.shColor ? 0.5 : 0)));
  ctx.shadowBlur = (o.shadowBlur ?? 0.4) * 40 * S;
  ctx.shadowOffsetX = ((o.shadowX || 0) + st.fs.shX) * M * 0.03;
  ctx.shadowOffsetY = ((o.shadowY || 0) + st.fs.shY) * M * 0.03;
}
const cycU = (t, L, f) => (((Math.max(1, Math.round(f * L)) * t) / L) % 1 + 1) % 1;
function hexMix(a, b, k) {
  const pa = parseInt(String(a || '#ffffff').slice(1), 16), pb = parseInt(String(b || '#000000').slice(1), 16);
  const m = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}
/** Imagem só dentro do texto/forma: padrão repetido, ajustado para cobrir a caixa (com zoom, posição e animação). */
function imagePaint(ctx, o, x0, y0, x1, y1, t, L) {
  const img = OVERLAY_IMAGES.get(o.fillImg); if (!img) return null;
  const iw = img.width, ih = img.height; if (!iw || !ih) return null;
  const pat = ctx.createPattern(img, 'repeat'); if (!pat?.setTransform || typeof DOMMatrix === 'undefined') return pat;
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), p = L ? cycU(t, L, 0.04) : 0;
  let s = Math.max(w / iw, h / ih) * (o.imgZoom || 1), rot = 0, dx = 0;
  if (o.imgMove === 'zoom') s *= 1 + 0.18 * (0.5 - 0.5 * Math.cos(TAU * p));
  if (o.imgMove === 'girar') rot = 360 * p;
  if (o.imgMove === 'deslizar') dx = p * iw;
  const cx = (x0 + x1) / 2 + (o.imgX || 0) * w * 0.5, cy = (y0 + y1) / 2 + (o.imgY || 0) * h * 0.5;
  pat.setTransform(new DOMMatrix().translate(cx, cy).rotate(rot).scale(s).translate(-iw / 2 + dx, -ih / 2));
  return pat;
}
function paint(ctx, o, x0, y0, x1, y1, t = 0, L = 0) {
  const mode = fillModeOf(o);
  if (mode === 'imagem') return imagePaint(ctx, o, x0, y0, x1, y1, t, L) || o.color || '#ffffff';
  if (mode !== 'degrade') return o.color || '#ffffff';
  const w = x1 - x0, h = y1 - y0, dir = o.gradDir || 'diagonal', mv = o.gradMove > 0.001 && L ? cycU(t, L, 0.03 + o.gradMove * 0.3) : 0;
  const cs = dir === 'arco' ? ['#ff4d4d', '#ffb84d', '#fff35c', '#5cff8a', '#4dd2ff', '#7a5cff', '#ff5ce1'] : (o.use3 ? [o.color, o.color3 || '#ff7ad9', o.color2] : [o.color, o.color2]).map((c) => c || '#ffffff');
  let g;
  if (dir === 'radial') {
    const R = Math.max(w, h) * 0.6;
    g = ctx.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 0, (x0 + x1) / 2, (y0 + y1) / 2, R);
    if (mv) { const seq = [...cs, ...cs.slice(0, -1).reverse()]; const n = seq.length - 1; for (let i = 0; i <= 2 * n; i++) { const u = (i / n - mv * 2) / 2; if (u >= -0.5 && u <= 1.5) g.addColorStop(Math.max(0, Math.min(1, u)), seq[i % n === 0 ? (Math.floor(i / n) % 2 ? n : 0) : i % n]); } return g; }
  } else {
    const [ax, ay, bx, by] = dir === 'vertical' ? [0, y0, 0, y1] : dir === 'horizontal' || dir === 'arco' ? [x0, 0, x1, 0] : [x0, y0, x1, y1];
    if (mv) { // as cores andam: degradê de ida e volta com 2 períodos, deslocado (fecha o loop)
      const dx = bx - ax, dy = by - ay, sx = ax - 2 * dx * mv, sy = ay - 2 * dy * mv;
      g = ctx.createLinearGradient(sx, sy, sx + 4 * dx, sy + 4 * dy);
      const seq = [...cs, ...cs.slice(1, -1).reverse()], n = seq.length;
      for (let i = 0; i <= 2 * n; i++) g.addColorStop(i / (2 * n), seq[i % n]);
      return g;
    }
    g = ctx.createLinearGradient(ax, ay, bx, by);
  }
  cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
  return g;
}
const knockCv = { c: null };
/**
 * Desenha o elemento com todas as camadas de estilo. glyph(c, estilo) preenche o desenho no contexto c;
 * outline(c, largura, estilo) faz o contorno; prep(c) copia a fonte etc. para outra tela; box = caixa do desenho; unit = 1 de contorno.
 */
function renderStyled(ctx, o, S, st, M, t, L, box, unit, glyph, outline, prep, strokeOver = false) {
  const [x0, y0, x1, y1] = box, h = y1 - y0, mode = fillModeOf(o);
  if (o.tiltX || o.tiltY) { const ax = (o.tiltX || 0) * Math.PI / 180, ay = (o.tiltY || 0) * Math.PI / 180; ctx.transform(Math.cos(ay), Math.sin(ay) * 0.3, -Math.sin(ax) * 0.3, Math.cos(ax), 0, 0); }
  const noSh = () => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; };
  let shPending = true;
  const sh = () => { if (shPending) { setShadow(ctx, o, S, st, M); shPending = false; } else noSh(); };
  // reflexo (espelho d'água): cópia de cabeça para baixo que some aos poucos
  if (o.refl > 0.01) {
    ctx.save(); noSh(); const gap = h * (o.reflGap || 0) * 0.8;
    ctx.translate(0, 2 * y1 + gap); ctx.scale(1, -1);
    const g = ctx.createLinearGradient(0, y1, 0, y0 + h * 0.25); g.addColorStop(0, rgba(o.color, Math.min(1, o.refl * 0.6))); g.addColorStop(1, rgba(o.color, 0));
    glyph(ctx, mode === 'imagem' ? (paint(ctx, o, x0, y0, x1, y1, t, L)) : g); ctx.restore();
  }
  // sombra longa: muitas cópias em diagonal
  if (o.longSh > 0.01) {
    const len = o.longSh * M * 0.18, n = Math.min(90, Math.max(3, Math.ceil(len / Math.max(0.8, 1.2 * S)))), a = (o.longAng ?? 45) * Math.PI / 180;
    ctx.save(); noSh();
    for (let i = n; i >= 1; i--) { ctx.save(); ctx.translate(Math.cos(a) * len * i / n, Math.sin(a) * len * i / n); glyph(ctx, rgba(o.shadowColor || '#000000', 0.9 * (1 - (i - 1) / n) * Math.max(0.35, o.shadow || 0.6))); ctx.restore(); }
    ctx.restore();
  }
  // 3D: camadas empilhadas, mais escuras ao fundo
  if (o.depth > 0.01) {
    const len = o.depth * M * 0.06, n = Math.min(60, Math.max(2, Math.ceil(len / Math.max(0.7, S)))), a = (o.d3Ang ?? 45) * Math.PI / 180;
    for (let i = n; i >= 1; i--) { ctx.save(); if (i === n) sh(); else noSh(); ctx.translate(Math.cos(a) * len * i / n, Math.sin(a) * len * i / n); glyph(ctx, hexMix(o.d3Color || '#6b4a2b', '#000000', 0.15 + 0.55 * (i / n))); ctx.restore(); }
  }
  // vídeo dentro (vazado): cobre a tela com uma cor e abre as letras/forma
  if (mode === 'video') {
    const cv = ctx.canvas, W = cv.width, H = cv.height;
    if (!knockCv.c) knockCv.c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : document.createElement('canvas');
    const k = knockCv.c; if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
    const g = k.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none'; g.clearRect(0, 0, W, H);
    g.fillStyle = rgba(o.knockColor || '#000000', o.knockA ?? 1); g.fillRect(0, 0, W, H);
    g.setTransform(ctx.getTransform()); prep?.(g); g.globalCompositeOperation = 'destination-out'; glyph(g, '#000');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); noSh(); ctx.drawImage(k, 0, 0); ctx.restore();
  }
  // brilho (neon)
  if (o.glow > 0.01) {
    ctx.save(); ctx.shadowColor = rgba(o.glowColor || '#7fe3ff', 1); ctx.shadowBlur = (6 + o.glow * 46) * S; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    const gs = rgba(o.glowColor || '#7fe3ff', mode === 'video' ? 0 : 1);
    for (let i = 0; i < (o.glow > 0.55 ? 2 : 1); i++) { if (mode === 'video' || mode === 'nenhum') outline(ctx, Math.max(1, unit * 0.25), rgba(o.glowColor || '#7fe3ff', 1)); else glyph(ctx, gs); }
    ctx.restore(); shPending = false;
  }
  if (o.stroke2 > 0.01) { sh(); outline(ctx, unit * ((o.stroke || 0) + o.stroke2) * 2, o.stroke2Color || '#ffffff'); }
  if (o.stroke > 0.01 && mode !== 'nenhum' && !strokeOver) { sh(); outline(ctx, unit * o.stroke, o.strokeColor || '#000000'); }
  if (mode !== 'nenhum' && mode !== 'video') { sh(); glyph(ctx, paint(ctx, o, x0, y0, x1, y1, t, L)); }
  if (o.stroke > 0.01 && mode !== 'nenhum' && mode !== 'video' && strokeOver) { noSh(); outline(ctx, unit * o.stroke, o.strokeColor || '#000000'); }
  if (mode === 'nenhum' || (mode === 'video' && o.stroke > 0.01)) { sh(); outline(ctx, unit * Math.max(0.2, o.stroke || 0) * (mode === 'nenhum' ? 1 : 0.5), mode === 'nenhum' ? paint(ctx, { ...o, fillMode: o.grad ? 'degrade' : 'cor' }, x0, y0, x1, y1, t, L) : (o.strokeColor || '#000000')); }
  // reflexo de luz passando por cima
  if (o.shine > 0.01) {
    noSh(); const w = x1 - x0, p = L ? cycU(t, L, 0.12) : 0.5, c = x0 - w * 0.6 + p * w * 2.2;
    const g = ctx.createLinearGradient(c - w * 0.18, y0, c + w * 0.18, y1);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${Math.min(0.9, o.shine * 0.85)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    glyph(ctx, g);
  }
  noSh();
}

// ------------------------------------------------------------------ texto
export function drawText(ctx, W, H, t, L, fd, o, S) {
  if (!o.text) return;
  o = posed(o, t, L);
  const st = beginElement(ctx, W, H, t, L, fd, o, S); if (!st) return;
  const { M } = st;
  const px = Math.max(4, Math.round(M * 0.12 * o.size * (1 + (fd?.bass ?? 0) * (o.intensity || 0) * 0.08)));
  ctx.font = `${o.italic ? 'italic ' : ''}${o.bold ? '700' : '500'} ${px}px ${fontCss(o.font)}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${((o.spacing || 0) * px).toFixed(1)}px`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  const [ta, tb] = span(o, L);
  let text = String(counterText(o, t, ta, tb)); if (o.upper) text = text.toUpperCase();
  let lines = text.split('\n');
  if (st.fs.type < 1) { // letra por letra
    const total = text.replace(/\n/g, '').length; let left = Math.floor(total * st.fs.type);
    lines = lines.map((ln) => { const s = ln.slice(0, Math.max(0, left)); left -= ln.length; return s; });
  }
  const lh = px * (o.lineH || 1.2);
  const widths = lines.map((ln) => ctx.measureText(ln).width);
  const maxW = Math.max(1, ...widths);
  const top = -((lines.length - 1) / 2) * lh;
  const ax = o.align === 'left' ? 0 : o.align === 'right' ? -maxW : -maxW / 2; // borda esquerda do bloco
  const lx = o.align === 'left' ? 0 : o.align === 'right' ? 0 : 0;
  if (o.box > 0.01) {
    const pad = px * 0.45, r = (o.boxRadius ?? 0.3) * (lh + pad);
    ctx.save(); ctx.globalAlpha *= o.box; ctx.fillStyle = o.boxColor || '#000000';
    rrect(ctx, ax - pad, top - lh / 2 - pad * 0.6, maxW + pad * 2, lh * lines.length + pad * 1.2, r); ctx.fill(); ctx.restore();
  }
  // v2.0: texto em curva (o.arc de −1 a 1): cada letra anda num arco com o centro no meio do bloco
  const mv = o.tx ? textMove(ctx, o, lines, { top, lh, px, t, a: ta, b: tb }) : null; // palavra por palavra, karaokê… (com movimento o texto fica reto)
  const curved = !mv && Math.abs(o.arc || 0) > 0.01 ? lines.map((ln, i) => arcGlyphs(ctx, ln, o.arc, ax + maxW / 2, top + i * lh, maxW)) : null;
  const letters = (c, m) => { const al = c.textAlign, sp = 'letterSpacing' in c ? c.letterSpacing : null; c.textAlign = 'center'; if (sp) c.letterSpacing = '0px'; for (const g of curved) for (const [ch, x, y, a] of g) { c.save(); c.translate(x, y); c.rotate(a); c[m](ch, 0, 0); c.restore(); } c.textAlign = al; if (sp) c.letterSpacing = sp; };
  const glyph = mv ? mv.glyph : (c, style) => { c.fillStyle = style; if (curved) letters(c, 'fillText'); else lines.forEach((ln, i) => c.fillText(ln, lx, top + i * lh)); };
  const outline = mv ? mv.outline : (c, w, style) => { c.lineJoin = 'round'; c.miterLimit = 2; c.lineWidth = w; c.strokeStyle = style; if (curved) letters(c, 'strokeText'); else lines.forEach((ln, i) => c.strokeText(ln, lx, top + i * lh)); };
  mv?.under(ctx);
  const prep = (c) => { c.font = ctx.font; c.textAlign = ctx.textAlign; c.textBaseline = ctx.textBaseline; if ('letterSpacing' in c) c.letterSpacing = ctx.letterSpacing; };
  const bow = curved ? arcSag(o.arc, maxW) / 2 : 0;
  renderStyled(ctx, o, S, st, M, t, L, [ax, top - lh / 2 - bow, ax + maxW, top + lh * (lines.length - 0.5) + bow], px * 0.12, glyph, outline, prep);
  mv?.over(ctx);
}
const arcAngle = (arc) => Math.max(-1, Math.min(1, arc)) * Math.PI * 1.7;
/** Quanto a curva sobe (altura extra do bloco) para uma linha de largura w. */
function arcSag(arc, w) { const A = Math.abs(arcAngle(arc)); return A < 0.02 ? 0 : (w / A) * (1 - Math.cos(Math.min(Math.PI, A / 2))); }
function arcGlyphs(ctx, ln, arc, cx, cy, maxW) {
  const A = arcAngle(arc), R = maxW / A, chars = [...ln], total = ctx.measureText(ln).width, sag = arcSag(arc, maxW), out = []; let pre = '';
  for (const ch of chars) { const a0 = ctx.measureText(pre).width, a1 = ctx.measureText(pre + ch).width; pre += ch; const a = ((a0 + a1) / 2 - total / 2) / R; out.push([ch, cx + Math.sin(a) * R, cy + R * (1 - Math.cos(a)) - Math.sign(A) * sag / 2, a]); }
  return out;
}
function rrect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ------------------------------------------------------------------ formas
function poly(ctx, n, rx, ry, rot = -Math.PI / 2) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx, Math.sin(a) * ry); } ctx.closePath(); }
function polyPath(ctx, pts, rx, ry) { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * rx, y * ry)); ctx.closePath(); }
/** Traço com largura variável (como pincel) em volta de uma linha: devolve o contorno. */
function brushPath(at, wid, n = 28) {
  const a = [], b = [];
  for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(u), [x1, y1] = at(Math.min(1, u + 0.01)), [x0, y0] = at(Math.max(0, u - 0.01)), l = Math.hypot(x1 - x0, y1 - y0) || 1, k = wid(u); a.push([x - (y1 - y0) / l * k, y + (x1 - x0) / l * k]); b.unshift([x + (y1 - y0) / l * k, y - (x1 - x0) / l * k]); }
  return [...a, ...b];
}
export function shapePath(ctx, o, w, h) {
  if (morePath(ctx, o, w, h)) return;
  const rx = w / 2, ry = h / 2;
  switch (o.shape) {
    case 'quadrado': { const s = Math.min(w, h); rrect(ctx, -s / 2, -s / 2, s, s, (o.radius || 0) * s / 2); break; }
    case 'retangulo': rrect(ctx, -rx, -ry, w, h, (o.radius || 0) * Math.min(w, h) / 2); break;
    case 'circulo': { ctx.beginPath(); ctx.arc(0, 0, Math.min(rx, ry), 0, TAU); break; }
    case 'elipse': ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); break;
    case 'triangulo': poly(ctx, 3, rx, ry); break;
    case 'losango': ctx.beginPath(); ctx.moveTo(0, -ry); ctx.lineTo(rx, 0); ctx.lineTo(0, ry); ctx.lineTo(-rx, 0); ctx.closePath(); break;
    case 'pentagono': poly(ctx, 5, rx, ry); break;
    case 'hexagono': poly(ctx, 6, rx, ry, 0); break;
    case 'octogono': poly(ctx, 8, rx, ry, Math.PI / 8); break;
    case 'estrela': { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU; const k = i % 2 ? 0.45 : 1; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * ry * k); } ctx.closePath(); break; }
    case 'coracao': {
      ctx.beginPath(); ctx.moveTo(0, ry * 0.95);
      ctx.bezierCurveTo(-rx * 1.3, ry * 0.1, -rx * 0.75, -ry * 1.05, 0, -ry * 0.4);
      ctx.bezierCurveTo(rx * 0.75, -ry * 1.05, rx * 1.3, ry * 0.1, 0, ry * 0.95); ctx.closePath(); break;
    }
    case 'anel': { const r = Math.min(rx, ry); const r2 = r * (1 - Math.max(0.05, Math.min(0.9, o.ring ?? 0.25))); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.moveTo(r2, 0); ctx.arc(0, 0, r2, 0, TAU, true); break; }
    case 'linha': rrect(ctx, -rx, -Math.max(1, h * 0.04), w, Math.max(2, h * 0.08), Math.max(1, h * 0.04)); break;
    case 'seta': { const sh = ry * 0.38; ctx.beginPath(); ctx.moveTo(-rx, -sh); ctx.lineTo(rx * 0.25, -sh); ctx.lineTo(rx * 0.25, -ry); ctx.lineTo(rx, 0); ctx.lineTo(rx * 0.25, ry); ctx.lineTo(rx * 0.25, sh); ctx.lineTo(-rx, sh); ctx.closePath(); break; }
    case 'lua': { const r = Math.min(rx, ry); ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.35, Math.PI * 1.65); ctx.arc(r * 0.45, -r * 0.05, r * 0.82, Math.PI * 1.55, Math.PI * 0.45, true); ctx.closePath(); break; }
    case 'balao': { ctx.beginPath(); const bh = ry * 1.5; rrectPath(ctx, -rx, -ry, w, bh, Math.min(w, bh) * 0.25); ctx.moveTo(-rx * 0.35, -ry + bh - 1); ctx.lineTo(-rx * 0.55, ry); ctx.lineTo(-rx * 0.05, -ry + bh - 1); ctx.closePath(); break; }
    case 'nuvem': { ctx.beginPath(); for (const [x, y, r] of [[-0.55, 0.25, 0.42], [-0.15, -0.15, 0.55], [0.35, 0.05, 0.48], [0.62, 0.35, 0.36], [0.05, 0.4, 0.45]]) { ctx.moveTo(x * rx + r * rx, y * ry); ctx.ellipse(x * rx, y * ry, r * rx, r * ry * 1.1, 0, 0, TAU); } break; }
    case 'gota': { ctx.beginPath(); ctx.moveTo(0, -ry); ctx.bezierCurveTo(rx * 0.25, -ry * 0.45, rx, ry * 0.05, rx, ry * 0.35); ctx.arc(0, ry * 0.35, rx, 0, Math.PI); ctx.bezierCurveTo(-rx, ry * 0.05, -rx * 0.25, -ry * 0.45, 0, -ry); ctx.closePath(); break; }
    case 'raio': { ctx.beginPath(); const p = [[0.15, -1], [-0.55, 0.12], [-0.05, 0.12], [-0.2, 1], [0.55, -0.15], [0.05, -0.15], [0.3, -1]]; p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * rx, y * ry)); ctx.closePath(); break; }
    case 'mais': { const a = 0.32; ctx.beginPath(); const p = [[-a, -1], [a, -1], [a, -a], [1, -a], [1, a], [a, a], [a, 1], [-a, 1], [-a, a], [-1, a], [-1, -a], [-a, -a]]; p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * rx, y * ry)); ctx.closePath(); break; }
    case 'flor': { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6, cx = Math.cos(a) * rx * 0.5, cy = Math.sin(a) * ry * 0.5; ctx.moveTo(cx + rx * 0.42, cy); ctx.ellipse(cx, cy, rx * 0.42, ry * 0.42, 0, 0, TAU); } ctx.moveTo(rx * 0.3, 0); ctx.ellipse(0, 0, rx * 0.3, ry * 0.3, 0, 0, TAU); break; }
    case 'sol': { ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = -Math.PI / 2 + i * TAU / 24, k = i % 2 ? 0.7 : 1; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * ry * k); } ctx.closePath(); break; }
    case 'folha': { ctx.beginPath(); ctx.moveTo(0, ry); ctx.bezierCurveTo(-rx * 1.1, ry * 0.2, -rx * 0.6, -ry * 0.8, 0, -ry); ctx.bezierCurveTo(rx * 0.6, -ry * 0.8, rx * 1.1, ry * 0.2, 0, ry); ctx.closePath(); break; }
    case 'selo': { ctx.beginPath(); for (let i = 0; i < 32; i++) { const a = -Math.PI / 2 + i * TAU / 32, k = i % 2 ? 0.84 : 1; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * ry * k); } ctx.closePath(); break; }
    case 'fita': { const q = Math.min(rx * 0.25, ry); ctx.beginPath(); ctx.moveTo(-rx, -ry); ctx.lineTo(rx, -ry); ctx.lineTo(rx - q, 0); ctx.lineTo(rx, ry); ctx.lineTo(-rx, ry); ctx.lineTo(-rx + q, 0); ctx.closePath(); break; }
    case 'moldura': { const q = Math.min(rx, ry) * Math.max(0.02, Math.min(0.9, (o.ring ?? 0.25) * 0.4)); ctx.beginPath(); ctx.rect(-rx, -ry, w, h); ctx.rect(-rx + q, -ry + q, w - 2 * q, h - 2 * q); break; }
    case 'cantos': { const q = Math.min(rx, ry) * 0.09, l = Math.min(rx, ry) * 0.5; ctx.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.rect(a < 0 ? -rx : rx - l, b < 0 ? -ry : ry - q, l, q); ctx.rect(a < 0 ? -rx : rx - q, b < 0 ? -ry + q : ry - l, q, l - q); } break; }
    case 'play': ctx.beginPath(); ctx.moveTo(-rx * 0.8, -ry); ctx.lineTo(rx, 0); ctx.lineTo(-rx * 0.8, ry); ctx.closePath(); break;
    case 'check': polyPath(ctx, [[-1, 0.12], [-0.7, -0.2], [-0.3, 0.24], [0.7, -0.86], [1, -0.56], [-0.28, 0.88]], rx, ry); break;
    case 'xis': polyPath(ctx, [[-1, -0.68], [-0.68, -1], [0, -0.32], [0.68, -1], [1, -0.68], [0.32, 0], [1, 0.68], [0.68, 1], [0, 0.32], [-0.68, 1], [-1, 0.68], [-0.32, 0]], rx, ry); break;
    case 'diagonal': polyPath(ctx, [[-0.86, -1], [1, -1], [0.86, 1], [-1, 1]], rx, ry); break;
    case 'setaCurva': { const p = brushPath((u) => [-0.95 + 1.55 * u, -0.8 + 1.15 * u * u], (u) => 0.06 + 0.07 * u); p.splice(p.length / 2, 0, [0.28, 0.42], [0.92, 0.98], [0.98, -0.02]); polyPath(ctx, p, rx, ry); break; }
    case 'circulado': polyPath(ctx, brushPath((u) => { const a = -2.4 + u * TAU * 1.13, k = 0.9 - 0.09 * u + 0.05 * Math.sin(a * 2 + 1); return [Math.cos(a) * k, Math.sin(a) * k]; }, (u) => 0.012 + 0.045 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05)) ** 0.7, 70), rx, ry); break;
    case 'sublinhado': polyPath(ctx, brushPath((u) => [-0.98 + 1.96 * u, 0.25 * Math.sin(u * 5.2 + 0.4) - 0.2 * u], (u) => 0.1 + 0.34 * Math.sin(Math.PI * u) ** 0.6 * (1 - 0.4 * u), 40), rx, ry); break;
    case 'onda': { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; ctx[i ? 'lineTo' : 'moveTo'](-rx + w * u, -ry * 0.55 + ry * 0.45 * Math.sin(u * TAU * 2)); } ctx.lineTo(rx, ry); ctx.lineTo(-rx, ry); ctx.closePath(); break; }
    default: ctx.beginPath(); ctx.arc(0, 0, Math.min(rx, ry), 0, TAU);
  }
}
function rrectPath(ctx, x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export function drawShape(ctx, W, H, t, L, fd, o, S) {
  o = posed(o, t, L);
  const st = beginElement(ctx, W, H, t, L, fd, o, S); if (!st) return;
  const { M } = st;
  const k = M * (o.size ?? 1) * (1 + (fd?.bass ?? 0) * (o.intensity || 0) * 0.15);
  const w = (o.w ?? 0.35) * k, h = (o.h ?? 0.35) * k;
  if (o.fill === false) o = { ...o, fillMode: 'nenhum' };
  const line = o.shape === 'linha' || o.shape === 'anel';
  const [sa, sb] = span(o, L); o = shapeTime(o, t, sa, sb, M);
  if (o.reg) { drawRegion(ctx, o, w, h, S, (c) => shapePath(c, o, w, h)); if (!(o.stroke > 0.01 || o.glow > 0.01)) return; } // v2.0: desfocar, lupa, holofote… com esta forma
  const glyph = (c, style) => { shapePath(c, o, w, h); c.fillStyle = style; c.fill('evenodd'); };
  const outline = (c, lw, style) => { shapePath(c, o, w, h); c.lineJoin = 'round'; c.lineWidth = Math.max(1, lw); c.strokeStyle = style; c.stroke(); };
  if (line && fillModeOf(o) === 'nenhum') o = { ...o, fillMode: o.grad ? 'degrade' : 'cor' };
  renderStyled(ctx, o, S, st, M, t, L, [-w / 2, -h / 2, w / 2, h / 2], M * 0.03, glyph, outline, null, true);
}

export function overlaySrc(o) { return OVERLAY_FRAMES.get(o.id) || OVERLAY_IMAGES.get(o.mediaId) || null; }
const srcW = (img) => img.videoWidth || img.displayWidth || img.width, srcH = (img) => img.videoHeight || img.displayHeight || img.height;
export function imageSize(o, M) {
  const img = overlaySrc(o);
  const cw = 1 - (o.cropL || 0) - (o.cropR || 0), ch = 1 - (o.cropT || 0) - (o.cropB || 0);
  const ar = img ? (srcW(img) * Math.max(0.05, cw)) / Math.max(1, srcH(img) * Math.max(0.05, ch)) : 1;
  const k = M * 0.5 * (o.size ?? 0.6);
  return ar >= 1 ? [k, k / ar, img] : [k * ar, k, img];
}
// fundo verde (chroma key): deixa transparente a cor escolhida
const ckCache = new Map();
function hexRgb(hex) { const n = parseInt(String(hex || '#00ff00').replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function chromaKey(img, o) {
  const w0 = srcW(img), h0 = srcH(img), sc = Math.min(1, 640 / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * sc)), h = Math.max(1, Math.round(h0 * sc));
  const key = o.id, sig = [o.ckColor, o.ckTol, o.ckSoft, w, h].join('|');
  let c = ckCache.get(key);
  if (c && c.src === img && c.sig === sig && !c.live) return c.cv;
  if (!c) { c = { cv: document.createElement('canvas') }; ckCache.set(key, c); }
  c.cv.width = w; c.cv.height = h;
  const g = c.cv.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), px = d.data;
  const [kr, kg, kb] = hexRgb(o.ckColor);
  const kcb = -0.1687 * kr - 0.3313 * kg + 0.5 * kb, kcr = 0.5 * kr - 0.4187 * kg - 0.0813 * kb;
  const tol = (o.ckTol ?? 0.35) * 180, soft = Math.max(1, (o.ckSoft ?? 0.15) * 180);
  const greenish = kg > kr && kg > kb, bluish = kb > kr && kb > kg;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], gg = px[i + 1], b = px[i + 2];
    const cb = -0.1687 * r - 0.3313 * gg + 0.5 * b, cr = 0.5 * r - 0.4187 * gg - 0.0813 * b;
    const dist = Math.hypot(cb - kcb, cr - kcr);
    const a = dist <= tol ? 0 : dist >= tol + soft ? 1 : (dist - tol) / soft;
    px[i + 3] = Math.round(px[i + 3] * a);
    if (a < 1 || true) { // tira o reflexo verde/azul das bordas
      if (greenish && gg > Math.max(r, b)) px[i + 1] = Math.max(r, b) + (gg - Math.max(r, b)) * a * 0.5;
      if (bluish && b > Math.max(r, gg)) px[i + 2] = Math.max(r, gg) + (b - Math.max(r, gg)) * a * 0.5;
    }
  }
  g.putImageData(d, 0, 0);
  c.src = img; c.sig = sig; c.live = OVERLAY_FRAMES.has(o.id);
  return c.cv;
}
// remover fundo sem tela verde (pessoas): a IA é carregada sob demanda pelo app (RMBG.want)
export const RMBG = { seg: null, want: null, err: null };
const rbCache = new Map();
function removeBg(img, o) {
  if (!RMBG.seg) { RMBG.want?.(); return img; }
  const live = OVERLAY_FRAMES.has(o.id);
  const w0 = srcW(img), h0 = srcH(img), sc = Math.min(1, (live ? 448 : 720) / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * sc)), h = Math.max(1, Math.round(h0 * sc));
  const sig = [o.rbCut, o.rbSoft, w, h].join('|');
  let c = rbCache.get(o.id);
  if (c && c.src === img && c.sig === sig && !c.live) return c.cv;
  if (!c) { c = { cv: document.createElement('canvas') }; rbCache.set(o.id, c); }
  c.cv.width = w; c.cv.height = h;
  const g = c.cv.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  let m = null;
  try { m = personMask(RMBG.seg, c.cv); } catch (e) { RMBG.err = e; }
  if (!m) return img;
  const d = g.getImageData(0, 0, w, h), px = d.data;
  const cut = o.rbCut ?? 0.5, soft = Math.max(0.01, o.rbSoft ?? 0.15);
  const lo = cut - soft, hi = cut + soft;
  for (let y = 0; y < h; y++) {
    const my = Math.min(m.h - 1, Math.floor((y * m.h) / h)) * m.w;
    for (let x = 0; x < w; x++) {
      const v = m.a[my + Math.min(m.w - 1, Math.floor((x * m.w) / w))];
      const a = v <= lo ? 0 : v >= hi ? 1 : (v - lo) / (hi - lo);
      const i = (y * w + x) * 4 + 3;
      px[i] = Math.round(px[i] * a * a * (3 - 2 * a));
    }
  }
  g.putImageData(d, 0, 0);
  c.src = img; c.sig = sig; c.live = live;
  return c.cv;
}
// imagem já recortada no formato (máscara/cantos), para a sombra acompanhar o recorte
const clipCache = new Map();
function clippedImage(ctx, img, o, sx, sy, sw, sh, w, h, r) {
  const tr = ctx.getTransform(), k = Math.max(0.05, Math.hypot(tr.a, tr.b));
  const pw = Math.max(1, Math.min(2048, Math.ceil(w * k))), ph = Math.max(1, Math.min(2048, Math.ceil(h * k)));
  const live = OVERLAY_FRAMES.has(o.id) || !!o.ck || !!o.rmbg;
  const sig = [o.mask, r / Math.max(1, Math.min(w, h)), sx, sy, sw, sh, pw, ph].join('|');
  let c = clipCache.get(o.id);
  if (c && c.src === img && c.sig === sig && !live) return c.cv;
  if (!c) { c = { cv: document.createElement('canvas') }; clipCache.set(o.id, c); }
  if (c.cv.width !== pw || c.cv.height !== ph) { c.cv.width = pw; c.cv.height = ph; }
  const g = c.cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph);
  g.setTransform(pw / w, 0, 0, ph / h, pw / 2, ph / 2);
  g.beginPath();
  if (o.mask && o.mask !== 'nenhuma') shapePath(g, { shape: o.mask }, w, h); else rrect(g, -w / 2, -h / 2, w, h, r);
  g.clip(); g.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  c.src = img; c.sig = sig;
  return c.cv;
}
export function drawImageEl(ctx, W, H, t, L, fd, o, S) {
  o = posed(o, t, L);
  let [w0, h0, img] = imageSize(o, Math.min(W, H)); if (!img) return;
  const st = beginElement(ctx, W, H, t, L, fd, o, S); if (!st) return;
  if (o.rmbg) img = removeBg(img, o);
  if (o.ck) img = chromaKey(img, o);
  const IW = srcW(img), IH = srcH(img);
  const sx = (o.cropL || 0) * IW, sy = (o.cropT || 0) * IH, sw = Math.max(1, (1 - (o.cropL || 0) - (o.cropR || 0)) * IW), sh = Math.max(1, (1 - (o.cropT || 0) - (o.cropB || 0)) * IH);
  const w = w0, h = h0, r = (o.radius || 0) * Math.min(w, h) / 2;
  const path = () => { if (o.mask && o.mask !== 'nenhuma') shapePath(ctx, { shape: o.mask }, w, h); else rrect(ctx, -w / 2, -h / 2, w, h, r); };
  const cf = (o.bright ?? 1) !== 1 || (o.contrast ?? 1) !== 1 || (o.sat ?? 1) !== 1 ? `brightness(${o.bright ?? 1}) contrast(${o.contrast ?? 1}) saturate(${o.sat ?? 1})` : '';
  setShadow(ctx, o, S, st, st.M);
  // v1.69: a sombra/brilho segue o formato da própria imagem (PNG sem fundo continua transparente; antes um retângulo preto ia por trás)
  const shadowOn = (o.shadow || 0) > 0.01 || st.fs.glow > 0.01 || !!st.fs.shColor;
  const needClip = (o.mask && o.mask !== 'nenhuma') || r > 0.5;
  if (cf) ctx.filter = (ctx.filter && ctx.filter !== 'none' ? ctx.filter + ' ' : '') + cf;
  if (needClip && !shadowOn) { ctx.save(); ctx.shadowColor = 'transparent'; path(); ctx.clip(); ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h); ctx.restore(); }
  else if (needClip) { const c = clippedImage(ctx, img, o, sx, sy, sw, sh, w, h, r); ctx.drawImage(c, 0, 0, c.width, c.height, -w / 2, -h / 2, w, h); }
  else ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent';
  if (o.stroke > 0.01) { ctx.shadowColor = 'transparent'; ctx.lineWidth = o.stroke * st.M * 0.02; ctx.strokeStyle = o.strokeColor || '#ffffff'; path(); ctx.stroke(); }
}

/** Para as camadas antigas (visualizadores): aplica tempo e efeitos em volta do desenho original. */
export function wrapLayer(ctx, W, H, t, L, fd, o, S, draw) {
  const hasFx = (o.fx || []).some((f) => f.on);
  const [a, b] = span(o, L);
  const timed = !(a <= 0.001 && b >= L - 0.001) || (o.anIn && o.anIn !== 'nenhuma') || (o.anOut && o.anOut !== 'nenhuma');
  if (!hasFx && !timed) { if (o.blend && o.blend !== 'normal') ctx.globalCompositeOperation = o.blend; draw(); return; }
  const tm = timing(o, t, L); if (!tm) return;
  const fs = fxState(o.fx, t, L, fd);
  const cx = (o.x ?? 0.5) * W, cy = (o.y ?? 0.5) * H;
  ctx.translate(cx + (tm.dx + fs.dx) * W, cy + (tm.dy + fs.dy) * H);
  ctx.rotate(tm.rot + fs.rot); ctx.scale(tm.sc * fs.sc, tm.sc * fs.sc);
  ctx.translate(-cx, -cy);
  const filt = [];
  const vis = Math.max(0, Math.min(1, tm.vis * fs.alpha));
  if (vis < 0.999) filt.push(`opacity(${vis.toFixed(3)})`);
  if (tm.blur + fs.blur > 0.2) filt.push(`blur(${((tm.blur + fs.blur) * S).toFixed(1)}px)`);
  if (fs.hue) filt.push(`hue-rotate(${Math.round(fs.hue % 360)}deg)`);
  filt.push(...fs.f);
  if (fs.glow > 0.01) filt.push(`drop-shadow(0 0 ${((8 + fs.glow * 30) * S).toFixed(1)}px ${rgba(fs.glowColor, 0.9)})`);
  if (filt.length) ctx.filter = filt.join(' ');
  if (o.blend && o.blend !== 'normal') ctx.globalCompositeOperation = o.blend;
  draw();
}

// ------------------------------------------------------------------ caixa do elemento (para mexer direto na prévia)
const SQUARE_SHAPES = new Set(['quadrado', 'circulo', 'anel', 'lua']);
export const isSquareShape = (s) => SQUARE_SHAPES.has(s);
/** Caixa do elemento na pose base (sem animações): { cx, cy, w, h, rot (rad) } em pixels do canvas. */
export function elementBox(ctx, W, H, o) {
  const M = Math.min(W, H);
  const cx = (o.x ?? 0.5) * W, cy = (o.y ?? 0.5) * H, rot = ((o.rot || 0) * Math.PI) / 180;
  if (o.type === 'forma') {
    const k = M * (o.size ?? 1);
    let w = (o.w ?? 0.35) * k, h = (o.h ?? 0.35) * k;
    if (SQUARE_SHAPES.has(o.shape)) w = h = Math.min(w, h);
    if (o.shape === 'linha') h = Math.max(h * 0.08, M * 0.03);
    return { cx, cy, w, h, rot };
  }
  if (o.type === 'texto') {
    const px = Math.max(4, Math.round(M * 0.12 * (o.size ?? 0.5)));
    ctx.save();
    ctx.font = `${o.italic ? 'italic ' : ''}${o.bold ? '700' : '500'} ${px}px ${fontCss(o.font)}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${((o.spacing || 0) * px).toFixed(1)}px`;
    let text = String(o.text || ' '); if (o.upper) text = text.toUpperCase();
    const lines = text.split('\n');
    const maxW = Math.max(px * 0.5, ...lines.map((ln) => ctx.measureText(ln).width));
    ctx.restore();
    const lh = px * (o.lineH || 1.2), pad = o.box > 0.01 ? px * 0.45 : px * 0.12;
    const w = maxW + pad * 2, h = lh * lines.length + pad + (Math.abs(o.arc || 0) > 0.01 ? arcSag(o.arc, maxW) : 0);
    // o texto é ancorado pela borda conforme o alinhamento
    const off = o.align === 'left' ? maxW / 2 : o.align === 'right' ? -maxW / 2 : 0;
    const fx = o.flipH ? -1 : 1;
    return { cx: cx + Math.cos(rot) * off * fx, cy: cy + Math.sin(rot) * off * fx, w, h, rot };
  }
  if (o.type === 'imagem') { const [w, h] = imageSize(o, M); return { cx, cy, w, h, rot }; }
  const s = M * 0.5 * (o.size ?? 1);
  return { cx, cy, w: s, h: s, rot: 0 };
}
