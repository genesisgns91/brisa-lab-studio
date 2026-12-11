// Brisa Lab Studio — pacote Jazz de café e Bossa nova: instrumentos com timbre quente e limpo
// (a partir das gravações reais CC0 e dos sintetizadores do app) e ritmos de jazz e bossa.

/** Mesmo formato do pacote lo-fi: base + filtro/saturação/chorus/tremolo (colorChain). */
export const JAZZ_INST = {
  jzPiano: { name: 'Piano de jazz (bar à noite)', base: 'rPiano', lp: 6500, hp: 50, sat: 0.05, vol: 0 },
  jzPianoSoft: { name: 'Piano de jazz suave (ballad)', base: 'rPiano', lp: 3800, hp: 70, sat: 0.04, vol: 2 },
  jzRhodes: { name: 'Rhodes de jazz (com tremolo)', base: 'rRhodes', lp: 5000, hp: 60, trem: 0.35, chorus: 0.15, vol: 0 },
  jzOrgan: { name: 'Órgão de jazz (caixa giratória)', base: 'orgao', lp: 4200, hp: 60, chorus: 0.55, trem: 0.25, sat: 0.12, vol: -2 },
  jzGuitar: { name: 'Guitarra jazz (semiacústica)', base: 'rGuitarraJazz', lp: 3800, hp: 90, sat: 0.08, vol: 0 },
  bsViolao: { name: 'Violão de bossa nova (nylon)', base: 'rViolaoNylon', lp: 5200, hp: 80, vol: 0 },
  jzBass: { name: 'Contrabaixo de jazz', base: 'rContrabaixo', lp: 1500, hp: 32, sat: 0.08, vol: 1 },
  jzBassE: { name: 'Baixo elétrico macio (fusion)', base: 'rBaixo', lp: 1300, hp: 32, sat: 0.1, vol: 0 },
  jzSax: { name: 'Sax tenor de jazz (sussurrado)', base: 'rSax', lp: 4200, hp: 110, sat: 0.06, vol: 0 },
  jzTrumpet: { name: 'Trompete com surdina (noite)', base: 'rTrompeteSurdina', lp: 4500, hp: 160, vol: 0 },
  jzTrombone: { name: 'Trombone de jazz', base: 'rTrombone', lp: 3200, hp: 60, vol: 0 },
  jzClarinet: { name: 'Clarinete de jazz', base: 'rClarinete', lp: 4500, hp: 120, vol: 0 },
  bsFlute: { name: 'Flauta de bossa nova', base: 'rFlauta', lp: 5500, hp: 200, vol: 0 },
  jzVibra: { name: 'Vibrafone de jazz', base: 'rVibra', lp: 6000, hp: 120, trem: 0.2, vol: 0 },
  bsStrings: { name: 'Cordas de bossa (arranjo)', base: 'rCordas', lp: 4200, hp: 140, chorus: 0.1, vol: -1 },
  bsVoices: { name: 'Vozes suaves "uuh" (bossa)', base: 'rCoroVoz', lp: 4200, hp: 150, chorus: 0.15, vol: 0 },
};

/** Ritmos de jazz e bossa (X forte · x normal · o fantasma). */
export const JAZZ_KITS = {
  jazzSwing: { name: 'Swing de jazz (ride e chimbal de pé)', style: 'jazz', p: [{ rJRide: 'X...x.x.X...x.x.', rJHatP: '....x.......x...', rJKick: 'o.......o.......', rJSnare: '......o.......o.' }, { rJRide: 'X...x.x.X...x.x.', rJHatP: '....x.......x...', rJKick: 'o.......o.....o.', rJSnare: '...o......o....o' }] },
  jazzBrush: { name: 'Balada de escovinha (bem leve)', style: 'jazz', p: [{ rBBrush: '....x.......x...', rBStir: 'o.......o.......', rBRideB: 'x...x.x.x...x.x.', rJKick: 'o.......o.......' }] },
  jazzBalada: { name: 'Balada com ride suave', style: 'jazz', p: [{ rJRide: 'x...o.o.x...o.o.', rJHatP: '....x.......x...', rJKick: 'o.......o.......', rJSide: '............o...' }] },
  bossaNova: { name: 'Bossa nova (aro, chimbal e ganzá)', style: 'jazz', p: [{ rJSide: 'x..x..x...x..x..', rJHat: 'x.o.x.o.x.o.x.o.', rJKick: 'x..x....x..x....', rPGanza: 'xoxoxoxoxoxoxoxo' }, { rJSide: 'x..x..x...x.x...', rJHat: 'x.o.x.o.x.o.x.o.', rJKick: 'x..x....x..x....', rPGanza: 'xoxoxoxoxoxoxoxo' }] },
  bossaLeve: { name: 'Bossa leve (só percussão)', style: 'jazz', p: [{ rPGanza: 'XoxoXoxoXoxoXoxo', rJSide: 'x..x..x...x..x..', rPTriM: 'o.x.o.x.o.x.o.x.' }] },
  sambaCancao: { name: 'Samba-canção (lento, com agogô)', style: 'jazz', p: [{ rLTom: 'o.......X.......', rJKick: 'x.......x.......', rPCabasa: 'xoxoxoxoxoxoxoxo', rPAgogoH: 'x.x...x...x.x...', rPAgogoL: '...x.......x....', rJSide: '..x..x....x..x..' }] },
  latinJazz: { name: 'Latin jazz (guiro e congas)', style: 'jazz', p: [{ rJRideB: 'x.x.x.x.x.x.x.x.', rPGuiro: 'x...x.x.x...x.x.', rConga: '......x.......x.', rCongaG: '..x.......x.x...', rJKick: 'x.....x.x.......' }] },
};
