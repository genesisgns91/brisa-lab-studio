// Brisa Lab Studio — pacote Eletrônica / house (v1.38).
// Sintetizadores feitos por código (formato gen de inst-defs) e alguns timbres derivados de gravações reais CC0.
// Bateria: peças eletrônicas sintetizadas (bumbo house, chimbais, palmas, prato, subida) + chocalho real.

export const ELECTRO_INST = {
  elHouseBass: { name: 'Baixo de house', gen: { type: 'synth', osc: 'fatsawtooth', fat: [2, 8], env: [0.002, 0.25, 0.35, 0.1], lp: 950, q: 2, vol: 7 }, hp: 30 },
  elDeepBass: { name: 'Baixo deep (redondo)', gen: { type: 'synth', osc: 'triangle', env: [0.005, 0.4, 0.6, 0.2], lp: 700, vol: -4.5 }, hp: 28 },
  elReese: { name: 'Baixo reese (drum & bass)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 25], env: [0.01, 0.4, 0.9, 0.3], lp: 720, q: 1, vol: -2 }, hp: 30 },
  elStab: { name: 'Stab de acorde (house)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 18], env: [0.002, 0.18, 0, 0.15], lp: 3200, q: 1.5, vol: 6 }, hp: 160 },
  elOrgan: { name: 'Órgão de house (anos 90)', base: 'orgao', hp: 220, lp: 4500, chorus: 0.3, vol: 5 },
  elPianoHouse: { name: 'Piano de house', base: 'rPiano', hp: 200, lp: 9000, sat: 0.1, vol: -2 },
  elRhodes: { name: 'Rhodes de deep house', base: 'rRhodes', hp: 120, lp: 6000, chorus: 0.35, vol: 0 },
  elPad: { name: 'Pad de deep house', gen: { type: 'synth', osc: 'fatsawtooth', fat: [4, 22], env: [0.9, 1, 0.85, 2.5], lp: 2200, chorus: 0.6, vol: -3.5 }, hp: 120 },
  elChill: { name: 'Pad chill (gravado)', base: 'rPadNewAge', hp: 150, lp: 6000, chorus: 0.2, vol: -2 },
  elPluck: { name: 'Pluck melódico', gen: { type: 'synth', osc: 'fattriangle', fat: [3, 14], env: [0.002, 0.28, 0, 0.25], lp: 4200, vol: 9 }, hp: 200 },
  elLead: { name: 'Lead supersaw', gen: { type: 'synth', osc: 'fatsawtooth', fat: [5, 30], env: [0.01, 0.3, 0.7, 0.35], lp: 5200, chorus: 0.3, vol: -5 }, hp: 200 },
  elArp: { name: 'Arpejo eletrônico', gen: { type: 'synth', osc: 'square', env: [0.002, 0.14, 0.1, 0.1], lp: 2800, q: 2, vol: -6 }, hp: 200 },
  elBell: { name: 'Sino eletrônico (FM)', gen: { type: 'fm', harm: 3.5, mod: 4, env: [0.001, 1, 0, 0.8], menv: [0.001, 0.3, 0, 0.3], vol: 0 }, hp: 300 },
  elVox: { name: 'Vozes cortadas (chop)', base: 'rCoroVoz', hp: 400, lp: 6500, chorus: 0.3, vol: 1 },
};

/** Ritmos eletrônicos (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const ELECTRO_KITS = {
  house: { name: 'House clássico (bumbo reto)', style: 'eletro', p: [
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', hatEO: '..x...x...x...x.', hatE: '.o.o.o.o.o.o.o.o' }] },
  deepHouse: { name: 'Deep house (chocalho e aro)', style: 'eletro', p: [
    { kHouse: 'X...X...X...X...', clapT: '....x.......x...', hatEO: '..o...o...o...o.', rPGanza: 'xoxoxoxoxoxoxoxo', rim: '...x..x....x..x.' }] },
  techHouse: { name: 'Tech house (groove seco)', style: 'eletro', p: [
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', hatEO: '..x...x...x...x.', rim: '..o..o....o..o..', hatE: 'xoxoxoxoxoxoxoxo' }] },
  techno: { name: 'Techno (hipnótico)', style: 'eletro', p: [
    { kHouse: 'X...X...X...X...', rideE: 'x.x.x.x.x.x.x.x.', hatEO: '..x...x...x...x.', clapT: '....o.......o...' }] },
  garage: { name: 'Future garage (2-step)', style: 'eletro', p: [
    { kHouse: 'X......x..X.....', clapT: '....X.......X...', hatE: 'x.xx.x.xx.x.x.xx' },
    { kHouse: 'X.........X..x..', snareT: '....X.......X...', hatE: 'x.x.xx.x.x.xx.x.', rPGanza: '..o...o...o...o.' }] },
  dnb: { name: 'Drum & bass (liquid)', style: 'eletro', p: [
    { kTrap: 'X.........X.....', snareT: '....X.......X...', hatE: 'x.x.x.x.x.x.x.x.' },
    { kTrap: 'X.........X..x..', snareT: '....X.......X..o', hatE: 'x.x.x.x.x.x.x.x.', rideE: '..x.......x.....' }] },
  chillout: { name: 'Eletrônica chill (downtempo)', style: 'eletro', p: [
    { kHouse: 'X.......x.X.....', snapLo: '....X.......X...', hatE: 'x.o.x.o.x.o.x.o.', rPGanza: 'xoxoxoxoxoxoxoxo' }] },
  progressivo: { name: 'Progressivo (prato e chimbal)', style: 'eletro', p: [
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', hatEO: '..x...x...x...x.', hatE: 'xoxoxoxoxoxoxoxo' },
    { kHouse: 'X...X...X...X...', clapT: '....X.......X...', hatEO: '..x...x...x...x.', rideE: 'x...x...x...x...' }] },
};
