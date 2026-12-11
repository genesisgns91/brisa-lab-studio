// Brisa Lab Studio — pacote Reggae e afrobeat: órgão "bubble", guitarra no contratempo, baixo grave de dub,
// metais, kalimba/balafon/kora e o log drum do amapiano. Derivados das gravações reais CC0 (base + colorChain)
// ou sintetizadores próprios (gen).

export const AFRO_INST = {
  rgOrgan: { name: 'Órgão "bubble" de reggae', base: 'orgao', lp: 3600, hp: 220, chorus: 0.3, vol: 5 },
  rgSkank: { name: 'Guitarra skank (contratempo)', base: 'rGuitarraJazz', lp: 5200, hp: 420, sat: 0.05, vol: 1 },
  rgPiano: { name: 'Piano de reggae (seco)', base: 'rPiano', lp: 5000, hp: 160, vol: 0 },
  rgMelodica: { name: 'Melódica dub', base: 'melodica', lp: 4200, hp: 200, chorus: 0.15, vol: 2 },
  rgBass: { name: 'Baixo grave de reggae', base: 'rBaixo', lp: 650, hp: 30, sat: 0.12, vol: 2 },
  rgSub: { name: 'Sub baixo de dub (bem fundo)', base: 'baixo808', lp: 320, hp: 25, sat: 0.08, vol: -5 },
  rgHorns: { name: 'Metais de reggae (trombone)', base: 'rTrombone', lp: 4000, hp: 90, vol: 0 },
  afSax: { name: 'Sax de afrobeat', base: 'rSax', lp: 5200, hp: 120, sat: 0.06, vol: 0 },
  afTrumpet: { name: 'Trompete de afrobeat', base: 'rTrompeteSurdina', lp: 5500, hp: 160, vol: 0 },
  afGuitar: { name: 'Guitarra afro (dedilhado agudo)', base: 'rGuitarraJazz', lp: 6500, hp: 350, chorus: 0.15, vol: 1 },
  afHighlife: { name: 'Violão highlife', base: 'rViolao', lp: 6000, hp: 150, vol: 0 },
  afKalimba: { name: 'Kalimba africana', base: 'rKalimba', lp: 7000, hp: 150, vol: 3 },
  afBalafon: { name: 'Balafon (xilofone de madeira)', base: 'rBalafon', lp: 7000, hp: 120, vol: 3 },
  afKora: { name: 'Kora (harpa africana)', base: 'rKora', lp: 7000, hp: 100, vol: 5 },
  afBass: { name: 'Baixo de afrobeat (funk)', base: 'rBaixo', lp: 1500, hp: 32, sat: 0.1, vol: 0 },
  afPad: { name: 'Pad quente (afro)', base: 'rPadNewAge', lp: 3000, hp: 120, vol: 0 },
  afLog: { name: 'Log drum (amapiano)', gen: { type: 'fm', harm: 1, mod: 1.6, env: [0.002, 0.35, 0, 0.2], menv: [0.001, 0.07, 0, 0.1], vol: 8 }, hp: 28 },
};

/** Ritmos de reggae e da música africana (X forte · x normal · o fantasma · 2/3/4 rolo). */
export const AFRO_KITS = {
  oneDrop: { name: 'Reggae one drop (bumbo e caixa no 3)', style: 'reggae', p: [
    { rJKick: '........X.......', rRRim: '........X.......', rRHatH: '..x...x...x...x.', rLHat: 'x.o.x.o.x.o.x.o.' },
    { rJKick: '........X.......', rRRim: '........X.....o.', rRHatH: '..x...x...x...x.', rLHat: 'x.o.x.o.x.o.xxo.' }] },
  rockers: { name: 'Reggae rockers (bumbo no 1 e no 3)', style: 'reggae', p: [
    { rJKick: 'X.......X.......', rRRim: '........X.......', rRHatH: '..x...x...x...x.', rLHat: 'x.x.x.x.x.x.x.x.' }] },
  steppers: { name: 'Steppers (bumbo reto, dub)', style: 'reggae', p: [
    { rJKick: 'X...X...X...X...', rRRim: '........X.......', rRHatO: '..x...x...x...x.', rLHat: 'x...x...x...x...' },
    { rJKick: 'X...X...X...X...', rRRim: '........X...o.o.', rRHatO: '..x...x...x...x.', rLHat: 'x...x...x...x...' }] },
  dubLento: { name: 'Dub lento (com vibraslap)', style: 'reggae', p: [
    { rJKick: '........X.......', rJSide: '........X.......', rLHat: 'x.o.x.o.x.o.x.o.', rRVibra: '..............x.' },
    { rJKick: '........X.......', rJSide: '........X.......', rLHat: 'x.o.x.o.x.o.x.o.', rLTom: '............x.x.' }] },
  afrobeat: { name: 'Afrobeat (anos 70, shekere e congas)', style: 'reggae', p: [
    { rJKick: 'X..x..x...X..x..', rJSnare: '....X..o....X..o', rLHat: 'x.xxx.xxx.xxx.xx', rPCabasa: 'x.x.x.x.x.x.x.x.', rConga: '..x...x.x.x...x.', rPCowbell: 'x..x..x...x.x...' }] },
  afroPop: { name: 'Afrobeats moderno (3-3-2)', style: 'reggae', p: [
    { rJKick: 'X..x..X...X.....', rRRim: '...x..x.....x...', rPGanza: 'xoxoxoxoxoxoxoxo', rRBongoH: '......x.......x.', rRBongoL: '..x.......x.....' },
    { rJKick: 'X..x..X...X..x..', rRRim: '...x..x.....x...', rPGanza: 'xoxoxoxoxoxoxoxo', rRBongoH: '......x...x...x.' }] },
  amapiano: { name: 'Amapiano (bumbo reto e shaker)', style: 'reggae', p: [
    { rJKick: 'X...X...X...X...', rPGanza: 'xxxxxxxxxxxxxxxx', rRHatO: '..x...x...x...x.', rPClaves: '...x..x....x..x.', rRRim: '....x.......x...' }] },
  highlife: { name: 'Highlife (sino e bongôs)', style: 'reggae', p: [
    { rPCowbell: 'x.x.xx.x.x.x....', rRBongoH: '..x...x...x...x.', rRBongoL: 'x.......x.......', rRTumba: '......x.......x.', rPGanza: 'x.x.x.x.x.x.x.x.' }] },
};
