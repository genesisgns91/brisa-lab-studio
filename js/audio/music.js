// Brisa Lab Studio — gerador musical procedural (Tone.js renderizado offline).
// O loop é renderizado uma vez com uma "cauda" extra; essa cauda (reverb e notas
// que continuam soando) é somada de volta ao começo, então o loop fica sem emenda.
import { rng, TAU, filt, scale, peak } from './dsp.js';
import { GEN_INST, BASE_INST_NAMES, makeGenInst, TUNING, midiHz, CUSTOM_INST, CUSTOM_RENDER } from './inst-defs.js';
import { SAMPLE_INST, makeSampler, makeSampleDrums, preloadSamples } from './samples.js';
import { KIT_COLORS, colorChain } from './lofi.js';
import { PACK_INST as LOFI_INST, PACK_KITS as LOFI_KITS, PACKS, packOfInst } from './packs.js';
export { TUNING };

const Tone = globalThis.Tone;

export const SR = 48000;

export const Q = {
  M: [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 4, 7, 14],
  6: [0, 4, 7, 9], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], maj9: [0, 4, 7, 11, 14],
  m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], '9sus': [0, 5, 10, 14],
  '13sus': [0, 5, 10, 14, 21], '7b9': [0, 4, 10, 13], m11: [0, 3, 10, 14, 17], m7b5: [0, 3, 6, 10], 69: [0, 4, 7, 9, 14], m6: [0, 3, 7, 9], '7#11': [0, 4, 10, 18], dim7: [0, 3, 6, 9],
};

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  bhupali: [0, 2, 4, 7, 9], yaman: [0, 2, 4, 6, 7, 9, 11], bhairavi: [0, 1, 3, 5, 7, 8, 10], kafi: [0, 2, 3, 5, 7, 9, 10], malkauns: [0, 3, 5, 8, 10],
  penta: [0, 2, 4, 7, 9], minorPenta: [0, 3, 5, 7, 10], blues: [0, 3, 5, 6, 7, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  harmMinor: [0, 2, 3, 5, 7, 8, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], japones: [0, 1, 5, 7, 8], hirajoshi: [0, 2, 3, 7, 8], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
};

export const INSTRUMENTS = { ...BASE_INST_NAMES, ...Object.fromEntries(Object.entries(GEN_INST).map(([k, d]) => [k, d.name])),
  ...Object.fromEntries(Object.entries(SAMPLE_INST).map(([k, d]) => [k, '🎙️ ' + d.name])), ...Object.fromEntries(Object.entries(LOFI_INST).map(([k, d]) => [k, PACKS[packOfInst(k)].prefix + ' ' + d.name])) };
/** Instrumentos com amostras reais (para listas separadas na interface). */
export const REAL_INSTRUMENTS = Object.fromEntries(Object.entries(SAMPLE_INST).map(([k, d]) => [k, d.name]));

export const FX_PRESETS = {
  lofi: { name: 'Lo-fi', lofi: 0.6, space: 0.35, warmth: 0.5, bright: 0.45 },
  meditacao: { name: 'Meditação', lofi: 0, space: 0.85, warmth: 0.25, bright: 0.55 },
  sonho: { name: 'Sonho', lofi: 0.25, space: 0.7, warmth: 0.4, bright: 0.5 },
  limpo: { name: 'Limpo', lofi: 0, space: 0.25, warmth: 0.15, bright: 0.9 },
  neon: { name: 'Neon (anos 80)', lofi: 0, space: 0.6, warmth: 0.2, bright: 0.8 },
  vapor: { name: 'Vaporwave', lofi: 0.35, space: 0.7, warmth: 0.5, bright: 0.4 },
  cinema: { name: 'Cinema (sala grande)', lofi: 0, space: 0.85, warmth: 0.25, bright: 0.65 },
};

// Partes: drums, bass, chords, melody, pad, extra
const P = (on, vol = 0.7, inst) => ({ on, vol, inst });

