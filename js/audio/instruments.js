// Brisa Lab Studio — biblioteca de instrumentos em loop, organizada por tema/estilo.
// Cada "loop de instrumento" é uma frase curta composta por código, sempre no tom e
// andamento do projeto, para que tudo o que você arrastar para a linha do tempo combine.
import { rng } from './dsp.js';
import { SR, Q, SCALES, INSTRUMENTS, TUNING, makeInstrument, makeBass, drumsFor } from './music.js';
import { finishLoop } from './offmain.js';
import { PACK_KITS as LOFI_KITS } from './packs.js';
import { preloadSamples } from './samples.js';
import { smpOf } from '../studio-tools.js';
import { makeNotePlayer } from './noteplay.js';
import { CUSTOM_RENDER } from './inst-defs.js';

const Tone = globalThis.Tone;

// Temas: escala, andamento sugerido, progressão (grau, qualidade) e ambiência.
export const THEMES = {
  meditacao: { name: 'Meditação', icon: '🧘', scale: 'penta', bpm: 60, prog: [[0, 'sus2'], [5, 'sus2'], [0, 'sus2'], [7, 'sus4']], space: 0.85, bright: 0.55, lofi: 0 },
  indiano: { name: 'Indiano', icon: '🪷', scale: 'yaman', bpm: 64, prog: [[0, '5'], [0, '5'], [0, '5'], [0, '5']], space: 0.7, bright: 0.6, lofi: 0 },
  indigena: { name: 'Indígena / xamânico', icon: '🪶', scale: 'minorPenta', bpm: 70, prog: [[0, '5'], [0, '5'], [10, '5'], [0, '5']], space: 0.75, bright: 0.5, lofi: 0 },
  oriental: { name: 'Oriental (zen)', icon: '🎋', scale: 'hirajoshi', bpm: 62, prog: [[0, 'sus2'], [8, 'maj7'], [0, 'sus2'], [7, 'sus4']], space: 0.7, bright: 0.6, lofi: 0 },
  jazz: { name: 'Jazz', icon: '🎷', scale: 'dorian', bpm: 92, swing: 0.6, prog: [[2, 'm9'], [7, '13'], [0, 'maj9'], [9, '7b9']], space: 0.3, bright: 0.7, lofi: 0.05 },
  hiphop: { name: 'Hip hop / lo-fi', icon: '🎧', scale: 'minor', bpm: 82, swing: 0.5, prog: [[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, 'm7']], space: 0.35, bright: 0.45, lofi: 0.55 },
  blues: { name: 'Blues', icon: '🎸', scale: 'blues', bpm: 76, swing: 0.66, prog: [[0, '7'], [5, '9'], [0, '7'], [7, '9']], space: 0.4, bright: 0.55, lofi: 0.1 },
  gotico: { name: 'Gótico / sombrio', icon: '🕯️', scale: 'harmMinor', bpm: 60, prog: [[0, 'm'], [8, 'M'], [5, 'm'], [7, 'M']], space: 0.85, bright: 0.45, lofi: 0 },
  orquestra: { name: 'Orquestra', icon: '🎻', scale: 'minor', bpm: 72, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], space: 0.7, bright: 0.6, lofi: 0 },
  ambiente: { name: 'Ambiente / espacial', icon: '🌌', scale: 'lydian', bpm: 64, prog: [[0, 'maj9'], [2, 'add9'], [0, 'maj9'], [7, 'sus2']], space: 0.9, bright: 0.55, lofi: 0 },
  tibetano: { name: 'Tibetano / budista', icon: '☸️', scale: 'penta', bpm: 56, prog: [[0, '5'], [0, '5'], [0, 'sus2'], [0, '5']], space: 0.9, bright: 0.5, lofi: 0 },
  reggae: { name: 'Reggae', icon: '🇯🇲', scale: 'major', bpm: 74, swing: 0.2, prog: [[0, 'M'], [5, 'M'], [0, 'M'], [7, 'M']], space: 0.3, bright: 0.6, lofi: 0 },
  classica: { name: 'Clássica', icon: '🎼', scale: 'major', bpm: 68, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], space: 0.6, bright: 0.6, lofi: 0 },
  chines: { name: 'Chinês', icon: '🏮', scale: 'penta', bpm: 62, prog: [[0, 'sus2'], [9, 'm'], [7, 'sus2'], [0, '5']], space: 0.75, bright: 0.6, lofi: 0 },
  celta: { name: 'Celta', icon: '☘️', scale: 'mixolydian', bpm: 72, prog: [[0, 'M'], [10, 'M'], [5, 'M'], [0, 'M']], space: 0.6, bright: 0.6, lofi: 0 },
  africano: { name: 'Africano', icon: '🌍', scale: 'penta', bpm: 76, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [5, 'M']], space: 0.45, bright: 0.65, lofi: 0 },
  brasileiro: { name: 'Brasileiro (bossa)', icon: '🇧🇷', scale: 'major', bpm: 72, swing: 0.15, prog: [[0, 'maj7'], [2, 'm7'], [7, '9'], [0, 'maj7']], space: 0.4, bright: 0.6, lofi: 0 },
  arabe: { name: 'Árabe / deserto', icon: '🏜️', scale: 'hijaz', bpm: 66, prog: [[0, 'M'], [1, 'M'], [0, 'M'], [10, 'm']], space: 0.6, bright: 0.55, lofi: 0 },
  acustico: { name: 'Acústico', icon: '🪕', scale: 'major', bpm: 78, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], space: 0.35, bright: 0.65, lofi: 0 },
  trap: { name: 'Trap e R&B', icon: '💎', scale: 'harmMinor', bpm: 140, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [7, 'M']], space: 0.3, bright: 0.6, lofi: 0 },
  cinema: { name: 'Cinema e ambiente', icon: '🎬', scale: 'minor', bpm: 76, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], space: 0.8, bright: 0.6, lofi: 0 },
  rock: { name: 'Rock e indie', icon: '🎸', scale: 'major', bpm: 112, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], space: 0.3, bright: 0.65, lofi: 0 },
  eletro: { name: 'Eletrônica e house', icon: '🎛️', scale: 'minor', bpm: 122, prog: [[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, '9sus']], space: 0.45, bright: 0.65, lofi: 0 },
  louvor: { name: 'Gospel e louvor', icon: '🙏', scale: 'major', bpm: 72, prog: [[0, 'add9'], [7, 'sus4'], [9, 'm7'], [5, 'maj7']], space: 0.7, bright: 0.6, lofi: 0 },
  synthwave: { name: 'Synthwave (anos 80)', icon: '🌆', scale: 'minor', bpm: 104, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], space: 0.5, bright: 0.7, lofi: 0 },
};

export const PATTERNS = {
  melodia: 'Melodia', lenta: 'Notas longas (alap)', arpejo: 'Arpejo', acordes: 'Acordes', dedilhado: 'Dedilhado',
  drone: 'Drone (nota contínua)', baixo: 'Linha de baixo', walking: 'Baixo caminhante', cascata: 'Cascata', gotas: 'Notas esparsas',
  ostinato: 'Ostinato', riff: 'Riff', ritmo: 'Ritmo', contratempo: 'Contratempo (skank)',
};

