// Brisa Lab Studio — ferramentas de notas do Estúdio (v2.1): grade fina, acordes, quantizar, arpejo, dedilhado,
// inverter e arquivos MIDI (.mid). Só contas: nada aqui mexe na tela nem no som.
// Uma nota é { s: começo, n: altura, d: duração, v: força } em casas de 1/16 (podem ter fração).

export const GRIDS = [[4, 'Batida (1/4)'], [2, '1/8'], [1, '1/16'], [0.5, '1/32'], [4 / 3, '1/8 em três (tercina)'], [2 / 3, '1/16 em três (tercina)']];
const r4 = (x) => Math.round(x * 10000) / 10000;
export const snap = (x, g) => r4(Math.round(x / g + 1e-6) * g);
export const snapDown = (x, g) => r4(Math.floor(x / g + 1e-6) * g);

// ------------------------------------------------------------------ compasso
export const SIG_LIST = ['4/4', '3/4', '2/4', '5/4', '6/8', '7/8', '9/8', '12/8'];
export const stepsOfSig = (s) => { const [n, d] = String(s || '4/4').split('/').map(Number); return Math.round(16 * n / d); };
/** Tamanho dos grupos de casas (tempo forte) num compasso. */
export const beatOf = (s) => (/\/8$/.test(s || '') && stepsOfSig(s) % 6 === 0 ? 6 : 4);

// ------------------------------------------------------------------ carimbo de acordes
export const STAMPS = [['', 'Uma nota'], ['auto', 'Acorde que combina'], ['maior', 'Maior'], ['menor', 'Menor'], ['7', 'Com sétima'], ['maj7', 'Sétima maior'], ['m7', 'Menor com sétima'], ['sus4', 'Suspenso'], ['add9', 'Com nona'], ['dim', 'Diminuto'], ['5', 'Power chord'], ['8', 'Oitava']];
const FIX = { maior: [0, 4, 7], menor: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus4: [0, 5, 7], add9: [0, 4, 7, 14], dim: [0, 3, 6], 5: [0, 7, 12], 8: [0, 12] };
/** Intervalos do acorde na nota n (o "que combina" usa só notas da escala). */
export function chordAt(kind, n, key, scale) {
  if (!kind) return [0];
  if (FIX[kind]) return FIX[kind];
  const inS = (x) => scale.includes((((x - key) % 12) + 12) % 12), third = inS(n + 4) ? 4 : inS(n + 3) ? 3 : inS(n + 5) ? 5 : 4, fifth = inS(n + 7) ? 7 : inS(n + 6) ? 6 : inS(n + 8) ? 8 : 7;
  return [0, third, fifth];
}

