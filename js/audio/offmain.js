// Brisa Lab Studio — manda contas pesadas para um worker (v1.82). Se o navegador não deixar
// criar o worker, faz aqui mesmo (mais lento, mas funciona igual).
import { postFx, foldLoop } from './postfx.js';
import { packPair } from './pack.js';

let w = null, broken = false, seq = 0;
const pend = new Map();
function worker() {
  if (w || broken) return w;
  try {
    w = new Worker(new URL('./dsp-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id); e.data.ok ? p.res(e.data.out) : p.rej(new Error(e.data.error)); };
    w.onerror = (e) => { console.warn('[worker de áudio]', e.message || e); broken = true; w = null; for (const p of pend.values()) p.retry(); pend.clear(); };
  } catch { broken = true; w = null; }
  return w;
}
function run(msg, transfer, local) {
  const wk = worker();
  if (!wk) return Promise.resolve().then(local);
  return new Promise((res, rej) => {
    const id = ++seq;
    pend.set(id, { res, rej, retry: () => Promise.resolve().then(local).then(res, rej) });
    try { wk.postMessage({ ...msg, id }, transfer); } catch (e) { pend.delete(id); Promise.resolve().then(local).then(res, rej); }
  });
}

/** Dobra a cauda sobre o começo, gira `rot` amostras e aplica o acabamento lo-fi. `l`/`r` são cópias (vão para o worker). */
export function finishLoop(l, r, n, m, L, rot = 0) {
  const mm = { seed: m.seed, fx: { ...m.fx } };
  // sem worker: as cópias ainda estão aqui
  // (copiadas, não transferidas: se o worker cair no meio, dá para refazer em vez de sair um áudio vazio)
  return run({ op: 'finish', l, r, n, rot, m: mm, L }, [], () => {
    const a = foldLoop(l, n, rot), b = foldLoop(r, n, rot); postFx([a, b], mm, L); return [a, b];
  });
}
/** Compacta em 16 bits para o cache (cópias vão para o worker; o áudio original continua tocando). */
export function packOff(l, r) {
  const a = l.slice(), b = l === r ? a : r.slice();
  // se o worker cair, as cópias foram com ele: compacta o original
  return run({ op: 'pack', l: a, r: b }, a === b ? [a.buffer] : [a.buffer, b.buffer], () => packPair(l, r));
}
