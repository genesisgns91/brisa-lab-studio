// Brisa Lab Studio — articulações por nota (v1.24): vibrato, bend, cair, trinado e glissando,
// mais entrada/saída suave (fade) por nota. Funciona com todos os instrumentos:
//  • instrumentos com gravação real: a afinação de cada nota é automatizada na própria amostra;
//  • instrumentos sintetizados: trinado e glissando viram notas rápidas (como no piano/harpa) e
//    vibrato, bend, cair e fades usam uma linha de atraso modulada + volume no canal (soa melhor
//    em notas que não se sobrepõem).

export const ARTS = {
  vib: { icon: '〰️', name: 'Vibrato', dica: 'a nota balança de leve, como numa voz ou violino' },
  bend: { icon: '↗️', name: 'Bend', dica: 'a nota entra deslizando de baixo para cima' },
  trill: { icon: '🔁', name: 'Trinado', dica: 'alterna bem rápido com a nota de cima' },
  gliss: { icon: '🌊', name: 'Glissando', dica: 'desliza até a nota seguinte' },
  fall: { icon: '↘️', name: 'Cair', dica: 'a nota desce no final, como um suspiro' },
};
export const FADES = [[0, 'Nenhuma'], [0.25, 'Curta'], [0.6, 'Longa']];
export const LAG = 0.05; // atraso fixo da linha de modulação (compensado ao tocar e ao renderizar)
const MAXD = 0.25;

/** Liga cada nota ao seu "vizinho de cima" (trinado) e ao destino do glissando (próxima nota). */
export function resolveArts(notes, key = 0, scale = null) {
  const inScale = (n) => !scale || scale.includes((((n - key) % 12) + 12) % 12);
  const upper = (n) => { for (let k = 1; k <= 3; k++) if (inScale(n + k)) return n + k; return n + 2; };
  const sorted = [...notes].filter((x) => x.n != null).sort((a, b) => a.s - b.s || a.n - b.n);
  return (nt) => {
    if (!nt.a) return null;
    const out = { a: nt.a, fi: nt.fi || 0, fo: nt.fo || 0 };
    if (nt.a === 'trill') out.up = upper(nt.n);
    if (nt.a === 'gliss') {
      const nx = sorted.find((x) => x.s > nt.s && x !== nt);
      out.gt = nt.gt ?? (nx ? nx.n : nt.n + 5);
    }
    return out;
  };
}
export const hasArt = (nt) => !!(nt.a || nt.fi || nt.fo);

/** Curva de afinação (em semitons) ao longo da nota, para a articulação pedida. */
export function pitchCurve(art, n, d) {
  const N = Math.max(8, Math.min(256, Math.round(d * 60)));
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1), tt = x * d;
    let p = 0;
    if (art.a === 'vib') p = 0.32 * Math.min(1, x / 0.3) * Math.sin(2 * Math.PI * 5.4 * tt);
    else if (art.a === 'bend') { const T = Math.min(0.28, d * 0.45); p = tt < T ? -2 * Math.pow(1 - tt / T, 2) : 0; }
    else if (art.a === 'fall') { const T = Math.min(0.5, d * 0.4); const st = d - T; p = tt > st ? -3 * Math.pow((tt - st) / T, 2) : 0; }
    else if (art.a === 'gliss') { const a = 0.25, b = 0.95; p = x <= a ? 0 : x >= b ? art.gt - n : (art.gt - n) * (x - a) / (b - a); }
    else if (art.a === 'trill') { const step = 0.07; p = Math.floor(tt / step) % 2 ? art.up - n : 0; }
    out[i] = p;
  }
  return out;
}

