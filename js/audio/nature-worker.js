// Worker que gera os sons de natureza (e aplica efeitos de clipe) sem travar a interface.
import { generateSound } from './nature.js';
import { renderEffect } from './effects.js';
import { applyClipFx } from './clipfx.js';

self.onmessage = (e) => {
  const { reqId, id, n, sr, seed, params, fx, smp, clipfx, l: inL, r: inR } = e.data;
  try {
    const [l, r] = clipfx ? applyClipFx(inL, inR, clipfx, sr)
      : fx ? renderEffect(id, params, seed, sr, smp) : generateSound(id, { n, sr, seed, params, smp });
    self.postMessage({ reqId, ok: true, l, r }, [l.buffer, r.buffer]);
  } catch (err) {
    self.postMessage({ reqId, ok: false, error: String(err && err.message || err) });
  }
};
