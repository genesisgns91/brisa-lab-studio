// Brisa Lab Studio — junta os pacotes de estilo (lo-fi, jazz e bossa…): instrumentos derivados e ritmos.
import { LOFI_INST, LOFI_KITS } from './lofi.js';
import { JAZZ_INST, JAZZ_KITS } from './jazz.js';
import { TRAP_INST, TRAP_KITS, SYNTH_INST, SYNTH_KITS } from './urban.js';
import { CINE_INST, CINE_KITS } from './cine.js';
import { AFRO_INST, AFRO_KITS } from './afro.js';

export const PACK_INST = { ...LOFI_INST, ...JAZZ_INST, ...TRAP_INST, ...SYNTH_INST, ...CINE_INST, ...AFRO_INST };
export const PACK_KITS = { ...LOFI_KITS, ...JAZZ_KITS, ...TRAP_KITS, ...SYNTH_KITS, ...CINE_KITS, ...AFRO_KITS };
export const packBase = (id) => (PACK_INST[id] ? PACK_INST[id].base || id : id);
/** Pacotes para as listas da interface. */
export const PACKS = {
  lofi: { name: 'Lo-fi hip hop', icon: '🎧', prefix: '📼' },
  jazz: { name: 'Jazz de café e Bossa nova', icon: '🎷', prefix: '🎷' },
  trap: { name: 'Trap e R&B', icon: '💎', prefix: '💎' },
  synth: { name: 'Synthwave (anos 80)', icon: '🌆', prefix: '🌆' },
  cine: { name: 'Ambiente e cinematográfico', icon: '🎬', prefix: '🎬' },
  reggae: { name: 'Reggae e afrobeat', icon: '🌞', prefix: '🌞' },
};
export const packOfInst = (id) => (LOFI_INST[id] ? 'lofi' : JAZZ_INST[id] ? 'jazz' : TRAP_INST[id] ? 'trap' : SYNTH_INST[id] ? 'synth' : CINE_INST[id] ? 'cine' : AFRO_INST[id] ? 'reggae' : null);