export const STYLES = {
  lofi: {
    name: 'Lo-fi hip hop', uso: 'estudar / relaxar', bpm: [70, 86], swing: 0.55, swing8: false, scale: 'major', fx: 'lofi', bars: 16,
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']], [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']],
      [[9, 'm9'], [2, 'm9'], [7, '9sus'], [0, 'maj9']], [[5, 'maj9'], [7, '9sus'], [4, 'm7'], [9, 'm9']]],
    drums: 'lofiDusty', bass: 'lofi', comp: 'lofi', humanize: 0.012,
    parts: { drums: P(true, 0.7), bass: P(true, 0.65, 'lfBass'), chords: P(true, 0.7, 'lfRhodes'), melody: P(true, 0.45, 'lfPiano'), pad: P(false, 0.35, 'lfPad'), extra: P(false, 0.3, 'lfKalimba') },
  },
  // v1.31 — pacote Jazz de café e Bossa nova
  jazzCafe: {
    name: 'Jazz de café (piano trio)', uso: 'café / trabalhar', bpm: [92, 118], swing: 0.62, swing8: true, scale: 'dorian', fx: 'limpo', bars: 16, pack: 'jazz',
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [9, '7b9']], [[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, '13']], [[4, 'm7'], [9, '7b9'], [2, 'm9'], [7, '13']], [[5, 'maj9'], [5, 'm6'], [4, 'm7'], [9, '7b9']]],
    drums: 'jazzSwing', bass: 'walk', comp: 'jazz', humanize: 0.012,
    parts: { drums: P(true, 0.55), bass: P(true, 0.75, 'jzBass'), chords: P(true, 0.6, 'jzPiano'), melody: P(true, 0.5, 'jzSax'), pad: P(false, 0.3, 'bsStrings'), extra: P(false, 0.3, 'jzVibra') },
  },
  jazzNoite: {
    name: 'Jazz da noite (balada)', uso: 'relaxar / vinho', bpm: [58, 72], swing: 0.6, swing8: true, scale: 'dorian', fx: 'sonho', bars: 16, pack: 'jazz',
    progs: [[[0, 'maj9'], [9, 'm9'], [2, 'm11'], [7, '13sus']], [[5, 'maj9'], [4, 'm7'], [9, '7b9'], [2, 'm9']], [[0, '69'], [5, '7#11'], [4, 'm7'], [9, '7b9']]],
    drums: 'jazzBrush', bass: 'ballad', comp: 'ballad', humanize: 0.015,
    parts: { drums: P(true, 0.45), bass: P(true, 0.65, 'jzBass'), chords: P(true, 0.6, 'jzPianoSoft'), melody: P(true, 0.45, 'jzTrumpet'), pad: P(true, 0.25, 'bsStrings'), extra: P(false, 0.25, 'jzVibra') },
  },
  bossaNova: {
    name: 'Bossa nova', uso: 'café / tarde tranquila', bpm: [66, 78], swing: 0, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'jazz',
    progs: [[[0, 'maj9'], [2, '9'], [2, 'm9'], [7, '13']], [[0, '69'], [9, 'm9'], [2, 'm9'], [7, '7b9']], [[5, 'maj9'], [5, 'm6'], [0, 'maj9'], [9, '7b9']], [[2, 'm9'], [7, '13'], [0, 'maj9'], [0, '69']]],
    drums: 'bossaNova', bass: 'bossa', comp: 'bossa', humanize: 0.008,
    parts: { drums: P(true, 0.5), bass: P(true, 0.7, 'jzBass'), chords: P(true, 0.65, 'bsViolao'), melody: P(true, 0.45, 'bsFlute'), pad: P(false, 0.25, 'bsStrings'), extra: P(false, 0.25, 'bsVoices') },
  },
  bossaLeve: {
    name: 'Bossa leve (violão e ganzá)', uso: 'manhã / leitura', bpm: [64, 74], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'jazz',
    progs: [[[0, 'maj7'], [9, 'm7'], [2, 'm9'], [7, '9sus']], [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [7, '13']]],
    drums: 'bossaLeve', bass: 'bossa', comp: 'bossa', humanize: 0.008,
    parts: { drums: P(true, 0.42), bass: P(true, 0.6, 'jzBass'), chords: P(true, 0.7, 'bsViolao'), melody: P(true, 0.4, 'jzVibra'), pad: P(false, 0.25, 'bsVoices'), extra: P(false, 0.25, 'bsFlute') },
  },
  sambaCancao: {
    name: 'Samba-canção / MPB lenta', uso: 'saudade / fim de tarde', bpm: [60, 72], swing: 0.15, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, pack: 'jazz',
    progs: [[[0, 'm9'], [5, 'm7'], [10, '7'], [3, 'maj7']], [[8, 'maj7'], [2, 'm7b5'], [7, '7b9'], [0, 'm9']], [[0, 'm6'], [9, 'm7b5'], [2, 'm7b5'], [7, '7b9']]],
    drums: 'sambaCancao', bass: 'bossa', comp: 'bossa', humanize: 0.01,
    parts: { drums: P(true, 0.5), bass: P(true, 0.65, 'jzBass'), chords: P(true, 0.65, 'bsViolao'), melody: P(true, 0.45, 'jzClarinet'), pad: P(true, 0.25, 'bsStrings'), extra: P(false, 0.25, 'bsFlute') },
  },
  latinJazz: {
    name: 'Latin jazz suave', uso: 'jantar / conversa', bpm: [88, 104], swing: 0.1, swing8: false, scale: 'dorian', fx: 'limpo', bars: 16, pack: 'jazz',
    progs: [[[2, 'm9'], [7, '13'], [2, 'm9'], [7, '13']], [[9, 'm9'], [2, '9'], [9, 'm9'], [4, '7b9']], [[0, 'maj9'], [10, '9'], [0, 'maj9'], [10, '9']]],
    drums: 'latinJazz', bass: 'bossa', comp: 'chop', humanize: 0.008,
    parts: { drums: P(true, 0.55), bass: P(true, 0.7, 'jzBassE'), chords: P(true, 0.6, 'jzRhodes'), melody: P(true, 0.5, 'jzTrombone'), pad: P(false, 0.25, 'jzOrgan'), extra: P(false, 0.3, 'jzVibra') },
  },
  // v1.38 — pacote Eletrônica e house
  house: {
    name: 'House clássico (piano e palmas)', uso: 'festa / treino / energia', bpm: [120, 126], swing: 0.08, swing8: false, scale: 'minor', fx: 'limpo', bars: 16, pack: 'eletro',
    progs: [[[0, 'm7'], [8, 'maj7'], [3, 'maj7'], [10, '9sus']], [[0, 'm9'], [5, 'm9'], [0, 'm9'], [5, 'm9']], [[9, 'm7'], [5, 'maj7'], [0, 'M'], [7, 'M']]],
    drums: 'house', bass: 'house', comp: 'stab', humanize: 0.002,
    parts: { drums: P(true, 0.45), bass: P(true, 1, 'elHouseBass'), chords: P(true, 0.55, 'elPianoHouse'), melody: P(false, 0.35, 'elVox'), pad: P(true, 0.25, 'elPad'), extra: P(false, 0.3, 'elOrgan') },
  },
  deepHouse: {
    name: 'Deep house (Rhodes e grave redondo)', uso: 'pôr do sol / dirigir / trabalhar', bpm: [116, 122], swing: 0.1, swing8: false, scale: 'dorian', fx: 'sonho', bars: 16, chordBars: 2, pack: 'eletro',
    progs: [[[0, 'm9'], [5, '9'], [10, 'maj9'], [7, 'm7']], [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']]],
    drums: 'deepHouse', bass: 'house', comp: 'chop', humanize: 0.003,
    parts: { drums: P(true, 0.45), bass: P(true, 0.85, 'elDeepBass'), chords: P(true, 0.55, 'elRhodes'), melody: P(true, 0.9, 'elPluck'), pad: P(true, 0.25, 'elPad'), extra: P(false, 0.3, 'elVox') },
  },
  techHouse: {
    name: 'Tech house (grave rolando)', uso: 'treino / foco com energia', bpm: [124, 128], swing: 0.06, swing8: false, scale: 'minor', fx: 'limpo', bars: 16, chordBars: 4, pack: 'eletro',
    progs: [[[0, 'm7'], [0, 'm7'], [5, 'm7'], [0, 'm7']], [[0, 'm'], [8, 'M'], [0, 'm'], [10, 'M']]],
    drums: 'techHouse', bass: 'rolling', comp: 'stab', humanize: 0.002,
    parts: { drums: P(true, 0.45), bass: P(true, 0.85, 'elHouseBass'), chords: P(true, 0.8, 'elStab'), melody: P(false, 0.3, 'elBell'), pad: P(false, 0.25, 'elPad'), extra: P(true, 0.5, 'elVox') },
  },
  techno: {
    name: 'Techno melódico (hipnótico)', uso: 'foco profundo / programar', bpm: [124, 130], swing: 0, swing8: false, scale: 'minor', fx: 'neon', bars: 16, chordBars: 4, pack: 'eletro',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[0, 'm'], [0, 'm'], [5, 'm'], [7, 'm']]],
    drums: 'techno', bass: 'rolling', comp: 'arp16', humanize: 0.001,
    parts: { drums: P(true, 0.45), bass: P(true, 1, 'elReese'), chords: P(true, 0.7, 'elArp'), melody: P(false, 0.3, 'elLead'), pad: P(true, 0.25, 'elPad'), extra: P(false, 0.3, 'elBell') },
  },
  chillEletro: {
    name: 'Eletrônica chill (downtempo)', uso: 'relaxar / estudar / café', bpm: [96, 108], swing: 0.12, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'eletro',
    progs: [[[0, 'maj9'], [9, 'm9'], [5, 'maj9'], [7, '9sus']], [[5, 'maj7'], [4, 'm7'], [2, 'm9'], [7, '13sus']]],
    drums: 'chillout', bass: 'smooth', comp: 'rnb', humanize: 0.005,
    parts: { drums: P(true, 0.65), bass: P(true, 0.7, 'elDeepBass'), chords: P(true, 0.8, 'elChill'), melody: P(true, 1, 'elPluck'), pad: P(false, 0.25, 'elPad'), extra: P(true, 0.8, 'elBell') },
  },
  dnbLiquid: {
    name: 'Drum & bass liquid', uso: 'foco / correr / estudar acelerado', bpm: [168, 176], swing: 0, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'eletro',
    progs: [[[0, 'm9'], [8, 'maj9'], [3, 'maj7'], [10, '9sus']], [[5, 'm9'], [0, 'm9'], [8, 'maj7'], [7, 'm7']]],
    drums: 'dnb', bass: 'root', comp: 'sustain', humanize: 0.002,
    parts: { drums: P(true, 0.7), bass: P(true, 0.5, 'elReese'), chords: P(true, 0.4, 'elPad'), melody: P(true, 0.4, 'elPianoHouse'), pad: P(false, 0.25, 'elChill'), extra: P(false, 0.3, 'elBell') },
  },
  futureGarage: {
    name: 'Future garage (vozes e chuva)', uso: 'noite / chuva / pensar', bpm: [128, 136], swing: 0.15, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'eletro',
    progs: [[[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, 'm7']], [[0, 'm7'], [3, 'maj7'], [10, 'M'], [8, 'maj7']]],
    drums: 'garage', bass: 'smooth', comp: 'chop', humanize: 0.004,
    parts: { drums: P(true, 0.65), bass: P(true, 0.55, 'elDeepBass'), chords: P(true, 0.45, 'elVox'), melody: P(false, 0.3, 'elPluck'), pad: P(true, 0.9, 'elChill'), extra: P(false, 0.3, 'elBell') },
  },
  progressivo: {
    name: 'House progressivo (arpejo e lead)', uso: 'motivação / viagem', bpm: [120, 126], swing: 0, swing8: false, scale: 'minor', fx: 'neon', bars: 16, pack: 'eletro',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[8, 'M'], [10, 'M'], [0, 'm'], [0, 'm']], [[5, 'm'], [8, 'M'], [10, 'M'], [3, 'M']]],
    drums: 'progressivo', bass: 'house', comp: 'arp16', humanize: 0.001,
    parts: { drums: P(true, 0.5), bass: P(true, 0.75, 'elHouseBass'), chords: P(true, 0.65, 'elArp'), melody: P(true, 0.35, 'elLead'), pad: P(true, 0.25, 'elPad'), extra: P(false, 0.3, 'elPluck') },
  },
  // v1.37 — pacote Rock e indie
  rockClassico: {
    name: 'Rock clássico (guitarra crunch)', uso: 'energia / treino / estrada', bpm: [100, 124], swing: 0, swing8: false, scale: 'mixolydian', fx: 'limpo', bars: 16, pack: 'rock',
    progs: [[[0, 'M'], [10, 'M'], [5, 'M'], [0, 'M']], [[0, 'M'], [5, 'M'], [7, 'M'], [5, 'M']], [[9, 'm'], [7, 'M'], [5, 'M'], [7, 'M']]],
    drums: 'rockBasico', bass: 'rock', comp: 'power', humanize: 0.005,
    parts: { drums: P(true, 0.85), bass: P(true, 0.4, 'rkBass'), chords: P(true, 0.55, 'rkCrunch'), melody: P(true, 0.4, 'rkLead'), pad: P(false, 0.3, 'rkOrgan'), extra: P(false, 0.3, 'rkPiano') },
  },
  rockPesado: {
    name: 'Rock pesado (distorção)', uso: 'treino forte / games', bpm: [110, 132], swing: 0, swing8: false, scale: 'minor', fx: 'limpo', bars: 16, pack: 'rock',
    progs: [[[0, 'm'], [8, 'M'], [10, 'M'], [0, 'm']], [[0, 'm'], [3, 'M'], [10, 'M'], [5, 'm']], [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']]],
    drums: 'rockPesado', bass: 'rock', comp: 'power', humanize: 0.004,
    parts: { drums: P(true, 0.7), bass: P(true, 0.4, 'rkBassDrive'), chords: P(true, 0.55, 'rkDist'), melody: P(false, 0.35, 'rkLead'), pad: P(false, 0.3, 'rkStrings'), extra: P(false, 0.3, 'rkOrgan') },
  },
  indieRock: {
    name: 'Indie rock (guitarra brilhante)', uso: 'estudar / caminhar / vlog', bpm: [104, 124], swing: 0, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'rock',
    progs: [[[0, 'M'], [4, 'm'], [9, 'm'], [5, 'M']], [[5, 'M'], [0, 'M'], [7, 'M'], [9, 'm']], [[0, 'add9'], [7, 'M'], [9, 'm7'], [5, 'maj7']]],
    drums: 'indie', bass: 'rock', comp: 'jangle', humanize: 0.005,
    parts: { drums: P(true, 0.65), bass: P(true, 0.4, 'rkBass'), chords: P(true, 0.6, 'rkJangle'), melody: P(true, 0.4, 'rkClean'), pad: P(false, 0.3, 'rkSynth'), extra: P(true, 1, 'rkGlock') },
  },
  indieDanca: {
    name: 'Indie dançante', uso: 'festa / vlog animado', bpm: [112, 126], swing: 0, swing8: false, scale: 'dorian', fx: 'limpo', bars: 16, pack: 'rock',
    progs: [[[0, 'm7'], [5, '9'], [0, 'm7'], [5, '9']], [[0, 'm'], [10, 'M'], [8, 'M'], [10, 'M']]],
    drums: 'indieDanca', bass: 'pulse', comp: 'chop', humanize: 0.004,
    parts: { drums: P(true, 0.65), bass: P(true, 0.45, 'rkBass'), chords: P(true, 0.55, 'rkClean'), melody: P(true, 0.6, 'rkSynth'), pad: P(false, 0.3, 'rkStrings'), extra: P(false, 0.3, 'rkGlock') },
  },
  baladaRock: {
    name: 'Balada rock (violão e piano)', uso: 'emoção / fim de tarde', bpm: [66, 80], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'rock',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'sus4']]],
    drums: 'baladaRock', bass: 'ballad', comp: 'strum', humanize: 0.006,
    parts: { drums: P(true, 0.85), bass: P(true, 0.6, 'rkBass'), chords: P(true, 0.6, 'rkAcoustic'), melody: P(true, 0.4, 'rkPiano'), pad: P(true, 0.2, 'rkStrings'), extra: P(false, 0.3, 'rkLead') },
  },
  postRock: {
    name: 'Post-rock (guitarras e espaço)', uso: 'foco / contemplar / timelapse', bpm: [70, 86], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, chordBars: 2, pack: 'rock',
    progs: [[[0, 'add9'], [9, 'm7'], [5, 'maj7'], [7, 'sus4']], [[5, 'maj9'], [0, 'add9'], [9, 'm9'], [7, 'sus2']]],
    drums: 'meioTempo', bass: 'root', comp: 'jangle', humanize: 0.006,
    parts: { drums: P(true, 0.85), bass: P(true, 0.7, 'rkBass'), chords: P(true, 0.75, 'rkTrem'), melody: P(true, 0.55, 'rkLead'), pad: P(true, 0.25, 'rkStrings'), extra: P(true, 1, 'rkGlock') },
  },
  // v1.37 — pacote Piano solo e clássico
  pianoSolo: {
    name: 'Piano solo (concerto)', uso: 'estudar / ler / relaxar', bpm: [62, 76], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'classico',
    progs: [[[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], [[0, 'maj7'], [4, 'm7'], [9, 'm7'], [2, 'm7']], [[5, 'M'], [7, 'M'], [4, 'm'], [9, 'm']]],
    drums: null, bass: null, comp: 'nocturne', humanize: 0.012,
    parts: { drums: P(false, 0.3), bass: P(false, 0.5), chords: P(true, 0.6, 'clGrand'), melody: P(true, 0.85, 'clGrand'), pad: P(false, 0.25, 'clQuarteto'), extra: P(false, 0.25, 'clCelesta') },
  },
  pianoNoturno: {
    name: 'Noturno (piano melancólico)', uso: 'noite / saudade / dormir', bpm: [56, 68], swing: 0, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, pack: 'classico',
    progs: [[[0, 'm'], [8, 'M'], [5, 'm'], [7, 'M']], [[0, 'm'], [5, 'm'], [10, 'M'], [3, 'M']], [[0, 'm'], [7, '7'], [8, 'M'], [2, 'm7b5']]],
    drums: null, bass: null, comp: 'nocturne', humanize: 0.015,
    parts: { drums: P(false, 0.3), bass: P(false, 0.5), chords: P(true, 0.6, 'clIntimo'), melody: P(true, 0.8, 'clIntimo'), pad: P(false, 0.25, 'clQuarteto'), extra: P(false, 0.25, 'clCelesta') },
  },
  pianoMinimal: {
    name: 'Piano minimalista (neoclássico)', uso: 'foco profundo / trabalho', bpm: [64, 80], swing: 0, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'classico',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'm']]],
    drums: null, bass: 'drone', comp: 'minimal', humanize: 0.008,
    parts: { drums: P(false, 0.3), bass: P(true, 0.35, 'clCello'), chords: P(true, 0.6, 'clIntimo'), melody: P(false, 0.4, 'clGrand'), pad: P(true, 0.18, 'clQuarteto'), extra: P(false, 0.25, 'clCelesta') },
  },
  barroco: {
    name: 'Barroco (cravo e cordas)', uso: 'estudo / elegância', bpm: [76, 92], swing: 0, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'classico',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [4, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M']], [[0, 'M'], [5, 'M'], [7, '7'], [0, 'M']]],
    drums: null, bass: 'walk', comp: 'alberti', humanize: 0.006,
    parts: { drums: P(false, 0.3), bass: P(true, 0.55, 'clCello'), chords: P(true, 0.6, 'clCravo'), melody: P(true, 0.45, 'clViolino'), pad: P(false, 0.25, 'clQuarteto'), extra: P(false, 0.3, 'clFlauta') },
  },
  quarteto: {
    name: 'Quarteto de cordas', uso: 'jantar / leitura / casamento', bpm: [60, 72], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'classico',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[0, 'M'], [5, 'M'], [2, 'm'], [7, 'M']], [[9, 'm'], [5, 'M'], [7, 'M'], [0, 'M']]],
    drums: null, bass: 'root', comp: 'ballad', humanize: 0.01,
    parts: { drums: P(false, 0.3), bass: P(true, 0.5, 'clCello'), chords: P(true, 0.3, 'clQuarteto'), melody: P(true, 0.45, 'clViolino'), pad: P(false, 0.25, 'clHarpa'), extra: P(false, 0.3, 'clPizz') },
  },
  valsaPiano: {
    name: 'Piano romântico (arpejos)', uso: 'casamento / romance', bpm: [66, 80], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'classico',
    progs: [[[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M']], [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, '7']]],
    drums: null, bass: null, comp: 'arpeggio', humanize: 0.012,
    parts: { drums: P(false, 0.3), bass: P(false, 0.5), chords: P(true, 0.6, 'clBrilho'), melody: P(true, 0.85, 'clBrilho'), pad: P(true, 0.14, 'clQuarteto'), extra: P(false, 0.25, 'clHarpa') },
  },
  // v1.36 — pacote Samba, MPB e forró
  sambaRaiz: {
    name: 'Samba de roda (raiz)', uso: 'alegria / almoço de domingo', bpm: [92, 104], swing: 0.12, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'brasil',
    progs: [[[0, 'M'], [9, '7'], [2, 'm7'], [7, '7']], [[0, '6'], [4, '7'], [9, 'm7'], [2, '7'], ], [[2, 'm7'], [7, '7'], [0, 'maj7'], [9, '7b9']]],
    drums: 'sambaRaiz', bass: 'samba', comp: 'samba', humanize: 0.007,
    parts: { drums: P(true, 0.7), bass: P(true, 0.85, 'brViolao7'), chords: P(true, 0.5, 'brCavaco'), melody: P(true, 0.45, 'brFlauta'), pad: P(false, 0.25, 'brCordas'), extra: P(false, 0.3, 'brClarinete') },
  },
  pagode: {
    name: 'Pagode (roda de fundo de quintal)', uso: 'encontro / churrasco', bpm: [88, 100], swing: 0.12, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'brasil',
    progs: [[[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, '7']], [[5, 'maj7'], [4, 'm7'], [9, '7'], [2, 'm7']], [[0, '6'], [10, '7'], [9, 'm7'], [7, '13']]],
    drums: 'pagode', bass: 'samba', comp: 'samba', humanize: 0.007,
    parts: { drums: P(true, 0.7), bass: P(true, 0.55, 'brBaixo'), chords: P(true, 0.5, 'brCavaco'), melody: P(true, 0.4, 'brRhodes'), pad: P(false, 0.25, 'brVozes'), extra: P(true, 0.9, 'brViolao7') },
  },
  mpb: {
    name: 'MPB acústica (violão e voz)', uso: 'fim de tarde / estudar leve', bpm: [72, 88], swing: 0.06, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'brasil',
    progs: [[[0, 'maj9'], [4, 'm7'], [9, 'm7'], [5, 'maj7']], [[5, 'maj7'], [7, '9sus'], [0, 'maj7'], [9, 'm9']], [[2, 'm9'], [7, '13'], [4, 'm7'], [9, '7b9']]],
    drums: 'mpbLeve', bass: 'ballad', comp: 'fingerpick', humanize: 0.009,
    parts: { drums: P(true, 0.75), bass: P(true, 0.6, 'brBaixo'), chords: P(true, 0.7, 'brViolao'), melody: P(true, 0.4, 'brPiano'), pad: P(true, 0.2, 'brCordas'), extra: P(false, 0.25, 'brVozes') },
  },
  forro: {
    name: 'Forró pé-de-serra (baião)', uso: 'festa junina / alegria', bpm: [100, 116], swing: 0.06, swing8: false, scale: 'mixolydian', fx: 'limpo', bars: 16, pack: 'brasil',
    progs: [[[0, 'M'], [10, 'M'], [0, 'M'], [7, '7']], [[0, '7'], [5, 'M'], [10, 'M'], [0, 'M']], [[9, 'm'], [2, 'm'], [7, '7'], [0, 'M']]],
    drums: 'baiao', bass: 'baiao', comp: 'baiao', humanize: 0.006,
    parts: { drums: P(true, 0.7), bass: P(true, 0.7, 'brBaixo'), chords: P(true, 1, 'brSanfona'), melody: P(true, 0.65, 'brSanfona'), pad: P(false, 0.25, 'brCordas'), extra: P(false, 0.3, 'brViolao') },
  },
  xote: {
    name: 'Xote (forró lento e romântico)', uso: 'dançar junto / saudade', bpm: [76, 88], swing: 0.1, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'brasil',
    progs: [[[0, 'M'], [9, 'm'], [5, 'M'], [7, '7']], [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M']]],
    drums: 'xote', bass: 'baiao', comp: 'baiao', humanize: 0.008,
    parts: { drums: P(true, 0.65), bass: P(true, 0.65, 'brBaixo'), chords: P(true, 0.9, 'brSanfona'), melody: P(true, 0.4, 'brFlauta'), pad: P(false, 0.25, 'brCordas'), extra: P(true, 0.9, 'brViolao') },
  },
  // v1.36 — pacote Gospel e louvor
  louvor: {
    name: 'Louvor (banda de igreja)', uso: 'culto / gratidão', bpm: [70, 82], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'gospel',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[5, 'M'], [0, 'M'], [7, 'M'], [9, 'm']], [[0, 'add9'], [5, 'add9'], [9, 'm7'], [7, 'sus4']]],
    drums: 'worship', bass: 'pump8', comp: 'strum', humanize: 0.005,
    parts: { drums: P(true, 0.6), bass: P(true, 0.6, 'gsBass'), chords: P(true, 0.55, 'gsGuitar'), melody: P(true, 0.4, 'gsPiano'), pad: P(true, 0.33, 'gsPad'), extra: P(false, 0.3, 'gsEGuitar') },
  },
  adoracao: {
    name: 'Adoração (piano e pad)', uso: 'oração / intimidade / devocional', bpm: [60, 70], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, chordBars: 2, pack: 'gospel',
    progs: [[[0, 'add9'], [7, 'sus4'], [9, 'm7'], [5, 'maj7']], [[5, 'maj9'], [0, 'add9'], [7, 'sus4'], [9, 'm9']]],
    drums: 'worshipLento', bass: 'root', comp: 'arpeggio', humanize: 0.008,
    parts: { drums: P(false, 0.4), bass: P(true, 0.7, 'gsBass'), chords: P(true, 0.85, 'gsPianoAmb'), melody: P(true, 0.3, 'gsShimmer'), pad: P(true, 0.3, 'gsPad'), extra: P(false, 0.25, 'gsChoirPad') },
  },
  gospelAnimado: {
    name: 'Gospel animado (coral e órgão)', uso: 'celebração / alegria', bpm: [96, 112], swing: 0.45, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'gospel',
    progs: [[[0, 'M'], [5, '9'], [0, 'M'], [7, '7']], [[0, 'maj7'], [9, '7'], [2, 'm7'], [7, '13']], [[5, 'M'], [6, 'dim7'], [0, 'M'], [7, '7']]],
    drums: 'gospelShuffle', bass: 'walk', comp: 'chop', humanize: 0.006,
    parts: { drums: P(true, 0.6), bass: P(true, 0.6, 'gsBass'), chords: P(true, 0.8, 'gsOrgan'), melody: P(true, 0.55, 'gsRhodes'), pad: P(true, 0.9, 'gsChoir'), extra: P(false, 0.3, 'gsPiano') },
  },
  louvorAcustico: {
    name: 'Louvor acústico (violão e voz)', uso: 'manhã / reflexão', bpm: [72, 84], swing: 0, swing8: false, scale: 'major', fx: 'sonho', bars: 16, pack: 'gospel',
    progs: [[[0, 'add9'], [9, 'm7'], [5, 'add9'], [7, 'sus4']], [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M']]],
    drums: 'louvorAcustico', bass: 'ballad', comp: 'fingerpick', humanize: 0.008,
    parts: { drums: P(true, 0.65), bass: P(true, 0.8, 'gsBass'), chords: P(true, 0.65, 'gsGuitar'), melody: P(true, 0.35, 'gsPianoAmb'), pad: P(true, 0.2, 'gsStrings'), extra: P(false, 0.25, 'gsChoirPad') },
  },
  // v1.35 — pacote Reggae e afrobeat
  reggaeRoots: {
    name: 'Reggae roots (one drop)', uso: 'relaxar / tarde de sol', bpm: [68, 80], swing: 0.18, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'reggae',
    progs: [[[0, 'M'], [5, 'M'], [0, 'M'], [7, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[0, 'M'], [10, 'M'], [5, 'M'], [0, 'M']]],
    drums: 'oneDrop', bass: 'reggae', comp: 'skank', humanize: 0.008,
    parts: { drums: P(true, 0.9), bass: P(true, 0.75, 'rgBass'), chords: P(true, 0.75, 'rgSkank'), melody: P(true, 0.4, 'rgMelodica'), pad: P(false, 0.3, 'afPad'), extra: P(true, 0.7, 'rgOrgan') },
  },
  dub: {
    name: 'Dub (grave e espaço)', uso: 'relaxar / meditar com balanço', bpm: [64, 76], swing: 0.15, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'reggae',
    progs: [[[0, 'm'], [0, 'm'], [10, 'M'], [10, 'M']], [[0, 'm7'], [5, 'm7'], [0, 'm7'], [7, 'm7']]],
    drums: 'dubLento', bass: 'reggae', comp: 'skank', humanize: 0.008,
    parts: { drums: P(true, 0.85), bass: P(true, 0.55, 'rgSub'), chords: P(true, 0.8, 'rgOrgan'), melody: P(true, 0.35, 'rgMelodica'), pad: P(false, 0.3, 'afPad'), extra: P(false, 0.3, 'rgSkank') },
  },
  steppers: {
    name: 'Reggae steppers', uso: 'caminhar / energia leve', bpm: [72, 84], swing: 0.1, swing8: false, scale: 'minor', fx: 'limpo', bars: 16, pack: 'reggae',
    progs: [[[0, 'm'], [8, 'M'], [10, 'M'], [0, 'm']], [[0, 'm'], [5, 'm'], [10, 'M'], [7, 'm']]],
    drums: 'steppers', bass: 'reggae', comp: 'skank', humanize: 0.006,
    parts: { drums: P(true, 0.6), bass: P(true, 0.75, 'rgBass'), chords: P(true, 0.55, 'rgSkank'), melody: P(true, 0.4, 'rgHorns'), pad: P(false, 0.3, 'afPad'), extra: P(true, 0.6, 'rgOrgan') },
  },
  afrobeat: {
    name: 'Afrobeat (anos 70)', uso: 'energia / dançar / cozinhar', bpm: [100, 116], swing: 0.12, swing8: false, scale: 'dorian', fx: 'limpo', bars: 16, chordBars: 2, pack: 'reggae',
    progs: [[[0, 'm7'], [0, 'm7'], [5, '9'], [5, '9']], [[0, 'm7'], [10, 'M'], [0, 'm7'], [5, '7']]],
    drums: 'afrobeat', bass: 'afro', comp: 'afroGtr', humanize: 0.006,
    parts: { drums: P(true, 0.6), bass: P(true, 0.7, 'afBass'), chords: P(true, 0.75, 'afGuitar'), melody: P(true, 0.45, 'afSax'), pad: P(false, 0.3, 'rgOrgan'), extra: P(false, 0.3, 'afTrumpet') },
  },
  afrobeats: {
    name: 'Afrobeats moderno (afro pop)', uso: 'verão / dançar leve', bpm: [98, 110], swing: 0.08, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, pack: 'reggae',
    progs: [[[0, 'm7'], [8, 'maj7'], [3, 'maj7'], [10, 'M']], [[5, 'm7'], [0, 'm7'], [8, 'maj7'], [7, 'm7']]],
    drums: 'afroPop', bass: 'afro', comp: 'rnb', humanize: 0.005,
    parts: { drums: P(true, 0.65), bass: P(true, 0.5, 'tp808'), chords: P(true, 0.5, 'afPad'), melody: P(true, 0.45, 'afGuitar'), pad: P(false, 0.3, 'rbRhodes'), extra: P(true, 0.8, 'afKalimba') },
  },
  amapiano: {
    name: 'Amapiano (log drum e piano)', uso: 'festa calma / pôr do sol', bpm: [108, 116], swing: 0.06, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'reggae',
    progs: [[[0, 'm9'], [5, 'm9'], [8, 'maj7'], [7, 'm7']], [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']]],
    drums: 'amapiano', bass: 'logdrum', comp: 'chop', humanize: 0.004,
    parts: { drums: P(true, 0.6), bass: P(true, 0.7, 'afLog'), chords: P(true, 0.55, 'rgPiano'), melody: P(false, 0.35, 'rbLead'), pad: P(true, 0.7, 'afPad'), extra: P(false, 0.3, 'afKalimba') },
  },
  highlife: {
    name: 'Highlife (violão alegre)', uso: 'alegria / manhã', bpm: [104, 120], swing: 0.1, swing8: false, scale: 'major', fx: 'limpo', bars: 16, pack: 'reggae',
    progs: [[[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']], [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']]],
    drums: 'highlife', bass: 'afro', comp: 'afroGtr', humanize: 0.006,
    parts: { drums: P(true, 1), bass: P(true, 0.65, 'afBass'), chords: P(true, 0.55, 'afHighlife'), melody: P(true, 0.45, 'afBalafon'), pad: P(false, 0.3, 'afPad'), extra: P(true, 0.8, 'afKora') },
  },
  // v1.33 — pacote Ambiente e cinematográfico
  cineEpico: {
    name: 'Épico (tambores e cordas)', uso: 'treino / motivação / trailer', bpm: [70, 86], swing: 0, swing8: false, scale: 'minor', fx: 'cinema', bars: 16, chordBars: 2, pack: 'cine',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'M']], [[0, 'm'], [10, 'M'], [8, 'M'], [10, 'M']]],
    drums: 'epico', bass: 'root', comp: 'sustain', humanize: 0.004,
    parts: { drums: P(true, 0.7), bass: P(true, 0.6, 'cnCello'), chords: P(true, 0.6, 'cnStrings'), melody: P(true, 0.5, 'cnHorn'), pad: P(true, 0.8, 'cnChoir'), extra: P(false, 0.3, 'cnBrass') },
  },
  cineEmocao: {
    name: 'Emocionante (piano e cordas)', uso: 'vídeos emotivos / reflexão', bpm: [62, 76], swing: 0, swing8: false, scale: 'major', fx: 'cinema', bars: 16, chordBars: 2, pack: 'cine',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[5, 'maj7'], [7, 'M'], [4, 'm'], [9, 'm']]],
    drums: 'coracao', bass: 'drone', comp: 'arpeggio', humanize: 0.008,
    parts: { drums: P(false, 0.4), bass: P(true, 0.5, 'cnCello'), chords: P(true, 0.6, 'cnPiano'), melody: P(true, 0.6, 'cnStrings'), pad: P(true, 0.35, 'cnBowPad'), extra: P(false, 0.3, 'cnGlock') },
  },
  cineTensao: {
    name: 'Suspense / tensão', uso: 'mistério / documentário', bpm: [80, 96], swing: 0, swing8: false, scale: 'harmMinor', fx: 'cinema', bars: 16, chordBars: 4, pack: 'cine',
    progs: [[[0, 'm'], [0, 'm'], [1, 'M'], [0, 'm']], [[0, 'm'], [8, 'M'], [0, 'm'], [7, 'sus4']]],
    drums: 'tensao', bass: 'pulse', comp: 'sustain', humanize: 0.002,
    parts: { drums: P(true, 0.55), bass: P(true, 0.9, 'cnPulse'), chords: P(true, 0.3, 'cnDrone'), melody: P(true, 0.7, 'cnBell'), pad: P(true, 0.2, 'cnSub'), extra: P(false, 0.3, 'cnStringsSoft') },
  },
  ambEspacial: {
    name: 'Ambiente espacial (texturas)', uso: 'dormir / meditar / espaço', bpm: [54, 66], swing: 0, swing8: false, scale: 'lydian', fx: 'cinema', bars: 16, chordBars: 4, pack: 'cine',
    progs: [[[0, 'maj9'], [2, 'add9'], [0, 'maj9'], [7, 'sus2']], [[0, 'sus2'], [5, 'maj7'], [0, 'sus2'], [9, 'm9']]],
    drums: null, bass: 'drone', comp: 'sustain', humanize: 0.01,
    parts: { drums: P(false, 0.3), bass: P(true, 0.4, 'cnSub'), chords: P(true, 0.35, 'cnShimmer'), melody: P(true, 0.45, 'cnVibBow'), pad: P(true, 0.25, 'cnDrone'), extra: P(true, 0.7, 'cnBell') },
  },
  cineMagia: {
    name: 'Mágico / fantasia', uso: 'histórias / infantil / sonhos', bpm: [66, 80], swing: 0, swing8: false, scale: 'lydian', fx: 'cinema', bars: 16, chordBars: 2, pack: 'cine',
    progs: [[[0, 'M'], [2, 'M'], [0, 'M'], [7, 'M']], [[0, 'maj7'], [2, 'M'], [9, 'm'], [7, 'sus4']]],
    drums: 'magico', bass: 'drone', comp: 'arpeggio', humanize: 0.006,
    parts: { drums: P(true, 1), bass: P(true, 0.4, 'cnCello'), chords: P(true, 0.55, 'cnHarp'), melody: P(true, 0.8, 'cnGlock'), pad: P(true, 0.6, 'cnChoirPad'), extra: P(false, 0.3, 'cnStringsSoft') },
  },
  // v1.32 — pacote Trap e R&B
  trapSombrio: {
    name: 'Trap sombrio (808 e rolos)', uso: 'treino / foco intenso', bpm: [132, 148], swing: 0, swing8: false, scale: 'harmMinor', fx: 'limpo', bars: 16, chordBars: 2, pack: 'trap',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [7, 'M']], [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'M']], [[0, 'm'], [1, 'M'], [0, 'm'], [7, '7']]],
    drums: 'trapDark', bass: 'trap808', comp: 'rap', humanize: 0.002,
    parts: { drums: P(true, 0.72), bass: P(true, 0.6, 'tp808D'), chords: P(true, 0.7, 'tpPad'), melody: P(true, 0.8, 'tpBell'), pad: P(false, 0.3, 'tpChoir'), extra: P(false, 0.3, 'tpPizz') },
  },
  trapChill: {
    name: 'Trap tranquilo (chill trap)', uso: 'relaxar / estudar com batida', bpm: [124, 140], swing: 0, swing8: false, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2, pack: 'trap',
    progs: [[[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, '9sus']], [[5, 'm9'], [3, 'maj7'], [0, 'm9'], [7, 'm7']]],
    drums: 'trapChill', bass: 'trap808', comp: 'rnb', humanize: 0.004,
    parts: { drums: P(true, 0.75), bass: P(true, 0.55, 'tp808'), chords: P(true, 0.9, 'tpPluck'), melody: P(true, 0.7, 'tpFlute'), pad: P(true, 0.3, 'rbPad'), extra: P(false, 0.3, 'tpBell') },
  },
  rnbLento: {
    name: 'R&B lento (noite)', uso: 'romântico / relaxar', bpm: [62, 74], swing: 0.3, swing8: false, scale: 'dorian', fx: 'sonho', bars: 16, pack: 'trap',
    progs: [[[0, 'm9'], [5, '9'], [10, 'maj7'], [3, 'maj7']], [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, 'm9']], [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [7, '9sus']]],
    drums: 'rnbSlow', bass: 'smooth', comp: 'rnb', humanize: 0.01,
    parts: { drums: P(true, 0.55), bass: P(true, 0.7, 'rbBass'), chords: P(true, 0.65, 'rbRhodes'), melody: P(true, 0.6, 'rbLead'), pad: P(true, 0.3, 'rbPad'), extra: P(false, 0.3, 'rbGuitar') },
  },
  neoSoul: {
    name: 'Neo soul (bateria solta)', uso: 'café / cozinhar / conversa', bpm: [76, 90], swing: 0.45, swing8: false, scale: 'dorian', fx: 'lofi', bars: 16, pack: 'trap',
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [9, '7b9']], [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, '69']]],
    drums: 'neoSoul', bass: 'lofi', comp: 'chop', humanize: 0.014,
    parts: { drums: P(true, 0.6), bass: P(true, 0.7, 'rbBass'), chords: P(true, 0.65, 'rbRhodes'), melody: P(true, 0.7, 'rbGuitar'), pad: P(false, 0.3, 'rbPad'), extra: P(false, 0.3, 'jzVibra') },
  },
  // v1.32 — pacote Synthwave (anos 80)
  synthwave: {
    name: 'Synthwave (anos 80)', uso: 'dirigir à noite / foco', bpm: [96, 116], swing: 0, swing8: false, scale: 'minor', fx: 'neon', bars: 16, chordBars: 2, pack: 'synth',
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[0, 'm'], [10, 'M'], [8, 'M'], [10, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']]],
    drums: 'sw80', bass: 'pump', comp: 'sustain', humanize: 0.002,
    parts: { drums: P(true, 0.65), bass: P(true, 0.65, 'swBass'), chords: P(true, 0.5, 'swPad'), melody: P(true, 0.6, 'swLead'), pad: P(false, 0.3, 'swChoir'), extra: P(true, 1, 'swArp') },
  },
  synthNoite: {
    name: 'Noite neon (synthwave calmo)', uso: 'relaxar / estudar à noite', bpm: [82, 96], swing: 0, swing8: false, scale: 'minor', fx: 'neon', bars: 16, chordBars: 2, pack: 'synth',
    progs: [[[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, '9sus']], [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']]],
    drums: 'swLento', bass: 'pulse', comp: 'arp16', humanize: 0.002,
    parts: { drums: P(true, 0.7), bass: P(true, 0.6, 'swBass'), chords: P(true, 1, 'swArp'), melody: P(true, 0.4, 'swEP'), pad: P(true, 0.35, 'swPad'), extra: P(false, 0.3, 'swBell') },
  },
  synthPop: {
    name: 'Synth-pop anos 80 (animado)', uso: 'energia / exercício', bpm: [112, 126], swing: 0, swing8: false, scale: 'major', fx: 'neon', bars: 16, pack: 'synth',
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']]],
    drums: 'synthPop', bass: 'pump', comp: 'stab', humanize: 0.002,
    parts: { drums: P(true, 0.5), bass: P(true, 0.65, 'swBass'), chords: P(true, 0.7, 'swBrass'), melody: P(true, 0.65, 'swLead'), pad: P(true, 0.25, 'swStrings'), extra: P(false, 0.3, 'swBell') },
  },
  vaporwave: {
    name: 'Vaporwave (lento e sonhador)', uso: 'relaxar / nostalgia', bpm: [62, 76], swing: 0, swing8: false, scale: 'major', fx: 'vapor', bars: 16, chordBars: 2, pack: 'synth',
    progs: [[[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']], [[0, 'maj7'], [9, 'm9'], [5, 'maj7'], [7, '9sus']]],
    drums: 'vapor', bass: 'smooth', comp: 'lofi', humanize: 0.006,
    parts: { drums: P(true, 0.5), bass: P(true, 0.6, 'swBass'), chords: P(true, 0.65, 'swVapor'), melody: P(true, 0.35, 'lfSax'), pad: P(true, 0.4, 'swPad'), extra: P(false, 0.3, 'swBell') },
  },
  // v1.30 — pacote Lo-fi hip hop
  boombapLofi: {
    name: 'Boom bap lo-fi (anos 90)', uso: 'estudar / cabeça balançando', bpm: [84, 94], swing: 0.5, swing8: false, scale: 'minor', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[0, 'm9'], [5, 'm7'], [8, 'maj7'], [7, '7']], [[0, 'm7'], [10, '7'], [8, 'maj7'], [7, '7b9']], [[5, 'm9'], [0, 'm7'], [5, 'm9'], [7, '9sus']]],
    drums: 'boombap90', bass: 'lofi', comp: 'chop', humanize: 0.01,
    parts: { drums: P(true, 0.78), bass: P(true, 0.7, 'lfBassE'), chords: P(true, 0.65, 'lfPiano'), melody: P(true, 0.4, 'lfSax'), pad: P(false, 0.35, 'lfStrings'), extra: P(false, 0.3, 'lfVibra') },
  },
  chillhop: {
    name: 'Chillhop (leve e ensolarado)', uso: 'trabalhar / manhã', bpm: [86, 96], swing: 0.45, swing8: false, scale: 'major', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[0, 'maj9'], [9, 'm9'], [2, 'm9'], [7, '13']], [[5, 'maj9'], [4, 'm7'], [9, 'm9'], [2, 'm9']], [[0, 'maj7'], [4, 'm7'], [5, 'maj9'], [7, '9sus']]],
    drums: 'chillhop', bass: 'lofi', comp: 'fingerpick', humanize: 0.01,
    parts: { drums: P(true, 0.7), bass: P(true, 0.65, 'lfBass'), chords: P(true, 0.6, 'lfGuitar'), melody: P(true, 0.45, 'lfVibra'), pad: P(false, 0.3, 'lfPad'), extra: P(true, 0.25, 'lfKalimba') },
  },
  jazzhop: {
    name: 'Jazzhop (jazz + batida lo-fi)', uso: 'café / leitura', bpm: [78, 90], swing: 0.6, swing8: false, scale: 'dorian', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [9, '7b9']], [[0, 'maj9'], [9, 'm9'], [2, 'm11'], [7, '13sus']], [[4, 'm7'], [9, '7'], [2, 'm9'], [7, '13']]],
    drums: 'jazzhop', bass: 'walk', comp: 'jazz', humanize: 0.014,
    parts: { drums: P(true, 0.65), bass: P(true, 0.72, 'lfBass'), chords: P(true, 0.65, 'lfRhodes'), melody: P(true, 0.45, 'lfTrumpet'), pad: P(false, 0.3, 'lfStrings'), extra: P(false, 0.3, 'lfVibra') },
  },
  lofiTriste: {
    name: 'Lo-fi melancólico (chuva na janela)', uso: 'relaxar / pensar na vida', bpm: [66, 76], swing: 0.5, swing8: false, scale: 'minor', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, '9sus']], [[9, 'm7'], [5, 'maj7'], [0, 'maj7'], [7, '9sus']], [[0, 'm7'], [5, 'm9'], [10, '7'], [3, 'maj9']]],
    drums: 'lofiLazy', bass: 'lofi', comp: 'lofi', humanize: 0.014,
    parts: { drums: P(true, 0.62), bass: P(true, 0.6, 'lfBass'), chords: P(true, 0.7, 'lfPianoFelt'), melody: P(true, 0.42, 'lfGuitar'), pad: P(true, 0.3, 'lfPad'), extra: P(false, 0.25, 'lfMusicBox') },
  },
  lofiSono: {
    name: 'Lo-fi para dormir (batida bem leve)', uso: 'dormir / desacelerar', bpm: [60, 70], swing: 0.45, swing8: false, scale: 'major', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[0, 'maj9'], [5, 'maj9'], [9, 'm9'], [5, 'maj7']], [[5, 'maj9'], [0, 'maj9'], [7, '9sus'], [0, 'add9']]],
    drums: 'lofiLeve', bass: 'root', comp: 'sustain', humanize: 0.012,
    parts: { drums: P(true, 0.45), bass: P(true, 0.5, 'lfSub'), chords: P(true, 0.6, 'lfPianoFelt'), melody: P(true, 0.35, 'lfMusicBox'), pad: P(true, 0.35, 'lfSynthPad'), extra: P(false, 0.2, 'lfHarp') },
  },
  lofi808: {
    name: 'Lo-fi moderno (808 e palmas)', uso: 'treinar / dirigir à noite', bpm: [74, 86], swing: 0.4, swing8: false, scale: 'minor', fx: 'lofi', bars: 16, pack: 'lofi',
    progs: [[[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, '7b9']], [[0, 'm7'], [3, 'maj7'], [8, 'maj7'], [10, '9sus']]],
    drums: 'lofi808', bass: '808', comp: 'rnb', humanize: 0.008,
    parts: { drums: P(true, 0.72), bass: P(true, 0.7, 'lfSub'), chords: P(true, 0.6, 'lfRhodesSynth'), melody: P(true, 0.42, 'lfLead'), pad: P(false, 0.3, 'lfSynthPad'), extra: P(false, 0.25, 'lfChoir') },
  },
  jazz: {
    name: 'Jazz suave', uso: 'café / concentração', bpm: [84, 112], swing: 0.6, swing8: true, scale: 'dorian', fx: 'limpo', bars: 16,
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [0, '6']], [[0, 'maj9'], [9, '7b9'], [2, 'm9'], [7, '13']], [[4, 'm7'], [9, '7'], [2, 'm9'], [7, '13']]],
    drums: 'jazz', bass: 'walk', comp: 'jazz',
    parts: { drums: P(true, 0.55), bass: P(true, 0.75), chords: P(true, 0.65, 'epiano'), melody: P(true, 0.5, 'piano'), pad: P(false, 0.3, 'pad'), extra: P(false, 0.3, 'sinos') },
  },
  blues: {
    name: 'Blues', uso: 'relaxar', bpm: [66, 88], swing: 0.66, swing8: true, scale: 'blues', fx: 'sonho', bars: 12, fixedBars: [12, 24],
    progs: [[[0, '7'], [0, '7'], [0, '7'], [0, '7'], [5, '9'], [5, '9'], [0, '7'], [0, '7'], [7, '9'], [5, '9'], [0, '7'], [7, '7']]],
    drums: 'shuffle', bass: 'walk', comp: 'blues',
    parts: { drums: P(true, 0.55), bass: P(true, 0.7), chords: P(true, 0.6, 'guitarra'), melody: P(true, 0.55, 'guitarra'), pad: P(false, 0.35, 'orgao'), extra: P(false, 0.3, 'sinos') },
  },
  piano: {
    name: 'Piano instrumental', uso: 'dormir / relaxar', bpm: [60, 76], swing: 0, scale: 'major', fx: 'sonho', bars: 16,
    progs: [[[0, 'add9'], [7, 'M'], [9, 'm7'], [5, 'maj7']], [[9, 'm'], [5, 'maj7'], [0, 'add9'], [7, 'sus4']], [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [7, 'sus2']]],
    drums: null, bass: null, comp: 'arpeggio',
    parts: { drums: P(false, 0.4), bass: P(false, 0.5), chords: P(true, 0.6, 'piano'), melody: P(true, 0.6, 'piano'), pad: P(false, 0.3, 'pad'), extra: P(false, 0.25, 'sinos') },
  },
  ambiente: {
    name: 'Ambiente', uso: 'relaxar / natureza', bpm: [60, 70], swing: 0, scale: 'lydian', fx: 'sonho', bars: 16, chordBars: 2,
    progs: [[[0, 'maj9'], [5, 'maj9']], [[0, 'add9'], [9, 'm9'], [5, 'maj9'], [7, 'sus2']], [[0, 'maj7'], [2, 'add9']]],
    drums: null, bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.3), bass: P(true, 0.45), chords: P(true, 0.35, 'piano'), melody: P(false, 0.35, 'flauta'), pad: P(true, 0.65, 'pad'), extra: P(true, 0.35, 'sinos') },
  },
  sono: {
    name: 'Dormir', uso: 'dormir profundo', bpm: [50, 60], swing: 0, scale: 'penta', fx: 'meditacao', bars: 16, chordBars: 4,
    progs: [[[0, 'maj9'], [5, 'maj9']], [[0, 'add9'], [9, 'm9']], [[5, 'maj7'], [0, 'add9']]],
    drums: null, bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.3), bass: P(true, 0.4), chords: P(false, 0.3, 'piano'), melody: P(false, 0.3, 'flauta'), pad: P(true, 0.7, 'pad'), extra: P(true, 0.25, 'sinos') },
  },
  meditacao: {
    name: 'Meditação', uso: 'meditar / respirar', bpm: [54, 64], swing: 0, scale: 'penta', fx: 'meditacao', bars: 16, chordBars: 4,
    progs: [[[0, 'sus2'], [0, 'sus2'], [5, 'sus2'], [0, 'sus2']], [[0, '5'], [10, 'sus2']], [[0, 'sus4'], [0, 'sus2']]],
    drums: null, bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.3), bass: P(true, 0.5), chords: P(false, 0.3, 'pad'), melody: P(true, 0.35, 'flauta'), pad: P(true, 0.6, 'pad'), extra: P(true, 0.4, 'sinos') },
  },
  transe: {
    name: 'Transe hipnótico', uso: 'transe / meditação profunda', bpm: [96, 116], swing: 0, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2,
    progs: [[[0, 'm'], [0, 'm'], [8, 'maj7'], [10, 'sus2']], [[0, 'm9'], [3, 'maj7']], [[0, 'm'], [5, 'm'], [3, 'M'], [10, 'M']]],
    drums: 'transe', bass: 'pulse', comp: 'sustain', arp: true,
    parts: { drums: P(true, 0.5), bass: P(true, 0.55), chords: P(false, 0.3, 'pad'), melody: P(false, 0.3, 'flauta'), pad: P(true, 0.5, 'pad'), extra: P(true, 0.45, 'sinos') },
  },
  violao: {
    name: 'Violão dedilhado', uso: 'relaxar / estudar', bpm: [68, 84], swing: 0.1, scale: 'major', fx: 'limpo', bars: 16,
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[0, 'add9'], [5, 'add9'], [9, 'm7'], [7, 'sus4']]],
    drums: 'cajon', bass: 'root', comp: 'fingerpick',
    parts: { drums: P(false, 0.45), bass: P(true, 0.45), chords: P(true, 0.75, 'violao'), melody: P(false, 0.4, 'flauta'), pad: P(false, 0.3, 'pad'), extra: P(false, 0.3, 'sinos') },
  },
  rock: {
    name: 'Rock acústico', uso: 'energia leve / estudar', bpm: [86, 108], swing: 0, scale: 'major', fx: 'limpo', bars: 16,
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[0, 'M'], [5, 'M'], [7, 'M'], [5, 'M']], [[9, 'm'], [7, 'M'], [5, 'M'], [7, 'sus4']]],
    drums: 'rock', bass: 'rock', comp: 'strum',
    parts: { drums: P(true, 0.55), bass: P(true, 0.6), chords: P(true, 0.75, 'violao'), melody: P(true, 0.4, 'guitarra'), pad: P(false, 0.3, 'orgao'), extra: P(false, 0.3, 'sinos') },
  },
  rap: {
    name: 'Beat rap (boom bap)', uso: 'foco / treino leve', bpm: [84, 94], swing: 0.5, scale: 'minor', fx: 'lofi', bars: 16,
    progs: [[[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, 'm7']], [[0, 'm7'], [3, 'maj7'], [8, 'maj7'], [7, '7']], [[0, 'm9'], [10, '13'], [8, 'maj9'], [7, 'm7']]],
    drums: 'boombap', bass: '808', comp: 'rap',
    parts: { drums: P(true, 0.8), bass: P(true, 0.75), chords: P(true, 0.6, 'piano'), melody: P(false, 0.35, 'sinos'), pad: P(false, 0.3, 'pad'), extra: P(false, 0.3, 'sinos') },
  },
  romantico: {
    name: 'Romântico / sensual (R&B)', uso: 'momentos a dois', bpm: [62, 74], swing: 0.35, scale: 'dorian', fx: 'sonho', bars: 16,
    progs: [[[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']], [[2, 'm9'], [7, '13sus'], [0, 'maj9'], [9, 'm11']], [[0, 'maj9'], [3, 'maj7'], [5, 'm9'], [7, '9sus']]],
    drums: 'rnb', bass: 'smooth', comp: 'rnb',
    parts: { drums: P(true, 0.5), bass: P(true, 0.7), chords: P(true, 0.7, 'epiano'), melody: P(false, 0.35, 'flauta'), pad: P(true, 0.35, 'pad'), extra: P(false, 0.25, 'sinos') },
  },
  raga: {
    name: 'Raga indiano', uso: 'meditação / sono profundo', bpm: [54, 68], swing: 0.05, scale: 'raga', ragas: ['bhupali', 'yaman', 'bhairavi', 'kafi', 'malkauns'], fx: 'meditacao', bars: 16, chordBars: 4, tanpura: true,
    progs: [[[0, '5'], [0, '5'], [0, '5'], [0, '5']]],
    drums: 'tabla', bass: 'drone', comp: 'none',
    parts: { drums: P(false, 0.35), bass: P(true, 0.35), chords: P(false, 0.3, 'sitar'), melody: P(true, 0.6, 'bansuri'), pad: P(true, 0.55, 'tanpura'), extra: P(true, 0.35, 'sitar') },
  },
  foco: {
    name: 'Foco profundo', uso: 'concentração / biblioteca', bpm: [70, 80], swing: 0.2, scale: 'major', fx: 'sonho', bars: 16, chordBars: 2,
    progs: [[[0, 'maj7'], [9, 'm7']], [[5, 'maj9'], [0, 'maj9']], [[2, 'm9'], [0, 'maj9']]],
    drums: 'foco', bass: 'root', comp: 'sustain',
    parts: { drums: P(true, 0.35), bass: P(true, 0.45), chords: P(true, 0.5, 'piano'), melody: P(true, 0.35, 'piano'), pad: P(true, 0.4, 'pad'), extra: P(false, 0.25, 'sinos') },
  },
  indigena: {
    name: 'Indígena / xamânico', uso: 'meditação / natureza / ritual', bpm: [60, 76], swing: 0, scale: 'minorPenta', fx: 'meditacao', bars: 16, chordBars: 4,
    progs: [[[0, '5'], [0, '5'], [10, '5'], [0, '5']], [[0, 'sus2'], [3, '5']]],
    drums: 'xama', bass: 'drone', comp: 'sustain',
    parts: { drums: P(true, 0.5), bass: P(true, 0.35), chords: P(false, 0.3, 'coroGrave'), melody: P(true, 0.6, 'flautaNativa'), pad: P(true, 0.4, 'coroGrave'), extra: P(false, 0.3, 'flautaPa') },
  },
  oriental: {
    name: 'Oriental (zen japonês)', uso: 'zen / estudo / spa', bpm: [56, 70], swing: 0, scale: 'hirajoshi', fx: 'meditacao', bars: 16, chordBars: 4,
    progs: [[[0, 'sus2'], [8, 'maj7'], [0, 'sus2'], [7, 'sus4']]],
    drums: null, bass: 'drone', comp: 'arpeggio',
    parts: { drums: P(false, 0.3), bass: P(true, 0.3), chords: P(true, 0.45, 'koto'), melody: P(true, 0.5, 'shakuhachi'), pad: P(true, 0.35, 'padEspacial'), extra: P(true, 0.3, 'sinosTub') },
  },
  gotico: {
    name: 'Gótico / sombrio', uso: 'mistério / dark ambient', bpm: [52, 66], swing: 0, scale: 'harmMinor', fx: 'sonho', bars: 16, chordBars: 2,
    progs: [[[0, 'm'], [8, 'M'], [5, 'm'], [7, 'M']], [[0, 'm'], [1, 'M'], [0, 'm'], [7, 'M']], [[0, 'm'], [3, 'M'], [8, 'M'], [7, '7']]],
    drums: null, bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.3), bass: P(true, 0.45), chords: P(true, 0.5, 'orgaoIgreja'), melody: P(true, 0.4, 'cravo'), pad: P(true, 0.5, 'coroGrave'), extra: P(true, 0.25, 'sinosTub') },
  },
  orquestra: {
    name: 'Orquestra (cinematográfico)', uso: 'épico suave / emoção', bpm: [62, 80], swing: 0, scale: 'minor', fx: 'sonho', bars: 16, chordBars: 2,
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[8, 'M'], [10, 'M'], [0, 'm'], [0, 'm']], [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'sus4']]],
    drums: 'taiko', bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.45), bass: P(true, 0.45), chords: P(true, 0.6, 'cordas'), melody: P(true, 0.45, 'violino'), pad: P(true, 0.35, 'trompa'), extra: P(true, 0.3, 'harpa') },
  },
  trap: {
    name: 'Trap / hip hop moderno', uso: 'treino / foco com energia', bpm: [68, 76], swing: 0, scale: 'harmMinor', fx: 'limpo', bars: 16,
    progs: [[[0, 'm'], [8, 'M'], [3, 'M'], [7, 'M']], [[0, 'm9'], [5, 'm7'], [8, 'maj7'], [7, '7']]],
    drums: 'trap', bass: '808', comp: 'rap',
    parts: { drums: P(true, 0.75), bass: P(true, 0.75), chords: P(true, 0.5, 'padEscuro'), melody: P(true, 0.4, 'celesta'), pad: P(false, 0.3, 'pad'), extra: P(false, 0.3, 'sinos') },
  },
  // ---- estilos com instrumentos reais (amostras CC0)
  mantra: {
    name: 'Mantra (sinos e taças reais)', uso: 'meditação / mantras / yoga', bpm: [54, 64], swing: 0, scale: 'penta', fx: 'sonho', bars: 16, chordBars: 4,
    progs: [[[0, 'sus2'], [0, 'sus2'], [5, 'sus2'], [0, 'sus2']], [[0, '5'], [7, 'sus4']]],
    drums: null, bass: 'drone', comp: 'sustain',
    parts: { drums: P(false, 0.3), bass: P(true, 0.4), chords: P(true, 0.4, 'rVibArco'), melody: P(true, 0.3, 'rSinosMao'), pad: P(true, 0.3, 'padEspacial'), extra: P(true, 0.35, 'rTacas') },
  },
  jazzReal: {
    name: 'Jazz acústico (real)', uso: 'café / estudo / bar', bpm: [84, 116], swing: 0.6, swing8: true, scale: 'dorian', fx: 'limpo', bars: 16,
    progs: [[[2, 'm9'], [7, '13'], [0, 'maj9'], [0, '6']], [[0, 'maj9'], [9, '7b9'], [2, 'm9'], [7, '13']], [[4, 'm7'], [9, '7'], [2, 'm9'], [7, '13']]],
    drums: 'jazzReal', bass: 'walk', comp: 'jazz',
    parts: { drums: P(true, 0.5), bass: P(true, 0.75, 'rContrabaixo'), chords: P(true, 0.6, 'rPiano'), melody: P(true, 0.5, 'rSax'), pad: P(false, 0.3, 'rCordas'), extra: P(false, 0.3, 'rVibra') },
  },
  bluesReal: {
    name: 'Blues (real)', uso: 'relaxar / estrada', bpm: [66, 88], swing: 0.66, swing8: true, scale: 'blues', fx: 'limpo', bars: 12, fixedBars: [12, 24],
    progs: [[[0, '7'], [0, '7'], [0, '7'], [0, '7'], [5, '9'], [5, '9'], [0, '7'], [0, '7'], [7, '9'], [5, '9'], [0, '7'], [7, '7']]],
    drums: 'shuffleReal', bass: 'walk', comp: 'blues',
    parts: { drums: P(true, 0.5), bass: P(true, 0.7, 'rBaixo'), chords: P(true, 0.55, 'rGuitarraJazz'), melody: P(true, 0.5, 'rGaita'), pad: P(false, 0.35, 'orgao'), extra: P(false, 0.3, 'rPiano') },
  },
  reggae: {
    name: 'Reggae (real)', uso: 'relaxar / good vibes', bpm: [66, 80], swing: 0.2, scale: 'major', fx: 'limpo', bars: 16,
    progs: [[[0, 'M'], [5, 'M'], [0, 'M'], [7, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']]],
    drums: 'onedrop', bass: 'reggae', comp: 'skank',
    parts: { drums: P(true, 0.55), bass: P(true, 0.8, 'rBaixo'), chords: P(true, 0.5, 'rGuitarraJazz'), melody: P(true, 0.4, 'rGaita'), pad: P(false, 0.3, 'orgao'), extra: P(false, 0.25, 'rVibra') },
  },
  classica: {
    name: 'Clássica (câmara, real)', uso: 'estudo / leitura / elegância', bpm: [60, 76], swing: 0, scale: 'major', fx: 'sonho', bars: 16,
    progs: [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']], [[9, 'm'], [2, 'm'], [7, 'M'], [0, 'M']]],
    drums: null, bass: 'root', comp: 'arpeggio',
    parts: { drums: P(false, 0.3), bass: P(true, 0.5, 'rCello'), chords: P(true, 0.55, 'rPiano'), melody: P(true, 0.5, 'rViolino'), pad: P(true, 0.3, 'rCordas'), extra: P(false, 0.3, 'rHarpa') },
  },
};

export const PART_NAMES = { drums: 'Bateria', bass: 'Baixo', chords: 'Acordes', melody: 'Melodia', pad: 'Pad / textura', extra: 'Brilhos / arpejo' };

export const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function defaultMusic(styleId = 'lofi', seed) {
  const st = STYLES[styleId];
  const r = rng(seed ?? Date.now());
  return {
    on: true, style: styleId, seed: seed ?? Math.floor(r() * 1e9),
    bpm: Math.round(st.bpm[0] + r() * (st.bpm[1] - st.bpm[0])),
    key: Math.floor(r() * 12), bars: st.bars, vol: 0.8,
    parts: JSON.parse(JSON.stringify(st.parts)),
    fx: { ...FX_PRESETS[st.fx], preset: st.fx },
  };
}

export function loopSeconds(m) {
  return Math.round(m.bars * 4 * 60 / m.bpm * SR) / SR;
}

// ------------------------------------------------------------------
// Composição
export const DRUMS = {
  lofi: [{ kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.' }, { kick: 'x.........x..x..', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx' }],
  boombap: [{ kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, { kick: 'x..x......x.....', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.' }],
  jazz: [{ ride: 'x...x.x.x...x.x.', hatf: '....x.......x...', kick: 'x.......x.......', brush: '..x....x..x...x.' }],
  shuffle: [{ hat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }],
  transe: [{ tom: 'x.....x.x.......', shaker: 'x.xxx.xxx.xxx.xx', kick: 'x.......x.......' }, { tom: 'x..x..x...x..x..', shaker: '..x...x...x...x.' }],
  cajon: [{ kick: 'x.......x.x.....', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.' }],
  rock: [{ kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, { kick: 'x.x.....x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }],
  rnb: [{ kick: 'x......x..x.....', snap: '....x.......x...', hat: '..x...x...x...x.' }, { kick: 'x.........x..x..', snap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }],
  foco: [{ kick: 'x.......x.......', hat: '..x...x...x...x.', rim: '............x...' }],
  tabla: [{ ge: 'x.....x...x.....', na: '..x.x...x...x.xx' }, { ge: 'x..x......x..x..', na: '....x.x.x...x.x.' }],
  xama: [{ frame: 'x...x...x...x...', maraca: '..x...x...x...x.' }, { frame: 'x..x....x..x....', maraca: 'x.x.x.x.x.x.x.x.' }],
  taiko: [{ taiko: 'x.......x.x.....', timp: '....x.......x...', frame: '..x...x...x...x.' }],
  trap: [{ kick: 'x......x..x.....', clap: '....x.......x...', hat: 'x.x.x.xxx.x.x.xx' }, { kick: 'x.....x...x..x..', clap: '....x.......x...', hat: 'x.xxx.x.x.x.xxxx' }],
  latino: [{ bongo: 'x.x..x.xx.x..x.x', maraca: 'x.x.x.x.x.x.x.x.', kick: 'x.......x.......' }],
  // percussão real (amostras)
  onedrop: [{ rKick: '........x.......', rRim: '........x.......', rHat: 'x.x.x.x.x.x.x.x.' }, { rKick: '........x.......', rRim: '........x.......', rHat: 'x.x.x.x.x.x.x.x.', rHatO: '..............x.' }],
  jazzReal: [{ rRide: 'x...x.x.x...x.x.', rHat: '....x.......x...', rKick: 'x.......x.......' }],
  shuffleReal: [{ rHat: 'x.x.x.x.x.x.x.x.', rSnare: '....x.......x...', rKick: 'x.......x.x.....' }],
  ...Object.fromEntries(Object.entries(LOFI_KITS).map(([k, K]) => [k, K.p])),
};

function voiceChord(pcs, prev, lo, hi) {
  // escolhe a inversão mais próxima da anterior (condução de vozes)
  const center = prev ? prev.reduce((a, b) => a + b, 0) / prev.length : (lo + hi) / 2;
  let best = null, bestCost = Infinity;
  for (let rot = 0; rot < pcs.length; rot++) {
    for (let base = lo - 12; base <= hi; base++) {
      const notes = [];
      let cur = base;
      for (let k = 0; k < pcs.length; k++) {
        const pc = pcs[(rot + k) % pcs.length];
        let n = cur;
        while (((n % 12) + 12) % 12 !== pc) n++;
        notes.push(n); cur = n + 1;
      }
      if (notes[0] < lo || notes[notes.length - 1] > hi) continue;
      const avg = notes.reduce((a, b) => a + b, 0) / notes.length;
      let cost = Math.abs(avg - center);
      if (prev) cost += notes.reduce((s, n) => s + Math.min(...prev.map((p) => Math.abs(p - n))), 0) * 0.3;
      if (cost < bestCost) { bestCost = cost; best = notes; }
    }
  }
  return best || pcs.map((p) => lo + p);
}

export function compose(m) {
  const st = STYLES[m.style];
  const r = rng(m.seed);
  const beat = 60 / m.bpm, bar = beat * 4, s16 = beat / 4;
  const L = loopSeconds(m);
  const swing = m.swing ?? st.swing ?? 0;
  const tStep = (barIdx, step) => {
    let t = barIdx * bar + step * s16;
    if (st.swing8) { if (step % 4 === 2) t += s16 * swing * 0.66; }
    else if (step % 2 === 1) t += s16 * swing * 0.5;
    return t;
  };
  const hum = (amt = 0.008) => (r() - 0.5) * 2 * amt;
  const key = 48 + m.key; // C3 + tom
  const prog = st.progs[Math.floor(r() * st.progs.length)];
  const chordBars = st.chordBars || 1;
  const chords = []; // por compasso
  for (let b = 0; b < m.bars; b++) {
    const [deg, q] = prog[Math.floor(b / chordBars) % prog.length];
    chords.push({ root: key + deg, iv: Q[q] });
  }
  const ev = { drums: [], bass: [], chords: [], melody: [], pad: [], extra: [] };

  // --- bateria
  if (st.drums) {
    const pats = DRUMS[m.drums] || DRUMS[st.drums];
    const pat = pats[Math.floor(r() * pats.length)];
    for (let b = 0; b < m.bars; b++) {
      const fill = (b % 4 === 3) && r() < 0.6;
      for (const [drum, str] of Object.entries(pat)) {
        const isSn = /snare|Snare/.test(drum), isK = /kick|Kick/.test(drum), isH = /^hat$|Hat$/.test(drum);
        for (let s = 0; s < 16; s++) {
          const hv = { x: 0.8, X: 1, o: 0.38, 2: 0.7, 3: 0.7, 4: 0.65 }[str[s]] || 0;
          const roll = +str[s] > 1 ? +str[s] : 0;
          let hit = hv > 0, vel = hv;
          if (isH && !hit && r() < 0.08) { hit = true; vel = 0.4; }
          if (fill && isSn && s >= 13 && !hit && r() < 0.5) { hit = true; vel = 0.5; }
          if (fill && isK && s === 14 && !hit && r() < 0.4) { hit = true; vel = 0.7; }
          if (!hit) continue;
          const accent = s % 4 === 0 ? 1 : 0.85;
          ev.drums.push({ t: tStep(b, s) + hum(st.humanize ?? 0.006), drum, roll: hit && vel === hv ? roll : 0, vel: Math.min(1.05, vel * 1.15 * accent * (0.82 + r() * 0.18)) });
        }
      }
    }
  }

  // --- baixo
  const bassStyle = st.bass;
  for (let b = 0; b < m.bars && bassStyle; b++) {
    const c = chords[b], next = chords[(b + 1) % m.bars];
    const root = c.root - 12;
    const add = (step, n, durBeats, vel = 0.8) => ev.bass.push({ t: tStep(b, step) + hum(0.006), n, d: durBeats * beat, vel });
    if (bassStyle === 'bossa') {
      // baixo de bossa: tônica e quinta em ritmo pontuado (como o polegar do violão)
      add(0, root, 1.3, 0.85); add(6, root + 7 - (r() < 0.3 ? 12 : 0), 0.4, 0.7); add(8, root, 1.3, 0.8); add(14, root + 7 - 12, 0.4, 0.65);
    } else if (bassStyle === 'ballad') {
      add(0, root, 2.5, 0.75); add(8, r() < 0.5 ? root + 7 : root + c.iv[1], 1.8, 0.6); if (r() < 0.35) add(14, next.root - 12 + (r() < 0.5 ? 1 : -1), 0.4, 0.55);
    } else if (bassStyle === 'lofi' || bassStyle === 'smooth') {
      add(0, root, 1.6); add(10, r() < 0.5 ? root : root + 7, 1.2, 0.7);
      if (r() < 0.5) add(14, next.root - 12 + (r() < 0.5 ? -1 : 0), 0.4, 0.6);
    } else if (bassStyle === 'house') {
      // baixo de house: nota no contratempo (entre os bumbos), às vezes saltando a oitava
      [2, 6, 10, 14].forEach((s2, k) => add(s2, k === 3 && r() < 0.4 ? root + 12 : root, 0.38, k % 2 ? 0.72 : 0.82));
      if (r() < 0.3) add(7, root + 7, 0.2, 0.55);
    } else if (bassStyle === 'rolling') {
      // grave "rolando" de tech house/techno: semicolcheias que desviam do bumbo
      for (let s2 = 0; s2 < 16; s2++) if (s2 % 4) add(s2, s2 % 4 === 3 && r() < 0.25 ? root + 12 : root, 0.18, s2 % 4 === 2 ? 0.78 : 0.58);
    } else if (bassStyle === 'samba') {
      // baixo de samba: semínima pontuada no 1 e no 2 imitando o surdo, com baixaria de passagem
      add(0, root, 0.9, 0.8); add(6, root + 7 - 12, 0.4, 0.6); add(8, root, 0.9, 0.9);
      if (r() < 0.7) { const tgt = next.root - 12; [12, 13, 14, 15].forEach((s2, k) => { if (k > 0 || r() < 0.6) add(s2, tgt + [-5, -3, -2, -1][k], 0.24, 0.55); }); } else add(14, root + 7 - 12, 0.4, 0.6);
    } else if (bassStyle === 'baiao') {
      // baixo de baião: o famoso "tum . tum-tum" (1, a do 2 e o 3)
      add(0, root, 0.7, 0.9); add(3, root + 7 - 12, 0.35, 0.7); add(8, root + 7 - 12, 0.7, 0.75); if (r() < 0.6) add(11, root, 0.35, 0.65); if (r() < 0.5) add(14, root + c.iv[1], 0.3, 0.6);
    } else if (bassStyle === 'pump8') {
      // baixo de louvor: colcheias firmes seguindo a tônica
      for (let s2 = 0; s2 < 16; s2 += 2) add(s2, s2 === 14 && r() < 0.4 ? next.root - 12 : root, 0.45, s2 % 8 === 0 ? 0.8 : 0.6);
    } else if (bassStyle === 'afro') {
      // baixo de afrobeat: sincopado e repetitivo (o groove é o baixo)
      add(0, root, 0.6, 0.9); add(3, root, 0.3, 0.6); add(6, root + 7, 0.5, 0.75); add(10, root + 12, 0.3, 0.7);
      add(12, root + c.iv[1], 0.4, 0.7); if (r() < 0.6) add(14, root + 7, 0.3, 0.6);
    } else if (bassStyle === 'logdrum') {
      // log drum do amapiano: notas curtas e saltitantes
      add(0, root, 0.4, 0.9); add(3, root + 12, 0.3, 0.7); add(6, root + 7, 0.3, 0.7); add(10, root, 0.4, 0.85);
      if (r() < 0.7) add(11, root + 12, 0.25, 0.6); if (r() < 0.5) add(14, root + 10, 0.3, 0.65);
    } else if (bassStyle === 'trap808') {
      // 808 de trap: nota longa no 1, repiques curtos e às vezes um salto de oitava
      add(0, root, 1.8, 0.95); if (r() < 0.7) add(6, root, 0.4, 0.7);
      add(10, r() < 0.3 ? root + 12 : root, 1, 0.8); if (r() < 0.5) add(14, r() < 0.5 ? root + 7 : root + 12, 0.45, 0.7);
    } else if (bassStyle === 'pump') {
      // baixo pulsante dos anos 80 (colcheias de 16 com acento)
      for (let s2 = 0; s2 < 16; s2++) add(s2, s2 === 14 && r() < 0.4 ? root + 12 : root, 0.2, s2 % 4 === 0 ? 0.85 : s2 % 2 === 0 ? 0.62 : 0.5);
    } else if (bassStyle === '808') {
      add(0, root - 12 + 12, 2.5, 0.9); if (r() < 0.6) add(10, root, 1.2, 0.75);
    } else if (bassStyle === 'walk') {
      const tones = [root, root + c.iv[1], root + 7, root + c.iv[c.iv.length > 3 ? 3 : 2] - (c.iv.length > 3 ? 0 : 0)];
      const tgt = next.root - 12;
      const notes = [root, tones[1 + Math.floor(r() * 2)], tones[2 + Math.floor(r() * 2)] % 200, tgt + (r() < 0.5 ? 1 : -1)];
      notes.forEach((n, k) => add(k * 4, n, 0.9, k === 0 ? 0.85 : 0.7));
    } else if (bassStyle === 'root') {
      add(0, root, 3.5, 0.7); if (r() < 0.4) add(12, root + 7, 0.9, 0.55);
    } else if (bassStyle === 'rock') {
      for (let s = 0; s < 16; s += 2) add(s, s === 12 && r() < 0.4 ? root + 7 : root, 0.45, s % 4 === 0 ? 0.85 : 0.65);
    } else if (bassStyle === 'pulse') {
      for (let s = 0; s < 16; s += 2) add(s, s % 4 === 0 ? root : root + 12, 0.4, 0.6 + (s % 4 === 0 ? 0.2 : 0));
    } else if (bassStyle === 'reggae') {
      add(0, root, 1.4, 0.85); add(6, root + 7, 0.4, 0.6); add(8, root + 12 > 52 ? root : root + 12, 0.9, 0.7);
      if (r() < 0.6) add(12, root + c.iv[1], 0.5, 0.65); if (r() < 0.5) add(14, next.root - 12 + (r() < 0.5 ? 2 : -1), 0.4, 0.6);
    } else if (bassStyle === 'drone') {
      if (b % chordBars === 0) ev.bass.push({ t: b * bar, n: root - 12 + 12, d: bar * chordBars + beat, vel: 0.55 });
    }
  }

  // --- acordes
  let prev = null;
  const comp = st.comp;
  for (let b = 0; b < m.bars; b++) {
    const c = chords[b];
    let pcs = c.iv.map((i) => (c.root + i) % 12);
    if (c.iv.length >= 5) pcs = pcs.slice(1); // sem fundamental (o baixo toca)
    const guitar = ['violao', 'guitarra', 'rGuitarraJazz'].includes(m.parts.chords.inst);
    const v = guitar ? guitarVoicing(c) : voiceChord([...new Set(pcs)], prev, 55, 77);
    prev = v;
    const chord = (step, durBeats, vel = 0.7, strum = 0.012) => v.forEach((n, k) => ev.chords.push({ t: tStep(b, step) + k * strum + hum(0.005), n, d: durBeats * beat, vel: vel * (0.85 + r() * 0.15) }));
    if (comp === 'bossa') {
      // batida de violão de bossa nova (acordes sincopados em volta do baixo)
      const v2 = r() < 0.5 ? [0, 3, 6, 10, 12] : [2, 5, 8, 11, 14];
      v2.forEach((st2, k) => chord(st2, 0.38, k === 0 ? 0.6 : 0.5, 0.006));
    } else if (comp === 'ballad') { chord(0, 3.6, 0.55, 0.03); if (r() < 0.5) chord(12, 1, 0.42, 0.02); }
    else if (comp === 'chop') { chord(0, 0.55, 0.7, 0.004); chord(3, 0.45, 0.55, 0.004); chord(6, 1.2, 0.62, 0.006); if (r() < 0.6) chord(11, 0.45, 0.5, 0.004); if (r() < 0.4) chord(14, 0.4, 0.45, 0.004); }
    else if (comp === 'lofi') { chord(0, 3.5, 0.7, 0.018); if (r() < 0.4) chord(10, 1.5, 0.5, 0.012); }
    else if (comp === 'jazz') { chord(0, 1.2, 0.65); chord(6, 1, 0.55); if (r() < 0.3) chord(12, 0.8, 0.45); }
    else if (comp === 'blues') { [2, 6, 10, 14].forEach((s) => chord(s, 0.5, 0.55, 0.008)); }
    else if (comp === 'rap') { chord(0, 2, 0.65, 0.006); chord(8, 2, 0.55, 0.006); }
    else if (comp === 'rnb') { chord(0, 2.5, 0.65, 0.02); chord(11, 1.5, 0.5, 0.02); }
    else if (comp === 'skank') { [4, 12].forEach((s) => chord(s, 0.35, 0.62, 0.006)); if (r() < 0.5) chord(14, 0.25, 0.4, 0.006); }
    else if (comp === 'power') {
      // power chords de guitarra (tônica, quinta e oitava) em colcheias, com a última abafada
      const pr = c.root - 12 >= 40 ? c.root - 12 : c.root;
      for (let s2 = 0; s2 < 16; s2 += 2) { const acc = s2 === 0 || s2 === 6 || s2 === 8; [pr, pr + 7, pr + 12].forEach((n, k) => ev.chords.push({ t: tStep(b, s2) + k * 0.005 + hum(0.003), n, d: beat * (acc ? 0.9 : 0.4), vel: (acc ? 0.68 : 0.5) * (0.9 + r() * 0.1) })); }
    }
    else if (comp === 'jangle') {
      // guitarra indie: notas do acorde dedilhadas em colcheias, deixando soar
      const up = [...v, v[1] + 12]; const seq = [0, 2, 1, 3, 2, 4, 1, 3];
      seq.forEach((i2, k) => ev.chords.push({ t: tStep(b, k * 2) + hum(0.004), n: up[i2 % up.length], d: beat * 1.4, vel: (k % 4 === 0 ? 0.6 : 0.46) * (0.9 + r() * 0.1) }));
    }
    else if (comp === 'nocturne') {
      // mão esquerda de noturno: arpejo largo (fundamental grave, quinta, décima) e acorde na mão direita
      const low = c.root - 12, th = c.iv[1];
      const arp = [low, low + 7, low + 12 + th, low + 19, low + 24, low + 19, low + 12 + th, low + 7];
      arp.forEach((n, k) => ev.chords.push({ t: tStep(b, k * 2) + hum(0.01), n, d: beat * (k === 0 ? 3.5 : 1.6), vel: (k === 0 ? 0.6 : 0.4) * (0.85 + r() * 0.15) }));
    }
    else if (comp === 'alberti') {
      // baixo de Alberti (clássico/barroco): grave, agudo, meio, agudo em semicolcheias
      const lo = voiceChord([...new Set(pcs)], null, 48, 64); const a = lo[0], hi = lo[lo.length - 1], mid = lo[1] ?? lo[0] + 7;
      for (let s2 = 0; s2 < 16; s2++) ev.chords.push({ t: tStep(b, s2) + hum(0.004), n: [a, hi, mid, hi][s2 % 4], d: beat * 0.3, vel: (s2 % 4 === 0 ? 0.55 : 0.4) * (0.9 + r() * 0.1) });
    }
    else if (comp === 'minimal') {
      // ostinato neoclássico: três notas que se repetem em colcheias e mudam só a nota de baixo do acorde
      const o = [v[0], v[1] ?? v[0] + 7, v[2] ?? v[0] + 12];
      const seq = [0, 1, 2, 1, 0, 1, 2, 1];
      seq.forEach((i2, k) => ev.chords.push({ t: tStep(b, k * 2) + hum(0.003), n: o[i2], d: beat * 0.9, vel: (k === 0 ? 0.55 : 0.42) * (0.92 + r() * 0.08) }));
    }
    else if (comp === 'samba') {
      // cavaquinho de samba: palhetada em semicolcheias com acentos do "telecoteco"
      const acc = r() < 0.5 ? [0, 3, 6, 10, 12, 14] : [0, 2, 5, 8, 11, 14];
      for (let s2 = 0; s2 < 16; s2++) { const a = acc.includes(s2); if (!a && r() < 0.55) continue; const top = s2 % 2 ? v.slice(-3) : v; top.forEach((n, k) => ev.chords.push({ t: tStep(b, s2) + k * 0.004 + hum(0.003), n: n + (n < 62 ? 12 : 0), d: beat * (a ? 0.28 : 0.15), vel: (a ? 0.6 : 0.3) * (0.9 + r() * 0.1) })); }
    }
    else if (comp === 'baiao') {
      // sanfona do forró: acordes nos contratempos (o "fole" respirando)
      [2, 6, 10, 14].forEach((s2) => chord(s2, 0.4, 0.55, 0.004)); if (r() < 0.4) chord(0, 0.3, 0.4, 0.004);
    }
    else if (comp === 'afroGtr') {
      // guitarra afro: notas agudas curtas em semicolcheias, alternando duas notas do acorde
      const top = v.slice(-2);
      [0, 2, 3, 6, 8, 10, 11, 14].forEach((s2, k) => ev.chords.push({ t: tStep(b, s2) + hum(0.004), n: top[k % top.length] + (top[0] < 64 ? 12 : 0), d: beat * 0.2, vel: (s2 % 4 === 0 ? 0.6 : 0.48) * (0.9 + r() * 0.1) }));
    }
    else if (comp === 'stab') { [0, 3, 6, 10, 12].forEach((s2, k) => chord(s2, k === 2 ? 1 : 0.5, k === 0 ? 0.7 : 0.55, 0.004)); }
    else if (comp === 'arp16') {
      // arpejo de 16 sobe-e-desce, típico de synthwave
      const up = [...v, v[0] + 12, v[1] + 12];
      const seq = [...up, ...up.slice(1, -1).reverse()];
      for (let s2 = 0; s2 < 16; s2++) ev.chords.push({ t: tStep(b, s2) + hum(0.002), n: seq[s2 % seq.length], d: beat * 0.24, vel: (s2 % 4 === 0 ? 0.6 : 0.45) * (0.9 + r() * 0.1) });
    }
    else if (comp === 'sustain') { if (b % chordBars === 0) chord(0, 4 * chordBars, 0.45, 0.06); }
    else if (comp === 'arpeggio') {
      const low = c.root - 12;
      const arp = [low, low + 7, low + 12 + c.iv[1], low + 19, low + 12 + c.iv[1], low + 7];
      for (let s = 0; s < 16; s += 2) ev.chords.push({ t: tStep(b, s) + hum(0.01), n: arp[(s / 2) % arp.length], d: beat * 1.8, vel: (s === 0 ? 0.62 : 0.45) * (0.85 + r() * 0.15) });
    } else if (comp === 'fingerpick') {
      const bassN = [v[0], v[1] ?? v[0] + 7];
      const treble = v.slice(2);
      const pat = [0, 't0', 1, 't1', 0, 't2', 1, 't1'];
      pat.forEach((p, k) => {
        const n = typeof p === 'number' ? bassN[p] : treble[Number(p[1]) % treble.length];
        ev.chords.push({ t: tStep(b, k * 2) + hum(0.008), n, d: beat * 1.5, vel: (typeof p === 'number' ? 0.7 : 0.55) * (0.85 + r() * 0.15) });
      });
    } else if (comp === 'strum') {
      const pat = [[0, 'D'], [4, 'D'], [6, 'U'], [10, 'U'], [12, 'D'], [14, 'U']];
      for (const [s, dir] of pat) {
        const notes = dir === 'D' ? v : [...v].reverse().slice(0, 4);
        notes.forEach((n, k) => ev.chords.push({ t: tStep(b, s) + k * 0.011 + hum(0.006), n, d: beat * 1.2, vel: (dir === 'D' ? 0.68 : 0.45) * (0.85 + r() * 0.15) }));
      }
    }
  }

  // --- pad (tanpura: Pa, Sa, Sa, Sa grave, em ciclo)
  if (st.tanpura) {
    const sa = key;
    const cycle = [sa - 5, sa, sa, sa - 12];
    for (let b = 0; b < m.bars; b++) for (let k = 0; k < 4; k++) ev.pad.push({ t: b * bar + k * beat + hum(0.01), n: cycle[k] + 12, d: beat * 3.5, vel: k === 0 ? 0.55 : 0.45 });
  } else for (let b = 0; b < m.bars; b += chordBars) {
    const c = chords[b];
    const v = voiceChord([...new Set(c.iv.slice(0, 4).map((i) => (c.root + i) % 12))], null, 60, 79);
    v.forEach((n) => ev.pad.push({ t: b * bar, n, d: bar * chordBars, vel: 0.4 }));
  }

  // --- melodia (motivo + variação)
  const sc = st.ragas ? SCALES[st.ragas[m.seed % st.ragas.length]] : SCALES[st.scale] || SCALES.major;
  const scaleNotes = [];
  for (let o = 0; o < 4; o++) for (const iv of sc) scaleNotes.push(key + 12 + o * 12 + iv);
  const inRange = scaleNotes.filter((n) => n >= 64 && n <= 86);
  const dens = { raga: 0.28, lofi: 0.25, jazz: 0.4, blues: 0.35, piano: 0.35, meditacao: 0.12, rock: 0.3, foco: 0.18, ambiente: 0.15, rnb: 0.25 }[m.style] ?? 0.25;
  const motif = [];
  for (let s = 0; s < 16; s++) if (r() < (s % 4 === 0 ? dens * 1.6 : s % 2 === 0 ? dens : dens * 0.4)) motif.push(s);
  if (!motif.length) motif.push(0, 6);
  let idx = Math.floor(inRange.length / 2);
  for (let b = 0; b < m.bars; b++) {
    const phrasePos = b % 4;
    if (phrasePos === 3 && r() < 0.6) continue; // respiro
    const c = chords[b];
    const chordPcs = c.iv.map((i) => (c.root + i) % 12);
    const steps = phrasePos === 1 ? motif.filter(() => r() < 0.8) : motif;
    steps.forEach((s, k) => {
      idx += Math.round((r() - 0.5) * 3);
      idx = Math.max(0, Math.min(inRange.length - 1, idx));
      let n = inRange[idx];
      if (s % 4 === 0) { // tempo forte: nota do acorde
        let best = n, bd = 99;
        for (const cand of inRange) if (chordPcs.includes(cand % 12) && Math.abs(cand - n) < bd) { bd = Math.abs(cand - n); best = cand; }
        n = best; idx = inRange.indexOf(n);
      }
      const nextS = steps[k + 1] ?? 16;
      const d = Math.min(4, (nextS - s) * 0.25 + 0.2) * beat;
      ev.melody.push({ t: tStep(b, s) + hum(0.01), n, d, vel: 0.55 + r() * 0.25 });
    });
  }

  // --- extra (brilhos ou arpejo)
  if (st.arp) {
    for (let b = 0; b < m.bars; b++) {
      const c = chords[b];
      const notes = [0, 1, 2, 1].map((k) => c.root + 12 + c.iv[k % c.iv.length]).concat([c.root + 24]);
      for (let s = 0; s < 16; s++) ev.extra.push({ t: tStep(b, s), n: notes[s % notes.length], d: s16 * 1.5, vel: 0.35 + (s % 4 === 0 ? 0.2 : 0) });
    }
  } else {
    const pcs = st.ragas ? sc : [0, 2, 4, 7, 9];
    const penta = pcs.map((i) => key + 24 + i).concat(pcs.map((i) => key + 36 + i));
    const count = Math.round(m.bars * (0.8 + r() * 1.2));
    for (let k = 0; k < count; k++) {
      const b = Math.floor(r() * m.bars), s = Math.floor(r() * 8) * 2;
      ev.extra.push({ t: tStep(b, s), n: penta[Math.floor(r() * penta.length)], d: beat * 2, vel: 0.3 + r() * 0.3 });
    }
  }
  for (const k of Object.keys(ev)) ev[k].forEach((e) => { e.t = ((e.t % L) + L) % L; });
  return { L, ev, beat };
}

function guitarVoicing(c) {
  // voz de violão: fundamental grave + acorde aberto na região E2–E4
  let root = c.root; while (root > 52) root -= 12; while (root < 40) root += 12;
  const iv = c.iv.filter((i) => i < 15);
  const notes = [root, root + 7];
  for (const i of iv) { let n = root + 12 + i; while (n > 69) n -= 12; if (!notes.includes(n)) notes.push(n); }
  return notes.sort((a, b) => a - b).slice(0, 6);
}

// ------------------------------------------------------------------
// Renderização com Tone.js
const midi = midiHz;
const db = (v) => (v <= 0.001 ? -80 : 20 * Math.log10(v));

export function makeInstrument(kind, L, out) {
  const qL = (f) => Math.max(1, Math.round(f * L)) / L; // LFO com ciclos inteiros no loop
  let node, play;
  switch (kind) {
    case 'epiano': {
      const s = new Tone.PolySynth(Tone.FMSynth, { maxPolyphony: 24, harmonicity: 1, modulationIndex: 3.2,
        oscillator: { type: 'sine' }, modulation: { type: 'sine' },
        envelope: { attack: 0.003, decay: 2.2, sustain: 0.18, release: 1.4 },
        modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0.05, release: 0.6 } });
      const trem = new Tone.Tremolo({ frequency: qL(4.2), depth: 0.25, spread: 120 }).start(0);
      const ch = new Tone.Chorus({ frequency: qL(0.6), delayTime: 3.5, depth: 0.35, wet: 0.35 }).start();
      s.chain(trem, ch, out); node = s; break;
    }
    case 'piano': {
      const s = new Tone.PolySynth(Tone.FMSynth, { maxPolyphony: 32, harmonicity: 2, modulationIndex: 1.1,
        oscillator: { type: 'sine' }, modulation: { type: 'triangle' },
        envelope: { attack: 0.002, decay: 3.2, sustain: 0, release: 1.6 },
        modulationEnvelope: { attack: 0.002, decay: 0.45, sustain: 0.06, release: 0.8 } });
      const body = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 32, oscillator: { type: 'triangle' },
        envelope: { attack: 0.003, decay: 2.5, sustain: 0, release: 1.4 }, volume: -8 });
      const f = new Tone.Filter(4200, 'lowpass');
      s.connect(f); body.connect(f); f.connect(out);
      play = (n, t, d, v) => { s.triggerAttackRelease(midi(n), d, t, v); body.triggerAttackRelease(midi(n), d, t, v); };
      node = s; break;
    }
    case 'violao': case 'guitarra': case 'sitar': case 'tanpura': {
      const cfg = { violao: [1.2, 4200, 0.965, 6000], guitarra: [0.6, 2600, 0.965, 3800], sitar: [2, 6500, 0.985, 7000], tanpura: [0.8, 3200, 0.993, 5000] }[kind];
      const voices = Array.from({ length: 8 }, () => new Tone.PluckSynth({ attackNoise: cfg[0], dampening: cfg[1], resonance: cfg[2] }));
      const f = new Tone.Filter(cfg[3], 'lowpass');
      const body = kind === 'sitar' || kind === 'tanpura'
        ? new Tone.Chebyshev({ order: 3, wet: kind === 'sitar' ? 0.22 : 0.12 }) // "jawari": brilho com zumbido
        : new Tone.Filter({ type: 'peaking', frequency: 220, Q: 1, gain: 4 });
      const last = voices.map(() => -1);
      voices.forEach((v) => v.chain(body, f));
      f.connect(out);
      let rr = 0;
      play = (n, t, d, v) => {
        let k = rr++ % voices.length; let tries = 0;
        while (last[k] >= t - 0.002 && tries++ < voices.length) k = rr++ % voices.length;
        if (last[k] >= t - 0.002) return;
        last[k] = t;
        voices[k].volume.setValueAtTime(db(v * 1.2), t);
        voices[k].triggerAttack(midi(n), t);
      };
      node = voices[0]; break;
    }
    case 'pad': {
      const s = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 24, oscillator: { type: 'fatsawtooth', count: 3, spread: 22 },
        envelope: { attack: 1.8, decay: 1.5, sustain: 0.75, release: 3.5 }, volume: -14 });
      const f = new Tone.Filter(1100, 'lowpass', -24);
      const ch = new Tone.Chorus({ frequency: qL(0.3), delayTime: 5, depth: 0.6, wet: 0.5 }).start();
      s.chain(f, ch, out); node = s; break;
    }
    case 'sinos': {
      const s = new Tone.PolySynth(Tone.FMSynth, { maxPolyphony: 16, harmonicity: 3.01, modulationIndex: 4,
        envelope: { attack: 0.002, decay: 3.5, sustain: 0, release: 2.5 },
        modulationEnvelope: { attack: 0.002, decay: 0.8, sustain: 0, release: 0.8 }, volume: -6 });
      s.connect(out); node = s; break;
    }
    case 'bansuri': {
      const s = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 8, oscillator: { type: 'custom', partials: [1, 0.18, 0.06, 0.02] },
        envelope: { attack: 0.16, decay: 0.4, sustain: 0.75, release: 0.9 } });
      const breath = new Tone.Noise('pink').start(0);
      const bf = new Tone.Filter(1800, 'bandpass'); const bg = new Tone.Gain(0.006);
      breath.chain(bf, bg, out);
      const vib = new Tone.Vibrato({ frequency: qL(4.6), depth: 0.09 });
      s.chain(vib, out); node = s; break;
    }
    case 'flauta': {
      const s = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 8, oscillator: { type: 'custom', partials: [1, 0.25, 0.08, 0.03] },
        envelope: { attack: 0.09, decay: 0.3, sustain: 0.7, release: 0.6 } });
      const vib = new Tone.Vibrato({ frequency: qL(5), depth: 0.06 });
      s.chain(vib, out); node = s; break;
    }
    case 'orgao': {
      const s = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 24, oscillator: { type: 'custom', partials: [1, 0.7, 0.25, 0.4, 0, 0.15, 0, 0.1] },
        envelope: { attack: 0.02, decay: 0.2, sustain: 0.9, release: 0.25 }, volume: -12 });
      const trem = new Tone.Tremolo({ frequency: qL(5.5), depth: 0.2, spread: 90 }).start(0);
      s.chain(trem, out); node = s; break;
    }
    default:
      if (LOFI_INST[kind]) { const D = LOFI_INST[kind]; const o = colorChain(Tone, D, L, out); return D.gen ? makeGenInst(Tone, D.gen, L, o) : makeInstrument(D.base, L, o); }
      if (GEN_INST[kind]) return makeGenInst(Tone, GEN_INST[kind], L, out);
      if (SAMPLE_INST[kind]) return makeSampler(Tone, kind, out);
      if (CUSTOM_RENDER[kind] || CUSTOM_INST[kind]) { const D = CUSTOM_RENDER[kind] || CUSTOM_INST[kind]; const o = colorChain(Tone, D.color, L, out); return makeGenInst(Tone, D.gen, L, o); }
      // som criado que não existe mais neste aparelho: toca um timbre simples em vez de falhar
      if (String(kind).startsWith('u_')) return makeGenInst(Tone, { type: 'synth', osc: 'triangle', env: [0.05, 0.8, 0.5, 1], lp: 3000, vol: -10 }, L, out);
      throw new Error('instrumento ' + kind);
  }
  if (!play) play = (n, t, d, v) => node.triggerAttackRelease(midi(n), d, t, v);
  return play;
}

