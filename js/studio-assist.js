// Brisa Lab Studio — assistente do Estúdio: monta um padrão completo (instrumentos, notas, ritmo,
// velocidade e escala) a partir de "para que é" + "estilo", em linguagem simples.
import { INSTRUMENTS } from './audio/music.js';
import { KITS, THEMES, notesFromAuto } from './audio/instruments.js';
import { CULTURES, PURPOSES } from './recipes.js';
import { rng } from './audio/dsp.js';

// objetivo → como a música se comporta (sem termos técnicos na interface)
export const GOALS = {
  dormir: { name: 'Dormir', icon: '🌙', dica: 'Bem lento, poucas notas, sem batida.', bpm: [50, 58], dens: 0.18, space: 0.85, lead: ['gotas', 'lenta'], leadVol: 0.55, pad: 'lenta', padVol: 0.4, bells: false, bass: null, drums: null, calm: true, modern: { leads: ['rPiano', 'rHarpa', 'rVibArco'], pads: ['rPadNewAge', 'padEspacial'], theme: 'ambiente', scale: 'lydian' } },
  meditar: { name: 'Meditar', icon: '🧘', dica: 'Nota contínua de fundo, toques longos e espaçados.', bpm: [52, 62], dens: 0.25, space: 0.85, lead: ['lenta', 'gotas'], leadVol: 0.6, pad: 'drone', padVol: 0.45, bells: true, bass: null, drums: null, calm: true, modern: { leads: ['rHang', 'rVibArco', 'rFlautaBambu'], soft: ['rTacas', 'rSinosMao'], pads: ['rPadArco', 'padEspacial'], theme: 'meditacao', scale: 'penta' } },
  relaxar: { name: 'Relaxar', icon: '🌿', dica: 'Leve e acolhedor, melodia espaçada.', bpm: [58, 68], dens: 0.32, space: 0.65, lead: ['melodia', 'lenta'], leadVol: 0.65, pad: 'acordes', padVol: 0.4, bells: true, bass: null, drums: null, calm: true, modern: { leads: ['rPiano', 'rViolaoNylon', 'rHarpa'], soft: ['rKalimba', 'rVibra'], pads: ['rPadNewAge', 'rCordas'], theme: 'meditacao', scale: 'major' } },
  transe: { name: 'Transe / xamânico', icon: '🌀', dica: 'Tambor constante e repetitivo, nota grave contínua.', bpm: [108, 120], dens: 0.45, space: 0.7, lead: ['ostinato', 'melodia'], leadVol: 0.55, pad: 'drone', padVol: 0.5, bells: false, bass: null, drums: 'transe', modern: { leads: ['rHang', 'flautaNativa'], pads: ['coroGrave', 'padEscuro'], kits: ['frameReal', 'xama'], theme: 'indigena', scale: 'minorPenta' } },
  sensual: { name: 'Romântico / sensual', icon: '🌹', dica: 'Lento e envolvente, baixo macio e batida leve.', bpm: [66, 78], dens: 0.4, space: 0.5, lead: ['melodia'], leadVol: 0.6, pad: 'acordes', padVol: 0.45, bells: false, bass: 'baixo', drums: 'suave', swing: 0.35, modern: { leads: ['rSax', 'rRhodes', 'rViolaoNylon'], pads: ['rRhodes', 'rPadNewAge'], kits: ['jazzReal', 'cajonReal'], basses: ['rContrabaixo', 'rBaixo'], theme: 'jazz', scale: 'dorian' } },
  estudar: { name: 'Estudar / focar', icon: '📚', dica: 'Lo-fi tranquilo: acordes, baixo e batida suave e constante.', bpm: [72, 84], dens: 0.42, space: 0.35, lead: ['gotas', 'melodia'], leadVol: 0.5, pad: 'acordes', padVol: 0.55, bells: false, bass: 'baixo', drums: 'suave', swing: 0.5, modern: { leads: ['rVibra', 'rPiano', 'rKalimba'], pads: ['rRhodes', 'rPiano'], kits: ['boombapReal'], basses: ['rBaixo', 'rContrabaixo'], theme: 'hiphop', scale: 'minor' } },
  yoga: { name: 'Yoga', icon: '🤸', dica: 'Fluido, com percussão de mão bem baixinha.', bpm: [60, 72], dens: 0.3, space: 0.7, lead: ['melodia', 'lenta'], leadVol: 0.6, pad: 'drone', padVol: 0.45, bells: true, bass: null, drums: 'mao', modern: { leads: ['rHang', 'rBansuri', 'rVibArco'], soft: ['rKalimba'], pads: ['tanpura', 'rPadArco'], kits: ['maosReal', 'frameReal'], theme: 'meditacao', scale: 'penta' } },
};

// estilos com nomes simples (usa as culturas do questionário)
export const STYLES = {
  moderno: { name: 'Moderno / neutro', icon: '✨' },
  oriental: { name: 'Oriental (japonês)', icon: '🎋', c: 'japones' },
  chines: { name: 'Chinês', icon: '🏮', c: 'chines' },
  hindu: { name: 'Hindu / indiano', icon: '🪔', c: 'indiano' },
  tibetano: { name: 'Tibetano', icon: '☸️', c: 'tibetano' },
  andino: { name: 'Andino', icon: '🏔️', c: 'andino' },
  indigena: { name: 'Indígena', icon: '🪶', c: 'nativo' },
  egipcio: { name: 'Egípcio / árabe', icon: '🏜️', c: 'arabe' },
  celta: { name: 'Celta', icon: '☘️', c: 'celta' },
  africano: { name: 'Africano', icon: '🌍', c: 'africano' },
  brasileiro: { name: 'Brasileiro', icon: '🇧🇷', c: 'brasileiro' },
  sacro: { name: 'Sacro / igreja', icon: '⛪', c: 'igreja' },
  cosmico: { name: 'Cósmico', icon: '🪐', c: 'espacial' },
};

