// Brisa Lab Studio — pacotes Rock/indie e Piano solo/clássico (v1.37).
// Instrumentos derivados de gravações reais CC0 (guitarra, violão, piano, cordas…) com pedal de distorção
// e caixa de guitarra simulados por código ("drive" + filtro), e bateria acústica real (Big Rusty Drums, CC0).

/** Rock e indie. drive = pedal de distorção (0–1); lp depois do drive = caixa do amplificador. */
export const ROCK_INST = {
  rkClean: { name: 'Guitarra limpa (indie)', base: 'rGuitarraJazz', hp: 110, lp: 7000, chorus: 0.2, vol: 0 },
  rkJangle: { name: 'Guitarra brilhante (jangle)', base: 'rGuitarraJazz', hp: 260, lp: 9000, chorus: 0.5, vol: 2 },
  rkCrunch: { name: 'Guitarra crunch (rock clássico)', base: 'rGuitarraJazz', hp: 90, drive: 0.45, lp: 4800, vol: -4.5 },
  rkDist: { name: 'Guitarra distorcida (pesada)', base: 'rGuitarraJazz', hp: 80, drive: 0.85, lp: 3800, vol: -6 },
  rkLead: { name: 'Guitarra solo (lead)', base: 'rGuitarraJazz', hp: 180, drive: 0.7, lp: 5200, chorus: 0.15, vol: -5 },
  rkTrem: { name: 'Guitarra com tremolo (surf/indie)', base: 'rGuitarraJazz', hp: 150, lp: 6500, trem: 0.6, vol: 4.5 },
  rkAcoustic: { name: 'Violão de aço (folk/indie)', base: 'rViolao', hp: 90, lp: 8000, vol: 0 },
  rkBass: { name: 'Baixo de rock', base: 'rBaixo', hp: 35, lp: 2600, sat: 0.15, vol: 2 },
  rkBassDrive: { name: 'Baixo com drive', base: 'rBaixo', hp: 40, drive: 0.35, lp: 1900, vol: 2 },
  rkOrgan: { name: 'Órgão de rock', base: 'orgao', hp: 70, drive: 0.25, lp: 5000, trem: 0.25, vol: 6 },
  rkPiano: { name: 'Piano de balada rock', base: 'rPiano', hp: 60, lp: 8000, vol: 0 },
  rkSynth: { name: 'Sintetizador indie', gen: { type: 'synth', osc: 'fatsquare', fat: [3, 14], env: [0.01, 0.4, 0.6, 0.6], lp: 2600, chorus: 0.4, vol: -8 }, hp: 120 },
  rkStrings: { name: 'Cordas (balada rock)', base: 'rCordas', hp: 130, lp: 6000, vol: 5 },
  rkGlock: { name: 'Glockenspiel (indie)', base: 'rGlock', hp: 400, lp: 10000, vol: 0 },
};

/** Piano solo e clássico. */
export const CLASS_INST = {
  clGrand: { name: 'Piano de concerto', base: 'rPiano', hp: 30, lp: 11000, vol: 0 },
  clIntimo: { name: 'Piano íntimo (abafado)', base: 'rPiano', hp: 50, lp: 3200, vol: -1 },
  clBrilho: { name: 'Piano brilhante', base: 'rPiano', hp: 120, lp: 12000, vol: 0 },
  clCravo: { name: 'Cravo barroco', base: 'rCravo', hp: 80, lp: 9000, vol: 0 },
  clHarpa: { name: 'Harpa de concerto', base: 'rHarpa', hp: 60, lp: 9000, vol: 0 },
  clViolino: { name: 'Violino solo', base: 'rViolino', hp: 180, lp: 9000, vol: 0 },
  clCello: { name: 'Violoncelo', base: 'rCello', hp: 40, lp: 6000, vol: 0 },
  clQuarteto: { name: 'Quarteto de cordas', base: 'rCordas', hp: 90, lp: 7000, vol: 4 },
  clPizz: { name: 'Cordas em pizzicato', base: 'rPizz', hp: 80, lp: 8000, vol: 0 },
  clFlauta: { name: 'Flauta transversal', base: 'rFlauta', hp: 200, lp: 9000, vol: 0 },
  clOboe: { name: 'Oboé', base: 'rOboe', hp: 200, lp: 8000, vol: 0 },
  clClarinete: { name: 'Clarinete', base: 'rClarinete', hp: 120, lp: 7000, vol: 0 },
  clTrompa: { name: 'Trompa', base: 'rTrompa', hp: 60, lp: 5000, vol: 0 },
  clOrgao: { name: 'Órgão barroco', base: 'rOrgaoTubos', hp: 40, lp: 7000, vol: 0 },
  clCelesta: { name: 'Celesta (caixinha de música)', base: 'rGlock', hp: 500, lp: 7000, vol: -2 },
};