export function makeBass(style, out) {
  if (style === '808' || style === 'drone') {
    const s = new Tone.MonoSynth({ oscillator: { type: 'sine' }, envelope: { attack: style === 'drone' ? 1.5 : 0.005, decay: 0.8, sustain: 0.7, release: style === 'drone' ? 3 : 0.4 }, filterEnvelope: { baseFrequency: 200, octaves: 1, attack: 0.01, decay: 0.3, sustain: 0.6 } });
    const sat = new Tone.Distortion({ distortion: style === '808' ? 0.15 : 0, wet: 0.4 });
    s.chain(sat, out);
    return (n, t, d, v) => s.triggerAttackRelease(midi(n), d, t, v);
  }
  if (style === 'walk') {
    const s = new Tone.MonoSynth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.004, decay: 0.5, sustain: 0.25, release: 0.15 }, filter: { Q: 1 }, filterEnvelope: { baseFrequency: 180, octaves: 2.2, attack: 0.003, decay: 0.15, sustain: 0.2 } });
    s.connect(out);
    return (n, t, d, v) => s.triggerAttackRelease(midi(n), d, t, v);
  }
  const s = new Tone.MonoSynth({ oscillator: { type: style === 'rock' ? 'sawtooth' : 'triangle' }, envelope: { attack: 0.006, decay: 0.6, sustain: 0.5, release: 0.25 }, filterEnvelope: { baseFrequency: 140, octaves: style === 'rock' ? 2.5 : 1.6, attack: 0.005, decay: 0.25, sustain: 0.3 } });
  s.connect(out);
  return (n, t, d, v) => s.triggerAttackRelease(midi(n), d, t, v);
}

