// Brisa Lab Studio — efeitos por clipe (equalizador, filtros, eco, reverb, saturação,
// largura estéreo, pan, reverso e voz: tom/timbre). Processamento circular: o fim emenda no começo,
// então o clipe continua repetindo sem corte. Roda no worker para não travar a tela.
import { biquadCoefs, reverb } from './dsp.js';
import { denoise } from './warp.js';
import { VOICE_DEF, voiceOn, voiceShift } from './voice.js';
import { MORE_DEF, cleanMore, stageMore, eqMore, saturate, exciter, crush, pingPong, PULSE_DIVS, DRIVE_TYPES } from './fxmore.js';

export const CLIP_FX_DEF = {
  pan: 0, width: 1, low: 0, mid: 0, high: 0, hp: 0, lp: 1,
  echo: 0, echoTime: 0.375, echoFb: 0.35, rev: 0, revSize: 0.7, drive: 0, reverse: false,
  phase: false, // inverte o lado direito (corrige estéreo em fase invertida, que some em som mono)
  // v1.80: compatível com mono (TV/celular) só nos trechos com problema — lista [{t0, t1, gl, gr, inv, w}] em segundos do áudio
  ms: null, bassMono: 0, // bassMono: Hz abaixo do qual os graves ficam no centro
  clean: 0, // v2.1: tirar ruído de fundo (warp.js)
  ...VOICE_DEF, // voz: tom, timbre e entonação (voice.js)
  ...MORE_DEF, // v1.68: dinâmica, movimento, ritmo, lo-fi, espaço e cor (fxmore.js)
};

/** Só a parte da voz de um fx (para manter ao trocar de efeito pronto). */
export const voicePart = (fx) => { const o = {}; for (const k of Object.keys(VOICE_DEF)) if (fx && fx[k] !== undefined) o[k] = fx[k]; return o; };
export const withoutVoice = (fx) => { const o = { ...(fx || {}) }; for (const k of Object.keys(VOICE_DEF)) delete o[k]; return o; };

/**
 * Seções do painel "Efeitos" do bloco (v1.68). Regra da Gênesis: a regulagem manual fica SEMPRE à vista;
 * modelos prontos são só um extra e nunca substituem estes controles. Cada item: slider (padrão), 'bool' (liga/desliga) ou 'sel' (lista).
 * `group` fica para quem ainda usa o formato antigo (lista simples).
 */
