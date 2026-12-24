// Mesa de mixagem ao vivo (v2.1): roda strip.js na linha de áudio do navegador.
import { Strip, AuxReverb, AuxDelay, KMeter } from './strip.js';

const B = 128;
/** Um canal: entrada 0 = som, entrada 1 = faixa que comanda o "duck"; saídas: canal, envio reverb, envio eco. */
class StripNode extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions || {};
    this.base = p.base || 0; this.s = new Strip(sampleRate, p.cfg); this.dead = false; this.k = 0; this.red = 0; this.dk = 1;
    this.key = [new Float32Array(B), new Float32Array(B)]; this.km = p.lufs ? new KMeter(sampleRate) : null;
    this.port.onmessage = (e) => { if (e.data.cfg) this.s.set(e.data.cfg); if (e.data.base !== undefined) this.base = e.data.base; if (e.data.end) this.dead = true; };
  }
  process(ins, outs) {
    if (this.dead) return false;
    const [o, rv, dl] = outs, i0 = ins[0], n = o[0].length;
    if (i0.length) { o[0].set(i0[0]); o[1].set(i0[1] || i0[0]); } // sem entrada: as saídas já vêm zeradas
    let key = null;
    const kk = ins[1];
    if (kk && kk.length) { this.key[0] = kk[0]; this.key[1] = kk[1] || kk[0]; key = this.key; } else if (this.s.f.duck.src) key = StripNode.zero;
    this.s.process(o[0], o[1], n, currentTime - this.base, key, rv?.[0], rv?.[1], dl?.[0], dl?.[1]);
    if (this.s.red > this.red) this.red = this.s.red;
    if (this.s.duckG < this.dk) this.dk = this.s.duckG;
    if (this.km) { this.km.add(o[0], o[1], n); if (this.km.ready) this.port.postMessage({ lufs: this.km.take() }); }
    if (++this.k >= 12) { if (this.red > 0.05 || this.dk < 0.99 || this.was) { this.port.postMessage({ red: this.red, duck: this.dk }); this.was = this.red > 0.05 || this.dk < 0.99; } this.k = 0; this.red = 0; this.dk = 1; }
    return true;
  }
}
StripNode.zero = [new Float32Array(B), new Float32Array(B)];

/** Reverb e eco da mesa. */
class AuxNode extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions;
    this.x = p.kind === 'rev' ? new AuxReverb(sampleRate, p.cfg) : new AuxDelay(sampleRate, p.cfg);
    this.z = new Float32Array(B);
    this.port.onmessage = (e) => { if (e.data.cfg) this.x.set(e.data.cfg); if (e.data.end) this.dead = true; };
  }
  process([i], [o]) { if (this.dead) return false; this.x.process(i[0] || this.z, i[1] || i[0] || this.z, o[0], o[1], o[0].length); return true; }
}

/** Gravação em PCM (sem compressão), com o instante exato de cada pedaço. */
class RecNode extends AudioWorkletProcessor {
  constructor() { super(); this.on = true; this.b = []; this.n = 0; this.t = 0; this.port.onmessage = () => { this.flush(); this.on = false; this.port.postMessage({ end: true }); }; }
  flush() { if (!this.n) return; const l = new Float32Array(this.n); let o = 0; for (const x of this.b) { l.set(x, o); o += x.length; } this.port.postMessage({ t: this.t, l }, [l.buffer]); this.b = []; this.n = 0; }
  process([i]) {
    if (!this.on) return false;
    if (!this.n) this.t = currentTime;
    const len = i[0]?.length || B, m = new Float32Array(len);
    for (const c of i) for (let k = 0; k < len; k++) m[k] += c[k] / i.length;
    this.b.push(m); this.n += len;
    if (this.n >= 4096) this.flush();
    return true;
  }
}
registerProcessor('brisa-strip', StripNode);
registerProcessor('brisa-aux', AuxNode);
registerProcessor('brisa-rec', RecNode);
