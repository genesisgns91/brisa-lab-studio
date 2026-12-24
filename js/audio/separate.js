// Brisa Lab Studio — "Separar partes": tira voz, bateria, baixo e outros
// instrumentos de um áudio com a IA aberta HT-Demucs, no próprio aparelho.
// Grátis, sem conta; precisa de internet só na 1ª vez (baixa o modelo).
import { makeWav } from './wav.js';

export const SEP_SR = 44100; // a IA trabalha em 44,1 kHz estéreo
export const SEP_MODEL_URL = 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/92e33df61cfc9eb820272aaa62d2ef6dcf4d950d/htdemucs_embedded.onnx';
export const SEP_MODEL_MB = 180;
export const SEP_MAX_SECS = 600; // 10 min: acima disso falta memória no celular
const CACHE = 'brisa-ai-v1';

/** As partes, na ordem em que aparecem para a pessoa. */
export const STEMS = [
  { id: 'vocals', name: 'Voz', icon: '🎤', hint: 'canto, fala, coral' },
  { id: 'drums', name: 'Bateria', icon: '🥁', hint: 'batidas e percussão' },
  { id: 'bass', name: 'Baixo', icon: '🎸', hint: 'graves da música' },
  { id: 'other', name: 'Outros instrumentos', icon: '🎹', hint: 'piano, guitarra, cordas, pads, natureza…' },
];
export const stemInfo = (id) => STEMS.find((s) => s.id === id);

const modelUrl = () => globalThis.__sepModelUrl || SEP_MODEL_URL;

export async function modelCached() {
  try { return !!(await (await caches.open(CACHE)).match(modelUrl())); } catch { return false; }
}
export async function deleteModel() {
  try { return await (await caches.open(CACHE)).delete(modelUrl()); } catch { return false; }
}

/** Nome curto do que sobra quando se junta partes (ex.: "sem voz"). */
export function joinLabel(want) {
  const off = STEMS.filter((s) => !want.includes(s.id));
  if (off.length === 1) return 'sem ' + off[0].name.toLowerCase();
  if (want.length === 1) return 'só ' + stemInfo(want[0]).name.toLowerCase();
  return want.map((w) => stemInfo(w).name.toLowerCase()).join(' + ');
}

/** Decodifica o áudio em 44,1 kHz estéreo (mono vira os dois lados iguais). */
export async function decode44(blob) {
  const ctx = new OfflineAudioContext(2, 1, SEP_SR);
  const ab = await ctx.decodeAudioData(await blob.arrayBuffer());
  const l = new Float32Array(ab.getChannelData(0));
  const r = ab.numberOfChannels > 1 ? new Float32Array(ab.getChannelData(1)) : new Float32Array(l);
  return { left: l, right: r, duration: ab.duration };
}

// Resultado do teste "placa de vídeo × processador" neste aparelho (feito na 1ª separação).
const GPU_KEY = 'brisa-sep-gpu';
export function gpuVerdict() { try { return localStorage.getItem(GPU_KEY) || ''; } catch { return ''; } }
function setGpuVerdict(v) { try { if (v) localStorage.setItem(GPU_KEY, v); else localStorage.removeItem(GPU_KEY); } catch {} }
export const resetGpuVerdict = () => setGpuVerdict('');

let worker = null, jobId = 0, idleTimer = 0;
function getWorker() {
  clearTimeout(idleTimer);
  if (!worker) worker = new Worker(new URL('./separate-worker.js', import.meta.url), { type: 'module' });
  return worker;
}
// sem uso por 2 min: fecha o worker e libera a memória da IA
function idle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { worker?.terminate(); worker = null; }, 120000); }

/**
 * Separa um áudio. Devolve { stems: { vocals: [l, r], ... } | { mix: [l, r] }, sr, device, secs }.
 * opts: want (lista de partes), join (soma as partes pedidas numa só), onProgress, signal.
 */
export async function separateAudio(blob, opts = {}) {
  const want = opts.want || STEMS.map((s) => s.id);
  if (!want.length) throw new Error('Escolha pelo menos uma parte');
  (opts.onProgress || (() => {}))({ phase: 'lendo', p: 0 });
  const { left, right, duration } = await decode44(blob);
  if (duration > SEP_MAX_SECS + 1) throw new Error(`Use áudios de até ${SEP_MAX_SECS / 60} minutos (divida o bloco antes)`);
  try {
    return await runJob(left, right, duration, { ...opts, want });
  } catch (e) {
    if (e?.name === 'AbortError' || opts.signal?.aborted) throw e;
    // a placa de vídeo/memória falhou de um jeito que o worker não pegou: começa de novo, só no processador
    console.warn('IA de separação: tentando de novo no processador', e);
    worker?.terminate(); worker = null;
    const again = await decode44(blob); // o áudio anterior foi entregue ao worker que caiu
    return await runJob(again.left, again.right, duration, { ...opts, want, forceWasm: true });
  }
}

function runJob(left, right, duration, { want, join = false, onProgress = () => {}, signal, forceWasm = false, engine = 'auto' }) {
  if (signal?.aborted) return Promise.reject(new DOMException('Cancelado', 'AbortError')); // cancelou enquanto o áudio era lido
  const w = getWorker(), id = ++jobId;
  const v = gpuVerdict();
  forceWasm = forceWasm || engine === 'cpu' || v === 'bad';
  const gpuCheck = !forceWasm && !v, preferGpu = !forceWasm && v === 'ok';
  const base = new URL('../../', import.meta.url).href;
  return new Promise((resolve, reject) => {
    const onAbort = () => { w.postMessage({ type: 'abort' }); };
    signal?.addEventListener('abort', onAbort, { once: true });
    const done = () => { w.removeEventListener('message', on); w.removeEventListener('error', onErr); signal?.removeEventListener('abort', onAbort); idle(); };
    const on = (e) => {
      const m = e.data; if (m.id !== id) return;
      if (m.type === 'progress') onProgress(m);
      else if (m.type === 'gpu') { setGpuVerdict(m.ok ? 'ok' : 'bad'); onProgress({ phase: 'gpu', ok: m.ok }); }
      else if (m.type === 'done') { done(); resolve({ stems: m.stems, sr: SEP_SR, device: m.device, level: m.level || {}, secs: m.secs, duration }); }
      else if (m.type === 'error') { done(); reject(m.abort ? new DOMException('Cancelado', 'AbortError') : new Error(m.message)); }
    };
    const onErr = (e) => { done(); worker?.terminate(); worker = null; reject(new Error(e.message || 'A IA parou (memória do aparelho?)')); };
    w.addEventListener('message', on); w.addEventListener('error', onErr);
    w.postMessage({ id, left, right, want, join, url: modelUrl(), base, forceWasm, gpuCheck, preferGpu, testGpuBad: !!globalThis.__sepTestGpuBad }, [left.buffer, right.buffer]);
  });
}

/** Parte separada → arquivo WAV 16 bits (sem perdas, alinhado amostra por amostra com o original). */
export function stemWav([l, r]) {
  return makeWav([[l, r]], SEP_SR, { bits: 16 });
}