/** Ritmos de rock e indie (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const ROCK_KITS = {
  rockBasico: { name: 'Rock básico (bateria real)', style: 'rock', p: [
    { rOKick: 'X.......X.x.....', rOSnare: '....X.......X...', rOHat: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.......X.x.....', rOSnare: '....X.......X...', rOHat: 'x.x.x.x.x.x.x...', rOHatO: '..............x.' }] },
  rockPesado: { name: 'Rock pesado (chimbal aberto)', style: 'rock', p: [
    { rOKick: 'X.x.....X.x.x...', rOSnare: '....X.......X...', rOHatH: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.x.....X.x...x.', rOSnare: '....X.......X..o', rORide: 'x.x.x.x.x.x.x.x.' }] },
  indie: { name: 'Indie (chimbal corrido)', style: 'rock', p: [
    { rOKick: 'X..x..x.X..x....', rOSnare: '....X.......X...', rOHat: 'xoxoxoxoxoxoxoxo' },
    { rOKick: 'X..x....X..x..x.', rOSnare: '....X.......X...', rOHat: 'xoxoxoxoxoxoxoxo' }] },
  indieDanca: { name: 'Indie dançante (bumbo reto)', style: 'rock', p: [
    { rOKick: 'X...X...X...X...', rOSnare: '....X.......X...', rOHatO: '..x...x...x...x.', rOHat: 'x...x...x...x...' }] },
  baladaRock: { name: 'Balada rock (aro e ride)', style: 'rock', p: [
    { rOKick: 'X.......X.......', rOSide: '....x.......x...', rOHat: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.....x.X.......', rOSnare: '....x.......x...', rORide: 'x.x.x.x.x.x.x.x.' }] },
  tonsIndie: { name: 'Tons tribais (indie)', style: 'rock', p: [
    { rOTomF: 'X..x..X...X..x..', rOTomM: '....x.......x...', rOHat: 'x.x.x.x.x.x.x.x.' },
    { rOTomF: 'X..x..X...X..x..', rOTomH: '..x.......x...x.', rOKick: 'X.......X.......', rOHat: 'x.x.x.x.x.x.x.x.' }] },
  punkPop: { name: 'Pop punk (rápido)', style: 'rock', p: [
    { rOKick: 'X...X.x.X...X.x.', rOSnare: '....X.......X...', rORide: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.x.X...X.x.X...', rOSnare: '....X.......X...', rOHatH: 'x.x.x.x.x.x.x.x.' }] },
  meioTempo: { name: 'Meio-tempo (post-rock)', style: 'rock', p: [
    { rOKick: 'X.........X.....', rOSnare: '........X.......', rORide: 'x.x.x.x.x.x.x.x.' },
    { rOKick: 'X.....x...X.....', rOSnare: '........X.......', rORideB: 'x...x...x...x...', rOHat: '..x...x...x...x.' }] },
  rockViradas: { name: 'Rock com tons (virada)', style: 'rock', p: [
    { rOKick: 'X.......X.x.....', rOSnare: '....X.......X...', rOHat: 'x.x.x.x.x.x.....', rOTomH: '............xx..', rOTomF: '..............xx' }] },
};

/** Piano solo e clássico: sem bateria (ritmos ficam por conta do piano). */
export const CLASS_KITS = {};
