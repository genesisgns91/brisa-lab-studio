// Brisa Lab Studio — instrumentos organizados por tipo (flauta, ocarina, acordeon, sax, baixo…),
// cada um com várias variações prontas (melodia, notas longas, arpejo, jazz, oriental…).
import { INSTRUMENTS } from './music.js';
import { CUSTOM_INST } from './inst-defs.js';

export const INST_TYPES = [
  { id: 'lofi', name: 'Lo-fi hip hop', icon: '🎧', insts: ['lfRhodes', 'lfPiano', 'lfPianoFelt', 'lfRhodesSynth', 'lfGuitar', 'lfNylon', 'lfVibra', 'lfKalimba', 'lfMusicBox', 'lfHarp', 'lfSax', 'lfTrumpet', 'lfFlute', 'lfStrings', 'lfChoir', 'lfPad', 'lfSynthPad', 'lfLead'] },
  { id: 'lofiGrave', name: 'Lo-fi: baixos', icon: '🎧', bass: true, insts: ['lfBass', 'lfBassE', 'lfSub'] },
  { id: 'jazz', name: 'Jazz e bossa nova', icon: '🎷', insts: ['jzPiano', 'jzPianoSoft', 'jzRhodes', 'jzOrgan', 'jzGuitar', 'bsViolao', 'jzSax', 'jzTrumpet', 'jzTrombone', 'jzClarinet', 'bsFlute', 'jzVibra', 'bsStrings', 'bsVoices'] },
  { id: 'jazzGrave', name: 'Jazz: baixos', icon: '🎷', bass: true, insts: ['jzBass', 'jzBassE'] },
  { id: 'trap', name: 'Trap e R&B', icon: '💎', insts: ['tpBell', 'tpPluck', 'tpPiano', 'tpFlute', 'tpPizz', 'tpStrings', 'tpChoir', 'tpPad', 'rbRhodes', 'rbGuitar', 'rbPad', 'rbLead'] },
  { id: 'trapGrave', name: 'Trap e R&B: graves (808)', icon: '💎', bass: true, insts: ['tp808', 'tp808D', 'tpSub', 'rbBass'] },
  { id: 'synth', name: 'Synthwave (anos 80)', icon: '🌆', insts: ['swLead', 'swPad', 'swBrass', 'swArp', 'swEP', 'swBell', 'swChoir', 'swStrings', 'swVapor'] },
  { id: 'cine', name: 'Cinema e ambiente', icon: '🎬', insts: ['cnStrings', 'cnStringsSoft', 'cnHorn', 'cnBrass', 'cnPiano', 'cnPianoFar', 'cnHarp', 'cnGlock', 'cnChoir', 'cnChoirPad', 'cnBowPad', 'cnVibBow', 'cnShimmer', 'cnBell', 'cnPulse'] },
  { id: 'cineGrave', name: 'Cinema: graves e drones', icon: '🎬', bass: true, insts: ['cnCello', 'cnSub', 'cnDrone'] },
  { id: 'reggae', name: 'Reggae e afrobeat', icon: '🌞', insts: ['rgOrgan', 'rgSkank', 'rgPiano', 'rgMelodica', 'rgHorns', 'afSax', 'afTrumpet', 'afGuitar', 'afHighlife', 'afKalimba', 'afBalafon', 'afKora', 'afPad'] },
  { id: 'eletro', name: 'Eletrônica e house', icon: '🎛️', insts: ['elStab', 'elOrgan', 'elPianoHouse', 'elRhodes', 'elPad', 'elChill', 'elPluck', 'elLead', 'elArp', 'elBell', 'elVox'] },
  { id: 'eletroGrave', name: 'Eletrônica: baixos', icon: '🎛️', bass: true, insts: ['elHouseBass', 'elDeepBass', 'elReese'] },
  { id: 'pop', name: 'Pop, disco e funk soul', icon: '🎤', insts: ['poPiano', 'poSynth', 'poPluck', 'poLead', 'poGuitar', 'poStrings', 'poBrass', 'poClav', 'poVox'] },
  { id: 'popGrave', name: 'Pop: baixos', icon: '🎤', bass: true, insts: ['poBass', 'poSlap', 'poSynBass'] },
  { id: 'baile', name: 'Funk, sertanejo e latina', icon: '🔥', insts: ['baFlauta', 'baSirene', 'baPluck', 'baMarimba', 'baSanfona', 'baViolao', 'baViola', 'baGuitar', 'baTecla', 'baPiano', 'baTrompete'] },
  { id: 'baileGrave', name: 'Funk e sertanejo: graves', icon: '🔥', bass: true, insts: ['baGrave', 'baBaixo', 'baSub'] },
  { id: 'pista', name: 'EDM, metal e country', icon: '⚡', insts: ['piSuper', 'piTrance', 'piGate', 'piScream', 'meGuitar', 'meLead', 'coBanjo', 'coGuitar', 'coTwang', 'coFiddle'] },
  { id: 'pistaGrave', name: 'EDM e metal: baixos', icon: '⚡', bass: true, insts: ['piBass', 'piAcid', 'piWobble', 'meBass'] },
  { id: 'rock', name: 'Rock e indie', icon: '🎸', insts: ['rkClean', 'rkJangle', 'rkCrunch', 'rkDist', 'rkLead', 'rkTrem', 'rkAcoustic', 'rkOrgan', 'rkPiano', 'rkSynth', 'rkStrings', 'rkGlock'] },
  { id: 'rockGrave', name: 'Rock: baixos', icon: '🎸', bass: true, insts: ['rkBass', 'rkBassDrive'] },
  { id: 'classico', name: 'Piano solo e clássico', icon: '🎹', insts: ['clGrand', 'clIntimo', 'clBrilho', 'clCravo', 'clHarpa', 'clViolino', 'clCello', 'clQuarteto', 'clPizz', 'clFlauta', 'clOboe', 'clClarinete', 'clTrompa', 'clOrgao', 'clCelesta'] },
  { id: 'brasil', name: 'Samba, MPB e forró', icon: '🪇', insts: ['brCavaco', 'brViolao', 'brSanfona', 'brFlauta', 'brClarinete', 'brTrombone', 'brPiano', 'brRhodes', 'brCordas', 'brVozes'] },
  { id: 'brasilGrave', name: 'Samba e forró: baixos', icon: '🪇', bass: true, insts: ['brBaixo', 'brViolao7'] },
  { id: 'gospel', name: 'Gospel e louvor', icon: '🙏', insts: ['gsPiano', 'gsPianoAmb', 'gsPad', 'gsShimmer', 'gsOrgan', 'gsChurch', 'gsChoir', 'gsChoirPad', 'gsGuitar', 'gsEGuitar', 'gsStrings', 'gsRhodes'] },
  { id: 'gospelGrave', name: 'Louvor: baixo', icon: '🙏', bass: true, insts: ['gsBass'] },
  { id: 'reggaeGrave', name: 'Reggae e afro: baixos', icon: '🌞', bass: true, insts: ['rgBass', 'rgSub', 'afBass', 'afLog'] },
  { id: 'synthGrave', name: 'Synthwave: baixos', icon: '🌆', bass: true, insts: ['swBass'] },
  { id: 'flautas', name: 'Flautas', icon: '🪈', insts: ['rFlauta', 'flauta', 'flautaDoce', 'bansuri', 'flautaNativa', 'flautaPa', 'shakuhachi', 'quena', 'siku', 'flautaBambu', 'rBansuri', 'rFlautaBambu', 'rDizi', 'rXiao', 'rFlautaPa', 'rFlautaDoce'] },
  { id: 'ocarina', name: 'Ocarina', icon: '🥚', insts: ['rOcarina', 'ocarina'] },
  { id: 'foles', name: 'Acordeon e gaita', icon: '🪗', insts: ['acordeon', 'acordeonSuave', 'bandoneon', 'melodica', 'rGaita', 'gaita', 'harmonium', 'rSanfona', 'rHarmonio', 'rGaitaFoles'] },
  { id: 'sax', name: 'Saxofone', icon: '🎷', insts: ['rSax', 'sax', 'saxSoprano'] },
  { id: 'metais', name: 'Trompete e metais', icon: '🎺', insts: ['rTrompeteSurdina', 'trompete', 'rTrombone', 'rTrompa', 'trompa', 'dungchen'] },
  { id: 'madeiras', name: 'Clarinete e oboé', icon: '🎶', insts: ['rClarinete', 'clarinete', 'rOboe', 'rShehnai', 'gyaling'] },
  { id: 'baixo', name: 'Baixo', icon: '🎸', bass: true, insts: ['rBaixo', 'rContrabaixo', 'contrabaixo', 'baixoEletrico', 'baixo808', 'rCello', 'violoncelo'] },
  { id: 'harpa', name: 'Harpa', icon: '🪉', insts: ['rHarpa', 'rHarpaCelta', 'harpa', 'harpaDrone', 'koto', 'rSalterio', 'rLira', 'rKora'] },
  { id: 'piano', name: 'Piano e teclas', icon: '🎹', insts: ['rPiano', 'piano', 'rRhodes', 'epiano', 'rCravo', 'cravo', 'orgao', 'orgaoIgreja', 'rOrgaoTubos'] },
  { id: 'violao', name: 'Violão e guitarra', icon: '🎸', insts: ['rViolao', 'rViolaoNylon', 'rUkulele', 'violao', 'rGuitarraJazz', 'guitarra', 'guitarraBlues'] },
  { id: 'cordas', name: 'Violino e cordas', icon: '🎻', insts: ['rViolino', 'rErhu', 'violino', 'rCordas', 'cordas', 'rPizz', 'pizzicato', 'sarangi'] },
  { id: 'sinos', name: 'Sinos e kalimba', icon: '🔔', insts: ['rKalimba', 'kalimba', 'rSinosMao', 'rSinosTub', 'sinosTub', 'sinos', 'celesta', 'caixinhaMusica', 'rGlock'] },
  { id: 'metalofones', name: 'Vibrafone e marimba', icon: '🎼', insts: ['rVibra', 'vibrafone', 'rVibArco', 'rMarimba', 'rBalafon', 'marimba'] },
  { id: 'meditativos', name: 'Handpan e tigelas', icon: '🧘', insts: ['rHang', 'handpan', 'hang', 'steelTongue', 'tigela', 'tigelaHimalaia', 'tigelaCristal', 'rTacas'] },
  { id: 'drones', name: 'Drones e tanpura', icon: '🕉️', drone: true, insts: ['tanpura', 'monocordio', 'didg', 'harmonium', 'padEscuro'] },
  { id: 'mundo', name: 'Sitar, santoor e mundo', icon: '🪕', insts: ['rSitar', 'sitar', 'santoor', 'sarod', 'rudraVeena', 'rTaisho', 'rDanTranh', 'rKhim', 'koto'] },
  { id: 'vozes', name: 'Vozes e pads', icon: '🎤', insts: ['rCoroVoz', 'rPadNewAge', 'rPadArco', 'rPadCoral', 'coro', 'coroGrave', 'pad', 'padEspacial', 'padEscuro', 'synth'] },
];

