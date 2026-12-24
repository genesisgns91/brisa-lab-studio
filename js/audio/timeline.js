// Brisa Lab Studio — linha do tempo: blocos de sons/músicas em faixas, com repetições.
import { SR, renderMusic, loopSeconds, defaultMusic, STYLES } from './music.js';
import { soundById, defaultParams } from './nature.js';
import { renderInst, instLoopSeconds, THEMES } from './instruments.js';
import { effectById, effectLen, defaultFxParams } from './effects.js';
import { biquadCoefs, reverb as dspReverb } from './dsp.js';
import { sampleFxData } from './samples.js';
import { cached } from './rcache.js';
import { cleanFx } from './clipfx.js';
import { db } from '../db.js';
import { CUSTOM_INST } from './inst-defs.js';
import { Strip, AuxReverb, AuxDelay, fullAux, deskOn, busOf, duckSrc, stripOn } from './strip.js';
import { warpOn } from './warp.js';

// ---------- automação por faixa (volume, filtro, reverb)
export const AUTO_PARAMS = {
  vol: { name: 'Volume', def: 1, color: '#8fd3c7' },
  lp: { name: 'Filtro (abafar)', def: 1, color: '#b7a6ff' },
  rev: { name: 'Reverb', def: 0, color: '#ffcf8a' },
  // v2.1: curvas novas, tocadas pela mesa de mixagem
  pan: { name: 'Lado (E ↔ D)', def: 0.5, color: '#7fb8ff' },
  hp: { name: 'Cortar graves', def: 0, color: '#9be38f' },
  eco: { name: 'Eco', def: 0, color: '#f5b6d0' },
};
export const lpFreq = (v) => 120 * Math.pow(2, v * 7.35); // 0 → 120 Hz, 1 → ~19 kHz
export function autoAt(pts, t, def) {
  if (!pts || !pts.length) return def;
  if (t <= pts[0].t) return pts[0].v;
  for (let i = 1; i < pts.length; i++) if (t <= pts[i].t) { const a = pts[i - 1], b = pts[i]; return a.v + (b.v - a.v) * ((t - a.t) / Math.max(1e-6, b.t - a.t)); }
  return pts[pts.length - 1].v;
}
const hasAuto = (tr, k) => !!tr.auto?.[k]?.length && tr.auto[k].some((p) => Math.abs(p.v - AUTO_PARAMS[k].def) > 0.001);
export const trackHasAuto = (tr) => ['vol', 'lp', 'rev'].some((k) => hasAuto(tr, k));

/** Solo: se alguma faixa estiver em solo, só as faixas em solo tocam. */
export const trackAudible = (tl, tr) => !tr.mute && (!tl.tracks.some((t) => t.solo) || !!tr.solo);
/** Pan por balanço (-1 esquerda … 1 direita). */
export const panGains = (p = 0) => [p > 0 ? 1 - p : 1, p < 0 ? 1 + p : 1];

let uid = 0;
export const newId = () => Date.now().toString(36) + (uid++).toString(36);

export function emptyTimeline() {
  return {
    tracks: [1, 2, 3, 4].map((i) => ({ id: newId(), name: 'Faixa ' + i, vol: 1, mute: false })),
    clips: [], zoom: 8, loopAll: true, key: 0, bpm: 70,
  };
}

export function newSoundClip(soundId, track, start) {
  return { id: newId(), kind: 'som', ref: soundId, params: defaultParams(soundId), loopSec: 30, track, start, reps: 4, vol: 0.8, fadeIn: 2, fadeOut: 2, seed: Math.floor(Math.random() * 1e6) };
}
export function newMusicClip(music, track, start) {
  return { id: newId(), kind: 'musica', music: JSON.parse(JSON.stringify({ ...music, on: true })), track, start, reps: 2, vol: 0.8, fadeIn: 1, fadeOut: 3 };
}
export function newMixClip(state, track, start) {
  const stems = {};
  for (const [k, v] of Object.entries(state.stems)) if (v.on && v.vol > 0) stems[k] = JSON.parse(JSON.stringify(v));
  return { id: newId(), kind: 'mix', name: state.presetName || 'Mixer', stems, music: state.music.on ? JSON.parse(JSON.stringify(state.music)) : null,
    loopSec: state.loopSec || 60, seed: state.seed || 1, track, start, reps: 2, vol: 0.8, fadeIn: 2, fadeOut: 3 };
}

export function newInstClip(cfg, track, start) {
  const inst = JSON.parse(JSON.stringify(cfg));
  // som criado por texto (Meus sons): o bloco leva a receita junto, para tocar em qualquer aparelho
  const cd = CUSTOM_INST[inst.inst];
  if (cd) inst.cdef = { name: cd.name, role: cd.role, oct: cd.oct, gen: JSON.parse(JSON.stringify(cd.gen)), color: JSON.parse(JSON.stringify(cd.color || {})) };
  return { id: newId(), kind: 'inst', inst, track, start, reps: 4, vol: 0.7, fadeIn: 0.5, fadeOut: 1.5 };
}
export function newAudioClip(item, id, track, start) {
  return { id: newId(), kind: 'audio', ref: id, name: item.name, len: item.duration, track, start, reps: 1, vol: 0.9, fadeIn: 0.2, fadeOut: 0.5 };
}
/** Decodifica um áudio salvo (gravação ou arquivo importado) em 48 kHz estéreo. */
const audioCache = new Map();
/** Quem sabe buscar um áudio que falta neste aparelho (a sincronização): fn(id) → true se trouxe. */
let missingFetcher = null;
export function setMissingAudioFetcher(fn) { missingFetcher = fn; }
export async function decodeStored(id) {
  if (audioCache.has(id)) return audioCache.get(id);
  const p = (async () => {
    let it = await db.get('audio', id);
    if (!it && missingFetcher && await missingFetcher(id).catch(() => false)) it = await db.get('audio', id);
    if (!it) { const e = new Error('Áudio não encontrado neste aparelho'); e.missing = true; throw e; }
    const buf = await it.blob.arrayBuffer();
    const ctx = new OfflineAudioContext(2, 1, SR);
    const ab = await ctx.decodeAudioData(buf);
    const len = Math.round(ab.duration * SR);
    const off = new OfflineAudioContext(2, len, SR);
    const src = off.createBufferSource(); src.buffer = ab; src.connect(off.destination); src.start();
    const out = await off.startRendering();
    return [out.getChannelData(0).slice(), out.getChannelData(out.numberOfChannels > 1 ? 1 : 0).slice()];
  })();
  audioCache.set(id, p); p.catch(() => audioCache.delete(id));
  return p;
}

