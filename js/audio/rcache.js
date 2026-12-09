// Cache persistente de áudio já gerado (IndexedDB). Um som, música ou instrumento que já foi
// gerado uma vez abre na hora nas próximas vezes, mesmo depois de fechar o app.
// Guardado em 16 bits (com escala pelo pico) para ocupar metade do espaço.
import { db } from '../db.js';

const MAX_ITEMS = 60;
const MAX_BYTES = 400 * 1024 * 1024;
const VER = 'r1|'; // mude se o algoritmo de síntese mudar (invalida o cache antigo)

function hash(str) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822507); }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + str.length.toString(36);
}

function pack(x) {
  let pk = 0;
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; }
  const sc = pk > 0 ? pk / 32767 : 1;
  const q = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) q[i] = Math.round(x[i] / sc);
  return { sc, q };
}
function unpack({ sc, q }) {
  const x = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) x[i] = q[i] * sc;
  return x;
}

let idx = null; // { id: { t, b } }
async function index() {
  if (!idx) idx = (await db.get('kv', 'renderIdx').catch(() => null)) || {};
  return idx;
}

export async function rcGet(key) {
  try {
    const k = VER + key, id = hash(k);
    const v = await db.get('render', id);
    if (!v || v.k !== k) return null;
    const ix = await index(); if (ix[id]) { ix[id].t = Date.now(); saveIdx(); }
    return [unpack(v.l), unpack(v.r)];
  } catch { return null; }
}

let saveT = null;
function saveIdx() { clearTimeout(saveT); saveT = setTimeout(() => db.set('kv', 'renderIdx', idx).catch(() => {}), 1500); }

const idle = (fn) => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 200));

/** Guarda em segundo plano (não atrasa o play). */
export function rcPut(key, [l, r]) {
  idle(async () => {
    try {
      const k = VER + key, id = hash(k);
      const L = pack(l), R = l === r ? L : pack(r);
      await db.set('render', id, { k, l: L, r: R });
      const ix = await index();
      ix[id] = { t: Date.now(), b: l.length * 4 };
      const ids = Object.keys(ix).sort((a, b) => ix[a].t - ix[b].t);
      let total = ids.reduce((s, i) => s + ix[i].b, 0);
      while (ids.length > MAX_ITEMS || total > MAX_BYTES) { const old = ids.shift(); total -= ix[old].b; delete ix[old]; db.del('render', old).catch(() => {}); }
      saveIdx();
    } catch (e) { console.warn('cache de áudio:', e); }
  });
}

/** Busca na memória → no disco → gera. `mem` é um Map de Promises. */
export function cached(mem, key, make) {
  if (!mem.has(key)) {
    const p = (async () => {
      const hit = await rcGet(key);
      if (hit) return hit;
      const out = await make();
      rcPut(key, out);
      return out;
    })();
    mem.set(key, p);
    p.catch(() => mem.delete(key));
  }
  return mem.get(key);
}
