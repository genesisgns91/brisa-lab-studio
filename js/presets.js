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
  { id: 'mantra-hindu', name: 'Mantra hindu (kirtan e tanpura)', tag: 'Mantras', theme: 'moksha', stems: [['tanpura', 0.45], ['rKirtan', 0.35], ['rSinosRishikesh', 0.18], ['om', 0.18], ['rFonteJardim', 0.15]], music: 'mantra', musicVol: 0.45 },
  { id: 'canto-budista', name: 'Canto budista no templo', tag: 'Mantras', theme: 'meditacao', stems: [['rMongesJapao', 0.5], ['tigelas', 0.35, { amt: 0.3 }], ['gongo', 0.2, { amt: 0.2 }], ['rDungchen', 0.15]], music: 'meditacao', musicVol: 0.35 },
  { id: 'gnostico', name: 'Contemplação gnóstica', tag: 'Mantras', theme: 'noite', stems: [['rOrgaoIgreja', 0.3], ['rChuvaTelha', 0.2, { amt: 0.4 }], ['rLareira', 0.15, { amt: 0.4 }]], music: 'ambiente', musicVol: 0.55 },
  { id: 'xamanico', name: 'Ritual xamânico na fogueira', tag: 'Mantras', theme: 'fogo', stems: [['rTamborMao', 0.55], ['rFogueira', 0.5], ['didgeridoo', 0.25], ['rNoiteVerao', 0.2]], music: 'indigena', musicVol: 0.4 },
  { id: 'templo-zen', name: 'Templo zen com fonte', tag: 'Mantras', theme: 'calmo', stems: [['rCantoShitennoji', 0.35], ['rFonteJardim', 0.5], ['rBambuzal', 0.3]], music: 'oriental', musicVol: 0.45 },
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