/** Outro projeto salvo usado como um bloco (o som inteiro dele: linha do tempo ou, se vazia, os Sons + Música).
 * O áudio é gerado por quem abriu o projeto (Timeline.projAudio), a partir do projeto salvo. */
export function newProjClip(meta, len, track, start) {
  return { id: newId(), kind: 'proj', ref: meta.id, name: meta.name, upd: meta.updated || 0, len: Math.max(1, len || 60), track, start, reps: 1, vol: 1, fadeIn: 1, fadeOut: 2 };
}

export function newFxClip(fxId, track, start) {
  const params = defaultFxParams();
  return { id: newId(), kind: 'efeito', ref: fxId, params, every: Math.ceil(effectLen(fxId, params)), track, start, reps: 1, vol: 0.8, fadeIn: 0, fadeOut: 0, seed: Math.floor(Math.random() * 1e6) };
}

export function clipName(c) {
  if (c.kind === 'audio') return '🎙️ ' + (c.name || 'Áudio');
  if (c.kind === 'inst') return (c.inst.studio ? c.inst.icon || '🎛️' : THEMES[c.inst.theme]?.icon || '🎵') + ' ' + (c.inst.name || 'Instrumento');
  if (c.kind === 'efeito') return (effectById(c.ref)?.icon || '✨') + ' ' + (effectById(c.ref)?.name || c.ref);
  if (c.kind === 'som') return (soundById(c.ref)?.icon || '') + ' ' + (soundById(c.ref)?.name || c.ref);
  if (c.kind === 'musica') return '🎹 ' + (STYLES[c.music.style]?.name || 'Música');
  if (c.kind === 'proj') return '📁 ' + (c.name || 'Projeto');
  return '🎚️ ' + (c.name || 'Mixer');
}

/** Duração de uma repetição do bloco (segundos). */
export function unitLen(c) {
  if (c.kind === 'musica') return loopSeconds(c.music);
  if (c.kind === 'mix' && c.music) return loopSeconds(c.music);
  if (c.kind === 'inst') return instLoopSeconds(c.inst);
  if (c.kind === 'audio') { // v2.1: esticado/encurtado (c.warp.r = velocidade) muda a duração
    const len = warpOn(c.warp) ? c.len / (c.warp.r || 1) : c.len;
    return Math.round((c.every && c.every > len ? c.every : len) * SR) / SR;
  }
  if (c.kind === 'efeito') return Math.round(Math.max(c.every || 0, Math.ceil(effectLen(c.ref, c.params))) * SR) / SR;
  if (c.kind === 'proj') return Math.round(Math.max(1, c.len || 60) * SR) / SR;
  return Math.round(c.loopSec * SR) / SR;
}
/** Duração total do bloco na linha do tempo (repetições ou corte livre). */
// ---------- compasso (v2.1): tl.sig = [batidas, figura]; sem nada = 4/4, como sempre foi
export const SIGS = ['4/4', '3/4', '2/4', '5/4', '6/8', '7/8', '9/8', '12/8'];
export const sigOf = (tl) => (Array.isArray(tl?.sig) ? tl.sig : [4, 4]);
/** Batidas (semínimas) por compasso e segundos por compasso. */
export const barBeats = (tl) => { const [n, d] = sigOf(tl); return n * 4 / d; };
export const barSec = (tl) => barBeats(tl) * 60 / tl.bpm;
/** Cliques do metrônomo num compasso (em semínimas): 6/8, 9/8 e 12/8 contam em grupos de três. */
export const clickBeats = (tl) => { const [n, d] = sigOf(tl); return d === 8 && n % 3 !== 0 ? 0.5 : d === 8 ? 1.5 : 4 / d; };

export const clipDur = (c) => (c.dur > 0 ? c.dur : unitLen(c) * c.reps);
export const clipEnd = (c) => c.start + clipDur(c);
/** Define a duração livre (aparar) e mantém "reps" coerente. */
export function setClipDur(c, d) {
  const u = unitLen(c);
  d = Math.max(0.1, d);
  const k = Math.round(d / u);
  if (!(c.off > 0) && Math.abs(d - k * u) < 1e-3 && k >= 1) { c.reps = k; delete c.dur; return; }
  c.dur = d; c.reps = Math.max(1, Math.ceil(d / u - 1e-6));
}
/** Muda as repetições (volta ao comprimento "inteiro"). */
export function setClipReps(c, k) { c.reps = Math.max(1, k); delete c.dur; if (c.off > 0) c.dur = unitLen(c) * c.reps; }
/** Corta o bloco no tempo t (segundos absolutos). Devolve o novo bloco da direita ou null. */
export function splitClip(c, t) {
  const s = c.start, e = clipEnd(c);
  if (t <= s + 0.05 || t >= e - 0.05) return null;
  const u = unitLen(c);
  const right = JSON.parse(JSON.stringify(c));
  right.id = newId(); right.start = t;
  right.off = (((c.off || 0) + (t - s)) % u + u) % u;
  right.fadeIn = Math.min(0.05, c.fadeIn); // corte limpo, sem clique
  setClipDur(right, e - t); if (right.off > 0) right.dur = e - t;
  c.fadeOut = Math.min(0.05, c.fadeOut);
  setClipDur(c, t - s); if (c.off > 0) c.dur = t - s;
  return right;
}
export const totalLen = (tl) => tl.clips.reduce((m, c) => Math.max(m, clipEnd(c)), 0);

// Renderizações com Tone.js usam o contexto global: uma de cada vez (os sons da natureza
// vão para os workers e rodam em paralelo com elas).
let toneQ = Promise.resolve();
function toneSerial(fn) { const p = toneQ.then(fn, fn); toneQ = p.catch(() => {}); return p; }

/** Roda tarefas com no máximo `n` ao mesmo tempo, na ordem dada. */
async function runLimited(items, n, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } });
  await Promise.all(workers);
}

export class Timeline {
  constructor(engine) {
    this.engine = engine;
    this.cache = new Map();
    this.fxCache = new Map(); // áudio com efeitos de clipe (só memória)
    this.done = new Map(); // chave final -> [l, r] já resolvido
    this.sessions = [];
    this.playing = false;
  }

