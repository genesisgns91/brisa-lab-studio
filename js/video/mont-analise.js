// Brisa Lab Studio — v2.0: o app "olha e escuta" as mídias: miniaturas e onda na linha do tempo, silêncios,
// trocas de cena, batidas da música e seguir um ponto da imagem. Tudo no aparelho, sem internet.
const lib = () => import('../../vendor/mediabunny.min.mjs');
const wait = () => new Promise((r) => setTimeout(r, 0));
async function open(file) { const MB = await lib(); return { MB, input: new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS }) }; }

// ------------------------------------------------------------------ onda do som (50 pontos por segundo)
export const PPS = 50;
const peakMem = new Map();
export function peaks(id, file) {
  if (!peakMem.has(id)) {
    const e = { v: null, p: null }; peakMem.set(id, e);
    e.p = (async () => {
      const { MB, input } = await open(file);
      try {
        const tr = await input.getPrimaryAudioTrack(); if (!tr || !(await tr.canDecode())) return null;
        const D = Math.min(7200, await input.computeDuration()), out = new Float32Array(Math.ceil(D * PPS) + 1); let k = 0;
        for await (const w of new MB.AudioBufferSink(tr).buffers()) {
          const d = w.buffer.getChannelData(0), sr = w.buffer.sampleRate;
          for (let i = 0; i < d.length; i += 4) { const j = Math.floor((w.timestamp + i / sr) * PPS); if (j >= 0 && j < out.length) { const v = Math.abs(d[i]); if (v > out[j]) out[j] = v; } }
          if (++k % 200 === 0) await wait();
        }
        return out;
      } finally { input.dispose?.(); }
    })().catch((x) => { console.warn('onda', x); return null; }).then((v) => (e.v = v));
  }
  return peakMem.get(id);
}
/** Trechos com fala/som dentro de [a, b]: junta pausas curtas e deixa uma folga antes e depois. */
export function loudParts(pk, a, b, { thr = 0.06, gap = 0.6, pad = 0.12 } = {}) {
  const i0 = Math.floor(a * PPS), i1 = Math.min(pk.length, Math.ceil(b * PPS)); let mx = 0; for (let i = i0; i < i1; i++) mx = Math.max(mx, pk[i]);
  const lim = Math.max(0.004, mx * thr), out = [];
  for (let i = i0; i < i1; i++) { if (pk[i] < lim) continue; const t = i / PPS, l = out[out.length - 1]; if (l && t - l[1] <= gap) l[1] = t + 1 / PPS; else out.push([t, t + 1 / PPS]); }
  const p = out.map(([x, y]) => [Math.max(a, x - pad), Math.min(b, y + pad)]);
  return p.reduce((r, s) => { const l = r[r.length - 1]; if (l && s[0] <= l[1] + 0.02) l[1] = Math.max(l[1], s[1]); else r.push([...s]); return r; }, []).filter(([x, y]) => y - x > 0.15);
}

// ------------------------------------------------------------------ trocas de cena dentro de um vídeo
export async function findCuts(file, a, b, { sens = 0.5, onProgress } = {}) {
  const { MB, input } = await open(file);
  try {
    const tr = await input.getPrimaryVideoTrack(), first = (await tr.getFirstTimestamp?.()) || 0, W = 48, H = 27;
    const sink = new MB.CanvasSink(tr, { width: W, height: H, fit: 'fill', poolSize: 1 }), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    const look = (c) => { g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, W, H).data; const o = new Uint8Array(W * H * 3); for (let i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; } return o; };
    const dif = (x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]); return s / x.length / 255; };
    const step = 1 / 10, ts = []; for (let t = a; t < b; t += step) ts.push(first + t);
    const v = []; let prev = null, k = 0;
    for await (const c of sink.canvasesAtTimestamps(ts)) { if (!c) { v.push(0); continue; } const now = look(c.canvas); v.push(prev ? dif(prev, now) : 0); prev = now; if (++k % 40 === 0) { onProgress?.(k / ts.length); await wait(); } }
    const lim = 0.2 - 0.15 * sens, cuts = [];
    for (let i = 1; i < v.length; i++) {
      const near = (v[i - 1] + (v[i + 1] || 0) + (v[i - 2] || 0) + (v[i + 2] || 0)) / 4;
      if (v[i] < lim || v[i] < near * 2.5) continue; // movimento rápido muda muito em vários quadros seguidos; corte muda num só
      const t = a + i * step; if (cuts.length && t - cuts[cuts.length - 1] < 0.5) continue;
      // acha o quadro exato entre os dois pontos medidos
      const fine = [], ft = []; for (let q = t - step; q <= t + 0.001; q += 1 / 60) ft.push(first + Math.max(0, q));
      for await (const c of sink.canvasesAtTimestamps(ft)) fine.push(c ? look(c.canvas) : fine[fine.length - 1]);
      let bi = 1, bd = -1; for (let q = 1; q < fine.length; q++) { const d = fine[q] && fine[q - 1] ? dif(fine[q - 1], fine[q]) : 0; if (d > bd) { bd = d; bi = q; } }
      cuts.push(Math.round((t - step + bi / 60) * 1000) / 1000);
    }
    return cuts.filter((t) => t > a + 0.2 && t < b - 0.2);
  } finally { input.dispose?.(); }
}

