// Brisa Lab Studio — efeitos de vídeo aplicados ao quadro inteiro (filtros, câmera,
// retrô, luz), no espírito dos editores de vídeo para celular. Tudo depende só do
// tempo dentro do loop (ciclos inteiros), então o vídeo continua fechando o loop.
import { rng } from '../audio/dsp.js';
import { gradeFast } from './gl-grade.js';
import { installCaleido } from './vfx-caleido.js';
import { installCine } from './vfx-cine.js';
import { installCanal } from './vfx-canal.js';

const TAU = Math.PI * 2;

const C = {
  amount: { key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 },
  speed: { key: 'speed', label: 'Velocidade', min: 0.2, max: 3, step: 0.1 },
};
export const VFX_TYPES = {
  filtro: { name: 'Filtro de cor', icon: '🎨', group: 'Cor', def: { amount: 0.7, preset: 'cinema' },
    controls: [C.amount, { key: 'preset', label: 'Filtro', type: 'select', options: [
      { v: 'cinema', t: 'Cinema (laranja e azul)' }, { v: 'quente', t: 'Quente' }, { v: 'frio', t: 'Frio' }, { v: 'vintage', t: 'Vintage' },
      { v: 'pb', t: 'Preto e branco' }, { v: 'sepia', t: 'Sépia' }, { v: 'sonho', t: 'Sonho (pastel)' }, { v: 'noite', t: 'Noite' }, { v: 'neon', t: 'Neon vibrante' }, { v: 'dourado', t: 'Dourado' },
      { v: 'tealOrange', t: 'Blockbuster (azul e laranja forte)' }, { v: 'moody', t: 'Melancólico (escuro e frio)' }, { v: 'pastel', t: 'Pastel suave' }, { v: 'filme', t: 'Filme analógico' },
      { v: 'desbotado', t: 'Desbotado (matte)' }, { v: 'vivo', t: 'Cores vivas' }, { v: 'outono', t: 'Outono' }, { v: 'floresta', t: 'Floresta (verde)' }, { v: 'lavanda', t: 'Lavanda' }, { v: 'contraste', t: 'Contraste alto' }] }] },
  lut: { name: 'LUT importado (.cube)', icon: '🎞️', group: 'Cor', def: { amount: 1, lutId: null, lutName: '' }, controls: [C.amount] },
  curvas: { name: 'Curvas e tons (avançado)', icon: '📈', group: 'Cor', def: { amount: 1, sombras: 0, meios: 0, luzes: 0, corSombra: '#1d4f7a', tomSombra: 0, corLuz: '#ffb36b', tomLuz: 0 },
    controls: [C.amount, { key: 'sombras', label: 'Sombras (escuros)', min: -1, max: 1, step: 0.01 }, { key: 'meios', label: 'Meios-tons', min: -1, max: 1, step: 0.01 }, { key: 'luzes', label: 'Luzes (claros)', min: -1, max: 1, step: 0.01 },
      { key: 'corSombra', label: 'Cor nas sombras', type: 'color' }, { key: 'tomSombra', label: 'Quanto de cor nas sombras', min: 0, max: 1, step: 0.01 },
      { key: 'corLuz', label: 'Cor nas luzes', type: 'color' }, { key: 'tomLuz', label: 'Quanto de cor nas luzes', min: 0, max: 1, step: 0.01 }] },
  ajustes: { name: 'Ajustes de imagem', icon: '🎚️', group: 'Cor', def: { amount: 1, bright: 1, contrast: 1, sat: 1, hue: 0, temp: 0, fade: 0 },
    controls: [{ key: 'bright', label: 'Brilho', min: 0.4, max: 1.6, step: 0.01 }, { key: 'contrast', label: 'Contraste', min: 0.5, max: 1.8, step: 0.01 },
      { key: 'sat', label: 'Saturação', min: 0, max: 2.5, step: 0.01 }, { key: 'hue', label: 'Matiz (graus)', min: -180, max: 180, step: 1 },
      { key: 'temp', label: 'Temperatura (frio ↔ quente)', min: -1, max: 1, step: 0.01 }, { key: 'fade', label: 'Desbotado (pretos lavados)', min: 0, max: 1, step: 0.01 }] },
  duotone: { name: 'Duas cores (duotone)', icon: '🌗', group: 'Cor', def: { amount: 0.8, color: '#1b1f5e', color2: '#ffb86b' },
    controls: [C.amount, { key: 'color', label: 'Cor das sombras', type: 'color' }, { key: 'color2', label: 'Cor das luzes', type: 'color' }] },
  arcoIris: { name: 'Cores girando', icon: '🌈', group: 'Cor', def: { amount: 0.6, speed: 1 }, controls: [C.amount, C.speed] },
  pulsoCor: { name: 'Pulso de cor na batida', icon: '💗', group: 'Luz', def: { amount: 0.5, color: '#ff5fa2', react: 1 },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  neblina: { name: 'Neblina', icon: '🌫️', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#dfe8ff' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }] },
  raios: { name: 'Raios de luz', icon: '☀️', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#fff1c9', angle: 0.25 },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }, { key: 'angle', label: 'Direção', min: -1, max: 1, step: 0.01 }] },
  vibracao: { name: 'Vibração', icon: '〰️', group: 'Câmera', def: { amount: 0.4, speed: 1, react: 0.6 },
    controls: [C.amount, { key: 'speed', label: 'Rapidez', min: 0.2, max: 3, step: 0.1 }, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  zoomLento: { name: 'Zoom lento (vai e volta)', icon: '🔭', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  rotacao: { name: 'Giro suave', icon: '🔄', group: 'Câmera', def: { amount: 0.4, speed: 1 }, controls: [C.amount, C.speed] },
  ondulacao: { name: 'Ondulação (água)', icon: '🌊', group: 'Estilo', def: { amount: 0.4, speed: 1, react: 0.3 },
    controls: [C.amount, C.speed, { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 }] },
  moldura: { name: 'Moldura', icon: '🖼️', group: 'Estilo', def: { amount: 1, color: '#f4efe6', size: 0.3, radius: 0.3 },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }, { key: 'size', label: 'Espessura', min: 0, max: 1, step: 0.01 }, { key: 'radius', label: 'Cantos arredondados', min: 0, max: 1, step: 0.01 }] },
  glitch: { name: 'Glitch na batida', icon: '⚡', group: 'Retrô', def: { amount: 0.5, react: 0.8 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  brilhoSuave: { name: 'Brilho suave (glow)', icon: '🌟', group: 'Luz', def: { amount: 0.5, react: 0.4, size: 0.5 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }, { key: 'size', label: 'Espalhamento', min: 0, max: 1, step: 0.01 }] },
  luzes: { name: 'Vazamento de luz', icon: '🌅', group: 'Luz', def: { amount: 0.5, speed: 1, color: '#ff9a52', color2: '#ff5fa2' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' }] },
  flash: { name: 'Flash na batida', icon: '💥', group: 'Luz', def: { amount: 0.35, color: '#ffffff' },
    controls: [C.amount, { key: 'color', label: 'Cor', type: 'color' }] },
  estrelas: { name: 'Brilhos cintilantes', icon: '✨', group: 'Luz', def: { amount: 0.6, count: 40, color: '#fff6d8' },
    controls: [C.amount, { key: 'count', label: 'Quantidade', min: 5, max: 150, step: 5 }, { key: 'color', label: 'Cor', type: 'color' }] },
  zoomBatida: { name: 'Zoom na batida', icon: '🔍', group: 'Câmera', def: { amount: 0.4 }, controls: [C.amount] },
  tremor: { name: 'Tremor na batida', icon: '📳', group: 'Câmera', def: { amount: 0.3 }, controls: [C.amount] },
  balanco: { name: 'Câmera flutuando', icon: '🎈', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  caleidoscopio: { name: 'Caleidoscópio', icon: '🔮', group: 'Estilo', def: { amount: 1, spin: 0.3 },
    controls: [C.amount, { key: 'spin', label: 'Giro', min: 0, max: 1, step: 0.01 }] },
  espelho: { name: 'Espelho', icon: '🪞', group: 'Estilo', def: { amount: 1, mode: 'h' },
    controls: [C.amount, { key: 'mode', label: 'Direção', type: 'select', options: [{ v: 'h', t: 'Esquerda → direita' }, { v: 'v', t: 'Cima → baixo' }] }] },
  pixel: { name: 'Pixelado (mosaico)', icon: '👾', group: 'Estilo', def: { amount: 0.3 }, controls: [C.amount] },
  rgb: { name: 'Separação RGB', icon: '🌈', group: 'Retrô', def: { amount: 0.4, react: 0.5 },
    controls: [C.amount, { key: 'react', label: 'Reage aos graves', min: 0, max: 1, step: 0.01 }] },
  vhs: { name: 'Fita VHS', icon: '📼', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  filmeAntigo: { name: 'Filme antigo', icon: '🎞️', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  bordas: { name: 'Desfoque nas bordas', icon: '🫧', group: 'Estilo', def: { amount: 0.5, size: 0.5 },
    controls: [C.amount, { key: 'size', label: 'Área nítida', min: 0.1, max: 0.9, step: 0.01 }] },
  cinema: { name: 'Barras de cinema', icon: '🎬', group: 'Estilo', def: { amount: 0.5 }, controls: [C.amount] },
  bokeh: { name: 'Luzes desfocadas (bokeh)', icon: '🔆', group: 'Luz', def: { amount: 0.6, speed: 1, count: 18, color: '#ffd59a', react: 0.3 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 4, max: 50, step: 1 }, { key: 'color', label: 'Cor', type: 'color' }, { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 }] },
  neve: { name: 'Neve caindo', icon: '❄️', group: 'Clima', def: { amount: 0.6, speed: 1, count: 120, wind: 0.2 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 20, max: 400, step: 10 }, { key: 'wind', label: 'Vento', min: -1, max: 1, step: 0.05 }] },
  chuvaFx: { name: 'Chuva na tela', icon: '🌧️', group: 'Clima', def: { amount: 0.5, speed: 1, count: 160, wind: 0.15 },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 30, max: 500, step: 10 }, { key: 'wind', label: 'Vento', min: -1, max: 1, step: 0.05 }] },
  poeira: { name: 'Poeira dourada no ar', icon: '🌟', group: 'Clima', def: { amount: 0.6, speed: 1, count: 70, color: '#ffe2a6' },
    controls: [C.amount, C.speed, { key: 'count', label: 'Quantidade', min: 10, max: 200, step: 5 }, { key: 'color', label: 'Cor', type: 'color' }] },
  aurora: { name: 'Aurora boreal', icon: '🌌', group: 'Luz', def: { amount: 0.55, speed: 1, color: '#46f0b0', color2: '#8a6bff' },
    controls: [C.amount, C.speed, { key: 'color', label: 'Cor 1', type: 'color' }, { key: 'color2', label: 'Cor 2', type: 'color' }] },
  crt: { name: 'TV antiga (linhas)', icon: '📺', group: 'Retrô', def: { amount: 0.5 }, controls: [C.amount] },
  vinhetaCor: { name: 'Vinheta colorida', icon: '⭕', group: 'Cor', def: { amount: 0.5, size: 0.5, color: '#3a1d6e' },
    controls: [C.amount, { key: 'size', label: 'Tamanho', min: 0, max: 1, step: 0.01 }, { key: 'color', label: 'Cor', type: 'color' }] },
  respirarLuz: { name: 'Luz respirando', icon: '🫁', group: 'Luz', def: { amount: 0.4, speed: 0.5 }, controls: [C.amount, C.speed] },
};
// ---- v1.67: repertório ampliado (partículas, distorção, molduras, cor, câmera, retrô)
const CO = (key = 'color', label = 'Cor') => ({ key, label, type: 'color' });
const CNT = (min, max, step = 1) => ({ key: 'count', label: 'Quantidade', min, max, step });
const WIND = { key: 'wind', label: 'Vento', min: -1, max: 1, step: 0.05 };
const REACT = { key: 'react', label: 'Reage ao som', min: 0, max: 1, step: 0.01 };
const SIZE = (label = 'Tamanho') => ({ key: 'size', label, min: 0, max: 1, step: 0.01 });
const SEL = (key, label, opts) => ({ key, label, type: 'select', options: opts.map(([v, t]) => ({ v, t })) });
Object.assign(VFX_TYPES, {
  // Partículas
  petalas: { name: 'Pétalas caindo', icon: '🌸', group: 'Partículas', def: { amount: 0.85, speed: 1, count: 40, color: '#ffb7cf', wind: 0.3 }, controls: [C.amount, C.speed, CNT(5, 150), CO(), WIND] },
  folhas: { name: 'Folhas de outono', icon: '🍂', group: 'Partículas', def: { amount: 0.9, speed: 1, count: 26, wind: 0.3 }, controls: [C.amount, C.speed, CNT(4, 100), WIND] },
  bolhas: { name: 'Bolhas subindo', icon: '🫧', group: 'Partículas', def: { amount: 0.7, speed: 1, count: 28, react: 0.3 }, controls: [C.amount, C.speed, CNT(4, 120), REACT] },
  vagalumes: { name: 'Vaga-lumes', icon: '🪲', group: 'Partículas', def: { amount: 0.8, speed: 1, count: 30, color: '#d8ff6b' }, controls: [C.amount, C.speed, CNT(4, 120), CO()] },
  brasas: { name: 'Brasas subindo (fogueira)', icon: '🔥', group: 'Partículas', def: { amount: 0.8, speed: 1, count: 70, color: '#ff8a2a', wind: 0.1 }, controls: [C.amount, C.speed, CNT(10, 250, 5), CO(), WIND] },
  coracoes: { name: 'Corações flutuando', icon: '💕', group: 'Partículas', def: { amount: 0.8, speed: 1, count: 18, color: '#ff5f8f', react: 0.3 }, controls: [C.amount, C.speed, CNT(3, 80), CO(), REACT] },
  confete: { name: 'Confete', icon: '🎊', group: 'Partículas', def: { amount: 0.9, speed: 1, count: 80, wind: 0.1 }, controls: [C.amount, C.speed, CNT(10, 300, 5), WIND] },
  cadentes: { name: 'Estrelas cadentes', icon: '🌠', group: 'Partículas', def: { amount: 0.8, speed: 1, count: 4, color: '#ffffff' }, controls: [C.amount, C.speed, CNT(1, 16), CO()] },
  fumaca: { name: 'Fumaça / incenso', icon: '💨', group: 'Partículas', def: { amount: 0.6, speed: 1, count: 22, color: '#cfd3dc', x: 0.5, spread: 0.3 },
    controls: [C.amount, C.speed, CNT(6, 60), CO(), { key: 'x', label: 'Posição (esquerda ↔ direita)', min: 0, max: 1, step: 0.01 }, { key: 'spread', label: 'Largura', min: 0, max: 1, step: 0.01 }] },
  notas: { name: 'Notas musicais', icon: '🎵', group: 'Partículas', def: { amount: 0.85, speed: 1, count: 14, color: '#ffffff', react: 0.5 }, controls: [C.amount, C.speed, CNT(3, 60), CO(), REACT] },
  borboletas: { name: 'Borboletas', icon: '🦋', group: 'Partículas', def: { amount: 0.9, speed: 1, count: 6, color: '#7fd0ff' }, controls: [C.amount, C.speed, CNT(1, 24), CO()] },
  // Clima
  relampago: { name: 'Relâmpago', icon: '🌩️', group: 'Clima', def: { amount: 0.8, speed: 1, color: '#dfe8ff' }, controls: [C.amount, { key: 'speed', label: 'Frequência', min: 0.2, max: 3, step: 0.1 }, CO()] },
  nuvens: { name: 'Nuvens passando', icon: '☁️', group: 'Clima', def: { amount: 0.55, speed: 1, count: 6, color: '#ffffff', y: 0.25 },
    controls: [C.amount, C.speed, CNT(2, 16), CO(), { key: 'y', label: 'Altura no céu', min: 0, max: 1, step: 0.01 }] },
  gotas: { name: 'Gotas no vidro', icon: '💧', group: 'Clima', def: { amount: 0.8, speed: 1, count: 40 }, controls: [C.amount, C.speed, CNT(5, 150)] },
  calor: { name: 'Ar tremendo (calor)', icon: '🌡️', group: 'Clima', def: { amount: 0.4, speed: 1 }, controls: [C.amount, C.speed] },
  // Luz
  flare: { name: 'Reflexo de lente', icon: '🌞', group: 'Luz', def: { amount: 0.7, speed: 1, color: '#ffd9a0', x: 0.25, y: 0.22 },
    controls: [C.amount, C.speed, CO(), { key: 'x', label: 'Posição do sol (horizontal)', min: 0, max: 1, step: 0.01 }, { key: 'y', label: 'Posição do sol (vertical)', min: 0, max: 1, step: 0.01 }] },
  holofote: { name: 'Holofote (luz de palco)', icon: '🔦', group: 'Luz', def: { amount: 0.7, speed: 1, size: 0.45, color: '#fff2d6' }, controls: [C.amount, C.speed, SIZE('Tamanho da luz'), CO()] },
  prisma: { name: 'Luz de prisma (arco-íris)', icon: '💎', group: 'Luz', def: { amount: 0.5, speed: 1, angle: 0.3 }, controls: [C.amount, C.speed, { key: 'angle', label: 'Direção', min: -1, max: 1, step: 0.01 }] },
  orton: { name: 'Sonho (brilho suave Orton)', icon: '💭', group: 'Luz', def: { amount: 0.6, size: 0.5 }, controls: [C.amount, SIZE('Suavidade')] },
  // Cor (só cor: vão juntos pela placa de vídeo)
  corSeletiva: { name: 'Só uma cor (cor seletiva)', icon: '🎯', group: 'Cor', def: { amount: 1, color: '#e0303a', tol: 0.12 }, controls: [C.amount, CO('color', 'Cor que fica'), { key: 'tol', label: 'Tolerância', min: 0.02, max: 0.5, step: 0.01 }] },
  negativo: { name: 'Negativo', icon: '◑', group: 'Cor', def: { amount: 1 }, controls: [C.amount] },
  termico: { name: 'Câmera térmica', icon: '🌡', group: 'Cor', def: { amount: 1 }, controls: [C.amount] },
  infravermelho: { name: 'Infravermelho (folhas rosas)', icon: '🌺', group: 'Cor', def: { amount: 1 }, controls: [C.amount] },
  posterizar: { name: 'Pôster (poucas cores)', icon: '🖍️', group: 'Cor', def: { amount: 1, levels: 5 }, controls: [C.amount, { key: 'levels', label: 'Tons por cor', min: 2, max: 12, step: 1 }] },
  mapaCor: { name: 'Mapa de cores (3 cores)', icon: '🟣', group: 'Cor', def: { amount: 0.85, color: '#120a3a', color2: '#d6336c', color3: '#ffd166' },
    controls: [C.amount, CO('color', 'Escuros'), CO('color2', 'Meios'), CO('color3', 'Claros')] },
  canais: { name: 'Trocar cores (canais)', icon: '🔀', group: 'Cor', def: { amount: 1, mode: 'gbr' },
    controls: [C.amount, SEL('mode', 'Troca', [['gbr', 'Verde→vermelho'], ['brg', 'Azul→vermelho'], ['rbg', 'Verde↔azul'], ['grb', 'Vermelho↔verde'], ['bgr', 'Vermelho↔azul']])] },
  // Câmera
  camMao: { name: 'Câmera na mão', icon: '🤳', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  kenBurns: { name: 'Ken Burns (zoom + deslizar)', icon: '🧭', group: 'Câmera', def: { amount: 0.6, speed: 1 }, controls: [C.amount, C.speed] },
  zoomRitmo: { name: 'Zoom ritmado (impacto)', icon: '🥁', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, { key: 'speed', label: 'Batidas por segundo', min: 0.2, max: 4, step: 0.1 }] },
  zoomBlur: { name: 'Desfoque de zoom', icon: '🎯', group: 'Câmera', def: { amount: 0.4, react: 0.5 }, controls: [C.amount, REACT] },
  desfoqueMov: { name: 'Desfoque de movimento', icon: '🏎️', group: 'Câmera', def: { amount: 0.4, mode: 'h' }, controls: [C.amount, SEL('mode', 'Direção', [['h', 'Horizontal'], ['v', 'Vertical'], ['d', 'Diagonal']])] },
  tiltShift: { name: 'Miniatura (tilt-shift)', icon: '🏘️', group: 'Câmera', def: { amount: 0.7, y: 0.55, size: 0.3 },
    controls: [C.amount, { key: 'y', label: 'Faixa nítida (altura)', min: 0, max: 1, step: 0.01 }, SIZE('Largura da faixa nítida')] },
  foco: { name: 'Foco que respira', icon: '👁️', group: 'Câmera', def: { amount: 0.5, speed: 1 }, controls: [C.amount, C.speed] },
  // Distorção
  lente: { name: 'Lente (olho de peixe / bolha)', icon: '🐟', group: 'Distorção', def: { amount: 0.6, mode: 'peixe' },
    controls: [C.amount, SEL('mode', 'Tipo', [['peixe', 'Olho de peixe'], ['bolha', 'Bolha no centro'], ['beliscar', 'Beliscar (encolhe o centro)']])] },
  redemoinho: { name: 'Redemoinho', icon: '🌀', group: 'Distorção', def: { amount: 0.5, speed: 1, size: 0.6 }, controls: [C.amount, C.speed, SIZE()] },
  telaDividida: { name: 'Tela dividida', icon: '🔲', group: 'Distorção', def: { amount: 1, mode: '4', gap: 0.2, color: '#000000' },
    controls: [C.amount, SEL('mode', 'Divisão', [['2h', '2 lado a lado'], ['2v', '2 em cima/embaixo'], ['3h', '3 lado a lado'], ['4', '4 (2×2)'], ['9', '9 (3×3)']]), { key: 'gap', label: 'Linha entre as partes', min: 0, max: 1, step: 0.01 }, CO('color', 'Cor da linha')] },
  tunel: { name: 'Túnel infinito', icon: '🕳️', group: 'Distorção', def: { amount: 0.8, speed: 1, spin: 0.2 }, controls: [C.amount, C.speed, { key: 'spin', label: 'Giro', min: -1, max: 1, step: 0.01 }] },
  ecoCores: { name: 'Eco de cores (prisma)', icon: '🔆', group: 'Distorção', def: { amount: 0.5, speed: 1, react: 0.4 }, controls: [C.amount, C.speed, REACT] },
  // Estilo
  neonBorda: { name: 'Contorno neon', icon: '💡', group: 'Estilo', def: { amount: 0.8, color: '#4ff0ff', dark: 0.5, react: 0.4 },
    controls: [C.amount, CO(), { key: 'dark', label: 'Escurecer o resto', min: 0, max: 1, step: 0.01 }, REACT] },
  desenho: { name: 'Desenho a lápis', icon: '✏️', group: 'Estilo', def: { amount: 1, cor: 0.2 }, controls: [C.amount, { key: 'cor', label: 'Manter cores', min: 0, max: 1, step: 0.01 }] },
  halftone: { name: 'Pontilhado (retícula)', icon: '⚫', group: 'Estilo', def: { amount: 1, size: 0.3, mode: 'cor' },
    controls: [C.amount, SIZE('Tamanho dos pontos'), SEL('mode', 'Estilo', [['cor', 'Colorido no escuro'], ['papel', 'Preto no papel']])] },
  aquarela: { name: 'Aquarela', icon: '🎨', group: 'Estilo', def: { amount: 0.9 }, controls: [C.amount] },
  vidro: { name: 'Vidro fosco / canelado', icon: '🪟', group: 'Estilo', def: { amount: 0.7, mode: 'fosco' }, controls: [C.amount, SEL('mode', 'Tipo', [['fosco', 'Fosco'], ['canelado', 'Canelado (listras)']])] },
  // Retrô
  granulado: { name: 'Granulado de filme', icon: '🌾', group: 'Retrô', def: { amount: 0.4, size: 0.3 }, controls: [C.amount, SIZE('Tamanho do grão')] },
  lomo: { name: 'Lomo (câmera de brinquedo)', icon: '📷', group: 'Retrô', def: { amount: 0.7 }, controls: [C.amount] },
  console4: { name: 'Console antigo (4 tons)', icon: '🕹️', group: 'Retrô', def: { amount: 1 }, controls: [C.amount] },
  bit8: { name: '8-bit (videogame)', icon: '👾', group: 'Retrô', def: { amount: 1, size: 0.3 }, controls: [C.amount, SIZE('Tamanho dos pixels')] },
  super8: { name: 'Super 8 (filme caseiro)', icon: '📽️', group: 'Retrô', def: { amount: 0.7 }, controls: [C.amount] },
  // Molduras e telas
  rec: { name: 'Visor de câmera (REC)', icon: '🔴', group: 'Molduras', def: { amount: 1, color: '#ffffff' }, controls: [C.amount, CO()] },
  polaroid: { name: 'Foto instantânea', icon: '🖼', group: 'Molduras', def: { amount: 1, color: '#f7f4ee', size: 0.3 }, controls: [C.amount, CO(), SIZE('Espessura')] },
  tiraFilme: { name: 'Tira de filme', icon: '🎞', group: 'Molduras', def: { amount: 1, speed: 0.5 }, controls: [C.amount, { key: 'speed', label: 'Velocidade (0 = parada)', min: 0, max: 3, step: 0.1 }] },
  molduraNeon: { name: 'Moldura neon', icon: '🟪', group: 'Molduras', def: { amount: 0.9, color: '#ff4fd8', color2: '#4ff0ff', size: 0.3, react: 0.5 },
    controls: [C.amount, CO('color', 'Cor 1'), CO('color2', 'Cor 2'), SIZE('Espessura'), REACT] },
  circulo: { name: 'Janela redonda', icon: '⚪', group: 'Molduras', def: { amount: 1, size: 0.6, color: '#000000' }, controls: [C.amount, SIZE(), CO()] },
});
VFX_TYPES.moldura.group = 'Molduras'; VFX_TYPES.cinema.group = 'Molduras';
VFX_TYPES.espelho.controls[1].options.push({ v: 'hi', t: 'Direita → esquerda' }, { v: 'vi', t: 'Baixo → cima' }, { v: 'q', t: '4 lados (caleidoscópio simples)' });
// grupos com ícone (para a biblioteca de efeitos)
export const VFX_GROUP_ICONS = { Cor: '🎨', Luz: '💡', Clima: '🌦️', 'Partículas': '✨', 'Câmera': '🎥', 'Distorção': '🌀', Estilo: '🖌️', 'Retrô': '📼', Molduras: '🖼️' };
export const VFX_GROUPS = ['Cor', 'Luz', 'Clima', 'Partículas', 'Câmera', 'Distorção', 'Estilo', 'Retrô', 'Molduras'];

export function newVfx(type) {
  return { id: Math.random().toString(36).slice(2, 9), type, on: true, ...JSON.parse(JSON.stringify(VFX_TYPES[type].def)) };
}

const PRESET_FILTERS = {
  cinema: ['contrast(1.12) saturate(1.1)', [['#ff9b4a', 'soft-light', 0.35], ['#1d6f8a', 'soft-light', 0.25]]],
  quente: ['sepia(0.3) saturate(1.25) hue-rotate(-8deg)', [['#ff9e57', 'soft-light', 0.3]]],
  frio: ['saturate(0.95) hue-rotate(12deg)', [['#4a86ff', 'soft-light', 0.35]]],
  vintage: ['sepia(0.45) contrast(0.9) brightness(1.05) saturate(0.85)', [['#f3d9a4', 'multiply', 0.18]]],
  pb: ['grayscale(1) contrast(1.15)', []],
  sepia: ['sepia(0.95) contrast(1.05)', []],
  sonho: ['brightness(1.08) saturate(0.85) contrast(0.88)', [['#ffc6e8', 'screen', 0.15]]],
  noite: ['brightness(0.78) saturate(0.7) hue-rotate(18deg)', [['#1b2b6b', 'soft-light', 0.45]]],
  neon: ['saturate(1.8) contrast(1.2)', [['#a24bff', 'soft-light', 0.25]]],
  dourado: ['sepia(0.25) saturate(1.3) contrast(1.05)', [['#ffc65a', 'soft-light', 0.4]]],
  tealOrange: ['contrast(1.2) saturate(1.25)', [['#ff8a3d', 'soft-light', 0.45], ['#00707a', 'soft-light', 0.4]]],
  moody: ['brightness(0.85) contrast(1.15) saturate(0.7)', [['#1a3346', 'soft-light', 0.5], ['#0b1420', 'multiply', 0.15]]],
  pastel: ['brightness(1.1) contrast(0.8) saturate(0.75)', [['#ffd6f0', 'soft-light', 0.3], ['#c8f0ff', 'screen', 0.08]]],
  filme: ['sepia(0.18) contrast(1.08) saturate(0.9)', [['#2a4d3a', 'soft-light', 0.25], ['#ffd9a0', 'soft-light', 0.25]]],
  desbotado: ['contrast(0.78) brightness(1.06) saturate(0.8)', [['#3a3550', 'screen', 0.12]]],
  vivo: ['saturate(1.6) contrast(1.1)', []],
  outono: ['sepia(0.2) saturate(1.35) hue-rotate(-14deg)', [['#ff7a2f', 'soft-light', 0.35]]],
  floresta: ['saturate(1.15) hue-rotate(-6deg) contrast(1.05)', [['#2f8a4a', 'soft-light', 0.35]]],
  lavanda: ['saturate(0.85) brightness(1.05)', [['#b08cff', 'soft-light', 0.4]]],
  contraste: ['contrast(1.45) saturate(1.1)', []],
};
// LUT 3D (.cube): guardado reamostrado numa grade 64×64×64 (busca rápida por pixel)
export const LUTS = new Map(); // id -> Uint8Array(64^3*3)
export function parseCube(text) {
  let N = 0, dmin = [0, 0, 0], dmax = [1, 1, 1]; const vals = [];
  for (const raw of text.split(/\r?\n/)) {
    const ln = raw.trim(); if (!ln || ln[0] === '#') continue;
    const up = ln.toUpperCase();
    if (up.startsWith('LUT_3D_SIZE')) { N = parseInt(ln.split(/\s+/)[1], 10); continue; }
    if (up.startsWith('DOMAIN_MIN')) { dmin = ln.split(/\s+/).slice(1, 4).map(Number); continue; }
    if (up.startsWith('DOMAIN_MAX')) { dmax = ln.split(/\s+/).slice(1, 4).map(Number); continue; }
    if (/^[A-Z_]/.test(up)) continue;
    const p = ln.split(/\s+/).map(Number); if (p.length >= 3 && p.every(Number.isFinite)) vals.push(p[0], p[1], p[2]);
  }
  if (!N || N < 2 || N > 256 || vals.length < N * N * N * 3) throw new Error('Arquivo .cube inválido (só LUT 3D).');
  const G = 64, out = new Uint8Array(G * G * G * 3);
  const src = (r, g, b, c) => vals[((b * N + g) * N + r) * 3 + c];
  for (let bi = 0; bi < G; bi++) for (let gi = 0; gi < G; gi++) for (let ri = 0; ri < G; ri++) {
    const fr = ((ri / (G - 1)) - dmin[0]) / ((dmax[0] - dmin[0]) || 1) * (N - 1), fg = ((gi / (G - 1)) - dmin[1]) / ((dmax[1] - dmin[1]) || 1) * (N - 1), fb = ((bi / (G - 1)) - dmin[2]) / ((dmax[2] - dmin[2]) || 1) * (N - 1);
    const r0 = Math.max(0, Math.min(N - 2, Math.floor(fr))), g0 = Math.max(0, Math.min(N - 2, Math.floor(fg))), b0 = Math.max(0, Math.min(N - 2, Math.floor(fb)));
    const kr = Math.max(0, Math.min(1, fr - r0)), kg = Math.max(0, Math.min(1, fg - g0)), kb = Math.max(0, Math.min(1, fb - b0));
    for (let c = 0; c < 3; c++) {
      const v = ((src(r0, g0, b0, c) * (1 - kr) + src(r0 + 1, g0, b0, c) * kr) * (1 - kg) + (src(r0, g0 + 1, b0, c) * (1 - kr) + src(r0 + 1, g0 + 1, b0, c) * kr) * kg) * (1 - kb)
        + ((src(r0, g0, b0 + 1, c) * (1 - kr) + src(r0 + 1, g0, b0 + 1, c) * kr) * (1 - kg) + (src(r0, g0 + 1, b0 + 1, c) * (1 - kr) + src(r0 + 1, g0 + 1, b0 + 1, c) * kr) * kg) * kb;
      out[((bi * G + gi) * G + ri) * 3 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  }
  return out;
}
// curvas: tabela de tons (sombras/meios/luzes) + cor nas sombras e nas luzes, aplicada pixel a pixel
const curveCache = { sig: '', lut: null };
function hexRgb3(hex) { const n = parseInt(String(hex || '#000000').replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function curveLut(o) {
  const sig = [o.amount, o.sombras, o.meios, o.luzes, o.corSombra, o.tomSombra, o.corLuz, o.tomLuz].join('|');
  if (curveCache.sig === sig) return curveCache.lut;
  const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const cs = hexRgb3(o.corSombra), cl = hexRgb3(o.corLuz), A = o.amount ?? 1;
  const g = Math.pow(2, -(o.meios || 0) * 0.9);
  for (let i = 0; i < 256; i++) {
    let x = i / 255;
    x = x + (o.sombras || 0) * 0.35 * Math.pow(1 - x, 2.2);      // levanta/abaixa os escuros
    x = x + (o.luzes || 0) * 0.35 * Math.pow(x, 2.2);            // levanta/abaixa os claros
    x = Math.pow(Math.max(0, Math.min(1, x)), g);                // meios-tons (gama)
    const ws = Math.pow(1 - x, 1.5) * (o.tomSombra || 0), wl = Math.pow(x, 1.5) * (o.tomLuz || 0);
    for (let c = 0; c < 3; c++) {
      const y = x + ws * (cs[c] / 255 - 0.5) * 0.7 + wl * (cl[c] / 255 - 0.5) * 0.7;
      lut[c][i] = Math.round(255 * ((1 - A) * (i / 255) + A * Math.max(0, Math.min(1, y))));
    }
  }
  curveCache.sig = sig; curveCache.lut = lut; return lut;
}

function rgba(hex, a) {
  const hh = hex.replace('#', '');
  const n = parseInt(hh.length === 3 ? hh.split('').map((c) => c + c).join('') : hh, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const scratch = new Map();
function canvasFor(name, W, H) {
  let c = scratch.get(name);
  if (!c) { c = document.createElement('canvas'); scratch.set(name, c); }
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}
let filterOK = null;
function canFilter(ctx) {
  if (filterOK === null) { try { ctx.filter = 'blur(1px)'; filterOK = ctx.filter === 'blur(1px)'; ctx.filter = 'none'; } catch { filterOK = false; } }
  return filterOK;
}
function snapshot(ctx, W, H) {
  const c = canvasFor('snap', W, H);
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.filter = 'none';
  g.drawImage(ctx.canvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function redraw(ctx, src, W, H, alpha = 1, filter = 'none', op = 'source-over') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; if (filter !== 'none' && canFilter(ctx)) ctx.filter = filter;
  ctx.drawImage(src, 0, 0, W, H); ctx.restore();
}
const qL = (f, L) => Math.max(1, Math.round(f * L)) / L;

// partículas que fecham o loop: cada uma percorre a tela um número inteiro de vezes por loop
function loopParticles(n, seed, L, speed) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) out.push({ x: r(), ph: r(), cyc: Math.max(1, Math.round(L * speed * (0.04 + r() * 0.05))), s: r(), w: r() * TAU, k: r() });
  return out;
}
const FX = {
  bokeh(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 91, L, o.speed * 0.5);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1;
      const x = (p.x + 0.04 * Math.sin(TAU * (q + p.w))) * W, y = (1.1 - q * 1.2) * H;
      const rad = M * (0.03 + p.s * 0.07) * (1 + o.react * fd.bass * 0.4);
      const a = o.amount * 0.35 * Math.sin(Math.PI * q) * (0.5 + p.k * 0.5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.7, rgba(o.color, a * 0.6)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  neve(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 17, L, o.speed * 1.4);
    ctx.save(); ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 0.85 * o.amount + 0.1)})`;
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1, y = (q * 1.1 - 0.05) * H;
      const x = ((p.x + o.wind * q * 0.3 + 0.015 * Math.sin(TAU * (q * 3 + p.w))) % 1 + 1) % 1 * W;
      ctx.globalAlpha = 0.4 + p.k * 0.6; ctx.beginPath(); ctx.arc(x, y, (1 + p.s * 3) * S * 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  chuvaFx(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 23, L, o.speed * 4);
    ctx.save(); ctx.strokeStyle = `rgba(210,225,255,${0.25 + 0.45 * o.amount})`; ctx.lineCap = 'round';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1, y = (q * 1.2 - 0.1) * H, len = (18 + p.s * 30) * S;
      const x = ((p.x + o.wind * q * 0.2) % 1 + 1) % 1 * W;
      ctx.lineWidth = (0.8 + p.k * 1.2) * S; ctx.globalAlpha = 0.4 + p.k * 0.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + o.wind * len * 0.5, y + len); ctx.stroke();
    }
    ctx.restore();
  },
  poeira(ctx, W, H, t, L, fd, o, S) {
    const ps = loopParticles(o.count | 0, 57, L, o.speed * 0.4);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const p of ps) {
      const q = ((t / L) * p.cyc + p.ph) % 1;
      const x = (p.x + 0.06 * Math.sin(TAU * (q * 2 + p.w))) * W, y = ((p.s + 0.08 * Math.sin(TAU * (q + p.k))) % 1) * H;
      const tw = 0.5 + 0.5 * Math.sin(TAU * (q * 3 + p.w));
      ctx.fillStyle = rgba(o.color, o.amount * (0.25 + 0.6 * tw) * (0.4 + p.k * 0.6));
      ctx.beginPath(); ctx.arc(x, y, (0.8 + p.k * 2.4) * S * 1.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  aurora(ctx, W, H, t, L, fd, o, S) {
    const f = qL(0.03 * o.speed, L), ph = TAU * f * t;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let band = 0; band < 3; band++) {
      const col = band % 2 ? o.color2 : o.color;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * W;
        const y = H * (0.22 + band * 0.08) + Math.sin(i * 0.35 + ph * Math.round(1 + band * 0.5) + band) * H * 0.06 + Math.sin(i * 0.12 - ph) * H * 0.05;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.6, rgba(col, 0.28 * o.amount)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; if (canFilter(ctx)) ctx.filter = `blur(${Math.round(18 * S)}px)`; ctx.fill(); ctx.filter = 'none';
    }
    ctx.restore();
  },
  crt(ctx, W, H, t, L, fd, o, S) {
    ctx.save(); ctx.globalAlpha = 0.28 * o.amount; ctx.fillStyle = '#000';
    const step = Math.max(2, Math.round(4 * S));
    for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, Math.max(1, step / 2));
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.7 * o.amount})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(90,255,170,${0.12 * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
  vinhetaCor(ctx, W, H, t, L, fd, o) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.15 + o.size * 0.45), W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, 0.9 * o.amount));
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  respirarLuz(ctx, W, H, t, L, fd, o) {
    const f = qL(0.1 * o.speed, L), v = 0.5 - 0.5 * Math.cos(TAU * f * t);
    ctx.save(); ctx.globalCompositeOperation = v > 0.5 ? 'screen' : 'multiply';
    ctx.fillStyle = v > 0.5 ? `rgba(255,240,220,${(v - 0.5) * 0.5 * o.amount})` : `rgba(40,40,60,${(0.5 - v) * 0.6 * o.amount})`;
    ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  lut(ctx, W, H, t, L, fd, o) {
    const T = LUTS.get(o.lutId); if (!T) return;
    let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
    const px = d.data, A = Math.max(0, Math.min(1, o.amount ?? 1)), B = 1 - A;
    for (let i = 0; i < px.length; i += 4) {
      const k = (((px[i + 2] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i] >> 2)) * 3;
      if (A >= 0.999) { px[i] = T[k]; px[i + 1] = T[k + 1]; px[i + 2] = T[k + 2]; }
      else { px[i] = px[i] * B + T[k] * A; px[i + 1] = px[i + 1] * B + T[k + 1] * A; px[i + 2] = px[i + 2] * B + T[k + 2] * A; }
    }
    ctx.putImageData(d, 0, 0);
  },
  curvas(ctx, W, H, t, L, fd, o) {
    const [lr, lg, lb] = curveLut(o);
    let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) { px[i] = lr[px[i]]; px[i + 1] = lg[px[i + 1]]; px[i + 2] = lb[px[i + 2]]; }
    ctx.putImageData(d, 0, 0);
  },
  filtro(ctx, W, H, t, L, fd, o) {
    const [filter, overlays] = PRESET_FILTERS[o.preset] || PRESET_FILTERS.cinema;
    if (canFilter(ctx)) redraw(ctx, snapshot(ctx, W, H), W, H, o.amount, filter);
    for (const [col, op, a] of overlays) { ctx.save(); ctx.globalCompositeOperation = op; ctx.fillStyle = rgba(col, a * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (!canFilter(ctx) && o.preset === 'pb') { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = rgba('#808080', o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
  ajustes(ctx, W, H, t, L, fd, o) {
    if (canFilter(ctx) && (o.bright !== 1 || o.contrast !== 1 || o.sat !== 1 || o.hue)) {
      const src = snapshot(ctx, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.restore();
      redraw(ctx, src, W, H, o.amount, `brightness(${o.bright}) contrast(${o.contrast}) saturate(${o.sat}) hue-rotate(${o.hue}deg)`);
    }
    if (o.temp) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rgba(o.temp > 0 ? '#ff8a2a' : '#2a7bff', Math.abs(o.temp) * 0.55 * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (o.fade > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighten'; ctx.fillStyle = rgba('#3a3a46', o.fade * o.amount); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
  duotone(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    const k = canvasFor('duo', W, H), g = k.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = o.color2; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighten'; g.fillStyle = o.color; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    redraw(ctx, k, W, H, o.amount);
  },
  arcoIris(ctx, W, H, t, L, fd, o) {
    if (!canFilter(ctx)) return;
    const f = qL(0.05 * o.speed, L);
    const src = snapshot(ctx, W, H);
    redraw(ctx, src, W, H, o.amount, `hue-rotate(${Math.round(360 * ((f * t) % 1))}deg) saturate(1.2)`);
  },
  pulsoCor(ctx, W, H, t, L, fd, o) {
    const k = (1 - o.react) * 0.35 + o.react * Math.max(0, fd.bass - 0.2) / 0.8;
    if (k <= 0.01) return;
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, Math.min(0.9, k * o.amount)));
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  neblina(ctx, W, H, t, L, fd, o) {
    const f = qL(0.03 * o.speed, L);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const a = TAU * (f * t * (i % 2 ? 1 : -1) + i / 5);
      const x = W * (0.5 + 0.6 * Math.sin(a)), y = H * (0.55 + 0.3 * Math.sin(a * 1 + i));
      const r = Math.max(W, H) * (0.35 + 0.1 * i / 5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(o.color, 0.22 * o.amount)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  },
  raios(ctx, W, H, t, L, fd, o) {
    const f = qL(0.04 * o.speed, L);
    const ox = W * (0.5 + o.angle * 0.6), oy = -H * 0.15;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const ph = TAU * (f * t + i / 7);
      const ang = Math.PI / 2 + o.angle * 0.5 + (i - 3) * 0.12 + 0.03 * Math.sin(ph);
      const len = Math.hypot(W, H) * 1.2, wdt = 0.03 + 0.025 * (0.5 + 0.5 * Math.sin(ph * 2));
      const a = o.amount * (0.12 + 0.1 * Math.sin(ph) + 0.08 * fd.level);
      if (a <= 0) continue;
      const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
      g.addColorStop(0, rgba(o.color, Math.min(0.8, a))); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang - wdt) * len, oy + Math.sin(ang - wdt) * len);
      ctx.lineTo(ox + Math.cos(ang + wdt) * len, oy + Math.sin(ang + wdt) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  vibracao(ctx, W, H, t, L, fd, o, S) {
    const k = o.amount * (1 - o.react + o.react * fd.bass * 1.5) * 14 * S;
    if (k < 0.2) return;
    const f = qL(4 + 10 * o.speed, L);
    const dx = k * Math.sin(TAU * f * t), dy = k * Math.sin(TAU * f * 1.31 * t + 1);
    const src = snapshot(ctx, W, H);
    const z = 1 + k / Math.min(W, H) * 2.5;
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  zoomLento(ctx, W, H, t, L, fd, o) {
    const f = qL(0.04 * o.speed, L);
    const z = 1 + o.amount * 0.15 * (0.5 - 0.5 * Math.cos(TAU * f * t));
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  rotacao(ctx, W, H, t, L, fd, o) {
    const f = qL(0.03 * o.speed, L);
    const a = Math.sin(TAU * f * t) * 0.06 * o.amount;
    const z = 1 + Math.abs(Math.sin(a)) * 1.2 + 0.02;
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  ondulacao(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H);
    const f = qL(0.25 * o.speed, L);
    const amp = (4 + 16 * o.amount * (1 - o.react + o.react * fd.level * 3)) * S;
    const strip = Math.max(2, Math.round(4 * S));
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.globalCompositeOperation = 'source-over';
    for (let y = 0; y < H; y += strip) {
      const dx = amp * Math.sin(TAU * (f * t) + y / (40 * S));
      ctx.drawImage(src, 0, y, W, strip, dx, y, W, strip);
    }
    ctx.restore();
  },
  moldura(ctx, W, H, t, L, fd, o, S) {
    const b = (8 + o.size * 70) * S, r = o.radius * 80 * S;
    ctx.save(); ctx.globalAlpha = o.amount; ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.rect(0, 0, W, H);
    const x = b, y = b, w = W - 2 * b, hh = H - 2 * b;
    ctx.moveTo(x + r, y); ctx.arcTo(x, y, x, y + hh, r); ctx.arcTo(x, y + hh, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x + w, y, r); ctx.arcTo(x + w, y, x, y, r); ctx.closePath();
    ctx.fill('evenodd'); ctx.restore();
  },
  glitch(ctx, W, H, t, L, fd, o, S, frame) {
    const k = o.amount * ((1 - o.react) * 0.3 + o.react * Math.max(0, fd.bass - 0.45) / 0.55);
    if (k < 0.04) return;
    const r = rng(frame * 13 + 5);
    const src = snapshot(ctx, W, H);
    const n = 2 + Math.floor(k * 8);
    for (let i = 0; i < n; i++) {
      const y = r() * H, hh = (6 + r() * 50) * S, dx = (r() - 0.5) * 120 * S * k;
      ctx.drawImage(src, 0, y, W, hh, dx, y, W, hh);
    }
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(0.6, k);
    ctx.drawImage(src, 6 * S * k * 3, 0, W, H); ctx.restore();
  },
  brilhoSuave(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const a = o.amount * (0.6 + o.react * fd.bass * 0.8);
    redraw(ctx, snapshot(ctx, W, H), W, H, Math.min(1, a * 0.8), `blur(${Math.round((6 + 30 * (o.size ?? 0.5)) * S)}px) brightness(1.25)`, 'screen');
  },
  luzes(ctx, W, H, t, L, fd, o) {
    const f = qL(0.05 * o.speed, L);
    const spots = [[o.color, 0.15, 0.2, 0], [o.color2, 0.85, 0.75, 0.33], [o.color, 0.7, 0.1, 0.66]];
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const [col, x0, y0, ph] of spots) {
      const a = TAU * (f * t + ph);
      const x = W * (x0 + 0.18 * Math.sin(a)), y = H * (y0 + 0.15 * Math.cos(a * 1));
      const r = Math.max(W, H) * (0.45 + 0.15 * Math.sin(a + 1));
      const k = o.amount * (0.35 + 0.25 * Math.sin(a * 2 + ph * 5) + 0.15 * fd.level);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(col, Math.max(0, k))); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  },
  flash(ctx, W, H, t, L, fd, o) {
    const k = Math.max(0, fd.bass - 0.55) / 0.45;
    if (k <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba(o.color, Math.min(0.8, k * k * o.amount)); ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  estrelas(ctx, W, H, t, L, fd, o, S) {
    const r = rng(4242), n = o.count | 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = o.color;
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, f = qL(0.1 + r() * 0.35, L), ph = r();
      const tw = Math.max(0, Math.sin(TAU * (f * t + ph))) ** 6;
      const s = (3 + r() * 9) * S * (0.4 + tw) * (1 + fd.level * 0.5);
      if (tw < 0.02) continue;
      ctx.globalAlpha = Math.min(1, tw * o.amount);
      ctx.beginPath();
      ctx.moveTo(x, y - s * 2); ctx.quadraticCurveTo(x, y, x + s * 2, y); ctx.quadraticCurveTo(x, y, x, y + s * 2); ctx.quadraticCurveTo(x, y, x - s * 2, y); ctx.quadraticCurveTo(x, y, x, y - s * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  zoomBatida(ctx, W, H, t, L, fd, o) {
    const z = 1 + o.amount * 0.09 * fd.bass ** 1.5;
    if (z < 1.001) return;
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  tremor(ctx, W, H, t, L, fd, o, S) {
    const k = o.amount * Math.max(0, fd.bass - 0.3) * 30 * S;
    if (k < 0.3) return;
    const f = qL(9, L);
    const dx = k * Math.sin(TAU * f * t), dy = k * Math.cos(TAU * f * 1.37 * t);
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2 + dx, H / 2 + dy); ctx.scale(1.03, 1.03); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  balanco(ctx, W, H, t, L, fd, o) {
    const f = qL(0.06 * o.speed, L);
    const a = TAU * f * t;
    const src = snapshot(ctx, W, H);
    const z = 1.06 + 0.04 * o.amount;
    ctx.save(); ctx.globalCompositeOperation = 'copy';
    ctx.translate(W / 2 + Math.sin(a) * W * 0.015 * o.amount, H / 2 + Math.sin(2 * a) * H * 0.012 * o.amount);
    ctx.rotate(Math.sin(a) * 0.012 * o.amount); ctx.scale(z, z);
    ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
  },
  caleidoscopio(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    const k = canvasFor('kal', W, H), g = k.getContext('2d');
    g.clearRect(0, 0, W, H);
    const f = qL(0.02 + o.spin * 0.08, L);
    const R = Math.hypot(W, H) / 2, slices = 8;
    g.save(); g.translate(W / 2, H / 2); g.rotate(TAU * f * t * (o.spin > 0 ? 1 : 0));
    for (let i = 0; i < slices; i++) {
      g.save(); g.rotate((TAU / slices) * i); if (i % 2) g.scale(1, -1);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / slices - 0.01, Math.PI / slices + 0.01); g.closePath(); g.clip();
      g.drawImage(src, -W * 0.25, -H / 2, W, H);
      g.restore();
    }
    g.restore();
    redraw(ctx, k, W, H, o.amount);
  },
  espelho(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalAlpha = o.amount;
    if (o.mode === 'v') { ctx.beginPath(); ctx.rect(0, H / 2, W, H / 2); ctx.clip(); ctx.translate(0, H); ctx.scale(1, -1); }
    else { ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip(); ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, 0, 0, W, H); ctx.restore();
  },
  pixel(ctx, W, H, t, L, fd, o) {
    const block = Math.max(2, Math.round(2 + o.amount * 30 * Math.min(W, H) / 1080));
    const w = Math.max(1, Math.round(W / block)), hh = Math.max(1, Math.round(H / block));
    const sm = canvasFor('pix', w, hh), g = sm.getContext('2d');
    g.imageSmoothingEnabled = true; g.drawImage(ctx.canvas, 0, 0, w, hh);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(sm, 0, 0, W, H); ctx.restore();
  },
  rgb(ctx, W, H, t, L, fd, o, S) {
    const d = (2 + o.amount * 10 * (1 - o.react + o.react * fd.bass * 1.6)) * S;
    if (d < 0.5) return;
    const src = snapshot(ctx, W, H);
    const red = canvasFor('red', W, H), rg = red.getContext('2d');
    const cy = canvasFor('cyan', W, H), cg = cy.getContext('2d');
    for (const [g, col] of [[rg, '#ff0000'], [cg, '#00ffff']]) {
      g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(cy, -d, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(red, d, 0); ctx.restore();
  },
  vhs(ctx, W, H, t, L, fd, o, S, frame) {
    const r = rng(frame * 31 + 7);
    const src = snapshot(ctx, W, H);
    // faixas deslocadas
    const bands = 2 + Math.floor(r() * 3);
    for (let i = 0; i < bands; i++) {
      if (r() > o.amount) continue;
      const y = r() * H, hh = (4 + r() * 30) * S, dx = (r() - 0.5) * 40 * S * o.amount;
      ctx.drawImage(src, 0, y, W, hh, dx, y, W, hh);
    }
    // linhas de varredura
    ctx.save(); ctx.globalAlpha = 0.18 * o.amount; ctx.fillStyle = '#000';
    const step = Math.max(2, Math.round(3 * S));
    for (let y = 0; y < H; y += step) ctx.fillRect(0, y, W, Math.max(1, step / 2));
    ctx.restore();
    // ruído de cor e faixa de rolagem
    const yb = ((t / L) * qL(0.5, L) * L % 1) * H;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const g = ctx.createLinearGradient(0, yb - 40 * S, 0, yb + 40 * S);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.08 * o.amount})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, yb - 40 * S, W, 80 * S);
    ctx.fillStyle = `rgba(255,0,120,${0.05 * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
  filmeAntigo(ctx, W, H, t, L, fd, o, S, frame) {
    const r = rng(frame * 17 + 3);
    ctx.save();
    // tremulação de brilho
    ctx.fillStyle = `rgba(0,0,0,${(0.05 + r() * 0.12) * o.amount})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#e8d2a8', 0.35 * o.amount); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    // arranhões verticais
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * o.amount})`; ctx.lineWidth = Math.max(1, S);
    const n = Math.floor(r() * 3 * o.amount + 0.5);
    for (let i = 0; i < n; i++) { const x = r() * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (r() - 0.5) * 10 * S, H); ctx.stroke(); }
    // poeira
    ctx.fillStyle = `rgba(20,15,10,${0.6 * o.amount})`;
    for (let i = 0; i < 12 * o.amount; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * H, (0.8 + r() * 2.5) * S, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  bordas(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const src = snapshot(ctx, W, H);
    const b = canvasFor('blur', W, H), g = b.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.filter = `blur(${Math.round(4 + o.amount * 18 * S)}px)`; g.drawImage(src, 0, 0); g.filter = 'none';
    // máscara: centro nítido
    g.globalCompositeOperation = 'destination-out';
    const rad = Math.min(W, H) * (0.2 + o.size * 0.6);
    const gr = g.createRadialGradient(W / 2, H / 2, rad * 0.6, W / 2, H / 2, rad * 1.2);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    ctx.drawImage(b, 0, 0);
  },
  cinema(ctx, W, H, t, L, fd, o) {
    const target = W / H > 1 ? W / 2.39 : H * 0.82;
    const bar = Math.max(0, (H - target) / 2) * o.amount * 2;
    const b = W / H > 1 ? bar : (H - target) / 2 * o.amount;
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); ctx.restore();
  },
};

// ---- v1.67: implementação dos efeitos novos
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
/** Roda fn sobre os pixels do quadro e mistura com o original pela intensidade A. */
function pixels(ctx, W, H, A, fn) {
  let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
  const px = d.data, B = 1 - A, o = [0, 0, 0];
  for (let i = 0; i < px.length; i += 4) {
    fn(px[i], px[i + 1], px[i + 2], o);
    if (A >= 0.999) { px[i] = o[0]; px[i + 1] = o[1]; px[i + 2] = o[2]; }
    else { px[i] = px[i] * B + o[0] * A; px[i + 1] = px[i + 1] * B + o[1] * A; px[i + 2] = px[i + 2] * B + o[2] * A; }
  }
  ctx.putImageData(d, 0, 0);
}
/** Cópia reduzida do quadro (para efeitos pesados pixel a pixel). */
function small(ctx, W, H, max, name = 'sm') {
  const k = Math.min(1, max / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const c = canvasFor(name, w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.save(); g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.filter = 'none'; g.imageSmoothingEnabled = true; g.drawImage(ctx.canvas, 0, 0, w, h); g.restore();
  return { c, g, w, h };
}
function putBack(ctx, c, W, H, A, smooth = true) {
  ctx.save(); ctx.globalAlpha = Math.min(1, A); ctx.imageSmoothingEnabled = smooth; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, W, H); ctx.restore();
}
/** Bordas (Sobel) de uma imagem em tons de cinza: devolve Float32Array 0..1. */
function sobel(data, w, h) {
  const g = new Float32Array(w * h), e = new Float32Array(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = lum(data[j], data[j + 1], data[j + 2]) / 255;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
    const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
    e[i] = Math.min(1, Math.hypot(gx, gy));
  }
  return e;
}
/** Distorção: para cada pixel de saída, de onde ler (coordenadas da imagem reduzida). */
const remapCache = { key: '', map: null };
function remap(ctx, W, H, A, key, fn, max = 1280) {
  const { c, g, w, h } = small(ctx, W, H, max, 'rm');
  let src; try { src = g.getImageData(0, 0, w, h); } catch { return; }
  const k = key && key + '|' + w + 'x' + h;
  let map = k && remapCache.key === k ? remapCache.map : null;
  if (!map) {
    map = new Int32Array(w * h); const p = [0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      fn(x, y, w, h, p);
      const sx = Math.max(0, Math.min(w - 1, Math.round(p[0]))), sy = Math.max(0, Math.min(h - 1, Math.round(p[1])));
      map[y * w + x] = sy * w + sx;
    }
    if (k) { remapCache.key = k; remapCache.map = map; }
  }
  const out = g.createImageData(w, h), s = src.data, o = out.data;
  for (let i = 0; i < map.length; i++) { const j = map[i] * 4, q = i * 4; o[q] = s[j]; o[q + 1] = s[j + 1]; o[q + 2] = s[j + 2]; o[q + 3] = 255; }
  g.putImageData(out, 0, 0);
  putBack(ctx, c, W, H, A);
}
let noiseTile = null;
function noise() {
  if (noiseTile) return noiseTile;
  noiseTile = document.createElement('canvas'); noiseTile.width = noiseTile.height = 256;
  const g = noiseTile.getContext('2d'), d = g.createImageData(256, 256), r = rng(777);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return noiseTile;
}
let noiseTileC = null;
function noiseColor() {
  if (noiseTileC) return noiseTileC;
  noiseTileC = document.createElement('canvas'); noiseTileC.width = noiseTileC.height = 256;
  const g = noiseTileC.getContext('2d'), d = g.createImageData(256, 256), r = rng(4242);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (r() - 0.5) * 255; d.data[i + 1] = 128 + (r() - 0.5) * 255; d.data[i + 2] = 128 + (r() - 0.5) * 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return noiseTileC;
}
function grain(ctx, W, H, a, scale, frame, color = false) {
  const n = color ? noiseColor() : noise(), r = rng(frame * 7 + 1), pat = ctx.createPattern(n, 'repeat'); if (!pat) return;
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = Math.min(1, a);
  ctx.scale(scale, scale); const ox = Math.floor(r() * 256), oy = Math.floor(r() * 256);
  ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(ox, oy, W / scale + 1, H / scale + 1); ctx.restore();
}
function heart(ctx, r) {
  ctx.beginPath(); ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.3, 0, -r * 0.75, -r * 1.05, 0, -r * 0.4);
  ctx.bezierCurveTo(r * 0.75, -r * 1.05, r * 1.3, 0, 0, r * 0.9); ctx.closePath();
}
function rrect(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const camCopy = (ctx, W, H, dx, dy, rot, z) => {
  const src = snapshot(ctx, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.translate(W / 2 + dx, H / 2 + dy); if (rot) ctx.rotate(rot); ctx.scale(z, z); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
};
const fall = (p, t, L) => ((t / L) * p.cyc + p.ph) % 1;
const LEAF = ['#d9622b', '#e8a33d', '#b8401f', '#c9852c', '#8f3b1b', '#e0b43a'];
const CONF = ['#ff4f6d', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff9f1c', '#ffffff'];
const THERMAL = [[0, 0, 0], [30, 10, 110], [120, 20, 160], [220, 40, 70], [255, 140, 0], [255, 230, 60], [255, 255, 255]];
const GB = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

Object.assign(FX, {
  petalas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 101, L, o.speed * 0.9);
    for (const p of ps) {
      const q = fall(p, t, L), y = (q * 1.2 - 0.1) * H;
      const x = (((p.x + o.wind * q * 0.35 + 0.05 * Math.sin(TAU * (q * 2 + p.w))) % 1) + 1) % 1 * W;
      const r = M * (0.008 + p.s * 0.012);
      ctx.save(); ctx.translate(x, y); ctx.rotate(TAU * q * (1 + p.k * 2) + p.w); ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(TAU * (q * 3 + p.k))), 1);
      ctx.globalAlpha = Math.min(1, o.amount * (0.6 + 0.4 * p.k));
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, o.color); g.addColorStop(1, o.color);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.6, r, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  },
  folhas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 131, L, o.speed * 0.7);
    for (const p of ps) {
      const q = fall(p, t, L), y = (q * 1.2 - 0.1) * H;
      const x = (((p.x + o.wind * q * 0.4 + 0.08 * Math.sin(TAU * (q * 1.5 + p.w))) % 1) + 1) % 1 * W;
      const r = M * (0.014 + p.s * 0.016);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(TAU * (q * 2 + p.k)) * 1.2 + p.w); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(TAU * (q * 2.5 + p.w))));
      ctx.globalAlpha = Math.min(1, o.amount); ctx.fillStyle = LEAF[Math.floor(p.k * LEAF.length) % LEAF.length];
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 0.75, r, 0); ctx.quadraticCurveTo(0, r * 0.75, -r, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(70,30,10,0.55)'; ctx.lineWidth = Math.max(1, S * 1.2); ctx.beginPath(); ctx.moveTo(-r * 1.25, 0); ctx.lineTo(r * 0.9, 0); ctx.stroke(); ctx.restore();
    }
  },
  bolhas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 151, L, o.speed * 0.6);
    ctx.save();
    for (const p of ps) {
      const q = fall(p, t, L), y = (1.1 - q * 1.2) * H, x = (p.x + 0.03 * Math.sin(TAU * (q * 3 + p.w))) * W;
      const r = M * (0.01 + p.s * 0.035) * (1 + (o.react || 0) * fd.bass * 0.35);
      const a = o.amount * Math.min(1, Math.sin(Math.PI * q) * 2);
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.05 * a})`); g.addColorStop(0.8, `rgba(200,235,255,${0.12 * a})`); g.addColorStop(1, `rgba(255,255,255,${0.45 * a})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.7 * a})`; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.45, r * 0.22, r * 0.12, -0.7, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  vagalumes(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), r = rng(171), n = o.count | 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const bx = r(), by = 0.3 + r() * 0.65, w1 = r() * TAU, k = r();
      const cx = Math.max(1, Math.round(L * o.speed * 0.02 * (0.6 + k))), cy = Math.max(1, Math.round(L * o.speed * 0.03 * (0.6 + r())));
      const x = (bx + 0.07 * Math.sin(TAU * cx * t / L + w1)) * W, y = (by + 0.05 * Math.sin(TAU * cy * t / L + w1 * 1.7)) * H;
      const blink = Math.max(0, Math.sin(TAU * (qL(0.15 + k * 0.25, L) * t + w1))) ** 2;
      if (blink < 0.02) continue;
      const rad = M * (0.012 + k * 0.01);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 3);
      g.addColorStop(0, rgba(o.color, Math.min(1, o.amount * blink))); g.addColorStop(0.25, rgba(o.color, o.amount * blink * 0.5)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad * 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  brasas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 191, L, o.speed * 1.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      const q = fall(p, t, L), y = (1.05 - q * 1.15) * H;
      const x = (((p.x * 0.8 + 0.1 + o.wind * q * 0.3 + 0.04 * Math.sin(TAU * (q * 3 + p.w))) % 1) + 1) % 1 * W;
      const fl = 0.55 + 0.45 * Math.sin(TAU * (qL(6 + p.k * 6, L) * t + p.w));
      const a = o.amount * (1 - q) * fl, rad = M * (0.002 + p.s * 0.004);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 4);
      g.addColorStop(0, rgba('#fff3c4', Math.min(1, a))); g.addColorStop(0.3, rgba(o.color, a * 0.8)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad * 4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  coracoes(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 211, L, o.speed * 0.5);
    for (const p of ps) {
      const q = fall(p, t, L), y = (1.1 - q * 1.25) * H, x = (p.x + 0.04 * Math.sin(TAU * (q * 2 + p.w))) * W;
      const r = M * (0.015 + p.s * 0.025) * (1 + (o.react || 0) * fd.bass * 0.3);
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.3 * Math.sin(TAU * (q * 2 + p.k)));
      ctx.globalAlpha = Math.min(1, o.amount * Math.min(1, Math.sin(Math.PI * q) * 2.5) * (0.6 + 0.4 * p.k));
      ctx.fillStyle = o.color; heart(ctx, r); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.35, r * 0.18, r * 0.1, -0.6, 0, TAU); ctx.fill(); ctx.restore();
    }
  },
  confete(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 223, L, o.speed * 1.2);
    for (const p of ps) {
      const q = fall(p, t, L), y = (q * 1.15 - 0.08) * H;
      const x = (((p.x + o.wind * q * 0.3 + 0.03 * Math.sin(TAU * (q * 4 + p.w))) % 1) + 1) % 1 * W;
      const r = M * (0.006 + p.s * 0.006);
      ctx.save(); ctx.translate(x, y); ctx.rotate(TAU * q * (2 + p.k * 3) + p.w); ctx.scale(1, Math.cos(TAU * (q * 6 + p.k)));
      ctx.globalAlpha = Math.min(1, o.amount); ctx.fillStyle = CONF[Math.floor(p.w * 7) % CONF.length];
      ctx.fillRect(-r * 1.2, -r * 0.5, r * 2.4, r); ctx.restore();
    }
  },
  cadentes(ctx, W, H, t, L, fd, o, S) {
    const r = rng(239), n = o.count | 0, D = Math.hypot(W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const c = Math.max(1, Math.round(L * o.speed * 0.06 * (0.5 + r()))), ph = r(), x0 = r() * 1.1 - 0.05, y0 = r() * 0.4, dir = r() < 0.5 ? 1 : -1, len = 0.25 + r() * 0.2;
      const u = ((t / L) * c + ph) % 1; if (u > 0.22) continue;
      const k = u / 0.22, a = Math.sin(Math.PI * k) * o.amount;
      const ang = Math.PI * (dir > 0 ? 0.18 : 0.82);
      const hx = x0 * W + Math.cos(ang) * D * len * k, hy = y0 * H + Math.sin(ang) * D * len * k;
      const tx = hx - Math.cos(ang) * D * 0.12, ty = hy - Math.sin(ang) * D * 0.12;
      const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(1, rgba(o.color, Math.min(1, a)));
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, 2.5 * S); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = rgba(o.color, Math.min(1, a)); ctx.beginPath(); ctx.arc(hx, hy, 3 * S, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  fumaca(ctx, W, H, t, L, fd, o, S) {
    const M = Math.max(W, H), ps = loopParticles(o.count | 0, 251, L, o.speed * 0.35);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const p of ps) {
      const q = fall(p, t, L), y = H * (1.05 - q * 1.05);
      const x = (o.x + (p.x - 0.5) * (0.04 + o.spread * 0.5) + 0.1 * Math.sin(TAU * (q * 1.2 + p.w)) * q) * W;
      const rad = M * (0.04 + 0.22 * q) * (0.7 + p.s * 0.6), a = o.amount * 0.22 * Math.sin(Math.PI * q) * (0.6 + p.k * 0.4);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, rgba(o.color, a)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  },
  notas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), ps = loopParticles(o.count | 0, 263, L, o.speed * 0.45), G = ['♪', '♫', '♩', '♬'];
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color; ctx.shadowColor = rgba(o.color, 0.6); ctx.shadowBlur = 10 * S;
    for (const p of ps) {
      const q = fall(p, t, L), y = (1.1 - q * 1.25) * H, x = (p.x + 0.05 * Math.sin(TAU * (q * 2 + p.w))) * W;
      const size = M * (0.03 + p.s * 0.035) * (1 + (o.react || 0) * fd.bass * 0.4);
      ctx.globalAlpha = Math.min(1, o.amount * Math.min(1, Math.sin(Math.PI * q) * 2.5));
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.35 * Math.sin(TAU * (q * 2 + p.k))); ctx.font = `${Math.round(size)}px serif`; ctx.fillText(G[Math.floor(p.k * 4) % 4], 0, 0); ctx.restore();
    }
    ctx.restore();
  },
  borboletas(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), r = rng(277), n = o.count | 0;
    for (let i = 0; i < n; i++) {
      const bx = r(), by = 0.2 + r() * 0.6, k = r(), w1 = r() * TAU, hue = Math.round(r() * 80 - 40);
      const cx = Math.max(1, Math.round(L * o.speed * 0.015 * (0.6 + k))), cy = Math.max(1, Math.round(L * o.speed * 0.025 * (0.6 + r())));
      const ang1 = TAU * cx * t / L + w1, x = (bx + 0.18 * Math.sin(ang1)) * W, y = (by + 0.08 * Math.sin(TAU * cy * t / L + w1)) * H;
      const flap = 0.25 + 0.75 * Math.abs(Math.cos(TAU * qL(3 + k * 3, L) * t)), s = M * (0.018 + k * 0.012);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(ang1) * 0.5); ctx.globalAlpha = Math.min(1, o.amount);
      ctx.fillStyle = o.color; if (canFilter(ctx)) ctx.filter = `hue-rotate(${hue}deg)`;
      for (const sd of [-1, 1]) { ctx.save(); ctx.scale(sd * flap, 1); ctx.beginPath(); ctx.ellipse(s * 0.55, -s * 0.3, s * 0.6, s * 0.42, -0.5, 0, TAU); ctx.ellipse(s * 0.4, s * 0.35, s * 0.38, s * 0.28, 0.5, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.filter = 'none'; ctx.fillStyle = '#2a1e18'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.08, s * 0.5, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  },
  relampago(ctx, W, H, t, L, fd, o, S) {
    const n = Math.max(1, Math.round(L * o.speed * 0.06)), r0 = rng(311);
    for (let i = 0; i < n; i++) {
      const ti = L * (i + 0.2 + r0() * 0.6) / n, seed = Math.floor(r0() * 1e6), dt = ((t - ti) % L + L) % L;
      if (dt > 0.45) continue;
      const fl = dt < 0.05 ? 1 : dt < 0.1 ? 0.25 : dt < 0.16 ? 0.85 : Math.exp(-(dt - 0.16) * 10) * 0.6;
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba(o.color, 0.55 * fl * o.amount); ctx.fillRect(0, 0, W, H);
      const r = rng(seed); let x = W * (0.15 + r() * 0.7), y = 0; const pts = [[x, y]];
      while (y < H * (0.55 + r() * 0.3)) { x += (r() - 0.5) * W * 0.06; y += H * (0.03 + r() * 0.05); pts.push([x, y]); }
      ctx.strokeStyle = rgba('#ffffff', Math.min(1, fl * o.amount)); ctx.shadowColor = o.color; ctx.shadowBlur = 25 * S; ctx.lineWidth = Math.max(1.5, 3.5 * S); ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([a, b], j) => (j ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke();
      ctx.lineWidth = Math.max(1, 1.5 * S); const bi = 2 + Math.floor(r() * (pts.length - 3));
      ctx.beginPath(); ctx.moveTo(...pts[bi]); let [bx, by] = pts[bi]; for (let j = 0; j < 4; j++) { bx += (r() - 0.2) * W * 0.05; by += H * 0.04; ctx.lineTo(bx, by); } ctx.stroke();
      ctx.restore();
    }
  },
  nuvens(ctx, W, H, t, L, fd, o, S) {
    const r = rng(331), n = o.count | 0, M = Math.max(W, H);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const c = Math.max(1, Math.round(L * o.speed * 0.012 * (0.6 + r()))), ph = r(), yy = Math.max(0, o.y + (r() - 0.5) * 0.35), sz = M * (0.12 + r() * 0.14);
      const cx = (((t / L) * c + ph) % 1) * (W + sz * 3) - sz * 1.5, cy = yy * H;
      for (let j = 0; j < 6; j++) {
        const px = cx + (r() - 0.5) * sz * 1.6, py = cy + (r() - 0.5) * sz * 0.35, rr = sz * (0.35 + r() * 0.35);
        const g = ctx.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, rgba(o.color, 0.32 * o.amount)); g.addColorStop(1, rgba(o.color, 0));
        ctx.fillStyle = g; ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
      }
    }
    ctx.restore();
  },
  gotas(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H), M = Math.min(W, H), r = rng(353), n = o.count | 0;
    for (let i = 0; i < n; i++) {
      const bx = r(), by = r(), rad = M * (0.006 + r() * r() * 0.03), slide = r() < 0.3, c = Math.max(1, Math.round(L * o.speed * 0.03 * (0.5 + r()))), ph = r();
      const x = bx * W, y = slide ? ((((t / L) * c + ph) % 1) * 1.2 - 0.1) * H : by * H;
      ctx.save(); ctx.globalAlpha = Math.min(1, o.amount);
      ctx.beginPath(); ctx.ellipse(x, y, rad, rad * 1.1, 0, 0, TAU); ctx.clip();
      ctx.translate(x, y); ctx.scale(-1, -1); const sw = rad * 7; ctx.drawImage(src, x - sw / 2, y - sw / 2, sw, sw, -rad, -rad * 1.1, rad * 2, rad * 2.2);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = Math.min(1, o.amount);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, rad * 0.12); ctx.beginPath(); ctx.ellipse(x, y, rad, rad * 1.1, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(x - rad * 0.35, y - rad * 0.45, rad * 0.2, rad * 0.12, -0.6, 0, TAU); ctx.fill();
      if (slide) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = rad * 0.6; ctx.beginPath(); ctx.moveTo(x, y - rad); ctx.lineTo(x, y - rad * 8); ctx.stroke(); }
      ctx.restore();
    }
  },
  calor(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H), f = qL(0.8 * o.speed, L), amp = (1.5 + 5 * o.amount) * S, strip = Math.max(2, Math.round(3 * S));
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(src, 0, 0); ctx.globalCompositeOperation = 'source-over';
    for (let y = 0; y < H; y += strip) { const dx = amp * Math.sin(TAU * f * t + y / (9 * S)) * (0.4 + 0.6 * y / H); ctx.drawImage(src, 0, y, W, strip, dx, y, W, strip); }
    ctx.restore();
  },
  flare(ctx, W, H, t, L, fd, o, S) {
    const f = qL(0.03 * o.speed, L), a = TAU * f * t, M = Math.min(W, H);
    const sx = (o.x + 0.05 * Math.sin(a)) * W, sy = (o.y + 0.04 * Math.cos(a)) * H, cx = W / 2, cy = H / 2;
    const A = o.amount * (0.85 + 0.15 * Math.sin(a * 3));
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    let g = ctx.createRadialGradient(sx, sy, 0, sx, sy, M * 0.45); g.addColorStop(0, rgba('#ffffff', 0.9 * A)); g.addColorStop(0.08, rgba(o.color, 0.7 * A)); g.addColorStop(1, rgba(o.color, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createLinearGradient(0, sy, W, sy); g.addColorStop(0, rgba(o.color, 0)); g.addColorStop(Math.max(0, Math.min(1, sx / W)), rgba('#ffffff', 0.35 * A)); g.addColorStop(1, rgba(o.color, 0));
    ctx.fillStyle = g; ctx.fillRect(0, sy - 2 * S, W, 4 * S);
    const ghosts = [[0.4, 0.05, '#7fd0ff'], [0.7, 0.025, '#b388ff'], [1.2, 0.07, '#ffd166'], [1.5, 0.035, '#06d6a0'], [1.9, 0.11, '#ff8fa3']];
    for (const [k, rr, c] of ghosts) {
      const gx = sx + (cx - sx) * k * 1.0, gy = sy + (cy - sy) * k * 1.0, R = M * rr;
      g = ctx.createRadialGradient(gx, gy, R * 0.5, gx, gy, R); g.addColorStop(0, rgba(c, 0.12 * A)); g.addColorStop(0.9, rgba(c, 0.22 * A)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, R, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  holofote(ctx, W, H, t, L, fd, o, S) {
    const f1 = qL(0.04 * o.speed, L), f2 = qL(0.06 * o.speed, L), x = W * (0.5 + 0.28 * Math.sin(TAU * f1 * t)), y = H * (0.5 + 0.2 * Math.sin(TAU * f2 * t + 1));
    const R = Math.min(W, H) * (0.15 + o.size * 0.5);
    ctx.save();
    let g = ctx.createRadialGradient(x, y, R * 0.6, x, y, R * 1.25); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.8 * o.amount})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, rgba(o.color, 0.6 * o.amount)); g.addColorStop(1, rgba(o.color, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  prisma(ctx, W, H, t, L, fd, o, S) {
    const f = qL(0.05 * o.speed, L), u = (f * t) % 1, D = Math.hypot(W, H), ang = o.angle * 0.8 + 0.5;
    const cx = W / 2 + Math.cos(ang) * D * (u * 1.6 - 0.8), cy = H / 2 + Math.sin(ang) * D * (u * 1.6 - 0.8);
    const g = ctx.createLinearGradient(cx - Math.cos(ang) * D * 0.25, cy - Math.sin(ang) * D * 0.25, cx + Math.cos(ang) * D * 0.25, cy + Math.sin(ang) * D * 0.25);
    const cols = ['#ff0040', '#ff9a00', '#fff200', '#00ff6a', '#00b7ff', '#7a3cff'];
    g.addColorStop(0, 'rgba(0,0,0,0)'); cols.forEach((c, i) => g.addColorStop(0.15 + i * 0.14, rgba(c, 0.35 * o.amount))); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  orton(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const src = snapshot(ctx, W, H), b = Math.round((6 + o.size * 26) * S);
    redraw(ctx, src, W, H, Math.min(1, o.amount * 0.55), `blur(${b}px) brightness(1.15) saturate(1.3)`, 'screen');
    redraw(ctx, src, W, H, Math.min(1, o.amount * 0.3), `blur(${b}px)`, 'multiply');
  },
  corSeletiva(ctx, W, H, t, L, fd, o) {
    const [cr, cg, cb] = hexRgb3(o.color), hue = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return [0, 0]; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [((h / 6) + 1) % 1, d / (mx || 1)]; };
    const [th] = hue(cr, cg, cb), tol = o.tol || 0.12;
    pixels(ctx, W, H, o.amount, (r, g, b, out) => {
      const [h, s] = hue(r, g, b); let d = Math.abs(h - th); d = Math.min(d, 1 - d);
      const keep = s < 0.15 ? 0 : Math.max(0, Math.min(1, (tol * 1.4 - d) / (tol * 0.6))) * Math.min(1, (s - 0.15) / 0.2);
      const y = lum(r, g, b); out[0] = y + (r - y) * keep; out[1] = y + (g - y) * keep; out[2] = y + (b - y) * keep;
    });
  },
  negativo(ctx, W, H, t, L, fd, o) { pixels(ctx, W, H, o.amount, (r, g, b, out) => { out[0] = 255 - r; out[1] = 255 - g; out[2] = 255 - b; }); },
  termico(ctx, W, H, t, L, fd, o) {
    pixels(ctx, W, H, o.amount, (r, g, b, out) => {
      const v = lum(r, g, b) / 255 * (THERMAL.length - 1), i = Math.min(THERMAL.length - 2, Math.floor(v)), k = v - i, A = THERMAL[i], B = THERMAL[i + 1];
      out[0] = A[0] + (B[0] - A[0]) * k; out[1] = A[1] + (B[1] - A[1]) * k; out[2] = A[2] + (B[2] - A[2]) * k;
    });
  },
  infravermelho(ctx, W, H, t, L, fd, o) {
    pixels(ctx, W, H, o.amount, (r, g, b, out) => { out[0] = Math.min(255, g * 1.15 + r * 0.25); out[1] = Math.min(255, r * 0.45 + b * 0.25 + g * 0.1); out[2] = Math.min(255, b * 0.85 + r * 0.2); });
  },
  posterizar(ctx, W, H, t, L, fd, o) {
    const n = Math.max(2, Math.round(o.levels || 5)) - 1, q = (v) => Math.round(Math.round(v / 255 * n) / n * 255);
    pixels(ctx, W, H, o.amount, (r, g, b, out) => { out[0] = q(r); out[1] = q(g); out[2] = q(b); });
  },
  mapaCor(ctx, W, H, t, L, fd, o) {
    const C1 = hexRgb3(o.color), C2 = hexRgb3(o.color2), C3 = hexRgb3(o.color3);
    pixels(ctx, W, H, o.amount, (r, g, b, out) => {
      const v = lum(r, g, b) / 255, [A, B, k] = v < 0.5 ? [C1, C2, v * 2] : [C2, C3, (v - 0.5) * 2];
      out[0] = A[0] + (B[0] - A[0]) * k; out[1] = A[1] + (B[1] - A[1]) * k; out[2] = A[2] + (B[2] - A[2]) * k;
    });
  },
  canais(ctx, W, H, t, L, fd, o) {
    const m = o.mode || 'gbr';
    pixels(ctx, W, H, o.amount, (r, g, b, out) => { const c = { r, g, b }; out[0] = c[m[0]]; out[1] = c[m[1]]; out[2] = c[m[2]]; });
  },
  console4(ctx, W, H, t, L, fd, o) {
    pixels(ctx, W, H, o.amount, (r, g, b, out) => { const c = GB[Math.min(3, Math.floor(lum(r, g, b) / 64))]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; });
  },
  camMao(ctx, W, H, t, L, fd, o, S) {
    const A = o.amount, f1 = qL(0.37 * o.speed, L), f2 = qL(0.83 * o.speed, L), f3 = qL(0.21 * o.speed, L);
    const dx = A * W * 0.008 * (Math.sin(TAU * f1 * t) + 0.5 * Math.sin(TAU * f2 * t + 1.3));
    const dy = A * H * 0.008 * (Math.sin(TAU * f2 * t + 0.4) + 0.5 * Math.sin(TAU * f3 * t + 2.1));
    camCopy(ctx, W, H, dx, dy, A * 0.006 * Math.sin(TAU * f3 * t + 0.7), 1.03 + A * 0.03);
  },
  kenBurns(ctx, W, H, t, L, fd, o) {
    const f = qL(0.02 * o.speed, L), c = 0.5 - 0.5 * Math.cos(TAU * f * t), A = o.amount;
    camCopy(ctx, W, H, (c - 0.5) * A * W * 0.06, (c - 0.5) * A * H * 0.04, 0, 1.04 + A * 0.18 * c);
  },
  zoomRitmo(ctx, W, H, t, L, fd, o) {
    const n = Math.max(1, Math.round(L * o.speed)), u = ((t / L) * n) % 1, z = 1 + o.amount * 0.12 * Math.exp(-u * 7);
    if (z > 1.001) camCopy(ctx, W, H, 0, 0, 0, z);
  },
  zoomBlur(ctx, W, H, t, L, fd, o) {
    const k = o.amount * 0.025 * (1 - (o.react || 0) * 0.6 + (o.react || 0) * fd.bass * 2.2); if (k < 0.001) return;
    const src = snapshot(ctx, W, H);
    ctx.save(); for (let i = 1; i <= 8; i++) { const z = 1 + i * k; ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(src, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z); } ctx.restore();
  },
  desfoqueMov(ctx, W, H, t, L, fd, o, S) {
    const d = o.amount * 40 * S, [ux, uy] = o.mode === 'v' ? [0, 1] : o.mode === 'd' ? [0.707, 0.707] : [1, 0]; if (d < 0.5) return;
    const src = snapshot(ctx, W, H);
    ctx.save(); for (let i = 1; i <= 8; i++) { const s = ((i % 2 ? 1 : -1) * Math.ceil(i / 2) / 4) * d; ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(src, ux * s, uy * s); } ctx.restore();
  },
  tiltShift(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const src = snapshot(ctx, W, H), b = canvasFor('blur', W, H), g = b.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.filter = `blur(${Math.round((3 + o.amount * 14) * S)}px) saturate(1.25)`; g.drawImage(src, 0, 0); g.filter = 'none';
    g.globalCompositeOperation = 'destination-out';
    const c = o.y * H, half = (0.05 + o.size * 0.35) * H, gr = g.createLinearGradient(0, c - half * 2, 0, c + half * 2);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    redraw(ctx, src, W, H, o.amount * 0.6, 'saturate(1.35) contrast(1.08)');
    ctx.drawImage(b, 0, 0);
  },
  foco(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const f = qL(0.08 * o.speed, L), b = o.amount * 12 * S * (0.5 - 0.5 * Math.cos(TAU * f * t)); if (b < 0.3) return;
    const src = snapshot(ctx, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.filter = `blur(${b.toFixed(1)}px)`; ctx.drawImage(src, 0, 0); ctx.restore();
  },
  lente(ctx, W, H, t, L, fd, o) {
    const k = o.amount * 0.6, mode = o.mode || 'peixe';
    remap(ctx, W, H, 1, `lente|${mode}|${k.toFixed(3)}`, (x, y, w, h, p) => {
      const cx = w / 2, cy = h / 2, R = mode === 'peixe' ? Math.hypot(cx, cy) : Math.min(w, h) * 0.45;
      const dx = (x - cx) / R, dy = (y - cy) / R, r2 = dx * dx + dy * dy;
      let s = 1; if (r2 < 1) s = mode === 'beliscar' ? 1 + k * (1 - r2) : 1 - k * (1 - r2);
      p[0] = cx + dx * s * R; p[1] = cy + dy * s * R;
    });
  },
  redemoinho(ctx, W, H, t, L, fd, o) {
    const f = qL(0.05 * o.speed, L), ang = o.amount * 4 * Math.sin(TAU * f * t);
    if (Math.abs(ang) < 0.01) return;
    remap(ctx, W, H, 1, null, (x, y, w, h, p) => {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * (0.2 + o.size * 0.6), dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
      if (r >= R) { p[0] = x; p[1] = y; return; }
      const a = ang * (1 - r / R) ** 2, c = Math.cos(a), s = Math.sin(a); p[0] = cx + dx * c - dy * s; p[1] = cy + dx * s + dy * c;
    }, 900);
  },
  telaDividida(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H), [cols, rows] = { '2h': [2, 1], '2v': [1, 2], '3h': [3, 1], 4: [2, 2], 9: [3, 3] }[o.mode] || [2, 2];
    const cw = W / cols, ch = H / rows, sa = cw / ch;
    let sw = W, sh = W / sa; if (sh > H) { sh = H; sw = H * sa; }
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) ctx.drawImage(src, (W - sw) / 2, (H - sh) / 2, sw, sh, c * cw, r * ch, cw, ch);
    if (o.gap > 0) { const gw = o.gap * 14 * S; ctx.fillStyle = o.color; for (let c = 1; c < cols; c++) ctx.fillRect(c * cw - gw / 2, 0, gw, H); for (let r = 1; r < rows; r++) ctx.fillRect(0, r * ch - gw / 2, W, gw); }
    ctx.restore();
  },
  tunel(ctx, W, H, t, L, fd, o) {
    const src = snapshot(ctx, W, H), n = Math.max(1, Math.round(L * o.speed * 0.15)), u = ((t / L) * n) % 1, f = 0.72;
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount);
    for (let i = 0; i < 9; i++) {
      const s = Math.pow(f, i - u); if (s > 1.6) continue;
      ctx.save(); if (i === 8) ctx.globalAlpha *= u; // a cópia do fundo nasce aos poucos (sem pulo no loop)
      ctx.translate(W / 2, H / 2); ctx.rotate((i - u) * o.spin * 0.25); ctx.scale(s, s); ctx.drawImage(src, -W / 2, -H / 2, W, H); ctx.restore();
    }
    ctx.restore();
  },
  ecoCores(ctx, W, H, t, L, fd, o, S) {
    if (!canFilter(ctx)) return;
    const src = snapshot(ctx, W, H), f = qL(0.1 * o.speed, L), d = (6 + 22 * o.amount * (1 - (o.react || 0) * 0.5 + (o.react || 0) * fd.bass * 1.5)) * S;
    for (let i = 0; i < 3; i++) { const a = TAU * (f * t + i / 3); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(1, 0.45 * o.amount); ctx.filter = `hue-rotate(${i * 120}deg) saturate(1.8)`; ctx.drawImage(src, Math.cos(a) * d, Math.sin(a) * d, W, H); ctx.restore(); }
  },
  neonBorda(ctx, W, H, t, L, fd, o, S) {
    const { c, g, w, h } = small(ctx, W, H, 640, 'nb');
    let d; try { d = g.getImageData(0, 0, w, h); } catch { return; }
    const e = sobel(d.data, w, h), [r, gg, b] = hexRgb3(o.color), out = g.createImageData(w, h);
    for (let i = 0; i < e.length; i++) { const v = Math.min(1, e[i] * 2.2); const q = i * 4; out.data[q] = r; out.data[q + 1] = gg; out.data[q + 2] = b; out.data[q + 3] = v * 255; }
    g.putImageData(out, 0, 0);
    ctx.save(); if (o.dark > 0) { ctx.fillStyle = `rgba(0,0,0,${o.dark * 0.85 * o.amount})`; ctx.fillRect(0, 0, W, H); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, o.amount * (0.8 + (o.react || 0) * fd.bass * 0.8)); ctx.imageSmoothingEnabled = true;
    if (canFilter(ctx)) { ctx.filter = `blur(${Math.round(6 * S)}px)`; ctx.drawImage(c, 0, 0, W, H); ctx.filter = 'none'; }
    ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  },
  desenho(ctx, W, H, t, L, fd, o, S) {
    const { c, g, w, h } = small(ctx, W, H, 960, 'dz');
    let d; try { d = g.getImageData(0, 0, w, h); } catch { return; }
    const e = sobel(d.data, w, h), px = d.data, k = o.cor || 0;
    for (let i = 0; i < e.length; i++) {
      const q = i * 4, v = 250 - Math.min(1, e[i] * 2.6) * 235, y = lum(px[q], px[q + 1], px[q + 2]);
      const tone = v * (0.85 + 0.15 * y / 255);
      px[q] = tone * (1 - k) + Math.min(255, tone * px[q] / Math.max(40, y)) * k; px[q + 1] = tone * (1 - k) + Math.min(255, tone * px[q + 1] / Math.max(40, y)) * k; px[q + 2] = tone * (1 - k) + Math.min(255, tone * px[q + 2] / Math.max(40, y)) * k;
    }
    g.putImageData(d, 0, 0); putBack(ctx, c, W, H, o.amount);
  },
  halftone(ctx, W, H, t, L, fd, o, S) {
    const cell = Math.max(4, Math.round((5 + o.size * 22) * S * 1.2)), w = Math.ceil(W / cell), h = Math.ceil(H / cell);
    const sm = canvasFor('ht', w, h), sg = sm.getContext('2d', { willReadFrequently: true }); sg.globalCompositeOperation = 'copy'; sg.drawImage(ctx.canvas, 0, 0, w, h);
    let d; try { d = sg.getImageData(0, 0, w, h).data; } catch { return; }
    const k = canvasFor('ht2', W, H), g = k.getContext('2d'), papel = o.mode === 'papel';
    g.globalCompositeOperation = 'source-over'; g.fillStyle = papel ? '#f4f0e6' : '#0b0b10'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = (y * w + x) * 4, v = lum(d[q], d[q + 1], d[q + 2]) / 255, rr = cell * 0.62 * (papel ? 1 - v : Math.sqrt(v)); if (rr < 0.4) continue;
      g.fillStyle = papel ? '#1a1a22' : `rgb(${d[q]},${d[q + 1]},${d[q + 2]})`; g.beginPath(); g.arc(x * cell + cell / 2, y * cell + cell / 2, rr, 0, TAU); g.fill();
    }
    redraw(ctx, k, W, H, o.amount);
  },
  aquarela(ctx, W, H, t, L, fd, o, S) {
    const { c, g, w, h } = small(ctx, W, H, 520, 'aq');
    if (canFilter(g)) { const tmp = canvasFor('aq2', w, h), tg = tmp.getContext('2d'); tg.globalCompositeOperation = 'copy'; tg.filter = 'blur(1.5px) saturate(1.3)'; tg.drawImage(c, 0, 0); tg.filter = 'none'; g.globalCompositeOperation = 'copy'; g.drawImage(tmp, 0, 0); g.globalCompositeOperation = 'source-over'; }
    let d; try { d = g.getImageData(0, 0, w, h); } catch { return; }
    const e = sobel(d.data, w, h), px = d.data, n = 6, qz = (v) => Math.round(v / 255 * n) / n * 255;
    for (let i = 0; i < e.length; i++) { const q = i * 4, dk = 1 - Math.min(0.45, e[i] * 0.9); px[q] = qz(px[q]) * dk + 14; px[q + 1] = qz(px[q + 1]) * dk + 12; px[q + 2] = qz(px[q + 2]) * dk + 8; }
    g.putImageData(d, 0, 0);
    putBack(ctx, c, W, H, o.amount);
    grain(ctx, W, H, 0.35 * o.amount, 2.5 * S + 0.5, 1);
  },
  vidro(ctx, W, H, t, L, fd, o, S) {
    const src = snapshot(ctx, W, H);
    if (o.mode === 'canelado') {
      const rib = Math.max(6, Math.round(26 * S)), sh = rib * 0.6 * o.amount;
      ctx.save(); for (let x = 0; x < W; x += rib) { ctx.drawImage(src, x - sh, 0, rib + sh * 2, H, x, 0, rib, H); }
      for (let x = 0; x < W; x += rib) { const g = ctx.createLinearGradient(x, 0, x + rib, 0); g.addColorStop(0, `rgba(255,255,255,${0.12 * o.amount})`); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.18 * o.amount})`); ctx.fillStyle = g; ctx.fillRect(x, 0, rib, H); }
      ctx.restore(); return;
    }
    if (!canFilter(ctx)) return;
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.filter = `blur(${Math.round((3 + o.amount * 16) * S)}px) brightness(1.05)`; ctx.drawImage(src, 0, 0); ctx.restore();
    ctx.save(); ctx.fillStyle = `rgba(255,255,255,${0.08 * o.amount})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    grain(ctx, W, H, 0.5 * o.amount, Math.max(1, S), 3);
  },
  granulado(ctx, W, H, t, L, fd, o, S, frame) {
    // v1.77: grão parado ou lento gasta bem menos bits no MP4; grão colorido por cima do cinza
    const seed = o.mov === 'parado' ? 1 : o.mov === 'lento' ? Math.floor(t * 6) + 3 : frame;
    const sc = Math.max(0.5, (0.6 + o.size * 2.5) * S);
    grain(ctx, W, H, o.amount * (1 - (o.cor || 0) * 0.5), sc, seed);
    if (o.cor > 0) grain(ctx, W, H, o.amount * o.cor * 0.8, sc, seed + 7919, true);
  },
  lomo(ctx, W, H, t, L, fd, o, S) {
    if (canFilter(ctx)) redraw(ctx, snapshot(ctx, W, H), W, H, o.amount, 'contrast(1.3) saturate(1.45)');
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rgba('#ffe066', 0.3 * o.amount); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.85 * o.amount})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  },
  bit8(ctx, W, H, t, L, fd, o, S) {
    const block = Math.max(2, Math.round((3 + o.size * 14) * S * 1.4)), w = Math.max(1, Math.round(W / block)), h = Math.max(1, Math.round(H / block));
    const sm = canvasFor('b8', w, h), g = sm.getContext('2d', { willReadFrequently: true }); g.globalCompositeOperation = 'copy'; g.drawImage(ctx.canvas, 0, 0, w, h);
    let d; try { d = g.getImageData(0, 0, w, h); } catch { return; }
    const px = d.data, lv = 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4, th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * (255 / lv);
      for (let c = 0; c < 3; c++) px[q + c] = Math.round(Math.max(0, Math.min(255, px[q + c] + th)) / 255 * lv) / lv * 255; }
    g.putImageData(d, 0, 0); putBack(ctx, sm, W, H, o.amount, false);
  },
  super8(ctx, W, H, t, L, fd, o, S, frame) {
    const r = rng(frame * 11 + 3), A = o.amount;
    camCopy(ctx, W, H, (r() - 0.5) * 3 * S * A, (r() - 0.5) * 5 * S * A, 0, 1.02);
    if (canFilter(ctx)) redraw(ctx, snapshot(ctx, W, H), W, H, A, `sepia(0.3) saturate(1.15) contrast(1.08) brightness(${(1 + (r() - 0.5) * 0.12 * A).toFixed(3)})`);
    grain(ctx, W, H, 0.45 * A, 1.4 * S + 0.4, frame);
    const b = Math.min(W, H) * 0.05;
    ctx.save(); ctx.globalAlpha = Math.min(1, A); ctx.fillStyle = '#0a0806'; ctx.shadowColor = '#000'; ctx.shadowBlur = 30 * S;
    ctx.beginPath(); ctx.rect(-50, -50, W + 100, H + 100); rrect(ctx, b, b, W - 2 * b, H - 2 * b, b * 1.6); ctx.fill('evenodd'); ctx.restore();
  },
  rec(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), m = M * 0.06, len = M * 0.07, col = o.color;
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 3 * S); ctx.fillStyle = col;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * len); ctx.lineTo(x, y); ctx.lineTo(x + sx * len, y); ctx.stroke(); }
    const fs = Math.round(M * 0.04); ctx.font = `600 ${fs}px ui-monospace, Menlo, Consolas, monospace`; ctx.textBaseline = 'middle';
    if (Math.sin(TAU * qL(0.8, L) * t) > -0.2) { ctx.fillStyle = '#ff3030'; ctx.beginPath(); ctx.arc(m + len * 0.5, m + len * 0.9, fs * 0.32, 0, TAU); ctx.fill(); }
    ctx.fillStyle = col; ctx.fillText('REC', m + len * 0.5 + fs * 0.6, m + len * 0.9);
    const s = Math.floor(t), fr = Math.floor((t - s) * 30), tc = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
    ctx.textAlign = 'right'; ctx.fillText(tc, W - m - len * 0.4, m + len * 0.9);
    ctx.textAlign = 'left'; ctx.fillText('HD  AUTO', m + len * 0.5, H - m - len * 0.9);
    const bx = W - m - len * 0.4 - fs * 2, by = H - m - len * 0.9 - fs * 0.35; ctx.strokeRect(bx, by, fs * 1.8, fs * 0.7); ctx.fillRect(bx + fs * 1.8, by + fs * 0.2, fs * 0.15, fs * 0.3); ctx.fillRect(bx + 3 * S, by + 3 * S, fs * 1.2, fs * 0.7 - 6 * S);
    ctx.globalAlpha = 0.5 * o.amount; ctx.lineWidth = Math.max(1, 1.5 * S); const c = fs * 0.6; ctx.beginPath(); ctx.moveTo(W / 2 - c, H / 2); ctx.lineTo(W / 2 + c, H / 2); ctx.moveTo(W / 2, H / 2 - c); ctx.lineTo(W / 2, H / 2 + c); ctx.stroke();
    ctx.restore();
  },
  polaroid(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), b = M * (0.025 + o.size * 0.06), bb = b * 3.2;
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount); ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(b, b, W - 2 * b, H - b - bb); ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = Math.max(1, 2 * S); ctx.strokeRect(b, b, W - 2 * b, H - b - bb); ctx.restore();
  },
  tiraFilme(ctx, W, H, t, L, fd, o, S) {
    const land = W >= H, M = Math.min(W, H), band = M * 0.08, hole = band * 0.42, gap = hole * 1.9;
    const n = Math.round(L * o.speed * 0.4), off = n ? ((t / L) * n % 1) * gap : 0;
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount); ctx.fillStyle = '#0c0b0a';
    if (land) { ctx.fillRect(0, 0, W, band); ctx.fillRect(0, H - band, W, band); } else { ctx.fillRect(0, 0, band, H); ctx.fillRect(W - band, 0, band, H); }
    ctx.fillStyle = 'rgba(245,240,230,0.85)'; const Lmax = land ? W : H;
    for (let p = -gap + off; p < Lmax + gap; p += gap) {
      ctx.beginPath();
      if (land) { rrect(ctx, p, (band - hole * 0.7) / 2, hole, hole * 0.7, hole * 0.15); rrect(ctx, p, H - band + (band - hole * 0.7) / 2, hole, hole * 0.7, hole * 0.15); }
      else { rrect(ctx, (band - hole * 0.7) / 2, p, hole * 0.7, hole, hole * 0.15); rrect(ctx, W - band + (band - hole * 0.7) / 2, p, hole * 0.7, hole, hole * 0.15); }
      ctx.fill();
    }
    ctx.restore();
  },
  molduraNeon(ctx, W, H, t, L, fd, o, S) {
    const M = Math.min(W, H), m = M * 0.05, lw = (3 + o.size * 14) * S, k = 0.7 + 0.3 * Math.sin(TAU * qL(0.5, L) * t) + (o.react || 0) * fd.bass * 0.8;
    const g = ctx.createLinearGradient(0, 0, W, H), u = 0.5 - 0.5 * Math.cos(TAU * Math.max(1, Math.round(L * 0.05)) * t / L); // a cor vai e volta: fecha o loop
    g.addColorStop(0, o.color); g.addColorStop(Math.max(0.01, Math.min(0.99, u)), o.color2); g.addColorStop(1, o.color);
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount); ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.shadowColor = o.color; ctx.shadowBlur = (12 + 30 * k) * S;
    ctx.beginPath(); rrect(ctx, m, m, W - 2 * m, H - 2 * m, M * 0.04); ctx.stroke();
    ctx.shadowColor = o.color2; ctx.lineWidth = lw * 0.4; ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = Math.min(1, o.amount * 0.8 * k); ctx.stroke(); ctx.restore();
  },
  circulo(ctx, W, H, t, L, fd, o) {
    const R = Math.min(W, H) * (0.2 + o.size * 0.35);
    ctx.save(); ctx.globalAlpha = Math.min(1, o.amount); ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, R, 0, TAU); ctx.fill('evenodd'); ctx.restore();
  },
});
// espelho com mais direções
const espelhoBase = FX.espelho;
FX.espelho = function (ctx, W, H, t, L, fd, o) {
  if (!['hi', 'vi', 'q'].includes(o.mode)) return espelhoBase(ctx, W, H, t, L, fd, o);
  const src = snapshot(ctx, W, H);
  ctx.save(); ctx.globalAlpha = o.amount;
  if (o.mode === 'hi') { ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(src, 0, 0, W, H); }
  else if (o.mode === 'vi') { ctx.beginPath(); ctx.rect(0, 0, W, H / 2); ctx.clip(); ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(src, 0, 0, W, H); }
  else for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(sx > 0 ? 0 : W / 2, sy > 0 ? 0 : H / 2, W / 2, H / 2); ctx.clip();
    ctx.translate(sx > 0 ? 0 : W, sy > 0 ? 0 : H); ctx.scale(sx, sy); ctx.drawImage(src, 0, 0, W / 2, H / 2, 0, 0, W / 2, H / 2); ctx.restore();
  }
  ctx.restore();
};

// v1.76: caleidoscópio com mais ajustes, caleidoscópio em tela cheia, imagem vira mandala, inverter/virar (vfx-caleido.js)
installCaleido(VFX_TYPES, FX, { snapshot, canvasFor, redraw, qL, canFilter });

// efeitos que só mudam a cor de cada pixel (sem tempo, som nem vizinhos): podem virar uma tabela de cores
const COLOR_ONLY = new Set(['filtro', 'ajustes', 'curvas', 'lut', 'duotone', 'corSeletiva', 'negativo', 'termico', 'infravermelho', 'posterizar', 'mapaCor', 'canais', 'console4']);
installCine({ VFX_TYPES, FX, COLOR_ONLY, VFX_GROUPS, VFX_GROUP_ICONS, PRESET_FILTERS });
// v1.84: lanternas/chamas piscando e papel de aquarela (vfx-canal.js)
installCanal(VFX_TYPES, FX);
const colorKey = (o) => JSON.stringify(o, (k, v) => (k === 'on' || k === 't0' || k === 't1' || k === 'anIn' || k === 'anOut' || k === 'anDur' ? undefined : v));
const runColor = (g, w, h, o) => FX[o.type](g, w, h, 0, 1, null, o, 1, 0);

/** Aplica os efeitos de vídeo ativos ao quadro que já está no canvas. */
export function applyVfx(ctx, W, H, t, L, fd, list, frame = 0) {
  const S = Math.min(W, H) / 1080;
  const act = (list || []).filter((o) => o.on && FX[o.type] && o.amount > 0 && !(o.type === 'lut' && !LUTS.get(o.lutId)));
  for (let i = 0; i < act.length; i++) {
    const o = act[i];
    if (COLOR_ONLY.has(o.type)) {
      // junta os efeitos de cor seguidos e aplica todos de uma vez pela placa de vídeo
      let j = i; while (j < act.length && COLOR_ONLY.has(act[j].type)) j++;
      if (gradeFast(ctx, W, H, act.slice(i, j), colorKey, runColor)) { i = j - 1; continue; }
    }
    ctx.save();
    try { FX[o.type](ctx, W, H, t, L, fd, o, S, frame); } catch (e) { console.warn('efeito', o.type, e); }
    ctx.restore();
  }
}