  key(c) {
    if (c.kind === 'som') return `som|${c.ref}|${c.loopSec}|${c.seed}|${JSON.stringify(c.params)}`;
    if (c.kind === 'musica') return `mus|${JSON.stringify({ ...c.music, vol: 0 })}`;
    if (c.kind === 'inst') return `inst|${JSON.stringify(c.inst)}`;
    if (c.kind === 'audio') return `aud|${c.ref}|${unitLen(c)}${warpOn(c.warp) ? '|w' + JSON.stringify([c.warp.r || 1, c.warp.st || 0, c.warp.m || 'musica']) : ''}`;
    if (c.kind === 'efeito') return `fx|${c.ref}|${c.seed}|${unitLen(c)}|${JSON.stringify(c.params)}`;
    if (c.kind === 'proj') return `proj|${c.ref}|${c.upd || 0}|${unitLen(c)}`;
    return `mix|${c.loopSec}|${c.seed}|${JSON.stringify(c.stems)}|${JSON.stringify(c.music && { ...c.music, vol: 0 })}`;
  }

  /** Chave do áudio final do bloco (som + efeitos do clipe). */
  fullKey(c) { const fx = cleanFx(c.fx); return this.key(c) + (fx ? '|cfx|' + JSON.stringify(fx) : ''); }

  /** Áudio já pronto na memória (para desenhar a forma de onda), ou null. */
  peek(c) { return this.done.get(this.fullKey(c)) || null; }

  async data(c) {
    if (this.bypassFx && c.id === this.bypassClip) return this.raw(c); // "Comparar": este bloco sem os efeitos
    const fx = cleanFx(c.fx);
    const fk = this.fullKey(c);
    if (this.done.has(fk)) return this.done.get(fk);
    let p;
    if (!fx) p = this.raw(c);
    else {
      if (!this.fxCache.has(fk)) {
        const q = this.raw(c).then((d) => d.missing ? d : this.engine.pool.run({ clipfx: fx, sr: SR, l: d[0].slice(), r: d[1].slice() }));
        this.fxCache.set(fk, q); q.catch(() => this.fxCache.delete(fk));
      }
      p = this.fxCache.get(fk);
    }
    const out = await p;
    if (out.missing) { this.cache.delete(this.key(c)); this.fxCache.delete(fk); } // tenta de novo quando o arquivo chegar
    else this.done.set(fk, out);
    return out;
  }

  async raw(c) {
    const k = this.key(c);
    if (c.kind === 'audio' || c.kind === 'proj') { // já está salvo no aparelho (ou é outro projeto, grande demais para o cache em disco)
      if (!this.cache.has(k)) { const p = this.render(c); this.cache.set(k, p); p.catch(() => this.cache.delete(k)); }
      return this.cache.get(k);
    }
    return cached(this.cache, k, () => this.render(c));
  }

  async render(c) {
    const pool = this.engine.pool;
    if (c.kind === 'som') {
      return pool.run({ id: c.ref, n: Math.round(c.loopSec * SR), sr: SR, seed: c.seed, params: c.params });
    }
    if (c.kind === 'musica') return toneSerial(async () => { const m = await renderMusic(c.music); return [m.l, m.r]; });
    if (c.kind === 'inst') return toneSerial(() => renderInst(c.inst));
    if (c.kind === 'audio') {
      const n = Math.round(unitLen(c) * SR);
      let ab;
      try { ab = await decodeStored(c.ref); }
      catch (e) {
        if (!e.missing) throw e;
        // o arquivo ainda não está neste aparelho (veio de outro pela sincronização): toca o resto e avisa
        const sil = [new Float32Array(n), new Float32Array(n)]; sil.missing = true;
        this.onMissing?.(c);
        return sil;
      }
      let [a, b] = ab;
      if (warpOn(c.warp)) [a, b] = await this.warped(c, a, b);
      if (n === a.length) return [a, b];
      const l = new Float32Array(n), r = new Float32Array(n);
      l.set(a.subarray(0, n)); r.set(b.subarray(0, n));
      return [l, r];
    }
    if (c.kind === 'proj') {
      const n = Math.round(unitLen(c) * SR);
      const l = new Float32Array(n), r = new Float32Array(n);
      const d = this.projAudio ? await this.projAudio(c) : null; // sem o gerador: silêncio do tamanho certo
      if (d) { l.set(d[0].subarray(0, n)); r.set(d[1].subarray(0, n)); }
      return [l, r];
    }
    if (c.kind === 'efeito') {
      const smp = effectById(c.ref)?.sample ? await sampleFxData(c.ref, SR) : null;
      const [a, b] = await pool.run({ fx: true, id: c.ref, sr: SR, seed: c.seed, params: c.params, smp });
      const n = Math.round(unitLen(c) * SR);
      const l = new Float32Array(n), r = new Float32Array(n);
      l.set(a.subarray(0, n)); r.set(b.subarray(0, n));
      return [l, r];
    }
    const n = Math.round(unitLen(c) * SR);
    const jobs = Object.entries(c.stems).map(async ([id, s]) => ({ vol: s.vol, d: await pool.run({ id, n, sr: SR, seed: c.seed, params: s.params }) }));
    if (c.music) jobs.push(toneSerial(() => renderMusic(c.music)).then((m) => ({ vol: c.music.vol, d: [m.l, m.r] })));
    const parts = await Promise.all(jobs);
    const l = new Float32Array(n), r = new Float32Array(n);
    for (const { vol, d } of parts) for (let i = 0; i < n; i++) { l[i] += d[0][i] * vol; r[i] += d[1][i] * vol; }
    return [l, r];
  }

  /** Áudio esticado/transposto (fica na memória; mudar a repetição ou o intervalo não refaz a conta). */
  async warped(c, a, b) {
    const w = { r: c.warp.r || 1, st: c.warp.st || 0, m: c.warp.m || 'musica' }, k = c.ref + JSON.stringify(w);
    this.warps ||= new Map();
    if (!this.warps.has(k)) {
      const p = this.engine.pool.run({ warp: w, sr: SR, l: a.slice(), r: b.slice() });
      this.warps.set(k, p); p.catch(() => this.warps.delete(k));
      if (this.warps.size > 24) this.warps.delete(this.warps.keys().next().value);
    }
    return this.warps.get(k);
  }

  /** Gera tudo o que a linha do tempo precisa (mostra progresso). */
  async prepare(tl, onStep) {
    let k = 0;
    const res = new Map();
    // em ordem de início; várias ao mesmo tempo (natureza nos workers, instrumentos em fila)
    const list = [...tl.clips].sort((a, b) => a.start - b.start);
    await runLimited(list, 4, async (c) => {
      onStep?.(++k, list.length, c);
      res.set(c.id, await this.data(c));
    });
    // limpa cache de blocos que não existem mais
    this.prune(tl);
    return res;
  }

  /** Libera da memória o áudio de blocos que não existem mais. */
  prune(tl) {
    const keys = new Set(tl.clips.map((c) => this.key(c)));
    const full = new Set(tl.clips.map((c) => this.fullKey(c)));
    for (const key of this.cache.keys()) if (!keys.has(key)) this.cache.delete(key);
    for (const key of this.fxCache.keys()) if (!full.has(key)) this.fxCache.delete(key);
    for (const key of this.done.keys()) if (!full.has(key)) this.done.delete(key);
  }

