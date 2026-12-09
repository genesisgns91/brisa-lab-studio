// Brisa Lab Studio — biblioteca ampliada de sons de natureza (v1.9), 100% gerada por código.
// Variações de chuva, vento, água, fogo, sinos, pássaros isolados (sem fundo), sapos, insetos
// e frequências. Tudo é circular: o fim emenda no começo sem corte.
import { TAU, qf, white, pink, brown, filt, filtVar, onePoleLP, smoothMod, addWrapStereo, normRms, reverb } from './dsp.js';

const amt = (label = 'Intensidade', def = 0.5) => ({ key: 'amt', label, type: 'range', def });

export const MORE_FREQS = [
  { v: 40, t: '40 Hz (gama)' }, { v: 63, t: '63 Hz' }, { v: 111, t: '111 Hz' }, { v: 136.1, t: '136,1 Hz (OM)' },
  { v: 174, t: '174 Hz' }, { v: 194.18, t: '194,18 Hz (Terra)' }, { v: 210.42, t: '210,42 Hz (Lua)' }, { v: 256, t: '256 Hz (Dó)' },
  { v: 285, t: '285 Hz' }, { v: 396, t: '396 Hz' }, { v: 417, t: '417 Hz' }, { v: 432, t: '432 Hz' }, { v: 440, t: '440 Hz' },
  { v: 528, t: '528 Hz' }, { v: 639, t: '639 Hz' }, { v: 741, t: '741 Hz' }, { v: 852, t: '852 Hz' }, { v: 963, t: '963 Hz' },
];
const forma = { key: 'forma', label: 'Timbre', type: 'select', def: 'suave', options: [{ v: 'pura', t: 'Seno puro' }, { v: 'suave', t: 'Suave (respirando)' }, { v: 'quente', t: 'Quente (harmônicos)' }, { v: 'cristal', t: 'Cristal (brilhante)' }] };

