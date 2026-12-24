// Brisa Lab Studio — motor de áudio: camadas em loop sincronizadas, timer e mixagem.
import { SR, renderMusic, loopSeconds } from './music.js';
import { filt } from './dsp.js';
import { cached } from './rcache.js';
import { soundById } from './nature.js';
import { natSampleData } from './samples.js';

const Tone = globalThis.Tone;

class WorkerPool {
  constructor(size) {
    // os workers só são criados quando o primeiro som precisa ser gerado (abertura mais rápida)
    this.size = size; this.workers = [];
    this.queue = []; this.busy = new Set(); this.pending = new Map(); this.seq = 0;
  }
  spawn() {
    const w = new Worker(new URL('./nature-worker.js', import.meta.url), { type: 'module' });
    this.workers.push(w);
    [w].forEach((w) => {
      w.onmessage = (e) => {
        const p = this.pending.get(e.data.reqId);
        this.pending.delete(e.data.reqId); this.busy.delete(w);
        if (e.data.ok) p.resolve([e.data.l, e.data.r]); else p.reject(new Error(e.data.error));
        this.next();
      };
      w.onerror = (e) => {
        // o worker caiu: avisa quem esperava (antes ficava "gerando…" para sempre) e abre outro no lugar
        console.error(e); e.preventDefault?.();
        try { w.terminate(); } catch {}
        this.workers = this.workers.filter((x) => x !== w); this.busy.delete(w);
        for (const [id, p] of this.pending) if (p.w === w) { this.pending.delete(id); p.reject(new Error(e.message || 'o gerador de sons parou')); }
        this.next();
      };
    });
    return w;
  }
  async run(job) {
    // sons feitos de gravação real: manda a gravação decodificada junto
    if (job.id && !job.fx && !job.clipfx && !job.smp) {
      const rec = soundById(job.id)?.rec;
      if (rec) job = { ...job, smp: await natSampleData(rec, job.sr || 48000) };
    }
    return new Promise((resolve, reject) => { this.queue.push({ job, resolve, reject }); this.next(); });
  }
  next() {
    if (!this.queue.length) return;
    let free = this.workers.find((w) => !this.busy.has(w));
    if (!free && this.workers.length < this.size) free = this.spawn();
    if (!free) return;
    const { job, resolve, reject } = this.queue.shift();
    const reqId = ++this.seq;
    this.pending.set(reqId, { resolve, reject, w: free });
    this.busy.add(free);
    free.postMessage({ reqId, ...job });
  }
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.cache = new Map(); // chave -> [l, r]
    this.buffers = new Map(); // camada -> { key, buf }
    this.sources = new Map();
    this.gains = new Map();
    this.playing = false;
    this.t0 = 0;
    this.n = SR * 60;
    this.listeners = new Set();
    this.timer = null;
    this.pool = new WorkerPool(Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)));
    this.busy = 0;
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev, data) { for (const fn of this.listeners) fn(ev, data); }

  ensureCtx() {
    if (this.ctx) return this.ctx;
    try { this.ctx = new AudioContext({ sampleRate: SR, latencyHint: 'playback' }); }
    catch { this.ctx = new AudioContext({ latencyHint: 'playback' }); }
    if (Tone) { Tone.setContext(this.ctx); this.toneCtx = Tone.getContext(); }
    this.master = this.ctx.createGain();
    this.fade = this.ctx.createGain();
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3; this.limiter.knee.value = 6; this.limiter.ratio.value = 8;
    this.limiter.attack.value = 0.005; this.limiter.release.value = 0.2;
    this.master.connect(this.fade).connect(this.limiter).connect(this.ctx.destination);
    return this.ctx;
  }

  /** Duração do loop (amostras) a partir do estado. */
  loopSamples(state) {
    if (state.music?.on) return Math.round(loopSeconds(state.music) * SR);
    return Math.round((state.loopSec || 60) * SR);
  }

  stemKey(id, s, n, seed) { return `${id}|${n}|${seed}|${JSON.stringify(s.params || {})}`; }

  musicKey(m) { return `music|${JSON.stringify({ ...m, vol: 0, on: 0 })}`; }

  async getStem(id, s, n, seed) {
    const key = this.stemKey(id, s, n, seed);
    try { return { key, data: await cached(this.cache, key, () => this.pool.run({ id, n, sr: SR, seed, params: s.params || {} })) }; }
    catch (e) { this.cache.delete(key); throw e; }
  }

  async getMusic(m) {
    const key = this.musicKey(m);
    try { const data = await cached(this.cache, key, () => renderMusic(m).then((x) => [x.l, x.r])); (this.ready ||= new Set()).add(key); return { key, data }; }
    catch (e) { this.cache.delete(key); throw e; }
  }

  trimCache(keep) {
    for (const k of this.cache.keys()) if (!keep.has(k)) this.cache.delete(k);
  }

  /** Garante que todas as camadas ativas estão geradas. Retorna lista de camadas. */
  async prepare(state, opt = {}) {
    const n = this.loopSamples(state);
    const jobs = [];
    const seed = state.seed || 1;
    for (const [id, s] of Object.entries(state.stems)) {
      if (!s.on || s.vol <= 0) continue;
      jobs.push(this.getStem(id, s, n, seed).then((r) => ({ layer: id, ...r, vol: s.vol })));
    }
    if (state.music?.on && !opt.skipMusic) jobs.push(this.getMusic(state.music).then((r) => ({ layer: 'music', ...r, vol: state.music.vol })));
    this.busy++; this.emit('busy', this.busy);
    try {
      const layers = await Promise.all(jobs);
      this.n = n;
      this.trimCache(new Set([...layers.map((l) => l.key), ...this.recentKeys(state)]));
      return layers;
    } finally { this.busy--; this.emit('busy', this.busy); }
  }

  recentKeys() { return []; }

  /** Gera (ou lê do cache do aparelho) em segundo plano, para o play ser imediato. */
  warm(state) {
    const n = this.loopSamples(state), seed = state.seed || 1;
    for (const [id, s] of Object.entries(state.stems)) if (s.on && s.vol > 0) this.getStem(id, s, n, seed).catch(() => {});
    if (state.music?.on && Tone) this.getMusic(state.music).catch(() => {});
  }

  toAudioBuffer([l, r]) {
    const ctx = this.ensureCtx();
    const b = ctx.createBuffer(2, l.length, SR);
    b.copyToChannel(l, 0); b.copyToChannel(r, 1);
    return b;
  }

  get L() { return this.n / SR; }

  position() {
    if (!this.playing) return this.pausedAt || 0;
    const L = this.L;
    return (((this.ctx.currentTime - this.t0) % L) + L) % L;
  }

  /** Aplica o estado: gera o que falta e troca as fontes mantendo a sincronia. */
  async apply(state, opt = {}) {
    const token = (this.applyToken = (this.applyToken || 0) + 1);
    const layers = await this.prepare(state, opt);
    if (token !== this.applyToken) return layers;
    const ctx = this.ensureCtx();
    const lengthChanged = this.lastN && this.lastN !== this.n;
    this.lastN = this.n;
    this.master.gain.setTargetAtTime(state.master ?? 0.9, ctx.currentTime, 0.05);
    if (lengthChanged && this.playing) this.t0 = ctx.currentTime + 0.03; // antes de ligar as camadas: todas (e a barra) contam do mesmo ponto
    const wanted = new Set(layers.map((l) => l.layer));
    // remove camadas desligadas
    for (const [layer, src] of this.sources) {
      if (!wanted.has(layer) || lengthChanged) this.stopLayer(layer, src);
    }
    for (const l of layers) {
      let g = this.gains.get(l.layer);
      if (!g) { g = ctx.createGain(); g.gain.value = 0; g.connect(this.master); this.gains.set(l.layer, g); }
      const cur = this.buffers.get(l.layer);
      if (!cur || cur.key !== l.key || !this.sources.has(l.layer)) {
        const buf = this.toAudioBuffer(l.data);
        this.buffers.set(l.layer, { key: l.key, buf });
        if (this.playing) this.startLayer(l.layer, buf, g, l.vol, cur ? true : 'late');
      } else {
        g.gain.setTargetAtTime(l.vol, ctx.currentTime, 0.06);
      }
    }
    this.layers = layers;
    this.emit('applied', layers);
    return layers;
  }

  startLayer(layer, buf, g, vol, crossfade) {
    const ctx = this.ctx;
    const old = this.sources.get(layer);
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const sg = ctx.createGain();
    src.connect(sg).connect(g);
    const now = ctx.currentTime + 0.03;
    const L = buf.length / SR;
    const off = (((now - this.t0) % L) + L) % L;
    src.start(now, off);
    if (crossfade && old) {
      sg.gain.setValueAtTime(0, now); sg.gain.linearRampToValueAtTime(1, now + 0.6);
      old.g.gain.setValueAtTime(1, now); old.g.gain.linearRampToValueAtTime(0, now + 0.6);
      old.src.stop(now + 0.7);
    } else if (old) old.src.stop();
    else if (crossfade === 'late') { sg.gain.setValueAtTime(0, now); sg.gain.linearRampToValueAtTime(1, now + 2.5); } // camada que chegou depois (música)
    g.gain.setTargetAtTime(vol, now, 0.06);
    this.sources.set(layer, { src, g: sg });
  }

  stopLayer(layer, s) {
    try { s.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); s.src.stop(this.ctx.currentTime + 0.5); } catch {}
    this.sources.delete(layer);
  }

  /** A música deste estado já está gerada (memória ou cache do aparelho)? */
  musicReady(state) { return !state.music?.on || !!this.ready?.has(this.musicKey(state.music)); }

  async play(state, fadeIn = 2) {
    const token = (this.playTok = {});
    const ctx = this.ensureCtx();
    await ctx.resume();
    // se a música ainda está sendo gerada, os sons começam já e a música entra suavemente depois
    const late = !this.musicReady(state) && Object.values(state.stems).some((s) => s.on && s.vol > 0);
    await this.apply(state, { skipMusic: late });
    if (this.playTok !== token) return; // parou (ou tocou de novo) enquanto os sons eram gerados
    if (!this.layers) await this.apply(state, { skipMusic: late }); // um ajuste no meio do caminho cancelou o primeiro preparo
    if (this.playTok !== token) return;
    if (late) {
      this.emit('musicLater');
      setTimeout(() => { if (this.playing) this.apply(state).catch((e) => console.warn(e)); }, 0);
    }
    if (this.playing) return;
    this.playing = true; this.pausedAt = (this.pausedAt || 0) % this.L;
    this.t0 = ctx.currentTime + 0.08 - (this.pausedAt || 0);
    this.fade.gain.cancelScheduledValues(ctx.currentTime);
    this.fade.gain.setValueAtTime(0, ctx.currentTime);
    this.fade.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
    for (const l of this.layers || []) if (this.buffers.has(l.layer)) this.startLayer(l.layer, this.buffers.get(l.layer).buf, this.gains.get(l.layer), l.vol, false);
    this.playTok = null;
    this.emit('play');
  }

  /** Está gerando os sons para tocar (▶ já foi apertado, mas ainda não soa). */
  get starting() { return !!this.playTok; }

  stop(fadeOut = 1.2) {
    this.playTok = null; // cancela um ▶ que ainda estava gerando
    if (!this.playing) return;
    const ctx = this.ctx;
    this.pausedAt = this.position();
    this.playing = false;
    this.fade.gain.cancelScheduledValues(ctx.currentTime);
    this.fade.gain.setValueAtTime(this.fade.gain.value, ctx.currentTime);
    this.fade.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeOut);
    for (const [layer, s] of this.sources) { try { s.src.stop(ctx.currentTime + fadeOut + 0.05); } catch {} this.sources.delete(layer); }
    this.clearTimer();
    this.emit('stop');
  }

  /** Timer de sono: diminui o volume no final e para. */
  setTimer(minutes, fadeSec = 30) {
    this.clearTimer();
    if (!minutes) return;
    const end = Date.now() + minutes * 60000;
    this.timer = { end, id: setInterval(() => {
      const left = (end - Date.now()) / 1000;
      this.emit('timer', Math.max(0, left));
      if (left <= fadeSec && this.timer && !this.timer.fading && this.playing) {
        this.timer.fading = true;
        const t = this.ctx.currentTime;
        this.fade.gain.cancelScheduledValues(t);
        this.fade.gain.setValueAtTime(this.fade.gain.value, t);
        this.fade.gain.linearRampToValueAtTime(0, t + Math.max(1, left));
      }
      if (left <= 0) { this.clearTimer(); this.stop(0.2); }
    }, 1000) };
  }

  clearTimer() {
    if (this.timer) clearInterval(this.timer.id);
    this.timer = null; this.emit('timer', 0);
  }

  /**
   * Mistura as camadas num buffer estéreo circular (para WAV, vídeo e análise).
   * musicData opcional substitui a música (variações).
   */
  async mixdown(state, { musicData = null, loudness = -16 } = {}) {
    const layers = await this.prepare(state);
    const n = this.n;
    const l = new Float32Array(n), r = new Float32Array(n);
    for (const lay of layers) {
      const data = lay.layer === 'music' && musicData ? musicData : lay.data;
      const g = lay.vol;
      const [a, b] = data;
      for (let i = 0; i < n; i++) { l[i] += a[i] * g; r[i] += b[i] * g; }
    }
    return [l, r];
  }

  /** Calcula o ganho para atingir a loudness alvo (RMS aproximado), sem passar de -1 dBFS. */
  static loudnessGain(blocks, targetDb = -16) {
    let s = 0, cnt = 0, pk = 0;
    for (const chs of blocks) {
      for (const c of chs) {
        const h = filt(c, 'hp', 80, 0.7, SR); // ponderação simples (ignora sub-grave)
        for (let i = 0; i < c.length; i++) { s += h[i] * h[i]; if (Math.abs(c[i]) > pk) pk = Math.abs(c[i]); }
        cnt += c.length;
      }
    }
    const rmsDb = 10 * Math.log10(s / Math.max(1, cnt) + 1e-12);
    let g = Math.pow(10, (targetDb - rmsDb) / 20);
    if (pk * g > 0.89) g = 0.89 / pk;
    return g;
  }
}

export function applyGain(chs, g) {
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= g;
  return chs;
}

/** Variação da música com mesma tonalidade/tempo e transição suave a partir da anterior. */
export function crossfadeInto(prev, next, sr, seconds = 2) {
  const n = Math.min(Math.round(seconds * sr), next[0].length);
  const out = next.map((c) => c.slice());
  for (let i = 0; i < n; i++) {
    const w = Math.sin((i / n) * Math.PI / 2) ** 2;
    for (let c = 0; c < 2; c++) out[c][i] = prev[c][i] * (1 - w) + next[c][i] * w;
  }
  return out;
}