// ------------------------------------------------------------------ batidas da música
/** Tempos das batidas de um som [l, r]: ataques de energia, andamento mais provável e a grade alinhada. */
export function findBeats([l, r], sr, maxSec = 600) {
  const hop = 512, n = Math.min(l.length, maxSec * sr), N = Math.floor(n / hop), e = new Float32Array(N); let lp = 0;
  for (let i = 0; i < N; i++) { let s = 0, b = 0; for (let j = i * hop; j < (i + 1) * hop; j += 2) { const x = l[j] + r[j]; lp += 0.03 * (x - lp); s += x * x; b += lp * lp; } e[i] = Math.log(1 + 40 * Math.sqrt(s / hop)) + 2 * Math.log(1 + 60 * Math.sqrt(b / hop)); }
  const f = new Float32Array(N); for (let i = 1; i < N; i++) f[i] = Math.max(0, e[i] - e[i - 1]);
  const m = f.reduce((a, b) => a + b, 0) / Math.max(1, N); if (m < 1e-4) return { bpm: 0, beats: [] };
  for (let i = 0; i < N; i++) f[i] = Math.max(0, f[i] - m);
  const fr = sr / hop; let best = 0, bpm = 0;
  for (let q = 60; q <= 180; q += 0.25) { const lag = (60 / q) * fr; let s = 0; for (const k of [1, 2, 4]) { const L = lag * k; for (let i = 0; i + L + 1 < N; i++) { const j = Math.floor(i + L), u = i + L - j; s += f[i] * (f[j] * (1 - u) + f[j + 1] * u) / k; } } s *= Math.exp(-0.5 * (Math.log2(q / 100) / 0.9) ** 2); if (s > best) { best = s; bpm = q; } }
  if (!bpm) return { bpm: 0, beats: [] };
  const P = (60 / bpm) * fr; let bp = 0, bs = -1; for (let p = 0; p < P; p += 0.5) { let s = 0; for (let x = p; x < N; x += P) s += Math.max(f[Math.round(x)] || 0, f[Math.round(x) + 1] || 0); if (s > bs) { bs = s; bp = p; } }
  const beats = []; for (let x = bp; x < N; x += P) beats.push(Math.round((x / fr) * 1000) / 1000);
  return { bpm: Math.round(bpm), beats };
}

// ------------------------------------------------------------------ seguir um ponto da imagem
/**
 * Acompanha o pedaço de imagem em volta de (x, y) quadro a quadro. frames: função assíncrona (i) → canvas pequeno.
 * Devolve [{ i, x, y, ok }] em fração da tela. Para quando perde o alvo.
 */
