// Brisa Lab Studio — separa as partes de uma música (voz, bateria, baixo, outros)
// com a IA aberta HT-Demucs (Meta, licença MIT) rodando no próprio aparelho via
// ONNX Runtime Web (o mesmo motor do Transformers.js). Roda num worker para a tela
// não travar. O modelo (~172 MB) é baixado uma vez e fica no cache do navegador.
import { CONSTANTS } from '../../vendor/demucs-web/constants.js';
import { prepareModelInput, standaloneMask, standaloneIspec } from '../../vendor/demucs-web/processor.js';

const { TRAINING_SAMPLES: SEG, MODEL_SPEC_BINS: BINS, MODEL_SPEC_FRAMES: FRAMES, TRACKS } = CONSTANTS;
const CACHE = 'brisa-ai-v1';
let ort = null;
let session = null, sessionUrl = '', device = '';
let abortFlag = false;

async function loadOrt(base) {
  if (ort) return ort;
  ort = await import(base + 'vendor/transformers/ort.webgpu.min.mjs');
  ort.env.wasm.wasmPaths = base + 'vendor/transformers/';
  ort.env.wasm.numThreads = 1; // GitHub Pages não libera várias threads; 1 funciona em todo aparelho
  ort.env.logLevel = 'error';
  return ort;
}

/** Baixa o modelo (com progresso) ou pega do cache. Devolve os bytes. */
async function modelBytes(url, post) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  post({ type: 'progress', phase: 'baixando', p: 0 });
  const res = await fetch(url);
  if (!res.ok) throw new Error('Não consegui baixar a IA (' + res.status + ')');
  const total = +res.headers.get('Content-Length') || 0;
  let buf = new Uint8Array(total || 180e6), got = 0;
  const rd = res.body.getReader();
  for (;;) {
    if (abortFlag) { try { rd.cancel(); } catch {} throw new DOMException('Cancelado', 'AbortError'); }
    const { done, value } = await rd.read();
    if (done) break;
    if (got + value.length > buf.length) { const nb = new Uint8Array(Math.max(buf.length * 1.5, got + value.length)); nb.set(buf.subarray(0, got)); buf = nb; }
    buf.set(value, got); got += value.length;
    post({ type: 'progress', phase: 'baixando', p: total ? got / total : 0, mb: (total || got) / 1048576 });
  }
  const bytes = got === buf.length ? buf : buf.slice(0, got);
  buf = null;
  try { await cache.put(url, new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(bytes.length) } })); } catch (e) { console.warn('cache da IA', e); }
  return bytes;
}

async function getSession(url, base, post, forceWasm, backToGpu = false) {
  if (session && sessionUrl === url && (!forceWasm || device === 'wasm') && !(backToGpu && device !== 'webgpu')) return session;
  await loadOrt(base);
  const bytes = await modelBytes(url, post);
  post({ type: 'progress', phase: 'preparando', p: 0 });
  if (session) { try { await session.release(); } catch {} session = null; }
  const tries = !forceWasm && self.navigator?.gpu ? ['webgpu', 'wasm'] : ['wasm'];
  let lastErr = null;
  for (const ep of tries) {
    try {
      session = await ort.InferenceSession.create(bytes, { executionProviders: [ep], graphOptimizationLevel: 'basic' });
      device = ep; sessionUrl = url;
      return session;
    } catch (e) { lastErr = e; console.warn('IA de separação: ' + ep + ' falhou', e); }
  }
  throw lastErr || new Error('Não consegui abrir a IA neste aparelho');
}

