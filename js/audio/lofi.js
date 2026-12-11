// Brisa Lab Studio — pacote Lo-fi hip hop: instrumentos com "cor" de fita/vinil (filtro, saturação,
// oscilação de fita) feitos a partir das gravações reais CC0 e dos sintetizadores do app,
// e as "cores" de bateria (poeira, fita, rádio…). Tudo gerado por código sobre material CC0.

/**
 * base: instrumento de origem · lp: filtro passa-baixa (Hz) · hp: passa-alta · wow: oscilação de fita (0..1)
 * sat: saturação (0..1) · vol: ganho em dB · chorus: 0..1
 */
export const LOFI_INST = {
  lfPiano: { name: 'Piano lo-fi abafado', base: 'rPiano', lp: 2300, hp: 90, wow: 0.35, sat: 0.25, vol: 1 },
  lfPianoFelt: { name: 'Piano de feltro (bem macio)', base: 'rPiano', lp: 1300, hp: 120, wow: 0.25, sat: 0.12, vol: 3 },
  lfRhodes: { name: 'Rhodes lo-fi (piano elétrico)', base: 'rRhodes', lp: 2800, hp: 80, wow: 0.4, sat: 0.3, chorus: 0.3, vol: 0 },
  lfRhodesSynth: { name: 'Piano elétrico sintetizado lo-fi', base: 'epiano', lp: 2600, hp: 90, wow: 0.45, sat: 0.35, vol: 0 },
  lfGuitar: { name: 'Guitarra jazz lo-fi', base: 'rGuitarraJazz', lp: 2600, hp: 140, wow: 0.35, sat: 0.3, vol: 0 },
  lfNylon: { name: 'Violão nylon lo-fi', base: 'rViolaoNylon', lp: 2800, hp: 120, wow: 0.3, sat: 0.2, vol: 0 },
  lfVibra: { name: 'Vibrafone lo-fi', base: 'rVibra', lp: 3200, hp: 150, wow: 0.3, sat: 0.2, vol: 0 },
  lfKalimba: { name: 'Kalimba lo-fi', base: 'rKalimba', lp: 3000, hp: 180, wow: 0.35, sat: 0.2, vol: 0 },
  lfMusicBox: { name: 'Caixinha de música velha', base: 'celesta', lp: 3600, hp: 300, wow: 0.7, sat: 0.3, vol: -2 },
  lfHarp: { name: 'Harpa lo-fi', base: 'rHarpa', lp: 2800, hp: 150, wow: 0.3, sat: 0.15, vol: 0 },
  lfSax: { name: 'Sax lo-fi (fita antiga)', base: 'rSax', lp: 2400, hp: 200, wow: 0.3, sat: 0.3, vol: 0 },
  lfTrumpet: { name: 'Trompete com surdina lo-fi', base: 'rTrompeteSurdina', lp: 2600, hp: 250, wow: 0.3, sat: 0.25, vol: 0 },
  lfFlute: { name: 'Flauta lo-fi', base: 'rFlauta', lp: 3000, hp: 250, wow: 0.3, sat: 0.15, vol: 0 },
  lfStrings: { name: 'Cordas lo-fi (sample de vinil)', base: 'rCordas', lp: 2200, hp: 200, wow: 0.5, sat: 0.3, vol: 0 },
  lfChoir: { name: 'Coro lo-fi (vozes de fundo)', base: 'rCoroVoz', lp: 2400, hp: 200, wow: 0.45, sat: 0.2, vol: 0 },
  lfPad: { name: 'Pad quentinho lo-fi', base: 'rPadNewAge', lp: 1800, hp: 120, wow: 0.4, sat: 0.2, vol: 0 },
  lfSynthPad: { name: 'Pad de sintetizador lo-fi', base: 'padEspacial', lp: 1600, hp: 100, wow: 0.5, sat: 0.25, vol: 0 },
  lfLead: { name: 'Sintetizador lead lo-fi', base: 'synth', lp: 2000, hp: 150, wow: 0.45, sat: 0.35, vol: 0 },
  lfBass: { name: 'Contrabaixo lo-fi', base: 'rContrabaixo', lp: 900, hp: 35, wow: 0.15, sat: 0.3, vol: 1 },
  lfBassE: { name: 'Baixo elétrico lo-fi', base: 'rBaixo', lp: 1000, hp: 35, wow: 0.15, sat: 0.35, vol: 0 },
  lfSub: { name: 'Sub grave lo-fi (808 macio)', base: 'baixo808', lp: 420, hp: 28, wow: 0.1, sat: 0.2, vol: -1 },
};
export const LOFI_IDS = Object.keys(LOFI_INST);
export const lofiBase = (id) => LOFI_INST[id]?.base || id;