const DRONES = new Set(['tanpura', 'coroGrave', 'padEscuro', 'didg', 'monocordio', 'harmonium', 'rHarmonio', 'rOrgaoTubos', 'rDungchen']);
const has = (id) => !!INSTRUMENTS[id];
const clean = (s) => String(s || '').replace(/^🎙️\s*/, '');

/**
 * Monta um padrão a partir do objetivo e do estilo.
 * makeInst(inst, key) e makeKit(kit, bars, fill) criam canais no formato do estúdio.
 */
export function assistPattern(goalId, styleId, { seed = Date.now(), makeInst, makeKit, name } = {}) {
  const G = GOALS[goalId] || GOALS.relaxar;
  const St = STYLES[styleId] || STYLES.moderno;
  const C = St.c ? CULTURES[St.c] : null;
  const r = rng(seed >>> 0);
  const pick = (arr) => (arr && arr.length ? arr[Math.floor(r() * arr.length)] : null);
  const forbid = new Set(G.calm ? PURPOSES.sono.forbid : []);
  const ok = (list) => (list || []).filter((i) => has(i) && !forbid.has(i));
  const M = G.modern;
  const theme = C?.theme && THEMES[C.theme] ? C.theme : M.theme;
  const scale = C?.theme ? THEMES[theme].scale : M.scale;
  const key = pick([0, 2, 4, 5, 7, 9]);
  const bpm = Math.round(G.bpm[0] + r() * (G.bpm[1] - G.bpm[0]));
  const bars = 4;
  const base = { key, scale, bpm, bars, theme, dens: G.dens };
  const ch = [];
  const fill = (c, pat, oct, vol, role, dens = G.dens) => {
    const notes = notesFromAuto({ ...base, inst: c.inst, pat, oct, dens, seed: Math.floor(r() * 1e9) });
    c.notes = notes.map((nt) => ({ s: nt.s, n: nt.n, d: Math.min(nt.d, bars * 16 - nt.s), v: Math.min(1, nt.v) }));
    c.base = 60 + key + 12 * oct;
    c.vol = vol; c.role = role;
    return c;
  };
  // melodia principal
  const lead = pick(ok(C?.leads)) || pick(ok(M.leads)) || 'rPiano';
  ch.push(fill(makeInst(lead, key), pick(G.lead), 0, G.leadVol, 'Melodia'));
  // fundo (pad ou nota contínua)
  const padId = pick(ok(C?.pads)) || pick(ok(M.pads));
  if (padId) {
    const isDrone = G.pad === 'drone' || DRONES.has(padId);
    ch.push(fill(makeInst(padId, key), isDrone ? 'drone' : G.pad, -1, G.padVol, isDrone ? 'Nota de fundo' : 'Acordes de fundo', Math.min(G.dens, 0.4)));
  }
  // enfeites (sinos, kalimba…)
  if (G.bells) {
    const soft = pick(ok(C?.soft).filter((i) => i !== lead)) || pick(ok(M.soft).filter((i) => i !== lead));
    if (soft) ch.push(fill(makeInst(soft, key), 'gotas', 1, 0.4, 'Enfeites', 0.18));
  }
  // grave
  if (G.bass) {
    const b = pick(ok(M.basses)) || 'rBaixo';
    if (has(b)) ch.push(fill(makeInst(b, key), G.bass, -1, 0.55, 'Grave'));
  }
  // ritmo
  if (G.drums) {
    const kits = (C?.kits || []).filter((k) => KITS[k]);
    let kit = pick(kits) || pick(M.kits) || 'frameReal';
    if (G.drums === 'suave' && !kits.length) kit = pick(M.kits);
    const k = makeKit(kit, bars, true);
    if (G.drums === 'transe') {
      // batida constante em colcheias, com acento no tempo forte
      const main = k.pieces[0];
      k.notes = [];
      for (let s = 0; s < bars * 16; s += 2) k.notes.push({ s, drum: main, v: s % 4 === 0 ? 0.85 : 0.55 });
      k.pieces = [main, ...k.pieces.slice(1)];
    } else if (G.drums === 'mao' || G.drums === 'suave') {
      for (const nt of k.notes) nt.v = Math.min(nt.v, 0.6);
    }
    k.vol = G.drums === 'transe' ? 0.7 : G.drums === 'mao' ? 0.35 : 0.5;
    k.role = 'Ritmo';
    ch.push(k);
  }
  const nomeStyle = St.name.split(' (')[0].split(' /')[0];
  return {
    name: name || `${G.name.split(' /')[0]} · ${nomeStyle}`,
    bpm, bars, key, scale, theme, swing: G.swing || 0, space: G.space, tune: 440, ch,
    resumo: `${ch.map((c) => `${c.role}: ${clean(c.name)}`).join(' · ')}. Velocidade ${bpm} BPM.` + (C?.subs ? ' ' + C.subs : ''),
  };
}
