// Brisa Lab Studio — pacotes Samba/MPB/forró e Gospel/louvor.
// Instrumentos derivados das gravações reais CC0 (base + colorChain) ou sintetizadores próprios (gen).

export const BR_INST = {
  brCavaco: { name: 'Cavaquinho (timbre de ukulele)', base: 'rUkulele', lp: 7500, hp: 300, vol: 1 },
  brViolao7: { name: 'Violão 7 cordas (baixarias)', base: 'rViolaoNylon', lp: 5000, hp: 55, vol: 3 },
  brViolao: { name: 'Violão de MPB (aço)', base: 'rViolao', lp: 6500, hp: 80, vol: 0 },
  brSanfona: { name: 'Sanfona (forró)', base: 'rSanfona', lp: 6500, hp: 120, vol: 0 },
  brFlauta: { name: 'Flauta de choro', base: 'rFlauta', lp: 7000, hp: 220, vol: 0 },
  brClarinete: { name: 'Clarinete de choro', base: 'rClarinete', lp: 6000, hp: 140, vol: 0 },
  brTrombone: { name: 'Trombone de gafieira', base: 'rTrombone', lp: 4500, hp: 70, vol: 0 },
  brPiano: { name: 'Piano de MPB', base: 'rPiano', lp: 6500, hp: 60, vol: 0 },
  brRhodes: { name: 'Rhodes de MPB', base: 'rRhodes', lp: 5000, hp: 70, chorus: 0.2, vol: 0 },
  brBaixo: { name: 'Baixo de samba', base: 'rBaixo', lp: 1400, hp: 32, sat: 0.06, vol: 4 },
  brCordas: { name: 'Cordas de MPB', base: 'rCordas', lp: 5000, hp: 140, chorus: 0.1, vol: 5 },
  brVozes: { name: 'Vozes de fundo (MPB)', base: 'rCoroVoz', lp: 4500, hp: 150, vol: -4 },
};

