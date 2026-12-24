// Toca as notas de um canal do Estúdio com as articulações (usado ao vivo e na renderização).
import { makeInstrument } from './music.js';
import { isSampleInst } from './samples.js';
import { artChain, resolveArts, hasArt, LAG } from './artic.js';

/**
 * Cria o instrumento já preparado para articulações.
 * Retorna { play(nt, t, dSec, v), lag, dispose }: t é o momento em que a nota deve SOAR.
 */
export function makeNotePlayer(Tone, inst, L, dest, notes = [], key = 0, scale = null, live = false) {
  const getNotes = typeof notes === 'function' ? notes : () => notes;
  let cache = null;
  const resolve = (nt) => { if (!live && cache) return cache(nt); const r = resolveArts(getNotes(), typeof key === 'function' ? key() : key, typeof scale === 'function' ? scale() : scale); if (!live) cache = r; return r(nt); };
  const anyArt = live || getNotes().some(hasArt);
  if (isSampleInst(inst) || !anyArt) {
    const base = makeInstrument(inst, L, dest);
    return { lag: 0, hold: base.hold, play: (nt, t, d, v) => { const art = hasArt(nt) ? resolve(nt) || { fi: nt.fi || 0, fo: nt.fo || 0 } : null; isSampleInst(inst) ? base(nt.n, t, d, v, art) : base(nt.n, t, d, v); }, dispose() {} };
  }
  const ch = artChain(Tone, dest);
  const base = makeInstrument(inst, L, ch.input);
  return { lag: LAG, play: (nt, t, d, v) => ch.play(base, nt.n, t - LAG, d, v, hasArt(nt) ? resolve(nt) || { fi: nt.fi || 0, fo: nt.fo || 0 } : null), dispose: ch.dispose };
}