export async function track(frames, n, x, y, { box = 0.09, onProgress } = {}) {
  let c = await frames(0); if (!c) return []; const W = c.width, H = c.height, R = Math.max(5, Math.round(box * Math.min(W, H))), S = Math.max(6, Math.round(R * 1.3));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  const gray = (im) => { g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(W * H); for (let i = 0, j = 0; j < o.length; i += 4, j++) o[j] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return o; };
  const patch = (im, px, py) => { const o = new Float32Array((2 * R + 1) ** 2); let k = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) o[k++] = im[Math.max(0, Math.min(H - 1, py + b)) * W + Math.max(0, Math.min(W - 1, px + a))]; return o; };
  let im = gray(c), px = Math.round(x * W), py = Math.round(y * H), tpl = patch(im, px, py), vx = 0, vy = 0; const out = [{ i: 0, x, y, ok: 1 }];
  let m0 = 0; for (const v of tpl) m0 += v; m0 /= tpl.length; let sd = 0; for (const v of tpl) sd += Math.abs(v - m0); sd /= tpl.length; // contraste do alvo
  for (let i = 1; i < n; i++) {
    c = await frames(i); if (!c) break; im = gray(c); let best = Infinity, bx = px, by = py; const cx = Math.round(px + vx), cy = Math.round(py + vy);
    const score = (qx, qy) => { let s = 0, k = 0; for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2) { const v = im[Math.max(0, Math.min(H - 1, qy + b)) * W + Math.max(0, Math.min(W - 1, qx + a))]; s += Math.abs(v - tpl[(b + R) * (2 * R + 1) + a + R]); k++; } return s / k; };
    for (let dy = -S; dy <= S; dy += 2) for (let dx = -S; dx <= S; dx += 2) { const s = score(cx + dx, cy + dy) + Math.hypot(dx, dy) * 0.03; if (s < best) { best = s; bx = cx + dx; by = cy + dy; } }
    const b2x = bx, b2y = by; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const s = score(b2x + dx, b2y + dy) + 0.0001; if (s < best) { best = s; bx = b2x + dx; by = b2y + dy; } }
    if (best > Math.max(14, sd * 1.1) || bx < 0 || by < 0 || bx >= W || by >= H) break; // perdeu o alvo
    vx = (bx - px) * 0.6; vy = (by - py) * 0.6; px = bx; py = by;
    const np = patch(im, px, py); for (let k = 0; k < tpl.length; k++) tpl[k] = tpl[k] * 0.9 + np[k] * 0.1; // o alvo pode mudar aos poucos
    out.push({ i, x: px / W, y: py / H, ok: 1 - best / 60 });
    if (i % 10 === 0) { onProgress?.(i / n); await wait(); }
  }
  return out;
}

// ------------------------------------------------------------------ miniaturas da linha do tempo
const thumbMem = new Map(), queue = []; let busy = false;
const TH = 54;
/** Miniatura guardada (ou null, e ela entra na fila; onReady avisa quando chegar). */
export function thumb(id, getFile, kind, t, onReady) {
  const s = kind === 'video' ? Math.round(t * 2) / 2 : 0, key = id + '|' + s, e = thumbMem.get(key);
  if (e) { if (e.cv) return e.cv; if (onReady) e.cbs.push(onReady); return null; }
  thumbMem.set(key, { cv: null, cbs: onReady ? [onReady] : [] }); queue.push({ id, getFile, kind, s, key }); pump(); return null;
}
async function pump() {
  if (busy) return; busy = true;
  try {
    while (queue.length) {
      const id = queue[0].id, job = queue.filter((q) => q.id === id).sort((a, b) => a.s - b.s).slice(0, 60); for (const j of job) queue.splice(queue.indexOf(j), 1);
      const put = (j, src, w, h) => { const c = document.createElement('canvas'); c.height = TH; c.width = Math.max(8, Math.round((TH * w) / h)); c.getContext('2d').drawImage(src, 0, 0, c.width, TH); const e = thumbMem.get(j.key); e.cv = c; const cb = e.cbs; e.cbs = []; cb.forEach((f) => f()); };
      try {
        const f = await job[0].getFile(); if (!f) continue;
        if (job[0].kind !== 'video') { const b = await createImageBitmap(f); for (const j of job) put(j, b, b.width, b.height); b.close(); continue; }
        const { MB, input } = await open(f);
        try {
          const tr = await input.getPrimaryVideoTrack(), first = (await tr.getFirstTimestamp?.()) || 0, D = await input.computeDuration(), w = Math.max(8, Math.round((TH * tr.displayWidth) / tr.displayHeight));
          const sink = new MB.CanvasSink(tr, { width: w, height: TH, fit: 'fill', poolSize: 1 }); let i = 0;
          for await (const c of sink.canvasesAtTimestamps(job.map((j) => first + Math.min(j.s, Math.max(0, D - 0.05))))) { const j = job[i++]; if (c) put(j, c.canvas, w, TH); }
        } finally { input.dispose?.(); }
      } catch (e) { console.warn('miniatura', e); }
      await wait();
      if (thumbMem.size > 1500) for (const k of [...thumbMem.keys()].slice(0, 400)) if (thumbMem.get(k).cv) thumbMem.delete(k);
    }
  } finally { busy = false; }
}