// instrumentos que tocam bem acordes (polifônicos)
const POLY = new Set(['elStab', 'elOrgan', 'elPianoHouse', 'elRhodes', 'elPad', 'elChill', 'elPluck', 'elLead', 'elBell', 'elVox', 'rkClean', 'rkJangle', 'rkCrunch', 'rkDist', 'rkTrem', 'rkAcoustic', 'rkOrgan', 'rkPiano', 'rkSynth', 'rkStrings', 'clGrand', 'clIntimo', 'clBrilho', 'clCravo', 'clHarpa', 'clQuarteto', 'clOrgao', 'brCavaco', 'brViolao', 'brSanfona', 'brPiano', 'brRhodes', 'brCordas', 'brVozes', 'gsPiano', 'gsPianoAmb', 'gsPad', 'gsShimmer', 'gsOrgan', 'gsChurch', 'gsChoir', 'gsChoirPad', 'gsGuitar', 'gsEGuitar', 'gsStrings', 'gsRhodes', 'rgOrgan', 'rgSkank', 'rgPiano', 'afGuitar', 'afHighlife', 'afKora', 'afPad', 'cnStrings', 'cnStringsSoft', 'cnHorn', 'cnPiano', 'cnPianoFar', 'cnHarp', 'cnChoir', 'cnChoirPad', 'cnBowPad', 'cnVibBow', 'cnShimmer', 'cnDrone', 'tpPiano', 'tpStrings', 'tpChoir', 'tpPad', 'tpPluck', 'tpPizz', 'rbRhodes', 'rbGuitar', 'rbPad', 'swPad', 'swBrass', 'swEP', 'swChoir', 'swStrings', 'swVapor', 'swArp', 'jzPiano', 'jzPianoSoft', 'jzRhodes', 'jzOrgan', 'jzGuitar', 'bsViolao', 'jzVibra', 'bsStrings', 'bsVoices', 'lfRhodes', 'lfPiano', 'lfPianoFelt', 'lfRhodesSynth', 'lfGuitar', 'lfNylon', 'lfVibra', 'lfKalimba', 'lfHarp', 'lfStrings', 'lfChoir', 'lfPad', 'lfSynthPad', 'rRhodes', 'rViolaoNylon', 'rUkulele', 'rHarmonio', 'rSanfona', 'rOrgaoTubos', 'rHarpaCelta', 'rLira', 'rKora', 'rDanTranh', 'rKhim', 'rTaisho', 'rHang', 'rCoroVoz', 'rPadNewAge', 'rPadArco', 'rPadCoral', 'rPiano', 'piano', 'epiano', 'rCravo', 'cravo', 'orgao', 'orgaoIgreja', 'rHarpa', 'harpa', 'koto', 'rViolao', 'violao', 'rGuitarraJazz', 'guitarra',
  'guitarraBlues', 'acordeon', 'acordeonSuave', 'bandoneon', 'harmonium', 'rCordas', 'cordas', 'rPizz', 'pizzicato', 'rKalimba', 'kalimba', 'rVibra', 'vibrafone', 'rMarimba', 'marimba',
  'celesta', 'caixinhaMusica', 'santoor', 'rSitar', 'sitar', 'rSalterio', 'handpan', 'hang', 'steelTongue', 'coro', 'pad', 'padEspacial', 'rSinosMao']);