export const SOUNDS2 = [
  // ---- chuva
  { id: 'chuvaLeve', name: 'Chuva leve e espaçada', group: 'Chuva', icon: '🌦️', controls: [amt('Quantidade de gotas', 0.4)] },
  { id: 'chuvaFolhasGotas', name: 'Gotas pingando das folhas', group: 'Chuva', icon: '🍃', controls: [amt('Quantidade', 0.4)] },
  { id: 'chuvaJanela', name: 'Chuva na janela', group: 'Chuva', icon: '🪟', controls: [amt()] },
  { id: 'chuvaGuardaChuva', name: 'Chuva no guarda-chuva', group: 'Chuva', icon: '☂️', controls: [amt()] },
  { id: 'chuvaBarraca', name: 'Chuva na barraca', group: 'Chuva', icon: '⛺', controls: [amt()] },
  { id: 'chuvaPoca', name: 'Chuva caindo na poça', group: 'Chuva', icon: '💧', controls: [amt()] },
  { id: 'chuvaZinco', name: 'Chuva no telhado de zinco', group: 'Chuva', icon: '🏚️', controls: [amt()] },
  { id: 'chuvaDistante', name: 'Chuva distante (abafada)', group: 'Chuva', icon: '🌫️', controls: [amt()] },
  { id: 'chuvaForte', name: 'Chuva forte', group: 'Chuva', icon: '🌧️', controls: [amt('Intensidade', 0.6)] },
  // ---- vento
  { id: 'brisaSuave', name: 'Brisa suave', group: 'Vento', icon: '🍃', controls: [amt('Força', 0.4)] },
  { id: 'ventoFolhasSuave', name: 'Vento suave nas folhas', group: 'Vento', icon: '🌳', controls: [amt('Força', 0.4)] },
  { id: 'folhasSecas', name: 'Folhas secas ao vento', group: 'Vento', icon: '🍂', controls: [amt('Força', 0.5)] },
  { id: 'ventoPinheiros', name: 'Vento nos pinheiros', group: 'Vento', icon: '🌲', controls: [amt('Força', 0.5)] },
  { id: 'ventoCampo', name: 'Vento no capim', group: 'Vento', icon: '🌾', controls: [amt('Força', 0.5)] },
  { id: 'bambuzal', name: 'Bambuzal ao vento', group: 'Vento', icon: '🎋', controls: [amt('Força', 0.5)] },
  { id: 'ventoMontanha', name: 'Vento na montanha', group: 'Vento', icon: '🏔️', controls: [amt('Força', 0.5)] },
  { id: 'ventoUivante', name: 'Vento uivante', group: 'Vento', icon: '🌪️', controls: [amt('Força', 0.5)] },
  // ---- água
  { id: 'fonteSuave', name: 'Fonte de água suave', group: 'Água', icon: '⛲', controls: [amt('Fluxo', 0.4)] },
  { id: 'fonteJardim', name: 'Fonte de jardim', group: 'Água', icon: '🪴', controls: [amt('Fluxo', 0.6)] },
  { id: 'riachoCalmo', name: 'Riacho calmo', group: 'Água', icon: '🏞️', controls: [amt('Correnteza', 0.4)] },
  { id: 'gotasAgua', name: 'Gotas na água (calmo)', group: 'Água', icon: '💧', controls: [amt('Quantidade', 0.4)] },
  { id: 'lagoMarolas', name: 'Marolas no lago', group: 'Água', icon: '🛶', controls: [amt('Movimento', 0.5)] },
  { id: 'marCalmo', name: 'Mar calmo ao longe', group: 'Água', icon: '🏖️', controls: [amt('Tamanho', 0.4)] },
  { id: 'bolhas', name: 'Bolhas (aquário)', group: 'Água', icon: '🫧', controls: [amt('Quantidade', 0.5)] },
  // ---- fogo
  { id: 'fogueiraCalma', name: 'Fogueira calma', group: 'Fogo', icon: '🔥', controls: [amt('Estalos', 0.4)] },
  { id: 'fogueiraGrande', name: 'Fogueira grande', group: 'Fogo', icon: '🏕️', controls: [amt('Estalos', 0.6)] },
  { id: 'brasas', name: 'Brasas crepitando', group: 'Fogo', icon: '🟠', controls: [amt('Estalos', 0.5)] },
  { id: 'vela', name: 'Vela (fogo bem baixinho)', group: 'Fogo', icon: '🕯️', controls: [amt('Movimento', 0.4)] },
  { id: 'lareiraLenha', name: 'Lareira com lenha estalando', group: 'Fogo', icon: '🪵', controls: [amt('Estalos', 0.5)] },
  // ---- sinos
  { id: 'sinosVentoSuave', name: 'Sino dos ventos suave', group: 'Sinos', icon: '🎐', controls: [amt('Vento', 0.3)] },
  { id: 'sinosBambu', name: 'Sinos de bambu', group: 'Sinos', icon: '🎋', controls: [amt('Vento', 0.4)] },
  { id: 'sinosCristal', name: 'Sinos de cristal', group: 'Sinos', icon: '💎', controls: [amt('Vento', 0.3)] },
  { id: 'sinosGraves', name: 'Sinos graves (tubos longos)', group: 'Sinos', icon: '🔔', controls: [amt('Vento', 0.3)] },
  { id: 'sinosTemplo', name: 'Sininhos de templo', group: 'Sinos', icon: '⛩️', controls: [amt('Vento', 0.4)] },
  // ---- pássaros isolados (sem som de fundo)
  { id: 'avSabia', name: 'Sabiá (canto melódico)', group: 'Pássaros', icon: '🐦', controls: [amt('Frequência do canto', 0.5)], solo: true },
  { id: 'avBemtevi', name: 'Bem-te-vi', group: 'Pássaros', icon: '🐤', controls: [amt('Frequência do canto', 0.5)], solo: true },
  { id: 'avCanario', name: 'Canário (trinados)', group: 'Pássaros', icon: '🐥', controls: [amt('Frequência do canto', 0.5)], solo: true },
  { id: 'avRouxinol', name: 'Rouxinol (frases longas)', group: 'Pássaros', icon: '🪶', controls: [amt('Frequência do canto', 0.5)], solo: true },
  { id: 'avPardal', name: 'Pardais piando', group: 'Pássaros', icon: '🐦‍⬛', controls: [amt('Quantidade', 0.5)], solo: true },
  { id: 'avRolinha', name: 'Rolinha (arrulho)', group: 'Pássaros', icon: '🕊️', controls: [amt('Frequência do canto', 0.5)], solo: true },
  { id: 'avCuco', name: 'Cuco', group: 'Pássaros', icon: '🐦', controls: [amt('Frequência do canto', 0.4)], solo: true },
  { id: 'avPicaPau', name: 'Pica-pau', group: 'Pássaros', icon: '🪵', controls: [amt('Frequência', 0.4)], solo: true },
  { id: 'avBeijaFlor', name: 'Beija-flor', group: 'Pássaros', icon: '🌺', controls: [amt('Quantidade', 0.5)], solo: true },
  { id: 'avPatos', name: 'Patos no lago', group: 'Pássaros', icon: '🦆', controls: [amt('Quantidade', 0.4)], solo: true },
  { id: 'avAmanhecer', name: 'Coro do amanhecer (sem fundo)', group: 'Pássaros', icon: '🌅', controls: [amt('Quantidade', 0.5)], solo: true },
  // ---- sapos e rãs
  { id: 'raTouro', name: 'Rã-touro (grave)', group: 'Sapos e rãs', icon: '🐸', controls: [amt('Quantidade', 0.4)], solo: true },
  { id: 'perereca', name: 'Pererecas (agudas)', group: 'Sapos e rãs', icon: '🐸', controls: [amt('Quantidade', 0.5)], solo: true },
  { id: 'sapoCururu', name: 'Sapo-cururu (trinado)', group: 'Sapos e rãs', icon: '🐸', controls: [amt('Quantidade', 0.4)], solo: true },
  { id: 'coroSapos', name: 'Coro de sapos e rãs', group: 'Sapos e rãs', icon: '🌙', controls: [amt('Quantidade', 0.5)] },
  // ---- insetos
  { id: 'griloUnico', name: 'Um grilo só', group: 'Insetos', icon: '🦗', controls: [amt('Ritmo', 0.5)], solo: true },
  { id: 'coroGrilos', name: 'Coro de grilos', group: 'Insetos', icon: '🦗', controls: [amt('Quantidade', 0.5)] },
  { id: 'esperanca', name: 'Esperança (inseto da noite)', group: 'Insetos', icon: '🌿', controls: [amt('Quantidade', 0.4)], solo: true },
  { id: 'abelhas', name: 'Abelhas no jardim', group: 'Insetos', icon: '🐝', controls: [amt('Quantidade', 0.4)], solo: true },
  { id: 'noiteTropical', name: 'Noite tropical (insetos e sapos)', group: 'Insetos', icon: '🌴', controls: [amt('Quantidade', 0.5)] },
  // ---- frequências
  { id: 'hzLivre', name: 'Frequência personalizada (Hz)', group: 'Frequências', icon: '🎚️', controls: [
    { key: 'hz', label: 'Frequência (Hz)', type: 'range', min: 20, max: 1500, step: 0.5, def: 432, fmt: 'hz' }, forma] },
  { id: 'tomSuave', name: 'Frequência suave (respirando)', group: 'Frequências', icon: '🌬️', controls: [{ key: 'freq', label: 'Frequência', type: 'select', def: 528, options: MORE_FREQS }] },
  { id: 'droneHz', name: 'Drone harmônico', group: 'Frequências', icon: '🎼', controls: [{ key: 'freq', label: 'Nota base', type: 'select', def: 136.1, options: MORE_FREQS }] },
  { id: 'hzTigela', name: 'Frequência + tigela', group: 'Frequências', icon: '🥣', controls: [{ key: 'freq', label: 'Frequência', type: 'select', def: 432, options: MORE_FREQS }, amt('Toques', 0.4)] },
  { id: 'hzPulsos', name: 'Pulsos suaves', group: 'Frequências', icon: '💠', controls: [{ key: 'freq', label: 'Frequência', type: 'select', def: 432, options: MORE_FREQS }, amt('Ritmo', 0.4)] },
  { id: 'schumann', name: 'Ressonância Schumann (7,83 Hz)', group: 'Frequências', icon: '🌍', controls: [{ key: 'freq', label: 'Portadora (fones)', type: 'select', def: 194.18, options: MORE_FREQS }] },
];

// ------------------------------------------------------------------ utilidades
const st = (n) => [new Float32Array(n), new Float32Array(n)];
const pan = (r, w = 1.6) => r() * w - w / 2;

/** Soma de senos com frequência variável. f(t) em Hz, env(t) 0..1. */
function osc(len, sr, f, env, harm = [1]) {
  const ev = new Float32Array(len);
  const ph = new Float64Array(harm.length);
  for (let i = 0; i < len; i++) {
    const t = i / sr, fi = f(t), e = env(t, i / len);
    let v = 0;
    for (let k = 0; k < harm.length; k++) { if (!harm[k]) continue; ph[k] += TAU * fi * (k + 1) / sr; v += Math.sin(ph[k]) * harm[k]; }
    ev[i] = v * e;
  }
  return ev;
}
function noise(len, r) { const x = new Float32Array(len); for (let i = 0; i < len; i++) x[i] = r() * 2 - 1; return x; }
function bpEv(ev, f, q, sr) {
  const out = new Float32Array(ev.length);
  const a = TAU * Math.min(f, sr * 0.45) / sr, al = Math.sin(a) / (2 * q), c = Math.cos(a), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < ev.length; i++) { const x = ev[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
function envDecay(ev, sr, attack, tau) { for (let i = 0; i < ev.length; i++) { const t = i / sr; ev[i] *= Math.min(1, t / attack) * Math.exp(-t / tau); } return ev; }
const win = (x, p = 1) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x))), p);