/** Cores para a bateria (aplicadas ao canal todo). */
export const KIT_COLORS = {
  limpo: { name: 'Limpo (original)' },
  poeira: { name: 'Poeira de vinil (lo-fi clássico)', lp: 5200, hp: 40, sat: 0.35, wow: 0 },
  fita: { name: 'Fita cassete (morno e balançando)', lp: 4200, hp: 50, sat: 0.45, wow: 0.25 },
  abafado: { name: 'Abafado (como no quarto ao lado)', lp: 1800, hp: 60, sat: 0.2, wow: 0 },
  radio: { name: 'Rádio antigo (fino e distante)', lp: 3200, hp: 420, sat: 0.5, wow: 0 },
  sp: { name: 'Sampler anos 90 (crocante)', lp: 9000, hp: 35, sat: 0.6, crush: 1, wow: 0 },
  pesado: { name: 'Pesado (trap, com mais punch)', lp: 14000, hp: 28, sat: 0.3, wow: 0 },
  neon: { name: 'Neon anos 80 (brilhante, com chorus)', lp: 11000, hp: 40, sat: 0.12, chorus: 0.25, wow: 0 },
};

/**
 * Monta a cadeia de cor: entrada → passa-alta → passa-baixa → saturação → (oscilação de fita) → saída.
 * L = duração do loop (o LFO tem ciclos inteiros no loop). Devolve o nó de entrada.
 */
export function colorChain(Tone, def, L, out) {
  if (!def || (!def.lp && !def.hp && !def.drive && !def.sat && !def.wow && !def.chorus && !def.trem)) return out;
  const qL = (f) => (L ? Math.max(1, Math.round(f * L)) / L : f);
  const nodes = [];
  if (def.hp) nodes.push(new Tone.Filter({ type: 'highpass', frequency: def.hp, Q: 0.5 }));
  // pedal de distorção (rock): antes do passa-baixa, que faz o papel da caixa do amplificador
  if (def.drive) nodes.push(new Tone.Distortion({ distortion: def.drive, wet: 1, oversample: '2x' }), new Tone.Filter({ type: 'peaking', frequency: 900, Q: 0.8, gain: 3 }));
  if (def.lp) nodes.push(new Tone.Filter({ type: 'lowpass', frequency: def.lp, Q: 0.6, rolloff: -24 }));
  if (def.sat) nodes.push(new Tone.Distortion({ distortion: def.sat * 0.5, wet: Math.min(0.7, def.sat), oversample: 'none' }));
  if (def.crush) nodes.push(new Tone.Chebyshev({ order: 3, wet: 0.12 }));
  if (def.chorus) nodes.push(new Tone.Chorus({ frequency: qL(0.5), delayTime: 3, depth: 0.4, wet: def.chorus }).start());
  if (def.trem) nodes.push(new Tone.Tremolo({ frequency: qL(5.2), depth: def.trem, spread: 60 }).start(0));
  if (def.wow) nodes.push(new Tone.Vibrato({ frequency: qL(0.55), depth: Math.min(0.5, def.wow * 0.12) }));
  if (def.vol) nodes.push(new Tone.Volume(def.vol));
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  nodes[nodes.length - 1].connect(out);
  return nodes[0];
}

