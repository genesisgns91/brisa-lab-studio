// Brisa Lab Studio — pacote Ambiente e cinematográfico: orquestra suave, coros, texturas e tambores épicos.
// Instrumentos derivados das gravações reais CC0 (base + colorChain) ou sintetizadores próprios (gen).

export const CINE_INST = {
  cnStrings: { name: 'Cordas de cinema (violinos)', base: 'rCordas', lp: 6500, hp: 120, vol: 6 },
  cnStringsSoft: { name: 'Cordas distantes (bem suaves)', base: 'rCordas', lp: 3000, hp: 160, vol: 4 },
  cnCello: { name: 'Violoncelos de cinema', base: 'rCello', lp: 4200, hp: 40, vol: 0 },
  cnHorn: { name: 'Trompas épicas', base: 'rTrompa', lp: 3800, hp: 60, vol: 0 },
  cnBrass: { name: 'Metais graves (trombone)', base: 'rTrombone', lp: 2600, hp: 50, vol: 0 },
  cnPiano: { name: 'Piano de cinema (emocionante)', base: 'rPiano', lp: 6000, hp: 60, vol: 0 },
  cnPianoFar: { name: 'Piano distante (lembrança)', base: 'rPiano', lp: 2200, hp: 200, vol: 0 },
  cnHarp: { name: 'Harpa de cinema', base: 'rHarpa', lp: 7000, hp: 80, vol: 0 },
  cnGlock: { name: 'Glockenspiel mágico', base: 'rGlock', lp: 9000, hp: 300, vol: 0 },
  cnChoir: { name: 'Coro de cinema "aah"', base: 'rCoroVoz', lp: 4500, hp: 120, chorus: 0.15, vol: 0 },
  cnChoirPad: { name: 'Coro etéreo (pad)', base: 'rPadCoral', lp: 3800, hp: 120, vol: 0 },
  cnBowPad: { name: 'Pad de cordas com arco', base: 'rPadArco', lp: 3200, hp: 100, vol: 0 },
  cnVibBow: { name: 'Vibrafone com arco (etéreo)', base: 'rVibArco', lp: 6000, hp: 150, vol: 0 },
  cnDrone: { name: 'Drone evolutivo (escuro)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [6, 30], env: [4, 2, 0.9, 6], lp: 700, chorus: 0.6, vol: 4 }, hp: 40 },
  cnShimmer: { name: 'Brilho celestial (textura)', gen: { type: 'synth', osc: 'fattriangle', fat: [4, 40], env: [3, 1, 0.8, 5], lp: 6000, chorus: 0.8, vol: 2 }, hp: 300 },
  cnPulse: { name: 'Pulso de sintetizador (tensão)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [2, 10], env: [0.005, 0.15, 0, 0.1], lp: 1200, q: 3, vol: 4 }, hp: 60 },
  cnBell: { name: 'Sino cinematográfico (longo)', gen: { type: 'fm', harm: 5.07, mod: 4, env: [0.001, 4, 0, 3], menv: [0.001, 1.5, 0, 1], vol: -2 }, hp: 200 },
  cnSub: { name: 'Sub grave de cinema (tensão)', gen: { type: 'synth', osc: 'sine', env: [1.5, 2, 0.9, 3], vol: -6 }, hp: 25 },
};

/** Tambores e percussão de cinema (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const CINE_KITS = {
  epico: { name: 'Épico (tambores grandes)', style: 'cine', p: [
    { rCBoom: 'X...............', rCTomG: 'X..x..x.X..x..x.', rCTomM: '..x...x...x...xx' },
    { rCBoom: 'X.......X.......', rCTomG: 'X..x..x.X..x..x.', rCTomM: '..x...x...x.x4x4', rCCrash: 'X...............' }] },
  trailer: { name: 'Trailer (impacto e caixa)', style: 'cine', p: [
    { rCBoom: 'X.......X.......', rCSnare: '....X.......X...', rCTomG: '......x.......xx', rCCrash: 'X...............' },
    { rCBoom: 'X.......X.....x.', rCSnare: '....X.......X.44', rCTomG: '......x.....x.xx', rCMetal: '........x.......' }] },
  marcha: { name: 'Marcha (caixa com rolos)', style: 'cine', p: [
    { rCBoom: 'X.......X.......', rCSnareM: 'X.o.x.o.X.o.x4x.' },
    { rCBoom: 'X.......X...x...', rCSnareM: 'X.o.x.o.X.o.4444' }] },
  tensao: { name: 'Tensão (relógio e tambor)', style: 'cine', p: [
    { rCBoom: 'X...............', rCTomM: 'x...x...x...x...', hatT: 'x.x.x.x.x.x.x.x.' },
    { rCBoom: 'X.......x.......', rCTomM: 'x...x...x...x.x.', hatT: 'x.x.x.x.x.x.x.x.' }] },
  coracao: { name: 'Batida de coração (suave)', style: 'cine', p: [{ rCBoom: 'x..o............' }] },
  magico: { name: 'Mágico (sinos e tambor leve)', style: 'cine', p: [{ rPBellTree: 'x...............', rCTomM: '........o.......' }] },
  subida: { name: 'Subida (prato invertido)', style: 'cine', p: [{ rCSwell: '....x...........', rCCrash: 'X...............' }] },
};