/** Gota caindo na água: "plop" com altura subindo. */
function bloop(r, sr, f0, dur = 0.02) {
  const len = Math.round(sr * dur * 3);
  const k = 1.5 + r() * 2;
  return osc(len, sr, (t) => f0 * (1 + k * t / dur), (t) => Math.min(1, t / 0.0008) * Math.exp(-t / (dur * 0.6)));
}
/** Toque curto filtrado (gota em superfície). */
function tap(r, sr, f, q, tau, len = 0.03) {
  return envDecay(bpEv(noise(Math.round(sr * len), r), f, q, sr), sr, 0.0003, tau);
}
/** Cama de ruído estéreo filtrada (circular). */
function bed(n, r, sr, kind, hp, lp, q = 0.7) {
  const g = kind === 'brown' ? brown : kind === 'white' ? (nn, rr) => white(nn, rr) : pink;
  return [0, 1].map(() => { let x = g(n, r, sr); if (hp) x = filt(x, 'hp', hp, q, sr); if (lp) x = filt(x, 'lp', lp, q, sr); return x; });
}
function mixIn(out, src, g, mod) { const n = out[0].length; for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += src[c][i] * g * (mod ? mod(i, c) : 1); }
function rev(out, sr, size = 0.6, mix = 0.25, damp = 0.4) { return out.map((x, i) => reverb(x, sr, { size, mix, damp, seedOffset: i * 19 })); }
/** Distribui eventos ao longo do loop (posição em amostras). */
function times(n, count, r) { return Array.from({ length: Math.max(0, Math.round(count)) }, () => r() * n); }

// ------------------------------------------------------------------ chuva (receita)
function rain(n, sr, L, r, p, c) {
  const out = st(n);
  const gust = smoothMod(L, r, 8, 30, 4);
  if (c.bed) mixIn(out, bed(n, r, sr, c.bedKind || 'pink', c.bedHp, c.bedLp), c.bed, (i) => 0.75 + 0.25 * gust(i / sr));
  const rate = c.rate * (0.3 + p.amt * 1.4);
  for (const t0 of times(n, rate * L, r)) {
    const big = r() < (c.big ?? 0.1);
    let ev;
    if (c.surface === 'bloop' || (c.surface === 'mix' && r() < 0.4)) ev = bloop(r, sr, 500 + r() * 1400, 0.012 + r() * 0.02);
    else ev = tap(r, sr, c.f[0] + r() * (c.f[1] - c.f[0]), c.q * (big ? 1.5 : 1), c.tau * (big ? 2.5 : 1), c.len || 0.04);
    addWrapStereo(out[0], out[1], ev, t0, pan(r, 1.8), c.g * (big ? 1.8 : 1) * (0.35 + r() * 0.65));
  }
  if (c.rumble) mixIn(out, bed(n, r, sr, 'brown', 0, 160), c.rumble);
  return normRms(c.rev ? rev(out, sr, c.rev, 0.22) : out, c.rms || 0.09, 0.9);
}
// ------------------------------------------------------------------ vento (receita)
function wind(n, sr, L, r, p, c) {
  const F = 0.4 + p.amt;
  const gust = smoothMod(L, r, c.gust?.[0] ?? 4, c.gust?.[1] ?? 16, 5);
  const g = (i, ch) => Math.max(0.03, 0.55 + 0.45 * gust(i / sr + ch * 0.7)) ** (c.peaky || 1);
  const out = st(n);
  if (c.body) for (let ch = 0; ch < 2; ch++) {
    const x = filtVar(c.bodyKind === 'pink' ? pink(n, r, sr) : brown(n, r, sr), 'bp', (i) => c.body[0] + c.body[1] * g(i, ch), c.bodyQ || 0.7, sr);
    for (let i = 0; i < n; i++) out[ch][i] += x[i] * g(i, ch) * c.bodyG * F;
  }
  if (c.hiss) for (let ch = 0; ch < 2; ch++) {
    const x = filt(filt(pink(n, r, sr), 'hp', c.hiss[0], 0.7, sr), 'lp', c.hiss[1], 0.7, sr);
    for (let i = 0; i < n; i++) out[ch][i] += x[i] * g(i, ch) * c.hissG * F;
  }
  if (c.leaves) { // farfalhar: grãos curtos de ruído com densidade que segue as rajadas
    const count = c.leaves * L * (0.3 + p.amt * 1.2);
    for (const t0 of times(n, count, r)) {
      const k = g(Math.floor(t0), 0);
      if (r() > k * 1.2) continue;
      const len = Math.round(sr * (0.004 + r() * (c.grain || 0.02)));
      const ev = envDecay(bpEv(noise(len, r), c.leafF[0] + r() * (c.leafF[1] - c.leafF[0]), c.leafQ || 1.2, sr), sr, 0.001, len / sr / 3);
      addWrapStereo(out[0], out[1], ev, t0, pan(r, 1.9), c.leafG * k * (0.3 + r()));
    }
  }
  if (c.whistle) for (let ch = 0; ch < 2; ch++) {
    const x = filtVar(white(n, r), 'bp', (i) => c.whistle[0] + c.whistle[1] * g(i, ch), 25, sr);
    for (let i = 0; i < n; i++) out[ch][i] += x[i] * g(i, ch) ** 2 * c.whistleG * F;
  }
  if (c.knocks) { // bambus batendo
    for (const t0 of times(n, c.knocks * L * (0.3 + p.amt), r)) {
      const f = 220 + r() * 500;
      const ev = osc(Math.round(sr * 0.25), sr, () => f, (t) => Math.min(1, t / 0.001) * Math.exp(-t / 0.035), [1, 0, 0.4, 0, 0.15]);
      addWrapStereo(out[0], out[1], ev, t0, pan(r), 0.25 * (0.4 + r()));
    }
  }
  return normRms(c.rev ? rev(out, sr, c.rev, 0.2) : out, c.rms || 0.09, 0.92);
}
// ------------------------------------------------------------------ fogo (receita)
function fire(n, sr, L, r, p, c) {
  const flick = smoothMod(L, r, 0.4, 3, 6);
  const out = st(n);
  if (c.roar) mixIn(out, bed(n, r, sr, 'brown', 30, c.roarLp || 220), c.roar, (i) => 0.7 + 0.3 * flick(i / sr));
  if (c.hiss) mixIn(out, bed(n, r, sr, 'pink', 2500, 7000), c.hiss, (i) => 0.6 + 0.4 * flick(i / sr + 0.3));
  const count = L * c.crackle * (0.3 + p.amt * 1.4);
  for (const t0 of times(n, count, r)) {
    const cluster = 1 + Math.floor(r() * (r() < 0.25 ? 6 : 2));
    const pp = pan(r, 1.4);
    for (let k = 0; k < cluster; k++) {
      const pop = r() < c.pops;
      const ev = pop ? tap(r, sr, 700 + r() * 1300, 3, 0.012, 0.06) : tap(r, sr, 2200 + r() * 6000, 0.9, 0.0009, 0.008);
      addWrapStereo(out[0], out[1], ev, t0 + k * sr * (0.004 + r() * 0.04), pp, (pop ? 0.9 : 0.5) * c.cg * (0.3 + r()));
    }
  }
  if (c.logs) for (const t0 of times(n, L / 40 * c.logs, r)) {
    const ev = envDecay(bpEv(noise(Math.round(sr * 0.5), r), 160 + r() * 120, 1.5, sr), sr, 0.005, 0.09);
    addWrapStereo(out[0], out[1], ev, t0, pan(r, 0.8), 0.8);
  }
  return normRms(out, c.rms || 0.09, 0.95);
}
// ------------------------------------------------------------------ sinos (receita)
function chimes(n, sr, L, r, p, c) {
  const out = st(n);
  const gusts = Math.max(1, Math.round(L / (c.every * (1.4 - p.amt))));
  for (let gI = 0; gI < gusts; gI++) {
    const c0 = r() * n, hits = 1 + Math.floor(r() * (c.hits + p.amt * c.hits));
    for (let k = 0; k < hits; k++) {
      const f = c.notes[Math.floor(r() * c.notes.length)];
      const d = c.ring * 3;
      const ev = c.wood ? osc(Math.round(sr * 0.4), sr, () => f, (t) => Math.min(1, t / 0.001) * Math.exp(-t / c.ring), [1, 0, 0.5, 0, 0.2])
        : inharm(Math.round(sr * d), sr, f, c.ring, c.partials);
      addWrapStereo(out[0], out[1], ev, c0 + r() * sr * c.spread, pan(r), c.g * (0.25 + r() * 0.75));
    }
  }
  return normRms(rev(out, sr, c.rev ?? 0.75, 0.3), c.rms || 0.05, 0.85);
}
/** Sino com parciais inarmônicas. */
function inharm(len, sr, f, ring, partials = [[1, 1, 1], [2.76, 0.4, 0.6], [5.4, 0.2, 0.35], [8.93, 0.08, 0.2]]) {
  const ev = new Float32Array(len);
  for (const [ratio, amp, decay] of partials) {
    const fr = f * ratio; if (fr > sr * 0.45) continue;
    const w = TAU * fr / sr, tau = ring * decay * sr;
    for (let i = 0; i < len; i++) ev[i] += Math.sin(w * i + ratio) * amp * Math.exp(-i / tau) * Math.min(1, i / (sr * 0.0015));
  }
  return ev;
}

