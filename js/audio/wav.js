// Codificador WAV (PCM 16 ou 24 bits). Para arquivos longos, repete o mesmo
// bloco de bytes dentro do Blob (sem copiar memória).

function header(dataBytes, sr, ch, bits) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); h.setUint32(4, 36 + dataBytes, true); w(8, 'WAVE');
  w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, ch, true);
  h.setUint32(24, sr, true); h.setUint32(28, sr * ch * bits / 8, true); h.setUint16(32, ch * bits / 8, true);
  h.setUint16(34, bits, true); w(36, 'data'); h.setUint32(40, dataBytes, true);
  return h.buffer;
}

/** Converte canais Float32 em bytes PCM intercalados. */
export function pcmBytes(chs, bits = 24, from = 0, to = chs[0].length, gainFn = null) {
  const ch = chs.length, len = to - from, bps = bits / 8;
  const out = new Uint8Array(len * ch * bps);
  let o = 0;
  for (let i = from; i < to; i++) {
    const g = gainFn ? gainFn(i) : 1;
    for (let c = 0; c < ch; c++) {
      let v = Math.max(-1, Math.min(1, chs[c][i] * g));
      if (bits === 16) {
        const s = Math.round(v * 32767);
        out[o++] = s & 255; out[o++] = (s >> 8) & 255;
      } else {
        const s = Math.round(v * 8388607);
        out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255;
      }
    }
  }
  return out;
}

/**
 * Gera um WAV com `repeats` repetições do loop (com fade opcional no início e no fim).
 * blocks: lista de blocos [[l, r], ...] tocados em sequência, repetida `repeats` vezes.
 */
export function makeWav(blocks, sr, { repeats = 1, bits = 24, fadeIn = 0, fadeOut = 0 } = {}) {
  const parts = [];
  // em pedaços de 30 s: um WAV de 1 hora não precisa de um único bloco de 1 GB na memória
  const CH = sr * 30;
  const chunked = (b, gainFn, start) => { const out = []; for (let s = 0; s < b[0].length; s += CH) out.push(pcmBytes(b, bits, s, Math.min(b[0].length, s + CH), gainFn && ((i) => gainFn(i, start)))); return out; };
  const plain = blocks.map((b) => chunked(b));
  const total = blocks.reduce((s, b) => s + b[0].length, 0) * repeats;
  const bytesPerFrame = blocks[0].length * bits / 8;
  if (total * bytesPerFrame > 4294967000) throw new Error('Arquivo WAV passaria de 4 GB. Diminua a duração.');
  const fi = Math.round(fadeIn * sr), fo = Math.round(fadeOut * sr);
  let pos = 0;
  for (let rep = 0; rep < repeats; rep++) {
    blocks.forEach((b, k) => {
      const len = b[0].length;
      const start = pos, end = pos + len;
      if ((fi && start < fi) || (fo && end > total - fo)) {
        parts.push(...chunked(b, (i, st) => {
          const abs = st + i;
          let g = 1;
          if (abs < fi) g *= Math.sin((abs / fi) * Math.PI / 2) ** 2;
          if (abs > total - fo) g *= Math.sin(((total - abs) / fo) * Math.PI / 2) ** 2;
          return g;
        }, start));
      } else parts.push(...plain[k]);
      pos = end;
    });
  }
  const dataBytes = total * blocks[0].length * bits / 8;
  return new Blob([header(dataBytes, sr, blocks[0].length, bits), ...parts], { type: 'audio/wav' });
}