export const GOSPEL_INST = {
  gsPiano: { name: 'Piano de louvor', base: 'rPiano', lp: 7500, hp: 50, vol: 0 },
  gsPianoAmb: { name: 'Piano ambiente (adoração)', base: 'rPiano', lp: 3400, hp: 120, chorus: 0.2, vol: -1 },
  gsPad: { name: 'Pad de adoração (worship pad)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [4, 20], env: [1.5, 1, 0.9, 3.5], lp: 2600, chorus: 0.6, vol: 0 }, hp: 80 },
  gsShimmer: { name: 'Pad brilhante (shimmer)', gen: { type: 'synth', osc: 'fattriangle', fat: [5, 35], env: [2, 1, 0.85, 4], lp: 6000, chorus: 0.8, vol: 0 }, hp: 300 },
  gsOrgan: { name: 'Órgão gospel (caixa giratória)', base: 'orgao', lp: 5000, hp: 60, chorus: 0.5, trem: 0.3, sat: 0.1, vol: 10 },
  gsChurch: { name: 'Órgão de igreja (tubos)', base: 'rOrgaoTubos', lp: 6000, hp: 40, vol: 0 },
  gsChoir: { name: 'Coral gospel', base: 'rCoroVoz', lp: 5000, hp: 120, chorus: 0.1, vol: -3 },
  gsChoirPad: { name: 'Coral etéreo', base: 'rPadCoral', lp: 4000, hp: 120, vol: 0 },
  gsGuitar: { name: 'Violão de louvor', base: 'rViolao', lp: 7000, hp: 80, vol: 0 },
  gsEGuitar: { name: 'Guitarra ambiente (swell)', base: 'rGuitarraJazz', lp: 6000, hp: 200, chorus: 0.5, vol: 1 },
  gsStrings: { name: 'Cordas de louvor', base: 'rCordas', lp: 6000, hp: 120, vol: 5 },
  gsRhodes: { name: 'Rhodes gospel', base: 'rRhodes', lp: 5500, hp: 60, chorus: 0.25, vol: 0 },
  gsBass: { name: 'Baixo de louvor', base: 'rBaixo', lp: 1200, hp: 32, vol: 3 },
};

/** Samba, pagode, MPB e forró (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const BR_KITS = {
  sambaRaiz: { name: 'Samba (surdo, pandeiro e tamborim)', style: 'brasil', p: [
    { rSSurdoM: 'x...............', rSSurdo: '........X.......', rPandG: 'x.......x.......', rPandA: '..x...x...x...x.', rPandP: 'oxo.oxo.oxo.oxo.', tamborim: 'x.xx.x.xx.x.x.x.', rPGanza: 'xoxoxoxoxoxoxoxo' },
    { rSSurdoM: 'x...............', rSSurdo: '........X.....x.', rPandG: 'x.......x.......', rPandA: '..x...x...x...x.', rPandP: 'oxo.oxo.oxo.oxo.', tamborim: 'x.x.x.xx.x.x.xx.', rPGanza: 'xoxoxoxoxoxoxoxo', cuicaA: '......x.......x.' }] },
  pagode: { name: 'Pagode (pandeiro, repique e tantã)', style: 'brasil', p: [
    { rSSurdo: '........X.......', rSSurdoM: 'x...............', rPandG: 'x.......x.......', rPandA: '..x...x...x...x.', rPandT: '....x.......x...', rSRepique: '...x..x....x.x..', rPGanza: 'xoxoxoxoxoxoxoxo' }] },
  partidoAlto: { name: 'Partido-alto (pandeiro sincopado)', style: 'brasil', p: [
    { rSSurdo: '........X.......', rPandG: 'x..x....x..x....', rPandA: '..x..x.x..x..x.x', rPandP: 'o.o.o.o.o.o.o.o.', tamborim: 'x..x..x...x..x..' }] },
  mpbLeve: { name: 'MPB leve (aro, ganzá e bumbo)', style: 'brasil', p: [
    { rJKick: 'x.......x.......', rJSide: '....x.......x...', rPGanza: 'xoxoxoxoxoxoxoxo', rRBongoH: '......o.......o.' }] },
  baiao: { name: 'Baião / forró (zabumba e triângulo)', style: 'brasil', p: [
    { rSZabumba: 'X..x....X..x....', rRRim: '....x.......x...', rTriang: 'xoXoxoXoxoXoxoXo' },
    { rSZabumba: 'X..x....X..x..x.', rRRim: '....x.......x...', rTriang: 'xoXoxoXoxoXoxoXo' }] },
  xote: { name: 'Xote (forró lento)', style: 'brasil', p: [
    { rSZabumba: 'X.......X..x....', rRRim: '....x.......x...', rTriang: 'x.X.x.X.x.X.x.X.' }] },
  sambaCuica: { name: 'Batucada com cuíca', style: 'brasil', p: [
    { rSSurdoM: 'x...............', rSSurdo: '........X.......', tamborim: 'x.xx.x.xx.x.x.x.', cuicaA: '..x.....x.x.....', cuicaG: '......x.......x.', rPAgogoH: 'x.x...x...x.x...', rPAgogoL: '...x.......x....', rSRepique: '...x..x....x.x..' }] },
};

/** Louvor e gospel. */
export const GOSPEL_KITS = {
  worship: { name: 'Louvor (bateria com viradas)', style: 'gospel', p: [
    { rJKick: 'X.......X.x.....', rLSnare: '....X.......X...', rRHatH: 'x.x.x.x.x.x.x.x.' },
    { rJKick: 'X.......X.x.....', rLSnare: '....X.......X...', rLRide: 'x.x.x.x.x.x.x.x.', rSWTomL: '..............o.' }] },
  worshipLento: { name: 'Adoração lenta (ride e aro)', style: 'gospel', p: [
    { rJKick: 'X.........X.....', rJSide: '........X.......', rLRide: 'x...x...x...x...' },
    { rJKick: 'X.........x.....', rJSide: '........X.......', rLRide: 'x...x...x...x...', rRHatH: '..o...o...o...o.' }] },
  gospelShuffle: { name: 'Gospel animado (palmas e shuffle)', style: 'gospel', p: [
    { rJKick: 'X.....x...X.....', rLSnare: '....X.......X..o', clapT: '....x.......x...', rLHat: 'x.xx.xx.xx.xx.x.', rPTamb: 'x.x.x.x.x.x.x.x.' }] },
  louvorAcustico: { name: 'Louvor acústico (pandeirola e aro)', style: 'gospel', p: [
    { rJKick: 'X.......X.......', rJSide: '....x.......x...', rPGanza: 'x.x.x.x.x.x.x.x.', rPTamb: '....x.......x...' }] },
};
