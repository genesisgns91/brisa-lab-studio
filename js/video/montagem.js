// Brisa Lab Studio — v2.0: montagem por cenas (edição de vídeo de verdade).
// Cada cena tem duração em segundos e aponta para um trecho da mídia. O vídeo dura a soma das cenas:
// aparar, dividir, mover e apagar "puxam" as cenas seguintes, como nos editores profissionais.
// A sequência antiga (fatias do loop) continua igual em background.js; Montage só muda algo quando bg.mont.on.
//
// Cena: { id, mediaId | null, kind: video|gif|image|cor, name, dur, srcD, sw, sh, som, vstart, vspeed, rev, fz, rep,
//         tr, trd, vol, mute, fi, fo, tom, corA, corB, ak, ...ajustes de imagem (MEDIA_EDIT_KEYS) }
import { Background, BgSeq } from './background.js';
import { animated } from './anima.js';

export const MIN = 0.1; // cena mais curta possível (s)
export const r3 = (v) => Math.round(v * 1000) / 1000;
export const uid = () => Math.random().toString(36).slice(2, 9);
const clone = (x) => JSON.parse(JSON.stringify(x));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ contas (sem tela)
export const total = (clips) => clips.reduce((a, c) => a + Math.max(MIN, c.dur || 0), 0);
/** Começo e fim de cada cena no vídeo. */
export function spans(clips) { let s = 0; return clips.map((c) => { const len = Math.max(MIN, c.dur || 0), g = { c, id: c.id, s, e: s + len, len }; s += len; return g; }); }
/** Cena que está no tempo t: { i, c, u } (u = segundos dentro da cena). */
export function at(clips, t) {
  const g = spans(clips); let i = g.findIndex((x) => t >= x.s && t < x.e);
  if (i < 0) i = t < 0 ? 0 : g.length - 1;
  return i < 0 ? null : { i, c: g[i].c, u: t - g[i].s, s: g[i].s, e: g[i].e, len: g[i].len };
}
const isMotion = (c) => c.kind === 'video' || c.kind === 'gif';
/** Quanto a cena pode durar com a mídia que tem (Infinity para foto, cor, quadro congelado e repetição). */
export function maxDur(c) {
  if (!isMotion(c) || c.fz != null || c.rep || !c.srcD) return Infinity;
  return Math.max(MIN, (c.srcD - (c.vstart || 0)) / (c.vspeed || 1));
}
export function splitClip(clips, t) {
  const h = at(clips, t); if (!h || h.u < MIN || h.len - h.u < MIN) return null;
  const { c, i } = h, u = r3(h.u), b = clone(c), sp = c.vspeed || 1; b.id = uid();
  b.dur = r3(h.len - u);
  if (isMotion(c) && c.fz == null) { if (c.rev) c.vstart = r3((c.vstart || 0) + (h.len - u) * sp); else b.vstart = r3((c.vstart || 0) + u * sp); }
  c.dur = u; b.tr = 'corte'; b.fi = 0; c.fo = 0;
  if (c.ak) { // os quadros-chave ficam na metade a que pertencem, com um ponto exato no corte
    const A = {}, B = {};
    for (const [k, l] of Object.entries(c.ak)) {
      const v = animated({ ak: { [k]: l } }, u)[k];
      A[k] = [...l.filter((p) => p.t < u - 0.01), { t: u, v, e: 'suave' }];
      B[k] = [{ t: 0, v, e: l.filter((p) => p.t <= u).pop()?.e || 'suave' }, ...l.filter((p) => p.t > u + 0.01).map((p) => ({ ...p, t: r3(p.t - u) }))];
    }
    c.ak = A; b.ak = B;
  }
  clips.splice(i + 1, 0, b); return b;
}
/** Puxa a ponta esquerda ('l') ou direita ('r') em d segundos; devolve quanto realmente andou. */
export function trim(c, side, d, from = null) {
  const o = from || c, sp = o.vspeed || 1, bound = isMotion(o) && o.fz == null && !o.rep && o.srcD;
  if (side === 'r') {
    let dur = Math.max(MIN, o.dur + d);
    if (bound) dur = Math.min(dur, o.rev ? o.dur + (o.vstart || 0) / sp : maxDur(o));
    if (o.rev && bound) c.vstart = r3(Math.max(0, (o.vstart || 0) - (dur - o.dur) * sp));
    c.dur = r3(dur); return c.dur - o.dur;
  }
  let dur = Math.max(MIN, o.dur - d);
  if (bound) dur = Math.min(dur, o.rev ? maxDur(o) : o.dur + (o.vstart || 0) / sp);
  if (bound && !o.rev) c.vstart = r3(Math.max(0, (o.vstart || 0) + (o.dur - dur) * sp));
  c.dur = r3(dur); return o.dur - c.dur;
}
/** Muda a velocidade mantendo o mesmo trecho da mídia (a cena fica mais curta ou mais longa). */
export function setSpeed(c, sp) {
  sp = clamp(sp, 0.1, 10); const old = c.vspeed || 1;
  if (isMotion(c) && c.fz == null) c.dur = r3(Math.max(MIN, c.dur * old / sp));
  c.vspeed = Math.round(sp * 100) / 100;
}
/** Congela o quadro do tempo t por `sec` segundos (vira uma cena própria no meio). */
export function freezeAt(clips, t, sec = 2) {
  const h = at(clips, t); if (!h || !isMotion(h.c)) return null;
  const src = srcAt(h.c, h.u), f = clone(h.c);
  Object.assign(f, { id: uid(), fz: r3(src), dur: sec, tr: 'corte', rev: false, vramp: 'nenhuma', fi: 0, fo: 0, name: (h.c.name || 'cena') + ' (congelado)' }); delete f.ak;
  const b = splitClip(clips, t), i = clips.indexOf(h.c);
  clips.splice(b ? i + 1 : h.u < MIN ? i : i + 1, 0, f); return f;
}
const TAU = Math.PI * 2;
/** Rampa de velocidade dentro da cena: x (0..dur) → x deformado, com o mesmo começo e o mesmo fim. */
function ramp(c, x, D) {
  const k = c.vramp; if (!k || k === 'nenhuma' || x <= 0 || x >= D) return x;
  const a = clamp(c.vrampAmt ?? 0.6, 0, 0.92), q = x / D; let w = q;
  if (k === 'lentoMeio') w = q + (a * Math.sin(TAU * q)) / TAU; else if (k === 'rapidoMeio') w = q - (a * Math.sin(TAU * q)) / TAU;
  else if (k === 'acelerar') w = (1 - a) * q + a * q * q; else if (k === 'desacelerar') w = (1 + a) * q - a * q * q;
  else if (k === 'pulsos') w = q + (a * Math.sin(2 * TAU * q)) / (2 * TAU);
  return w * D;
}
/** Tempo da mídia no instante u da cena (u pode passar das pontas nas transições). */
export function srcAt(c, u) {
  if (c.fz != null) return c.fz;
  const sp = c.vspeed || 1, D = c.srcD || 0, D0 = Math.max(MIN, c.dur || 0), x = ramp(c, u, D0), v0 = c.vstart || 0;
  const s = c.rev ? v0 + (D0 - x) * sp : v0 + x * sp;
  if (c.rep && D - v0 > 0.05) return v0 + ((((s - v0) % (D - v0)) + (D - v0)) % (D - v0));
  return clamp(s, 0, Math.max(0, D - 0.02));
}
/** Duração da transição de entrada da cena i (metade para cada lado do corte). */
export function trDur(clips, i) {
  const b = clips[i], a = clips[i - 1]; if (!a || !b || !b.tr || b.tr === 'corte') return 0;
  return Math.min(b.trd ?? 0.8, 0.9 * Math.min(a.dur, b.dur));
}
/**
 * Textos, efeitos e áudios que começam dentro de uma cena andam junto com ela.
 * before = spans() de antes da mudança; scene = state.scene já com as cenas mudadas.
 */
