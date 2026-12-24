// Brisa Lab Studio — instrumentos com amostras reais (CC0 / domínio público).
// Os arquivos ficam em samples/ dentro do próprio app: nada de conta, nada de download manual.
// Cada instrumento tem algumas notas gravadas; as outras são obtidas mudando a velocidade
// da amostra mais próxima (como um sampler clássico).
import { packBase as lofiBase } from './packs.js';
import { SAMPLE_INST, SAMPLE_FX, SAMPLE_KIT } from './sample-data.js';
import { TUNING, CUSTOM_RENDER } from './inst-defs.js';
import { automateRate, automateGain } from './artic.js';
import { smpOf } from '../studio-tools.js';

export { SAMPLE_INST, SAMPLE_FX, SAMPLE_KIT };

const BASE = new URL('../../samples/', import.meta.url).href;
const cache = new Map(); // caminho → Promise<AudioBuffer>
let decoder = null;

function decodeCtx() {
  if (!decoder) decoder = new OfflineAudioContext(1, 1, 44100);
  return decoder;
}

/** Baixa (uma vez) e decodifica um arquivo de samples/. */
export function loadBuffer(path) {
  if (!cache.has(path)) {
    const p = (async () => {
      const res = await fetch(BASE + path);
      if (!res.ok) throw new Error('Amostra não encontrada: ' + path);
      const ab = await res.arrayBuffer();
      return decodeCtx().decodeAudioData(ab);
    })();
    cache.set(path, p);
    p.catch(() => cache.delete(path));
  }
  return cache.get(path);
}

/** Gravação de natureza (samples/nat/<rec>.mp3) decodificada em estéreo na taxa pedida. */
const natCache = new Map();
export function natSampleData(rec, sr = 48000) {
  const key = rec + '|' + sr;
  if (!natCache.has(key)) {
    const p = (async () => {
      const buf = await loadBuffer(`nat/${rec}.mp3`);
      const len = Math.ceil(buf.duration * sr);
      const off = new OfflineAudioContext(2, len, sr);
      const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
      const out = await off.startRendering();
      cache.delete(`nat/${rec}.mp3`); // o AudioBuffer original não é mais necessário
      return [out.getChannelData(0).slice(), out.getChannelData(1).slice()];
    })();
    natCache.set(key, p); p.catch(() => natCache.delete(key));
  }
  return natCache.get(key);
}

const loaded = new Map(); // id → { notas → AudioBuffer }
export const isSampleInst = (id) => !!smpOf(id) || !!SAMPLE_INST[lofiBase(id)];

