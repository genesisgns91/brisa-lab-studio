// Brisa Lab Studio — v2.0: som da montagem por cenas.
// Uma única "receita" (partes com tempo, volume e fades) toca na prévia e gera o arquivo final, então o que
// se ouve é o que sai. Partes: a música/os sons do projeto (base), o som de cada cena e os áudios do vídeo
// (narração, efeitos, música importada). A base abaixa sozinha enquanto alguém fala.
import { spans, srcAt, trDur, MIN } from './montagem.js';

export const SR = 48000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Trecho [a, b] (segundos) do som de um arquivo de vídeo/áudio, em 48 kHz estéreo. null = arquivo sem som. */
export async function readAudio(file, a, b) {
  const len = Math.max(0.02, b - a);
  let native = null, sr0 = SR;
  try {
    const MB = await import('../../vendor/mediabunny.min.mjs');
    const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
    try {
      const tr = await input.getPrimaryAudioTrack(); if (!tr) return null;
      if (!(await tr.canDecode())) throw new Error('codec de áudio');
      sr0 = tr.sampleRate; const n = Math.ceil(len * sr0); native = [new Float32Array(n), new Float32Array(n)];
      for await (const w of new MB.AudioBufferSink(tr).buffers(Math.max(0, a), b)) {
        const x0 = Math.round((w.timestamp - a) * sr0), ab = w.buffer;
        for (let c = 0; c < 2; c++) {
          const d = ab.getChannelData(Math.min(c, ab.numberOfChannels - 1)), from = Math.max(0, -x0), to = Math.min(d.length, n - x0);
          if (to > from) native[c].set(d.subarray(from, to), x0 + from);
        }
      }
    } finally { input.dispose?.(); }
  } catch (e) { // formato que o leitor não conhece: o próprio navegador abre o arquivo inteiro
    let ab; try { ab = await new OfflineAudioContext(2, 1, SR).decodeAudioData(await file.arrayBuffer()); } catch { return null; }
    const x0 = Math.round(a * ab.sampleRate), n = Math.ceil(len * ab.sampleRate); sr0 = ab.sampleRate;
    native = [0, 1].map((c) => { const o = new Float32Array(n), d = ab.getChannelData(Math.min(c, ab.numberOfChannels - 1)); o.set(d.subarray(x0, Math.min(d.length, x0 + n))); return o; });
  }
  if (sr0 === SR) return native;
  const oc = new OfflineAudioContext(2, Math.ceil(len * SR), SR), bf = new AudioBuffer({ length: native[0].length, numberOfChannels: 2, sampleRate: sr0 });
  bf.copyToChannel(native[0], 0); bf.copyToChannel(native[1], 1);
  const s = oc.createBufferSource(); s.buffer = bf; s.connect(oc.destination); s.start();
  const out = await oc.startRendering(); return [out.getChannelData(0), out.getChannelData(1)];
}

/** Acelera ou desacelera sem mudar o tom da voz (WSOLA): pedaços de 50 ms encaixados onde a onda combina. */
export function stretch([l, r], rate, nOut) {
  const N = 2400, H = N / 2, S = 480, out = [new Float32Array(nOut + N), new Float32Array(nOut + N)];
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const n = l.length, mono = (i) => (i >= 0 && i < n ? l[i] + r[i] : 0);
  let prev = 0;
  for (let k = 0, o = 0; o < nOut; k++, o += H) {
    let p = Math.round(k * H * rate);
    if (k) { // procura o encaixe com a continuação natural do pedaço anterior
      const want = prev + H; let best = -Infinity, bp = p;
      for (let d = -S; d <= S; d += 8) { let c = 0, e = 1e-6; for (let i = 0; i < H; i += 8) { const x = mono(p + d + i), y = mono(want + i); c += x * y; e += x * x; } const q = c / Math.sqrt(e); if (q > best) { best = q; bp = p + d; } }
      p = bp;
    }
    for (let i = 0; i < N; i++) { const j = p + i; if (j < 0 || j >= n) continue; const w = k === 0 && i < H ? 1 : win[i]; out[0][o + i] += l[j] * w; out[1][o + i] += r[j] * w; }
    prev = p;
  }
  return out.map((x) => x.subarray(0, nOut));
}

