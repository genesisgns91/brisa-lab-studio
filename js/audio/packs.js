// Brisa Lab Studio — junta os pacotes de estilo (lo-fi, jazz e bossa…): instrumentos derivados e ritmos.
import { LOFI_INST, LOFI_KITS } from './lofi.js';
import { JAZZ_INST, JAZZ_KITS } from './jazz.js';

export const PACK_INST = { ...LOFI_INST, ...JAZZ_INST };
export const PACK_KITS = { ...LOFI_KITS, ...JAZZ_KITS };
export const packBase = (id) => PACK_INST[id]?.base || id;
/** Pacotes para as listas da interface. */
export const PACKS = {
  lofi: { name: 'Lo-fi hip hop', icon: '🎧', prefix: '📼' },
  jazz: { name: 'Jazz de café e Bossa nova', icon: '🎷', prefix: '🎷' },
};
export const packOfInst = (id) => (LOFI_INST[id] ? 'lofi' : JAZZ_INST[id] ? 'jazz' : null);
