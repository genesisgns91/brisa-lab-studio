// Worker que gera os sons de natureza (e aplica efeitos de clipe) sem travar a interface.
import { generateSound } from './nature.js';
import { renderEffect } from './effects.js';
import { applyClipFx } from './clipfx.js';
import { applyWarp, findOnsets, findBpm } from './warp.js';

self.onmessage = (e) => {
  const { reqId, id, n, sr, seed, params, fx, smp, clipfx, warp, onsets, l: inL, r: inR } = e.data;
  try {
    if (onsets) { self.postMessage({ reqId, ok: true, l: Float32Array.from(findOnsets(inL, inR, sr, onsets.sens)), r: Float32Array.of(findBpm(inL, inR, sr, onsets.bpm)) }); return; }
    const [l, r] = warp ? applyWarp(inL, inR, warp, sr) : clipfx ? applyClipFx(inL, inR, clipfx, sr)
      : fx ? renderEffect(id, params, seed, sr, smp) : generateSound(id, { n, sr, seed, params, smp });
    self.postMessage({ reqId, ok: true, l, r }, [l.buffer, r.buffer]);
  } catch (err) {
    self.postMessage({ reqId, ok: false, error: String(err && err.message || err) });
  }
};