export function follow(before, scene) {
  const now = new Map(spans(scene.bg.clips).map((g) => [g.id, g])), move = [];
  const map = (t) => { const g = before.find((x) => t >= x.s - 1e-6 && t < x.e - 1e-6); if (!g) return null; const n = now.get(g.id); return n ? { g, n, d: n.s - g.s } : null; };
  for (const o of [...(scene.layers || []), ...(scene.fx || []), ...(scene.bg.mont?.aud || [])]) {
    const aud = o.dur != null && o.t != null && o.ref; const t0 = aud ? o.t : o.t0 || 0;
    if (o.solto || (!aud && !(o.t0 > 0) && o.t1 == null)) continue; // vale para o vídeo todo, ou a pessoa soltou
    const m = map(t0); if (!m) continue;
    if (aud) { if (m.d) { o.t = r3(Math.max(0, o.t + m.d)); move.push(o); } continue; }
    const whole = Math.abs(t0 - m.g.s) < 0.06 && o.t1 != null && Math.abs(o.t1 - m.g.e) < 0.06;
    if (!m.d && !(whole && Math.abs(m.n.len - m.g.len) > 1e-6)) continue;
    o.t0 = r3(t0 + m.d); if (o.t1 != null) o.t1 = r3(whole ? m.n.e : o.t1 + m.d);
    for (const k of o.kf || []) k.t = r3(k.t + m.d);
    for (const l of Object.values(o.ak || {})) for (const p of l) p.t = r3(p.t + m.d);
    move.push(o);
  }
  return move.length;
}
/** Encaixa cada corte na batida mais próxima (beats em segundos), sem deixar cena menor que `min`. */
export function snapCuts(clips, beats, min = 0.3) {
  if (!beats.length) return 0; let s = 0, n = 0;
  for (const c of clips.slice(0, -1)) {
    const e = s + c.dur, ok = beats.filter((b) => b - s >= min && b - s <= maxDur(c));
    const b = ok.reduce((m, x) => (Math.abs(x - e) < Math.abs(m - e) ? x : m), ok[0]);
    if (b !== undefined) { if (Math.abs(b - e) > 0.005) n++; c.dur = r3(b - s); }
    s += c.dur;
  }
  return n;
}