export function makeDrums(out, pitch = 0) {
  const N = (n) => (pitch ? Tone.Frequency(n).transpose(pitch).toFrequency() : n);
  // cada peça tem um pequeno "pool" de vozes: uma batida nova nunca corta a anterior
  const pool = (make, hold) => {
    const voices = [];
    return (t, fn) => {
      let v = voices.find((x) => x.free <= t);
      if (!v) { if (voices.length >= 6) return; v = { s: make(), free: 0 }; voices.push(v); }
      v.free = t + hold;
      fn(v.s);
    };
  };
  const snF = new Tone.Filter(2200, 'bandpass', -12).connect(out);
  snF.Q.value = 0.8;
  const hatF = new Tone.Filter(7500, 'highpass').connect(out);
  const brF = new Tone.Filter(3200, 'bandpass').connect(out);
  const rimF = new Tone.Filter({ type: 'bandpass', frequency: 1800, Q: 6 }).connect(out);
  const snapF = new Tone.Filter({ type: 'bandpass', frequency: 2300, Q: 2 }).connect(out);
  const rideF = new Tone.Filter({ type: 'bandpass', frequency: 6500, Q: 1.2 }).connect(out);
  const loF = new Tone.Filter(900, 'lowpass').connect(out);
  const snapLoF = new Tone.Filter({ type: 'bandpass', frequency: 2900, Q: 3 }).connect(out);
  const clapLoF = new Tone.Filter({ type: 'bandpass', frequency: 1400, Q: 1.4 }).connect(out);
  const snLoF = new Tone.Filter({ type: 'lowpass', frequency: 2600, Q: 0.7 }).connect(out);
  // trap / R&B / anos 80 (filtros criados só quando a peça é usada)
  const lazy = (make) => { let f = null; return () => (f ||= make()); };
  const hatTF = lazy(() => new Tone.Filter(9000, 'highpass').connect(out));
  // eletrônica / house
  const hatEF = lazy(() => new Tone.Filter({ type: 'bandpass', frequency: 10000, Q: 0.7 }).connect(out));
  const rideEF = lazy(() => new Tone.Filter({ type: 'bandpass', frequency: 7000, Q: 2 }).connect(out));
  const riserF = lazy(() => new Tone.Filter(1800, 'highpass').connect(out));
  const clapTF = lazy(() => new Tone.Filter({ type: 'bandpass', frequency: 1500, Q: 1.1 }).connect(out));
  const snTF = lazy(() => new Tone.Filter({ type: 'highpass', frequency: 1200 }).connect(out));
  const cowF = lazy(() => new Tone.Filter({ type: 'bandpass', frequency: 1000, Q: 2.5 }).connect(out));
  const sn80F = lazy(() => new Tone.Filter({ type: 'bandpass', frequency: 1800, Q: 0.6 }).connect(out));
  const noise = (type, attack, decay, volume, dest) => () => new Tone.NoiseSynth({ noise: { type }, envelope: { attack, decay, sustain: 0, release: 0.01 }, volume }).connect(dest);
  const P = {
    kick: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.045, octaves: 5, envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.05 }, volume: -2 }).connect(out), 0.6),
    snBody: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2, envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 }, volume: -12 }).connect(out), 0.25),
    snare: pool(noise('white', 0.001, 0.17, -6, snF), 0.25),
    hat: pool(noise('white', 0.001, 0.035, -16, hatF), 0.08),
    shaker: pool(noise('white', 0.008, 0.05, -22, hatF), 0.1),
    brush: pool(noise('pink', 0.02, 0.14, -18, brF), 0.22),
    ride: pool(noise('white', 0.001, 0.7, -24, rideF), 0.8),
    tom: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 2, envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.05 }, volume: -4 }).connect(out), 0.85),
    rim: pool(noise('white', 0.0005, 0.025, 2, rimF), 0.06),
    snap: pool(noise('white', 0.0008, 0.06, -4, snapF), 0.1),
    na: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 0.6, envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.05 }, volume: -10 }).connect(out), 0.45),
    ge: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.12, octaves: 1.2, envelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.05 }, volume: -6 }).connect(out), 0.75),
    frame: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.09, octaves: 1.6, envelope: { attack: 0.003, decay: 0.9, sustain: 0, release: 0.1 }, volume: -2 }).connect(out), 1),
    maraca: pool(noise('white', 0.012, 0.09, -14, hatF), 0.14),
    taiko: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.14, octaves: 2.2, envelope: { attack: 0.002, decay: 1.4, sustain: 0, release: 0.1 }, volume: 0 }).connect(out), 1.5),
    timp: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 0.8, envelope: { attack: 0.004, decay: 2, sustain: 0, release: 0.2 }, volume: -2 }).connect(out), 2.1),
    clap: pool(noise('white', 0.002, 0.12, -6, snapF), 0.15),
    bongo: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.015, octaves: 1, envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.05 }, volume: -8 }).connect(out), 0.3),
    manjira: pool(() => new Tone.FMSynth({ harmonicity: 3.71, modulationIndex: 14, oscillator: { type: 'sine' }, modulation: { type: 'sine' }, envelope: { attack: 0.001, decay: 1.2, sustain: 0, release: 0.3 }, modulationEnvelope: { attack: 0.001, decay: 0.8, sustain: 0, release: 0.3 }, volume: -22 }).connect(out), 1.3),
    damaru: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.01, octaves: 0.8, envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.03 }, volume: -8 }).connect(out), 0.16),
    mThom: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 1.4, envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.05 }, volume: -4 }).connect(out), 0.6),
    mTa: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.004, octaves: 0.3, envelope: { attack: 0.001, decay: 0.7, sustain: 0, release: 0.05 }, volume: -12 }).connect(out), 0.75),
    // lo-fi (sintetizados): bumbo macio, 808, estalo de dedo, palmas e caixa abafadas, clique de vinil
    kickSoft: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 3.2, envelope: { attack: 0.002, decay: 0.38, sustain: 0, release: 0.05 }, volume: -1 }).connect(loF), 0.5),
    kick808: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 2.5, envelope: { attack: 0.002, decay: 1.4, sustain: 0.2, release: 0.6 }, volume: -3 }).connect(out), 1.6),
    snapLo: pool(noise('white', 0.0005, 0.04, -6, snapLoF), 0.07),
    clapLo: pool(noise('pink', 0.001, 0.09, -7, clapLoF), 0.12),
    snareLo: pool(noise('pink', 0.001, 0.2, -5, snLoF), 0.25),
    click: pool(noise('white', 0.0003, 0.006, -10, hatF), 0.02),
    kTrap: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.028, octaves: 6, envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.04 }, volume: -1 }).connect(out), 0.4),
    hatT: pool(() => noise('white', 0.0004, 0.028, -13, hatTF())(), 0.05),
    hatTO: pool(() => noise('white', 0.002, 0.24, -19, hatTF())(), 0.3),
    clapT: pool(() => noise('white', 0.001, 0.05, -5, clapTF())(), 0.06),
    clapTail: pool(() => noise('pink', 0.002, 0.2, -11, clapTF())(), 0.25),
    snareT: pool(() => noise('white', 0.001, 0.13, -7, snTF())(), 0.18),
    cow: pool(() => new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.28, sustain: 0, release: 0.05 }, volume: -22 }).connect(cowF()), 0.35),
    kick80: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 5.5, envelope: { attack: 0.001, decay: 0.42, sustain: 0, release: 0.04 }, volume: -1 }).connect(out), 0.5),
    sn80: pool(() => new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.12, sustain: 0.45, release: 0.025 }, volume: -6 }).connect(sn80F()), 0.32),
    tamb: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.01, octaves: 1.2, envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.02 }, volume: -9 }).connect(out), 0.12),
    cuica: pool(() => new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.012, decay: 0.2, sustain: 0, release: 0.05 }, volume: -10 }).connect(out), 0.3),
    kHouse: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.045, octaves: 6.5, oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.55, sustain: 0, release: 0.05 }, volume: -1 }).connect(out), 0.6),
    hatE: pool(() => noise('white', 0.0005, 0.045, -13, hatEF())(), 0.06),
    hatEO: pool(() => noise('white', 0.002, 0.32, -17, hatEF())(), 0.4),
    rideE: pool(() => noise('white', 0.001, 0.7, -20, rideEF())(), 0.8),
    riser: pool(() => noise('white', 1.7, 0.08, -15, riserF())(), 1.9),
    drop: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.9, octaves: 3, oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 1.6, sustain: 0, release: 0.1 }, volume: -4 }).connect(out), 1.8),
    tom80: pool(() => new Tone.MembraneSynth({ pitchDecay: 0.22, octaves: 1.9, oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.05 }, volume: -5 }).connect(out), 0.6),
  };
  return (drum, t, vel) => {
    try { hit(drum, t, vel); } catch (e) { throw new Error(`bateria ${drum} @${t.toFixed(3)}: ${e.message}`); }
  };
  function hit(drum, t, vel) {
    switch (drum) {
      case 'kick': P.kick(t, (s) => s.triggerAttack(N('C1'), t, vel)); break;
      case 'snare': P.snare(t, (s) => s.triggerAttack(t, vel)); P.snBody(t, (s) => s.triggerAttack(N('G2'), t, vel)); break;
      case 'hat': P.hat(t, (s) => s.triggerAttack(t, vel * 0.8)); break;
      case 'hatf': P.hat(t, (s) => s.triggerAttack(t, vel * 0.4)); break;
      case 'shaker': P.shaker(t, (s) => s.triggerAttack(t, vel)); break;
      case 'brush': P.brush(t, (s) => s.triggerAttack(t, vel)); break;
      case 'ride': P.ride(t, (s) => s.triggerAttack(t, vel * 0.7)); break;
      case 'tom': P.tom(t, (s) => s.triggerAttack(N('A1'), t, vel)); break;
      case 'rim': P.rim(t, (s) => s.triggerAttack(t, vel * 0.6)); break;
      case 'snap': P.snap(t, (s) => s.triggerAttack(t, vel)); break;
      case 'na': P.na(t, (s) => s.triggerAttack(N('D4'), t, vel)); break;
      case 'ge': P.ge(t, (s) => s.triggerAttack(N('G1'), t, vel)); break;
      case 'frame': P.frame(t, (s) => s.triggerAttack(N('D2'), t, vel)); break;
      case 'maraca': P.maraca(t, (s) => s.triggerAttack(t, vel)); break;
      case 'taiko': P.taiko(t, (s) => s.triggerAttack(N('F1'), t, vel)); break;
      case 'timp': P.timp(t, (s) => s.triggerAttack(N('A1'), t, vel)); break;
      case 'clap': P.clap(t, (s) => s.triggerAttack(t, vel)); break;
      case 'bongo': P.bongo(t, (s) => s.triggerAttack(vel > 0.8 ? 'C4' : 'G3', t, vel)); break;
      case 'manjira': P.manjira(t, (s) => s.triggerAttackRelease(2350, 1, t, vel * 0.8)); break;
      case 'damaru': P.damaru(t, (s) => s.triggerAttack(N('A3'), t, vel)); P.damaru(t + 0.075, (s) => s.triggerAttack(N('A3'), t + 0.075, vel * 0.8)); break;
      case 'mThom': P.mThom(t, (s) => s.triggerAttack(N('A1'), t, vel)); break;
      case 'kickSoft': P.kickSoft(t, (s) => s.triggerAttack(N('D1'), t, vel)); P.click(t, (s) => s.triggerAttack(t, vel * 0.25)); break;
      case 'kick808': P.kick808(t, (s) => s.triggerAttackRelease(N('F1'), 1.1, t, vel)); break;
      case 'snapLo': P.snapLo(t, (s) => s.triggerAttack(t, vel)); P.snapLo(t + 0.012, (s) => s.triggerAttack(t + 0.012, vel * 0.5)); break;
      case 'clapLo': for (const k of [0, 0.011, 0.023]) P.clapLo(t + k, (s) => s.triggerAttack(t + k, vel * (k ? 0.7 : 1))); break;
      case 'snareLo': P.snareLo(t, (s) => s.triggerAttack(t, vel)); P.snBody(t, (s) => s.triggerAttack(N('E2'), t, vel * 0.8)); break;
      case 'vinyl': P.click(t, (s) => s.triggerAttack(t, vel * 0.6)); break;
      case 'kTrap': P.kTrap(t, (s) => s.triggerAttack(N('D1'), t, vel)); P.click(t, (s) => s.triggerAttack(t, vel * 0.5)); break;
      case 'hatT': P.hatT(t, (s) => s.triggerAttack(t, vel)); break;
      case 'hatTO': P.hatTO(t, (s) => s.triggerAttack(t, vel)); break;
      case 'clapT': for (const k of [0, 0.008, 0.017, 0.027]) P.clapT(t + k, (s) => s.triggerAttack(t + k, vel * (k ? 0.75 : 1))); P.clapTail(t + 0.03, (s) => s.triggerAttack(t + 0.03, vel)); break;
      case 'snareT': P.snareT(t, (s) => s.triggerAttack(t, vel)); P.snBody(t, (s) => s.triggerAttack(N('D3'), t, vel * 0.9)); break;
      case 'cow': P.cow(t, (s) => s.triggerAttackRelease([N('C#5'), N('G#5')], 0.2, t, vel)); break;
      case 'kick80': P.kick80(t, (s) => s.triggerAttack(N('C1'), t, vel)); P.click(t, (s) => s.triggerAttack(t, vel * 0.7)); break;
      case 'snare80': P.sn80(t, (s) => s.triggerAttackRelease(0.24, t, vel)); P.snBody(t, (s) => s.triggerAttack(N('A2'), t, vel)); break;
      case 'tom80H': P.tom80(t, (s) => s.triggerAttack(N('A2'), t, vel)); break;
      case 'tom80L': P.tom80(t, (s) => s.triggerAttack(N('D2'), t, vel)); break;
      case 'kHouse': P.kHouse(t, (s) => s.triggerAttack(N('B0'), t, vel)); P.click(t, (s) => s.triggerAttack(t, vel * 0.6)); break;
      case 'hatE': P.hatE(t, (s) => s.triggerAttack(t, vel)); break;
      case 'hatEO': P.hatEO(t, (s) => s.triggerAttack(t, vel)); break;
      case 'rideE': P.rideE(t, (s) => s.triggerAttack(t, vel)); break;
      case 'riser': P.riser(t, (s) => s.triggerAttack(t, vel)); break;
      case 'drop': P.drop(t, (s) => s.triggerAttack(N('A1'), t, vel)); break;
      case 'tamborim': P.tamb(t, (s) => s.triggerAttack(N('D5'), t, vel)); break;
      case 'cuicaA': case 'cuicaG': P.cuica(t, (s) => {
        const f0 = Tone.Frequency(N(drum === 'cuicaA' ? 'G4' : 'D4')).toFrequency();
        s.triggerAttackRelease(f0, 0.2, t, vel);
        s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f0 * (drum === 'cuicaA' ? 1.7 : 0.6), t + 0.14);
      }); break;
      case 'mTa': P.mTa(t, (s) => s.triggerAttack(N('E4'), t, vel)); break;
    }
  }
}

