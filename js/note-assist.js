// Brisa Lab Studio — assistente de notas do piano roll (v1.40).
// 1) cria notas para UM instrumento no tema/ritmo escolhido, combinando com o tom, os acordes
//    e a bateria das outras faixas do padrão (teoria musical no aparelho; IA online opcional);
// 2) revisa as notas que a pessoa criou: encaixa no tempo/groove do tema e, se pedido,
//    leva notas fora do tom para a nota mais próxima que combina. Nunca apaga notas.
import { SCALES } from './audio/music.js';
import { THEMES } from './audio/instruments.js';
import { availableTypes } from './audio/inst-types.js';
import { rng } from './audio/dsp.js';
import { STYLES as ASTYLES } from './studio-assist.js';

const NOTAS = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const mod12 = (n) => ((n % 12) + 12) % 12;

/** O que o instrumento faz na música (termos simples). */
export const ROLES = {
  melodia: { name: 'Melodia', icon: '🎵', dica: 'a parte que a gente cantarola' },
  acordes: { name: 'Acordes', icon: '🎹', dica: 'várias notas juntas, a base' },
  baixo: { name: 'Grave', icon: '🎸', dica: 'notas graves que seguram o ritmo' },
  arpejo: { name: 'Dedilhado', icon: '🪉', dica: 'notas do acorde uma de cada vez' },
  enfeites: { name: 'Enfeites', icon: '✨', dica: 'poucos toques agudos e brilhantes' },
  fundo: { name: 'Nota de fundo', icon: '🌫️', dica: 'notas longas e contínuas' },
};
export const AMOUNTS = { poucas: ['Poucas', 0.35], medio: ['Médio', 0.6], muitas: ['Muitas', 0.85] };

