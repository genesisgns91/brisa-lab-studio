// Presets prontos, pensados para nichos populares do YouTube.
import { SOUNDS, defaultParams } from './audio/nature.js';
import { defaultMusic, FX_PRESETS } from './audio/music.js';
import { newLayer, BG_DEFAULTS } from './video/visuals.js';
import { newVfx } from './video/vfx.js';

export function emptyStems() {
  const s = {};
  for (const snd of SOUNDS) {
    s[snd.id] = { on: false, vol: 0.6, params: defaultParams(snd.id) };
  }
  return s;
}

const VISUAL_THEMES = {
  chuva: () => ({ bg: { ...BG_DEFAULTS, darken: 0.3, tint: '#1b2c4a', tintAmt: 0.35, gradA: '#0d1424', gradB: '#23324d' },
    layers: [{ ...newLayer('chuva') }, { ...newLayer('onda'), y: 0.84, size: 0.5, opacity: 0.55, intensity: 0.5, color: '#cfe3ff', color2: '#7fb2ff' }] }),
  calmo: () => ({ bg: { ...BG_DEFAULTS },
    layers: [{ ...newLayer('pulso') }, { ...newLayer('particulas') }, { ...newLayer('barras'), size: 0.5, opacity: 0.6, mirror: true, y: 0.85, count: 48 }] }),
  lofi: () => ({ bg: { ...BG_DEFAULTS, grain: 0.35, vignette: 0.5, tint: '#3a2a4f', tintAmt: 0.2, gradA: '#2b1f3a', gradB: '#d08a6a' },
    layers: [{ ...newLayer('barras'), color: '#ffe8d6', color2: '#ffb4a2', size: 0.55, count: 48 }, { ...newLayer('particulas'), style: 'poeira', count: 60, opacity: 0.5 }],
    fx: [{ ...newVfx('filtro'), preset: 'vintage', amount: 0.5 }] }),
  classico: () => ({ bg: { ...BG_DEFAULTS, darken: 0.35 },
    layers: [{ ...newLayer('classico') }, { ...newLayer('onda'), y: 0.45, opacity: 0.6 }] }),
  meditacao: () => ({ bg: { ...BG_DEFAULTS, gradA: '#120d24', gradB: '#2c1d47', vignette: 0.55 },
    layers: [{ ...newLayer('formas') }, { ...newLayer('pulso'), color: '#d7b6ff', color2: '#6f5bd6' }, { ...newLayer('particulas'), style: 'poeira', count: 80, opacity: 0.6 }] }),
  fogo: () => ({ bg: { ...BG_DEFAULTS, gradA: '#1a0b05', gradB: '#5a2208', tint: '#ff8a3d', tintAmt: 0.1 },
    layers: [{ ...newLayer('particulas'), style: 'poeira', color: '#ffb36b', color2: '#ff6a2b', count: 90, opacity: 0.9 }, { ...newLayer('pulso'), color: '#ffb36b', color2: '#ff5a1f', y: 0.75, opacity: 0.4 }] }),
  noite: () => ({ bg: { ...BG_DEFAULTS, gradA: '#050a18', gradB: '#13234a', darken: 0.25 },
    layers: [{ ...newLayer('particulas'), style: 'vagalumes', color: '#e8ff9a', color2: '#b2ff66', count: 40 }, { ...newLayer('circulo'), mode: 'pontos', opacity: 0.5, size: 0.35 }],
    fx: [{ ...newVfx('estrelas'), amount: 0.5, count: 50 }] }),
  moksha: () => ({ bg: { ...BG_DEFAULTS, gradA: '#1a0f08', gradB: '#6b3a12', tint: '#ffb347', tintAmt: 0.12, vignette: 0.6, grain: 0.1, zoom: 0.4 },
    layers: [{ ...newLayer('mandala') }, { ...newLayer('pulso'), color: '#ffd27a', color2: '#ff8a3d', opacity: 0.35 }, { ...newLayer('particulas'), style: 'poeira', color: '#ffe3a3', color2: '#ffb347', count: 70, opacity: 0.7 }],
    fx: [{ ...newVfx('luzes'), amount: 0.35, color: '#ffb347', color2: '#ff7a3d' }, { ...newVfx('brilhoSuave'), amount: 0.35 }] }),
  romantico: () => ({ bg: { ...BG_DEFAULTS, gradA: '#2a0f1f', gradB: '#7a2c4d', tint: '#ff7aa8', tintAmt: 0.12 },
    layers: [{ ...newLayer('particulas'), style: 'bokeh', color: '#ffc2d6', color2: '#ff8fb5', count: 50 }, { ...newLayer('onda'), y: 0.82, color: '#ffd6e5', color2: '#ff8fb5', size: 0.6 }] }),
};