  gainAt(c, tl, t, trackVol = true) {
    // envelope do bloco no tempo t relativo ao início do bloco
    const dur = clipDur(c);
    let g = c.vol * (trackVol ? tl.tracks.find((x) => x.id === c.track)?.vol ?? 1 : 1);
    if (c.fadeIn > 0 && t < c.fadeIn) g *= Math.sin((t / c.fadeIn) * Math.PI / 2) ** 2;
    if (c.fadeOut > 0 && t > dur - c.fadeOut) g *= Math.sin(Math.max(0, (dur - t) / c.fadeOut) * Math.PI / 2) ** 2;
    return g;
  }

  /** Mixa a linha do tempo inteira num buffer estéreo. */
  async mixdown(tl, onStep, maxSec = Infinity) {
    const datas = await this.prepare(tl, onStep);
    if (deskOn(tl)) return this.mixdownDesk(tl, datas, maxSec);
    const T = Math.min(totalLen(tl), maxSec);
    const N = Math.max(1, Math.round(T * SR));
    const l = new Float32Array(N), r = new Float32Array(N);
    for (const tr of tl.tracks) {
      if (!trackAudible(tl, tr)) continue;
      const auto = trackHasAuto(tr);
      const [pl, pr] = panGains(tr.pan);
      // só a automação precisa de uma cópia da faixa; o pan entra direto na soma
      // (num vídeo de 1 hora cada cópia tem ~1,4 GB)
      const own = auto;
      const tl_ = own ? new Float32Array(N) : l, tr_ = own ? new Float32Array(N) : r;
      const kl = own ? 1 : pl, kr = own ? 1 : pr;
      for (const c of tl.clips) {
        if (c.track !== tr.id || c.mute) continue;
        const [a, b] = datas.get(c.id);
        const u = a.length, s0 = Math.round(c.start * SR), len = Math.round(clipDur(c) * SR);
        const o0 = Math.round((c.off || 0) * SR) % u;
        let g = 0;
        for (let i = 0; i < len; i++) {
          const j = s0 + i; if (j >= N) break;
          if ((i & 63) === 0) g = this.gainAt(c, tl, i / SR);
          const k = (i + o0) % u;
          tl_[j] += a[k] * g * kl; tr_[j] += b[k] * g * kr;
        }
      }
      if (auto) this.applyAuto(tr, tl_, tr_, l, r, pl, pr);
    }
    return [l, r];
  }