// ---------------------------------------------------------------- grooves (ritmo de cada tema)
// Ritmos de 16 casas (1 compasso): X = toque forte, x = toque, . = silêncio.
// Grave: 1 = nota principal do acorde, 3 = terça, 5 = quinta, 8 = oitava acima.
const GROOVES = {
  calmo: { name: 'suave', grid: 2, legato: 1, arp: 4, mel: ['x...x...x.......', 'x.....x.x...x...', 'x.......x...x...', '..x.x.......x...'], comp: ['x...............', 'x.......x.......'], bass: ['1...............', '1.......5.......'] },
  lofi: { name: 'lo-fi', grid: 2, legato: 0.9, arp: 2, mel: ['x..x..x...x.....', 'x...x.x.....x...', '..x.x...x..x....'], comp: ['x...............', 'x.....x.........', 'x.........x.....'], bass: ['1......1..5.....', '1.........1..5..'], followKick: true },
  jazz: { name: 'jazz', grid: 2, legato: 0.85, arp: 2, mel: ['x.x.x..x..x.x...', '..x.x.x.x...x...', 'x...x.x.x.x.....'], comp: ['x.....x.........', '...x......x.....', 'x.........x..x..'], bass: ['W'] },
  bossa: { name: 'bossa nova', grid: 1, legato: 0.8, arp: 2, mel: ['x..x..x...x..x..', '..x.x..x.x......', 'x...x..x..x.....'], comp: ['x..x..x...x..x..', 'x..x...x..x..x..'], bass: ['1.....5.1.....5.'] },
  trap: { name: 'trap', grid: 1, legato: 0.6, arp: 1, mel: ['x.xx..x...x.x.x.', 'x..x..x.x..x..x.', 'x.x...x.x.x.....'], comp: ['x...............', 'x.......x.......'], bass: ['1......1..1.....', '1.........1.....'], followKick: true },
  rnb: { name: 'R&B', grid: 1, legato: 0.85, arp: 2, mel: ['..x.x..x..x.....', 'x...x.xx........', '..x...x.x.x.....'], comp: ['x.......x.....x.', 'x.........x.....'], bass: ['1.....1...5..1..', '1......1..5.....'], followKick: true },
  synth: { name: 'synthwave', grid: 2, legato: 0.8, arp: 1, mel: ['x..x..x.x..x..x.', 'x.x.x...x...x...'], comp: ['x...............', 'x.......x.......'], bass: ['1.8.1.8.1.8.1.8.', '1.1.1.1.1.1.5.5.'] },
  cine: { name: 'cinema', grid: 4, legato: 1, arp: 2, mel: ['x.......x...x...', 'x...........x...', 'x.......x.......'], comp: ['x...............'], bass: ['1...............', '1.......5.......'] },
  reggae: { name: 'reggae', grid: 2, legato: 0.5, arp: 2, mel: ['..x.x...x.x.....', 'x...x.x...x.....'], comp: ['..x...x...x...x.', '....x.......x...'], bass: ['1...5.1...1.5...', '..1.1...5...3.1.'] },
  afro: { name: 'afro', grid: 1, legato: 0.7, arp: 2, mel: ['x..x..x...x.x...', '..x..x.x..x.x...'], comp: ['..x..x..x..x.x..', 'x..x..x.x..x..x.'], bass: ['1..1..5...1.5...', '1...1..5..1.....'] },
  samba: { name: 'samba', grid: 1, legato: 0.6, arp: 1, mel: ['x.xx.x.x.x.x.xx.', '..x.x.xx.x.x....'], comp: ['x.x..x.x.x..x.x.', 'x..x..x.x.x..x..'], bass: ['1...5..51...5..5', '1.....5.1.....5.'] },
  mpb: { name: 'MPB', grid: 1, legato: 0.85, arp: 2, mel: ['x..x..x.x.......', '..x.x...x..x....', 'x...x..x..x.....'], comp: ['x..x..x...x.x...', 'x.....x...x.....'], bass: ['1.....5.1.....5.', '1.......5.......'] },
  forro: { name: 'forró', grid: 1, legato: 0.7, arp: 2, mel: ['x..x..x.x.x.x...', 'x.x.x..x..x.....'], comp: ['x..x..x.x..x..x.', 'x..x...xx..x...x'], bass: ['1..5..8.1..5..8.', '1..5...51..5...5'] },
  gospel: { name: 'louvor', grid: 2, legato: 0.95, arp: 2, mel: ['x...x.x.x.......', '..x.x...x...x...', 'x.......x.x.x...'], comp: ['x.........x.....', 'x.......x.......'], bass: ['1.......1...5...', '1...........5...'] },
  rock: { name: 'rock', grid: 2, legato: 0.8, arp: 2, mel: ['x.x.x...x.x.x...', 'x...x...x.x.x.x.'], comp: ['x.x.x.x.x.x.x.x.', 'x.....x.x.......'], bass: ['1.1.1.1.1.1.1.1.', '1.1.1.1.5.5.5.5.'], followKick: true },
  classico: { name: 'clássico', grid: 2, legato: 1, arp: 2, alberti: true, mel: ['x.x.x.x.x...x...', 'x...x...x.x.x...', 'x.......x.x.x...'], comp: ['x.......x.......', 'x...............'], bass: ['1.......5.......', '1...............'] },
  house: { name: 'house', grid: 2, legato: 0.6, arp: 1, mel: ['x..x..x...x..x..', '..x...x...x.x...'], comp: ['..x...x...x...x.', 'x..x..x...x..x..'], bass: ['..1...1...1...1.', '..1.8.1...1.8.1.'] },
  chill: { name: 'eletrônica chill', grid: 2, legato: 0.9, arp: 2, mel: ['x...x.x...x.....', '..x...x.x.......'], comp: ['x...............', 'x.......x.......'], bass: ['1.......1.5.....', '1...........1...'], followKick: true },
  dnb: { name: 'drum & bass', grid: 2, legato: 0.8, arp: 1, mel: ['x.....x...x.....', 'x.......x.x.....'], comp: ['x...............'], bass: ['1.........1.....', '1.......1.....5.'], followKick: true },
  pop: { name: 'pop', grid: 2, legato: 0.85, arp: 2, mel: ['x.x.x...x.x.x...', 'x..x..x.x...x...', '..x.x.x.x.......'], comp: ['x.......x.......', 'x.....x...x.....'], bass: ['1......11..1....', '1.....1.1.......'], followKick: true },
  disco: { name: 'disco', grid: 1, legato: 0.6, arp: 1, mel: ['x..x..x.x..x..x.', 'x.x.xx..x.x.xx..'], comp: ['..x.x..x..x.x..x', '.xx..xx..xx..xx.'], bass: ['1.8.1.8.1.8.1.8.', '1.8.1.8.5.8.1.8.'] },
  baile: { name: 'funk', grid: 1, legato: 0.5, arp: 1, mel: ['x..x..x...x.x...', 'x.xx..x.x.xx....'], comp: ['x.......x.......'], bass: ['1...1..1....1...', '1...1..1....1.1.'], followKick: true },
  sertanejo: { name: 'sertanejo', grid: 2, legato: 0.85, arp: 2, mel: ['x.x.x.x.x...x...', '..x.x.x.x.x.....'], comp: ['x..x..x.x..x..x.', 'x...x.x.x...x.x.'], bass: ['1..5....1..5....', '1..1....5..5....'] },
  reggaeton: { name: 'reggaeton', grid: 1, legato: 0.6, arp: 1, mel: ['x..x..x.x..x....', '..x..x..x.x.x...'], comp: ['x..x..x.x..x..x.', 'x..x..x.........'], bass: ['1..1..1.1..1..1.', '1.....1.1..1..5.'] },
  edm: { name: 'EDM', grid: 1, legato: 0.7, arp: 1, mel: ['x..x..x..x..x.x.', 'x.x..x..x.x..x..'], comp: ['x..x..x..x..x.x.', 'x...............'], bass: ['..1...1...1...1.', '.111.111.111.111'] },
  dubstep: { name: 'dubstep', grid: 1, legato: 0.8, arp: 1, mel: ['x..x....x..x....', 'x.....x...x.x...'], comp: ['x...............'], bass: ['1.....1...1..1..', '1..1......1.8...'] },
  metal: { name: 'metal', grid: 1, legato: 0.6, arp: 1, mel: ['x.x.x.x.x.xxx...', 'x...x.x.x...x.x.'], comp: ['x.xxx.xxx.xxx.xx', 'x..x..x.x.......'], bass: ['1.111.111.111.11', '1..1..1.1.......'], followKick: true },
  folk: { name: 'folk / celta', grid: 2, legato: 0.85, arp: 2, mel: ['x.x.x.x.x...x...', 'x.xxx...x.x.x...'], comp: ['x.....x.x.......', 'x.......x.......'], bass: ['1.......5.......'] },
};
const GROOVE_OF = { lofi: 'lofi', jazz: 'jazz', bossa: 'bossa', trap: 'trap', rnb: 'rnb', synthwave: 'synth', cinema: 'cine', reggaePack: 'reggae', afroPack: 'afro',
  sambaPack: 'samba', mpbPack: 'mpb', forroPack: 'forro', gospelPack: 'gospel', rockPack: 'rock', indiePack: 'rock', classicoPack: 'classico', housePack: 'house',
  eletroChillPack: 'chill', dnbPack: 'dnb', africano: 'afro', brasileiro: 'mpb', celta: 'folk', sacro: 'gospel',
  popPack: 'pop', discoPack: 'disco', funkPack: 'baile', sertanejoPack: 'sertanejo', piseiroPack: 'reggaeton', reggaetonPack: 'reggaeton', edmPack: 'edm', dubstepPack: 'dubstep', metalPack: 'metal', countryPack: 'folk' };
