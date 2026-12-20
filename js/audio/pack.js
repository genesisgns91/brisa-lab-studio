// Compactação do cache de áudio em 16 bits (com escala pelo pico): metade do espaço.
export function pack(x) {
  let pk = 0;
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; }
  const sc = pk > 0 ? pk / 32767 : 1;
  const q = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) q[i] = Math.round(x[i] / sc);
  return { sc, q };
}
export function packPair(l, r) { const L = pack(l); return { l: L, r: !r || l === r ? L : pack(r) }; }