/** Bateria que mistura peças sintetizadas e peças reais (nomes com "r", ex.: rKick). */
export function drumsFor(out, { color = null, pitch = 0, L = 0, step = 0.18 } = {}) {
  let syn = null, real = null;
  const dest = color && KIT_COLORS[color] ? colorChain(Tone, KIT_COLORS[color], L, out) : out;
  const one = (drum, t, vel) => {
    if (/^r[A-Z]/.test(drum)) (real ||= makeSampleDrums(Tone, dest, pitch))(drum, t, vel);
    else (syn ||= makeDrums(dest, pitch))(drum, t, vel);
  };
  // roll > 1: "rolo" (2, 3 ou 4 toques dentro da mesma casa, como o chimbal do trap)
  return (drum, t, vel, roll = 0) => {
    if (!(roll > 1)) return one(drum, t, vel);
    const st = typeof step === 'function' ? step() : step;
    for (let k = 0; k < roll; k++) one(drum, t + (k * st) / roll, vel * (k ? 0.72 + 0.1 * (k / roll) : 1));
  };
}

/** Renderiza a música. Retorna { l, r, L } com Float32Array circulares a 48 kHz. */
export async function renderMusic(m) {
  if (!Tone) throw new Error('Tone.js não carregou');
  const st = STYLES[m.style];
  const { L, ev } = compose(m);
  const n = Math.round(L * SR);
  const fx = m.fx;
  await preloadSamples(Object.values(m.parts).map((p) => p.on && p.inst).filter(Boolean), ev.drums.map((e) => e.drum));
  // cauda: reverb + releases mais longos (pad 3,5 s, sinos 2,5 s)
  const tail = Math.min(L * 3, 1.5 + fx.space * 7 + 5);
  const buf = await Tone.Offline(async () => {
    const master = new Tone.Gain(0.5);
    const hp = new Tone.Filter(35, 'highpass');
    master.connect(hp); hp.toDestination();
    const rev = new Tone.Reverb({ decay: 1.5 + fx.space * 7, preDelay: 0.02 + fx.space * 0.03, wet: 1 });
    await rev.ready;
    const revRet = new Tone.Gain(0.15 + fx.space * 0.9);
    rev.connect(revRet); revRet.connect(master);
    const parts = {};
    for (const [name, cfg] of Object.entries(m.parts)) {
      if (!cfg.on || !ev[name].length) continue;
      const vol = new Tone.Volume(db(cfg.vol));
      const send = new Tone.Gain(name === 'drums' ? 0.12 : name === 'bass' ? 0.05 : name === 'pad' || name === 'extra' ? 0.8 : 0.45);
      vol.connect(master); vol.connect(send); send.connect(rev);
      parts[name] = vol;
    }
    TUNING.a4 = m.tune || 440;
    const sched = (list, fn) => {
      const all = list.map((e) => ({ ...e, t: e.t + 0.001 }));
      all.sort((a, b) => a.t - b.t);
      for (const e of all) fn(e);
    };
    if (parts.drums) { const d = drumsFor(parts.drums, { color: m.kitColor ?? st.kitColor ?? LOFI_KITS[m.drums || st.drums]?.color, pitch: m.kitPitch ?? st.kitPitch ?? 0, L, step: 15 / m.bpm }); sched(ev.drums, (e) => d(e.drum, e.t, e.vel, e.roll)); }
    if (parts.bass) { const b = m.parts.bass.inst ? makeInstrument(m.parts.bass.inst, L, parts.bass) : makeBass(st.bass, parts.bass); let lastT = -1; sched(ev.bass, (e) => { if (e.t <= lastT) return; lastT = e.t; b(e.n, e.t, e.d, e.vel); }); }
    for (const name of ['chords', 'melody', 'pad', 'extra']) {
      if (!parts[name]) continue;
      const inst = name === 'pad' ? (m.parts.pad.inst || 'pad') : m.parts[name].inst || 'piano';
      const p = makeInstrument(inst, L, parts[name]);
      sched(ev[name], (e) => p(e.n, e.t, e.d, e.vel));
    }
  }, L + tail, 2, SR);
  // dobra a cauda (o que soa depois do fim) sobre o começo: loop circular exato
  const raw = buf.get();
  const fold = (ch) => {
    const d = raw.getChannelData(Math.min(ch, raw.numberOfChannels - 1));
    const out = d.slice(0, n);
    for (let i = n; i < d.length; i++) out[(i - n) % n] += d[i];
    return out;
  };
  const l = fold(0), r = fold(1);
  postFx([l, r], m, L);
  return { l, r, L, n };
}