export const grooveOf = (styleId) => GROOVES[GROOVE_OF[styleId] || 'calmo'];
/** Temas para a lista (mesmos estilos do Assistente de criação). */
export const styleList = () => Object.entries(ASTYLES).map(([id, s]) => [id, s.icon + ' ' + s.name, !!s.pack]);

// ---------------------------------------------------------------- papel automático
const PAD_RE = /pad|choir|coro|organ|orgao|órg|harmon|skank|stab|strings?soft|bowpad|cordas|rhodes|ep$|felt|violao|viol[aã]o|cavaco|guitar|jangle|crunch|acoustic|sanfona/i;
const SOFT_RE = /bell|sino|kalimba|glock|celesta|musicbox|vibra|tacas|marimba|harp|harpa|pizz/i;
export function autoRole(ch) {
  const byAssist = { Melodia: 'melodia', 'Segunda voz': 'melodia', 'Acordes de fundo': 'acordes', Grave: 'baixo', 'Nota de fundo': 'fundo', Enfeites: 'enfeites' };
  if (ch.role && byAssist[ch.role]) return byAssist[ch.role];
  const t = availableTypes().find((x) => x.insts.includes(ch.inst));
  if (t?.bass) return 'baixo';
  if (t?.drone || /drone|tanpura|didg|monocord|dungchen/i.test(ch.inst)) return 'fundo';
  if (/lead|sax|trump|trompete|flute|flauta|clarin|violino|horn|melodica|bansuri|erhu|dizi|xiao|ocarina|vox|shakuhachi|quena/i.test(ch.inst)) return 'melodia';
  if (SOFT_RE.test(ch.inst)) return 'enfeites';
  if (PAD_RE.test(ch.inst)) return 'acordes';
  return 'melodia';
}

// ---------------------------------------------------------------- harmonia do padrão
function scaleOf(p) { return SCALES[p.scale] || SCALES.major; }
/** Acordes possíveis dentro da escala (um por grau): tríade com as notas que existirem. */
function candidates(p) {
  const sc = scaleOf(p); const key = p.key || 0;
  return sc.map((iv) => {
    const third = [4, 3].find((x) => sc.includes(mod12(iv + x)));
    const fifth = [7, 6, 8].find((x) => sc.includes(mod12(iv + x)));
    const tones = [0, third, fifth].filter((x) => x != null).map((x) => mod12(key + iv + x));
    return { deg: iv, root: mod12(key + iv), tones, minor: third === 3, power: third == null };
  });
}
function defaultDegrees(p) {
  const th = p.theme && THEMES[p.theme];
  if (th?.prog && (!th.scale || th.scale === p.scale)) return th.prog.map(([d]) => d);
  const sc = scaleOf(p);
  if (sc.length < 5) return [0, 0, 0, 0];
  const minor = sc.includes(3) && !sc.includes(4);
  const want = sc.length >= 7 ? (minor ? [0, 8, 3, 10] : [0, 9, 5, 7]) : (minor ? [0, 10, 5, 0] : [0, 9, 7, 0]);
  return want.map((d) => (sc.includes(d) ? d : 0));
}
export const chordName = (c) => NOTAS[c.root] + (c.power ? '' : c.minor ? ' menor' : ' maior');

/**
 * Descobre os acordes de cada compasso a partir das OUTRAS faixas do padrão (as que tocam juntas).
 * Compasso sem outras faixas: usa as próprias notas (se houver) ou a sequência padrão do tema/escala.
 */