// ---------- v2.1: áudio da pessoa como instrumento ou peça de bateria
const user = new Map(); // id → AudioBuffer (só o trecho usado; no modo "l", já com a emenda do loop)
async function loadUser(id) {
  const o = smpOf(id); if (user.has(id)) return;
  const { decodeStored } = await import('./timeline.js');
  const [l, r] = await decodeStored(o.ref), sr = 48000, a = Math.min(l.length - 64, Math.round(o.a * sr)), b = o.b > o.a ? Math.min(l.length, Math.round(o.b * sr)) : l.length, n = Math.max(64, Math.min(b - a, sr * 60));
  const buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }), F = Math.min(n >> 2, 96);
  for (const [c, x] of [l, r].entries()) {
    const d = x.slice(a, a + n); for (let i = 0; i < F; i++) d[n - 1 - i] *= i / F; if (o.a > 0.001) for (let i = 0; i < Math.min(48, F); i++) d[i] *= i / 48;
    if (o.mode === 'l') { const s = Math.round(n * 0.3), e = Math.round(n * 0.92), X = Math.min(s, Math.round((e - s) * 0.3)); for (let i = 0; i < X; i++) { const k = i / X; d[e - X + i] = x[a + e - X + i] * Math.cos(k * Math.PI / 2) + x[a + s - X + i] * Math.sin(k * Math.PI / 2); } }
    buf.copyToChannel(d, c);
  }
  user.set(id, buf); if (user.size > 160) user.delete(user.keys().next().value);
}
function userVoice(Tone, out, id, n, t, d, v, art = null, lvl = 0.9, pitch = 0) {
  const o = smpOf(id), buf = user.get(id); if (!buf) return;
  const rate = Math.pow(2, ((n ?? o.root) - o.root + pitch) / 12) * (n == null ? 1 : TUNING.a4 / 440), gain = Math.pow(Math.max(0.05, v), 1.3) * lvl;
  if (o.mode === 'l') {
    const ctx = out?.context || Tone.getContext(), src = ctx.createBufferSource(), g = ctx.createGain(), end = t + Math.max(0.08, d);
    src.buffer = buf; src.loop = true; src.loopStart = buf.duration * 0.3; src.loopEnd = buf.duration * 0.92; src.playbackRate.value = rate;
    g.gain.setValueAtTime(gain, t); src.connect(g); Tone.connect(g, out); src.start(t);
    if (art) { automateRate(src.playbackRate, rate, art, n, t, d); automateGain(g.gain, gain, art, t, d); if (art.fo) { src.stop(end + 0.05); return; } }
    g.gain.setValueAtTime(gain, end); g.gain.setTargetAtTime(0, end, 0.06); src.stop(end + 0.4); return { src, g };
  }
  return voice(Tone, out, buf, t, rate, gain, o.mode === 'n' && n != null ? t + Math.max(0.05, d) : null, 0.18, art, n, d);
}

/** Garante que os instrumentos (e peças de percussão) estejam na memória antes de renderizar. */
export async function preloadSamples(ids = [], drums = []) {
  const jobs = [];
  for (const id of new Set([...ids, ...drums].filter(smpOf))) jobs.push(loadUser(id));
  for (const id of new Set(ids.map(lofiBase))) {
    const def = SAMPLE_INST[id];
    if (!def || loaded.has(id)) continue;
    jobs.push(Promise.all(def.notes.map((n) => loadBuffer(`${id}/${n}.mp3`).then((b) => [n, b])))
      .then((list) => loaded.set(id, Object.fromEntries(list))));
  }
  for (const d of new Set(drums)) {
    if (!SAMPLE_KIT[d] || loaded.has(d)) continue;
    jobs.push(Promise.all(Array.from({ length: SAMPLE_KIT[d] }, (_, i) => loadBuffer(`kit/${d}_${i}.mp3`)))
      .then((list) => loaded.set(d, list)));
  }
  await Promise.all(jobs);
}

// instrumentos percutidos que "abafam" quando a nota acaba (piano, cordas dedilhadas)
const DAMP = new Set(['rPiano', 'rRhodes', 'rViolaoNylon', 'rUkulele', 'rBalafon', 'rCravo', 'rGuitarraJazz', 'rBaixo', 'rContrabaixo', 'rPizz', 'rMarimba']);
const LEVEL = { rPadNewAge: 0.8, rPadArco: 0.8, rPadCoral: 0.8, rGaitaFoles: 0.7, rOrgaoTubos: 0.8, rBaixo: 1.3, rContrabaixo: 1.3, rTacas: 0.8, rSinosMao: 0.8, rSinosTub: 0.7, rGlock: 0.6, rVibArco: 0.9 };

/** Toca um buffer no contexto atual do Tone (funciona dentro de Tone.Offline). */
function voice(Tone, out, buf, t, rate, gain, end, rel, art, n, d) {
  const ctx = out?.context || Tone.getContext(); // contexto do nó de saída (ao vivo ou offline)
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  src.connect(g);
  Tone.connect(g, out);
  src.start(t);
  let natural = t + buf.duration / rate;
  if (art) {
    automateRate(src.playbackRate, rate, art, n, t, d);
    automateGain(g.gain, gain, art, t, d);
    if (art.a === 'bend' || art.a === 'fall') natural = t + buf.duration / (rate * 0.7);
    if (art.fo) { src.stop(t + d + 0.05); return; }
  }
  if (end != null && end < natural) {
    g.gain.setValueAtTime(gain, end);
    g.gain.setTargetAtTime(0, end, Math.max(0.02, rel / 4));
    src.stop(Math.min(natural, end + rel));
  }
  return { src, g };
}