export const CLIP_FX_SECTIONS = [
  { id: 'eq', icon: '🎚️', group: 'Equalizar', tip: 'Graves, médios e agudos. Pequenas mudanças (±3 dB) já fazem diferença.', items: [
    { key: 'sub', label: 'Sub-graves (55 Hz)', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'low', label: 'Graves', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'mid', label: 'Médios', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'pres', label: 'Presença (3 kHz, voz à frente)', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'high', label: 'Agudos', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'air', label: 'Ar (brilho bem alto)', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'lp', label: 'Abafar (corta agudos)', min: 0, max: 1, step: 0.01, fmt: 'lp' },
    { key: 'hp', label: 'Afinar (corta graves)', min: 0, max: 1, step: 0.01, fmt: 'hp' },
    { key: 'monoLow', type: 'bool', label: '📱 Graves no centro (firme no celular, carro e TV)' },
  ] },
  { id: 'color', icon: '🔥', group: 'Cor e estéreo', tip: 'Largura do estéreo, lado do som, calor e brilho.', items: [
    { key: 'width', label: 'Largura estéreo', min: 0, max: 2, step: 0.01, fmt: 'pct' },
    { key: 'pan', label: 'Pan (esquerda ↔ direita)', min: -1, max: 1, step: 0.01, fmt: 'pan' },
    { key: 'drive', label: 'Saturação (calor)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'driveType', type: 'sel', label: 'Tipo de saturação', opts: DRIVE_TYPES },
    { key: 'exc', label: 'Brilho (exciter, mais nítido)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'reverse', type: 'bool', label: '⏪ Tocar ao contrário (reverso)' },
  ] },
  { id: 'space', icon: '🌌', group: 'Espaço', tip: 'Coloca o som num lugar: sala, templo, montanha, céu.', items: [
    { key: 'rev', label: 'Reverb', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'revSize', label: 'Tamanho da sala', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'shimmer', label: '✨ Shimmer (reverb brilhante, oitava acima)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'swell', label: '🌫️ Reverb ao contrário (som que cresce)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'echo', label: 'Eco', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'echoTime', label: 'Tempo do eco', min: 0.05, max: 1.5, step: 0.005, fmt: 's', beat: true },
    { key: 'echoFb', label: 'Repetições do eco', min: 0, max: 0.85, step: 0.01, fmt: 'pct' },
    { key: 'pingpong', type: 'bool', label: '↔️ Eco pingue-pongue (pula de um lado para o outro)' },
  ] },
  { id: 'dyn', icon: '💪', group: 'Volume e força', tip: 'Deixa o volume mais constante, tira ruído entre as frases e ajusta o volume final.', items: [
    { key: 'comp', label: 'Compressor (volume mais constante)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'gate', label: 'Tirar ruído entre as frases', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'gain', label: 'Ganho (volume do efeito)', min: -12, max: 12, step: 0.5, fmt: 'db' },
  ] },
  { id: 'mod', icon: '🌀', group: 'Movimento', tip: 'Efeitos que ondulam: deixam o som mais vivo, largo ou girando.', items: [
    { key: 'chorus', label: 'Chorus (mais cheio, como várias vozes)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'flanger', label: 'Flanger (avião passando)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'phaser', label: 'Phaser (som girando)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'sweep', label: 'Filtro que anda (wah)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'vib', label: 'Vibrato (tom ondulando)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'modRate', label: 'Velocidade do movimento', min: 0.05, max: 4, step: 0.05, fmt: 'rate' },
  ] },
  { id: 'pulse', icon: '🥁', group: 'Ritmo', tip: 'Segue a batida do projeto (BPM): volume pulsando, som indo de um lado ao outro, cortes no ritmo.', items: [
    { key: 'trem', label: 'Tremolo (volume pulsando)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'apan', label: 'Vai e vem (esquerda ↔ direita)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'stutter', label: 'Corte rítmico (liga/desliga na batida)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'pulseDiv', type: 'sel', label: 'Velocidade do pulso', opts: PULSE_DIVS },
  ] },
  { id: 'lofi', icon: '📼', group: 'Lo-fi e retrô', tip: 'Textura de fita, vinil e aparelhos antigos.', items: [
    { key: 'vinyl', label: 'Disco de vinil (chiado e estalos)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'wow', label: 'Fita gasta (tom balançando)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'crush', label: 'Menos bits (som de videogame)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
  ] },
];
/** Formato antigo (lista de grupos só com sliders), usado por quem não conhece as seções. */
export const CLIP_FX_CONTROLS = CLIP_FX_SECTIONS.map((s) => ({ group: s.group, items: s.items.filter((k) => !k.type) }));
/** Nome curto de cada chave (para a lista "Ligados"). */
export const FX_LABELS = Object.fromEntries(CLIP_FX_SECTIONS.flatMap((s) => s.items.map((k) => [k.key, k.label.replace(/\s*\(.*\)$/, '').replace(/^\S+\s(?=[A-ZÀ-Ú])/u, '')])));
export const FX_SECTION_OF = Object.fromEntries(CLIP_FX_SECTIONS.flatMap((s) => s.items.map((k) => [k.key, s.id])));
/** Ajustes que não são "o efeito em si" (não contam como efeito ligado sozinhos). */
export const FX_AUX = new Set(['revSize', 'echoTime', 'echoFb', 'modRate', 'pulseDiv', 'bpm', 'driveType', 'pingpong']);

export const FX_CATS = [
  { id: 'all', t: '✨ Todos' }, { id: 'med', t: '🧘 Meditação e sono' }, { id: 'esp', t: '⛪ Espaços' }, { id: 'lofi', t: '📼 Lo-fi e retrô' },
  { id: 'voz', t: '🎙️ Voz' }, { id: 'mov', t: '🌀 Movimento e ritmo' }, { id: 'mix', t: '🎚️ Mixagem rápida' }, { id: 'cri', t: '🪄 Criativos' },
];

export const CLIP_FX_PRESETS = {
  limpo: { name: 'Sem efeito', cat: 'all', fx: {} },
  // espaços
  catedral: { name: '⛪ Catedral', cat: 'esp', fx: { rev: 0.75, revSize: 0.95, high: -2 } },
  sala: { name: '🏠 Sala', cat: 'esp', fx: { rev: 0.3, revSize: 0.4 } },
  estudio: { name: '🎙️ Estúdio pequeno', cat: 'esp', fx: { rev: 0.18, revSize: 0.2, pres: 1 } },
  templo: { name: '🛕 Templo de pedra', cat: 'esp', fx: { rev: 0.65, revSize: 0.85, echo: 0.15, echoTime: 0.42, echoFb: 0.3, low: 1 } },
  caverna: { name: '🕳️ Caverna', cat: 'esp', fx: { rev: 0.7, revSize: 0.9, echo: 0.3, echoTime: 0.28, echoFb: 0.5, lp: 0.75 } },
  distante: { name: '🌫️ Distante', cat: 'esp', fx: { lp: 0.55, rev: 0.6, revSize: 0.8, low: -3 } },
  montanha: { name: '⛰️ Eco de montanha', cat: 'esp', fx: { echo: 0.45, echoTime: 0.6, echoFb: 0.45, rev: 0.25 } },
  ceuaberto: { name: '🌄 Céu aberto', cat: 'esp', fx: { rev: 0.35, revSize: 0.75, echo: 0.2, echoTime: 0.75, echoFb: 0.3, pingpong: true, width: 1.3 } },
  banheiro: { name: '🚿 Banheiro', cat: 'esp', fx: { rev: 0.45, revSize: 0.3, pres: 2, low: -2 } },
  // meditação e sono
  sonho: { name: '💭 Sonho', cat: 'med', fx: { echo: 0.35, echoTime: 0.5, echoFb: 0.55, rev: 0.55, revSize: 0.9, high: 2, width: 1.5 } },
  cristal: { name: '💎 Céu de cristal', cat: 'med', fx: { shimmer: 0.6, rev: 0.4, revSize: 0.9, air: 2, width: 1.4 } },
  nevoa: { name: '☁️ Névoa', cat: 'med', fx: { swell: 0.6, rev: 0.4, revSize: 0.85, lp: 0.7, width: 1.3 } },
  respirar: { name: '🫁 Respiração (onda lenta)', cat: 'med', fx: { trem: 0.45, pulseDiv: 16, rev: 0.35, revSize: 0.8 } },
  flutuar: { name: '🪶 Flutuar', cat: 'med', fx: { chorus: 0.45, modRate: 0.15, rev: 0.45, revSize: 0.85, width: 1.5, high: -1 } },
  tigela: { name: '🥣 Tigela infinita', cat: 'med', fx: { rev: 0.8, revSize: 1, echo: 0.25, echoTime: 1.1, echoFb: 0.55, shimmer: 0.25 } },
  oceano: { name: '🌊 Ondas do mar', cat: 'med', fx: { apan: 0.45, pulseDiv: 16, trem: 0.25, rev: 0.3, revSize: 0.7, lp: 0.85 } },
  sono: { name: '😴 Sono profundo', cat: 'med', fx: { lp: 0.6, high: -4, air: -6, rev: 0.4, revSize: 0.9, comp: 0.25, width: 1.2 } },
  // lo-fi e retrô
  lofi: { name: '☕ Lo-fi clássico', cat: 'lofi', fx: { crush: 0.18, vinyl: 0.35, wow: 0.35, lp: 0.72, drive: 0.2, low: 1.5, comp: 0.3 } },
  vinil: { name: '💿 Vinil antigo', cat: 'lofi', fx: { vinyl: 0.6, lp: 0.78, hp: 0.2, drive: 0.15 } },
  cassete: { name: '📼 Cassete', cat: 'lofi', fx: { wow: 0.55, drive: 0.3, high: -3, air: -4, hp: 0.15 } },
  quente: { name: '🔥 Fita quente', cat: 'lofi', fx: { drive: 0.35, low: 2, high: -3 } },
  radio: { name: '📻 Rádio antigo', cat: 'lofi', fx: { hp: 0.42, lp: 0.62, drive: 0.45, mid: 4, width: 0 } },
  gramofone: { name: '🎺 Gramofone', cat: 'lofi', fx: { hp: 0.5, lp: 0.5, vinyl: 0.75, drive: 0.3, driveType: 'valvula', width: 0, mid: 3 } },
  bits8: { name: '👾 Videogame 8 bits', cat: 'lofi', fx: { crush: 0.8, hp: 0.15 } },
  telefone: { name: '☎️ Telefone', cat: 'lofi', fx: { hp: 0.55, lp: 0.55, drive: 0.6, width: 0 } },
  // voz
  vozclara: { name: '🗣️ Voz clara', cat: 'voz', fx: { hp: 0.25, pres: 3, comp: 0.4, gate: 0.2, air: 1.5 } },
  vozfm: { name: '📡 Voz de rádio FM', cat: 'voz', fx: { comp: 0.65, low: 2, pres: 2, air: 2, hp: 0.2, exc: 0.2 } },
  podcast: { name: '🎧 Podcast', cat: 'voz', fx: { gate: 0.35, comp: 0.5, hp: 0.3, pres: 2, rev: 0.08, revSize: 0.2 } },
  asmr: { name: '🤫 Sussurro ASMR', cat: 'voz', fx: { air: 4, comp: 0.5, width: 0.7, rev: 0.12, revSize: 0.25 } },
  coral: { name: '👥 Coral', cat: 'voz', fx: { chorus: 0.7, modRate: 0.3, rev: 0.45, revSize: 0.75, width: 1.5 } },
  megafone: { name: '📢 Megafone', cat: 'voz', fx: { hp: 0.62, lp: 0.5, drive: 0.7, driveType: 'fuzz', mid: 5, width: 0 } },
  alem: { name: '👻 Voz do além', cat: 'voz', fx: { swell: 0.7, rev: 0.5, revSize: 0.9, lp: 0.7, chorus: 0.3, modRate: 0.1 } },
  robo: { name: '🤖 Metálico', cat: 'voz', fx: { flanger: 0.85, modRate: 3, comp: 0.3, mid: 2 } },
  // movimento e ritmo
  chorusS: { name: '🌀 Chorus suave', cat: 'mov', fx: { chorus: 0.45, modRate: 0.4, width: 1.3 } },
  jato: { name: '✈️ Jato (flanger)', cat: 'mov', fx: { flanger: 0.7, modRate: 0.15 } },
  girar: { name: '💫 Girando (phaser)', cat: 'mov', fx: { phaser: 0.7, modRate: 0.35 } },
  wah: { name: '🎸 Wah que anda', cat: 'mov', fx: { sweep: 0.7, modRate: 0.6 } },
  tremolo: { name: '〰️ Tremolo na batida', cat: 'mov', fx: { trem: 0.6, pulseDiv: 0.5 } },
  vaivem: { name: '↔️ Vai e vem', cat: 'mov', fx: { apan: 0.8, pulseDiv: 4 } },
  corte: { name: '✂️ Corte rítmico', cat: 'mov', fx: { stutter: 0.85, pulseDiv: 0.5 } },
  gagueira: { name: '⚡ Gagueira rápida', cat: 'mov', fx: { stutter: 0.9, pulseDiv: 0.25, hp: 0.15 } },
  vibrato: { name: '🎻 Vibrato', cat: 'mov', fx: { vib: 0.5, modRate: 0.6 } },
  // mixagem rápida
  grave: { name: '🔊 Mais grave', cat: 'mix', fx: { low: 6, high: -1 } },
  brilho: { name: '✨ Brilhante', cat: 'mix', fx: { high: 5, mid: -1, width: 1.3 } },
  largo: { name: '↔️ Estéreo largo', cat: 'mix', fx: { width: 1.8 } },
  centro: { name: '📱 Graves no centro', cat: 'mix', fx: { monoLow: true, sub: 1 } },
  presenca: { name: '🎯 Mais à frente', cat: 'mix', fx: { pres: 3, comp: 0.3, exc: 0.25 } },
  encorpado: { name: '🧱 Mais encorpado', cat: 'mix', fx: { comp: 0.5, low: 2.5, mid: 1, drive: 0.12 } },
  suave: { name: '🪷 Suavizar agudos', cat: 'mix', fx: { high: -4, air: -4, pres: -1.5 } },
  limpar: { name: '🧹 Limpar graves embolados', cat: 'mix', fx: { hp: 0.3, low: -1.5, monoLow: true } },
  semruido: { name: '🔕 Tirar ruído de fundo', cat: 'mix', fx: { gate: 0.5, hp: 0.15 } },
  alto: { name: '📣 Mais alto e firme', cat: 'mix', fx: { comp: 0.6, gain: 2 } },
  // criativos
  reverso: { name: '⏪ Ao contrário', cat: 'cri', fx: { reverse: true, rev: 0.3 } },
  agua: { name: '🌊 Debaixo d\'água', cat: 'cri', fx: { lp: 0.32, rev: 0.4, low: 3, wow: 0.3 } },
  sideral: { name: '🚀 Espaço sideral', cat: 'cri', fx: { shimmer: 0.5, phaser: 0.35, modRate: 0.1, echo: 0.3, echoTime: 0.6, echoFb: 0.5, pingpong: true, width: 1.6 } },
  caixa: { name: '📦 Dentro da caixa', cat: 'cri', fx: { hp: 0.45, lp: 0.6, rev: 0.25, revSize: 0.15, mid: 3 } },
  sonhoinv: { name: '🔮 Sonho invertido', cat: 'cri', fx: { reverse: true, swell: 0.5, rev: 0.5, revSize: 0.9 } },
  pingue: { name: '🏓 Eco pingue-pongue', cat: 'cri', fx: { echo: 0.45, echoTime: 0.33, echoFb: 0.5, pingpong: true } },
  distorcao: { name: '🤘 Distorção', cat: 'cri', fx: { drive: 0.75, driveType: 'fuzz', mid: 2, hp: 0.2 } },
};

/** Chaves que não escalam com a "Intensidade" (tempos, tamanhos e escolhas). */
const NO_SCALE = new Set(['echoTime', 'revSize', 'modRate', 'pulseDiv', 'bpm', 'driveType', 'echoFb']);
/** Efeito pronto com intensidade k (0..1,5): cada ajuste vai do padrão até o valor do pronto × k. */
export function presetFx(id, k = 1) {
  const p = CLIP_FX_PRESETS[id]; if (!p) return {};
  const out = {};
  for (const [key, v] of Object.entries(p.fx)) {
    const d = CLIP_FX_DEF[key];
    if (typeof v !== 'number' || NO_SCALE.has(key)) { out[key] = v; continue; }
    let x = d + (v - d) * k;
    if (key === 'lp' || key === 'hp' || key === 'rev' || key === 'echo') x = Math.max(0, Math.min(1, x));
    else if (key === 'width') x = Math.max(0, Math.min(2, x));
    else if (d === 0 && v > 0 && v <= 1 && key !== 'gain') x = Math.max(0, Math.min(1, x));
    out[key] = Math.round(x * 1000) / 1000;
  }
  return out;
}

/** "Surpreenda-me": sorteia um pronto e mexe um pouco nos ajustes. */
export function randomFx(seed = Math.random()) {
  const ids = Object.keys(CLIP_FX_PRESETS).filter((k) => k !== 'limpo');
  let s = Math.floor(seed * 1e9) || 1;
  const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const a = ids[Math.floor(r() * ids.length)];
  let b = ids[Math.floor(r() * ids.length)];
  if (b === a) b = 'sala';
  const fx = { ...presetFx(b, 0.4 + r() * 0.3), ...presetFx(a, 0.7 + r() * 0.5) };
  return { fx, names: [CLIP_FX_PRESETS[a].name, CLIP_FX_PRESETS[b].name] };
}

/** Lista das chaves que estão ligadas (para os chips "Ligados"). */
export function activeFx(fx) {
  const c = cleanFx(fx) || {};
  return Object.keys(c).filter((k) => !FX_AUX.has(k) && k in FX_LABELS && k !== 'phase' && k !== 'ms' && k !== 'bassMono');
}

export const lpHz = (v) => 120 * Math.pow(2, v * 7.35); // 1 → ~19 kHz (desligado)
export const hpHz = (v) => 20 * Math.pow(2, v * 7.3); // 0 → 20 Hz (desligado)

/** Devolve só o que é diferente do padrão (ou null). */
export function cleanFx(fx) {
  if (!fx) return null;
  const out = {};
  for (const [k, d] of Object.entries(CLIP_FX_DEF)) if (fx[k] !== undefined && fx[k] !== d) out[k] = fx[k];
  // eco/reverb desligados não precisam dos ajustes deles
  if (!(out.echo > 0)) { delete out.echoTime; delete out.echoFb; }
  if (!(out.rev > 0)) delete out.revSize;
  if (!(out.echo > 0)) delete out.pingpong;
  if (out.ms && !(Array.isArray(out.ms) && out.ms.length)) delete out.ms;
  cleanMore(out);
  return Object.keys(out).length ? out : null;
}
export const fxOn = (fx) => !!cleanFx(fx);

function biq(x, type, f, q, sr, gain = 0) {
  const [b0, b1, b2, a1, a2] = biquadCoefs(type, f, q, sr, gain);
  const n = x.length, out = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  // aquece com o fim do sinal (circular), depois processa
  const warm = Math.min(n, Math.round(sr * 0.5));
  for (let k = n - warm; k < n; k++) { const xi = x[k], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; }
  for (let i = 0; i < n; i++) { const xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; out[i] = y; }
  return out;
}

/** Compatível com mono, trecho a trecho: baixa o lado atrasado de uma voz dobrada, inverte o lado em
 * fase invertida e/ou estreita o estéreo — com rampas de 60 ms, sem mexer no resto do áudio. */
export function monoSafe(l, r, list, sr) {
  const n = l.length, a = l.slice(), b = r.slice(), ramp = Math.round(sr * 0.06);
  for (const z of list) {
    const i0 = Math.max(0, Math.round((z.t0 || 0) * sr)), i1 = Math.min(n, Math.round((z.t1 > z.t0 ? z.t1 : n / sr) * sr));
    const gl = z.gl ?? 1, gr = z.gr ?? 1, w = z.w ?? 1;
    for (let i = Math.max(0, i0 - ramp); i < Math.min(n, i1 + ramp); i++) {
      const k = i < i0 ? (i - (i0 - ramp)) / ramp : i >= i1 ? 1 - (i - i1) / ramp : 1; // 0 → 1 → 0
      const sgn = z.inv ? 1 - 2 * k : 1; // inverte o lado direito com uma passagem suave
      let L = l[i] * (1 + (gl - 1) * k), Rr = r[i] * sgn * (1 + (gr - 1) * k);
      if (w !== 1) { const m = (L + Rr) * 0.5, sd = (L - Rr) * 0.5 * (1 + (w - 1) * k); L = m + sd; Rr = m - sd; }
      a[i] = L; b[i] = Rr;
    }
  }
  return [a, b];
}
/** Graves abaixo de f no centro (no carro/TV os graves abertos embolam ou somem). */
export function bassToCenter(l, r, f, sr) {
  const n = l.length, side = new Float32Array(n);
  for (let i = 0; i < n; i++) side[i] = (l[i] - r[i]) * 0.5;
  // passa-baixas de 4ª ordem (dois biquads) no lado: o que sobra abaixo de f sai do lado
  const lowS = biq(biq(side, 'lp', f, 0.707, sr), 'lp', f, 0.707, sr);
  const a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { const m = (l[i] + r[i]) * 0.5, sd = side[i] - lowS[i]; a[i] = m + sd; b[i] = m - sd; }
  return [a, b];
}

function echoCirc(x, d, fb, mix, n) {
  // eco com realimentação em buffer circular: roda duas voltas para a cauda emendar
  const y = new Float32Array(n);
  const passes = Math.min(8, 1 + Math.ceil(Math.log(0.001) / Math.log(Math.max(0.05, fb)) * d / n));
  for (let p = 0; p < passes + 1; p++) for (let i = 0; i < n; i++) { const j = (i - d + n * 8) % n; y[i] = x[i] + fb * y[j]; }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = (i - d + n * 8) % n; out[i] = x[i] + mix * y[j]; }
  return out;
}

/** Aplica os efeitos do clipe. Recebe e devolve [l, r] (novos arrays). */
export function applyClipFx(l, r, fx0, sr) {
  const fx = { ...CLIP_FX_DEF, ...(fx0 || {}) };
  const n = l.length;
  let a = l, b = r;
  if (fx.clean > 0) [a, b] = denoise(a, b, fx.clean, sr);
  if (voiceOn(fx)) [a, b] = voiceShift([a, b], sr, fx); // antes de tudo: precisa da voz "limpa"
  if (fx.reverse) { a = a.slice().reverse(); b = b.slice().reverse(); }
  if (fx.phase) b = b.map((x) => -x);
  if (Array.isArray(fx.ms) && fx.ms.length) [a, b] = monoSafe(a, b, fx.ms, sr);
  if (fx.bassMono > 0) [a, b] = bassToCenter(a, b, fx.bassMono, sr);
  [a, b] = stageMore('pre', a, b, fx, sr); // portão de ruído: antes de tudo
  const chain = (x) => {
    if (fx.hp > 0.001) x = biq(x, 'hp', hpHz(fx.hp), 0.707, sr);
    if (fx.lp < 0.999) x = biq(x, 'lp', Math.min(sr * 0.45, lpHz(fx.lp)), 0.707, sr);
    if (fx.low) x = biq(x, 'ls', 180, 0.707, sr, fx.low);
    if (fx.mid) x = biq(x, 'peak', 1100, 0.8, sr, fx.mid);
    if (fx.high) x = biq(x, 'hs', 5200, 0.707, sr, fx.high);
    x = eqMore(x, fx, sr);
    if (fx.drive > 0) x = saturate(x, fx.drive, fx.driveType);
    if (fx.exc > 0) x = exciter(x, fx.exc, sr);
    if (fx.crush > 0) x = crush(x, fx.crush);
    return x;
  };
  a = chain(a); b = chain(b);
  [a, b] = stageMore('dyn', a, b, fx, sr);
  [a, b] = stageMore('mod', a, b, fx, sr);
  if (fx.echo > 0) {
    if (fx.pingpong) [a, b] = pingPong(a, b, fx.echo, fx.echoTime, fx.echoFb, sr);
    else {
      const d = Math.max(1, Math.min(n - 1, Math.round(fx.echoTime * sr)));
      const d2 = Math.max(1, Math.min(n - 1, Math.round(fx.echoTime * sr * 1.03))); // leve abertura estéreo
      a = echoCirc(a, d, fx.echoFb, fx.echo, n); b = echoCirc(b, d2, fx.echoFb, fx.echo, n);
    }
  }
  if (fx.rev > 0) {
    const opt = { size: 0.5 + fx.revSize * 0.48, damp: 0.45 - fx.revSize * 0.2, mix: Math.min(0.85, fx.rev * 0.7) };
    a = reverb(a, sr, opt); b = reverb(b, sr, { ...opt, seedOffset: 23 });
  }
  [a, b] = stageMore('space', a, b, fx, sr);
  if (fx.width !== 1 || fx.pan) {
    const w = fx.width, pl = fx.pan > 0 ? 1 - fx.pan : 1, pr = fx.pan < 0 ? 1 + fx.pan : 1;
    const oa = new Float32Array(n), ob = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const m = (a[i] + b[i]) * 0.5, s = (a[i] - b[i]) * 0.5 * w;
      oa[i] = (m + s) * pl; ob[i] = (m - s) * pr;
    }
    a = oa; b = ob;
  }
  [a, b] = stageMore('post', a, b, fx, sr); // ritmo, graves no centro, vinil e ganho
  if (a === l) a = l.slice();
  if (b === r) b = r.slice();
  return [a, b];
}