// ------------------------------------------------------------------ mídia de uma cena
/** Lê o que é o arquivo sem abrir um tocador de vídeo (dezenas de cenas não podem abrir dezenas de tocadores). */
export async function probe(file) {
  const type = file.type || '', name = file.name || '';
  if (/^video\//.test(type) || /\.(mp4|webm|mov|m4v|mkv)$/i.test(name)) {
    const MB = await import('../../vendor/mediabunny.min.mjs');
    const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
    try {
      const v = await input.getPrimaryVideoTrack(); if (!v) throw new Error('este arquivo não tem imagem');
      const a = await input.getPrimaryAudioTrack().catch(() => null);
      return { kind: 'video', srcD: r3(await input.computeDuration()), sw: v.displayWidth, sh: v.displayHeight, som: !!a };
    } finally { input.dispose?.(); }
  }
  const b = new Background(); await b.load(file);
  const out = b.kind === 'gif' ? { kind: 'gif', srcD: r3(b.D), sw: b.w, sh: b.h, som: false } : { kind: 'image', srcD: 0, sw: b.w, sh: b.h, som: false };
  b.dispose(); return out;
}
/** Cartela de cor (ou degradê) de uma cena sem mídia. */
function colorCard(c, old) {
  const key = (c.corA || '#101828') + (c.corB || c.corA || '#101828'); if (old?.key === key) return old;
  const cv = old || document.createElement('canvas'); cv.width = 960; cv.height = 540; cv.key = key;
  const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 960, 540);
  d.addColorStop(0, c.corA || '#101828'); d.addColorStop(1, c.corB || c.corA || '#101828'); g.fillStyle = d; g.fillRect(0, 0, 960, 540);
  return cv;
}