// ------------------------------------------------------------------ pássaros
/** Nota de pássaro: glide de f0 para f1, com envelope e leve aspereza. */
function note(r, sr, f0, f1, dur, opt = {}) {
  const len = Math.round(sr * dur);
  const vib = opt.vib || 0, vf = opt.vf || 30, curve = opt.curve || 1;
  return osc(len, sr, (t) => { const k = (t / dur) ** curve; return (f0 + (f1 - f0) * k) * (1 + vib * Math.sin(TAU * vf * t)); },
    (t, x) => win(x, opt.p || 0.6) * (opt.am ? 0.6 + 0.4 * Math.sin(TAU * opt.am * t) : 1), opt.harm || [1, 0.12, 0.04]);
}
function phraseOut(n, sr, L, r, p, every, make, birds = 1, g = 0.3) {
  const out = st(n);
  for (let b = 0; b < birds; b++) {
    const bp = pan(r, 1.6), dist = 0.5 + r() * 0.5, base = r();
    const count = L / every * (0.4 + p.amt * 1.3);
    for (const t0 of times(n, count, r)) {
      let t = t0;
      for (const [ev, gap] of make(r, sr, base)) { addWrapStereo(out[0], out[1], ev, t, bp, g * dist); t += ev.length + gap * sr; }
    }
  }
  return normRms(rev(out, sr, 0.55, 0.16, 0.5), 0.06, 0.9);
}
const BIRDS = {
  avSabia: (r, sr, b) => { const base = 1700 + b * 900, notes = 3 + Math.floor(r() * 5); const res = [];
    for (let i = 0; i < notes; i++) { const f = base * (1 + (r() - 0.4) * 0.6), d = 0.12 + r() * 0.25; res.push([note(r, sr, f, f * (0.85 + r() * 0.35), d, { vib: 0.01, vf: 7, harm: [1, 0.1, 0.03] }), 0.05 + r() * 0.12]); }
    return res; },
  avBemtevi: (r, sr, b) => { const f = 2400 + b * 500; return [
    [note(r, sr, f * 0.9, f * 1.1, 0.09, { am: 120, harm: [1, 0.35, 0.15] }), 0.05],
    [note(r, sr, f * 1.05, f * 1.15, 0.08, { am: 120, harm: [1, 0.35, 0.15] }), 0.07],
    [note(r, sr, f * 1.25, f * 0.75, 0.34, { am: 110, harm: [1, 0.35, 0.15], curve: 0.7 }), 0]]; },
  avCanario: (r, sr, b) => { const res = []; const segs = 2 + Math.floor(r() * 3);
    for (let s = 0; s < segs; s++) { const f = 2600 + r() * 2200, rate = 14 + r() * 14, cnt = 6 + Math.floor(r() * 14), up = r() < 0.5;
      for (let i = 0; i < cnt; i++) res.push([note(r, sr, up ? f * 0.85 : f * 1.15, up ? f * 1.15 : f * 0.85, 0.7 / rate), 0.3 / rate]);
      res.push([new Float32Array(1), 0.08 + r() * 0.15]); }
    return res; },
  avRouxinol: (r, sr, b) => { const res = []; const segs = 3 + Math.floor(r() * 4);
    for (let s = 0; s < segs; s++) { const kind = Math.floor(r() * 3), f = 1500 + r() * 2800;
      if (kind === 0) { const d = 0.5 + r() * 0.6; res.push([note(r, sr, f, f * (0.9 + r() * 0.2), d, { vib: 0.006, vf: 5, p: 0.4 }), 0.12]); }
      else if (kind === 1) { const cnt = 3 + Math.floor(r() * 6); for (let i = 0; i < cnt; i++) res.push([note(r, sr, f * 1.3, f * 0.7, 0.05), 0.04]); res.push([new Float32Array(1), 0.1]); }
      else { const d = 0.4 + r() * 0.4; res.push([note(r, sr, f, f, d, { vib: 0.1, vf: 30 + r() * 30 }), 0.15]); } }
    return res; },
  avPardal: (r, sr, b) => { const res = []; const cnt = 2 + Math.floor(r() * 6);
    for (let i = 0; i < cnt; i++) { const f = 3200 + r() * 1800; res.push([note(r, sr, f * 0.8, f * 1.2, 0.05 + r() * 0.04, { harm: [1, 0.4, 0.2, 0.1], am: 90 }), 0.08 + r() * 0.25]); }
    return res; },
  avRolinha: (r, sr, b) => { const f = 520 + b * 120; const res = [];
    const pat = [[0.22, 1], [0.3, 1.04], [0.55, 0.96]];
    for (const [d, k] of pat) res.push([note(r, sr, f * k, f * k * 0.92, d, { harm: [1, 0.2, 0.05], p: 1.2 }), 0.18]);
    return res; },
  avCuco: (r, sr, b) => { const f = 690 + b * 80; const cnt = 2 + Math.floor(r() * 4); const res = [];
    for (let i = 0; i < cnt; i++) { res.push([note(r, sr, f, f * 0.98, 0.17, { harm: [1, 0.08], p: 1 }), 0.08]); res.push([note(r, sr, f * 0.8, f * 0.79, 0.25, { harm: [1, 0.08], p: 1 }), 0.55]); }
    return res; },
  avBeijaFlor: (r, sr, b) => { const res = []; const cnt = 3 + Math.floor(r() * 8);
    for (let i = 0; i < cnt; i++) { const f = 6000 + r() * 2500; res.push([note(r, sr, f, f * (0.8 + r() * 0.4), 0.02 + r() * 0.03, { harm: [1] }), 0.03 + r() * 0.12]); }
    return res; },
};
function picaPau(n, sr, L, r, p) {
  const out = st(n);
  for (const t0 of times(n, L / 9 * (0.3 + p.amt * 1.4), r)) {
    const rate = 14 + r() * 8, cnt = Math.round(rate * (0.6 + r() * 1.2)), f = 900 + r() * 900, pp = pan(r);
    for (let i = 0; i < cnt; i++) {
      const ev = envDecay(bpEv(noise(Math.round(sr * 0.04), r), f, 2.5, sr), sr, 0.0005, 0.007);
      addWrapStereo(out[0], out[1], ev, t0 + i * sr / rate, pp, 0.6 * (1 - i / cnt * 0.5));
    }
  }
  return normRms(rev(out, sr, 0.65, 0.25), 0.06, 0.9);
}
function patos(n, sr, L, r, p) {
  const out = st(n);
  for (const t0 of times(n, L / 6 * (0.3 + p.amt * 1.4), r)) {
    const cnt = 1 + Math.floor(r() * 4), f = 230 + r() * 80, pp = pan(r);
    for (let i = 0; i < cnt; i++) {
      // grasnido: onda rica (anasalada) com formantes
      const len = Math.round(sr * (0.12 + r() * 0.06));
      const raw = osc(len, sr, (t) => f * (1.08 - t * 1.2), (t, x) => win(x, 0.5), [1, 0.8, 0.7, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25]);
      const a = bpEv(raw, 1100, 4, sr), bb = bpEv(raw, 2400, 5, sr);
      const ev = new Float32Array(len); for (let k = 0; k < len; k++) ev[k] = a[k] + bb[k] * 0.6;
      addWrapStereo(out[0], out[1], ev, t0 + i * sr * (0.18 + r() * 0.1), pp, 0.6);
    }
  }
  return normRms(rev(out, sr, 0.5, 0.18), 0.07, 0.9);
}

