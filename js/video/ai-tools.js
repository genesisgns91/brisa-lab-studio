// Brisa Lab Studio — ferramentas de IA que rodam no próprio aparelho (sem conta, sem servidor):
//  • remover o fundo de pessoas sem tela verde (MediaPipe Tasks Vision, Apache 2.0, vendorizado);
//  • legendas automáticas a partir da voz (Transformers.js + Whisper, Apache 2.0 / MIT).
// Tudo é carregado só quando a pessoa usa a função.

const BASE = new URL('../../', import.meta.url).href;

// ------------------------------------------------------------------ remover fundo
let segP = null;
/** Carrega o recortador de pessoas (≈15 MB, uma vez; depois fica no cache do navegador). */
export function loadSegmenter() {
  segP ||= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import(BASE + 'vendor/mediapipe/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(BASE + 'vendor/mediapipe/wasm');
    const make = (delegate) => ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: BASE + 'vendor/mediapipe/selfie_segmenter.tflite', delegate },
      runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false,
    });
    // CPU funciona em qualquer aparelho; o modelo é pequeno (256×256), então é rápido o bastante
    return make('CPU');
  })();
  segP.catch(() => { segP = null; });
  return segP;
}

/**
 * Máscara de "pessoa" (0..1) para uma imagem/quadro. Devolve { w, h, a: Float32Array } ou null.
 * Síncrono depois de carregado (usado no desenho de cada quadro).
 */
export function personMask(seg, src, w, h) {
  const res = seg.segment(src);
  const m = res.confidenceMasks?.[0];
  if (!m) { res.close?.(); return null; }
  const a = m.getAsFloat32Array().slice();
  const out = { w: m.width, h: m.height, a };
  res.close?.();
  return out;
}

// ------------------------------------------------------------------ legendas automáticas
let worker = null, reqId = 0;
const pending = new Map();
function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./asr-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const { id, type } = e.data;
    const p = pending.get(id); if (!p) return;
    if (type === 'progress') p.onProgress?.(e.data);
    else if (type === 'done') { pending.delete(id); p.resolve(e.data.result); }
    else if (type === 'error') { pending.delete(id); p.reject(new Error(e.data.message)); }
  };
  worker.onerror = (e) => { for (const p of pending.values()) p.reject(new Error(e.message || 'falha no reconhecimento de voz')); pending.clear(); worker = null; };
  return worker;
}

/** Modelos (baixados do Hugging Face pelo navegador na 1ª vez, sem conta; depois ficam no cache). */
export const ASR_MODELS = {
  rapido: { name: 'Rápido (bom no celular, ~40 MB)', id: 'Xenova/whisper-tiny' },
  preciso: { name: 'Mais preciso (~80 MB, mais lento)', id: 'Xenova/whisper-base' },
};
export const ASR_LANGS = { portuguese: 'Português', english: 'Inglês', spanish: 'Espanhol', auto: 'Detectar sozinho' };

/** Converte qualquer arquivo de áudio/vídeo em mono 16 kHz (o que o Whisper espera). */
export async function decodeTo16k(file, maxSec = 600) {
  const buf = await file.arrayBuffer();
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  const ac = new AC();
  let dec;
  try { dec = await ac.decodeAudioData(buf); } finally { ac.close?.(); }
  const dur = Math.min(dec.duration, maxSec);
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(dur * 16000)), 16000);
  const s = off.createBufferSource(); s.buffer = dec; s.connect(off.destination); s.start(0, 0, dur);
  const r = await off.startRendering();
  return { pcm: r.getChannelData(0), dur, full: dec.duration };
}

/** Transcreve: devolve [{ t0, t1, text }]. */
export function transcribe(pcm, { model = 'rapido', lang = 'portuguese', onProgress } = {}) {
  const w = getWorker();
  const id = ++reqId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    w.postMessage({ id, pcm, model: (ASR_MODELS[model] || ASR_MODELS.rapido).id, lang, base: BASE }, [pcm.buffer]);
  });
}

/** Junta pedaços muito curtos e quebra os longos, para legendas fáceis de ler (até ~42 letras por linha). */
export function shapeCaptions(chunks, { maxChars = 42, maxDur = 5 } = {}) {
  const out = [];
  for (const c of chunks) {
    const text = String(c.text || '').replace(/\s+/g, ' ').trim();
    if (!text || !(c.t1 > c.t0)) continue;
    const words = text.split(' ');
    // divide em partes de tamanho parecido (cada parte cabe em 2 linhas)
    const n = Math.max(1, Math.ceil(text.length / (maxChars * 2)), Math.ceil((c.t1 - c.t0) / maxDur));
    const target = text.length / n;
    const parts = [];
    let cur = '';
    for (const wd of words) {
      const next = (cur + ' ' + wd).trim();
      if (cur && next.length > target * 1.08 && parts.length < n - 1) { parts.push(cur); cur = wd; } else cur = next;
    }
    if (cur) parts.push(cur);
    const total = parts.reduce((s, p) => s + p.length, 0) || 1;
    let t = c.t0;
    for (const p of parts) {
      const d = (c.t1 - c.t0) * (p.length / total);
      out.push({ t0: t, t1: Math.min(t + Math.max(d, 0.6), t + maxDur * 2), text: wrapLine(p, maxChars) });
      t += d;
    }
  }
  return out;
}
function wrapLine(s, n) {
  if (s.length <= n) return s;
  const mid = s.lastIndexOf(' ', Math.ceil(s.length / 2) + 6);
  const k = mid > 0 ? mid : s.indexOf(' ', Math.floor(s.length / 2));
  return k > 0 ? s.slice(0, k) + '\n' + s.slice(k + 1) : s;
}
