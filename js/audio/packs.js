// Brisa Lab Studio — junta os pacotes de estilo (lo-fi, jazz e bossa…): instrumentos derivados e ritmos.
import { LOFI_INST, LOFI_KITS } from './lofi.js';
import { JAZZ_INST, JAZZ_KITS } from './jazz.js';
import { TRAP_INST, TRAP_KITS, SYNTH_INST, SYNTH_KITS } from './urban.js';
import { CINE_INST, CINE_KITS } from './cine.js';
import { AFRO_INST, AFRO_KITS } from './afro.js';
import { ROCK_INST, ROCK_KITS, CLASS_INST, CLASS_KITS } from './rock.js';
import { ELECTRO_INST, ELECTRO_KITS } from './electro.js';
import { BR_INST, BR_KITS, GOSPEL_INST, GOSPEL_KITS } from './brasil.js';
import { POP_INST, POP_KITS, BAILE_INST, BAILE_KITS, PISTA_INST, PISTA_KITS } from './popular.js';

export const PACK_INST = { ...LOFI_INST, ...JAZZ_INST, ...TRAP_INST, ...SYNTH_INST, ...CINE_INST, ...AFRO_INST, ...BR_INST, ...GOSPEL_INST, ...ROCK_INST, ...CLASS_INST, ...ELECTRO_INST, ...POP_INST, ...BAILE_INST, ...PISTA_INST };
export const PACK_KITS = { ...LOFI_KITS, ...JAZZ_KITS, ...TRAP_KITS, ...SYNTH_KITS, ...CINE_KITS, ...AFRO_KITS, ...BR_KITS, ...GOSPEL_KITS, ...ROCK_KITS, ...CLASS_KITS, ...ELECTRO_KITS, ...POP_KITS, ...BAILE_KITS, ...PISTA_KITS };
export const packBase = (id) => (PACK_INST[id] ? PACK_INST[id].base || id : id);
/** Pacotes para as listas da interface. */
export const PACKS = {
  lofi: { name: 'Lo-fi hip hop', icon: '🎧', prefix: '📼' },
  jazz: { name: 'Jazz de café e Bossa nova', icon: '🎷', prefix: '🎷' },
  trap: { name: 'Trap e R&B', icon: '💎', prefix: '💎' },
  synth: { name: 'Synthwave (anos 80)', icon: '🌆', prefix: '🌆' },
  cine: { name: 'Ambiente e cinematográfico', icon: '🎬', prefix: '🎬' },
  reggae: { name: 'Reggae e afrobeat', icon: '🌞', prefix: '🌞' },
  brasil: { name: 'Samba, MPB e forró', icon: '🪇', prefix: '🪇' },
  gospel: { name: 'Gospel e louvor', icon: '🙏', prefix: '🙏' },
  rock: { name: 'Rock e indie', icon: '🎸', prefix: '🎸' },
  classico: { name: 'Piano solo e clássico', icon: '🎹', prefix: '🎹' },
  eletro: { name: 'Eletrônica e house', icon: '🎛️', prefix: '🎛️' },
  pop: { name: 'Pop, disco e funk soul', icon: '🎤', prefix: '🎤' },
  baile: { name: 'Funk, sertanejo e latina', icon: '🔥', prefix: '🔥' },
  pista: { name: 'EDM, metal e country', icon: '⚡', prefix: '⚡' },
};
export const packOfInst = (id) => (LOFI_INST[id] ? 'lofi' : JAZZ_INST[id] ? 'jazz' : TRAP_INST[id] ? 'trap' : SYNTH_INST[id] ? 'synth' : CINE_INST[id] ? 'cine' : AFRO_INST[id] ? 'reggae' : BR_INST[id] ? 'brasil' : GOSPEL_INST[id] ? 'gospel' : ROCK_INST[id] ? 'rock' : CLASS_INST[id] ? 'classico' : ELECTRO_INST[id] ? 'eletro' : POP_INST[id] ? 'pop' : BAILE_INST[id] ? 'baile' : PISTA_INST[id] ? 'pista' : null);