// ------------------------------------------------------------------ sapos e insetos
function raTouro(n, sr, L, r, p, frogs = null) {
  const out = st(n);
  const k = frogs ?? 1 + Math.round(p.amt * 2);
  for (let f = 0; f < k; f++) {
    const pp = pan(r), f0 = 95 + r() * 60, am = 28 + r() * 18;
    for (const t0 of times(n, L / 7 * (0.4 + p.amt), r)) {
      const reps = 1 + Math.floor(r() * 3);
      for (let i = 0; i < reps; i++) {
        const d = 0.45 + r() * 0.35;
        const ev = osc(Math.round(sr * d), sr, (t) => f0 * (1 + 0.06 * t / d), (t, x) => win(x, 0.4) * (0.5 + 0.5 * Math.sin(TAU * am * t)) ** 2, [1, 0.7, 0.45, 0.3, 0.2]);
        addWrapStereo(out[0], out[1], filtEvLP(ev, 700, sr), t0 + i * sr * (d + 0.25), pp, 0.6);
      }
    }
  }
  return frogs ? out : normRms(rev(out, sr, 0.6, 0.2), 0.08, 0.9);
}
function filtEvLP(ev, f, sr) { const a = Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < ev.length; i++) ev[i] = y = (1 - a) * ev[i] + a * y; return ev; }
function perereca(n, sr, L, r, p, frogs = null) {
  const out = st(n);
  const k = frogs ?? 2 + Math.round(p.amt * 5);
  for (let f = 0; f < k; f++) {
    const pp = pan(r, 1.8), f0 = 1900 + r() * 1400;
    for (const t0 of times(n, L / 2.5 * (0.4 + p.amt), r)) {
      const reps = 1 + Math.floor(r() * 3);
      for (let i = 0; i < reps; i++) addWrapStereo(out[0], out[1], note(r, sr, f0 * 0.85, f0, 0.06, { harm: [1, 0.25, 0.1], am: 220 }), t0 + i * sr * 0.14, pp, 0.3);
    }
  }
  return frogs ? out : normRms(rev(out, sr, 0.55, 0.2), 0.06, 0.9);
}
function cururu(n, sr, L, r, p, frogs = null) {
  const out = st(n);
  const k = frogs ?? 1 + Math.round(p.amt * 2);
  for (let f = 0; f < k; f++) {
    const pp = pan(r), f0 = 520 + r() * 300, rate = 14 + r() * 10;
    for (const t0 of times(n, L / 10 * (0.4 + p.amt), r)) {
      const d = 1.5 + r() * 3, cnt = Math.round(d * rate);
      for (let i = 0; i < cnt; i++) {
        const ev = osc(Math.round(sr * 0.6 / rate), sr, () => f0, (t, x) => win(x, 1), [1, 0.5, 0.3, 0.15]);
        addWrapStereo(out[0], out[1], ev, t0 + i * sr / rate, pp, 0.35 * win(i / cnt, 0.3));
      }
    }
  }
  return frogs ? out : normRms(rev(out, sr, 0.6, 0.2), 0.07, 0.9);
}
function grilos(n, sr, L, r, p, k) {
  const out = st(n);
  for (let c = 0; c < k; c++) {
    const pp = pan(r, 1.8), f0 = 4300 + r() * 900, chirpEvery = 0.45 + r() * 0.35 - p.amt * 0.15, pulses = 3 + Math.floor(r() * 2), g = 0.25 * (0.4 + r() * 0.6);
    const cnt = Math.round(L / chirpEvery), step = n / cnt, ph = r() * step;
    for (let j = 0; j < cnt; j++) for (let q = 0; q < pulses; q++) {
      const ev = osc(Math.round(sr * 0.016), sr, () => f0, (t, x) => win(x, 1), [1, 0.05]);
      addWrapStereo(out[0], out[1], ev, ph + j * step + q * sr * 0.024, pp, g);
    }
  }
  return out;
}
function esperanca(n, sr, L, r, p) {
  const out = st(n);
  const k = 1 + Math.round(p.amt * 3);
  for (let c = 0; c < k; c++) {
    const pp = pan(r), every = 1.2 + r() * 1.5;
    for (const t0 of times(n, L / every, r)) {
      const cnt = 2 + Math.floor(r() * 3);
      for (let i = 0; i < cnt; i++) {
        const ev = envDecay(bpEv(noise(Math.round(sr * 0.05), r), 9000 + r() * 2500, 3, sr), sr, 0.002, 0.018);
        addWrapStereo(out[0], out[1], ev, t0 + i * sr * 0.11, pp, 0.5);
      }
    }
  }
  return normRms(rev(out, sr, 0.5, 0.2), 0.05, 0.9);
}
function abelhas(n, sr, L, r, p) {
  const out = st(n);
  const k = 1 + Math.round(p.amt * 4);
  for (let b = 0; b < k; b++) {
    const f0 = 190 + r() * 70, P = qf(1 / (6 + r() * 10), L), ph = r() * TAU, wob = qf(3 + r() * 4, L);
    const raw = osc(n, sr, (t) => f0 * (1 + 0.03 * Math.sin(TAU * wob * t)), () => 1, [1, 0.6, 0.45, 0.3, 0.2, 0.15]);
    for (let i = 0; i < n; i++) {
      const t = i / sr, s = Math.sin(TAU * P * t + ph), near = Math.max(0, s) ** 3; // passa perto e se afasta
      const pp = Math.cos(TAU * P * t + ph) * 0.8, gl = Math.cos((pp + 1) * Math.PI / 4), gr = Math.sin((pp + 1) * Math.PI / 4);
      const v = raw[i] * near * 0.2; out[0][i] += v * gl; out[1][i] += v * gr;
    }
  }
  return normRms(out.map((x) => filt(x, 'lp', 3000, 0.7, sr)), 0.05, 0.9);
}

