// Brisa Lab Studio — linha do tempo: blocos de sons/músicas em faixas, com repetições.
import { SR, renderMusic, loopSeconds, defaultMusic, STYLES } from './music.js';
import { soundById, defaultParams } from './nature.js';
import { renderInst, instLoopSeconds, THEMES } from './instruments.js';
import { effectById, effectLen, defaultFxParams } from './effects.js';
import { biquadCoefs, reverb as dspReverb } from './dsp.js';
import { sampleFxData } from './samples.js';
import { cached } from './rcache.js';
import { db } from '../db.js';

// ---------- automação por faixa (volume, filtro, reverb)
export const AUTO_PARAMS = {
  vol: { name: 'Volume', def: 1, color: '#8fd3c7' },
  lp: { name: 'Filtro (abafar)', def: 1, color: '#b7a6ff' },
  rev: { name: 'Reverb', def: 0, color: '#ffcf8a' },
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
  return { id: newId(), kind: 'inst', inst: JSON.parse(JSON.stringify(cfg)), track, start, reps: 4, vol: 0.7, fadeIn: 0.5, fadeOut: 1.5 };
}
export function newAudioClip(item, id, track, start) {
  return { id: newId(), kind: 'audio', ref: id, name: item.name, len: item.duration, track, start, reps: 1, vol: 0.9, fadeIn: 0.2, fadeOut: 0.5 };
}
/** Decodifica um áudio salvo (gravação ou arquivo importado) em 48 kHz estéreo. */
const audioCache = new Map();
export async function decodeStored(id) {
  if (audioCache.has(id)) return audioCache.get(id);
  const p = (async () => {
    const it = await db.get('audio', id);
    if (!it) throw new Error('Áudio não encontrado (foi apagado?)');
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

export function newFxClip(fxId, track, start) {
  const params = defaultFxParams();
  return { id: newId(), kind: 'efeito', ref: fxId, params, every: Math.ceil(effectLen(fxId, params)), track, start, reps: 1, vol: 0.8, fadeIn: 0, fadeOut: 0, seed: Math.floor(Math.random() * 1e6) };
}

export function clipName(c) {
  if (c.kind === 'audio') return '🎙️ ' + (c.name || 'Áudio');
  if (c.kind === 'inst') return (THEMES[c.inst.theme]?.icon || '🎵') + ' ' + (c.inst.name || 'Instrumento');
  if (c.kind === 'efeito') return (effectById(c.ref)?.icon || '✨') + ' ' + (effectById(c.ref)?.name || c.ref);
  if (c.kind === 'som') return (soundById(c.ref)?.icon || '') + ' ' + (soundById(c.ref)?.name || c.ref);
  if (c.kind === 'musica') return '🎹 ' + (STYLES[c.music.style]?.name || 'Música');
  return '🎚️ ' + (c.name || 'Mixer');
}

/** Duração de uma repetição do bloco (segundos). */
export function unitLen(c) {
  if (c.kind === 'musica') return loopSeconds(c.music);
  if (c.kind === 'mix' && c.music) return loopSeconds(c.music);
  if (c.kind === 'inst') return instLoopSeconds(c.inst);
  if (c.kind === 'audio') return Math.round((c.every && c.every > c.len ? c.every : c.len) * SR) / SR;
  if (c.kind === 'efeito') return Math.round(Math.max(c.every || 0, Math.ceil(effectLen(c.ref, c.params))) * SR) / SR;
  return Math.round(c.loopSec * SR) / SR;
}
export const clipEnd = (c) => c.start + unitLen(c) * c.reps;
export const totalLen = (tl) => tl.clips.reduce((m, c) => Math.max(m, clipEnd(c)), 0);

export class Timeline {
  constructor(engine) {
    this.engine = engine;
    this.cache = new Map();
    this.nodes = [];
    this.playing = false;
  }

  key(c) {
    if (c.kind === 'som') return `som|${c.ref}|${c.loopSec}|${c.seed}|${JSON.stringify(c.params)}`;
    if (c.kind === 'musica') return `mus|${JSON.stringify({ ...c.music, vol: 0 })}`;
    if (c.kind === 'inst') return `inst|${JSON.stringify(c.inst)}`;
    if (c.kind === 'audio') return `aud|${c.ref}|${unitLen(c)}`;
    if (c.kind === 'efeito') return `fx|${c.ref}|${c.seed}|${unitLen(c)}|${JSON.stringify(c.params)}`;
    return `mix|${c.loopSec}|${c.seed}|${JSON.stringify(c.stems)}|${JSON.stringify(c.music && { ...c.music, vol: 0 })}`;
  }

  async data(c) {
    const k = this.key(c);
    if (c.kind === 'audio') { // já está salvo no aparelho; só decodifica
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
    if (c.kind === 'musica') { const m = await renderMusic(c.music); return [m.l, m.r]; }
    if (c.kind === 'inst') return renderInst(c.inst);
    if (c.kind === 'audio') {
      const [a, b] = await decodeStored(c.ref);
      const n = Math.round(unitLen(c) * SR);
      if (n === a.length) return [a, b];
      const l = new Float32Array(n), r = new Float32Array(n);
      l.set(a.subarray(0, n)); r.set(b.subarray(0, n));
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
    if (c.music) jobs.push(renderMusic(c.music).then((m) => ({ vol: c.music.vol, d: [m.l, m.r] })));
    const parts = await Promise.all(jobs);
    const l = new Float32Array(n), r = new Float32Array(n);
    for (const { vol, d } of parts) for (let i = 0; i < n; i++) { l[i] += d[0][i] * vol; r[i] += d[1][i] * vol; }
    return [l, r];
  }

  /** Gera tudo o que a linha do tempo precisa (mostra progresso). */
  async prepare(tl, onStep) {
    let k = 0;
    const res = new Map();
    for (const c of tl.clips) {
      onStep?.(++k, tl.clips.length, c);
      res.set(c.id, await this.data(c));
    }
    // limpa cache de blocos que não existem mais
    const keys = new Set(tl.clips.map((c) => this.key(c)));
    for (const key of this.cache.keys()) if (!keys.has(key)) this.cache.delete(key);
    return res;
  }

  gainAt(c, tl, t) {
    // envelope do bloco no tempo t relativo ao início do bloco
    const dur = unitLen(c) * c.reps;
    let g = c.vol * (tl.tracks.find((x) => x.id === c.track)?.vol ?? 1);
    if (c.fadeIn > 0 && t < c.fadeIn) g *= Math.sin((t / c.fadeIn) * Math.PI / 2) ** 2;
    if (c.fadeOut > 0 && t > dur - c.fadeOut) g *= Math.sin(Math.max(0, (dur - t) / c.fadeOut) * Math.PI / 2) ** 2;
    return g;
  }

  /** Mixa a linha do tempo inteira num buffer estéreo. */
  async mixdown(tl, onStep) {
    const datas = await this.prepare(tl, onStep);
    const T = totalLen(tl);
    const N = Math.max(1, Math.round(T * SR));
    const l = new Float32Array(N), r = new Float32Array(N);
    for (const tr of tl.tracks) {
      if (tr.mute) continue;
      const auto = trackHasAuto(tr);
      const tl_ = auto ? new Float32Array(N) : l, tr_ = auto ? new Float32Array(N) : r;
      for (const c of tl.clips) {
        if (c.track !== tr.id) continue;
        const [a, b] = datas.get(c.id);
        const u = a.length, s0 = Math.round(c.start * SR), len = u * c.reps;
        let g = 0;
        for (let i = 0; i < len; i++) {
          const j = s0 + i; if (j >= N) break;
          if ((i & 63) === 0) g = this.gainAt(c, tl, i / SR);
          tl_[j] += a[i % u] * g; tr_[j] += b[i % u] * g;
        }
      }
      if (auto) this.applyAuto(tr, tl_, tr_, l, r);
    }
    return [l, r];
  }

  /** Aplica a automação de uma faixa e soma no mix. */
  applyAuto(tr, a, b, outL, outR) {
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
      outL[i] += (a[i] + (wetL ? wetL[i] * 0.6 : 0)) * g;
      outR[i] += (b[i] + (wetR ? wetR[i] * 0.6 : 0)) * g;
    }
  }

  // -------- reprodução ao vivo
  async play(tl, from = 0, onEnd) {
    this.stop();
    const ctx = this.engine.ensureCtx();
    await ctx.resume();
    const datas = await this.prepare(tl);
    if (!this.out) { this.out = ctx.createGain(); this.out.connect(this.engine.limiter); }
    this.out.gain.value = this.engine.master.gain.value || 0.85;
    const T = totalLen(tl);
    if (T <= 0) return;
    const t0 = ctx.currentTime + 0.08;
    this.t0 = t0 - from; this.T = T; this.playing = true;
    this.chains = new Map();
    for (const c of tl.clips) {
      const tr = tl.tracks.find((x) => x.id === c.track);
      if (!tr || tr.mute) continue;
      const end = clipEnd(c);
      if (end <= from) continue;
      const [a, b] = datas.get(c.id);
      const buf = ctx.createBuffer(2, a.length, SR);
      buf.copyToChannel(a, 0); buf.copyToChannel(b, 1);
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const g = ctx.createGain();
      src.connect(g).connect(this.trackIn(tr, ctx, from, t0));
      const u = unitLen(c), dur = u * c.reps;
      const startAt = Math.max(from, c.start);
      const when = t0 + (startAt - from);
      const off = (startAt - c.start) % u;
      // envelope
      g.gain.setValueAtTime(this.gainAt(c, tl, startAt - c.start), when);
      for (let k = 0; k <= 24; k++) {
        const rel = (k / 24) * c.fadeIn;
        if (c.fadeIn > 0 && c.start + rel > startAt) g.gain.linearRampToValueAtTime(this.gainAt(c, tl, rel), t0 + (c.start + rel - from));
      }
      const foStart = dur - c.fadeOut;
      if (c.fadeOut > 0) {
        if (c.start + foStart > startAt) g.gain.setValueAtTime(this.gainAt(c, tl, foStart), t0 + (c.start + foStart - from));
        for (let k = 1; k <= 24; k++) {
          const rel = foStart + (k / 24) * c.fadeOut;
          if (c.start + rel > startAt) g.gain.linearRampToValueAtTime(this.gainAt(c, tl, Math.min(rel, dur - 1e-4)), t0 + (c.start + rel - from));
        }
      }
      src.start(when, off);
      src.stop(t0 + (end - from));
      this.nodes.push(src);
    }
    clearTimeout(this.endT);
    this.endT = setTimeout(() => { this.playing = false; this.nodes = []; onEnd?.(); }, (T - from) * 1000 + 150);
  }

  /** Toca um bloco sozinho para ouvir antes de usar (prévia). */
  async audition(c, maxSec = 14) {
    this.stopAudition();
    const ctx = this.engine.ensureCtx();
    await ctx.resume();
    const token = (this.audTok = {});
    const [a, b] = await this.data(c);
    if (this.audTok !== token) return;
    const buf = ctx.createBuffer(2, a.length, SR);
    buf.copyToChannel(a, 0); buf.copyToChannel(b, 1);
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = c.kind !== 'efeito';
    const g = ctx.createGain(); g.gain.value = 0.8;
    src.connect(g).connect(this.engine.limiter);
    const now = ctx.currentTime + 0.03, dur = Math.min(maxSec, c.kind === 'efeito' ? a.length / SR : Math.max(a.length / SR, 8));
    g.gain.setValueAtTime(0.8, now + Math.max(0, dur - 0.6)); g.gain.linearRampToValueAtTime(0, now + dur);
    src.start(now); src.stop(now + dur);
    this.aud = src;
    return new Promise((res) => { src.onended = () => { if (this.aud === src) this.aud = null; res(); }; });
  }
  stopAudition() { this.audTok = null; try { this.aud?.stop(); } catch {} this.aud = null; }

  /** Entrada da faixa com a automação agendada (volume, filtro, reverb). */
  trackIn(tr, ctx, from, t0) {
    if (this.chains.has(tr.id)) return this.chains.get(tr.id);
    if (!trackHasAuto(tr)) { this.chains.set(tr.id, this.out); return this.out; }
    const A = tr.auto || {};
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.707;
    const vol = ctx.createGain();
    lp.connect(vol).connect(this.out);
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
      this.nodes.push({ stop() { try { send.disconnect(); } catch {} } });
    }
    this.nodes.push({ stop() { try { lp.disconnect(); vol.disconnect(); } catch {} } });
    this.chains.set(tr.id, lp);
    return lp;
  }

  position() {
    if (!this.playing) return null;
    return this.engine.ctx.currentTime - this.t0;
  }

  stop() {
    clearTimeout(this.endT);
    for (const n of this.nodes) { try { n.stop(); } catch {} }
    this.nodes = [];
    this.playing = false;
  }
}

export { defaultMusic };