export function harmony(p, exceptId = null, { useSelf = true } = {}) {
  const cands = candidates(p);
  const defs = defaultDegrees(p);
  const bars = p.bars || 1;
  const acc = (filter) => {
    const w = Array.from({ length: bars }, () => new Array(12).fill(0));
    const low = Array.from({ length: bars }, () => null);
    for (const ch of p.ch || []) {
      if (ch.kind !== 'inst' || ch.mute || !filter(ch)) continue;
      for (const nt of ch.notes || []) {
        const b = Math.floor(nt.s / 16); if (b < 0 || b >= bars) continue;
        const strong = nt.s % 4 === 0 ? 1.4 : 1;
        w[b][mod12(nt.n)] += Math.min(16, Math.max(1, nt.d || 1)) * (nt.v ?? 0.7) * strong;
        if (nt.s % 16 < 8 && (low[b] == null || nt.n < low[b])) low[b] = nt.n;
      }
    }
    return { w, low };
  };
  const others = acc((ch) => ch.id !== exceptId);
  const self = useSelf ? acc((ch) => ch.id === exceptId) : null;
  let fromTracks = 0;
  const chords = Array.from({ length: bars }, (_, b) => {
    const defDeg = defs[b % defs.length];
    const def = cands.find((c) => c.deg === defDeg) || cands[0];
    let src = others;
    let tot = src.w[b].reduce((a, x) => a + x, 0);
    if (!tot && self) { src = self; tot = src.w[b].reduce((a, x) => a + x, 0); }
    if (!tot) return def;
    fromTracks++;
    const mx = Math.max(...src.w[b]);
    let best = def, bs = -1e9;
    for (const c of cands) {
      let sc = c.tones.reduce((a, t) => a + src.w[b][t], 0) / Math.max(2, c.tones.length) * 3;
      if (src.low[b] != null && mod12(src.low[b]) === c.root) sc += mx * 0.9;
      if (c === def) sc += mx * 0.15;
      if (c.deg === 0) sc += mx * 0.05;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  });
  const sc = scaleOf(p);
  return { key: p.key || 0, scale: p.scale, pcs: sc.map((iv) => mod12((p.key || 0) + iv)), chords, fromTracks,
    texto: chords.map(chordName).filter((x, i, a) => i === 0 || x !== a[i - 1]).join(' → ') };
}

/** Toques de bateria do padrão (passos absolutos). */
export function drumHits(p) {
  const kick = new Set(), snare = new Set(), all = new Set();
  for (const ch of p.ch || []) {
    if (ch.kind !== 'kit' || ch.mute) continue;
    for (const nt of ch.notes || []) {
      const d = String(nt.drum || '');
      all.add(nt.s);
      if (/kick|boom|surdo|zabumba|taiko|^ge$|frame$|rLog$|rCajon$/i.test(d)) kick.add(nt.s);
      else if (/snare|clap|rim|snap|side/i.test(d)) snare.add(nt.s);
    }
  }
  return { kick, snare, all };
}

// ---------------------------------------------------------------- ajudantes de altura
function rangeFor(role, base) {
  return { melodia: [base - 3, base + 15], acordes: [base - 7, base + 12], baixo: [base - 5, base + 12], arpejo: [base - 5, base + 17], enfeites: [base, base + 19], fundo: [base - 12, base + 7] }[role] || [base - 5, base + 15];
}
function inScaleList(H, lo, hi) { const out = []; for (let n = lo; n <= hi; n++) if (H.pcs.includes(mod12(n))) out.push(n); return out; }
function chordList(c, lo, hi) { const out = []; for (let n = lo; n <= hi; n++) if (c.tones.includes(mod12(n))) out.push(n); return out; }
const nearest = (list, n) => list.reduce((b, x) => (Math.abs(x - n) < Math.abs(b - n) ? x : b), list[0]);
function nearestPc(pc, n, lo = -999, hi = 999) { // nota com classe pc mais perto de n (dentro de lo..hi se der)
  let best = null;
  for (let o = -3; o <= 3; o++) { const c = n - mod12(n) + pc + 12 * o; if (c < lo || c > hi) continue; if (best == null || Math.abs(c - n) < Math.abs(best - n)) best = c; }
  if (best == null) { best = n - mod12(n) + pc; if (best - n > 6) best -= 12; if (n - best > 6) best += 12; }
  return best;
}

function onsets(tpl, dens, r, keepStrong = true) {
  const out = [];
  [...tpl].forEach((ch, i) => {
    if (ch === '.') return;
    const strong = ch === 'X' || i % 8 === 0;
    const keep = (keepStrong && strong) || r() < 0.45 + dens * 0.6;
    if (keep) out.push({ i, acc: ch === 'X' || i % 4 === 0 });
  });
  if (!out.length) out.push({ i: 0, acc: true });
  return out;
}
const vel = (r, acc, base = 0.62) => +Math.min(1, base + (acc ? 0.14 : 0) + (r() - 0.5) * 0.1).toFixed(2);

// ---------------------------------------------------------------- criar notas
/**
 * opts: { styleId, role, amount ('poucas'|'medio'|'muitas'), seed }
 * Devolve notas {s,n,d,v} para o canal ch do padrão p.
 */
export function generate(p, ch, opts = {}) {
  const G = grooveOf(opts.styleId);
  const role = opts.role && ROLES[opts.role] ? opts.role : autoRole(ch);
  const dens = (AMOUNTS[opts.amount] || AMOUNTS.medio)[1];
  const r = rng((opts.seed ?? Date.now()) >>> 0);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const H = harmony(p, ch.id, { useSelf: false });
  const bars = p.bars || 1, steps = bars * 16;
  const base = ch.base || 60;
  const [lo, hi] = rangeFor(role, base);
  const out = [];
  const add = (s, n, d, v) => { if (s < 0 || s >= steps) return; out.push({ s, n, d: Math.max(1, Math.min(Math.round(d), steps - s)), v }); };
  const durTo = (list, k, s, bar, legato = G.legato, max = 16) => { const next = list[k + 1] ? list[k + 1].i : 16; return Math.max(1, Math.min(max, Math.round((next - s) * legato))); };
  const drums = drumHits(p);

  if (role === 'melodia') {
    const pool = inScaleList(H, lo, hi);
    const tA = pick(G.mel), tB = pick(G.mel.length > 1 ? G.mel.filter((t) => t !== tA) : G.mel);
    const shape = bars === 1 ? ['E'] : bars === 2 ? ['A', 'E'] : ['A', 'B', 'A', 'E'];
    const motif = {}; // ritmo + contorno (passos na escala) reaproveitados quando a frase repete
    let cur = nearest(pool, base + 4);
    for (let b = 0; b < bars; b++) {
      const lab = b === bars - 1 ? 'E' : shape[b % shape.length] === 'E' ? 'B' : shape[b % shape.length];
      const c = H.chords[b];
      const ctones = chordList(c, lo, hi);
      let m = motif[lab];
      if (!m) {
        const tpl = lab === 'B' ? tB : tA;
        const on = onsets(tpl, dens, r).filter((o) => lab !== 'E' || o.i < 9);
        // contorno em arco (sobe e desce), passos de 1 a 3 graus, às vezes repete ou vai ao contrário
        const flip = r() < 0.5 ? 1 : -1;
        const moves = on.map((_, k) => { const x = r(); const st = x < 0.12 ? 0 : x < 0.6 ? 1 : x < 0.88 ? 2 : 3; const dirk = (k < on.length / 2 ? 1 : -1) * flip * (r() < 0.2 ? -1 : 1); return st * dirk; });
        m = motif[lab] = { on, moves };
      }
      // começa num som do acorde perto de onde a melodia estava
      cur = nearest(ctones.length ? ctones : pool, cur);
      m.on.forEach((o, k) => {
        const s = b * 16 + o.i;
        if (k > 0) {
          let idx = pool.indexOf(nearest(pool, cur)) + m.moves[k];
          if (idx < 0) idx = -idx; if (idx > pool.length - 1) idx = 2 * (pool.length - 1) - idx; // reflete nas bordas
          cur = pool[Math.max(0, Math.min(pool.length - 1, idx))];
        }
        if (o.i % 8 === 0 && ctones.length) cur = nearest(ctones, cur); // tempo forte: nota do acorde
        let d = durTo(m.on, k, o.i, b, G.legato, G.name === 'calmo' || G.name === 'cinema' ? 12 : 8);
        if (lab === 'E' && k === m.on.length - 1) { // fim da frase: repousa
          const rest = chordList(c, lo, hi).filter((n) => [c.root, c.tones[1]].includes(mod12(n)));
          cur = nearest(rest.length ? rest : ctones.length ? ctones : pool, cur);
          d = 16 - o.i;
        }
        add(s, cur, d, vel(r, o.acc, 0.64));
      });
    }
  } else if (role === 'acordes') {
    const tpls = [pick(G.comp), pick(G.comp)];
    let prev = null;
    for (let b = 0; b < bars; b++) {
      const c = H.chords[b];
      const tones = [...c.tones];
      // cor: sétima ou nona quando estiver na escala (jazz, lo-fi, R&B, bossa, louvor, MPB)
      if (/jazz|lo-fi|R&B|bossa|louvor|MPB|chill/.test(G.name)) { const x = [10, 11, 14].map((iv) => mod12(c.root + iv)).find((pc) => H.pcs.includes(pc) && !tones.includes(pc)); if (x != null) tones.push(x); }
      const lowest = lo + 3;
      const vo = [];
      // voicings fechados em cada inversão; escolhe o que se mexe menos (condução de vozes)
      let best = null, bd = 1e9;
      for (let inv = 0; inv < tones.length; inv++) {
        const ord = [...tones.slice(inv), ...tones.slice(0, inv)];
        let n = nearestPc(ord[0], lowest, lowest, lowest + 11); const v = [n];
        for (const pc of ord.slice(1)) { n = n + (mod12(pc - n) || 12); v.push(n); }
        if (v[v.length - 1] > hi + 4) continue;
        const ctr = v.reduce((a, x) => a + x, 0) / v.length;
        const dist = prev ? Math.abs(ctr - prev) : Math.abs(ctr - (base + 2));
        if (dist < bd) { bd = dist; best = v; }
      }
      vo.push(...(best || tones.map((pc) => nearestPc(pc, base))));
      prev = vo.reduce((a, x) => a + x, 0) / vo.length;
      const on = onsets(tpls[b % 2], Math.max(0.5, dens), r);
      on.forEach((o, k) => { const d = durTo(on, k, o.i, b, G.legato); const v = vel(r, o.acc, 0.52); for (const n of vo) add(b * 16 + o.i, n, d, v); });
    }
  } else if (role === 'baixo') {
    const tpl = pick(G.bass);
    for (let b = 0; b < bars; b++) {
      const c = H.chords[b]; const nx = H.chords[(b + 1) % bars];
      const root = nearestPc(c.root, base, lo, hi);
      const fifth = nearestPc(c.tones[c.tones.length - 1], root + 7, root, root + 12);
      const third = c.tones.length > 2 ? nearestPc(c.tones[1], root + 4, root, root + 12) : fifth;
      if (tpl === 'W') { // baixo caminhante (semínimas): fundamental, acorde, escala, aproximação
        const sc = inScaleList(H, lo, hi + 5);
        const nroot = nearestPc(nx.root, root, lo, hi);
        const appr = nearest(sc.filter((n) => n !== nroot), nroot + (nroot > root ? -1 : 1));
        const n1 = r() < 0.5 ? third : fifth;
        const mids = sc.filter((n) => n !== n1 && n !== appr && n >= Math.min(n1, appr) - 2 && n <= Math.max(n1, appr) + 2);
        const n2 = mids.length ? nearest(mids, (n1 + appr) / 2) : (n1 === third ? fifth : third);
        const walk = [root, n1, n2, appr];
        walk.forEach((n, k) => add(b * 16 + k * 4, n, 3, vel(r, k === 0, 0.6)));
        continue;
      }
      let on = onsets(tpl, Math.max(0.55, dens), r).map((o) => ({ ...o, ch: tpl[o.i] }));
      if (G.followKick && drums.kick.size) {
        const ks = [...drums.kick].filter((s) => Math.floor(s / 16) === b).map((s) => s % 16).sort((x, y) => x - y);
        if (ks.length) on = ks.map((i, k) => ({ i, acc: i % 8 === 0, ch: k === 0 ? '1' : r() < 0.45 ? '5' : r() < 0.3 ? '8' : '1' }));
      }
      on.forEach((o, k) => {
        const n = o.ch === '5' ? fifth : o.ch === '3' ? third : o.ch === '8' ? (root + 12 <= hi + 5 ? root + 12 : root) : root;
        add(b * 16 + o.i, n, durTo(on, k, o.i, b, G.name === 'trap' ? 0.95 : G.legato), vel(r, o.acc, 0.66));
      });
    }
  } else if (role === 'arpejo') {
    const rate = dens < 0.5 ? Math.max(2, G.arp * 2) : G.arp;
    const upDown = r() < 0.5;
    for (let b = 0; b < bars; b++) {
      const c = H.chords[b];
      let tones = chordList(c, lo + 2, hi).slice(0, 5);
      if (tones.length < 3) tones = chordList(c, lo - 5, hi + 5).slice(0, 4);
      let seq = tones;
      if (G.alberti && tones.length >= 3) seq = [tones[0], tones[2], tones[1], tones[2]];
      else if (upDown) seq = [...tones, ...tones.slice(1, -1).reverse()];
      for (let s = 0, k = 0; s < 16; s += rate, k++) add(b * 16 + s, seq[k % seq.length], G.legato >= 1 || G.name === 'calmo' ? rate * 2 : rate, vel(r, s % 8 === 0, 0.52));
    }
  } else if (role === 'enfeites') {
    const count = Math.max(1, Math.round(bars * (0.6 + dens * 2.2)));
    const tpls = G.mel.join('');
    const spots = [...tpls].map((x, i) => (x !== '.' && i % 4 !== 0 ? i % 16 : -1)).filter((i) => i >= 0);
    const used = new Set();
    for (let k = 0; k < count; k++) {
      const b = Math.floor(r() * bars); const i = spots.length ? pick(spots) : 2 + 4 * Math.floor(r() * 4);
      const s = b * 16 + i; if (used.has(s)) continue; used.add(s);
      const tones = chordList(H.chords[b], lo, hi);
      add(s, tones.length ? pick(tones) : nearestPc(H.chords[b].root, base + 12), 2 + Math.floor(r() * 4), vel(r, false, 0.46));
    }
  } else { // fundo
    let b = 0;
    while (b < bars) {
      const c = H.chords[b]; let e = b + 1;
      while (e < bars && H.chords[e].root === c.root) e++;
      const root = nearestPc(c.root, base - 5, lo, hi);
      add(b * 16, root, (e - b) * 16, 0.55);
      if (dens >= 0.5) add(b * 16, nearestPc(c.tones[c.tones.length - 1], root + 7, root, root + 12), (e - b) * 16, 0.45);
      b = e;
    }
  }
  out.sort((a, b) => a.s - b.s || a.n - b.n);
  return { notes: dedupe(out), role, H, G };
}

function dedupe(list) {
  const seen = new Map();
  for (const nt of list) { const k = nt.s + ':' + nt.n; const o = seen.get(k); if (!o || (o.d || 1) < (nt.d || 1)) seen.set(k, nt); }
  return [...seen.values()].sort((a, b) => a.s - b.s || a.n - b.n);
}

// ---------------------------------------------------------------- revisar (só ajusta, nunca apaga)
/**
 * opts: { styleId, mode: 'ritmo' | 'tudo', force: 'leve' | 'firme', only: Set de notas (opcional) }
 * Altera as notas do canal no próprio lugar e devolve o que mudou.
 */
export function review(p, ch, opts = {}) {
  const G = grooveOf(opts.styleId);
  const role = opts.role && ROLES[opts.role] ? opts.role : autoRole(ch);
  const firm = opts.force === 'firme';
  const steps = (p.bars || 1) * 16;
  const list = ch.notes.filter((nt) => !opts.only || opts.only.has(nt));
  const res = { tempo: 0, tom: 0, dur: 0, juntas: 0, total: list.length };
  if (!list.length) return res;
  const drums = drumHits(p);

  // 1) tempo: encaixa o início das notas nas casas do ritmo do tema (e nos toques da bateria)
  const tplKey = role === 'acordes' ? 'comp' : role === 'baixo' ? 'bass' : 'mel';
  const grooveSpots = new Set();
  for (const t of G[tplKey].concat(role === 'baixo' ? [] : G.mel)) [...t].forEach((c, i) => { if (c !== '.' && c !== 'W') grooveSpots.add(i); });
  if (G[tplKey][0] === 'W') [0, 4, 8, 12].forEach((i) => grooveSpots.add(i));
  const allowed = (s) => {
    const i = s % 16;
    if (i % G.grid === 0 && (!firm || i % 4 === 0 || grooveSpots.has(i))) return true;
    return drums.kick.has(s) || drums.snare.has(s);
  };
  const maxShift = firm ? 2 : 1;
  const orig = new Map(list.map((nt) => [nt, nt.s]));
  for (const nt of list) {
    if (allowed(nt.s)) continue;
    let best = null;
    const strength = (s) => (s % 16 === 0 ? 4 : s % 8 === 0 ? 3 : s % 4 === 0 ? 2 : s % 2 === 0 ? 1 : 0);
    for (let dd = 1; dd <= maxShift && best == null; dd++) {
      const c = [nt.s - dd, nt.s + dd].filter((s) => s >= 0 && s < steps && allowed(s)).sort((a, b) => strength(b) - strength(a));
      if (c.length) best = c[0];
    }
    if (best == null && firm) { const g = Math.max(1, G.grid); best = Math.max(0, Math.min(steps - 1, Math.round(nt.s / g) * g)); }
    if (best != null && best !== nt.s) { nt.s = best; res.tempo++; }
  }
  // melodia e grave tocam uma nota de cada vez: se duas caíram na mesma casa, a que mais andou volta
  if (role === 'melodia' || role === 'baixo') {
    const bySt = new Map();
    for (const nt of list) { const k = nt.s; if (!bySt.has(k)) bySt.set(k, []); bySt.get(k).push(nt); }
    for (const grp of bySt.values()) {
      if (grp.length < 2) continue;
      const movers = grp.filter((nt) => orig.get(nt) !== nt.s);
      const stay = grp.length - movers.length;
      movers.sort((a, b) => Math.abs(orig.get(a) - a.s) - Math.abs(orig.get(b) - b.s)).forEach((nt, k) => { if (stay > 0 || k > 0) { nt.s = orig.get(nt); res.tempo--; } });
    }
  }
  // 2) duração: sem sobrepor a próxima nota da mesma voz; acordes que começam juntos terminam juntos
  const sorted = [...ch.notes].sort((a, b) => a.s - b.s || a.n - b.n);
  const starts = [...new Set(sorted.map((nt) => nt.s))].sort((a, b) => a - b);
  for (const nt of list) {
    let d = Math.max(1, nt.d || 1);
    const nextStart = starts.find((s) => s > nt.s) ?? steps;
    if ((role === 'melodia' || role === 'baixo') && nt.s + d > nextStart) d = Math.max(1, nextStart - nt.s);
    if (firm && d > 1 && G.grid > 1 && d % G.grid) d = Math.max(G.grid, Math.round(d / G.grid) * G.grid);
    if (nt.s + d > steps) d = steps - nt.s;
    if (d !== nt.d) { nt.d = d; res.dur++; }
  }
  if (role === 'acordes') {
    const by = new Map(); for (const nt of list) { if (!by.has(nt.s)) by.set(nt.s, []); by.get(nt.s).push(nt); }
    for (const grp of by.values()) { if (grp.length < 2) continue; const d = Math.max(...grp.map((x) => x.d)); for (const nt of grp) if (nt.d !== d) { nt.d = d; res.dur++; } }
  }
  // 3) força: tempos fortes um pouco mais marcados (como no tema)
  const accent = (s) => (s % 16 === 0 ? 0.84 : s % 8 === 0 ? 0.76 : s % 4 === 0 ? 0.7 : s % 2 === 0 ? 0.62 : 0.56);
  const mix = firm ? 0.4 : 0.2;
  for (const nt of list) nt.v = +Math.min(1, Math.max(0.2, (nt.v ?? 0.7) * (1 - mix) + accent(nt.s) * mix)).toFixed(2);

  // 4) notas (opcional): fora do tom → nota vizinha que combina; choques em tempo forte → nota do acorde
  if (opts.mode === 'tudo') {
    const H = harmony(p, ch.id, { useSelf: true });
    for (const nt of list) {
      const b = Math.min((p.bars || 1) - 1, Math.floor(nt.s / 16));
      const c = H.chords[b];
      const pc = mod12(nt.n);
      let n = nt.n;
      if (!H.pcs.includes(pc)) {
        const up = nt.n + 1, dn = nt.n - 1;
        const okUp = H.pcs.includes(mod12(up)), okDn = H.pcs.includes(mod12(dn));
        n = okUp && okDn ? (c.tones.includes(mod12(up)) && !c.tones.includes(mod12(dn)) ? up : dn) : okUp ? up : okDn ? dn : nearestPc(c.root, nt.n);
      }
      const strong = nt.s % 8 === 0 || (nt.d || 1) >= 6;
      const clash = !c.tones.includes(mod12(n)) && c.tones.some((t) => Math.min(mod12(n - t), mod12(t - n)) === 1);
      if (role === 'acordes' && clash) n = nearest(chordList(c, n - 2, n + 2).length ? chordList(c, n - 2, n + 2) : [n], n);
      else if (role === 'baixo' && nt.s % 16 === 0 && !c.tones.includes(mod12(n))) n = firm ? nearestPc(c.root, n) : nearest(chordList(c, n - 4, n + 4), n) ?? n;
      else if (firm && strong && clash) { const cl = chordList(c, n - 2, n + 2); if (cl.length) n = nearest(cl, n); }
      if (n != null && n !== nt.n) { nt.n = n; res.tom++; }
    }
  }
  // notas idênticas (mesma casa e mesma altura) viram uma só
  const before = ch.notes.length;
  const keep = new Map();
  for (const nt of ch.notes) { const k = nt.s + ':' + nt.n; const o = keep.get(k); if (!o) keep.set(k, nt); else if ((nt.d || 1) > (o.d || 1)) o.d = nt.d; }
  ch.notes = [...keep.values()];
  res.juntas = before - ch.notes.length;
  return res;
}

// ---------------------------------------------------------------- IA online (opcional)
export function buildPrompt(p, ch, opts, H, G, role) {
  const bars = p.bars || 1, steps = bars * 16;
  const [lo, hi] = rangeFor(role, ch.base || 60);
  const drums = drumHits(p);
  const others = (p.ch || []).filter((c) => c.kind === 'inst' && c.id !== ch.id && c.notes?.length).slice(0, 4)
    .map((c) => `${c.name}: ` + c.notes.slice(0, 24).map((nt) => `${nt.s}/${nt.n}`).join(' ')).join('\n');
  const tpl = { melodia: G.mel, acordes: G.comp, baixo: G.bass, arpejo: G.comp, enfeites: G.mel, fundo: G.comp }[role] || G.mel;
  const qtd = { poucas: 'poucas notas, bem espaçadas', medio: 'quantidade média de notas', muitas: 'bastante movimento' }[opts.amount] || 'quantidade média de notas';
  return `Você é um arranjador e produtor musical. Escreva as notas de UM instrumento para um trecho em loop.
Instrumento: ${ch.name} — papel: ${ROLES[role].name} (${ROLES[role].dica}).
Tema/estilo: ${(ASTYLES[opts.styleId] || ASTYLES.moderno).name}; ritmo típico deste estilo (16 casas por compasso, x = toque): ${tpl.filter((t) => t !== 'W').join(' | ') || 'baixo caminhante em semínimas'}.
Velocidade ${p.bpm} BPM, compasso 4/4, ${bars} compasso(s) = casas 0 a ${steps - 1} (cada casa = 1/16).
Tom ${NOTAS[p.key || 0]}, escala com as notas: ${H.pcs.map((x) => NOTAS[x]).join(', ')}. Use SÓ essas notas.
Acordes por compasso: ${H.chords.map((c, i) => `${i + 1}: ${chordName(c)}`).join('; ')}. Em tempos fortes prefira notas do acorde.
${drums.kick.size ? `Bumbo nas casas: ${[...drums.kick].sort((a, b) => a - b).join(',')}. Caixa/palmas: ${[...drums.snare].sort((a, b) => a - b).join(',') || 'nenhuma'}.` : 'Sem bateria.'}
${others ? 'Outros instrumentos (casa/nota MIDI):\n' + others : ''}
Altura: notas MIDI entre ${lo} e ${hi}. ${qtd}. Crie uma frase com começo, resposta e final que volte bem ao início (loop). Original, sem copiar músicas existentes.
Responda APENAS com JSON: {"notas":[{"s":0,"n":60,"d":4,"v":0.7}]} — s = casa de início, n = nota MIDI, d = duração em casas, v = força de 0.3 a 1.`;
}
export function parseAiNotes(text, p, ch, role) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('A IA não devolveu notas.');
  const j = JSON.parse(text.slice(a, b + 1));
  const steps = (p.bars || 1) * 16;
  const [lo, hi] = rangeFor(role, ch.base || 60);
  const list = (Array.isArray(j.notas) ? j.notas : Array.isArray(j.notes) ? j.notes : []).slice(0, 256).map((x) => ({
    s: Math.round(+x.s), n: Math.round(+x.n), d: Math.round(+x.d || 1), v: Math.min(1, Math.max(0.25, +x.v || 0.7)) }))
    .filter((x) => Number.isFinite(x.s) && Number.isFinite(x.n) && x.s >= 0 && x.s < steps)
    .map((x) => { let n = x.n; while (n < lo - 6) n += 12; while (n > hi + 6) n -= 12; return { ...x, n, d: Math.max(1, Math.min(steps - x.s, x.d)) }; });
  if (list.length < 2) throw new Error('A IA devolveu poucas notas.');
  return dedupe(list);
}