/** Efeitos lo-fi aplicados de forma circular (wow/flutter, saturação, filtro, vinil). */
export function postFx(chs, m, L) {
  const fx = m.fx;
  const n = chs[0].length;
  const r = rng(m.seed ^ 0x5bd1e995);
  const qL = (f) => Math.max(1, Math.round(f * L)) / L;
  // wow & flutter
  if (fx.lofi > 0.02) {
    const fw = qL(0.55), ff = qL(6.3);
    const dw = fx.lofi * 0.0022 * SR, df = fx.lofi * 0.00025 * SR;
    const base = dw + df + 2;
    for (let c = 0; c < 2; c++) {
      const x = chs[c].slice();
      const y = chs[c];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const d = base + dw * Math.sin(TAU * fw * t) + df * Math.sin(TAU * ff * t + c);
        let p = i - d; p = ((p % n) + n) % n;
        const i0 = Math.floor(p), fr = p - i0;
        y[i] = x[i0] * (1 - fr) + x[(i0 + 1) % n] * fr;
      }
    }
  }
  // saturação
  const drive = 1 + fx.warmth * 2.5;
  const pk = peak(...chs) || 1;
  if (globalThis.__brisaDbg) { let ss = 0; for (let i = 0; i < n; i++) ss += chs[0][i] * chs[0][i]; globalThis.__brisaDbg.push(Math.sqrt(ss / n)); }
  for (const c of chs) for (let i = 0; i < n; i++) c[i] = Math.tanh((c[i] / pk) * drive * 0.8) / Math.tanh(drive * 0.8);
  // brilho
  const cut = 2200 * Math.pow(9, fx.bright);
  for (let c = 0; c < 2; c++) {
    let y = cut < 18000 ? filt(chs[c], 'lp', cut, 0.6, SR) : chs[c];
    if (fx.lofi > 0.3) y = filt(y, 'hp', 60 + fx.lofi * 80, 0.6, SR);
    chs[c].set(y);
  }
  // redução de bits leve + vinil
  if (fx.lofi > 0.02) {
    const bits = Math.round(16 - fx.lofi * 6);
    const qn = Math.pow(2, bits - 1);
    for (const c of chs) for (let i = 0; i < n; i++) c[i] = Math.round(c[i] * qn) / qn;
    const hiss = 0.004 * fx.lofi;
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { a = a * 0.6 + (r() * 2 - 1) * 0.4; b = b * 0.6 + (r() * 2 - 1) * 0.4; chs[0][i] += a * hiss; chs[1][i] += b * hiss; }
    const clicks = Math.round(L * (3 + fx.lofi * 18));
    for (let k = 0; k < clicks; k++) {
      const pos = Math.floor(r() * n), g = (r() < 0.1 ? 0.12 : 0.04) * fx.lofi * (0.3 + r());
      const len = 6 + Math.floor(r() * 30);
      for (let j = 0; j < len; j++) {
        const v = (r() * 2 - 1) * g * Math.exp(-j / (len / 4));
        chs[0][(pos + j) % n] += v; chs[1][(pos + j) % n] += v * 0.9;
      }
    }
  }
  const p2 = peak(...chs);
  if (p2 > 0) scale(chs, 0.89 / p2);
}