// ------------------------------------------------------------------ ferramentas (mudam as notas da lista no lugar)
export const TOOLS = {
  quant: { t: 'Encaixar no tempo', i: '🧲', dica: 'puxa cada nota para a casa mais perto', fn: (l, o) => { for (const n of l) { const to = snap(n.s, o.grid); n.s = r4(n.s + (to - n.s) * (o.force ?? 1)); } } },
  human: { t: 'Deixar humano', i: '🫱', dica: 'pequenas diferenças de tempo e força, como gente tocando', fn: (l, o) => { for (const n of l) { n.s = r4(Math.max(0, Math.min(o.steps - 0.1, n.s + (Math.random() - 0.5) * 0.24))); n.v = Math.round(Math.max(0.1, Math.min(1, (n.v ?? 0.7) * (0.88 + Math.random() * 0.24))) * 100) / 100; } } },
  legato: { t: 'Ligar as notas', i: '〰', dica: 'cada nota dura até a próxima começar', fn: (l, o) => { const st = [...new Set(l.map((n) => n.s))].sort((a, b) => a - b); for (const n of l) { const nx = st.find((s) => s > n.s + 0.01) ?? o.steps; n.d = r4(Math.max(0.25, nx - n.s)); } } },
  stacc: { t: 'Notas curtas', i: '·', dica: 'corta a duração pela metade', fn: (l) => { for (const n of l) n.d = r4(Math.max(0.25, n.d / 2)); } },
  strum: { t: 'Dedilhar acordes', i: '🎸', dica: 'as notas do acorde entram uma logo depois da outra', fn: (l) => { for (const g of groups(l)) g.sort((a, b) => a.n - b.n).forEach((n, k) => { n.s = r4(n.s + k * 0.14); n.d = r4(Math.max(0.25, n.d - k * 0.14)); }); } },
  mirror: { t: 'Espelhar a melodia', i: '🪞', dica: 'o que sobe passa a descer', fn: (l, o) => { const hi = Math.max(...l.map((n) => n.n)), lo = Math.min(...l.map((n) => n.n)); for (const n of l) n.n = o.fit(hi + lo - n.n); } },
  back: { t: 'De trás para frente', i: '⏪', dica: 'toca a melodia ao contrário', fn: (l) => { const a = Math.min(...l.map((n) => n.s)), b = Math.max(...l.map((n) => n.s + n.d)); for (const n of l) n.s = r4(a + b - n.s - n.d); } },
  slow: { t: 'Dobro do tempo (mais lento)', i: '×2', dica: 'cada nota dura o dobro', fn: (l, o) => { const a = Math.min(...l.map((n) => n.s)); for (const n of l) { n.s = r4(a + (n.s - a) * 2); n.d = r4(n.d * 2); } return (n) => n.s < o.steps; } },
  fast: { t: 'Metade do tempo (mais rápido)', i: '÷2', dica: 'a mesma melodia em metade do tempo', fn: (l) => { const a = Math.min(...l.map((n) => n.s)); for (const n of l) { n.s = r4(a + (n.s - a) / 2); n.d = r4(Math.max(0.25, n.d / 2)); } } },
};
/** Notas que começam juntas (acordes). */
export function groups(l) { const m = new Map(); for (const n of l) { const k = Math.round(n.s * 4); (m.get(k) || m.set(k, []).get(k)).push(n); } return [...m.values()]; }
/** Troca cada acorde por um arpejo. dir: up | down | updown | random; rate em casas. */
export function arpeggiate(l, { dir = 'up', rate = 2, oct = 1 } = {}) {
  const out = [];
  for (const g of groups(l)) {
    if (g.length < 2) { out.push(...g); continue; }
    const len = Math.max(...g.map((n) => n.d)), s0 = g[0].s, base = g.map((n) => n.n).sort((a, b) => a - b); let seq = [];
    for (let o = 0; o < oct; o++) seq.push(...base.map((n) => n + 12 * o));
    if (dir === 'down') seq.reverse(); if (dir === 'updown') seq = [...seq, ...seq.slice(1, -1).reverse()];
    for (let k = 0; k * rate < len - 0.01; k++) out.push({ s: r4(s0 + k * rate), n: dir === 'random' ? seq[Math.floor(Math.random() * seq.length)] : seq[k % seq.length], d: r4(Math.min(rate, len - k * rate)), v: Math.round((g[0].v ?? 0.7) * (k % 4 ? 0.88 : 1) * 100) / 100 });
  }
  return out;
}