/** Instrumento com amostras: retorna play(nota, tempo, duração, intensidade). */
export function makeSampler(Tone, id, out) {
  if (smpOf(id)) { const m = smpOf(id).mode; return withHold((n, t, d, v = 0.7, art = null) => userVoice(Tone, out, id, n, t, d, v, art), m !== 't', 0.06); }
  const def = SAMPLE_INST[id];
  const bufs = loaded.get(id);
  if (!def || !bufs) throw new Error('Amostras não carregadas: ' + id);
  const notes = def.notes;
  const lvl = LEVEL[id] ?? 1;
  return withHold((n, t, d, v = 0.7, art = null) => {
    let best = notes[0];
    for (const s of notes) if (Math.abs(s - n) < Math.abs(best - n) || (Math.abs(s - n) === Math.abs(best - n) && s < best)) best = s;
    const rate = Math.pow(2, (n - best) / 12) * (TUNING.a4 / 440);
    const gain = Math.pow(Math.max(0.05, v), 1.3) * lvl;
    let end = null, rel = 0.3;
    if (def.mode === 'sus') { end = t + Math.max(0.15, d); rel = 0.45; }
    else if (DAMP.has(id)) { end = t + Math.max(0.25, d * 1.15); rel = id === 'rPiano' ? 0.5 : 0.25; }
    if (art && (art.a === 'vib' || art.a === 'trill' || art.a === 'gliss') && end == null) { end = t + Math.max(0.2, d); rel = 0.35; }
    return voice(Tone, out, bufs[best], t, rate, gain, end, rel, art, n, d);
  }, def.mode === 'sus' || DAMP.has(id), id === 'rPiano' ? 0.12 : 0.08);
}
/** v2.1: teclado ao vivo. A nota soa até a tecla ser solta (damp) ou até acabar sozinha (sinos, tambores). */
function withHold(play, damp, rel) {
  const held = new Map();
  play.hold = {
    on: (n, t, v) => { play.hold.off(n, t); held.set(n, play(n, t, 30, v)); },
    off: (n, t) => { const x = held.get(n); held.delete(n); if (!x || !damp) return; try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, rel); x.src.stop(t + rel * 8); } catch { /* já tinha acabado */ } },
  };
  return play;
}

