// Brisa Lab Studio — acabamento lo-fi das músicas e instrumentos (wow/flutter, saturação, filtro, vinil).
// Fica num módulo sem dependências de Tone.js para poder rodar num worker (v1.82: fora da tela,
// sem travar a interface enquanto a música é gerada).
import { rng, TAU, filt, scale, peak } from './dsp.js';
const SR = 48000;

/** Efeitos lo-fi aplicados de forma circular (wow/flutter, saturação, filtro, vinil). */
export function postFx(chs, m, L) {
  const fx = m.fx;
  const n = chs[0].length;
  const r = rng(m.seed ^ 0x5bd1e995);
  const qL = (f) => Math.max(1, Math.round(f * L)) / L;
  // wow & flutter
  if (fx.lofi > 0.02) {
    const fw = qL(0.55), ff = qL(6.3);
    const dw = fx.lofi * 0.0022 * SR, df = fx.lofi * 0.00025 * SR;
    const base = dw + df + 2;
    for (let c = 0; c < 2; c++) {
      const x = chs[c].slice();
      const y = chs[c];
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const d = base + dw * Math.sin(TAU * fw * t) + df * Math.sin(TAU * ff * t + c);
        let p = i - d; p = ((p % n) + n) % n;
        const i0 = Math.floor(p), fr = p - i0;
        y[i] = x[i0] * (1 - fr) + x[(i0 + 1) % n] * fr;
      }
    }
  }
  // saturação
  const drive = 1 + fx.warmth * 2.5;
  const pk = peak(...chs) || 1;
  if (globalThis.__brisaDbg) { let ss = 0; for (let i = 0; i < n; i++) ss += chs[0][i] * chs[0][i]; globalThis.__brisaDbg.push(Math.sqrt(ss / n)); }
  for (const c of chs) for (let i = 0; i < n; i++) c[i] = Math.tanh((c[i] / pk) * drive * 0.8) / Math.tanh(drive * 0.8);
  // brilho
  const cut = 2200 * Math.pow(9, fx.bright);
  for (let c = 0; c < 2; c++) {
    let y = cut < 18000 ? filt(chs[c], 'lp', cut, 0.6, SR) : chs[c];
    if (fx.lofi > 0.3) y = filt(y, 'hp', 60 + fx.lofi * 80, 0.6, SR);
    chs[c].set(y);
  }
  // redução de bits leve + vinil
  if (fx.lofi > 0.02) {
    const bits = Math.round(16 - fx.lofi * 6);
    const qn = Math.pow(2, bits - 1);
    for (const c of chs) for (let i = 0; i < n; i++) c[i] = Math.round(c[i] * qn) / qn;
    const hiss = 0.004 * fx.lofi;
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { a = a * 0.6 + (r() * 2 - 1) * 0.4; b = b * 0.6 + (r() * 2 - 1) * 0.4; chs[0][i] += a * hiss; chs[1][i] += b * hiss; }
    const clicks = Math.round(L * (3 + fx.lofi * 18));
    for (let k = 0; k < clicks; k++) {
      const pos = Math.floor(r() * n), g = (r() < 0.1 ? 0.12 : 0.04) * fx.lofi * (0.3 + r());
      const len = 6 + Math.floor(r() * 30);
      for (let j = 0; j < len; j++) {
        const v = (r() * 2 - 1) * g * Math.exp(-j / (len / 4));
        chs[0][(pos + j) % n] += v; chs[1][(pos + j) % n] += v * 0.9;
      }
    }
  }
  const p2 = peak(...chs);
  if (p2 > 0) scale(chs, 0.89 / p2);
}

/** Dobra a cauda (o que soa depois do fim) sobre o começo: loop circular exato. Gira `rot` amostras (atraso do Estúdio). */
export function foldLoop(d, n, rot = 0) {
  const out = d.slice(0, n);
  for (let i = n; i < d.length; i++) out[(i - n) % n] += d[i];
  if (!rot) return out;
  const k = rot % n, o = new Float32Array(n); o.set(out.subarray(k)); o.set(out.subarray(0, k), n - k);
  return o;
}
