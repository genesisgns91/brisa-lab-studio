// Brisa Lab Studio — pacotes Trap/R&B e Synthwave (anos 80).
// Instrumentos derivados (base + colorChain) ou sintetizadores próprios (gen: mesma definição de inst-defs.js),
// e ritmos com rolos de chimbal ('2', '3', '4' = toques rápidos dentro da mesma casa).

/** Trap e R&B. */
export const TRAP_INST = {
  tpBell: { name: 'Sinos de trap (melodia brilhante)', gen: { type: 'fm', harm: 3.01, mod: 5, env: [0.001, 1.3, 0, 0.9], menv: [0.001, 0.45, 0, 0.4], vol: 1.5 }, hp: 200 },
  tpPluck: { name: 'Pluck de trap (dedilhado curto)', gen: { type: 'synth', osc: 'fattriangle', fat: [3, 12], env: [0.002, 0.32, 0, 0.3], lp: 3800, vol: 9 }, hp: 150 },
  tpPiano: { name: 'Piano sombrio (trap)', base: 'rPiano', lp: 3600, hp: 90, sat: 0.08, vol: 0 },
  tpFlute: { name: 'Flauta de trap', base: 'rFlauta', lp: 6000, hp: 260, chorus: 0.15, vol: 0 },
  tpPizz: { name: 'Pizzicato de trap', base: 'rPizz', lp: 5000, hp: 120, vol: 1 },
  tpStrings: { name: 'Cordas sombrias', base: 'rCordas', lp: 3000, hp: 120, vol: 5 },
  tpChoir: { name: 'Coro sombrio "aah"', base: 'rCoroVoz', lp: 3200, hp: 160, chorus: 0.2, vol: 0 },
  tpPad: { name: 'Pad escuro de trap', base: 'padEscuro', lp: 1800, hp: 90, chorus: 0.3, vol: 14 },
  tp808: { name: '808 limpo (grave longo)', base: 'baixo808', lp: 900, hp: 25, sat: 0.1, vol: -4 },
  tp808D: { name: '808 distorcido (pesado)', base: 'baixo808', lp: 1600, hp: 28, sat: 0.6, vol: -4 },
  tpSub: { name: 'Sub grave puro', gen: { type: 'synth', osc: 'sine', env: [0.006, 1.2, 0.6, 0.4], vol: -6.5 }, hp: 25 },
  rbRhodes: { name: 'Rhodes de R&B (chorus)', base: 'rRhodes', lp: 4600, hp: 70, chorus: 0.35, trem: 0.15, vol: 7 },
  rbGuitar: { name: 'Guitarra de R&B (limpa com chorus)', base: 'rGuitarraJazz', lp: 4500, hp: 120, chorus: 0.45, vol: 0 },
  rbPad: { name: 'Pad aveludado de R&B', base: 'padEspacial', lp: 2400, hp: 100, chorus: 0.3, vol: 13 },
  rbLead: { name: 'Lead suave de R&B (assobio)', gen: { type: 'synth', osc: 'sine', env: [0.04, 0.3, 0.8, 0.5], vib: [5.2, 0.06], vol: -12 }, hp: 200, chorus: 0.2 },
  rbBass: { name: 'Baixo de R&B (macio)', base: 'rBaixo', lp: 1200, hp: 32, sat: 0.08, vol: 0 },
};

/** Synthwave / anos 80. */
export const SYNTH_INST = {
  swLead: { name: 'Lead de synthwave (serra)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 14], env: [0.01, 0.3, 0.7, 0.45], lp: 3800, q: 1, vib: [5.5, 0.035], vol: -7 }, hp: 120 },
  swPad: { name: 'Pad anos 80 (aveludado com chorus)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [5, 22], env: [0.7, 1, 0.85, 2.5], lp: 2200, chorus: 0.7, vol: -5 }, hp: 90 },
  swBrass: { name: 'Metais de sintetizador', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 10], env: [0.07, 0.4, 0.7, 0.35], lp: 2600, q: 2, vol: -7 }, hp: 100 },
  swArp: { name: 'Arpejo de sintetizador (pulsante)', gen: { type: 'synth', osc: 'fatsquare', fat: [2, 8], env: [0.002, 0.16, 0.05, 0.12], lp: 3000, vol: 3 }, hp: 150 },
  swEP: { name: 'Piano elétrico FM (anos 80)', gen: { type: 'fm', harm: 1, mod: 4, env: [0.002, 1.8, 0.15, 0.9], menv: [0.001, 0.6, 0.05, 0.5], vol: 4 }, hp: 80, chorus: 0.4 },
  swBell: { name: 'Sino de cristal FM', gen: { type: 'fm', harm: 3.5, mod: 8, env: [0.001, 2.2, 0, 1.2], menv: [0.001, 1, 0, 0.8], vol: -3 }, hp: 250 },
  swBass: { name: 'Baixo de sintetizador (anos 80)', gen: { type: 'synth', osc: 'fatsawtooth', fat: [2, 8], env: [0.004, 0.22, 0.55, 0.08], lp: 700, q: 5, vol: 2 }, hp: 30 },
  swChoir: { name: 'Coro de sintetizador', base: 'coro', lp: 3000, hp: 150, chorus: 0.5, vol: 13 },
  swStrings: { name: 'Cordas anos 80 (com chorus)', base: 'rCordas', lp: 5000, hp: 150, chorus: 0.6, vol: 7 },
  swVapor: { name: 'Piano elétrico vaporwave (fita lenta)', base: 'epiano', lp: 2600, hp: 100, chorus: 0.5, wow: 0.7, sat: 0.15, vol: 9 },
};

