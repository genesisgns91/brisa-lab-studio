// Brisa Lab Studio — reconhecimento de voz (Whisper via Transformers.js) num worker,
// para a tela não travar enquanto transcreve. Roda no próprio aparelho.
let lib = null;
const pipes = new Map();

async function getPipe(model, base, post) {
  if (!lib) {
    lib = await import(base + 'vendor/transformers/transformers.min.js');
    const { env } = lib;
    env.allowLocalModels = false; // modelos vêm do Hugging Face (grátis, sem conta) e ficam no cache do navegador
    env.useBrowserCache = true;
    env.backends.onnx.wasm.wasmPaths = base + 'vendor/transformers/';
    env.backends.onnx.wasm.numThreads = 1; // GitHub Pages não libera várias threads; 1 funciona em todo aparelho
  }
  if (!pipes.has(model)) {
    const files = new Map();
    const p = lib.pipeline('automatic-speech-recognition', model, {
      dtype: 'q8', device: 'wasm',
      progress_callback: (e) => {
        if (e.status === 'progress' && e.file) { files.set(e.file, [e.loaded || 0, e.total || 0]); let l = 0, t = 0; for (const [a, b] of files.values()) { l += a; t += b; } post({ type: 'progress', phase: 'baixando', p: t ? l / t : 0, mb: t / 1048576 }); }
      },
    });
    pipes.set(model, p);
    p.catch(() => pipes.delete(model));
  }
  return pipes.get(model);
}

self.onmessage = async (e) => {
  const { id, pcm, model, lang, base } = e.data;
  const post = (m) => self.postMessage({ id, ...m });
  try {
    const asr = await getPipe(model, base, post);
    post({ type: 'progress', phase: 'ouvindo', p: 0 });
    const opts = { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5, task: 'transcribe' };
    if (lang && lang !== 'auto') opts.language = lang;
    const out = await asr(pcm, opts);
    const chunks = (out.chunks || [{ timestamp: [0, pcm.length / 16000], text: out.text }])
      .map((c) => ({ t0: c.timestamp?.[0] ?? 0, t1: c.timestamp?.[1] ?? (c.timestamp?.[0] ?? 0) + 3, text: c.text }));
    post({ type: 'done', result: chunks });
  } catch (err) {
    post({ type: 'error', message: String(err?.message || err) });
  }
};
