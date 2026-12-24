// Brisa Lab Studio — pacotes Pop e disco, Baile e latina (funk, sertanejo, reggaeton…) e Pista e peso
// (EDM, trance, dubstep, metal, country). v2.1.
// Instrumentos: sintetizadores por código (gen) ou timbres derivados das gravações reais CC0 já incluídas (base).

export const POP_INST = {
  poPiano: { name: 'Piano pop (brilhante)', base: 'rPiano', hp: 110, lp: 12000, sat: 0.08, vol: 0 },
  poSynth: { name: 'Sintetizador pop (acordes)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 16], env: [0.01, 0.35, 0.55, 0.3], lp: 3600, chorus: 0.35, vol: -4 }, hp: 160 },
  poPluck: { name: 'Pluck pop', gen: { type: 'synth', osc: 'fatsquare', fat: [2, 10], env: [0.002, 0.4, 0, 0.35], lp: 3800, q: 1.4, vol: 4 }, hp: 220 },
  poLead: { name: 'Assobio sintético (lead pop)', gen: { type: 'synth', osc: [1, 0.12, 0.04], env: [0.03, 0.2, 0.8, 0.2], vib: [5.5, 0.08], lp: 6000, vol: -9 }, hp: 250 },
  poGuitar: { name: 'Guitarra funk (chacundum)', base: 'rGuitarraJazz', hp: 420, lp: 8500, chorus: 0.15, vol: 0 },
  poStrings: { name: 'Cordas de disco', base: 'rCordas', hp: 260, lp: 9500, vol: 4 },
  poBrass: { name: 'Naipe de metais pop', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 12], env: [0.03, 0.2, 0.7, 0.12], lp: 3000, q: 1, vol: -8 }, hp: 200 },
  poClav: { name: 'Clavinet (funk e soul)', gen: { type: 'pluck', pluck: [1, 5200, 0.975, 6000], cheby: 0.18, vol: 6 }, hp: 180 },
  poVox: { name: 'Vozes de refrão (oh-oh)', base: 'rCoroVoz', hp: 220, lp: 7500, chorus: 0.25, vol: 0 },
  poBass: { name: 'Baixo pop (redondo)', base: 'rBaixo', hp: 34, lp: 2200, sat: 0.12, vol: 3 },
  poSlap: { name: 'Baixo de disco e funk', base: 'rBaixo', hp: 45, lp: 5200, sat: 0.22, vol: 2 },
  poSynBass: { name: 'Baixo sintético pop', gen: { type: 'synth', osc: 'fatsawtooth', fat: [2, 7], env: [0.004, 0.25, 0.6, 0.12], lp: 800, q: 1.4, vol: 5 }, hp: 30 },
};
export const BAILE_INST = {
  baFlauta: { name: 'Flautinha de funk', gen: { type: 'synth', osc: [1, 0.35, 0.1], env: [0.008, 0.12, 0.55, 0.08], breath: [0.02, 2200], lp: 6500, vol: -6 }, hp: 300 },
  baSirene: { name: 'Sirene de baile', gen: { type: 'synth', osc: 'square', env: [0.01, 0.2, 0.8, 0.15], vib: [6.5, 0.5], lp: 2600, vol: -18 }, hp: 300 },
  baPluck: { name: 'Pluck de reggaeton', gen: { type: 'synth', osc: 'fattriangle', fat: [2, 12], env: [0.002, 0.3, 0.05, 0.25], lp: 3600, chorus: 0.25, vol: 8 }, hp: 220 },
  baMarimba: { name: 'Marimba tropical', base: 'rMarimba', hp: 160, lp: 8000, vol: 0 },
  baSanfona: { name: 'Sanfona de sertanejo e piseiro', base: 'rSanfona', hp: 160, lp: 7500, chorus: 0.12, vol: 0 },
  baViolao: { name: 'Violão de sertanejo (aço)', base: 'rViolao', hp: 110, lp: 9500, chorus: 0.12, vol: 1 },
  baViola: { name: 'Viola caipira (cordas dobradas)', base: 'rViolao', hp: 260, lp: 10500, chorus: 0.55, vol: 3 },
  baGuitar: { name: 'Guitarra de sertanejo (solo limpo)', base: 'rGuitarraJazz', hp: 180, lp: 7500, sat: 0.18, chorus: 0.2, vol: 2 },
  baTecla: { name: 'Teclado de piseiro', gen: { type: 'synth', osc: 'fatsquare', fat: [2, 9], env: [0.004, 0.18, 0.35, 0.08], lp: 3200, vol: -2 }, hp: 220 },
  baPiano: { name: 'Piano de salsa e latina', base: 'rPiano', hp: 160, lp: 10500, sat: 0.1, vol: 0 },
  baTrompete: { name: 'Trompete latino (surdina)', base: 'rTrompeteSurdina', hp: 220, lp: 9000, vol: 0 },
  baGrave: { name: 'Grave de funk (tamborzão)', gen: { type: 'synth', osc: 'sine', env: [0.003, 0.5, 0.25, 0.15], dist: 0.3, vol: -4 }, hp: 30 },
  baBaixo: { name: 'Baixo de sertanejo', base: 'rBaixo', hp: 34, lp: 1700, sat: 0.08, vol: 2 },
  baSub: { name: 'Grave de reggaeton', gen: { type: 'synth', osc: 'triangle', env: [0.004, 0.4, 0.55, 0.12], lp: 520, dist: 0.12, vol: -5 }, hp: 28 },
};
export const PISTA_INST = {
  piSuper: { name: 'Supersaw de festival', gen: { type: 'synth', osc: 'fatsawtooth', fat: [7, 38], env: [0.008, 0.3, 0.75, 0.3], lp: 8000, chorus: 0.3, vol: -6 }, hp: 180 },
  piTrance: { name: 'Lead de trance', gen: { type: 'synth', osc: 'fatsawtooth', fat: [5, 26], env: [0.004, 0.25, 0.5, 0.25], lp: 5600, q: 1.2, vol: -3 }, hp: 220 },
  piAcid: { name: 'Baixo ácido (303)', gen: { type: 'synth', osc: 'sawtooth', env: [0.003, 0.14, 0.3, 0.05], lp: 1100, q: 9, dist: 0.2, vol: 0 }, hp: 40 },
  piWobble: { name: 'Baixo wobble (dubstep)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 20], env: [0.005, 0.2, 0.95, 0.1], lp: 1300, q: 3, trem: [6, 0.85], dist: 0.35, vol: 1 }, hp: 35 },
  piBass: { name: 'Baixo de EDM', gen: { type: 'synth', osc: 'fatsquare', fat: [2, 6], env: [0.003, 0.2, 0.6, 0.1], lp: 700, q: 1.6, dist: 0.15, vol: 4 }, hp: 30 },
  piGate: { name: 'Acorde picotado (gate)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [4, 22], env: [0.002, 0.1, 0.6, 0.05], lp: 4500, vol: 0 }, hp: 200 },
  piScream: { name: 'Lead agressivo', gen: { type: 'synth', osc: 'fatsquare', fat: [3, 24], env: [0.004, 0.2, 0.8, 0.12], lp: 4200, q: 2.5, dist: 0.45, vol: -13 }, hp: 250 },
  meGuitar: { name: 'Guitarra de metal (base)', base: 'rGuitarraJazz', hp: 95, drive: 1, lp: 4400, sat: 0.3, vol: -7 },
  meLead: { name: 'Guitarra de metal (solo)', base: 'rGuitarraJazz', hp: 260, drive: 0.95, lp: 6200, chorus: 0.12, vol: -6 },
  meBass: { name: 'Baixo de metal', base: 'rBaixo', hp: 45, drive: 0.6, lp: 3200, vol: 0 },
  coBanjo: { name: 'Banjo country', gen: { type: 'pluck', pluck: [1.4, 6500, 0.98, 7500], formants: [[850, 2, 6]], vol: 5 }, hp: 220 },
  coGuitar: { name: 'Violão country', base: 'rViolao', hp: 130, lp: 11000, vol: 1 },
  coTwang: { name: 'Guitarra country (twang)', base: 'rGuitarraJazz', hp: 320, lp: 9500, trem: 0.15, sat: 0.12, vol: 4 },
  coFiddle: { name: 'Rabeca country (fiddle)', base: 'rViolino', hp: 260, lp: 9500, vol: 0 },
};

/** Ritmos (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const POP_KITS = {
  popBase: { name: 'Pop moderno', style: 'pop', p: [
    { kHouse: 'X......xX.......', clapT: '....X.......X...', hatE: 'x.x.x.x.x.x.x.x.' },
    { kHouse: 'X......xX..x....', clapT: '....X.......X...', hatE: 'x.x.x.x.x.x.xxx.' }] },
  popQuatro: { name: 'Pop dançante (bumbo reto)', style: 'pop', p: [
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', rOSnare: '....x.......x...', hatEO: '..x...x...x...x.' }] },
  popBalada: { name: 'Balada pop', style: 'pop', p: [
    { kickSoft: 'X.........x.....', rOSnare: '........X.......', rOHat: 'x...x...x...x...', rPTamb: '....o.......o...' },
    { kickSoft: 'X.....x...x.....', rOSnare: '........X.....o.', rOHat: 'x...x...x...x...', rPTamb: '....o.......o...' }] },
  popAcustico: { name: 'Pop acústico (cajón)', style: 'pop', p: [
    { rCajon: 'X.....x.X.......', rCajonS: '....X..o....X..o', rShaker: 'xoxoxoxoxoxoxoxo' }] },
  disco: { name: 'Disco (anos 70)', style: 'pop', p: [
    { rOKick: 'X...X...X...X...', rOSnare: '....X.......X...', rOHatO: '..X...X...X...X.', rOHat: 'xx.xxx.xxx.xxx.x' },
    { rOKick: 'X...X...X...X...', rOSnare: '....X.......X..x', rOHatO: '..X...X...X...X.', rOHat: 'xx.xxx.xxx.xxx.x', rPCowbell: 'x...x...x...x...' }] },
  funkSoul: { name: 'Funk americano (soul)', style: 'pop', p: [
    { rOKick: 'X.x.......x..x..', rOSnare: '....X..o.o..X..o', rOHat: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.x....x..x.....', rOSnare: '....X..o.o..X...', rOHat: 'x.x.x.x.x.x.x...', rOHatO: '..............x.' }] },
  kpop: { name: 'Pop eletrônico (k-pop)', style: 'pop', p: [
    { kTrap: 'X..x..x...x.....', snareT: '....X.......X...', clapT: '....x.......x...', hatT: 'x.x.x.x.x.x.x.2.' },
    { kTrap: 'X..x..x...x..x..', snareT: '....X.......X.xx', hatT: 'x.x.x.3.x.x.x.x.' }] },
};
export const BAILE_KITS = {
  funkBaile: { name: 'Funk carioca (tamborzão)', style: 'baile', p: [
    { kTrap: 'X...x..x....X...', rRTumba: '...x..x...x..x..', rRBongoH: '......x..x....x.', clapT: '....X..x....X..x' },
    { kTrap: 'X...x..x....X.x.', rRTumba: '...x..x...x..x..', rRBongoH: '..x...x..x..x.x.', clapT: '....X..x....X..x' }] },
  funk150: { name: 'Funk 150 (rápido)', style: 'baile', p: [
    { kTrap: 'X..x..x.X..x..x.', clapT: '...X..X....X..X.', hatT: 'x.x.x.x.x.x.x.x.', rRTumba: '..x..x....x..x..' }] },
  funkMandela: { name: 'Funk de batida seca', style: 'baile', p: [
    { kick808: 'X.....x.....x...', snareT: '...X..X....X..X.', cow: '..x...x...x...x.' }] },
  sertanejo: { name: 'Sertanejo universitário', style: 'baile', p: [
    { rOKick: 'X..x....X..x....', rOSide: '......x.....x...', rOHat: 'x.x.x.x.x.x.x.x.', rPGanza: 'xoxoxoxoxoxoxoxo' },
    { rOKick: 'X..x....X..x....', rOSnare: '....x.......x...', rOHat: 'x.x.x.x.x.x.x.x.', rPGanza: 'xoxoxoxoxoxoxoxo' }] },
  vaneira: { name: 'Vaneira e arrocha', style: 'baile', p: [
    { rOKick: 'X.....x.X.....x.', rOSnare: '....X..x....X...', rOHat: 'x.xxx.xxx.xxx.xx', rRBongoH: '..x..x....x..x..' }] },
  modao: { name: 'Modão (lento, com aro)', style: 'baile', p: [
    { rOKick: 'X.......X.......', rOSide: '....x..x....x..x', rOHat: 'x...x...x...x...' }] },
  piseiro: { name: 'Piseiro', style: 'baile', p: [
    { kTrap: 'X..x..X...x.X...', snareT: '...X..X....X..X.', hatE: 'x.x.x.x.x.x.x.x.', rPTriM: '..x...x...x...x.' }] },
  axe: { name: 'Axé (samba-reggae)', style: 'baile', p: [
    { rSSurdo: 'X.......X.......', rSSurdoM: '....x.......x.x.', rSRepique: 'x..x..x...x.x...', rOSnare: 'oxooxoxoooxoxoxo', rPAgogoH: 'x.x..x.x........', rPAgogoL: '........x..x.x..' }] },
  reggaeton: { name: 'Reggaeton (dembow)', style: 'baile', p: [
    { kHouse: 'X...X...X...X...', snareT: '...X..X....X..X.', hatE: 'x.x.x.x.x.x.x.x.' },
    { kHouse: 'X...X...X...X...', snareT: '...X..X....X..X.', hatE: 'x.x.x.x.x.x.x.x.', rRTumba: '..............xx' }] },
  dancehall: { name: 'Dancehall', style: 'baile', p: [
    { kTrap: 'X..x..x.X..x..x.', snareT: '......X.......X.', rRim: '...x..x....x..x.', rShaker: 'xoxoxoxoxoxoxoxo' }] },
  salsa: { name: 'Salsa (clave e congas)', style: 'baile', p: [
    { rClaves: '..x.x...x..x..x.', rConga: '..x...xx..x...xx', rCongaG: '......x.......x.', rCowbell: 'x...x.x.x...x.x.', rPGuiro: 'x..xx..xx..xx..x' }] },
  cumbia: { name: 'Cumbia', style: 'baile', p: [
    { rOKick: 'X.......X.......', rPGuiro: 'x.xxx.xxx.xxx.xx', rConga: '....x.x.....x.x.', rCowbell: 'x...x...x...x...' }] },
};
export const PISTA_KITS = {
  edm: { name: 'EDM de festival', style: 'pista', p: [
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', snareT: '....x.......x...', hatEO: '..X...X...X...X.', rideE: 'x.x.x.x.x.x.x.x.' }] },
  trance: { name: 'Trance', style: 'pista', p: [
    { kHouse: 'X...X...X...X...', clapT: '....x.......x...', hatEO: '..X...X...X...X.', hatE: 'xoxoxoxoxoxoxoxo' }] },
  dubstep: { name: 'Dubstep (meio-tempo)', style: 'pista', p: [
    { kTrap: 'X.........x.....', snareT: '........X.......', clapT: '........x.......', hatT: 'x..x..x...x.x...' },
    { kTrap: 'X..x......x..x..', snareT: '........X.......', clapT: '........x.......', hatT: 'x..x..3...x.x.2.' }] },
  hardstyle: { name: 'Hardstyle', style: 'pista', p: [
    { kick808: 'X...X...X...X...', kHouse: 'X...X...X...X...', clapT: '....X.......X...', hatEO: '..x...x...x...x.' }] },
  breakbeat: { name: 'Breakbeat', style: 'pista', p: [
    { rOKick: 'X.x.......x.....', rOSnare: '....X..o.o..X..o', rOHat: 'x.x.x.x.x.x.x.x.', hatE: 'xoxoxoxoxoxoxoxo' }] },
  metal: { name: 'Metal (bumbo duplo)', style: 'pista', p: [
    { rOKick: 'XxxxXxxxXxxxXxxx', rOSnare: '....X.......X...', rORide: 'x...x...x...x...' },
    { rOKick: 'XxxxXxxxXxxxXxxx', rOSnare: '....X.......X.xx', rOChina: 'x...x...x...x...' }] },
  thrash: { name: 'Thrash (batida rápida)', style: 'pista', p: [
    { rOKick: 'X..xX..xX..xX..x', rOSnare: '..X...X...X...X.', rOHatH: 'x.x.x.x.x.x.x.x.' }] },
  breakdown: { name: 'Breakdown (pesado e lento)', style: 'pista', p: [
    { rOKick: 'X..x..x...x..x..', rOSnare: '........X.......', rOChina: 'x...x...x...x...' }] },
  country: { name: 'Country (trem)', style: 'pista', p: [
    { rOKick: 'X.......X.......', rOSnare: 'ooxoooxoooxoooxo', rPTamb: '....x.......x...' }] },
  countryBalada: { name: 'Country lento', style: 'pista', p: [
    { rOKick: 'X.......X.x.....', rOSide: '....X.......X...', rOHat: 'x.x.x.x.x.x.x.x.' }] },
};

// ------------------------------------------------------------------ estilos do gerador (aba Música)
// bassPat: 1 = tônica, 5 = quinta, 8 = oitava, 3 = terça · compPat: x = acorde
const P = (on, vol = 0.7, inst) => ({ on, vol, inst });
const E = (name, uso, bpm, o, parts) => ({ name, uso, bpm, swing: 0, swing8: false, scale: 'major', fx: 'limpo', bars: 16, humanize: 0.004, comp: 'pat', bass: 'pat', ...o, parts });
const POP = [[[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']], [[5, 'M'], [7, 'M'], [9, 'm'], [0, 'M']]];
const MIN = [[[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], [[0, 'm'], [5, 'm'], [8, 'M'], [10, 'M']], [[8, 'M'], [10, 'M'], [0, 'm'], [3, 'M']]];
export const POPULAR_STYLES = {
  popModerno: E('Pop moderno', 'canções / rádio / vlog', [96, 116], { pack: 'pop', progs: POP, drums: 'popBase', bassPat: ['1......11..1....', '1......11.......'], compPat: ['x.......x.......', 'x.....x...x.....'] },
    { drums: P(true, 0.66), bass: P(true, 0.65, 'poSynBass'), chords: P(true, 0.71, 'poPiano'), melody: P(true, 0.77, 'poPluck'), pad: P(true, 0.38, 'poSynth'), extra: P(false, 0.78, 'poVox') }),
  popBalada: E('Balada pop (piano e cordas)', 'emoção / casamento / homenagem', [66, 78], { pack: 'pop', progs: POP, drums: 'popBalada', bass: 'ballad', compPat: ['x...x...x...x...'], fx: 'sonho', humanize: 0.008 },
    { drums: P(true, 0.91), bass: P(true, 0.69, 'poBass'), chords: P(true, 0.64, 'poPiano'), melody: P(true, 0.58, 'poVox'), pad: P(true, 0.13, 'poStrings'), extra: P(false, 0.65, 'rkGlock') }),
  popAcustico: E('Pop acústico (violão e cajón)', 'vlog / viagem / manhã', [88, 108], { pack: 'pop', progs: POP, drums: 'popAcustico', bassPat: ['1.....1.1.......'], comp: 'strum', humanize: 0.008 },
    { drums: P(true, 1), bass: P(true, 0.47, 'poBass'), chords: P(true, 0.55, 'rkAcoustic'), melody: P(true, 0.43, 'poLead'), pad: P(false, 0.15, 'poStrings'), extra: P(false, 0.55, 'rkGlock') }),
  disco: E('Disco (anos 70)', 'festa / dança / alegria', [112, 124], { pack: 'pop', scale: 'dorian', progs: [[[0, 'm7'], [5, '9'], [0, 'm7'], [5, '9']], [[9, 'm7'], [2, 'm7'], [7, '7'], [0, 'maj7']]], drums: 'disco', bassPat: ['1.8.1.8.1.8.1.8.', '1.8.1.8.5.8.1.8.'], compPat: ['..x.x..x..x.x..x', '.xx..xx..xx..xx.'] },
    { drums: P(true, 0.65), bass: P(true, 0.46, 'poSlap'), chords: P(true, 0.42, 'poGuitar'), melody: P(true, 0.41, 'poStrings'), pad: P(true, 0.45, 'elRhodes'), extra: P(false, 0.36, 'poBrass') }),
  funkSoul: E('Funk e soul (anos 70)', 'groove / filme / comida', [92, 110], { pack: 'pop', scale: 'minorPenta', progs: [[[0, 'm7'], [0, 'm7'], [5, '9'], [0, 'm7']], [[0, '9'], [0, '9'], [5, '9'], [0, '9']]], drums: 'funkSoul', bassPat: ['1.1....8..1.5.7.', '1..1..8...1..5..'], compPat: ['x..x..x....x..x.', '..x..xx...x..x..'], swing: 0.12 },
    { drums: P(true, 0.89), bass: P(true, 0.45, 'poSlap'), chords: P(true, 0.82, 'poClav'), melody: P(true, 0.41, 'jzSax'), pad: P(false, 0.24, 'rkOrgan'), extra: P(true, 0.46, 'poBrass') }),
  popEletronico: E('Pop eletrônico (k-pop)', 'dança / shorts / energia', [118, 130], { pack: 'pop', scale: 'minor', progs: MIN, drums: 'kpop', bassPat: ['1..1..1...1..1..'], compPat: ['x..x..x...x.....'], fx: 'neon' },
    { drums: P(true, 0.73), bass: P(true, 0.84, 'poSynBass'), chords: P(true, 0.79, 'poSynth'), melody: P(true, 0.59, 'elPluck'), pad: P(false, 0.28, 'elPad'), extra: P(false, 0.36, 'elVox') }),

  funkCarioca: E('Funk carioca (tamborzão)', 'baile / dança / shorts', [128, 134], { pack: 'baile', scale: 'minor', progs: [[[0, 'm'], [0, 'm'], [8, 'M'], [7, 'm']], [[0, 'm'], [0, 'm'], [0, 'm'], [10, 'M']]], drums: 'funkBaile', bassPat: ['1...1..1....1...', '1...1..1....1.1.'], compPat: ['x.......x.......'], chordBars: 2 },
    { drums: P(true, 0.61), bass: P(true, 0.54, 'baGrave'), chords: P(true, 1, 'elStab'), melody: P(true, 0.49, 'baFlauta'), pad: P(false, 0.28, 'elPad'), extra: P(false, 0.82, 'baSirene') }),
  sertanejo: E('Sertanejo universitário', 'churrasco / estrada / romance', [84, 100], { pack: 'baile', progs: POP, drums: 'sertanejo', bassPat: ['1..5....1..5....', '1..1....5..5....'], comp: 'strum', humanize: 0.007 },
    { drums: P(true, 0.84), bass: P(true, 0.58, 'baBaixo'), chords: P(true, 0.49, 'baViolao'), melody: P(true, 0.61, 'baSanfona'), pad: P(false, 0.15, 'poStrings'), extra: P(false, 0.38, 'baGuitar') }),
  modao: E('Modão de viola', 'raiz / saudade / fazenda', [68, 84], { pack: 'baile', progs: [[[0, 'M'], [7, '7'], [7, '7'], [0, 'M']], [[0, 'M'], [5, 'M'], [7, '7'], [0, 'M']]], drums: 'modao', bassPat: ['1.......5.......'], comp: 'fingerpick', humanize: 0.009 },
    { drums: P(true, 1), bass: P(true, 0.67, 'baBaixo'), chords: P(true, 0.5, 'baViola'), melody: P(true, 0.54, 'baSanfona'), pad: P(false, 0.12, 'brCordas'), extra: P(false, 0.57, 'baViolao') }),
  piseiro: E('Piseiro', 'festa / paredão / dança', [144, 158], { pack: 'baile', scale: 'minor', progs: MIN, drums: 'piseiro', bassPat: ['1..1..1...1.5...'], compPat: ['..x...x...x...x.'] },
    { drums: P(true, 0.57), bass: P(true, 0.67, 'baSub'), chords: P(true, 0.81, 'baTecla'), melody: P(true, 0.76, 'baSanfona'), pad: P(false, 0.32, 'elPad'), extra: P(false, 0.19, 'baFlauta') }),
  axe: E('Axé', 'verão / carnaval / praia', [96, 112], { pack: 'baile', progs: [[[0, 'M'], [5, 'M'], [7, 'M'], [5, 'M']], [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']]], drums: 'axe', bassPat: ['1..1..5...5.1...'], compPat: ['..x..xx...x..xx.'] },
    { drums: P(true, 0.59), bass: P(true, 0.55, 'baBaixo'), chords: P(true, 0.49, 'poGuitar'), melody: P(true, 0.89, 'poBrass'), pad: P(false, 0.26, 'rkOrgan'), extra: P(false, 0.52, 'baMarimba') }),
  reggaeton: E('Reggaeton', 'dança / verão / shorts', [88, 98], { pack: 'baile', scale: 'minor', progs: MIN, drums: 'reggaeton', bassPat: ['1..1..1.1..1..1.', '1.....1.1..1..5.'], compPat: ['x..x..x.x..x..x.', 'x..x..x.........'] },
    { drums: P(true, 0.53), bass: P(true, 0.56, 'baSub'), chords: P(true, 0.8, 'baPluck'), melody: P(true, 0.68, 'baFlauta'), pad: P(true, 0.27, 'elPad'), extra: P(false, 0.37, 'baMarimba') }),
  salsa: E('Salsa', 'dança latina / restaurante', [88, 104], { pack: 'baile', scale: 'dorian', progs: [[[0, 'm7'], [5, '7'], [5, '7'], [0, 'm7']], [[0, 'm'], [10, 'M'], [8, 'M'], [7, '7']]], drums: 'salsa', bassPat: ['1.....5.....8...', '......5.....1...'], compPat: ['x.xx.xx.x.xx.xx.', 'x.xx.xx..x.xx.x.'] },
    { drums: P(true, 0.78), bass: P(true, 0.64, 'baBaixo'), chords: P(true, 0.38, 'baPiano'), melody: P(true, 0.34, 'baTrompete'), pad: P(false, 0.13, 'brCordas'), extra: P(false, 0.44, 'baMarimba') }),

  edm: E('EDM de festival', 'energia / esporte / vinheta', [126, 130], { pack: 'pista', scale: 'minor', progs: MIN, drums: 'edm', bassPat: ['..1...1...1...1.', '..11..11..11..11'], compPat: ['x..x..x..x..x.x.', 'x..x..x.x..x..x.'], fx: 'neon' },
    { drums: P(true, 0.48), bass: P(true, 0.76, 'piBass'), chords: P(true, 0.66, 'piSuper'), melody: P(true, 0.4, 'piTrance'), pad: P(true, 0.29, 'elPad'), extra: P(false, 0.17, 'piGate') }),
  trance: E('Trance', 'viagem / foco / corrida', [134, 140], { pack: 'pista', scale: 'minor', progs: MIN, drums: 'trance', bassPat: ['.111.111.111.111'], comp: 'arp16', fx: 'neon', chordBars: 2 },
    { drums: P(true, 0.49), bass: P(true, 1, 'piBass'), chords: P(true, 0.89, 'piGate'), melody: P(true, 0.55, 'piTrance'), pad: P(true, 0.29, 'elPad'), extra: P(false, 0.72, 'elBell') }),
  dubstep: E('Dubstep', 'games / esporte / impacto', [138, 144], { pack: 'pista', scale: 'minor', progs: [[[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], [[0, 'm'], [0, 'm'], [0, 'm'], [7, 'm']]], drums: 'dubstep', bassPat: ['1.....1...1..1..', '1..1......1.8...'], compPat: ['x...............'], fx: 'neon' },
    { drums: P(true, 0.91), bass: P(true, 0.7, 'piWobble'), chords: P(true, 0.76, 'piSuper'), melody: P(true, 0.59, 'piScream'), pad: P(true, 0.32, 'elPad'), extra: P(false, 0.8, 'elBell') }),
  metal: E('Metal', 'treino forte / games / raiva', [130, 160], { pack: 'pista', scale: 'minor', progs: [[[0, 'm'], [8, 'M'], [10, 'M'], [0, 'm']], [[0, 'm'], [1, 'M'], [0, 'm'], [10, 'M']]], drums: 'metal', bass: 'rock', comp: 'power', humanize: 0.003 },
    { drums: P(true, 0.48), bass: P(true, 0.49, 'meBass'), chords: P(true, 0.45, 'meGuitar'), melody: P(true, 0.44, 'meLead'), pad: P(false, 0.51, 'cnChoir'), extra: P(false, 0.22, 'rkOrgan') }),
  country: E('Country (banjo e violão)', 'estrada / fazenda / vlog', [100, 120], { pack: 'pista', progs: [[[0, 'M'], [5, 'M'], [0, 'M'], [7, 'M']], [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']]], drums: 'country', bassPat: ['1.......5.......', '1...1...5...5...'], comp: 'strum', humanize: 0.006 },
    { drums: P(true, 0.6), bass: P(true, 0.6, 'poBass'), chords: P(true, 0.6, 'coGuitar'), melody: P(true, 0.5, 'coFiddle'), pad: P(false, 0.25, 'rkStrings'), extra: P(true, 0.3, 'coBanjo') }),
};
