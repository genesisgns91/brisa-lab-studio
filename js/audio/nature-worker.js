// Worker que gera os sons de natureza sem travar a interface.
import { generateSound } from './nature.js';
import { renderEffect } from './effects.js';

self.onmessage = (e) => {
  const { reqId, id, n, sr, seed, params, fx, smp } = e.data;
  try {
    const [l, r] = fx ? renderEffect(id, params, seed, sr, smp) : generateSound(id, { n, sr, seed, params });
    self.postMessage({ reqId, ok: true, l, r }, [l.buffer, r.buffer]);
  } catch (err) {
    self.postMessage({ reqId, ok: false, error: String(err && err.message || err) });
  }
};