// ------------------------------------------------------------------ água
function fonte(n, sr, L, r, p, big) {
  const out = st(n);
  const mod = smoothMod(L, r, 0.4, 3, 6);
  mixIn(out, bed(n, r, sr, 'pink', big ? 900 : 1600, big ? 9000 : 7000), big ? 0.35 : 0.12, (i, c) => 0.6 + 0.4 * mod(i / sr + c * 0.2));
  const rate = (big ? 90 : 45) * (0.4 + p.amt * 1.2);
  for (const t0 of times(n, rate * L, r)) addWrapStereo(out[0], out[1], bloop(r, sr, 900 + r() * 2600, 0.004 + r() * 0.01), t0, pan(r, 1.2), 0.18 * (0.3 + r()));
  return normRms(rev(out, sr, 0.35, 0.15), 0.08, 0.9);
}
const GEN2 = {
  chuvaLeve: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.12, bedHp: 1500, bedLp: 6000, rate: 14, f: [1800, 5500], q: 1.6, tau: 0.004, g: 0.5, big: 0.12, surface: 'mix', rev: 0.5, rms: 0.06 }),
  chuvaFolhasGotas: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.04, bedHp: 2000, bedLp: 5000, rate: 3, f: [700, 2200], q: 2.5, tau: 0.01, g: 0.8, big: 0.35, surface: 'mix', rev: 0.65, rms: 0.05 }),
  chuvaJanela: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.4, bedHp: 2500, bedLp: 9000, rate: 70, f: [4500, 9000], q: 4, tau: 0.0015, g: 0.3, big: 0.05, rev: 0.3 }),
  chuvaGuardaChuva: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.3, bedHp: 600, bedLp: 4000, rate: 80, f: [600, 1600], q: 1.8, tau: 0.003, g: 0.45, big: 0.1, rev: 0.2 }),
  chuvaBarraca: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.3, bedHp: 300, bedLp: 2500, rate: 60, f: [280, 900], q: 1.4, tau: 0.006, g: 0.6, big: 0.1, rev: 0.2 }),
  chuvaPoca: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.2, bedHp: 1000, bedLp: 7000, rate: 30, f: [1000, 3000], q: 1, tau: 0.003, g: 0.35, surface: 'bloop', rev: 0.4 }),
  chuvaZinco: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 0.25, bedHp: 1200, bedLp: 9000, rate: 55, f: [2500, 6500], q: 9, tau: 0.012, g: 0.25, big: 0.1, rev: 0.25, len: 0.08 }),
  chuvaDistante: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 1, bedHp: 200, bedLp: 1400 + p.amt * 800, rate: 0, f: [1, 2], q: 1, tau: 0.001, g: 0, rev: 0.5, rms: 0.1 }),
  chuvaForte: (n, sr, L, r, p) => rain(n, sr, L, r, p, { bed: 1, bedHp: 500, bedLp: 9000, rate: 220, f: [1500, 7000], q: 1.2, tau: 0.002, g: 0.3, big: 0.12, rumble: 0.5, rev: 0.4, rms: 0.12 }),

  brisaSuave: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [150, 350], bodyG: 1, hiss: [800, 2500], hissG: 0.15, gust: [6, 20], rev: 0.4, rms: 0.07 }),
  ventoFolhasSuave: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [200, 300], bodyG: 0.35, hiss: [1800, 7000], hissG: 0.25, leaves: 900, leafF: [2500, 8000], leafG: 0.25, grain: 0.03, gust: [4, 14], peaky: 1.5, rev: 0.4, rms: 0.07 }),
  folhasSecas: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [200, 250], bodyG: 0.3, hiss: [2000, 8000], hissG: 0.1, leaves: 1600, leafF: [1500, 7000], leafQ: 0.9, leafG: 0.45, grain: 0.012, gust: [3, 10], peaky: 2, rev: 0.3, rms: 0.08 }),
  ventoPinheiros: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [300, 400], bodyG: 0.4, bodyKind: 'pink', hiss: [1200, 4500], hissG: 0.6, gust: [5, 18], rev: 0.5, rms: 0.08 }),
  ventoCampo: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [250, 300], bodyG: 0.4, hiss: [2500, 9000], hissG: 0.35, leaves: 500, leafF: [4000, 9000], leafG: 0.15, gust: [3, 9], rev: 0.3, rms: 0.07 }),
  bambuzal: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [200, 300], bodyG: 0.4, hiss: [1500, 6000], hissG: 0.2, leaves: 600, leafF: [2000, 6000], leafG: 0.2, knocks: 1.2, gust: [4, 12], rev: 0.5, rms: 0.07 }),
  ventoMontanha: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [120, 500], bodyG: 1, hiss: [600, 2000], hissG: 0.25, whistle: [500, 500], whistleG: 0.25, gust: [6, 20], peaky: 1.3, rev: 0.6, rms: 0.09 }),
  ventoUivante: (n, sr, L, r, p) => wind(n, sr, L, r, p, { body: [150, 600], bodyG: 0.8, hiss: [800, 3000], hissG: 0.2, whistle: [350, 900], whistleG: 0.8, gust: [3, 12], peaky: 1.6, rev: 0.6, rms: 0.09 }),

  fonteSuave: (n, sr, L, r, p) => fonte(n, sr, L, r, p, false),
  fonteJardim: (n, sr, L, r, p) => fonte(n, sr, L, r, p, true),
  riachoCalmo(n, sr, L, r, p) {
    const out = st(n);
    const mod = smoothMod(L, r, 1, 6, 6);
    mixIn(out, bed(n, r, sr, 'pink', 300, 3500), 0.35, (i, c) => 0.7 + 0.3 * mod(i / sr + c * 0.4));
    for (const t0 of times(n, L * 25 * (0.4 + p.amt), r)) addWrapStereo(out[0], out[1], bloop(r, sr, 350 + r() * 1300, 0.012 + r() * 0.025), t0, pan(r, 1.7), 0.25 * (0.3 + r()));
    return normRms(rev(out, sr, 0.45, 0.15), 0.08, 0.9);
  },
  gotasAgua(n, sr, L, r, p) {
    const out = st(n);
    for (const t0 of times(n, L * (0.6 + p.amt * 2.5), r)) {
      const f = 600 + r() * 1500;
      addWrapStereo(out[0], out[1], bloop(r, sr, f, 0.02 + r() * 0.03), t0, pan(r), 0.5 * (0.4 + r()));
    }
    return normRms(rev(out, sr, 0.85, 0.4, 0.3), 0.04, 0.9);
  },
  lagoMarolas(n, sr, L, r, p) {
    const out = st(n);
    const P = qf(1 / (3.5 - p.amt * 1.5), L);
    const lap = (i, c) => { const s = (TAU * P * i / sr + c * 0.8) % TAU; return Math.max(0, Math.sin(s)) ** 4 * 0.9 + 0.1; };
    mixIn(out, bed(n, r, sr, 'pink', 250, 1800), 0.6, lap);
    for (const t0 of times(n, L * 6 * (0.4 + p.amt), r)) addWrapStereo(out[0], out[1], bloop(r, sr, 300 + r() * 600, 0.03), t0, pan(r), 0.2);
    return normRms(rev(out, sr, 0.5, 0.2), 0.08, 0.9);
  },
  marCalmo(n, sr, L, r, p) {
    const out = st(n);
    const P = qf(1 / (9 - p.amt * 3), L);
    const sw = (i, c) => 0.15 + 0.85 * Math.max(0, Math.sin(TAU * P * i / sr + c * 0.5)) ** 2;
    mixIn(out, bed(n, r, sr, 'pink', 100, 900 + p.amt * 600), 0.8, sw);
    mixIn(out, bed(n, r, sr, 'pink', 2000, 6000), 0.06, sw);
    return normRms(rev(out, sr, 0.6, 0.2), 0.09, 0.9);
  },
  bolhas(n, sr, L, r, p) {
    const out = st(n);
    for (const t0 of times(n, L * (1 + p.amt * 3), r)) {
      const cnt = 3 + Math.floor(r() * 10), f = 500 + r() * 800, pp = pan(r, 1.2);
      for (let i = 0; i < cnt; i++) addWrapStereo(out[0], out[1], bloop(r, sr, f * (1 + i * 0.05), 0.01), t0 + i * sr * (0.04 + r() * 0.05), pp, 0.3);
    }
    mixIn(out, bed(n, r, sr, 'brown', 40, 200), 0.3);
    return normRms(rev(out, sr, 0.3, 0.15), 0.06, 0.9);
  },

  fogueiraCalma: (n, sr, L, r, p) => fire(n, sr, L, r, p, { roar: 0.5, hiss: 0.04, crackle: 8, pops: 0.12, cg: 0.5 }),
  fogueiraGrande: (n, sr, L, r, p) => fire(n, sr, L, r, p, { roar: 1, roarLp: 300, hiss: 0.1, crackle: 26, pops: 0.2, cg: 0.6, logs: 1, rms: 0.11 }),
  brasas: (n, sr, L, r, p) => fire(n, sr, L, r, p, { roar: 0.12, hiss: 0.05, crackle: 40, pops: 0.03, cg: 0.45, rms: 0.07 }),
  vela: (n, sr, L, r, p) => fire(n, sr, L, r, p, { roar: 0.25, roarLp: 140, hiss: 0.015, crackle: 1.5, pops: 0, cg: 0.2, rms: 0.05 }),
  lareiraLenha: (n, sr, L, r, p) => fire(n, sr, L, r, p, { roar: 0.6, hiss: 0.06, crackle: 16, pops: 0.25, cg: 0.6, logs: 2 }),

  sinosVentoSuave: (n, sr, L, r, p) => chimes(n, sr, L, r, p, { notes: [0, 2, 4, 7, 9, 12].map((s) => 1046.5 * 2 ** (s / 12)), every: 9, hits: 3, ring: 1.6, spread: 2.5, g: 0.18 }),
  sinosBambu: (n, sr, L, r, p) => chimes(n, sr, L, r, p, { notes: [0, 3, 5, 7, 10].map((s) => 330 * 2 ** (s / 12)), every: 6, hits: 4, ring: 0.06, spread: 1.6, g: 0.5, wood: true, rev: 0.5 }),
  sinosCristal: (n, sr, L, r, p) => chimes(n, sr, L, r, p, { notes: [0, 4, 7, 11, 14, 19].map((s) => 1568 * 2 ** (s / 12)), every: 10, hits: 3, ring: 2.2, spread: 3, g: 0.12, partials: [[1, 1, 1], [2.0, 0.3, 0.7], [3.01, 0.12, 0.4]] }),
  sinosGraves: (n, sr, L, r, p) => chimes(n, sr, L, r, p, { notes: [0, 3, 5, 7, 10].map((s) => 196 * 2 ** (s / 12)), every: 14, hits: 2, ring: 4.5, spread: 4, g: 0.35, partials: [[1, 1, 1], [2.0, 0.5, 0.8], [3.0, 0.25, 0.5], [4.2, 0.15, 0.35], [5.4, 0.1, 0.25]] }),
  sinosTemplo: (n, sr, L, r, p) => chimes(n, sr, L, r, p, { notes: [0, 2, 5, 7, 9].map((s) => 2093 * 2 ** (s / 12)), every: 7, hits: 5, ring: 0.9, spread: 1.4, g: 0.12 }),

  avSabia: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 6, BIRDS.avSabia),
  avBemtevi: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 7, BIRDS.avBemtevi),
  avCanario: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 5, BIRDS.avCanario, 1, 0.22),
  avRouxinol: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 6, BIRDS.avRouxinol),
  avPardal: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 3, BIRDS.avPardal, 1 + Math.round(p.amt * 3), 0.25),
  avRolinha: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 8, BIRDS.avRolinha, 1, 0.5),
  avCuco: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 12, BIRDS.avCuco, 1, 0.45),
  avPicaPau: picaPau,
  avBeijaFlor: (n, sr, L, r, p) => phraseOut(n, sr, L, r, p, 4, BIRDS.avBeijaFlor, 1 + Math.round(p.amt * 2), 0.15),
  avPatos: patos,
  avAmanhecer(n, sr, L, r, p) {
    const parts = [['avSabia', 1], ['avBemtevi', 0.7], ['avCanario', 0.5], ['avPardal', 0.6], ['avRolinha', 0.5], ['avRouxinol', 0.6]];
    const out = st(n);
    for (const [id, g] of parts) { if (r() > 0.4 + p.amt) continue; const x = GEN2[id](n, sr, L, r, { amt: p.amt * 0.7 }); mixIn(out, x, g); }
    return normRms(out, 0.07, 0.9);
  },

  raTouro: (n, sr, L, r, p) => raTouro(n, sr, L, r, p),
  perereca: (n, sr, L, r, p) => perereca(n, sr, L, r, p),
  sapoCururu: (n, sr, L, r, p) => cururu(n, sr, L, r, p),
  coroSapos(n, sr, L, r, p) {
    const out = st(n);
    mixIn(out, raTouro(n, sr, L, r, p, 1 + Math.round(p.amt * 2)), 0.8);
    mixIn(out, perereca(n, sr, L, r, p, 3 + Math.round(p.amt * 6)), 0.7);
    mixIn(out, cururu(n, sr, L, r, p, 1 + Math.round(p.amt)), 0.6);
    mixIn(out, bed(n, r, sr, 'pink', 200, 1500), 0.03);
    return normRms(rev(out, sr, 0.6, 0.2), 0.08, 0.9);
  },
  griloUnico: (n, sr, L, r, p) => normRms(rev(grilos(n, sr, L, r, p, 1), sr, 0.4, 0.15), 0.05, 0.9),
  coroGrilos: (n, sr, L, r, p) => { const out = grilos(n, sr, L, r, p, 4 + Math.round(p.amt * 14)); mixIn(out, bed(n, r, sr, 'pink', 200, 1500), 0.02); return normRms(rev(out, sr, 0.5, 0.2), 0.06, 0.9); },
  esperanca,
  abelhas,
  noiteTropical(n, sr, L, r, p) {
    const out = st(n);
    mixIn(out, grilos(n, sr, L, r, p, 6 + Math.round(p.amt * 8)), 0.7);
    mixIn(out, perereca(n, sr, L, r, p, 3 + Math.round(p.amt * 4)), 0.6);
    mixIn(out, esperanca(n, sr, L, r, p), 0.05);
    mixIn(out, bed(n, r, sr, 'pink', 150, 1200), 0.025);
    return normRms(rev(out, sr, 0.6, 0.2), 0.07, 0.9);
  },

  hzLivre: (n, sr, L, r, p) => freqTone(n, sr, L, r, p.hz, p.forma),
  tomSuave: (n, sr, L, r, p) => freqTone(n, sr, L, r, p.freq, 'suave'),
  droneHz: (n, sr, L, r, p) => freqTone(n, sr, L, r, p.freq, 'quente'),
  hzTigela(n, sr, L, r, p) {
    const out = freqTone(n, sr, L, r, p.freq, 'suave', 0.5);
    const every = 20 - p.amt * 12, cnt = Math.max(1, Math.round(L / every)), step = n / cnt;
    for (let k = 0; k < cnt; k++) {
      const ev = inharm(Math.round(sr * Math.min(L, 12)), sr, qf(p.freq, L), 3.5, [[1, 1, 1], [2.71, 0.35, 0.5], [5.1, 0.15, 0.3]]);
      addWrapStereo(out[0], out[1], ev, k * step, pan(r, 0.6), 0.35);
    }
    return normRms(rev(out, sr, 0.7, 0.2), 0.08, 0.9);
  },
  hzPulsos(n, sr, L, r, p) {
    const f = qf(p.freq, L), P = qf(0.25 + p.amt * 1.5, L);
    const out = [0, 1].map(() => new Float32Array(n));
    for (let i = 0; i < n; i++) { const t = i / sr, e = (0.5 - 0.5 * Math.cos(TAU * P * t)) ** 2, v = Math.sin(TAU * f * t) * e * 0.5; out[0][i] = v; out[1][i] = v; }
    return normRms(rev(out, sr, 0.5, 0.15), 0.08, 0.9);
  },
  schumann(n, sr, L, r, p) {
    const f = qf(p.freq, L), b = qf(7.83, L);
    const out = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) { const t = i / sr; out[0][i] = Math.sin(TAU * f * t) * 0.4; out[1][i] = Math.sin(TAU * (f + b) * t) * 0.4; }
    return normRms(out, 0.1, 0.9);
  },
};

function freqTone(n, sr, L, r, hz, kind = 'suave', g = 1) {
  const f = qf(hz, L);
  const harm = kind === 'quente' ? [1, 0.5, 0.33, 0.25, 0.15, 0.1] : kind === 'cristal' ? [1, 0, 0.25, 0, 0.12, 0, 0.06] : [1];
  const breath = kind === 'pura' ? null : smoothMod(L, r, 6, 14, 3);
  const det = qf(hz * 1.003, L) - f;
  const out = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const e = breath ? 0.7 + 0.3 * breath(t) : 1;
    let a = 0, b = 0;
    for (let k = 0; k < harm.length; k++) {
      if (!harm[k] || f * (k + 1) > sr * 0.45) continue;
      a += Math.sin(TAU * f * (k + 1) * t) * harm[k];
      b += Math.sin(TAU * (f + (kind === 'quente' ? det : 0)) * (k + 1) * t + k * 0.3) * harm[k];
    }
    out[0][i] = a * e * 0.3 * g; out[1][i] = b * e * 0.3 * g;
  }
  if (kind === 'quente') return normRms(rev(out, sr, 0.7, 0.2), 0.1 * g, 0.9);
  return normRms(out, 0.1 * g, 0.9);
}

export { GEN2 };