// ------------------------------------------------------------------ modelos por nicho
// Cada modelo combina áudio + visual + duração + texto de publicação.
const P_ = (id) => PRESETS.find((p) => p.id === id);
const fx = (type, o = {}) => ({ ...newVfx(type), ...o });
export const NICHES = [
  { id: 'n-sono8h', icon: '😴', name: '8 h de chuva para dormir', preset: P_('chuva-dormir'), exp: { durMin: 480, loud: -20, fadeIn: 5, fadeOut: 30 }, fx: [fx('filtro', { preset: 'noite', amount: 0.45 }), fx('balanco', { amount: 0.3, speed: 0.6 })],
    pub: { title: 'Som de Chuva para Dormir 🌧️ 8 Horas de Chuva Suave e Relaxante', sub: '8 HORAS', purpose: 'Chuva suave e contínua para adormecer rápido, relaxar a mente e ter uma noite de sono profunda.', tags: 'som de chuva, chuva para dormir, barulho de chuva, 8 horas, sono profundo, relaxar, ruído branco, chuva suave' } },
  { id: 'n-estudo', icon: '📚', name: 'Lo-fi para estudar (2 h)', preset: P_('lofi-chuva'), exp: { durMin: 120, variations: 6, loud: -14, fadeIn: 3, fadeOut: 8 }, fx: [fx('filtro', { preset: 'vintage', amount: 0.45 }), fx('filmeAntigo', { amount: 0.25 })],
    pub: { title: 'Lo-fi para Estudar e Focar 📚 2 Horas de Beats Calmos com Chuva', sub: 'LO-FI · 2H', purpose: 'Beats lo-fi tranquilos com chuva leve para estudar, ler, trabalhar e manter o foco por horas.', tags: 'lofi, lo-fi para estudar, música para estudar, foco, concentração, beats relaxantes, chill, lofi hip hop' } },
  { id: 'n-432', icon: '🕉️', name: 'Meditação 432 Hz (1 h)', tune: 432,
    preset: { name: 'Meditação 432 Hz', theme: 'meditacao', stems: [['tom', 0.1, { freq: 432 }], ['tigelas', 0.3, { amt: 0.3 }], ['tanpura', 0.25]], music: 'meditacao', musicVol: 0.7 },
    exp: { durMin: 60, variations: 4, loud: -18, fadeIn: 5, fadeOut: 15 }, fx: [fx('luzes', { amount: 0.35, color: '#b48cff', color2: '#5ee7ff', speed: 0.6 }), fx('brilhoSuave', { amount: 0.35 })],
    pub: { title: 'Música para Meditação 432 Hz 🕉️ 1 Hora para Acalmar a Mente', sub: '432 Hz', purpose: 'Música de meditação afinada em 432 Hz, com tigelas tibetanas e drone suave, para respirar, desacelerar e meditar.', tags: '432 hz, meditação, música para meditar, frequência 432, relaxamento, tigelas tibetanas, cura, paz interior' } },
  { id: 'n-raga', icon: '🪷', name: 'Raga indiano para dormir (3 h)', preset: P_('raga-sono'), exp: { durMin: 180, variations: 6, loud: -20, fadeIn: 5, fadeOut: 30 }, fx: null,
    pub: { title: 'Música Indiana para Dormir 🪷 3 Horas de Bansuri e Tanpura', sub: 'RAGA · 3H', purpose: 'Raga calmo com flauta bansuri e tanpura para dormir profundamente, meditar e relaxar.', tags: 'música indiana, raga, bansuri, flauta indiana, música para dormir, meditação, tanpura, relaxar' } },
  { id: 'n-foco', icon: '🧠', name: 'Ruído marrom para foco (10 h)', preset: P_('marrom'), exp: { durMin: 600, loud: -18, fadeIn: 3, fadeOut: 10 }, fx: [fx('filtro', { preset: 'frio', amount: 0.4 })],
    pub: { title: 'Ruído Marrom para Foco e TDAH 🧠 10 Horas', sub: '10 HORAS', purpose: 'Ruído marrom profundo e constante para bloquear distrações, focar no trabalho e nos estudos ou dormir.', tags: 'ruído marrom, brown noise, foco, concentração, tdah, estudar, dormir, 10 horas' } },
  { id: 'n-floresta', icon: '🌲', name: 'Floresta ao amanhecer (3 h)', preset: P_('floresta'), exp: { durMin: 180, loud: -16, fadeIn: 5, fadeOut: 15 }, fx: [fx('luzes', { amount: 0.3, color: '#ffe08a', color2: '#9fe8a0' })],
    pub: { title: 'Sons da Natureza 🌲 Floresta ao Amanhecer com Pássaros — 3 Horas', sub: 'NATUREZA', purpose: 'Floresta ao amanhecer com pássaros e riacho para relaxar, estudar e começar o dia em paz.', tags: 'sons da natureza, floresta, pássaros cantando, riacho, relaxar, natureza, manhã, meditação' } },
  { id: 'n-jazz', icon: '☕', name: 'Jazz de café (2 h)', preset: P_('jazz-cafe'), exp: { durMin: 120, variations: 6, loud: -14, fadeIn: 3, fadeOut: 8 }, fx: [fx('filtro', { preset: 'quente', amount: 0.5 })],
    pub: { title: 'Jazz Suave de Café ☕ 2 Horas de Jazz Relaxante com Chuva', sub: 'JAZZ · 2H', purpose: 'Jazz suave de cafeteria com chuva lá fora para trabalhar, estudar e relaxar.', tags: 'jazz, jazz relaxante, jazz de café, música para trabalhar, coffee shop, chuva, smooth jazz' } },
  { id: 'n-bebe', icon: '👶', name: 'Ruído branco para bebê (10 h)', preset: P_('bebe'), exp: { durMin: 600, loud: -22, fadeIn: 5, fadeOut: 10 }, fx: [fx('estrelas', { amount: 0.4 })],
    pub: { title: 'Ruído Branco para Bebê Dormir 👶 10 Horas', sub: '10 HORAS', purpose: 'Ruído branco suave e contínuo que ajuda o bebê a se acalmar e dormir a noite toda.', tags: 'ruído branco, bebê dormir, white noise, som para bebê, ventilador, sono do bebê, 10 horas' } },
  { id: 'n-delta', icon: '🌙', name: 'Ondas delta (fones, 8 h)', preset: P_('delta'), exp: { durMin: 480, loud: -22, fadeIn: 10, fadeOut: 30 }, fx: [fx('filtro', { preset: 'noite', amount: 0.5 })],
    pub: { title: 'Ondas Delta para Sono Profundo 🌙 8 Horas (Use Fones)', sub: 'DELTA · 8H', purpose: 'Batidas binaurais na faixa delta para um sono profundo e reparador. Use fones de ouvido.', tags: 'ondas delta, binaural, sono profundo, dormir, frequência, música para dormir, 8 horas' } },
  { id: 'n-mantra', icon: '🕉️', name: 'Mantra hindu (1 h)', tune: 432, preset: P_('mantra-hindu'), exp: { durMin: 60, variations: 4, loud: -18, fadeIn: 5, fadeOut: 15 }, fx: [fx('luzes', { amount: 0.3, color: '#ffb347', color2: '#ff7a3d', speed: 0.5 }), fx('brilhoSuave', { amount: 0.35 })],
    pub: { title: 'Mantra Hindu para Meditação 🕉️ 1 Hora de Kirtan, Tanpura e Sinos de Templo', sub: 'MANTRA · 1H', purpose: 'Kirtan devocional, tanpura em OM e sinos de templo para meditar, fazer yoga e elevar a vibração.', tags: 'mantra, mantra hindu, kirtan, hare krishna, om, meditação, yoga, tanpura, sinos de templo' } },
  { id: 'n-budista', icon: '📿', name: 'Canto budista (1 h)', preset: P_('canto-budista'), exp: { durMin: 60, variations: 4, loud: -18, fadeIn: 5, fadeOut: 15 }, fx: [fx('brilhoSuave', { amount: 0.3 })],
    pub: { title: 'Canto de Monges Budistas 📿 1 Hora de Meditação com Tigelas Tibetanas', sub: 'MONGES · 1H', purpose: 'Monges budistas cantando sutras, tigelas tibetanas e gongo para meditação profunda e silêncio interior.', tags: 'monges budistas, canto budista, meditação, tigelas tibetanas, gongo, mantra, zen, paz interior' } },
  { id: 'n-gnostico', icon: '✨', name: 'Contemplação gnóstica (1 h)', preset: P_('gnostico'), exp: { durMin: 60, variations: 4, loud: -18, fadeIn: 5, fadeOut: 15 }, fx: [fx('luzes', { amount: 0.3, color: '#b48cff', color2: '#ffe08a', speed: 0.4 }), fx('bordas', { amount: 0.35 })],
    pub: { title: 'Música Gnóstica para Contemplação ✨ 1 Hora de Órgão, Coro e Silêncio', sub: 'GNOSE · 1H', purpose: 'Atmosfera mística com órgão distante, coro etéreo e chuva suave para oração, contemplação e estudo espiritual.', tags: 'gnose, gnóstico, música mística, contemplação, oração, órgão, coro, meditação cristã' } },
  { id: 'n-xama', icon: '🥁', name: 'Tambor xamânico (1 h)', preset: P_('xamanico'), exp: { durMin: 60, variations: 4, loud: -16, fadeIn: 5, fadeOut: 15 }, fx: [fx('filtro', { preset: 'quente', amount: 0.4 })],
    pub: { title: 'Tambor Xamânico 🥁 1 Hora de Jornada ao Redor da Fogueira', sub: 'XAMÂNICO · 1H', purpose: 'Tambor meditativo, fogueira, didgeridoo e noite na mata para jornadas xamânicas, rituais e meditação.', tags: 'tambor xamânico, xamanismo, jornada xamânica, fogueira, didgeridoo, ritual, meditação, música indígena' } },
  { id: 'n-dark', icon: '🕯️', name: 'Dark ambient gótico (1 h)',
    preset: { name: 'Dark ambient', theme: 'noite', stems: [['chuva', 0.25, { amt: 0.35 }], ['vento', 0.15]], music: 'gotico', musicVol: 0.75 },
    exp: { durMin: 60, variations: 4, loud: -16, fadeIn: 5, fadeOut: 15 }, fx: [fx('filtro', { preset: 'pb', amount: 0.6 }), fx('filmeAntigo', { amount: 0.35 }), fx('bordas', { amount: 0.4 })],
    pub: { title: 'Dark Ambient Gótico 🕯️ 1 Hora de Atmosfera Sombria com Chuva', sub: 'DARK AMBIENT', purpose: 'Órgão, coro e chuva em uma atmosfera gótica para escrever, ler, jogar RPG ou relaxar no escuro.', tags: 'dark ambient, gótico, música sombria, atmosfera, chuva, órgão, coro, rpg' } },
];

export function nicheState(n, base) {
  const s = presetState(n.preset, base);
  if (n.tune) s.music.tune = n.tune;
  if (n.fx) s.scene.fx = n.fx.map((x) => ({ ...x }));
  s.exp = { ...(base?.exp || {}), source: undefined, variations: 1, ...n.exp }; // sem escolha: o projeto decide (loop ou linha do tempo)
  s.pub = { niche: n.id, ...n.pub };
  return s;
}