/** Automatiza a velocidade de uma amostra (afinação real da gravação). */
export function automateRate(param, rate, art, n, t, d) {
  if (!art?.a || d <= 0.02) return;
  if (art.a === 'trill') {
    const step = 0.07; const hi = rate * Math.pow(2, (art.up - n) / 12);
    for (let k = 0, tt = t; tt < t + d; k++, tt += step) param.setValueAtTime(k % 2 ? hi : rate, tt);
    param.setValueAtTime(rate, t + d);
    return;
  }
  const c = pitchCurve(art, n, d);
  const curve = Float32Array.from(c, (p) => rate * Math.pow(2, p / 12));
  param.setValueAtTime(curve[0], t);
  param.setValueCurveAtTime(curve, t + 0.001, d);
}
/** Entrada/saída suave de uma voz (ganho). */
export function automateGain(param, gain, art, t, d) {
  if (!art) return;
  if (art.fi) { param.setValueAtTime(0.0001, t); param.linearRampToValueAtTime(gain, t + Math.max(0.02, art.fi * d)); }
  if (art.fo) { param.setValueAtTime(gain, t + d * (1 - art.fo)); param.linearRampToValueAtTime(0.0001, t + d); }
}

/**
 * Para instrumentos sintetizados: devolve { input, play } onde input é a saída para o instrumento
 * e play(base, n, t, d, v, art) toca a nota com a articulação. base = play original do instrumento.
 */
export function artChain(Tone, dest) {
  const g = new Tone.Gain(1);
  const dl = new Tone.Delay(LAG, MAXD);
  g.connect(dl); dl.connect(dest);
  let busyUntil = 0;
  const delayCurve = (art, n, d) => {
    // atraso(τ) = LAG + ∫(1 − 2^(p/12)) dτ  → a afinação muda pelo efeito Doppler da linha de atraso
    const c = pitchCurve(art, n, d); const N = c.length; const dt = d / (N - 1);
    const out = new Float32Array(N); let acc = 0;
    for (let i = 0; i < N; i++) { out[i] = Math.max(0.002, Math.min(MAXD - 0.002, LAG + acc)); acc += (1 - Math.pow(2, c[i] / 12)) * dt; }
    return out;
  };
  const play = (base, n, t, d, v, art) => {
    if (!art) { base(n, t, d, v); return; }
    const tt = t + LAG; // momento em que a nota sai da linha de atraso
    if (art.a === 'trill') {
      const step = Math.max(0.065, Math.min(0.11, d / 6)); let k = 0;
      for (let x = t; x < t + d - 0.02; x += step, k++) base(k % 2 ? art.up : n, x, step * 0.95, v * (k % 2 ? 0.8 : 0.9));
    } else if (art.a === 'gliss' && art.gt !== n) {
      const hold = d * 0.35; base(n, t, hold, v);
      const dir = Math.sign(art.gt - n); const steps = Math.abs(art.gt - n);
      const pitches = []; for (let k = 1; k <= steps; k++) pitches.push(n + dir * k);
      const keep = pitches.filter((p, i) => steps <= 7 || i % Math.ceil(steps / 7) === 0 || p === art.gt);
      const dt = (d - hold) / Math.max(1, keep.length);
      keep.forEach((p, i) => base(p, t + hold + i * dt, dt * 1.1, v * 0.75));
    } else base(n, t, d, v);
    if ((art.a === 'vib' || art.a === 'bend' || art.a === 'fall') && d > 0.05) {
      const curve = delayCurve(art, n, d);
      const p = dl.delayTime; const start = Math.max(tt - LAG, busyUntil);
      if (start < tt) {
        p.setValueAtTime(LAG, start);
        p.setValueCurveAtTime(curve, tt, d);
        const end = curve[curve.length - 1];
        p.setValueAtTime(end, tt + d + 0.001);
        p.linearRampToValueAtTime(LAG, tt + d + Math.max(0.5, Math.abs(end - LAG) * 200)); // volta devagar (inaudível)
        busyUntil = tt + d + 0.6;
      }
    }
    if (art.fi || art.fo) {
      const gp = g.gain;
      if (art.fi) { gp.setValueAtTime(0.0001, tt); gp.linearRampToValueAtTime(1, tt + Math.max(0.02, art.fi * d)); }
      if (art.fo) { gp.setValueAtTime(1, tt + d * (1 - art.fo)); gp.linearRampToValueAtTime(0.0001, tt + d); gp.setValueAtTime(1, tt + d + 0.25); }
    }
  };
  return { input: g, play, dispose: () => { try { g.dispose(); dl.dispose(); } catch {} } };
}