  /**
   * Mixagem com a mesa (canais, grupos, envios, duck e master): tudo em pedaços pequenos, com o mesmo código que
   * toca ao vivo. Se "Repetir" estiver ligado, os últimos segundos são tocados antes (sem gravar) para a cauda
   * do reverb e do eco emendar no começo; numa música com fim, começa limpo.
   */
  async mixdownDesk(tl, datas, maxSec = Infinity) {
    const T = Math.min(totalLen(tl), maxSec), N = Math.max(1, Math.round(T * SR)), B = 128;
    const l = new Float32Array(N), r = new Float32Array(N);
    const pair = () => [new Float32Array(B), new Float32Array(B)];
    const D = this.deskPlan(tl);
    const chans = D.tracks.map((x) => ({ ...x, s: new Strip(SR, x.cfg), b: pair(),
      clips: tl.clips.filter((c) => c.track === x.tr.id && !c.mute && datas.get(c.id)).map((c) => ({ c, d: datas.get(c.id), s0: Math.round(c.start * SR), len: Math.round(clipDur(c) * SR), o0: Math.round((c.off || 0) * SR) })).sort((a, b) => a.s0 - b.s0) }));
    const buses = new Map(D.buses.map((x) => [x.id, { ...x, s: new Strip(SR, x.cfg), b: pair() }]));
    const master = new Strip(SR, D.master), rv = new AuxReverb(SR, D.aux.rev), dl = new AuxDelay(SR, D.aux.dly);
    const mix = pair(), inR = pair(), inD = pair(), keys = new Map(), clear = [mix, inR, inD, ...[...buses.values()].map((x) => x.b)];
    for (const ch of chans) if (ch.duck && !keys.has(ch.duck)) keys.set(ch.duck, pair());
    const step = (pos, keep) => {
      const n = Math.min(B, N - pos), t = pos / SR;
      for (const p of clear) { p[0].fill(0); p[1].fill(0); }
      for (const ch of chans) {
        const [a, b] = ch.b; a.fill(0); b.fill(0);
        for (const { c, d, s0, len, o0 } of ch.clips) {
          if (s0 >= pos + n) break;
          if (s0 + len <= pos) continue;
          const i0 = Math.max(0, s0 - pos), i1 = Math.min(n, s0 + len - pos), u = d[0].length;
          const g0 = this.gainAt(c, tl, (pos + i0 - s0) / SR, false), dg = (this.gainAt(c, tl, Math.min(len - 1, pos + i1 - s0) / SR, false) - g0) / Math.max(1, i1 - i0);
          let k = (pos + i0 - s0 + o0) % u, g = g0;
          for (let i = i0; i < i1; i++) { a[i] += d[0][k] * g; b[i] += d[1][k] * g; g += dg; if (++k >= u) k = 0; }
        }
        const kk = keys.get(ch.tr.id); if (kk) { kk[0].set(a); kk[1].set(b); }
      }
      for (const ch of chans) {
        if (!ch.heard) continue;
        const [a, b] = ch.b, out = ch.bus ? buses.get(ch.bus).b : mix;
        ch.s.process(a, b, n, t, ch.duck ? keys.get(ch.duck) : null, inR[0], inR[1], inD[0], inD[1]);
        for (let i = 0; i < n; i++) { out[0][i] += a[i]; out[1][i] += b[i]; }
      }
      for (const x of buses.values()) {
        x.s.process(x.b[0], x.b[1], n, t, null, inR[0], inR[1], inD[0], inD[1]);
        if (!x.mute) for (let i = 0; i < n; i++) { mix[0][i] += x.b[0][i]; mix[1][i] += x.b[1][i]; }
      }
      if (D.useDly) dl.process(inD[0], inD[1], mix[0], mix[1], n);
      if (D.useRev) rv.process(inR[0], inR[1], mix[0], mix[1], n);
      master.process(mix[0], mix[1], n, t, null);
      if (keep) for (let i = 0; i < n; i++) { l[pos + i] = mix[0][i]; r[pos + i] = mix[1][i]; }
    };
    let tick = performance.now();
    const breathe = async () => { if (performance.now() - tick < 40) return; await new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); }); tick = performance.now(); };
    const loop = tl.loopAll !== false && maxSec >= totalLen(tl);
    if (loop) for (let p = Math.max(0, Math.floor((N - 8 * SR) / B) * B), k = 0; p < N; p += B) { step(p, false); if ((++k & 255) === 0) await breathe(); }
    for (let p = 0, k = 0; p < N; p += B) { step(p, true); if ((++k & 255) === 0) await breathe(); }
    return [l, r];
  }

  /** O que a mesa precisa montar: canais (com quem comanda o duck), grupos, envios e master. */
  deskPlan(tl) {
    const aux = fullAux(tl.aux); aux.dly.bpm = tl.bpm || 90;
    const heardT = tl.tracks.filter((t) => trackAudible(tl, t));
    const srcs = new Set(heardT.map((t) => duckSrc(tl, t)?.id).filter(Boolean));
    const cfg = (t) => ({ strip: t.strip || null, vol: t.vol ?? 1, pan: t.pan || 0, auto: t.auto || null });
    const buses = (tl.buses || []).filter((b) => heardT.some((t) => busOf(tl, t) === b)).map((b) => ({ id: b.id, mute: !!b.mute, cfg: { strip: b.strip ? { ...b.strip, out: null, duck: null } : null, vol: b.vol ?? 1, pan: b.pan || 0 } }));
    const tracks = tl.tracks.filter((t) => heardT.includes(t) || srcs.has(t.id)).map((t) => ({ tr: t, heard: heardT.includes(t), duck: duckSrc(tl, t)?.id || null, bus: busOf(tl, t)?.id || null, cfg: cfg(t) }));
    const all = [...heardT, ...(tl.buses || [])];
    const send = (k, a) => all.some((t) => (!t.strip?.off && t.strip?.[k] > 0) || t.auto?.[a]?.some((p) => p.v > 0.001));
    return { tracks, buses, aux, master: { strip: tl.master?.strip || null, vol: tl.master?.vol ?? 1, pan: 0 }, useRev: send('sendR', 'rev'), useDly: send('sendD', 'eco') };
  }

  /** Aplica a automação de uma faixa e soma no mix. */
  applyAuto(tr, a, b, outL, outR, pl = 1, pr = 1) {
    const N = a.length, A = tr.auto || {};
    if (hasAuto(tr, 'lp')) {
      for (const x of [a, b]) {
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0, c = null;
        for (let i = 0; i < N; i++) {
          if ((i & 127) === 0) c = biquadCoefs('lp', Math.min(SR * 0.45, lpFreq(autoAt(A.lp, i / SR, 1))), 0.707, SR);
          const xi = x[i], y = c[0] * xi + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
          x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y;
        }
      }
    }
    let wetL = null, wetR = null;
    if (hasAuto(tr, 'rev')) {
      const sa = new Float32Array(N), sb = new Float32Array(N);
      for (let i = 0; i < N; i++) { const g = autoAt(A.rev, i / SR, 0); sa[i] = a[i] * g; sb[i] = b[i] * g; }
      wetL = dspReverb(sa, SR, { size: 0.85, damp: 0.35, mix: 1 });
      wetR = dspReverb(sb, SR, { size: 0.85, damp: 0.35, mix: 1, seedOffset: 23 });
    }
    const vAuto = hasAuto(tr, 'vol');
    let g = 1;
    for (let i = 0; i < N; i++) {
      if (vAuto && (i & 63) === 0) g = autoAt(A.vol, i / SR, 1);
      outL[i] += (a[i] + (wetL ? wetL[i] * 0.6 : 0)) * g * pl;
      outR[i] += (b[i] + (wetR ? wetR[i] * 0.6 : 0)) * g * pr;
    }
  }

  // -------- reprodução ao vivo (progressiva: começa quando o início está pronto)
  // v1.82, para tocar liso:
  //  1) começa assim que o que soa no cursor fica pronto; um bloco que demora para gerar (música nova)
  //     não segura o resto por mais de ~1 s: entra suave no ponto certo assim que ficar pronto;
  //  2) "repetir tudo" emenda a próxima volta antes do fim, na hora exata (antes parava e recomeçava, com um buraco);
  //  3) recomeçar tocando (mexer num bloco, M/S, volume) troca o som com um cruzamento curto, sem silêncio.
  async play(tl, from = 0, onEnd, { lead = 8, onWait, loop = null, maxWait = 1200, range = null } = {}) {
    const token = (this.playTok = {});
    clearTimeout(this.endT); clearTimeout(this.loopT); clearTimeout(this.passT);
    const ctx = this.engine.ensureCtx();
    await ctx.resume();
    if (this.playTok !== token) return;
    if (!this.out) { this.out = ctx.createGain(); this.wireOut(); }
    this.out.gain.value = this.engine.master.gain.value || 0.85;
    const T0 = totalLen(tl);
    if (T0 <= 0) { this.stop(); return; }
    // v2.1: repetir só um trecho (A–B)
    this.range = range && range.b > range.a + 0.05 && from < range.b - 0.02 ? { a: Math.max(0, range.a), b: Math.min(range.b, Math.max(T0, range.a + 0.1)) } : null;
    const T = this.range ? this.range.b : T0;
    // mesa de mixagem: canais ao vivo (AudioWorklet); se o navegador não deixar, toca pelo caminho antigo e avisa
    this.desk = null;
    if (deskOn(tl) || (this.wantDesk && !tl.tracks.some((t) => hasAuto(t, 'rev')))) { if (await this.loadDesk(ctx)) this.desk = this.deskPlan(tl); else if (deskOn(tl)) this.onDeskFail?.(); }
    if (this.playTok !== token) return;
    const audible = this.audibleFrom(tl, from);
    // 1) só o que toca nos primeiros segundos precisa estar pronto para começar
    const first = audible.filter((c) => c.start < from + lead);
    let k = 0, nReady = 0;
    const tw = performance.now();
    const allP = runLimited(first, 4, async (c) => {
      try { await this.data(c); nReady++; } catch (e) { console.warn(e); }
      onWait?.(++k, first.length, c);
    });
    let all = false; allP.then(() => { all = true; });
    while (!all) {
      await new Promise((r) => setTimeout(r, 60));
      if (this.playTok !== token) return;
      if (nReady > 0 && performance.now() - tw > maxWait) break; // já dá para ouvir algo: o resto entra depois
    }
    if (this.playTok !== token) return;
    const t0 = ctx.currentTime + 0.08;
    this.retire(t0); // o que tocava antes sai num cruzamento curto
    const sess = this.session(ctx, tl, t0 - from);
    this.t0 = t0 - from; this.T = T; this.nextBase = null; this.playing = true; this.loopFn = loop;
    const later = [];
    for (const c of audible) { const d = this.done.get(this.fullKey(c)); if (d) this.schedule(tl, c, d, from, t0, sess); else later.push(c); }
    this.late = later.filter((c) => c.start < from + lead).length; // quantos ainda vão entrar no começo
    // 2) o resto é gerado enquanto toca, na ordem em que vai entrar
    this.fill(tl, later, from, t0, sess, token);
    this.planEnd(tl, token, this.t0, T, onEnd);
  }

  /** Blocos que soam a partir de `from`, na ordem em que entram. */
  audibleFrom(tl, from) {
    return tl.clips.filter((c) => { const tr = tl.tracks.find((x) => x.id === c.track); return tr && (trackAudible(tl, tr) || this.desk?.tracks.some((x) => x.tr.id === tr.id)) && !c.mute && clipEnd(c) > from && !(this.range && c.start >= this.range.b); })
      .sort((a, b) => Math.max(a.start, from) - Math.max(b.start, from));
  }

  /** Gera (se faltar) e agenda cada bloco da lista, sem segurar o que já está tocando. */
  fill(tl, list, from, t0, sess, token) {
    if (!list.length) return;
    runLimited(list, 3, async (c) => {
      if (this.playTok !== token || sess.dead) return;
      const d = await this.data(c).catch((e) => { console.warn(e); return null; });
      if (this.playTok !== token || !d || sess.dead) return;
      this.schedule(tl, c, d, from, t0, sess);
    });
  }

  /** Um "passe" de reprodução: saída própria (para poder sumir num cruzamento) e os nós dele. */
  session(ctx, tl = null, base = 0) {
    const bus = ctx.createGain();
    const sess = { bus, srcs: [], nodes: [], chains: new Map(), dead: false, base, until: this.range ? this.range.b : Infinity };
    if (this.desk && tl) this.wireDesk(ctx, tl, sess); else bus.connect(this.meter(ctx, 'master', this.out, sess.nodes));
    if (this.range) for (const g of [bus, ...(sess.fades || [])]) { const e = base + this.range.b; g.gain.setValueAtTime(1, e - 0.008); g.gain.linearRampToValueAtTime(0, e); } // trecho cortado sem estalo
    (this.sessions ||= []).push(sess);
    return sess;
  }
  /** Some com os passes atuais a partir de `at` (rampa de 60 ms) e libera os nós depois. */
  retire(at, fade = 0.06) {
    const list = this.sessions || [];
    this.sessions = [];
    for (const s of list) {
      s.dead = true;
      for (const g of s.fades || []) { try { g.gain.setValueAtTime(1, at); g.gain.linearRampToValueAtTime(0, at + fade); } catch {} }
      try { s.bus.gain.cancelScheduledValues(at); s.bus.gain.setValueAtTime(s.bus.gain.value, at); s.bus.gain.linearRampToValueAtTime(0, at + fade); } catch {}
      for (const src of s.srcs) { try { src.stop(at + fade + 0.01); } catch {} }
      setTimeout(() => this.dispose(s), (at - this.engine.ctx.currentTime + fade) * 1000 + 300);
    }
  }
  dispose(s) {
    for (const n of s.nodes) { try { n.stop(); } catch {} }
    try { s.bus.disconnect(); } catch {}
    s.srcs = []; s.nodes = [];
  }

  /** Antes do fim: emenda a próxima volta (se for para repetir) ou avisa que acabou. */
  planEnd(tl, token, base, T, onEnd) {
    const ctx = this.engine.ctx, endAt = base + T;
    clearTimeout(this.loopT);
    this.loopT = setTimeout(() => {
      if (this.playTok !== token) return;
      const R = this.range, T2 = R ? R.b : totalLen(tl), a0 = R ? R.a : 0;
      if ((R || this.loopFn?.()) && T2 - a0 > (R ? 0.05 : 0.5)) {
        // próxima volta começa exatamente quando esta termina (mesma linha do tempo, já gerada)
        const b2 = endAt - a0;
        const sess = this.session(ctx, tl, b2), prev = this.sessions.slice(0, -1);
        this.nextBase = b2; this.nextAt = endAt;
        const list = this.audibleFrom(tl, a0), later = [];
        for (const c of list) { const d = this.done.get(this.fullKey(c)); if (d) this.schedule(tl, c, d, a0, endAt, sess); else later.push(c); }
        this.fill(tl, later, a0, endAt, sess, token);
        clearTimeout(this.passT);
        this.passT = setTimeout(() => {
          if (this.playTok !== token) return;
          this.t0 = b2; this.T = T2; this.nextBase = null;
          // a volta anterior já acabou: libera os nós dela
          for (const s of prev) { s.dead = true; this.dispose(s); }
          this.sessions = this.sessions.filter((s) => !prev.includes(s));
        }, Math.max(0, (endAt - ctx.currentTime) * 1000 + 400));
        this.planEnd(tl, token, b2, T2, onEnd);
        return;
      }
      clearTimeout(this.endT);
      this.endT = setTimeout(() => { if (this.playTok !== token) return; this.playTok = null; this.retire(ctx.currentTime, 0.02); this.playing = false; onEnd?.(); },
        Math.max(0, (endAt - ctx.currentTime) * 1000 + 150));
    }, Math.max(0, (endAt - ctx.currentTime - (this.range ? Math.min(3, (this.range.b - this.range.a) * 0.6) : 3)) * 1000));
  }

  /** Agenda um bloco já gerado (se já devia ter começado, entra suave a partir de agora). */
  schedule(tl, c, data, from, t0, sess = this.sessions?.[this.sessions.length - 1]) {
    const ctx = this.engine.ctx;
    const tr = tl.tracks.find((x) => x.id === c.track);
    if (!tr || !data || !sess || sess.dead) return;
    const end = Math.min(clipEnd(c), sess.until ?? Infinity);
    const now = ctx.currentTime - t0 + from + 0.12; // posição (s) em que dá para entrar
    let startAt = Math.max(from, c.start);
    const late = startAt < now - 0.05 && c.start < now;
    if (late) startAt = now;
    if (end <= startAt + 0.05) return;
    const [a, b] = data;
    const buf = this.abuf(ctx, a, b);
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = ctx.createGain();
    src.connect(g).connect(this.trackIn(tr, ctx, from, t0, sess));
    const u = a.length / SR, dur = clipDur(c), tv = !sess.desk; // na mesa o volume da faixa fica no canal
    const when = t0 + (startAt - from);
    const off = ((c.off || 0) + startAt - c.start) % u;
    // envelope
    if (late) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(this.gainAt(c, tl, startAt - c.start + 1.5, tv), when + 1.5); }
    else g.gain.setValueAtTime(this.gainAt(c, tl, startAt - c.start, tv), when);
    for (let k = 0; k <= 24; k++) {
      const rel = (k / 24) * c.fadeIn;
      if (c.fadeIn > 0 && c.start + rel > startAt + (late ? 1.5 : 0)) g.gain.linearRampToValueAtTime(this.gainAt(c, tl, rel, tv), t0 + (c.start + rel - from));
    }
    const foStart = dur - c.fadeOut;
    if (c.fadeOut > 0) {
      if (c.start + foStart > startAt + (late ? 1.5 : 0)) g.gain.setValueAtTime(this.gainAt(c, tl, foStart, tv), t0 + (c.start + foStart - from));
      for (let k = 1; k <= 24; k++) {
        const rel = foStart + (k / 24) * c.fadeOut;
        if (c.start + rel > startAt) g.gain.linearRampToValueAtTime(this.gainAt(c, tl, Math.min(rel, dur - 1e-4), tv), t0 + (c.start + rel - from));
      }
    }
    src.start(when, off);
    src.stop(t0 + (end - from));
    src.onended = () => { try { g.disconnect(); } catch {} };
    sess.srcs.push(src);
  }

  /** O mesmo áudio vira um AudioBuffer só uma vez (antes copiava tudo a cada play e a cada volta). */
  abuf(ctx, a, b) {
    if (!this.abufs || this.abufs.ctx !== ctx) { this.abufs = new WeakMap(); this.abufs.ctx = ctx; }
    let buf = this.abufs.get(a);
    if (!buf) { buf = ctx.createBuffer(2, a.length, SR); buf.copyToChannel(a, 0); buf.copyToChannel(b, 1); this.abufs.set(a, buf); }
    return buf;
  }

  /** Toca um bloco sozinho para ouvir antes de usar (prévia). */
  async audition(c, maxSec = 14) {
    this.stopAudition();
    const ctx = this.engine.ensureCtx();
    await ctx.resume();
    const token = (this.audTok = {});
    this.onAud?.(true);
    let a, b;
    try { [a, b] = await this.data(c); } catch (e) { if (this.audTok === token) { this.audTok = null; this.onAud?.(false); } throw e; }
    if (this.audTok !== token) return;
    const buf = ctx.createBuffer(2, a.length, SR);
    buf.copyToChannel(a, 0); buf.copyToChannel(b, 1);
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = c.kind !== 'efeito' && c.kind !== 'proj';
    const g = ctx.createGain(); g.gain.value = 0.8;
    src.connect(g).connect(this.engine.limiter);
    const now = ctx.currentTime + 0.03, dur = Math.min(maxSec, c.kind === 'efeito' ? a.length / SR : Math.max(a.length / SR, 8));
    g.gain.setValueAtTime(0.8, now + Math.max(0, dur - 0.6)); g.gain.linearRampToValueAtTime(0, now + dur);
    src.start(now); src.stop(now + dur);
    this.aud = src;
    return new Promise((res) => { src.onended = () => { if (this.aud === src) { this.aud = null; this.audTok = null; this.onAud?.(false); } res(); }; });
  }
  get auditioning() { return !!(this.audTok || this.aud); }
  stopAudition() { const was = this.auditioning; this.audTok = null; try { this.aud?.stop(); } catch {} this.aud = null; if (was) this.onAud?.(false); }

  /** Entrada da faixa com a automação agendada (volume, filtro, reverb). */
  trackIn(tr, ctx, from, t0, sess) {
    const chains = sess.chains, nodes = sess.nodes;
    if (chains.has(tr.id)) return chains.get(tr.id);
    if (sess.desk) return sess.bus; // (faixa criada depois: raro)
    let dest = this.meter(ctx, tr.id, sess.bus, nodes);
    if (tr.pan) {
      const [pl, pr] = panGains(tr.pan);
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const gl = ctx.createGain(), gr = ctx.createGain(); gl.gain.value = pl; gr.gain.value = pr;
      split.connect(gl, 0).connect(merge, 0, 0); split.connect(gr, 1).connect(merge, 0, 1);
      merge.connect(dest);
      nodes.push({ stop() { try { split.disconnect(); merge.disconnect(); } catch {} } });
      dest = split;
    }
    if (!trackHasAuto(tr)) { chains.set(tr.id, dest); return dest; }
    const A = tr.auto || {};
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.707;
    const vol = ctx.createGain();
    lp.connect(vol).connect(dest);
    const sched = (param, pts, def, map) => {
      param.setValueAtTime(map(autoAt(pts, from, def)), t0);
      for (const p of pts || []) if (p.t > from) param.linearRampToValueAtTime(map(p.v), t0 + (p.t - from));
    };
    sched(vol.gain, A.vol, 1, (v) => v);
    sched(lp.frequency, A.lp, 1, (v) => Math.min(20000, lpFreq(v)));
    if (hasAuto(tr, 'rev')) {
      if (!this.conv || this.conv.context !== ctx) {
        this.conv = ctx.createConvolver();
        const len = Math.round(SR * 3.2), ir = ctx.createBuffer(2, len, SR);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (SR * 0.7)); }
        this.conv.buffer = ir;
        this.convOut = ctx.createGain(); this.convOut.gain.value = 0.5;
        this.conv.connect(this.convOut).connect(this.out);
      }
      const send = ctx.createGain();
      lp.connect(send).connect(this.conv);
      sched(send.gain, A.rev, 0, (v) => v);
      nodes.push({ stop() { try { send.disconnect(); } catch {} } });
    }
    nodes.push({ stop() { try { lp.disconnect(); vol.disconnect(); } catch {} } });
    chains.set(tr.id, lp);
    return lp;
  }

  // ---------- mesa de mixagem ao vivo (v2.1)
  async loadDesk(ctx) {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return false;
    this.deskMod ||= ctx.audioWorklet.addModule(new URL('./strip-worklet.js', import.meta.url)).then(() => true, (e) => { console.warn('[mesa]', e); this.deskMod = null; return false; });
    return this.deskMod;
  }
  /** Medidor de nível: um AnalyserNode no caminho do som (não muda nada). */
  meter(ctx, id, dest, nodes = null) {
    const an = ctx.createAnalyser(); an.fftSize = id === 'master' ? 4096 : 1024; an.smoothingTimeConstant = 0.75;
    an.connect(dest);
    (this.meters ||= new Map()).set(id, an);
    if (nodes) nodes.push({ stop() { try { an.disconnect(); } catch {} } });
    return an;
  }
  /** Nível atual de um canal: { pk, rms } (0 a 1+). */
  level(id) {
    const an = this.meters?.get(id); if (!an || !this.playing) return { pk: 0, rms: 0 };
    const b = (this.mbuf ||= {})[an.fftSize] ||= new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(b);
    let pk = 0, s = 0; for (let i = 0; i < b.length; i++) { const v = Math.abs(b[i]); if (v > pk) pk = v; s += v * v; }
    return { pk, rms: Math.sqrt(s / b.length), red: this.reds?.get(id)?.red || 0, duck: this.reds?.get(id)?.duck ?? 1 };
  }
  stripNode(ctx, id, cfg, base = 0) {
    const n = new AudioWorkletNode(ctx, 'brisa-strip', { numberOfInputs: 2, numberOfOutputs: 3, outputChannelCount: [2, 2, 2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { cfg, base, lufs: id === 'master' } });
    n.port.onmessage = (e) => { if (e.data.lufs !== undefined) this.lufsNow = e.data.lufs; else (this.reds ||= new Map()).set(id, e.data); };
    return n;
  }
  /** Grupos, envios e master ficam sempre ligados (a cauda atravessa a emenda do loop); os canais são de cada passe. */
  wireDesk(ctx, tl, sess) {
    const D = this.desk = this.deskPlan(tl);
    if (!this.hub || this.hub.ctx !== ctx) {
      const auxNode = (kind, cfg) => new AudioWorkletNode(ctx, 'brisa-aux', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { kind, cfg } });
      const master = this.stripNode(ctx, 'master', D.master);
      this.hub = { ctx, master, rev: auxNode('rev', D.aux.rev), dly: auxNode('dly', D.aux.dly), buses: new Map() };
      this.hub.rev.connect(master, 0, 0); this.hub.dly.connect(master, 0, 0);
      this.hub.mOut = this.meter(ctx, 'master', this.out); master.connect(this.hub.mOut, 0);
    }
    const H = this.hub;
    this.meters.set('master', H.mOut);
    this.syncHub(tl, D);
    sess.desk = true; sess.strips = new Map();
    sess.bus.connect(H.master, 0, 0);
    const base = sess.base;
    for (const x of D.tracks) {
      const inp = ctx.createGain(); sess.chains.set(x.tr.id, inp);
      sess.nodes.push({ stop() { try { inp.disconnect(); } catch {} } });
      if (!x.heard) continue;
      const n = this.stripNode(ctx, x.tr.id, x.cfg, base), g = ctx.createGain(), sr = ctx.createGain(), sd = ctx.createGain();
      inp.connect(n, 0, 0); n.connect(g, 0); n.connect(sr, 1); n.connect(sd, 2);
      const m = this.meter(ctx, x.tr.id, x.bus ? H.buses.get(x.bus).inp : sess.bus, sess.nodes);
      g.connect(m); sr.connect(H.rev); sd.connect(H.dly);
      sess.strips.set(x.tr.id, n);
      sess.nodes.push({ stop() { n.port.postMessage({ end: 1 }); for (const q of [n, g, sr, sd]) { try { q.disconnect(); } catch {} } } });
      (sess.fades ||= []).push(g, sr, sd);
    }
    for (const x of D.tracks) if (x.heard && x.duck && sess.chains.has(x.duck)) sess.chains.get(x.duck).connect(sess.strips.get(x.tr.id), 0, 1);
    sess.sig = deskSig(D);
  }
  syncHub(tl, D) {
    const H = this.hub, ctx = H.ctx;
    H.master.port.postMessage({ cfg: D.master }); H.rev.port.postMessage({ cfg: D.aux.rev }); H.dly.port.postMessage({ cfg: D.aux.dly });
    for (const b of D.buses) {
      let q = H.buses.get(b.id);
      if (!q) {
        const inp = ctx.createGain(), n = this.stripNode(ctx, b.id, b.cfg), mute = ctx.createGain(), m = this.meter(ctx, b.id, mute);
        inp.connect(n, 0, 0); n.connect(m, 0); mute.connect(H.master, 0, 0); n.connect(H.rev, 1); n.connect(H.dly, 2);
        H.buses.set(b.id, (q = { inp, n, mute }));
      } else q.n.port.postMessage({ cfg: b.cfg });
      q.mute.gain.setTargetAtTime(b.mute ? 0 : 1, ctx.currentTime, 0.01);
    }
  }
  /** Mexeu na mesa com o som tocando: atualiza na hora. Devolve false se for preciso recomeçar (rota nova, mudo, solo…). */
  deskUpdate(tl) {
    if (!this.playing) return true;
    const live = (this.sessions || []).filter((s) => s.desk && !s.dead);
    if (!live.length) return !deskOn(tl);
    const D = this.deskPlan(tl), sig = deskSig(D);
    if (live.some((s) => s.sig !== sig)) return false;
    this.desk = D; this.syncHub(tl, D);
    for (const s of live) for (const x of D.tracks) s.strips.get(x.tr.id)?.port.postMessage({ cfg: x.cfg });
    return true;
  }

  /** Liga a saída no limitador, passando pela simulação "ouvir como" (carro, TV…) se houver. */
  wireOut() {
    if (!this.out) return;
    try { this.out.disconnect(); } catch {}
    for (const n of this.monNodes || []) { try { n.disconnect(); } catch {} }
    this.monNodes = this.monitor ? this.monitor(this.out.context, this.out, this.engine.limiter) || [] : (this.out.connect(this.engine.limiter), []);
  }
  /** Simulação de aparelho: fn(ctx, entrada, saída) -> nós criados; null = som direto. */
  setMonitor(fn) { this.monitor = fn; this.wireOut(); }

  position() {
    if (!this.playing) return null;
    const now = this.engine.ctx.currentTime;
    // na emenda do loop: a próxima volta já começou (o relógio troca de base sem esperar o timer)
    if (this.nextBase != null && now >= this.nextAt) return now - this.nextBase;
    return now - this.t0;
  }

  stop() {
    this.playTok = null;
    clearTimeout(this.endT); clearTimeout(this.loopT); clearTimeout(this.passT);
    if (this.engine.ctx) this.retire(this.engine.ctx.currentTime, 0.025); // some em 25 ms (sem estalo)
    this.nextBase = null;
    this.playing = false;
  }
}

/** Ligações da mesa (quem vai para onde): se mudar, é preciso montar os canais de novo. */
const deskSig = (D) => JSON.stringify([D.tracks.map((x) => [x.tr.id, x.heard, x.duck, x.bus]), D.buses.map((b) => b.id)]);

export { defaultMusic };