// ------------------------------------------------------------------ MIDI
const GM_DRUM = { 35: 'kick', 36: 'kick', 37: 'rim', 38: 'snare', 39: 'clap', 40: 'snare', 41: 'rOTomF', 43: 'rOTomF', 45: 'rOTomM', 47: 'rOTomM', 48: 'rOTomH', 50: 'rOTomH', 42: 'hat', 44: 'hat', 46: 'hatO', 49: 'rOCrash', 57: 'rOCrash', 55: 'rOCrash', 52: 'rOChina', 51: 'rORide', 59: 'rORide', 53: 'rORideB', 54: 'rTamb', 56: 'rCowbell', 70: 'rShaker', 69: 'rPCabasa', 75: 'rClaves', 76: 'rWood', 77: 'rWood', 60: 'rRBongoH', 61: 'rRBongoL', 62: 'rRTumba', 63: 'rRTumba', 64: 'rRTumba', 67: 'rPAgogoH', 68: 'rPAgogoL', 73: 'rPGuiro', 74: 'rPGuiro', 80: 'rTriang', 81: 'rTriang', 82: 'rShaker' };
export const midiDrum = (n, has) => { const d = GM_DRUM[n]; return d && has(d) ? d : has('hat') ? (n < 37 ? 'kick' : n < 42 ? 'snare' : 'hat') : null; };
/** Peça do app → nota de bateria do padrão MIDI, pelo nome. */
export function drumMidi(d) {
  const x = d.toLowerCase(); for (const [n, k] of Object.entries(GM_DRUM)) if (k === d) return +n;
  return /kick|boom|surdo|zabumba|kh|kt/.test(x) ? 36 : /clap|palma/.test(x) ? 39 : /snare|caixa|brush/.test(x) ? 38 : /rim|side|snap/.test(x) ? 37 : /hat.*o$|hateo/.test(x) ? 46 : /hat/.test(x) ? 42 : /ride/.test(x) ? 51 : /crash|swell|china/.test(x) ? 49 : /tom/.test(x) ? 47 : /shaker|ganza|cabasa/.test(x) ? 70 : /tamb|pand/.test(x) ? 54 : /cow|agogo/.test(x) ? 56 : /clave/.test(x) ? 75 : /bongo|conga|tumba/.test(x) ? 62 : 76;
}
/** Lê um arquivo .mid: { bpm, sig, tracks: [{ name, drum, prog, notes: [{s,n,d,v}] }], steps }. */
export function parseMidi(buf) {
  const v = new DataView(buf), str = (o, n) => String.fromCharCode(...new Uint8Array(buf, o, n));
  if (buf.byteLength < 14 || str(0, 4) !== 'MThd') throw new Error('este arquivo não é um MIDI');
  const nt = v.getUint16(10), div = v.getUint16(12); if (div & 0x8000) throw new Error('este MIDI usa tempo de vídeo (SMPTE), que não dá para ler');
  const step = div / 4; let p = 8 + v.getUint32(4), bpm = null, sig = null; const by = new Map();
  for (let t = 0; t < nt && p + 8 <= buf.byteLength; t++) {
    const id = str(p, 4), len = v.getUint32(p + 4); p += 8; const end = Math.min(buf.byteLength, p + len); if (id !== 'MTrk') { p = end; t--; continue; }
    let tick = 0, run = 0, name = ''; const on = new Map(), prog = new Map();
    const vl = () => { let x = 0, b; do { b = v.getUint8(p++); x = (x << 7) | (b & 127); } while (b & 128 && p < end); return x; };
    while (p < end) {
      tick += vl(); let st = v.getUint8(p); if (st & 128) p++; else st = run;
      if (st === 0xff) { const ty = v.getUint8(p++), n = vl(); if (ty === 0x51 && !bpm) bpm = 6e7 / ((v.getUint8(p) << 16) | (v.getUint8(p + 1) << 8) | v.getUint8(p + 2)); if (ty === 0x58 && !sig) sig = v.getUint8(p) + '/' + (1 << v.getUint8(p + 1)); if (ty === 3 && !name) name = new TextDecoder().decode(new Uint8Array(buf, p, n)).trim(); p += n; continue; }
      if (st === 0xf0 || st === 0xf7) { p += vl(); continue; }
      run = st; const ty = st & 0xf0, ch = st & 15, a = v.getUint8(p++), b = ty === 0xc0 || ty === 0xd0 ? 0 : v.getUint8(p++), k = ch * 128 + a;
      if (ty === 0xc0) prog.set(ch, a);
      const off = () => { const o = on.get(k)?.shift(); if (!o) return; const key = t + '|' + ch; if (!by.has(key)) by.set(key, { name, drum: ch === 9, prog: prog.get(ch) ?? 0, notes: [], ch }); const T = by.get(key); T.name = T.name || name; T.prog = prog.get(ch) ?? T.prog; T.notes.push({ s: r4(o.t / step), n: a, d: r4(Math.max(0.1, (tick - o.t) / step)), v: Math.round(o.v / 127 * 100) / 100 }); };
      if (ty === 0x90 && b > 0) { if (!on.has(k)) on.set(k, []); on.get(k).push({ t: tick, v: b }); } else if (ty === 0x80 || ty === 0x90) off();
    }
    p = end;
  }
  const tracks = [...by.values()].filter((t) => t.notes.length); if (!tracks.length) throw new Error('não há notas neste arquivo');
  for (const t of tracks) t.notes.sort((a, b) => a.s - b.s);
  return { bpm: Math.round((bpm || 120) * 10) / 10, sig: SIG_LIST.includes(sig) ? sig : '4/4', tracks, steps: Math.max(...tracks.flatMap((t) => t.notes.map((n) => n.s + n.d))) };
}
/** Monta um .mid (formato 1): song = { bpm, sig, tracks: [{ name, drum, prog, notes }] }. */
export function writeMidi({ bpm = 90, sig = '4/4', tracks = [] }) {
  const PPQ = 480, step = PPQ / 4, te = new TextEncoder(), chunks = [];
  const vl = (n) => { const o = [n & 127]; while ((n >>= 7)) o.unshift((n & 127) | 128); return o; };
  const chunk = (id, b) => { const h = new Uint8Array(8 + b.length); h.set(te.encode(id)); new DataView(h.buffer).setUint32(4, b.length); h.set(b, 8); chunks.push(h); };
  const [num, den] = sig.split('/').map(Number), us = Math.round(6e7 / bpm);
  chunk('MThd', [0, 1, 0, tracks.length + 1, PPQ >> 8, PPQ & 255]);
  chunk('MTrk', [0, 0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255, 0, 0xff, 0x58, 4, num, Math.log2(den), 24, 8, 0, 0xff, 0x2f, 0]);
  let c = 0;
  for (const t of tracks) {
    const ch = t.drum ? 9 : (c === 9 ? (c = 10) : c) % 16; if (!t.drum) c++;
    const nm = [...te.encode(t.name || '')].slice(0, 100), ev = [];
    for (const n of t.notes) { const a = Math.round(n.s * step), k = Math.max(0, Math.min(127, Math.round(n.n))); ev.push([a, 1, 0x90 | ch, k, Math.max(1, Math.min(127, Math.round((n.v ?? 0.7) * 127)))], [Math.max(a + 1, Math.round((n.s + (n.d || 1)) * step)), 0, 0x80 | ch, k, 0]); }
    ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const b = [0, 0xff, 3, nm.length, ...nm]; if (!t.drum) b.push(0, 0xc0 | ch, t.prog || 0); let last = 0;
    for (const e of ev) { b.push(...vl(e[0] - last), e[2], e[3], e[4]); last = e[0]; }
    b.push(0, 0xff, 0x2f, 0); chunk('MTrk', b);
  }
  return new Blob(chunks, { type: 'audio/midi' });
}
/** Instrumento do app para cada família do padrão General MIDI (o primeiro que existir). */
const GM = [['rPiano'], ['rVibra', 'rGlock', 'celesta'], ['rOrgaoTubos', 'orgao'], ['rViolaoNylon', 'rGuitarraJazz'], ['rBaixo', 'baixo808'], ['rCordas', 'cordas'], ['rCoroVoz', 'coro'], ['rTrompeteSurdina', 'cnBrass', 'rCordas'], ['rSax', 'jzSax'], ['rFlauta', 'flauta'], ['elLead', 'synth'], ['elPad', 'pad'], ['swVapor', 'pad'], ['rKalimba', 'rSitar'], ['rGlock', 'rMarimba'], ['elPluck', 'synth']];
const GM1 = { 4: 'rRhodes', 5: 'epiano', 6: 'rCravo', 12: 'rMarimba', 21: 'rSanfona', 22: 'rGaita', 26: 'rGuitarraJazz', 27: 'rkClean', 28: 'rkClean', 29: 'rkCrunch', 30: 'rkDist', 32: 'rContrabaixo', 38: 'elHouseBass', 40: 'clViolino', 42: 'clCello', 45: 'rPizz', 46: 'rHarpa', 56: 'jzTrumpet', 57: 'jzTrombone', 60: 'clTrompa', 68: 'clOboe', 71: 'jzClarinet', 104: 'sitar' };
export const instForProg = (p, has) => (GM1[p] && has(GM1[p]) ? GM1[p] : (GM[p >> 3] || []).find(has) || (has('rPiano') ? 'rPiano' : 'piano'));
export const progForInst = (id, base) => { const b = base || id; for (const [p, k] of Object.entries(GM1)) if (k === id || k === b) return +p; const i = GM.findIndex((l) => l.includes(id) || l.includes(b)); return i >= 0 ? i * 8 : /bass|baixo|sub|808/i.test(id) ? 33 : /pad|coro|choir|vox/i.test(id) ? 89 : /string|corda/i.test(id) ? 48 : /guitar|viol|cavaco/i.test(id) ? 25 : /sax|flaut|flute|trump|trompe/i.test(id) ? 73 : /lead|synth|arp/i.test(id) ? 81 : 0; };

// ------------------------------------------------------------------ áudio da pessoa como instrumento: smp~<áudio>~<nota>~<início>~<fim>~<modo>
// modo: n = segue a duração da nota, l = repete enquanto a nota dura, t = toca até o fim
export const smpId = ({ ref, root = 60, a = 0, b = 0, mode = 'n', name = '' }) => ['smp', ref, root, r4(a), r4(b), mode, encodeURIComponent(String(name).slice(0, 40)).replace(/~/g, '')].join('~');
export const smpOf = (id) => { if (typeof id !== 'string' || !id.startsWith('smp~')) return null; const [, ref, root, a, b, mode, nm] = id.split('~'); let name = ''; try { name = decodeURIComponent(nm || ''); } catch { /* nome estranho */ } return { ref, root: +root || 60, a: +a || 0, b: +b || 0, mode: mode || 'n', name: name || 'Meu áudio' }; };
/** Todos os áudios usados como instrumento num projeto (para sincronizar, proteger e fazer backup). */
export const smpRefs = (o) => [...new Set([...JSON.stringify(o ?? null).matchAll(/smp~([^~"]+)~/g)].map((m) => m[1]))];