class SceneSrc extends Background {
  constructor(clip) { super(); this.clip = clip; this.mediaId = clip.mediaId; this.kind = clip.mediaId ? 'none' : 'image'; this.name = clip.name || 'Cena'; }
  /** shared = mídia já aberta da mesma foto/GIF (as cenas dividem a mesma imagem). */
  attach(file, shared) {
    const c = this.clip; this.file = file; this.name = c.name || file?.name || 'Cena';
    this.w = c.sw; this.h = c.sh; this.D = c.srcD || 0;
    if (shared) { this.shared = shared; this.kind = shared.kind; this.img = shared.img; this.frames = shared.frames; this.times = shared.times; this.w = shared.w; this.h = shared.h; this.D = shared.D || 0; } else this.kind = 'video';
  }
  get vo() { const c = this.clip, sp = c.vspeed || 1, s0 = c.fz ?? (c.vstart || 0); return { s0, s1: Math.min(this.D || Infinity, s0 + Math.max(MIN, c.dur) * sp), sp, pp: false }; }
  mapTime(u) {
    const c = this.clip, a = srcAt(c, u); if (c.fz != null || !isMotion(c)) return { a, b: null, w: 1, r: 0 };
    const d = 0.02, r = c.vramp && c.vramp !== 'nenhuma' ? Math.max(0, (srcAt(c, u + d) - srcAt(c, u - d)) / (2 * d)) : c.vspeed || 1;
    return { a, b: null, w: 1, r: c.rev ? 0 : r };
  }
  get awake() { return !!this.video; }
  wake() {
    if (this.video || this.kind !== 'video' || !this.file) return;
    this.url = URL.createObjectURL(this.file);
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = this.url;
    v.addEventListener('loadeddata', () => Background.onFrame?.()); this.video = v; Background.all.add(this);
  }
  sleep() {
    if (!this.video) return; const v = this.video; v.pause(); v.removeAttribute('src'); v.load();
    URL.revokeObjectURL(this.url); this.video = null; this.url = null; Background.all.delete(this);
  }
  /** Imagem e som juntos: corrige aos poucos mudando a velocidade de leve; só pula se escorregar muito. */
  follow(target, playing, rate) {
    const v = this.video; if (!v) return;
    if (!v.__brisaSeek) { v.__brisaSeek = true; v.addEventListener('seeked', () => Background.onFrame?.()); }
    if (!playing || !rate) { this.syncEl(v, target, false); return; }
    if (v.loop) v.loop = false;
    const err = target - v.currentTime;
    if (v.paused) { if (!v.seeking && Math.abs(err) > 0.12) v.currentTime = target; v.play().catch(() => {}); }
    else if (!v.seeking && Math.abs(err) > 0.35 * Math.max(1, rate)) v.currentTime = target + 0.05 * rate;
    const r = clamp(rate * (1 + clamp(err * 0.9, -0.12, 0.12)), 0.0625, 16);
    if (Math.abs(v.playbackRate - r) > 0.01) v.playbackRate = r;
  }
  prime() { this.wake(); if (this.video) { if (!this.video.paused) this.video.pause(); this.syncEl(this.video, srcAt(this.clip, 0), false); } }
  previewLayers(u, len, q) {
    const c = this.clip;
    if (!c.mediaId) return [{ img: (this.img = colorCard(c, this.img)), a: 1 }];
    if (this.kind === 'image') return this.img ? [{ img: this.img, a: 1 }] : [];
    const m = this.mapTime(u);
    if (this.kind === 'gif') return [{ img: this.gifFrameAt(m.a), a: 1 }];
    if (this.kind !== 'video') return [];
    const live = Background.live && !q?.still;
    if (live && c.rev && c.fz == null) { // de trás para a frente: o navegador não toca, usa quadros guardados
      const { s0, s1 } = this.vo; if (this.cache?.key !== s0.toFixed(2) + ':' + s1.toFixed(2)) this.buildCache();
      const f = this.cacheFrame(m.a); if (f) { this.rest(); return [{ img: f, a: 1, st: this.stabAt(m.a) }]; }
    }
    if (!q?.still) { this.wake(); this.follow(m.a, live, m.r); }
    if (this.video?.readyState >= 2) return [{ img: this.video, a: 1, st: this.stabAt(this.video.currentTime) }];
    return this.poster ? [{ img: this.poster, a: 1 }] : [];
  }
  async exportReader(MB, L, frameTimes, size) {
    if (this.kind !== 'video') return { next: async (i) => this.previewLayers(frameTimes[i], L), close() {} };
    if (this.clip.stab) await this.analyzeStab();
    const input = new MB.Input({ source: new MB.BlobSource(this.file), formats: MB.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack(); if (!track) throw new Error('Uma das cenas não tem trilha de vídeo.');
    const w = this.w || track.displayWidth, hh = this.h || track.displayHeight;
    const sc = Math.min(1, (Math.max(size.w, size.h) * 1.25) / Math.min(w, hh));
    const first = (await track.getFirstTimestamp?.()) || 0, src = frameTimes.map((u) => srcAt(this.clip, u)), rev = this.clip.rev && this.clip.fz == null, CH = 12;
    const sink = new MB.CanvasSink(track, { width: Math.max(2, Math.round(w * sc / 2) * 2), height: Math.max(2, Math.round(hh * sc / 2) * 2), fit: 'fill', poolSize: rev ? 0 : 2 });
    const ts = src.map((s) => first + s), one = this.clip.fz != null;
    let it = rev || one ? null : sink.canvasesAtTimestamps(ts), last = null, buf = null, b0 = -1;
    const out = (cv, i) => (cv ? [{ img: cv, a: 1, st: this.stabAt(src[i]) }] : []);
    return {
      next: async (i) => {
        if (one) { last ||= (await sink.getCanvas(ts[0]))?.canvas || null; return out(last, i); }
        if (rev) { // lê blocos para a frente e entrega de trás para a frente (sem voltar ao quadro-chave a cada imagem)
          const k = Math.floor(i / CH) * CH;
          if (k !== b0) { b0 = k; const part = ts.slice(k, k + CH).reverse(); buf = []; for await (const x of sink.canvasesAtTimestamps(part)) buf.push(x?.canvas || buf[buf.length - 1] || last); buf.reverse(); }
          last = buf[i - k] || last; return out(last, i);
        }
        const x = (await it.next()).value; if (x) last = x.canvas; return out(last, i);
      },
      close() { it?.return?.(); input.dispose?.(); },
    };
  }
  dispose() { this.sleep(); if (this.shared) { this.shared = null; this.img = null; this.frames = null; } super.dispose(); }
}

/** Sequência do fundo: igual à BgSeq de sempre, ou a montagem por cenas quando bg.mont.on. */
export class Montage extends BgSeq {
  constructor() { super(); this.pool = new Map(); this.mode = false; }
  get on() { return !!this.base?.().mont?.on; }
  async sync(clips, getFile, base) {
    const on = !!base().mont?.on;
    if (on !== this.mode) { this.dispose(); this.mode = on; }
    if (!on) return super.sync(clips, getFile, base);
    this.clips = clips; this.base = base;
    const keep = new Set(clips.map((c) => c.id)), media = new Set(clips.map((c) => c.mediaId));
    for (const [id, it] of this.items) if (!keep.has(id)) { it.dispose(); this.items.delete(id); }
    const miss = [];
    for (const c of clips) {
      let it = this.items.get(c.id);
      if (it && it.mediaId === (c.mediaId || null)) { it.clip = c; if (it.kind !== 'none' || !c.mediaId) continue; } else { it?.dispose(); it = new SceneSrc(c); it.mediaId = c.mediaId || null; this.items.set(c.id, it); }
      it.name = c.name || it.name;
      if (!c.mediaId) continue;
      try {
        let p = this.pool.get(c.mediaId); // um arquivo aberto por mídia, dividido entre as cenas
        if (!p) { p = (async () => { const f = await getFile(c.mediaId); if (!f) return null; const m = await probe(f); let sh = null; if (m.kind !== 'video') { sh = new Background(); await sh.load(f); } return { f, m, sh }; })(); this.pool.set(c.mediaId, p); }
        const r = await p; if (!r) { this.pool.delete(c.mediaId); miss.push(c.name || 'mídia'); continue; }
        if (this.items.get(c.id) !== it) continue; // mudou enquanto abria
        if (!c.srcD && r.m.srcD || !c.sw || !c.kind) Object.assign(c, r.m);
        it.attach(r.f, r.sh);
      } catch (e) { console.warn('cena', c.name, e); this.pool.delete(c.mediaId); miss.push(c.name || 'mídia'); }
    }
    for (const [id, p] of this.pool) if (!media.has(id)) { this.pool.delete(id); p.then((r) => r?.sh?.dispose()).catch(() => {}); }
    for (const c of this.clips) { const it = this.items.get(c.id); if (it) Object.defineProperty(it, 'opts', { configurable: true, get: () => ({ ...base(), ...it.clip, mont: 1 }) }); }
    this.missing = miss;
  }
  /** O desfazer troca os objetos das cenas: aponta cada mídia para o objeto atual. */
  relink(clips) { this.clips = clips; for (const c of clips) { const it = this.items.get(c.id); if (it) it.clip = c; } }
  segs(L) { return this.on ? spans(this.clips) : super.segs(L); }
  plan(t, L) {
    if (!this.on) return super.plan(t, L);
    const g = spans(this.clips); if (!g.length) return [];
    let i = g.findIndex((x) => t >= x.s && t < x.e); if (i < 0) i = t < 0 ? 0 : g.length - 1;
    const x = g[i], X0 = trDur(this.clips, i), X1 = trDur(this.clips, i + 1);
    if (X0 > 0.01 && t - x.s < X0 / 2) { const p = g[i - 1]; return this.trans(p, t - p.s, x, t - x.s, (t - x.s + X0 / 2) / X0); }
    if (X1 > 0.01 && x.e - t < X1 / 2) { const n = g[i + 1]; return this.trans(x, t - x.s, n, t - n.s, (t - x.e + X1 / 2) / X1); }
    return [{ seg: x, u: Math.min(t - x.s, x.len), a: 1 }];
  }
  layer(it, p, l) { return { img: l.img, a: l.a * p.a, o: p.o, tr: p.tr, st: l.st, u: clamp(p.u, 0, p.seg.len * 0.9999), len: p.seg.len }; }
  previewLayers(t, L, q) {
    if (!this.on) return super.previewLayers(t, L, q);
    const out = [], used = new Set(), g = spans(this.clips);
    for (const p of this.plan(t, L)) {
      const it = this.items.get(p.seg.id ?? p.seg.c.id); if (!it || it.kind === 'none') continue;
      used.add(it); p.o = animated(it.opts, clamp(p.u, 0, p.seg.len));
      for (const l of it.previewLayers(p.u, p.seg.len, q)) if (l?.img) out.push(this.layer(it, p, l));
    }
    if (!q?.still) { // a próxima cena já fica parada no 1º quadro; as distantes fecham o tocador
      const next = g.find((x) => x.s > t && x.s - t < 2.5), nx = next && this.items.get(next.id);
      if (nx && !used.has(nx)) { if (nx.kind === 'video') nx.prime(); used.add(nx); }
      for (const x of g) { const it = this.items.get(x.id); if (!it || used.has(it)) continue; it.rest(); if (it.awake && (x.s - t > 12 || t - x.e > 12)) it.sleep(); }
    }
    return out;
  }
  async exportReader(MB, L, frameTimes, size) {
    if (!this.on) return super.exportReader(MB, L, frameTimes, size);
    const plans = frameTimes.map((t) => this.plan(t, L)), info = new Map();
    plans.forEach((pl, i) => { for (const p of pl) { const id = p.seg.id; let r = info.get(id); if (!r) info.set(id, (r = { local: [], len: p.seg.len, last: i, k: 0, rd: null })); r.local.push(p.u); r.last = i; } });
    return {
      // cada mídia abre só quando a cena chega e fecha quando acaba: poucos decodificadores ao mesmo tempo
      next: async (i) => {
        const out = [];
        for (const p of plans[i]) {
          const it = this.items.get(p.seg.id), R = info.get(p.seg.id); if (!it || it.kind === 'none') continue;
          R.rd ||= await it.exportReader(MB, R.len, R.local, size);
          p.o = animated(it.opts, clamp(p.u, 0, p.seg.len));
          for (const l of await R.rd.next(R.k++)) if (l?.img) out.push(this.layer(it, p, l));
        }
        for (const R of info.values()) if (R.rd && R.last < i - 1) { R.rd.close(); R.rd = null; R.last = Infinity; }
        return out;
      },
      close() { for (const R of info.values()) { R.rd?.close(); R.rd = null; } },
    };
  }
  dispose() { super.dispose(); for (const p of this.pool.values()) p.then((r) => r?.sh?.dispose()).catch(() => {}); this.pool.clear(); }
}