/** Ritmos do pacote lo-fi (Estúdio e aba Música). X = forte, x = normal, o = fantasma (baixinho). */
export const LOFI_KITS = {
  lofiDusty: { name: 'Lo-fi clássico (real, com poeira)', style: 'lofi', color: 'poeira', p: [{ rLKick: 'X.....x...x.....', rLSnare: '....X.......X...', rLHat: 'x.o.x.o.x.o.x.o.' }, { rLKick: 'X.....x...x..x..', rLSnare: '....X.......X..o', rLHat: 'x.o.x.o.x.o.x.xo' }] },
  lofiLazy: { name: 'Lo-fi preguiçoso (caixa abafada)', style: 'lofi', color: 'fita', p: [{ rLKick: 'X......x.x......', rLSnareM: '....X.......X...', rLHat: 'x.x.x.x.x.x.x.xo', rLRim: '...........o....' }, { rLKick: 'X......x.x....x.', rLSnareM: '....X.......X...', rLHat: 'x.x.x.x.x.x.x.x.', rLHatO: '..............x.' }] },
  boombap90: { name: 'Boom bap anos 90 (real)', style: 'lofi', color: 'sp', p: [{ rBKick: 'X.....x.x.....x.', rBSnare: '....X.o.....X..o', rBHat: 'x.x.x.x.x.x.x.x.' }, { rBKick: 'X..x......x.x...', rBSnare: '....X.......X...', rBHat: 'x.x.x.x.x.x.x.x.', rLHatO: '..............x.' }] },
  boombapPesado: { name: 'Boom bap pesado (bumbo forte)', style: 'lofi', color: 'poeira', p: [{ rLKickP: 'X..x......X..x..', rLSnare: '....X.......X...', rLHatH: 'x.x.x.x.x.x.x.x.' }, { rLKickP: 'X..x....x.X.....', rLSnare: '....X.......X.o.', rLHatH: 'x.x.x.x.x.x.x.x.' }] },
  chillhop: { name: 'Chillhop (aro e chocalho)', style: 'lofi', color: 'poeira', p: [{ rLKick: 'X......x..x.....', rLRim: '....X.......X...', rShaker: 'x.x.x.x.x.x.x.x.', rLHat: '..o...o...o...o.' }, { rLKick: 'X......x..x..x..', rLRim: '....X.......X..o', rShaker: 'x.x.x.x.x.x.x.x.', rLHatO: '..............x.' }] },
  jazzhop: { name: 'Jazzhop de escovinha (real)', style: 'lofi', color: 'fita', p: [{ rBKick: 'X.......x.x.....', rBBrush: '....X.......X...', rBStir: 'o.......o.......', rBHatB: '..x...x...x...x.' }, { rBKick: 'X.....x...x.....', rBBrush: '....X.......X.o.', rBStir: 'o.......o.......', rLRide: 'x...x.x.x...x.x.' }] },
  lofiHalf: { name: 'Meio-tempo (bem lento e pesado)', style: 'lofi', color: 'fita', p: [{ rLKick: 'X.........x.....', rLSnare: '........X.......', rLHat: 'x.x.x.x.x.x.x.x.' }, { rLKick: 'X.....x...x.....', rLSnare: '........X.......', rLHat: 'x.x.x.x.x.x.xox.' }] },
  lofiLeve: { name: 'Só aro e chimbal (bem leve)', style: 'lofi', color: 'abafado', p: [{ rLKick: 'x.........x.....', rLRim: '....x.......x...', rLHat: 'x.o.x.o.x.o.x.o.' }] },
  lofiSintetico: { name: 'Lo-fi sintetizado (macio)', style: 'lofi', color: 'poeira', p: [{ kickSoft: 'X.....x...x.....', snareLo: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', vinyl: '.o.....o...o..o.' }] },
  lofiEstalo: { name: 'Lo-fi com estalo de dedo', style: 'lofi', color: 'poeira', p: [{ kickSoft: 'X......x..x.....', snapLo: '....X.......X...', rLHat: 'x.o.x.o.x.o.x.o.' }, { kickSoft: 'X......x..x..x..', snapLo: '....X.......X...', rLHat: 'x.o.x.o.x.o.xxo.' }] },
  lofi808: { name: 'Lo-fi com 808 (moderno)', style: 'lofi', color: 'poeira', p: [{ kick808: 'X......x..x.....', clapLo: '....X.......X...', rLHat: 'x.x.x.xxx.x.x.x.' }, { kick808: 'X......x...x.x..', clapLo: '....X.......X...', rLHat: 'x.x.x.x.x.xxx.x.' }] },
  lofiTons: { name: 'Batida com tons (suave)', style: 'lofi', color: 'abafado', p: [{ rLKick: 'X.......x.......', rLTom: '......x.......x.', rLTomH: '..x.......x.....', rLRim: '....x.......x...' }] },
};