/** Percussão real: retorna d(peça, tempo, intensidade). Peças com nome começando por "r". */
export function makeSampleDrums(Tone, out, pitch = 0) {
  const rr = {};
  const lvl = { rKick: 1, rSnare: 0.7, rRim: 0.55, rHat: 0.35, rHatO: 0.35, rRide: 0.35, rShaker: 0.35, rTamb: 0.4, rTriang: 0.35, rClaves: 0.45, rCowbell: 0.4, rWood: 0.45, rPandG: 0.8, rPandA: 0.6, rPandP: 0.35, rPandT: 0.55,
    rLKick: 1, rLKickP: 1, rLSnare: 0.75, rLSnareM: 0.6, rLRim: 0.5, rLRimS: 0.65, rLHat: 0.32, rLHatH: 0.32, rLHatO: 0.3, rLHatP: 0.3, rLRide: 0.3, rLTom: 0.6, rLTomH: 0.55,
    rBKick: 1, rBSnare: 0.7, rBSide: 0.5, rBBrush: 0.55, rBStir: 0.5, rBHat: 0.32, rBHatB: 0.35,
    rJKick: 0.9, rJSnare: 0.55, rJSide: 0.5, rJRide: 0.33, rJRideB: 0.3, rJHatP: 0.32, rJHat: 0.28, rBRideB: 0.35,
    rPCabasa: 0.3, rPGuiro: 0.35, rPAgogoH: 0.35, rPAgogoL: 0.38, rPTriM: 0.3, rPGanza: 0.3,
    rSWKick: 0.9, rSWSnare: 0.6, rSWTomH: 0.55, rSWTomL: 0.6, rSWCrash: 0.32, rPTamb: 0.3, rPCowbell: 0.3, rPClaves: 0.35,
    rCBoom: 1, rCTomG: 0.8, rCTomM: 0.7, rCSnare: 0.55, rCSnareM: 0.5, rCCrash: 0.35, rCSwell: 0.4, rCMetal: 0.4, rPBellTree: 0.3,
    rRRim: 0.5, rRHatH: 0.3, rRHatO: 0.28, rRBongoH: 0.45, rRBongoL: 0.5, rRTumba: 0.55, rRVibra: 0.35,
    rSSurdo: 0.9, rSSurdoM: 0.7, rSRepique: 0.55, rSZabumba: 0.8,
    rOKick: 1, rOSnare: 0.85, rORim: 0.8, rOSide: 0.5, rOHat: 0.4, rOHatH: 0.4, rOHatO: 0.4, rOTomH: 0.7, rOTomM: 0.7, rOTomF: 0.75, rOCrash: 0.5, rORide: 0.4, rORideB: 0.4, rOChina: 0.4 };
  return (drum, t, vel = 0.8) => {
    if (smpOf(drum)) { userVoice(Tone, out, drum, null, t, 1, vel, null, 0.95, pitch); return; }
    const list = loaded.get(drum);
    if (!list) return;
    const k = (rr[drum] = ((rr[drum] ?? -1) + 1) % list.length);
    const gain = Math.pow(vel, 1.4) * (lvl[drum] ?? 0.8);
    voice(Tone, out, list[k], t, pitch ? Math.pow(2, pitch / 12) : 1, gain, drum === 'rHatO' ? t + 0.9 : null, 0.15);
  };
}

/** Efeitos pontuais com amostra: devolve o áudio mono a 48 kHz (para o worker processar). */
export async function sampleFxData(id, sr = 48000) {
  const buf = await loadBuffer(`fx/${id}.mp3`);
  const len = Math.ceil(buf.duration * sr);
  const off = new OfflineAudioContext(1, len, sr);
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  const out = await off.startRendering();
  return out.getChannelData(0).slice();
}

export const sampleFxById = (id) => SAMPLE_FX.find((e) => e.id === id);

// ------------------------------------------------------------------ renderização fora do tempo real
let buildQ = Promise.resolve();
/**
 * Tone.Offline em fila. O Tone usa um contexto global enquanto monta os instrumentos: duas montagens ao mesmo tempo
 * misturavam os nós de uma na outra ("different audio context") e deixavam o contexto errado no app.
 * Só a montagem espera a vez; a renderização em si continua em paralelo.
 * custom: receitas dos sons criados (Meus sons) usadas por esta renderização, { id: receita }.
 */
export function toneOffline(build, dur, ch, sr, custom = null) {
  let free; const mine = new Promise((r) => { free = r; });
  let before = null;
  const run = buildQ.then(() => (before = Tone.getContext(), Tone.Offline(async () => {
    if (custom) Object.assign(CUSTOM_RENDER, custom);
    try { await build(); }
    catch (e) { Tone.setContext(before); throw e; } // com erro, o Tone não devolve o contexto sozinho
    finally {
      if (custom) for (const id of Object.keys(custom)) delete CUSTOM_RENDER[id];
      setTimeout(free, 0); // o Tone devolve o contexto anterior logo depois daqui
    }
  }, dur, ch, sr))).finally(free);
  buildQ = mine;
  return run;
}