/** Ritmos de trap e R&B. */
export const TRAP_KITS = {
  trapDark: { name: 'Trap sombrio (rolos de chimbal)', style: 'trap', color: 'pesado', p: [
    { kTrap: 'X.........X.....', clapT: '........X.......', hatT: 'x.x.x.x.x.x.x3x.', hatTO: '..............x.' },
    { kTrap: 'X......x..X.....', clapT: '........X.......', hatT: 'x.x.x3x.x.x.3.x4', hatTO: '................' }] },
  trapChill: { name: 'Trap tranquilo (chill)', style: 'trap', p: [
    { kTrap: 'X.........x.....', snapLo: '........X.......', hatT: 'x.x.x.x.x.x.x.x.', rPTamb: '....x.......x...' },
    { kTrap: 'X.......x.......', snapLo: '........X.......', hatT: 'x.x.x.x.x.x.x2x.', rPTamb: '....x.......x...' }] },
  trapBounce: { name: 'Trap saltitante (palmas e cowbell)', style: 'trap', color: 'pesado', p: [
    { kTrap: 'X..x......X..x..', clapT: '........X.......', hatT: 'x.xxx.x.x3x.x.xx', cow: '......x.......x.' },
    { kTrap: 'X..x....x.X.....', clapT: '........X.....x.', hatT: 'x.x.x.x.3.x.4.x.', cow: '..x...........x.' }] },
  drill: { name: 'Drill (caixa deslocada)', style: 'trap', p: [
    { kTrap: 'X.........x.....', snareT: '......X.......X.', hatT: 'x..x..x.x..x..x.', rim: '...........x....' },
    { kTrap: 'X.....x...x.....', snareT: '......X......X..', hatT: 'x..x3.x.x..x..x.' }] },
  rnbSlow: { name: 'R&B lento (estalo e pandeirola)', style: 'trap', p: [
    { kTrap: 'X......x..x.....', snapLo: '....X.......X...', hatT: 'x.x.x.x.x.x.x.x.', rPTamb: '....x.......x...' },
    { kTrap: 'X.......x.x.....', snapLo: '....X.......X..o', hatT: 'x.x.x.x.x.x.x3x.', rPTamb: '....x.......x...' }] },
  neoSoul: { name: 'Neo soul (bateria real solta)', style: 'trap', color: 'fita', p: [
    { rLKick: 'X......x..x.....', rLSnare: '....X..o....X...', rLHat: 'x.o.x.oxx.o.x.o.', rPTamb: '..........x.....' },
    { rLKick: 'X.....x...x..x..', rLSnare: '....X.......X.o.', rLHat: 'x.o.x.o.x.oxx.o.' }] },
  rnb2000: { name: 'R&B anos 2000 (palmas e aro)', style: 'trap', p: [
    { kTrap: 'X..x......x.....', clapT: '....X.......X...', hatT: 'x.xxx.x.x.xxx.x.', rPClaves: '......x.......x.' }] },
};

/** Ritmos de synthwave e anos 80 (bateria de sala com "gate" e eletrônica). */
export const SYNTH_KITS = {
  sw80: { name: 'Synthwave (caixa gigante anos 80)', style: 'synth', color: 'neon', p: [
    { rSWKick: 'X.......X.x.....', rSWSnare: '....X.......X...', hatT: 'x.x.x.x.x.x.x.x.' },
    { rSWKick: 'X.......X.x.....', rSWSnare: '....X.......X...', hatT: 'x.x.x.x.x.x.x.x.', rSWTomH: '............x.x.', rSWTomL: '..............xx' }] },
  swDrive: { name: 'Dirigindo à noite (bumbo reto)', style: 'synth', color: 'neon', p: [
    { kick80: 'X...X...X...X...', snare80: '....X.......X...', hatT: '..x...x...x...x.', rPTamb: 'x.x.x.x.x.x.x.x.' },
    { kick80: 'X...X...X...X...', snare80: '....X.......X...', hatT: '..x...x...x...x.', tom80H: '............x...', tom80L: '..............x.' }] },
  sw808: { name: 'Bateria eletrônica anos 80', style: 'synth', p: [
    { kick80: 'X.......X.....x.', snare80: '....X.......X...', hatT: 'x.x.x.x.x.x.x.x.', clapT: '............x...' },
    { kick80: 'X.....x.X.......', snare80: '....X.......X...', hatT: 'x.x.x.x.x.x.xxx.', tom80H: '.............x..', tom80L: '...............x' }] },
  synthPop: { name: 'Synth-pop (palmas e pandeirola)', style: 'synth', color: 'neon', p: [
    { kick80: 'X...X...X...X...', clapT: '....X.......X...', hatT: 'x.x.x.x.x.x.x.x.', rPTamb: '..x...x...x...x.' }] },
  swLento: { name: 'Synthwave lento (meio-tempo)', style: 'synth', color: 'neon', p: [
    { rSWKick: 'X.........x.....', rSWSnare: '........X.......', hatT: 'x.x.x.x.x.x.x.x.' },
    { rSWKick: 'X.........x.....', rSWSnare: '........X.......', hatT: 'x.x.x.x.x.x.x.x.', rSWCrash: 'x...............' }] },
  vapor: { name: 'Vaporwave (lento e abafado)', style: 'synth', color: 'abafado', p: [
    { kick80: 'X.........X.....', snare80: '........X.......', hatT: 'x...x...x...x...' }] },
};