const cache = new Map(); let bytes = 0; const LIMIT = 200e6;
async function cached(key, make) {
  if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v.p; }
  const e = { p: make(), n: 0 }; cache.set(key, e);
  try { const v = await e.p; e.n = v ? v[0].length * 8 : 0; bytes += e.n; } catch (x) { cache.delete(key); throw x; }
  for (const [k, v] of cache) { if (bytes <= LIMIT) break; if (k === key) continue; bytes -= v.n; cache.delete(k); }
  return e.p;
}
/** Som de uma cena já com corte, velocidade, reverso e as sobras h0/h1 usadas nas transições. */
export function sceneSound(c, file, h0, h1) {
  if (!c.som || c.fz != null || c.mute || !(c.vol ?? 1)) return Promise.resolve(null);
  const keys = [c.mediaId, c.vstart || 0, c.dur, c.vspeed || 1, c.rev ? 1 : 0, c.rep ? 1 : 0, c.vramp || '', c.vrampAmt || 0, c.tom !== false ? 1 : 0, h0.toFixed(3), h1.toFixed(3)];
  return cached(keys.join('|'), async () => {
    const sp = c.vspeed || 1, n = Math.round((c.dur + h0 + h1) * SR), plain = !c.rev && !c.rep && (!c.vramp || c.vramp === 'nenhuma');
    if (plain) {
      const a = (c.vstart || 0) - h0 * sp, src = await readAudio(file, a, a + (c.dur + h0 + h1) * sp); if (!src) return null;
      if (Math.abs(sp - 1) < 0.005) return src.map((x) => x.subarray(0, n));
      if (c.tom !== false && sp >= 0.4 && sp <= 3) return stretch(src, sp, n);
      return src.map((x) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const f = i * sp, j = f | 0, k = f - j; o[i] = (x[j] || 0) * (1 - k) + (x[j + 1] || 0) * k; } return o; });
    }
    let lo = Infinity, hi = 0; for (let i = 0; i <= 200; i++) { const s = srcAt(c, -h0 + ((c.dur + h0 + h1) * i) / 200); lo = Math.min(lo, s); hi = Math.max(hi, s); }
    if (c.rep) { lo = c.vstart || 0; hi = c.srcD; }
    const src = await readAudio(file, lo, hi + 0.1); if (!src) return null;
    const o = [new Float32Array(n), new Float32Array(n)], ST = 240;
    for (let i = 0; i < n; i += ST) { // a posição na mídia é calculada a cada 5 ms e interpolada no meio
      const s0 = srcAt(c, i / SR - h0), s1 = srcAt(c, (i + ST) / SR - h0), d = Math.abs(s1 - s0) > 0.5 ? 0 : (s1 - s0) / ST;
      for (let j = 0; j < ST && i + j < n; j++) { const f = Math.max(0, (s0 + d * j - lo) * SR), q = f | 0, k = f - q; o[0][i + j] = (src[0][q] || 0) * (1 - k) + (src[0][q + 1] || 0) * k; o[1][i + j] = (src[1][q] || 0) * (1 - k) + (src[1][q + 1] || 0) * k; }
    }
    return o;
  });
}
export function audSound(a, file) { return a.mute ? Promise.resolve(null) : cached(['aud', a.ref, a.off || 0, a.dur].join('|'), () => readAudio(file, a.off || 0, (a.off || 0) + a.dur)); }

/** Partes de som das cenas e dos áudios: [{ t, d, data, env: [[tempo, volume]…] }] com tempos absolutos do vídeo. */
export async function parts(clips, mont, files) {
  const g = spans(clips), S = g.length ? g[g.length - 1].e : 0, out = [];
  await Promise.all(g.map(async (x, i) => {
    const c = x.c; if (!c.som || !c.mediaId) return;
    const X0 = trDur(clips, i), X1 = trDur(clips, i + 1), sp = c.vspeed || 1;
    const f = await files.media(c.mediaId); if (!f) return;
    const data = await sceneSound(c, f, X0 / 2, X1 / 2).catch((e) => { console.warn('som da cena', c.name, e); return null; }); if (!data) return;
    const v = c.vol ?? 1, a = x.s - X0 / 2, b = x.e + X1 / 2, fi = Math.max(0.006, c.fi || 0, X0), fo = Math.max(0.006, c.fo || 0, X1);
    out.push({ k: 'cena', id: c.id, t: a, d: b - a, data, env: envelope(a, b, v, fi, fo), sp });
  }));
  await Promise.all((mont.aud || []).map(async (a) => {
    if (a.mute || a.t >= S) return; const f = await files.audio(a.ref); if (!f) return;
    const data = await audSound(a, f).catch(() => null); if (!data) return;
    out.push({ k: 'aud', id: a.id, t: a.t, d: a.dur, data, env: envelope(a.t, a.t + a.dur, a.vol ?? 1, Math.max(0.006, a.fi || 0), Math.max(0.006, a.fo || 0)) });
  }));
  return out.sort((a, b) => a.t - b.t);
}
function envelope(a, b, v, fi, fo) { const k = Math.min(1, (b - a) / (fi + fo)); fi *= k; fo *= k; return [[a, 0], [a + fi, v], [Math.max(a + fi, b - fo), v], [b, 0]]; }