/** Roda um trecho de ~7,8 s e devolve as 4 partes (só as pedidas são calculadas). */
async function runSegment(segL, segR, want = TRACKS) {
  const input = prepareModelInput(segL, segR);
  const feeds = {};
  feeds[session.inputNames[0]] = new ort.Tensor('float32', input.waveform, [1, 2, SEG]);
  if (session.inputNames.length > 1) feeds[session.inputNames[1]] = new ort.Tensor('float32', input.magSpec, [1, 4, BINS, FRAMES]);
  const out = await session.run(feeds);
  let timeData = null, timeShape = null, freqData = null;
  for (const name of session.outputNames) {
    const t = out[name];
    if (t.dims.length === 4 && t.dims[2] === 2) { timeData = t.data; timeShape = t.dims; }
    else if (t.dims.length === 5 && t.dims[2] === 4) freqData = t.data;
  }
  if (!timeData) throw new Error('A IA devolveu um formato inesperado');
  const ns = timeShape[3];
  const specs = freqData ? standaloneMask(freqData) : null;
  const res = {};
  for (const k of want) {
    const t = TRACKS.indexOf(k);
    const l = new Float32Array(ns), r = new Float32Array(ns);
    l.set(timeData.subarray((t * 2) * ns, (t * 2 + 1) * ns));
    r.set(timeData.subarray((t * 2 + 1) * ns, (t * 2 + 2) * ns));
    if (specs) {
      const f = standaloneIspec(specs[t], SEG);
      for (let i = 0; i < ns; i++) { l[i] += f.left[i] || 0; r[i] += f.right[i] || 0; }
    }
    res[k] = [l, r];
  }
  for (const name of session.outputNames) out[name].dispose?.();
  return res;
}

/**
 * Confere um trecho: números válidos e as 4 partes somadas ≈ o som original.
 * A placa de vídeo de alguns PCs devolve lixo (NaN, zeros ou ruído) sem dar erro;
 * aí o resultado sai mudo ou estranho. Devolve null se está bom, senão o motivo.
 */
function checkSeg(res, segL, segR, len) {
  let ein = 0, err = 0, peak = 0;
  for (let i = 0; i < len; i += 3) {
    let sl = 0, sr = 0;
    for (const k of TRACKS) {
      const a = res[k][0][i], b = res[k][1][i];
      if (!Number.isFinite(a) || !Number.isFinite(b)) return 'valores inválidos';
      sl += a; sr += b; peak = Math.max(peak, Math.abs(a), Math.abs(b));
    }
    ein += segL[i] * segL[i] + segR[i] * segR[i];
    err += (sl - segL[i]) ** 2 + (sr - segR[i]) ** 2;
  }
  if (peak > 8) return 'volume absurdo';
  if (ein / (len / 3) < 1e-7) return null; // trecho em silêncio: nada a conferir
  const snr = 10 * Math.log10(ein / Math.max(err, 1e-12));
  return snr < 8 ? 'partes não batem com o original (' + snr.toFixed(1) + ' dB)' : null;
}

/**
 * left/right: Float32Array a 44,1 kHz. want: partes pedidas ('vocals', 'drums', 'bass', 'other').
 * join: soma as partes pedidas numa só (ex.: música sem a voz).
 */
/** Parte a parte, quanto as duas versões do mesmo trecho diferem (dB; maior = mais parecidas). */
function sameSplit(a, b, len) {
  let worst = Infinity;
  for (const k of TRACKS) {
    let ref = 0, err = 0;
    for (let c = 0; c < 2; c++) for (let i = 0; i < len; i += 3) { const x = b[k][c][i], y = a[k][c][i]; ref += x * x; err += (y - x) ** 2; }
    if (ref < 1e-6 * (len / 3)) { if (err > 1e-4 * (len / 3)) worst = Math.min(worst, 0); continue; } // parte muda no processador, mas não na placa
    worst = Math.min(worst, 10 * Math.log10(ref / Math.max(err, 1e-12)));
  }
  return worst;
}
// só nos testes: imita a placa de vídeo que joga tudo em "outros" (soma certa, partes erradas)
function sabotage(res) {
  for (const k of ['vocals', 'drums', 'bass']) for (let c = 0; c < 2; c++) { const o = res.other[c], x = res[k][c]; for (let i = 0; i < x.length; i++) { o[i] += x[i]; x[i] = 0; } }
  return res;
}