// Kits de percussão (padrões de 16 passos por compasso)
export const KITS = {
  lofi: { name: 'Bateria lo-fi', p: [{ kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }] },
  boombap: { name: 'Boom bap', p: [{ kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }] },
  trap: { name: 'Trap', p: [{ kick: 'x......x..x.....', clap: '....x.......x...', hat: 'x.x.x.xxx.x.x.xx' }] },
  jazz: { name: 'Escovinha de jazz', p: [{ ride: 'x...x.x.x...x.x.', hatf: '....x.......x...', brush: '..x....x..x...x.', kick: 'x.......x.......' }] },
  shuffle: { name: 'Shuffle de blues', p: [{ hat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', kick: 'x.......x.x.....' }] },
  tabla: { name: 'Tabla', p: [{ ge: 'x.....x...x.....', na: '..x.x...x...x.xx' }, { ge: 'x..x......x..x..', na: '....x.x.x...x.x.' }] },
  xama: { name: 'Tambor xamânico', p: [{ frame: 'x...x...x...x...' }, { frame: 'x..x....x..x....' }] },
  maraca: { name: 'Maracá', p: [{ maraca: 'x.x.x.x.x.x.x.x.' }, { maraca: 'x.xxx.x.x.xxx.x.' }] },
  taiko: { name: 'Taikos e tímpanos', p: [{ taiko: 'x.......x.x.....', timp: '....x.......x...' }] },
  cajon: { name: 'Cajón', p: [{ kick: 'x.......x.x.....', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.' }] },
  bongo: { name: 'Bongô', p: [{ bongo: 'x.x..x.xx.x..x.x', maraca: 'x.x.x.x.x.x.x.x.' }] },
  shaker: { name: 'Chocalho suave', p: [{ shaker: 'x.xxx.xxx.xxx.xx' }] },
  // kits com percussão real (amostras CC0)
  onedrop: { name: 'Bateria reggae one drop (real)', p: [{ rKick: '........x.......', rRim: '........x.......', rHat: 'x.x.x.x.x.x.x.x.' }, { rKick: '........x.......', rRim: '........x.......', rHat: 'x.x.x.x.x.x.x.x.', rHatO: '..............x.' }] },
  jazzReal: { name: 'Bateria de jazz (real)', p: [{ rRide: 'x...x.x.x...x.x.', rHat: '....x.......x...', rKick: 'x.......x.......' }] },
  shuffleReal: { name: 'Bateria shuffle (real)', p: [{ rHat: 'x.x.x.x.x.x.x.x.', rSnare: '....x.......x...', rKick: 'x.......x.x.....' }] },
  boombapReal: { name: 'Boom bap (real)', p: [{ rKick: 'x.....x.x.....x.', rSnare: '....x.......x...', rHat: 'x.x.x.x.x.x.x.x.' }, { rKick: 'x..x......x.....', rSnare: '....x.......x..x', rHat: 'x.x.x.x.x.x.x.x.' }] },
  frameReal: { name: 'Tambor de moldura (real)', p: [{ rFrame: 'x...x...x...x...', rFrameM: '..x...x...x...x.' }, { rFrame: 'x..x....x..x....', rShaker: 'x.x.x.x.x.x.x.x.' }] },
  darbuka: { name: 'Darbuka (real)', p: [{ rDarbDum: 'x.....x...x.....', rDarbTek: '..x.x...x...x.x.' }, { rDarbDum: 'x..x......x.....', rDarbTek: '....x.xx..x.x.x.' }] },
  maosReal: { name: 'Percussão de mão (real)', p: [{ rConga: '..x...x...x..x..', rCongaG: 'x.......x.......', rShaker: 'x.x.x.x.x.x.x.x.' }, { rBongo: 'x.x..x.xx.x..x.x', rBongoG: '....x.......x...', rShaker: 'x.x.x.x.x.x.x.x.' }] },
  cajonReal: { name: 'Cajón (real)', p: [{ rCajon: 'x.......x.x.....', rCajonS: '....x.......x...', rShaker: 'x.x.x.x.x.x.x.x.' }] },
  madeira: { name: 'Tambor de fenda e claves (real)', p: [{ rLog: 'x.....x.....x...', rLogH: '...x.....x....x.', rClaves: 'x..x..x...x.x...' }] },
  kirtan: { name: 'Kirtan (manjira e tabla)', p: [{ manjira: 'x...x...x...x...', ge: 'x.....x...x.....', na: '..x.x...x...x.xx' }] },
  mridangam: { name: 'Mridangam', p: [{ mThom: 'x.....x...x.....', mTa: '..x.x..x..x.x.x.' }, { mThom: 'x..x......x.....', mTa: '.x.x.xx.x.x..xx.' }] },
  damaru: { name: 'Damaru (ritual tibetano)', p: [{ damaru: 'x.......x.......', frame: 'x...............' }, { damaru: 'x...x...x...x...' }] },
  cerimonial: { name: 'Tambores cerimoniais', p: [{ frame: 'x...x...x...x...', taiko: 'x...............', maraca: '..x...x...x...x.' }, { frame: 'x.x.....x.x.....', taiko: 'x.......x.......' }] },
  pandeiroReal: { name: 'Pandeiro brasileiro (real)', p: [{ rPandG: 'x.......x.......', rPandP: '.xx.xxx..xx.xxx.', rPandT: '....x.......x...' }, { rPandG: 'x......xx.......', rPandA: '...x.......x....', rPandP: '.x.x.x.x.x.x.x.x', rPandT: '....x.......x...' }] },
  tambReal: { name: 'Pandeirola e triângulo (real)', p: [{ rTamb: '....x.......x...', rTriang: 'x.......x.......', rShaker: 'x.x.x.x.x.x.x.x.' }] },
  ...LOFI_KITS,
};
/** Força de cada batida no texto do ritmo: X forte, x normal, o fantasma (baixinho). */
export const hitVel = (c) => (c === 'X' ? 1 : c === 'x' ? 0.8 : c === 'o' ? 0.38 : c === '2' || c === '3' ? 0.7 : c === '4' ? 0.65 : 0);
/** Rolo: '2', '3' ou '4' toques rápidos dentro da mesma casa (chimbal de trap). */
export const hitRoll = (c) => (c === '2' || c === '3' || c === '4' ? +c : 0);

// Presets da biblioteca: [id, nome, instrumento, padrão, oitava, densidade, opções]
const PR = (id, name, inst, pat, oct = 0, dens = 0.5, o = {}) => ({ id, name, inst, pat, oct, dens, ...o });
export const LIBRARY = {
  meditacao: [
    PR('med-steel', 'Steel tongue drum', 'steelTongue', 'gotas', 0, 0.4),
    PR('med-hang', 'Hang drum', 'hang', 'melodia', 0, 0.35),
    PR('med-caixinha', 'Caixinha de música', 'caixinhaMusica', 'melodia', 1, 0.4),
    PR('med-monocordio', 'Monocórdio (drone)', 'monocordio', 'drone', -1, 0.5),
    PR('med-harpadrone', 'Harpa drone', 'harpaDrone', 'cascata', 0, 0.3),
    PR('med-tigcristal', 'Tigela de cristal (drone)', 'tigelaCristal', 'drone', 0, 0.5),
    PR('med-r-tacas', '🎙️ Taças de cristal (real)', 'rTacas', 'lenta', 1, 0.25),
    PR('med-r-sinosmao', '🎙️ Sinos de mão (real)', 'rSinosMao', 'gotas', 0, 0.3),
    PR('med-r-sinostub', '🎙️ Sinos tubulares (real)', 'rSinosTub', 'gotas', -1, 0.2),
    PR('med-r-vibarco', '🎙️ Vibrafone com arco (real)', 'rVibArco', 'drone', 1, 0.5),
    PR('med-r-salterio', '🎙️ Saltério com arco (real)', 'rSalterio', 'lenta', 1, 0.3),
    PR('med-r-kalimba', '🎙️ Kalimba (real)', 'rKalimba', 'gotas', 0, 0.4),
    PR('med-r-harpa', '🎙️ Harpa em cascata (real)', 'rHarpa', 'cascata', 0, 0.35),
    PR('med-r-flauta', '🎙️ Flauta lenta (real)', 'rFlauta', 'lenta', 0, 0.3),
    PR('med-r-frame', '🎙️ Tambor de moldura (real)', 'kit', 'ritmo', 0, 0.4, { kit: 'frameReal' }),
    PR('med-tigela', 'Tigela tibetana', 'tigela', 'gotas', -1, 0.2),
    PR('med-sinos', 'Sinos tubulares', 'sinosTub', 'gotas', 0, 0.25),
    PR('med-handpan', 'Handpan calmo', 'handpan', 'melodia', 0, 0.35),
    PR('med-kalimba', 'Kalimba em gotas', 'kalimba', 'gotas', 1, 0.4),
    PR('med-flauta', 'Flauta suave lenta', 'flauta', 'lenta', 0, 0.3),
    PR('med-pad', 'Pad de respiração', 'padEspacial', 'acordes', 0, 0.5),
    PR('med-coro', 'Coro etéreo', 'coro', 'drone', 0, 0.5),
    PR('med-harpa', 'Harpa em cascata', 'harpa', 'cascata', 0, 0.35),
  ],
  indiano: [
    PR('ind-r-sitar', '🎙️ Sitar (real)', 'rSitar', 'melodia', 0, 0.45),
    PR('ind-r-sitar-casc', '🎙️ Sitar em cascata (real)', 'rSitar', 'cascata', 0, 0.4),
    PR('ind-r-shehnai', '🎙️ Shehnai (real)', 'rShehnai', 'lenta', 0, 0.35),
    PR('ind-sarangi', 'Sarangi (alap)', 'sarangi', 'lenta', -1, 0.35),
    PR('ind-sarod', 'Sarod', 'sarod', 'melodia', -1, 0.45),
    PR('ind-veena', 'Rudra veena (grave)', 'rudraVeena', 'lenta', -1, 0.3),
    PR('ind-kirtan', 'Kirtan (manjira e tabla)', 'kit', 'ritmo', 0, 0.5, { kit: 'kirtan' }),
    PR('ind-mridangam', 'Mridangam', 'kit', 'ritmo', 0, 0.5, { kit: 'mridangam' }),
    PR('ind-r-flauta', '🎙️ Flauta alap (real)', 'rFlauta', 'lenta', 0, 0.35),
    PR('ind-r-darbuka', '🎙️ Darbuka (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'darbuka' }),
    PR('ind-bansuri-alap', 'Bansuri alap (lento)', 'bansuri', 'lenta', 0, 0.35),
    PR('ind-bansuri', 'Bansuri melodia', 'bansuri', 'melodia', 0, 0.45),
    PR('ind-sitar', 'Sitar melodia', 'sitar', 'melodia', 0, 0.5),
    PR('ind-sitar-casc', 'Sitar cascata', 'sitar', 'cascata', 0, 0.45),
    PR('ind-tanpura', 'Tanpura (drone)', 'tanpura', 'drone', 0, 0.5),
    PR('ind-santoor', 'Santoor brilhante', 'santoor', 'cascata', 0, 0.5),
    PR('ind-harmonium', 'Harmônio sustentado', 'harmonium', 'acordes', 0, 0.4),
    PR('ind-tabla', 'Tabla', 'kit', 'ritmo', 0, 0.5, { kit: 'tabla' }),
  ],
  indigena: [
    PR('indg-quena', 'Quena (flauta andina)', 'quena', 'melodia', 0, 0.4),
    PR('indg-siku', 'Siku / antara', 'siku', 'melodia', 0, 0.4),
    PR('indg-bambu', 'Flauta de bambu indígena', 'flautaBambu', 'lenta', 0, 0.35),
    PR('indg-cerimonial', 'Tambores cerimoniais', 'kit', 'ritmo', 0, 0.5, { kit: 'cerimonial' }),
    PR('indg-r-ocarina', '🎙️ Ocarina (real)', 'rOcarina', 'melodia', 0, 0.4),
    PR('indg-r-frame', '🎙️ Tambor de moldura (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'frameReal' }),
    PR('indg-r-madeira', '🎙️ Tambor de fenda e claves (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'madeira' }),
    PR('indg-flauta', 'Flauta nativa lenta', 'flautaNativa', 'lenta', 0, 0.35),
    PR('indg-flauta-mel', 'Flauta nativa melodia', 'flautaNativa', 'melodia', 0, 0.45),
    PR('indg-pa', 'Flauta de pã', 'flautaPa', 'melodia', 1, 0.4),
    PR('indg-tambor', 'Tambor xamânico', 'kit', 'ritmo', 0, 0.5, { kit: 'xama' }),
    PR('indg-maraca', 'Maracá', 'kit', 'ritmo', 0, 0.5, { kit: 'maraca' }),
    PR('indg-didg', 'Didgeridoo (drone)', 'didg', 'drone', -2, 0.5),
    PR('indg-coro', 'Canto grave (drone)', 'coroGrave', 'drone', -1, 0.5),
  ],
  oriental: [
    PR('ori-r-sinos', '🎙️ Sinos de mão (real)', 'rSinosMao', 'gotas', 0, 0.25),
    PR('ori-r-ocarina', '🎙️ Ocarina (real)', 'rOcarina', 'lenta', 0, 0.35),
    PR('ori-koto', 'Koto dedilhado', 'koto', 'dedilhado', 0, 0.5),
    PR('ori-koto-casc', 'Koto em cascata', 'koto', 'cascata', 0, 0.4),
    PR('ori-shaku', 'Shakuhachi', 'shakuhachi', 'lenta', 0, 0.35),
    PR('ori-sinos', 'Sinos de templo', 'sinosTub', 'gotas', -1, 0.2),
    PR('ori-pad', 'Pad zen', 'padEspacial', 'acordes', 0, 0.5),
  ],
  jazz: [
    PR('jz-p-piano', '🎷 Piano de jazz (acordes)', 'jzPiano', 'acordes', 0, 0.55),
    PR('jz-p-rhodes', '🎷 Rhodes de jazz', 'jzRhodes', 'acordes', 0, 0.5),
    PR('jz-p-sax', '🎷 Sax tenor de jazz (frase)', 'jzSax', 'melodia', -1, 0.45),
    PR('jz-p-trompete', '🎷 Trompete com surdina (noite)', 'jzTrumpet', 'melodia', 0, 0.4),
    PR('jz-p-baixo', '🎷 Contrabaixo caminhante', 'jzBass', 'walking', -1, 0.6),
    PR('jz-p-violao', '🎷 Violão de bossa nova', 'bsViolao', 'dedilhado', 0, 0.55),
    PR('jz-p-flauta', '🎷 Flauta de bossa nova', 'bsFlute', 'melodia', 0, 0.4),
    PR('jz-p-swing', '🎷 Swing de jazz (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'jazzSwing' }),
    PR('jz-p-bossa', '🎷 Bossa nova (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'bossaNova' }),
    PR('jz-p-escova', '🎷 Balada de escovinha (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'jazzBrush' }),
    PR('jz-r-piano', '🎙️ Piano de jazz (real)', 'rPiano', 'acordes', 0, 0.6),
    PR('jz-r-contrabaixo', '🎙️ Contrabaixo caminhante (real)', 'rContrabaixo', 'walking', -1, 0.6),
    PR('jz-r-sax', '🎙️ Sax tenor (real)', 'rSax', 'melodia', -1, 0.45),
    PR('jz-r-trompete', '🎙️ Trompete com surdina (real)', 'rTrompeteSurdina', 'melodia', 0, 0.4),
    PR('jz-r-trombone', '🎙️ Trombone (real)', 'rTrombone', 'lenta', -1, 0.4),
    PR('jz-r-vibra', '🎙️ Vibrafone (real)', 'rVibra', 'melodia', 0, 0.45),
    PR('jz-r-guitarra', '🎙️ Guitarra jazz (real)', 'rGuitarraJazz', 'acordes', 0, 0.6),
    PR('jz-r-bateria', '🎙️ Bateria de jazz (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'jazzReal' }),
    PR('jz-piano', 'Piano de jazz (acordes)', 'epiano', 'acordes', 0, 0.6),
    PR('jz-baixo', 'Contrabaixo caminhante', 'contrabaixo', 'walking', -1, 0.6),
    PR('jz-vibra', 'Vibrafone melodia', 'vibrafone', 'melodia', 0, 0.45),
    PR('jz-sax', 'Saxofone melodia', 'sax', 'melodia', -1, 0.45),
    PR('jz-trompete', 'Trompete com surdina', 'trompete', 'melodia', 0, 0.4),
    PR('jz-bateria', 'Escovinha de jazz', 'kit', 'ritmo', 0, 0.5, { kit: 'jazz' }),
  ],
  hiphop: [
    PR('lf-rhodes', '📼 Rhodes lo-fi (acordes)', 'lfRhodes', 'acordes', 0, 0.55),
    PR('lf-piano', '📼 Piano lo-fi abafado (melodia)', 'lfPiano', 'melodia', 0, 0.4),
    PR('lf-felt', '📼 Piano de feltro (acordes macios)', 'lfPianoFelt', 'acordes', 0, 0.5),
    PR('lf-guitar', '📼 Guitarra jazz lo-fi (dedilhado)', 'lfGuitar', 'dedilhado', 0, 0.5),
    PR('lf-vibra', '📼 Vibrafone lo-fi (gotas)', 'lfVibra', 'gotas', 1, 0.35),
    PR('lf-sax', '📼 Sax lo-fi (frase)', 'lfSax', 'melodia', -1, 0.4),
    PR('lf-trumpet', '📼 Trompete com surdina lo-fi', 'lfTrumpet', 'melodia', 0, 0.35),
    PR('lf-musicbox', '📼 Caixinha de música velha', 'lfMusicBox', 'ostinato', 1, 0.45),
    PR('lf-bass', '📼 Contrabaixo lo-fi', 'lfBass', 'baixo', -1, 0.5),
    PR('lf-sub', '📼 Sub grave lo-fi (808 macio)', 'lfSub', 'baixo', -1, 0.45),
    PR('lf-kit-dusty', '🎧 Bateria lo-fi clássica (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'lofiDusty' }),
    PR('lf-kit-boombap', '🎧 Boom bap anos 90 (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'boombap90' }),
    PR('lf-kit-jazzhop', '🎧 Jazzhop de escovinha (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'jazzhop' }),
    PR('lf-kit-chill', '🎧 Chillhop (aro e chocalho)', 'kit', 'ritmo', 0, 0.5, { kit: 'chillhop' }),
    PR('lf-kit-lazy', '🎧 Lo-fi preguiçoso', 'kit', 'ritmo', 0, 0.5, { kit: 'lofiLazy' }),
    PR('hh-r-piano', '🎙️ Piano lo-fi (real)', 'rPiano', 'acordes', 0, 0.55),
    PR('hh-r-bateria', '🎙️ Boom bap (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'boombapReal' }),
    PR('hh-r-guitarra', '🎙️ Guitarra dedilhada (real)', 'rGuitarraJazz', 'dedilhado', 0, 0.5),
    PR('hh-boombap', 'Bateria boom bap', 'kit', 'ritmo', 0, 0.5, { kit: 'boombap' }),
    PR('hh-lofi', 'Bateria lo-fi', 'kit', 'ritmo', 0, 0.5, { kit: 'lofi' }),
    PR('hh-trap', 'Bateria trap', 'kit', 'ritmo', 0, 0.5, { kit: 'trap' }),
    PR('hh-808', 'Baixo 808', 'baixo808', 'baixo', -1, 0.5),
    PR('hh-epiano', 'Piano elétrico (acordes)', 'epiano', 'acordes', 0, 0.55),
    PR('hh-piano', 'Piano lo-fi melodia', 'piano', 'melodia', 0, 0.4),
    PR('hh-guitarra', 'Guitarra limpa dedilhada', 'guitarra', 'dedilhado', 0, 0.5),
    PR('hh-celesta', 'Celesta sombria', 'celesta', 'ostinato', 0, 0.5),
  ],
  blues: [
    PR('bl-r-gaita', '🎙️ Gaita de blues (real)', 'rGaita', 'melodia', 0, 0.45),
    PR('bl-r-guitarra', '🎙️ Guitarra riff (real)', 'rGuitarraJazz', 'riff', -1, 0.6),
    PR('bl-r-baixo', '🎙️ Baixo caminhante (real)', 'rBaixo', 'walking', -1, 0.6),
    PR('bl-r-piano', '🎙️ Piano blues (real)', 'rPiano', 'melodia', 0, 0.5),
    PR('bl-r-bateria', '🎙️ Bateria shuffle (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'shuffleReal' }),
    PR('bl-guitarra', 'Guitarra blues (riff)', 'guitarraBlues', 'riff', -1, 0.6),
    PR('bl-gaita', 'Gaita', 'gaita', 'melodia', 0, 0.45),
    PR('bl-orgao', 'Órgão (acordes)', 'orgao', 'acordes', 0, 0.5),
    PR('bl-baixo', 'Baixo caminhante', 'baixoEletrico', 'walking', -1, 0.6),
    PR('bl-piano', 'Piano blues', 'piano', 'melodia', 0, 0.5),
    PR('bl-bateria', 'Bateria shuffle', 'kit', 'ritmo', 0, 0.5, { kit: 'shuffle' }),
  ],
  gotico: [
    PR('go-r-cello', '🎙️ Violoncelos lentos (real)', 'rCello', 'lenta', -1, 0.35),
    PR('go-r-cravo', '🎙️ Cravo (real)', 'rCravo', 'ostinato', 0, 0.6),
    PR('go-r-sinos', '🎙️ Sinos fúnebres (real)', 'rSinosTub', 'gotas', -1, 0.2),
    PR('go-orgao', 'Órgão de igreja', 'orgaoIgreja', 'acordes', 0, 0.5),
    PR('go-coro', 'Coro sombrio', 'coroGrave', 'acordes', 0, 0.5),
    PR('go-cravo', 'Cravo (ostinato)', 'cravo', 'ostinato', 0, 0.6),
    PR('go-pad', 'Pad escuro (drone)', 'padEscuro', 'drone', -1, 0.5),
    PR('go-sinos', 'Sinos fúnebres', 'sinosTub', 'gotas', -1, 0.2),
    PR('go-cello', 'Violoncelo lento', 'violoncelo', 'lenta', -1, 0.35),
    PR('go-celesta', 'Caixinha de música', 'celesta', 'melodia', 1, 0.4),
  ],
  orquestra: [
    PR('or-r-cordas', '🎙️ Naipe de violinos (real)', 'rCordas', 'acordes', 0, 0.5),
    PR('or-r-cello', '🎙️ Violoncelos (real)', 'rCello', 'baixo', -1, 0.5),
    PR('or-r-trompa', '🎙️ Trompa (real)', 'rTrompa', 'lenta', -1, 0.4),
    PR('or-r-pizz', '🎙️ Pizzicato (real)', 'rPizz', 'ostinato', 0, 0.55),
    PR('or-r-harpa', '🎙️ Harpa (real)', 'rHarpa', 'arpejo', 0, 0.5),
    PR('or-r-glock', '🎙️ Glockenspiel (real)', 'rGlock', 'gotas', 0, 0.3),
    PR('or-cordas', 'Cordas (acordes)', 'cordas', 'acordes', 0, 0.5),
    PR('or-ostinato', 'Cordas ostinato', 'cordas', 'ostinato', 0, 0.6),
    PR('or-violino', 'Violino solo', 'violino', 'melodia', 0, 0.4),
    PR('or-cello', 'Violoncelo (baixo)', 'violoncelo', 'baixo', -1, 0.5),
    PR('or-trompas', 'Trompas', 'trompa', 'acordes', -1, 0.5),
    PR('or-harpa', 'Harpa (arpejo)', 'harpa', 'arpejo', 0, 0.5),
    PR('or-pizz', 'Pizzicato', 'pizzicato', 'ostinato', 0, 0.55),
    PR('or-celesta', 'Celesta', 'celesta', 'gotas', 1, 0.35),
    PR('or-taiko', 'Taikos e tímpanos', 'kit', 'ritmo', 0, 0.5, { kit: 'taiko' }),
  ],
  ambiente: [
    PR('amb-pad', 'Pad espacial', 'padEspacial', 'acordes', 0, 0.5),
    PR('amb-synth', 'Sintetizador (arpejo)', 'synth', 'arpejo', 0, 0.6),
    PR('amb-piano', 'Piano lento', 'piano', 'lenta', 0, 0.35),
    PR('amb-sinos', 'Sinos / kalimba', 'sinos', 'gotas', 1, 0.35),
    PR('amb-escuro', 'Drone profundo', 'padEscuro', 'drone', -1, 0.5),
  ],
  acustico: [
    PR('ac-r-violao', '🎙️ Violão de aço dedilhado (real)', 'rViolao', 'dedilhado', 0, 0.55),
    PR('ac-r-violao-ac', '🎙️ Violão de aço (acordes, real)', 'rViolao', 'acordes', 0, 0.5),
    PR('ac-r-guitarra', '🎙️ Guitarra dedilhada (real)', 'rGuitarraJazz', 'dedilhado', 0, 0.55),
    PR('ac-r-marimba', '🎙️ Marimba (real)', 'rMarimba', 'ostinato', 0, 0.5),
    PR('ac-r-cajon', '🎙️ Cajón (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'cajonReal' }),
    PR('ac-r-maos', '🎙️ Percussão de mão (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'maosReal' }),
    PR('ac-r-pandeirola', '🎙️ Pandeirola e triângulo (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'tambReal' }),
    PR('ac-violao', 'Violão dedilhado', 'violao', 'dedilhado', 0, 0.55),
    PR('ac-violao-ac', 'Violão (acordes)', 'violao', 'acordes', 0, 0.5),
    PR('ac-piano', 'Piano arpejado', 'piano', 'arpejo', 0, 0.5),
    PR('ac-cajon', 'Cajón', 'kit', 'ritmo', 0, 0.5, { kit: 'cajon' }),
    PR('ac-bongo', 'Bongô', 'kit', 'ritmo', 0, 0.5, { kit: 'bongo' }),
    PR('ac-shaker', 'Chocalho suave', 'kit', 'ritmo', 0, 0.5, { kit: 'shaker' }),
  ],
  trap: [
    PR('tp-bell', '💎 Sinos de trap (melodia)', 'tpBell', 'melodia', 1, 0.5),
    PR('tp-pluck', '💎 Pluck de trap (riff)', 'tpPluck', 'riff', 0, 0.5),
    PR('tp-piano', '💎 Piano sombrio (acordes)', 'tpPiano', 'acordes', 0, 0.45),
    PR('tp-flute', '💎 Flauta de trap', 'tpFlute', 'melodia', 0, 0.45),
    PR('tp-pad', '💎 Pad escuro', 'tpPad', 'acordes', 0, 0.4),
    PR('tp-808', '💎 808 distorcido', 'tp808D', 'baixo', -1, 0.5),
    PR('rb-rhodes', '💎 Rhodes de R&B', 'rbRhodes', 'acordes', 0, 0.5),
    PR('rb-guitar', '💎 Guitarra de R&B', 'rbGuitar', 'dedilhado', 0, 0.5),
    PR('tp-k-dark', '💎 Trap sombrio (rolos de chimbal)', 'kit', 'ritmo', 0, 0.55, { kit: 'trapDark' }),
    PR('tp-k-chill', '💎 Trap tranquilo', 'kit', 'ritmo', 0, 0.5, { kit: 'trapChill' }),
    PR('rb-k-slow', '💎 R&B lento', 'kit', 'ritmo', 0, 0.5, { kit: 'rnbSlow' }),
  ],
  cinema: [
    PR('cn-cordas', '🎬 Cordas de cinema', 'cnStrings', 'acordes', 0, 0.4),
    PR('cn-cello', '🎬 Violoncelos (notas longas)', 'cnCello', 'lenta', -1, 0.4),
    PR('cn-trompa', '🎬 Trompas épicas', 'cnHorn', 'melodia', 0, 0.4),
    PR('cn-piano', '🎬 Piano de cinema (arpejo)', 'cnPiano', 'arpejo', 0, 0.5),
    PR('cn-coro', '🎬 Coro de cinema', 'cnChoir', 'acordes', 0, 0.35),
    PR('cn-harpa', '🎬 Harpa em cascata', 'cnHarp', 'cascata', 0, 0.45),
    PR('cn-drone', '🎬 Drone escuro', 'cnDrone', 'drone', -1, 0.3),
    PR('cn-brilho', '🎬 Brilho celestial', 'cnShimmer', 'acordes', 0, 0.3),
    PR('cn-k-epico', '🎬 Tambores épicos (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'epico' }),
    PR('cn-k-trailer', '🎬 Trailer (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'trailer' }),
    PR('cn-k-marcha', '🎬 Marcha (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'marcha' }),
  ],
  synthwave: [
    PR('sw-lead', '🌆 Lead de synthwave', 'swLead', 'melodia', 0, 0.5),
    PR('sw-pad', '🌆 Pad anos 80', 'swPad', 'acordes', 0, 0.4),
    PR('sw-arp', '🌆 Arpejo pulsante', 'swArp', 'arpejo', 0, 0.6),
    PR('sw-ep', '🌆 Piano elétrico FM', 'swEP', 'acordes', 0, 0.5),
    PR('sw-brass', '🌆 Metais de sintetizador', 'swBrass', 'acordes', 0, 0.45),
    PR('sw-bass', '🌆 Baixo de sintetizador', 'swBass', 'baixo', -1, 0.6),
    PR('sw-bell', '🌆 Sino de cristal', 'swBell', 'gotas', 1, 0.3),
    PR('sw-k-80', '🌆 Synthwave (caixa gigante, real)', 'kit', 'ritmo', 0, 0.55, { kit: 'sw80' }),
    PR('sw-k-drive', '🌆 Dirigindo à noite', 'kit', 'ritmo', 0, 0.55, { kit: 'swDrive' }),
    PR('sw-k-vapor', '🌆 Vaporwave', 'kit', 'ritmo', 0, 0.45, { kit: 'vapor' }),
  ],
};

LIBRARY.tibetano = [
  PR('tib-himalaia', 'Tigela do Himalaia', 'tigelaHimalaia', 'gotas', -1, 0.2),
  PR('tib-cristal', 'Tigela de cristal (drone)', 'tigelaCristal', 'drone', 0, 0.5),
  PR('tib-r-tacas', '🎙️ Taças de cristal (real)', 'rTacas', 'lenta', 1, 0.25),
  PR('tib-r-sinos', '🎙️ Sinos de mão (real)', 'rSinosMao', 'gotas', 0, 0.25),
  PR('tib-dungchen', 'Dungchen (trompa grave)', 'dungchen', 'drone', -2, 0.5),
  PR('tib-gyaling', 'Gyaling (oboé ritual)', 'gyaling', 'lenta', 0, 0.3),
  PR('tib-canto', 'Canto grave de monges', 'coroGrave', 'drone', -1, 0.5),
  PR('tib-damaru', 'Damaru', 'kit', 'ritmo', 0, 0.4, { kit: 'damaru' }),
  PR('tib-r-frame', '🎙️ Tambor de moldura (real)', 'kit', 'ritmo', 0, 0.3, { kit: 'frameReal' }),
];
// v1.18 — instrumentos do mundo (gravações reais CC0)
LIBRARY.meditacao.push(
  PR('med-r-hang', '🎙️ Handpan / hang (real)', 'rHang', 'melodia', 0, 0.35),
  PR('med-r-hang-g', '🎙️ Handpan em gotas (real)', 'rHang', 'gotas', 0, 0.3),
  PR('med-r-bambu', '🎙️ Flauta de bambu (real)', 'rFlautaBambu', 'lenta', -1, 0.3),
  PR('med-r-coro', '🎙️ Coro "ooh" (voz real)', 'rCoroVoz', 'acordes', 0, 0.35),
  PR('med-r-padna', '🎙️ Pad new age (amostrado)', 'rPadNewAge', 'acordes', 0, 0.4),
  PR('med-r-padarco', '🎙️ Pad com arco (amostrado)', 'rPadArco', 'acordes', 0, 0.4));
LIBRARY.indiano.push(
  PR('ind-r-bansuri', '🎙️ Bansuri alap (real)', 'rBansuri', 'lenta', 0, 0.3),
  PR('ind-r-bansuri-m', '🎙️ Bansuri melodia (real)', 'rBansuri', 'melodia', 0, 0.4),
  PR('ind-r-harmonio', '🎙️ Harmônio (real)', 'rHarmonio', 'acordes', 0, 0.4),
  PR('ind-r-harmonio-d', '🎙️ Harmônio em drone (real)', 'rHarmonio', 'drone', -1, 0.5));
LIBRARY.oriental.push(
  PR('or-r-taisho', '🎙️ Taishōgoto (japonês, real)', 'rTaisho', 'dedilhado', 0, 0.45),
  PR('or-r-xiao', '🎙️ Xiao — flauta vertical (real)', 'rXiao', 'lenta', 0, 0.3),
  PR('or-r-dantranh', '🎙️ Đàn tranh — cítara (real)', 'rDanTranh', 'cascata', 0, 0.4),
  PR('or-r-khim', '🎙️ Khim — saltério (real)', 'rKhim', 'gotas', 0, 0.35));
LIBRARY.jazz.push(PR('jz-r-rhodes', '🎙️ Piano Rhodes (real)', 'rRhodes', 'acordes', 0, 0.55));
LIBRARY.hiphop.push(PR('hh-r-rhodes', '🎙️ Rhodes lo-fi (real)', 'rRhodes', 'acordes', 0, 0.55), PR('hh-r-nylon', '🎙️ Violão nylon lo-fi (real)', 'rViolaoNylon', 'dedilhado', 0, 0.45));
LIBRARY.acustico.push(
  PR('ac-r-nylon', '🎙️ Violão nylon (real)', 'rViolaoNylon', 'dedilhado', 0, 0.55),
  PR('ac-r-ukulele', '🎙️ Ukulele (real)', 'rUkulele', 'dedilhado', 0, 0.5),
  PR('ac-r-sanfona', '🎙️ Sanfona (real)', 'rSanfona', 'melodia', 0, 0.4));
LIBRARY.indigena.push(
  PR('indg-r-pa', '🎙️ Flauta de pã (real)', 'rFlautaPa', 'melodia', 0, 0.4),
  PR('indg-r-charango', '🎙️ Ukulele (no lugar do charango, real)', 'rUkulele', 'dedilhado', 0, 0.5));
LIBRARY.gotico.push(PR('go-r-orgao', '🎙️ Órgão de tubos (real)', 'rOrgaoTubos', 'acordes', 0, 0.4), PR('go-r-coro', '🎙️ Coro "ooh" (voz real)', 'rCoroVoz', 'acordes', 0, 0.4));
LIBRARY.orquestra.push(PR('orq-r-coro', '🎙️ Coro "ooh" (voz real)', 'rCoroVoz', 'acordes', 0, 0.4), PR('orq-r-orgao', '🎙️ Órgão de tubos (real)', 'rOrgaoTubos', 'acordes', -1, 0.35));
LIBRARY.ambiente.push(
  PR('amb-r-padna', '🎙️ Pad new age (amostrado)', 'rPadNewAge', 'acordes', 0, 0.4),
  PR('amb-r-padarco', '🎙️ Pad com arco (amostrado)', 'rPadArco', 'acordes', 0, 0.4),
  PR('amb-r-padcoral', '🎙️ Pad coral (amostrado)', 'rPadCoral', 'acordes', 0, 0.4),
  PR('amb-r-hang', '🎙️ Handpan (real)', 'rHang', 'gotas', 0, 0.3));
LIBRARY.chines = [
  PR('ch-r-erhu', '🎙️ Erhu (real)', 'rErhu', 'lenta', 0, 0.35),
  PR('ch-r-erhu-m', '🎙️ Erhu melodia (real)', 'rErhu', 'melodia', 0, 0.4),
  PR('ch-r-dizi', '🎙️ Dizi — flauta (real)', 'rDizi', 'melodia', 0, 0.4),
  PR('ch-r-xiao', '🎙️ Xiao — flauta vertical (real)', 'rXiao', 'lenta', 0, 0.3),
  PR('ch-r-guzheng', '🎙️ Đàn tranh (no lugar do guzheng, real)', 'rDanTranh', 'cascata', 0, 0.45),
  PR('ch-r-khim', '🎙️ Khim (no lugar do yangqin, real)', 'rKhim', 'gotas', 0, 0.4),
];
LIBRARY.celta = [
  PR('ce-r-harpa', '🎙️ Harpa celta (real)', 'rHarpaCelta', 'arpejo', 0, 0.5),
  PR('ce-r-gaita', '🎙️ Gaita de foles (real)', 'rGaitaFoles', 'melodia', 0, 0.35),
  PR('ce-r-whistle', '🎙️ Flauta doce / tin whistle (real)', 'rFlautaDoce', 'melodia', 0, 0.4),
  PR('ce-r-lira', '🎙️ Lira medieval (real)', 'rLira', 'dedilhado', 0, 0.45),
  PR('ce-r-violino', '🎙️ Violino (real)', 'rViolino', 'melodia', 0, 0.4),
  PR('ce-r-pandeirola', '🎙️ Pandeirola (real)', 'kit', 'ritmo', 0, 0.4, { kit: 'tambReal' }),
];
LIBRARY.africano = [
  PR('af-r-kora', '🎙️ Kora (real)', 'rKora', 'arpejo', 0, 0.45),
  PR('af-r-balafon', '🎙️ Balafon (real)', 'rBalafon', 'ostinato', 0, 0.5),
  PR('af-r-kalimba', '🎙️ Kalimba (real)', 'rKalimba', 'gotas', 0, 0.4),
  PR('af-r-maos', '🎙️ Percussão de mão (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'maosReal' }),
  PR('af-cerimonial', 'Tambores cerimoniais', 'kit', 'ritmo', 0, 0.5, { kit: 'cerimonial' }),
  PR('af-p-guitarra', '🌞 Guitarra afro', 'afGuitar', 'ostinato', 0, 0.55),
  PR('af-p-sax', '🌞 Sax de afrobeat', 'afSax', 'riff', 0, 0.45),
  PR('af-p-log', '🌞 Log drum (amapiano)', 'afLog', 'baixo', -1, 0.6),
  PR('af-p-afrobeat', '🌞 Afrobeat (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'afrobeat' }),
  PR('af-p-afropop', '🌞 Afrobeats moderno (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'afroPop' }),
  PR('af-p-amapiano', '🌞 Amapiano (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'amapiano' }),
  PR('af-p-highlife', '🌞 Highlife (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'highlife' }),
];
LIBRARY.brasileiro = [
  PR('br-r-nylon', '🎙️ Violão de bossa (nylon, real)', 'rViolaoNylon', 'dedilhado', 0, 0.55),
  PR('br-r-sanfona', '🎙️ Sanfona (real)', 'rSanfona', 'melodia', 0, 0.4),
  PR('br-r-flauta', '🎙️ Flauta (real)', 'rFlauta', 'melodia', 0, 0.4),
  PR('br-r-cavaco', '🎙️ Ukulele (no lugar do cavaquinho, real)', 'rUkulele', 'dedilhado', 0, 0.5),
  PR('br-r-marimba', '🎙️ Marimba (real)', 'rMarimba', 'gotas', 0, 0.4),
  PR('br-r-pandeiro', '🎙️ Pandeiro (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'pandeiroReal' }),
  PR('br-p-cavaco', '🪇 Cavaquinho de samba', 'brCavaco', 'acordes', 0, 0.45),
  PR('br-p-7cordas', '🪇 Violão 7 cordas (baixaria)', 'brViolao7', 'baixo', -1, 0.55),
  PR('br-p-violao', '🪇 Violão de MPB', 'brViolao', 'dedilhado', 0, 0.5),
  PR('br-p-sanfona', '🪇 Sanfona de forró', 'brSanfona', 'contratempo', 0, 0.4),
  PR('br-p-flauta', '🪇 Flauta de choro', 'brFlauta', 'melodia', 1, 0.4),
  PR('br-p-clarinete', '🪇 Clarinete de choro', 'brClarinete', 'melodia', 0, 0.4),
  PR('br-p-trombone', '🪇 Trombone de gafieira', 'brTrombone', 'riff', -1, 0.4),
  PR('br-p-rhodes', '🪇 Rhodes de MPB', 'brRhodes', 'acordes', 0, 0.45),
  PR('br-p-baixo', '🪇 Baixo de samba', 'brBaixo', 'baixo', -1, 0.6),
  PR('br-p-samba', '🪇 Samba de roda (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'sambaRaiz' }),
  PR('br-p-pagode', '🪇 Pagode (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'pagode' }),
  PR('br-p-partido', '🪇 Partido-alto (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'partidoAlto' }),
  PR('br-p-baiao', '🪇 Baião / forró (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'baiao' }),
  PR('br-p-xote', '🪇 Xote (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'xote' }),
  PR('br-p-batucada', '🪇 Batucada com cuíca', 'kit', 'ritmo', 0, 0.5, { kit: 'sambaCuica' }),
];
LIBRARY.louvor = [
  PR('gs-piano', '🙏 Piano de louvor', 'gsPiano', 'acordes', 0, 0.45),
  PR('gs-pianoamb', '🙏 Piano de adoração (arpejo)', 'gsPianoAmb', 'arpejo', 0, 0.45),
  PR('gs-pad', '🙏 Pad de adoração', 'gsPad', 'drone', 0, 0.35),
  PR('gs-shimmer', '🙏 Pad brilhante (shimmer)', 'gsShimmer', 'lenta', 1, 0.3),
  PR('gs-organ', '🙏 Órgão gospel', 'gsOrgan', 'acordes', 0, 0.4),
  PR('gs-church', '🙏 Órgão de igreja (tubos)', 'gsChurch', 'lenta', 0, 0.35),
  PR('gs-choir', '🙏 Coral gospel', 'gsChoir', 'lenta', 0, 0.35),
  PR('gs-choirpad', '🙏 Coral etéreo', 'gsChoirPad', 'drone', 0, 0.3),
  PR('gs-guitar', '🙏 Violão de louvor', 'gsGuitar', 'dedilhado', 0, 0.5),
  PR('gs-eguitar', '🙏 Guitarra ambiente', 'gsEGuitar', 'gotas', 1, 0.35),
  PR('gs-strings', '🙏 Cordas de louvor', 'gsStrings', 'lenta', 0, 0.35),
  PR('gs-rhodes', '🙏 Rhodes gospel', 'gsRhodes', 'acordes', 0, 0.45),
  PR('gs-bass', '🙏 Baixo de louvor', 'gsBass', 'baixo', -1, 0.6),
  PR('gs-k-worship', '🙏 Bateria de louvor (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'worship' }),
  PR('gs-k-lento', '🙏 Adoração lenta (real)', 'kit', 'ritmo', 0, 0.45, { kit: 'worshipLento' }),
  PR('gs-k-shuffle', '🙏 Gospel animado (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'gospelShuffle' }),
  PR('gs-k-acustico', '🙏 Louvor acústico (real)', 'kit', 'ritmo', 0, 0.45, { kit: 'louvorAcustico' }),
];
LIBRARY.arabe = [
  PR('ar-r-ney', '🎙️ Flauta de bambu (no lugar do ney, real)', 'rFlautaBambu', 'lenta', -1, 0.3),
  PR('ar-sarod', 'Sarod (no lugar do oud)', 'sarod', 'melodia', -1, 0.45),
  PR('ar-r-qanun', '🎙️ Khim (no lugar do qanun, real)', 'rKhim', 'cascata', 0, 0.4),
  PR('ar-r-darbuka', '🎙️ Darbuka (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'darbuka' }),
];
LIBRARY.rock = [
  PR('rk-clean', '🎸 Guitarra limpa (indie)', 'rkClean', 'dedilhado', 0, 0.5),
  PR('rk-jangle', '🎸 Guitarra brilhante (jangle)', 'rkJangle', 'arpejo', 0, 0.5),
  PR('rk-crunch', '🎸 Guitarra crunch', 'rkCrunch', 'acordes', -1, 0.45),
  PR('rk-dist', '🎸 Guitarra distorcida', 'rkDist', 'riff', -1, 0.45),
  PR('rk-lead', '🎸 Guitarra solo', 'rkLead', 'melodia', 0, 0.4),
  PR('rk-trem', '🎸 Guitarra com tremolo', 'rkTrem', 'lenta', 0, 0.45),
  PR('rk-acoustic', '🎸 Violão de aço', 'rkAcoustic', 'dedilhado', 0, 0.5),
  PR('rk-bass', '🎸 Baixo de rock', 'rkBass', 'baixo', -1, 0.6),
  PR('rk-bassdrive', '🎸 Baixo com drive', 'rkBassDrive', 'baixo', -1, 0.55),
  PR('rk-organ', '🎸 Órgão de rock', 'rkOrgan', 'acordes', 0, 0.4),
  PR('rk-piano', '🎸 Piano de balada', 'rkPiano', 'acordes', 0, 0.45),
  PR('rk-synth', '🎸 Sintetizador indie', 'rkSynth', 'riff', 0, 0.4),
  PR('rk-glock', '🎸 Glockenspiel', 'rkGlock', 'gotas', 1, 0.35),
  PR('rk-k-basico', '🎸 Rock básico (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'rockBasico' }),
  PR('rk-k-pesado', '🎸 Rock pesado (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'rockPesado' }),
  PR('rk-k-indie', '🎸 Indie (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'indie' }),
  PR('rk-k-danca', '🎸 Indie dançante (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'indieDanca' }),
  PR('rk-k-balada', '🎸 Balada rock (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'baladaRock' }),
  PR('rk-k-tons', '🎸 Tons tribais (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'tonsIndie' }),
  PR('rk-k-punk', '🎸 Pop punk (real)', 'kit', 'ritmo', 0, 0.55, { kit: 'punkPop' }),
  PR('rk-k-post', '🎸 Post-rock meio-tempo (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'meioTempo' }),
];
LIBRARY.eletro = [
  PR('el-housebass', '🎛️ Baixo de house', 'elHouseBass', 'baixo', -1, 0.55),
  PR('el-deepbass', '🎛️ Baixo deep', 'elDeepBass', 'baixo', -1, 0.6),
  PR('el-reese', '🎛️ Baixo reese', 'elReese', 'drone', -1, 0.45),
  PR('el-stab', '🎛️ Stab de acorde', 'elStab', 'contratempo', 0, 0.4),
  PR('el-organ', '🎛️ Órgão de house', 'elOrgan', 'contratempo', 0, 0.4),
  PR('el-piano', '🎛️ Piano de house', 'elPianoHouse', 'acordes', 0, 0.45),
  PR('el-rhodes', '🎛️ Rhodes de deep house', 'elRhodes', 'acordes', 0, 0.45),
  PR('el-pad', '🎛️ Pad de deep house', 'elPad', 'drone', 0, 0.3),
  PR('el-chill', '🎛️ Pad chill', 'elChill', 'lenta', 0, 0.35),
  PR('el-pluck', '🎛️ Pluck melódico', 'elPluck', 'melodia', 0, 0.4),
  PR('el-lead', '🎛️ Lead supersaw', 'elLead', 'riff', 0, 0.35),
  PR('el-arp', '🎛️ Arpejo eletrônico', 'elArp', 'arpejo', 0, 0.35),
  PR('el-bell', '🎛️ Sino FM', 'elBell', 'gotas', 1, 0.35),
  PR('el-vox', '🎛️ Vozes cortadas', 'elVox', 'contratempo', 0, 0.35),
  PR('el-k-house', '🎛️ House clássico', 'kit', 'ritmo', 0, 0.55, { kit: 'house' }),
  PR('el-k-deep', '🎛️ Deep house', 'kit', 'ritmo', 0, 0.55, { kit: 'deepHouse' }),
  PR('el-k-tech', '🎛️ Tech house', 'kit', 'ritmo', 0, 0.55, { kit: 'techHouse' }),
  PR('el-k-techno', '🎛️ Techno', 'kit', 'ritmo', 0, 0.55, { kit: 'techno' }),
  PR('el-k-garage', '🎛️ Future garage', 'kit', 'ritmo', 0, 0.5, { kit: 'garage' }),
  PR('el-k-dnb', '🎛️ Drum & bass', 'kit', 'ritmo', 0, 0.5, { kit: 'dnb' }),
  PR('el-k-chill', '🎛️ Downtempo', 'kit', 'ritmo', 0, 0.5, { kit: 'chillout' }),
];
LIBRARY.reggae = [
  PR('rg-skank', '🎙️ Guitarra skank (real)', 'rGuitarraJazz', 'contratempo', 0, 0.5),
  PR('rg-baixo', '🎙️ Baixo reggae (real)', 'rBaixo', 'baixo', -1, 0.6),
  PR('rg-orgao', 'Órgão bubble', 'orgao', 'contratempo', 0, 0.6),
  PR('rg-piano', '🎙️ Piano skank (real)', 'rPiano', 'contratempo', 0, 0.4),
  PR('rg-gaita', '🎙️ Gaita/melódica (real)', 'rGaita', 'melodia', 0, 0.4),
  PR('rg-trompete', '🎙️ Metais (trompete real)', 'rTrompeteSurdina', 'riff', 0, 0.45),
  PR('rg-bateria', '🎙️ Bateria one drop (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'onedrop' }),
  PR('rg-maos', '🎙️ Percussão de mão (real)', 'kit', 'ritmo', 0, 0.4, { kit: 'maosReal' }),
  PR('rg-p-orgao', '🌞 Órgão bubble', 'rgOrgan', 'contratempo', 0, 0.6),
  PR('rg-p-skank', '🌞 Guitarra skank', 'rgSkank', 'contratempo', 0, 0.5),
  PR('rg-p-baixo', '🌞 Baixo grave de reggae', 'rgBass', 'baixo', -1, 0.6),
  PR('rg-p-melodica', '🌞 Melódica dub', 'rgMelodica', 'melodia', 0, 0.4),
  PR('rg-p-onedrop', '🌞 One drop (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'oneDrop' }),
  PR('rg-p-steppers', '🌞 Steppers (real)', 'kit', 'ritmo', 0, 0.5, { kit: 'steppers' }),
];
LIBRARY.classica = [
  PR('cl-p-grand', '🎹 Piano de concerto', 'clGrand', 'arpejo', 0, 0.5),
  PR('cl-p-intimo', '🎹 Piano íntimo (abafado)', 'clIntimo', 'melodia', 0, 0.45),
  PR('cl-p-brilho', '🎹 Piano brilhante', 'clBrilho', 'acordes', 0, 0.45),
  PR('cl-p-cravo', '🎹 Cravo barroco', 'clCravo', 'arpejo', 0, 0.45),
  PR('cl-p-harpa', '🎹 Harpa de concerto', 'clHarpa', 'cascata', 0, 0.45),
  PR('cl-p-quarteto', '🎹 Quarteto de cordas', 'clQuarteto', 'acordes', 0, 0.4),
  PR('cl-p-cello', '🎹 Violoncelo solo', 'clCello', 'melodia', -1, 0.4),
  PR('cl-p-orgao', '🎹 Órgão barroco', 'clOrgao', 'lenta', 0, 0.35),
  PR('cl-p-celesta', '🎹 Celesta (caixinha de música)', 'clCelesta', 'gotas', 1, 0.35),
  PR('cl-piano', '🎙️ Piano arpejado (real)', 'rPiano', 'arpejo', 0, 0.5),
  PR('cl-piano-mel', '🎙️ Piano melodia (real)', 'rPiano', 'melodia', 0, 0.4),
  PR('cl-violino', '🎙️ Violino solo (real)', 'rViolino', 'melodia', 0, 0.4),
  PR('cl-cordas', '🎙️ Naipe de violinos (real)', 'rCordas', 'acordes', 0, 0.4),
  PR('cl-cello', '🎙️ Violoncelos (real)', 'rCello', 'lenta', -1, 0.35),
  PR('cl-pizz', '🎙️ Pizzicato (real)', 'rPizz', 'ostinato', 0, 0.5),
  PR('cl-flauta', '🎙️ Flauta (real)', 'rFlauta', 'melodia', 0, 0.4),
  PR('cl-oboe', '🎙️ Oboé (real)', 'rOboe', 'melodia', 0, 0.4),
  PR('cl-clarinete', '🎙️ Clarinete (real)', 'rClarinete', 'melodia', -1, 0.4),
  PR('cl-trompa', '🎙️ Trompa (real)', 'rTrompa', 'lenta', -1, 0.35),
  PR('cl-harpa', '🎙️ Harpa (real)', 'rHarpa', 'arpejo', 0, 0.5),
  PR('cl-cravo', '🎙️ Cravo barroco (real)', 'rCravo', 'arpejo', 0, 0.5),
  PR('cl-glock', '🎙️ Glockenspiel (real)', 'rGlock', 'gotas', 0, 0.3),
];

export const ALL_PRESETS = Object.entries(LIBRARY).flatMap(([theme, list]) => list.map((p) => ({ ...p, theme })));
export const presetById = (id) => ALL_PRESETS.find((p) => p.id === id);

export function instName(c) {
  if (c.inst === 'kit') return KITS[c.kit]?.name || 'Percussão';
  return INSTRUMENTS[c.inst] || smpOf(c.inst)?.name || c.inst;
}

/** Configuração completa de um loop de instrumento a partir de um preset da biblioteca. */
export function instFromPreset(p, project = {}, seed) {
  const th = THEMES[p.theme] || THEMES.meditacao;
  return {
    name: p.name, theme: p.theme, inst: p.inst, kit: p.kit || null, pat: p.pat,
    key: project.key ?? 0, bpm: project.bpm ?? th.bpm, bars: p.bars || 4,
    scale: p.scale || th.scale, oct: p.oct, dens: p.dens,
    space: p.space ?? th.space, bright: p.bright ?? th.bright, lofi: p.lofi ?? th.lofi, swing: th.swing || 0,
    seed: seed ?? Math.floor(Math.random() * 1e9),
  };
}

/** Casas de 1/16 por compasso (v2.1: 3/4 = 12, 6/8 = 12, 7/8 = 14…; sem nada = 16). */
export const spbOf = (c) => (c?.spb > 0 ? c.spb : 16);
export const instLoopSeconds = (c) => Math.round(c.bars * spbOf(c) / 4 * 60 / c.bpm * SR) / SR;

// ------------------------------------------------------------------ composição
export function composeInst(c) {
  const th = THEMES[c.theme] || THEMES.meditacao;
  const r = rng(c.seed);
  const beat = 60 / c.bpm, bar = beat * 4, s16 = beat / 4;
  const L = instLoopSeconds(c);
  const tStep = (b, s) => b * bar + s * s16 + (s % 2 === 1 ? s16 * (c.swing || 0) * 0.5 : 0);
  const hum = (a = 0.008) => (r() - 0.5) * 2 * a;
  const key = 48 + (c.key || 0);
  const sc = SCALES[c.scale] || SCALES.penta;
  const prog = th.prog;
  const chords = Array.from({ length: c.bars }, (_, b) => { const [deg, q] = prog[b % prog.length]; return { root: key + deg, iv: Q[q] || Q.M }; });
  const octShift = 12 * (c.oct || 0);
  const notes = [];
  for (let o = -2; o < 5; o++) for (const iv of sc) notes.push(key + o * 12 + iv);
  const range = (lo, hi) => notes.filter((n) => n >= lo + octShift && n <= hi + octShift);
  const ev = [];
  const add = (t, n, d, vel) => ev.push({ t: t + hum(0.006), n, d, vel: Math.min(1, vel * (0.85 + r() * 0.15)) });
  const dens = c.dens ?? 0.5;
  const chordNotes = (ch, lo, hi) => {
    const out = [];
    for (let n = lo + octShift; n <= hi + octShift; n++) if (ch.iv.some((i) => ((n - ch.root - i) % 12 + 12) % 12 === 0)) out.push(n);
    return out;
  };
  if (Array.isArray(c.notes)) {
    // notas editadas à mão no piano roll / sequenciador
    for (const nt of c.notes) {
      if (nt.s >= c.bars * spbOf(c)) continue;
      const at = nt.s * s16 + (Math.floor(nt.s) % spbOf(c) % 2 === 1 ? s16 * (c.swing || 0) * 0.5 : 0);
      if (nt.drum) { const hr = c.human ? (r() - 0.5) : 0; ev.push({ t: at + hr * 0.014 * (c.human || 0), drum: nt.drum, roll: nt.r || 0, vel: Math.max(0.05, (nt.v ?? 0.8) * (1 + hr * 0.3 * (c.human || 0))) }); }
      else ev.push({ t: at, n: nt.n, d: Math.max(0.2, nt.d || 1) * s16, vel: nt.v ?? 0.7, nt });
    }
    for (const e of ev) e.t = ((e.t % L) + L) % L;
    return { L, ev };
  }
  switch (c.pat) {
    case 'melodia': case 'lenta': {
      const pool = range(62, 84);
      const slow = c.pat === 'lenta';
      const motif = [];
      for (let s = 0; s < 16; s++) {
        const p = slow ? (s % 8 === 0 ? 0.7 : s % 4 === 0 ? 0.25 : 0) : (s % 4 === 0 ? dens * 1.5 : s % 2 === 0 ? dens : dens * 0.35);
        if (r() < p) motif.push(s);
      }
      if (!motif.length) motif.push(0, 8);
      let idx = Math.floor(pool.length / 2);
      for (let b = 0; b < c.bars; b++) {
        if (b % 4 === 3 && r() < 0.5) continue;
        const steps = b % 2 ? motif.filter(() => r() < 0.85) : motif;
        steps.forEach((s, k) => {
          idx = Math.max(0, Math.min(pool.length - 1, idx + Math.round((r() - 0.5) * (slow ? 2.2 : 3))));
          const nextS = steps[k + 1] ?? 16;
          const d = Math.min(slow ? 8 : 4, (nextS - s) * 0.25 + (slow ? 1 : 0.2)) * beat;
          add(tStep(b, s), pool[idx], d, 0.6 + r() * 0.25);
        });
      }
      break;
    }
    case 'gotas': {
      const pool = range(67, 91);
      const count = Math.max(2, Math.round(c.bars * (0.5 + dens * 3)));
      for (let k = 0; k < count; k++) {
        const b = Math.floor(r() * c.bars), s = Math.floor(r() * 8) * 2;
        add(tStep(b, s), pool[Math.floor(r() * pool.length)], beat * 3, 0.4 + r() * 0.4);
      }
      break;
    }
    case 'cascata': {
      const pool = range(60, 86);
      for (let b = 0; b < c.bars; b++) {
        if (b % 2 === 1 && r() > 0.35 + dens * 0.6) continue;
        const start = Math.floor(r() * 8) * 2, len = 4 + Math.floor(r() * 6);
        let i = pool.length - 1 - Math.floor(r() * 4);
        for (let k = 0; k < len && start + k < 16; k++) { add(tStep(b, start + k), pool[Math.max(0, i)], beat * 1.5, 0.65 - k * 0.04); i -= 1 + (r() < 0.3 ? 1 : 0); }
      }
      break;
    }
    case 'arpejo': case 'dedilhado': case 'ostinato': {
      for (let b = 0; b < c.bars; b++) {
        const ch = chordNotes(chords[b], 55, 79);
        if (!ch.length) continue;
        const pat = c.pat === 'arpejo' ? [0, 1, 2, 3, 2, 1, 0, 2] : c.pat === 'dedilhado' ? [0, 2, 1, 3, 0, 2, 1, 4] : [0, 1, 0, 2, 0, 1, 0, 3];
        const stepEvery = c.pat === 'ostinato' ? 1 : 2;
        for (let s = 0, k = 0; s < 16; s += stepEvery, k++) {
          if (c.pat !== 'ostinato' && dens < 0.45 && s % 4 === 2 && r() < 0.5) continue;
          const n = ch[pat[k % pat.length] % ch.length];
          add(tStep(b, s), n, beat * (c.pat === 'ostinato' ? 0.3 : 1.6), (s % 4 === 0 ? 0.7 : 0.5));
        }
      }
      break;
    }
    case 'acordes': {
      const sust = dens < 0.55 || ['cordas', 'trompa', 'coro', 'coroGrave', 'orgaoIgreja', 'padEspacial', 'padEscuro', 'harmonium', 'pad', 'monocordio', 'tigelaCristal', 'dungchen', 'rCordas', 'rCello', 'rTrompa', 'rVibArco', 'rTacas', 'rSalterio'].includes(c.inst);
      for (let b = 0; b < c.bars; b++) {
        const ch = chordNotes(chords[b], 52, 74).slice(0, 5);
        if (sust) ch.forEach((n, k) => add(b * bar + k * 0.03, n, bar * 1.02, 0.5));
        else {
          ch.forEach((n, k) => add(tStep(b, 0) + k * 0.015, n, beat * 2.5, 0.6));
          if (r() < dens) ch.forEach((n, k) => add(tStep(b, 10) + k * 0.015, n, beat * 1.4, 0.45));
        }
      }
      break;
    }
    case 'drone': {
      const root = key - 12 + octShift + 12;
      for (let b = 0; b < c.bars; b += 2) { add(b * bar, root, bar * 2.05, 0.55); add(b * bar + 0.05, root + 7, bar * 2.05, 0.4); }
      break;
    }
    case 'baixo': case 'walking': {
      for (let b = 0; b < c.bars; b++) {
        const root = chords[b].root - 12 + octShift + 12, next = chords[(b + 1) % c.bars].root - 12 + octShift + 12;
        if (c.pat === 'walking') {
          const third = root + chords[b].iv[1];
          [root, third, root + 7, next + (r() < 0.5 ? 1 : -1)].forEach((n, k) => add(tStep(b, k * 4), n, beat * 0.9, k === 0 ? 0.85 : 0.7));
        } else {
          add(tStep(b, 0), root, beat * 2.2, 0.85);
          if (r() < dens) add(tStep(b, 10), r() < 0.5 ? root : root + 7, beat * 1.2, 0.7);
          if (r() < dens * 0.6) add(tStep(b, 14), next, beat * 0.4, 0.6);
        }
      }
      break;
    }
    case 'contratempo': {
      for (let b = 0; b < c.bars; b++) {
        const ch = chordNotes(chords[b], 55, 74).slice(0, 4);
        for (const s of [4, 12]) ch.forEach((n, k) => add(tStep(b, s) + k * 0.006, n, beat * 0.35, 0.6));
        if (r() < dens * 0.6) ch.forEach((n, k) => add(tStep(b, 14) + k * 0.006, n, beat * 0.25, 0.4));
      }
      break;
    }
    case 'riff': {
      const blues = [0, 3, 5, 6, 7, 10, 12];
      const base = key - 12 + octShift + 12;
      const riff = Array.from({ length: 6 }, () => [Math.floor(r() * 8) * 2, blues[Math.floor(r() * blues.length)]]).sort((a, b) => a[0] - b[0]);
      for (let b = 0; b < c.bars; b++) {
        const tr = chords[b].root - key;
        for (const [s, iv] of riff) add(tStep(b, s), base + tr + iv, beat * 0.45, s % 4 === 0 ? 0.8 : 0.6);
      }
      break;
    }
    case 'ritmo': {
      const kit = KITS[c.kit] || KITS.lofi;
      const pat = kit.p[Math.floor(r() * kit.p.length)];
      for (let b = 0; b < c.bars; b++) {
        for (const [drum, str] of Object.entries(pat)) {
          for (let s = 0; s < 16; s++) {
            const hv = hitVel(str[s]);
            let hit = hv > 0;
            if (!hit && dens > 0.6 && r() < (dens - 0.6) * 0.3) hit = true;
            if (hit && dens < 0.4 && s % 4 !== 0 && r() < (0.4 - dens)) hit = false;
            if (!hit) continue;
            ev.push({ t: tStep(b, s) + hum(0.005), drum, roll: hv ? hitRoll(str[s]) : 0, vel: (hv ? hv * 1.1 : 0.6) * (s % 4 === 0 ? 1 : 0.9) * (0.8 + r() * 0.2) });
          }
        }
      }
      break;
    }
  }
  if (!ev.length && c.inst !== 'kit') { const pool = range(60, 79); add(0, pool[Math.floor(pool.length / 2)] ?? key + 12, beat * 3, 0.6); }
  for (const e of ev) e.t = ((e.t % L) + L) % L;
  return { L, ev };
}

// ------------------------------------------------------------------ renderização
export async function renderInst(c) {
  if (!Tone) throw new Error('Tone.js não carregou');
  // som criado (Meus sons): usa a receita guardada no bloco durante esta renderização
  if (c.cdef && c.cdef.gen) {
    CUSTOM_RENDER[c.inst] = c.cdef;
    try { return await renderInst({ ...c, cdef: null, oct: Array.isArray(c.notes) ? c.oct : (c.oct || 0) + (c.cdef.oct || 0) }); } finally { delete CUSTOM_RENDER[c.inst]; }
  }
  const { L, ev } = composeInst(c);
  const n = Math.round(L * SR);
  const tail = Math.min(L * 3, 2 + c.space * 7 + 6);
  await preloadSamples([c.inst], ev.map((e) => e.drum).filter(Boolean));
  let lag = 0;
  const buf = await Tone.Offline(async () => {
    const master = new Tone.Gain(0.6);
    const hp = new Tone.Filter(30, 'highpass');
    master.connect(hp); hp.toDestination();
    const rev = new Tone.Reverb({ decay: 1.2 + c.space * 7, preDelay: 0.02, wet: 1 });
    await rev.ready;
    const ret = new Tone.Gain(0.1 + c.space * 0.8);
    rev.connect(ret); ret.connect(master);
    const dry = new Tone.Gain(1); dry.connect(master); dry.connect(rev);
    TUNING.a4 = c.tune || 440;
    const all = ev.map((e) => ({ ...e, t: e.t + 0.001 })).sort((a, b) => a.t - b.t);
    if (c.inst === 'kit') {
      const d = drumsFor(dry, { color: c.color !== undefined ? c.color : KITS[c.kit]?.color, pitch: c.pitch || 0, L, step: 15 / c.bpm });
      for (const e of all) d(e.drum, e.t, e.vel, e.roll);
    } else if (['baixo808'].includes(c.inst) && c.pat === 'baixo') {
      const b = makeBass('808', dry); let last = -1;
      for (const e of all) { if (e.t <= last) continue; last = e.t; b(e.n, e.t, e.d, e.vel); }
    } else if (Array.isArray(c.notes)) {
      // notas do Estúdio: com vibrato, bend, trinado, glissando e fades por nota
      const np = makeNotePlayer(Tone, c.inst, L, dry, c.notes, ((c.key % 12) + 12) % 12, SCALES[c.scale] || null);
      lag = np.lag;
      for (const e of all) np.play(e.nt || e, e.t + lag, e.d, e.vel);
    } else {
      const p = makeInstrument(c.inst, L, dry);
      for (const e of all) p(e.n, e.t, e.d, e.vel);
    }
  }, L + tail, 2, SR);
  const raw = buf.get();
  const ch = (k) => raw.getChannelData(Math.min(k, raw.numberOfChannels - 1)).slice();
  // dobra a cauda, alinha o atraso do Estúdio e aplica o acabamento num worker (v1.82: sem travar a tela)
  return finishLoop(ch(0), ch(1), n, { seed: c.seed, fx: { lofi: c.lofi || 0, warmth: 0.15, bright: c.bright ?? 0.6 } }, L, lag ? Math.round(lag * SR) : 0);
}

// ------------------------------------------------------------------ opções sem internet
/** Gera variações a partir de um texto ("flauta tranquila") sem usar a internet. */
export function localOptions(text, project, count = 4) {
  const t = (text || '').toLowerCase();
  const STOP = new Set(['quero', 'queria', 'som', 'sons', 'uma', 'umas', 'uns', 'com', 'para', 'que', 'mais', 'tipo', 'algo', 'instrumento', 'gostaria', 'preciso', 'bem', 'muito', 'pouco', 'meu', 'minha', 'faz', 'fazer', 'criar', 'tocando', 'estilo', 'tranquilo', 'tranquila', 'calmo', 'calma', 'suave']);
  const words = t.normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
  const score = (p) => {
    const hay = (p.name + ' ' + instName(p) + ' ' + THEMES[p.theme].name + ' ' + PATTERNS[p.pat]).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return words.reduce((s, w) => s + (hay.includes(w) ? 2 : hay.includes(w.slice(0, 4)) ? 1 : 0), 0);
  };
  let ranked = ALL_PRESETS.map((p) => [score(p), Math.random(), p]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  if (!ranked[0] || ranked[0][0] === 0) ranked = ranked.sort((a, b) => a[1] - b[1]);
  const calm = /calm|tranq|suave|lent|dorm|sono|relax|medit|paz/.test(t);
  const lively = /anim|rapid|energ|dan|agit|forte/.test(t);
  const out = [];
  const best = ranked.filter((x) => x[0] === ranked[0][0]).map((x) => x[2]);
  const pool = best.length >= 2 ? best : ranked.slice(0, 6).map((x) => x[2]);
  for (let k = 0; k < count; k++) {
    const p = pool[k % pool.length];
    const c = instFromPreset(p, project);
    if (calm) { c.dens = Math.max(0.15, c.dens - 0.2); c.space = Math.min(1, c.space + 0.1); if (c.pat === 'melodia' && k % 2) c.pat = 'lenta'; }
    if (lively) c.dens = Math.min(0.9, c.dens + 0.2);
    if (k >= pool.length || pool.length === 1) { c.oct = (c.oct || 0) + [0, 1, -1, 0][k % 4]; c.dens = Math.max(0.15, Math.min(0.9, c.dens + (Math.random() - 0.5) * 0.3)); }
    c.name = p.name + (k >= pool.length ? ' · variação ' + (k + 1) : '');
    out.push(c);
  }
  return out;
}

/** Converte a composição automática em notas editáveis (passos de 1/16). */
export function notesFromAuto(c) {
  const { ev } = composeInst({ ...c, notes: undefined, swing: 0 });
  const s16 = 60 / c.bpm / 4;
  return ev.map((e) => (e.drum ? { s: Math.round(e.t / s16) % (c.bars * 16), drum: e.drum, v: +e.vel.toFixed(2), ...(e.roll > 1 ? { r: e.roll } : {}) }
    : { s: Math.round(e.t / s16) % (c.bars * 16), n: e.n, d: Math.max(1, Math.round(e.d / s16)), v: +e.vel.toFixed(2) }));
}
export const DRUM_NAMES = { kHouse: 'Bumbo de house', hatE: 'Chimbal eletrônico', hatEO: 'Chimbal aberto eletrônico', rideE: 'Prato eletrônico', riser: 'Subida (efeito)', drop: 'Queda grave (efeito)', rOKick: 'Bumbo de rock', rOSnare: 'Caixa de rock', rORim: 'Caixa com aro (rimshot)', rOSide: 'Aro da caixa', rOHat: 'Chimbal fechado (rock)', rOHatH: 'Chimbal meio aberto', rOHatO: 'Chimbal aberto (rock)', rOTomH: 'Tom agudo', rOTomM: 'Tom médio', rOTomF: 'Surdo da bateria', rOCrash: 'Prato de ataque', rORide: 'Prato de condução', rORideB: 'Cúpula do ride', rOChina: 'Prato china', rSSurdo: 'Surdo de primeira', rSSurdoM: 'Surdo abafado', rSRepique: 'Repique / tantã', rSZabumba: 'Zabumba', tamborim: 'Tamborim', cuicaA: 'Cuíca (sobe)', cuicaG: 'Cuíca (desce)', kick: 'Bumbo', snare: 'Caixa', hat: 'Chimbal', hatf: 'Chimbal pé', ride: 'Prato ride', brush: 'Escovinha', clap: 'Palmas', rim: 'Aro', snap: 'Estalo', shaker: 'Chocalho', maraca: 'Maracá', tom: 'Tom', frame: 'Tambor xamânico', taiko: 'Taiko', timp: 'Tímpano', bongo: 'Bongô', na: 'Tabla (na)', ge: 'Tabla (ge)',
  rKick: 'Bumbo (real)', rSnare: 'Caixa (real)', rRim: 'Aro (real)', rHat: 'Chimbal (real)', rHatO: 'Chimbal aberto (real)', rRide: 'Prato (real)',
  rConga: 'Conga (real)', rCongaG: 'Tumbadora (real)', rBongo: 'Bongô agudo (real)', rBongoG: 'Bongô grave (real)', rDarbDum: 'Darbuka dum (real)', rDarbTek: 'Darbuka tek (real)',
  rFrame: 'Tambor de moldura (real)', rFrameM: 'Moldura abafado (real)', rCajon: 'Cajón grave (real)', rCajonS: 'Cajón agudo (real)', rShaker: 'Chocalho (real)',
  rTamb: 'Pandeirola (real)', rTriang: 'Triângulo (real)', rClaves: 'Claves (real)', rCowbell: 'Cowbell (real)', rWood: 'Bloco de madeira (real)', rLog: 'Tambor de fenda grave (real)', rLogH: 'Tambor de fenda agudo (real)',
  manjira: 'Manjira', damaru: 'Damaru', mThom: 'Mridangam (thom)', mTa: 'Mridangam (ta)',
  rLKick: 'Bumbo lo-fi (real)', rLKickP: 'Bumbo encorpado (real)', rLSnare: 'Caixa lo-fi (real)', rLSnareM: 'Caixa abafada (real)', rLRim: 'Aro lo-fi (real)', rLRimS: 'Caixa com aro forte (real)',
  rLHat: 'Chimbal lo-fi (real)', rLHatH: 'Chimbal meio aberto (real)', rLHatO: 'Chimbal aberto lo-fi (real)', rLHatP: 'Chimbal de pé (real)', rLRide: 'Prato ride lo-fi (real)', rLTom: 'Tom grave (real)', rLTomH: 'Tom agudo (real)',
  rBKick: 'Bumbo boom bap (real)', rBSnare: 'Caixa boom bap (real)', rBSide: 'Aro boom bap (real)', rBBrush: 'Escovinha na caixa (real)', rBStir: 'Escovinha girando (real)', rBHat: 'Chimbal boom bap (real)', rBHatB: 'Chimbal com escovinha (real)',
  rJKick: 'Bumbo de jazz (real)', rJSnare: 'Caixa de jazz (real)', rJSide: 'Aro de bossa (real)', rJRide: 'Prato ride de jazz (real)', rJRideB: 'Cúpula do ride (real)', rJHatP: 'Chimbal de pé de jazz (real)', rJHat: 'Chimbal de jazz (real)', rBRideB: 'Ride com escovinha (real)',
  rPCabasa: 'Cabaça / afoxé (real)', rPGuiro: 'Reco-reco / guiro (real)', rPAgogoH: 'Agogô agudo (real)', rPAgogoL: 'Agogô grave (real)', rPTriM: 'Triângulo abafado (real)', rSWKick: 'Bumbo anos 80 (real, sala)', rSWSnare: 'Caixa gigante anos 80 (real)', rSWTomH: 'Tom agudo de sala (real)', rSWTomL: 'Tom grave de sala (real)', rSWCrash: 'Prato de ataque (real)', rPTamb: 'Pandeirola (real)', rPCowbell: 'Cowbell (real)', rPClaves: 'Claves (real)',
  rRRim: 'Caixa rimshot de reggae (real)', rRHatH: 'Chimbal meio aberto (real)', rRHatO: 'Chimbal aberto (real)', rRBongoH: 'Bongô agudo (real)', rRBongoL: 'Bongô grave (real)', rRTumba: 'Tumbadora (real)', rRVibra: 'Vibraslap (real)',
  rCBoom: 'Bumbo gigante de cinema (real)', rCTomG: 'Tambor épico grave (real)', rCTomM: 'Tambor épico médio (real)', rCSnare: 'Caixa de cinema (real)', rCSnareM: 'Caixa marcial com feltro (real)', rCCrash: 'Prato com baqueta (real)', rCSwell: 'Prato invertido / subida (real)', rCMetal: 'Impacto metálico (real)', rPBellTree: 'Árvore de sinos (real)',
  kTrap: 'Bumbo de trap', hatT: 'Chimbal de trap', hatTO: 'Chimbal aberto de trap', clapT: 'Palmas de trap', snareT: 'Caixa de trap', cow: 'Cowbell 808', kick80: 'Bumbo eletrônico anos 80', snare80: 'Caixa eletrônica anos 80', tom80H: 'Tom eletrônico agudo', tom80L: 'Tom eletrônico grave',
  rPGanza: 'Ganzá (real)',
  kickSoft: 'Bumbo macio', kick808: 'Bumbo 808 longo', snapLo: 'Estalo de dedo', clapLo: 'Palmas abafadas', snareLo: 'Caixa abafada', vinyl: 'Clique de vinil' };