/** Volume da base ao longo do vídeo: volume geral, entrada, saída e a abaixada enquanto alguém fala. */
export function baseEnv(clips, mont, S) {
  const v = mont.baseVol ?? 0.6, amt = clamp(mont.duck ?? 0.7, 0, 1), low = v * (1 - amt), talk = [];
  if (amt > 0.01) {
    spans(clips).forEach((x) => { if (x.c.fala && x.c.som && !x.c.mute && (x.c.vol ?? 1) > 0.02) talk.push([x.s, x.e]); });
    for (const a of mont.aud || []) if (a.fala && !a.mute) talk.push([a.t, a.t + a.dur]);
  }
  talk.sort((a, b) => a[0] - b[0]); const seg = [];
  for (const [a, b] of talk) { const l = seg[seg.length - 1]; if (l && a - l[1] < 1.2) l[1] = Math.max(l[1], b); else seg.push([a, b]); }
  const env = [[0, v]];
  for (const [a, b] of seg) { env.push([Math.max(0, a - 0.35), v], [Math.max(0.001, a), low], [b, low], [b + 0.6, v]); }
  env.push([Math.max(S, 0.01), v]);
  const fi = mont.baseFi || 0, fo = mont.baseFo ?? 1.5, f = (t) => Math.min(1, fi > 0 ? t / fi : 1) * Math.min(1, fo > 0 ? Math.max(0, S - t) / fo : 1);
  const pts = [...env.map((p) => p[0]), fi, S - fo, S].filter((t) => t >= 0 && t <= S).sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > 1e-4);
  return pts.map((t) => [t, envAt(env, t) * f(t)]);
}
export function envAt(env, t) {
  if (t <= env[0][0]) return env[0][1]; const z = env[env.length - 1]; if (t >= z[0]) return z[1];
  let i = 0; while (env[i + 1][0] <= t) i++;
  const [a, x] = env[i], [b, y] = env[i + 1]; return b - a < 1e-6 ? y : x + ((y - x) * (t - a)) / (b - a);
}
const BUFS = new WeakMap(); // o mesmo som não vira um buffer novo a cada play
const toBuf = (d) => { if (BUFS.has(d)) return BUFS.get(d); const b = new AudioBuffer({ length: Math.max(1, d[0].length), numberOfChannels: 2, sampleRate: SR }); b.copyToChannel(d[0], 0); b.copyToChannel(d[1], 1); BUFS.set(d, b); return b; };

/** Liga uma parte num contexto de áudio (ao vivo ou para arquivo). from = ponto do vídeo; when = hora do contexto. */
export function connect(ctx, dest, p, from, when) {
  const end = p.t + p.d; if (end <= from + 0.01) return null;
  const s = ctx.createBufferSource(); s.buffer = p.buf ||= toBuf(p.data); if (p.loop) s.loop = true;
  const g = ctx.createGain(), t0 = Math.max(from, p.t), at = (t) => when + (t - from);
  g.gain.setValueAtTime(envAt(p.env, t0), Math.max(0, at(t0)));
  for (const [t, v] of p.env) if (t > t0 + 1e-4) g.gain.linearRampToValueAtTime(v, at(t));
  s.connect(g); g.connect(dest);
  const off = t0 - p.t; s.start(Math.max(0, at(t0)), p.loop ? off % s.buffer.duration : Math.min(off, s.buffer.duration));
  s.stop(at(end) + 0.02); return { s, g };
}
/** Som completo do vídeo, para exportar e para os efeitos reagirem: [esquerda, direita]. */
export async function render(list, S, sr = SR) {
  const oc = new OfflineAudioContext(2, Math.max(1, Math.round(S * sr)), sr);
  for (const p of list) connect(oc, oc.destination, p, 0, 0);
  const o = await oc.startRendering(); return [o.getChannelData(0), o.getChannelData(1)];
}

/** Tocador da prévia da montagem. */
export class MontPlayer {
  constructor(getCtx) { this.getCtx = getCtx; this.playing = false; this.nodes = []; this.run = 0; }
  async play(list, S, from, onEnd) {
    this.stop(); const run = ++this.run, ctx = this.getCtx(); await ctx.resume(); if (run !== this.run) return;
    if (!this.out || this.out.context !== ctx) { const c = ctx.createDynamicsCompressor(); c.threshold.value = -3; c.knee.value = 3; c.ratio.value = 12; c.attack.value = 0.003; c.release.value = 0.2; c.connect(ctx.destination); this.out = c; }
    this.ctx = ctx; this.S = S; this.from = from; this.t0 = ctx.currentTime + 0.08; this.playing = true;
    for (const p of list) this.add(p, true);
    clearInterval(this.iv); this.iv = setInterval(() => { if (this.playing && this.position() >= S - 0.01) { this.stop(); onEnd?.(); } }, 60);
  }
  /** Entra com uma parte que ficou pronta depois (a música do projeto pode demorar na 1ª vez). */
  add(p, start = false) {
    if (!this.playing) return; const from = start ? this.from : Math.max(this.from, this.raw() + 0.06);
    const n = connect(this.ctx, this.out, p, from, this.t0 + (from - this.from)); if (n) this.nodes.push(n);
  }
  raw() { return this.from + (this.ctx.currentTime - this.t0); }
  position() { if (!this.playing) return null; const lat = Math.min(0.25, this.ctx.outputLatency || this.ctx.baseLatency || 0); return clamp(this.raw() - lat, this.from, this.S); }
  stop() {
    this.run++; this.playing = false; clearInterval(this.iv);
    for (const { s, g } of this.nodes) { try { const t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.012); s.stop(t + 0.08); } catch {} }
    this.nodes = [];
  }
}
export { MIN };
