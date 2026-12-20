// Worker das contas pesadas que antes rodavam na tela (v1.82): acabamento das músicas/instrumentos
// e a compactação em 16 bits do cache. Assim a interface e o som que já está tocando não travam.
import { postFx, foldLoop } from './postfx.js';
import { packPair } from './pack.js';

self.onmessage = (e) => {
  const { id, op } = e.data;
  try {
    if (op === 'finish') {
      const { l, r, n, rot, m, L } = e.data;
      const a = foldLoop(l, n, rot), b = foldLoop(r, n, rot);
      postFx([a, b], m, L);
      self.postMessage({ id, ok: true, out: [a, b] }, [a.buffer, b.buffer]);
    } else if (op === 'pack') {
      const out = packPair(e.data.l, e.data.r);
      self.postMessage({ id, ok: true, out }, out.l === out.r ? [out.l.q.buffer] : [out.l.q.buffer, out.r.q.buffer]);
    } else throw new Error('operação ' + op);
  } catch (err) { self.postMessage({ id, ok: false, error: String(err?.message || err) }); }
};