const st = (pairs) => {
  const s = emptyStems();
  for (const [id, vol, params] of pairs) { s[id].on = true; s[id].vol = vol; if (params) Object.assign(s[id].params, params); }
  return s;
};

const mus = (style, extra = {}) => ({ ...defaultMusic(style, 12345 + style.length * 777), ...extra });

export const PRESETS = [
  { id: 'chuva-dormir', name: 'Chuva para dormir', tag: 'Dormir', theme: 'chuva', stems: [['chuva', 0.8, { amt: 0.55 }], ['chuvaTelhado', 0.3], ['marrom', 0.2]] },
  { id: 'tempestade', name: 'Tempestade noturna', tag: 'Dormir', theme: 'chuva', stems: [['chuva', 0.85, { amt: 0.9 }], ['trovoes', 0.7, { amt: 0.6 }], ['vento', 0.35, { amt: 0.7 }]] },
  { id: 'praia', name: 'Ondas na praia', tag: 'Relaxar', theme: 'calmo', stems: [['ondas', 0.9, { amt: 0.6 }], ['vento', 0.2, { amt: 0.3 }], ['passaros', 0.08, { amt: 0.2 }]] },
  { id: 'lareira', name: 'Lareira com chuva lá fora', tag: 'Aconchego', theme: 'fogo', stems: [['lareira', 0.9, { amt: 0.5 }], ['chuva', 0.3, { amt: 0.4 }]] },
  { id: 'floresta', name: 'Floresta ao amanhecer', tag: 'Natureza', theme: 'calmo', stems: [['passaros', 0.7, { amt: 0.6 }], ['folhas', 0.45, { amt: 0.4 }], ['riacho', 0.4, { amt: 0.4 }]] },
  { id: 'noite-campo', name: 'Noite no campo', tag: 'Dormir', theme: 'noite', stems: [['grilos', 0.7, { amt: 0.5 }], ['vento', 0.2, { amt: 0.2 }], ['folhas', 0.2, { amt: 0.2 }]] },
  { id: 'marrom', name: 'Ruído marrom profundo', tag: 'Foco / sono', theme: 'calmo', loopSec: 120, stems: [['marrom', 1, { amt: 0.6 }]] },
  { id: 'bebe', name: 'Ventilador + ruído branco', tag: 'Bebês / sono', theme: 'noite', stems: [['ventilador', 0.8, { amt: 0.5 }], ['branco', 0.25]] },
  { id: 'biblioteca', name: 'Biblioteca: foco profundo', tag: 'Estudar', theme: 'lofi', stems: [['biblioteca', 0.7, { amt: 0.4 }], ['chuva', 0.25, { amt: 0.3 }], ['relogio', 0.12]], music: 'foco', musicVol: 0.55 },
  { id: 'lofi-chuva', name: 'Lo-fi chuvoso para estudar', tag: 'Estudar', theme: 'lofi', stems: [['chuva', 0.35, { amt: 0.4 }]], music: 'lofi' },
  { id: 'jazz-cafe', name: 'Jazz de café chuvoso', tag: 'Concentração', theme: 'lofi', stems: [['chuva', 0.3, { amt: 0.5 }]], music: 'jazz' },
  { id: 'piano-sono', name: 'Piano para dormir', tag: 'Dormir', theme: 'calmo', stems: [['chuva', 0.2, { amt: 0.3 }]], music: 'piano' },
  { id: 'tibetano', name: 'Meditação tibetana', tag: 'Meditar', theme: 'meditacao', stems: [['tigelas', 0.8, { amt: 0.4 }], ['om', 0.35]], music: 'meditacao', musicVol: 0.6 },
  { id: 'transe', name: 'Transe theta (fones)', tag: 'Transe', theme: 'meditacao', stems: [['binaural', 0.35, { freq: 136.1, beat: 4 }], ['om', 0.2]], music: 'transe' },
  { id: '528', name: 'Frequência 528 Hz', tag: 'Frequências', theme: 'meditacao', stems: [['tom', 0.4, { freq: 528 }], ['ondas', 0.25]], music: 'ambiente', musicVol: 0.6 },
  { id: 'delta', name: 'Sono profundo delta', tag: 'Dormir', theme: 'noite', stems: [['binaural', 0.3, { freq: 174, beat: 2 }], ['marrom', 0.45]], music: 'sono' },
  { id: 'violao-mar', name: 'Violão ao pôr do sol', tag: 'Relaxar', theme: 'calmo', stems: [['ondas', 0.3, { amt: 0.4 }]], music: 'violao' },
  { id: 'blues', name: 'Blues de domingo', tag: 'Relaxar', theme: 'classico', stems: [['lareira', 0.2]], music: 'blues' },
  { id: 'romantico', name: 'Noite romântica', tag: 'A dois', theme: 'romantico', stems: [['chuva', 0.22, { amt: 0.4 }], ['lareira', 0.25, { amt: 0.3 }]], music: 'romantico' },
  { id: 'rap', name: 'Beat rap noturno', tag: 'Foco', theme: 'classico', stems: [['chuva', 0.2, { amt: 0.5 }]], music: 'rap' },
  { id: 'raga-sono', name: 'Raga para dormir (bansuri + tanpura)', tag: 'Dormir / meditar', theme: 'moksha', stems: [['riacho', 0.18, { amt: 0.3 }], ['grilos', 0.12]], music: 'raga' },
  { id: 'raga-chuva', name: 'Raga com chuva suave', tag: 'Meditar', theme: 'moksha', stems: [['garoa', 0.3, { amt: 0.4 }], ['sinosVento', 0.12]], music: 'raga' },
  { id: 'templo', name: 'Templo ao amanhecer', tag: 'Meditar', theme: 'moksha', stems: [['tanpura', 0.5], ['passaros', 0.15, { amt: 0.3 }], ['gongo', 0.25, { amt: 0.2 }]] },
  { id: 'rock', name: 'Rock acústico', tag: 'Energia leve', theme: 'calmo', stems: [['passaros', 0.1]], music: 'rock' },
];

/** Monta o estado completo a partir de um preset pronto. */
export function presetState(p, base) {
  const music = p.music ? mus(p.music, { vol: p.musicVol ?? 0.8 }) : { ...(base?.music || mus('lofi')), on: false };
  const vis = VISUAL_THEMES[p.theme || 'calmo']();
  return {
    ...base,
    loopSec: p.loopSec || 60,
    stems: st(p.stems),
    music,
    scene: { ...(base?.scene || {}), bg: { ...vis.bg, mediaId: base?.scene?.bg?.mediaId || null }, layers: vis.layers, fx: vis.fx || [] },
    presetName: p.name,
  };
}

export function defaultState() {
  const p = PRESETS.find((x) => x.id === 'lofi-chuva');
  const s = presetState(p, { master: 0.85, seed: 1, timer: 0, aspect: '16:9' });
  return s;
}

export { VISUAL_THEMES, FX_PRESETS };