const V = (name, pat, theme, dens, extra = {}) => ({ name, pat, theme, dens, ...extra });
const MELODIC = [
  V('Melodia calma', 'melodia', 'meditacao', 0.45),
  V('Notas longas (alap)', 'lenta', 'ambiente', 0.3),
  V('Frase de jazz', 'melodia', 'jazz', 0.55),
  V('Melancólica', 'melodia', 'gotico', 0.45),
  V('Oriental (zen)', 'lenta', 'oriental', 0.35),
  V('Indiana (raga)', 'melodia', 'indiano', 0.5),
  V('Notas esparsas', 'gotas', 'ambiente', 0.25),
  V('Blues', 'melodia', 'blues', 0.5),
  V('Ostinato lo-fi', 'ostinato', 'hiphop', 0.55),
  V('Andina / xamânica', 'melodia', 'indigena', 0.45),
];
const POLY_V = [
  V('Acordes suaves', 'acordes', 'classica', 0.5),
  V('Arpejo', 'arpejo', 'meditacao', 0.5),
  V('Dedilhado', 'dedilhado', 'acustico', 0.55),
  V('Cascata', 'cascata', 'ambiente', 0.4),
  V('Acordes lo-fi', 'acordes', 'hiphop', 0.5),
  V('Acordes de jazz', 'acordes', 'jazz', 0.5),
];
const BASS_V = [
  V('Linha simples', 'baixo', 'hiphop', 0.5, { oct: -1 }),
  V('Caminhante (jazz)', 'walking', 'jazz', 0.6, { oct: -1 }),
  V('Blues', 'walking', 'blues', 0.6, { oct: -1 }),
  V('Reggae', 'baixo', 'reggae', 0.6, { oct: -1 }),
  V('Notas longas graves', 'lenta', 'ambiente', 0.3, { oct: -1 }),
  V('Drone grave', 'drone', 'meditacao', 0.5, { oct: -1 }),
];
const DRONE_V = [
  V('Drone contínuo', 'drone', 'meditacao', 0.5, { oct: -1 }),
  V('Drone indiano', 'drone', 'indiano', 0.5, { oct: -1 }),
  V('Notas longas', 'lenta', 'tibetano', 0.3, { oct: -1 }),
  V('Drone sombrio', 'drone', 'gotico', 0.5, { oct: -1 }),
];

export const instTypeName = (id) => INSTRUMENTS[id] || id;

/** Variações para um instrumento. Devolve presets no formato da biblioteca. */
export function variantsFor(typeId, inst) {
  const t = INST_TYPES.find((x) => x.id === typeId);
  const role = CUSTOM_INST[inst]?.role;
  const list = role === 'baixo' ? BASS_V : role === 'drone' ? DRONE_V : role === 'pad' || role === 'dedilhado' ? [...POLY_V, ...MELODIC.slice(0, 6)]
    : t?.bass ? BASS_V : t?.drone ? DRONE_V : POLY.has(inst) ? [...POLY_V, ...MELODIC.slice(0, 6)] : MELODIC;
  const clean = (instTypeName(inst) || '').replace(/^🎙️ /, '');
  return list.map((v, i) => ({ id: `tipo-${inst}-${i}`, name: `${clean} · ${v.name}`, inst, pat: v.pat, theme: v.theme, dens: v.dens, oct: v.oct ?? 0, vname: v.name }));
}

/** Tipos com os instrumentos que existem nesta versão. */
export function availableTypes() {
  return INST_TYPES.map((t) => ({ ...t, insts: t.insts.filter((i) => INSTRUMENTS[i]) })).filter((t) => t.insts.length);
}