async function separate({ left, right, want, join, url, base, forceWasm, gpuCheck, preferGpu, testGpuBad }, post) {
  let s = await getSession(url, base, post, !!forceWasm, !!preferGpu && !forceWasm);
  let checkGpu = !!gpuCheck && device === 'webgpu';
  const run = async (a, b) => { const r = await runSegment(a, b); return testGpuBad && device === 'webgpu' ? sabotage(r) : r; };
  const N = left.length;
  const OVER = 0.25;
  const stride = Math.floor(SEG * (1 - OVER));
  const nSeg = Math.max(1, Math.ceil(Math.max(0, N - SEG) / stride) + 1);
  const keys = join ? ['mix'] : want;
  const acc = Object.fromEntries(keys.map((k) => [k, [new Float32Array(N), new Float32Array(N)]]));
  const weights = new Float32Array(N);
  const t0 = performance.now();
  let idx = 0;
  for (let start = 0; start < N && idx < nSeg; start += stride, idx++) {
    if (abortFlag) throw new DOMException('Cancelado', 'AbortError');
    const end = Math.min(start + SEG, N), len = end - start;
    const segL = new Float32Array(SEG), segR = new Float32Array(SEG);
    segL.set(left.subarray(start, end)); segR.set(right.subarray(start, end));
    let res = null, bad = null;
    try { res = await run(segL, segR); bad = checkSeg(res, segL, segR, len); }
    catch (e) { if (device !== 'webgpu') throw e; bad = String(e?.message || e); }
    if (bad && device === 'webgpu') { // placa de vídeo falhou ou deu resultado errado: refaz no processador
      console.warn('IA de separação: placa de vídeo deu problema (' + bad + '); usando o processador');
      post({ type: 'progress', phase: 'preparando', p: 0, note: 'gpu' });
      s = await getSession(url, base, post, true);
      res = await run(segL, segR); bad = checkSeg(res, segL, segR, len);
      if (checkGpu) { checkGpu = false; post({ type: 'gpu', ok: false, why: bad || 'erro' }); }
    }
    if (bad) throw new Error('a IA devolveu um resultado inválido (' + bad + ')');
    // 1ª vez neste aparelho: a placa de vídeo separa igual ao processador? (há placas que somam certo
    // mas põem tudo numa parte só e deixam as outras mudas). Confere num trecho com som.
    if (checkGpu && device === 'webgpu') {
      let e = 0; for (let i = 0; i < len; i += 5) e += segL[i] * segL[i];
      if (e / (len / 5) > 1e-5) {
        checkGpu = false;
        post({ type: 'progress', phase: 'conferindo', p: 0 });
        s = await getSession(url, base, post, true);
        const ref = await run(segL, segR);
        const db = sameSplit(res, ref, len);
        const ok = db >= 15;
        console.info('IA de separação: placa de vídeo × processador = ' + db.toFixed(1) + ' dB');
        post({ type: 'gpu', ok, db });
        res = ref;
        if (ok) s = await getSession(url, base, post, false, true); // volta para a placa de vídeo (mais rápida)
      }
    }
    // janela triangular nas bordas para juntar os trechos sem emenda
    const fadeLen = stride * 0.5;
    for (let i = 0; i < len; i++) {
      const w = Math.min(start === 0 ? 1 : (i + 0.5) / fadeLen, end === N ? 1 : (len - i - 0.5) / fadeLen, 1);
      weights[start + i] += w;
      for (const k of keys) {
        const [al, ar] = acc[k];
        if (join) { let l = 0, r = 0; for (const x of want) { l += res[x][0][i]; r += res[x][1][i]; } al[start + i] += l * w; ar[start + i] += r * w; }
        else { al[start + i] += res[k][0][i] * w; ar[start + i] += res[k][1][i] * w; }
      }
    }
    const el = (performance.now() - t0) / 1000, p = (idx + 1) / nSeg;
    post({ type: 'progress', phase: 'separando', p, eta: el / p - el, device });
  }
  const level = {};
  let ein = 0; for (let i = 0; i < N; i += 4) ein += left[i] * left[i] + right[i] * right[i];
  for (const k of keys) {
    const [al, ar] = acc[k];
    let e = 0;
    for (let i = 0; i < N; i++) { const w = weights[i]; if (w > 0) { al[i] /= w; ar[i] /= w; } if (!(i & 3)) e += al[i] * al[i] + ar[i] * ar[i]; }
    level[k] = ein > 0 ? 10 * Math.log10(Math.max(e, 1e-12) / ein) : 0; // dB em relação ao áudio original
  }
  return { stems: acc, device, level, secs: (performance.now() - t0) / 1000 };
}

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'abort') { abortFlag = true; return; }
  const post = (x) => self.postMessage({ id: m.id, ...x });
  abortFlag = false;
  try {
    const out = await separate(m, post);
    const transfer = [];
    for (const [l, r] of Object.values(out.stems)) transfer.push(l.buffer, r.buffer);
    self.postMessage({ id: m.id, type: 'done', stems: out.stems, device: out.device, level: out.level, secs: out.secs }, transfer);
  } catch (err) {
    post({ type: 'error', message: String(err?.message || err), abort: err?.name === 'AbortError' });
  }
};
