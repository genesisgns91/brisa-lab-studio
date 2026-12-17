// Brisa Lab Studio — efeitos por clipe (equalizador, filtros, eco, reverb, saturação,
// largura estéreo, pan, reverso e voz: tom/timbre). Processamento circular: o fim emenda no começo,
// então o clipe continua repetindo sem corte. Roda no worker para não travar a tela.
import { biquadCoefs, reverb } from './dsp.js';
import { VOICE_DEF, voiceOn, voiceShift } from './voice.js';

export const CLIP_FX_DEF = {
  pan: 0, width: 1, low: 0, mid: 0, high: 0, hp: 0, lp: 1,
  echo: 0, echoTime: 0.375, echoFb: 0.35, rev: 0, revSize: 0.7, drive: 0, reverse: false,
  phase: false, // inverte o lado direito (corrige estéreo em fase invertida, que some em som mono)
  ...VOICE_DEF, // voz: tom, timbre e entonação (voice.js)
};

/** Só a parte da voz de um fx (para manter ao trocar de efeito pronto). */
export const voicePart = (fx) => { const o = {}; for (const k of Object.keys(VOICE_DEF)) if (fx && fx[k] !== undefined) o[k] = fx[k]; return o; };
export const withoutVoice = (fx) => { const o = { ...(fx || {}) }; for (const k of Object.keys(VOICE_DEF)) delete o[k]; return o; };

/** Controles mostrados no painel "Efeitos" do clipe. */
export const CLIP_FX_CONTROLS = [
  { group: 'Equalizador', items: [
    { key: 'low', label: 'Graves', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'mid', label: 'Médios', min: -12, max: 12, step: 0.5, fmt: 'db' },
    { key: 'high', label: 'Agudos', min: -12, max: 12, step: 0.5, fmt: 'db' },
  ] },
  { group: 'Filtros', items: [
    { key: 'lp', label: 'Abafar (corta agudos)', min: 0, max: 1, step: 0.01, fmt: 'lp' },
    { key: 'hp', label: 'Afinar (corta graves)', min: 0, max: 1, step: 0.01, fmt: 'hp' },
  ] },
  { group: 'Espaço', items: [
    { key: 'rev', label: 'Reverb', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'revSize', label: 'Tamanho da sala', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'echo', label: 'Eco', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'echoTime', label: 'Tempo do eco', min: 0.05, max: 1.5, step: 0.005, fmt: 's' },
    { key: 'echoFb', label: 'Repetições do eco', min: 0, max: 0.85, step: 0.01, fmt: 'pct' },
  ] },
  { group: 'Cor e estéreo', items: [
    { key: 'drive', label: 'Saturação (calor)', min: 0, max: 1, step: 0.01, fmt: 'pct' },
    { key: 'width', label: 'Largura estéreo', min: 0, max: 2, step: 0.01, fmt: 'pct' },
    { key: 'pan', label: 'Pan (esquerda ↔ direita)', min: -1, max: 1, step: 0.01, fmt: 'pan' },
  ] },
];

export const CLIP_FX_PRESETS = {
  limpo: { name: 'Sem efeito', fx: {} },
  catedral: { name: '⛪ Catedral', fx: { rev: 0.75, revSize: 0.95, high: -2 } },
  sala: { name: '🏠 Sala', fx: { rev: 0.3, revSize: 0.4 } },
  distante: { name: '🌫️ Distante', fx: { lp: 0.55, rev: 0.6, revSize: 0.8, low: -3 } },
  montanha: { name: '⛰️ Eco de montanha', fx: { echo: 0.45, echoTime: 0.6, echoFb: 0.45, rev: 0.25 } },
  sonho: { name: '💭 Sonho', fx: { echo: 0.35, echoTime: 0.5, echoFb: 0.55, rev: 0.55, revSize: 0.9, high: 2, width: 1.5 } },
  agua: { name: '🌊 Debaixo d\'água', fx: { lp: 0.32, rev: 0.4, low: 3 } },
  radio: { name: '📻 Rádio antigo', fx: { hp: 0.42, lp: 0.62, drive: 0.45, mid: 4, width: 0 } },
  telefone: { name: '☎️ Telefone', fx: { hp: 0.55, lp: 0.55, drive: 0.6, width: 0 } },
  quente: { name: '🔥 Fita quente', fx: { drive: 0.35, low: 2, high: -3 } },
  brilho: { name: '✨ Brilhante', fx: { high: 5, mid: -1, width: 1.3 } },
  grave: { name: '🔊 Mais grave', fx: { low: 6, high: -1 } },
  largo: { name: '↔️ Estéreo largo', fx: { width: 1.8 } },
  reverso: { name: '⏪ Ao contrário', fx: { reverse: true, rev: 0.3 } },
};

export const lpHz = (v) => 120 * Math.pow(2, v * 7.35); // 1 → ~19 kHz (desligado)
export const hpHz = (v) => 20 * Math.pow(2, v * 7.3); // 0 → 20 Hz (desligado)

/** Devolve só o que é diferente do padrão (ou null). */
export function cleanFx(fx) {
  if (!fx) return null;
  const out = {};
  for (const [k, d] of Object.entries(CLIP_FX_DEF)) if (fx[k] !== undefined && fx[k] !== d) out[k] = fx[k];
  // eco/reverb desligados não precisam dos ajustes deles
  if (!(out.echo > 0)) { delete out.echoTime; delete out.echoFb; }
  if (!(out.rev > 0)) delete out.revSize;
  return Object.keys(out).length ? out : null;
}
export const fxOn = (fx) => !!cleanFx(fx);

function biq(x, type, f, q, sr, gain = 0) {
  const [b0, b1, b2, a1, a2] = biquadCoefs(type, f, q, sr, gain);
  const n = x.length, out = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  // aquece com o fim do sinal (circular), depois processa
  const warm = Math.min(n, Math.round(sr * 0.5));
  for (let k = n - warm; k < n; k++) { const xi = x[k], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; }
  for (let i = 0; i < n; i++) { const xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; out[i] = y; }
  return out;
}

function echoCirc(x, d, fb, mix, n) {
  // eco com realimentação em buffer circular: roda duas voltas para a cauda emendar
  const y = new Float32Array(n);
  const passes = Math.min(8, 1 + Math.ceil(Math.log(0.001) / Math.log(Math.max(0.05, fb)) * d / n));
  for (let p = 0; p < passes + 1; p++) for (let i = 0; i < n; i++) { const j = (i - d + n * 8) % n; y[i] = x[i] + fb * y[j]; }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const j = (i - d + n * 8) % n; out[i] = x[i] + mix * y[j]; }
  return out;
}

/** Aplica os efeitos do clipe. Recebe e devolve [l, r] (novos arrays). */
export function applyClipFx(l, r, fx0, sr) {
  const fx = { ...CLIP_FX_DEF, ...(fx0 || {}) };
  const n = l.length;
  let a = l, b = r;
  if (voiceOn(fx)) [a, b] = voiceShift([a, b], sr, fx); // antes de tudo: precisa da voz "limpa"
  if (fx.reverse) { a = a.slice().reverse(); b = b.slice().reverse(); }
  if (fx.phase) b = b.map((x) => -x);
  const chain = (x) => {
    if (fx.hp > 0.001) x = biq(x, 'hp', hpHz(fx.hp), 0.707, sr);
    if (fx.lp < 0.999) x = biq(x, 'lp', Math.min(sr * 0.45, lpHz(fx.lp)), 0.707, sr);
    if (fx.low) x = biq(x, 'ls', 180, 0.707, sr, fx.low);
    if (fx.mid) x = biq(x, 'peak', 1100, 0.8, sr, fx.mid);
    if (fx.high) x = biq(x, 'hs', 5200, 0.707, sr, fx.high);
    if (fx.drive > 0) {
      const k = 1 + fx.drive * 5, norm = 1 / Math.tanh(k);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++) y[i] = Math.tanh(x[i] * k) * norm * (1 - fx.drive * 0.35);
      x = y;
    }
    return x;
  };
  a = chain(a); b = chain(b);
  if (fx.echo > 0) {
    const d = Math.max(1, Math.min(n - 1, Math.round(fx.echoTime * sr)));
    const d2 = Math.max(1, Math.min(n - 1, Math.round(fx.echoTime * sr * 1.03))); // leve abertura estéreo
    a = echoCirc(a, d, fx.echoFb, fx.echo, n); b = echoCirc(b, d2, fx.echoFb, fx.echo, n);
  }
  if (fx.rev > 0) {
    const opt = { size: 0.5 + fx.revSize * 0.48, damp: 0.45 - fx.revSize * 0.2, mix: Math.min(0.85, fx.rev * 0.7) };
    a = reverb(a, sr, opt); b = reverb(b, sr, { ...opt, seedOffset: 23 });
  }
  if (fx.width !== 1 || fx.pan) {
    const w = fx.width, pl = fx.pan > 0 ? 1 - fx.pan : 1, pr = fx.pan < 0 ? 1 + fx.pan : 1;
    const oa = new Float32Array(n), ob = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const m = (a[i] + b[i]) * 0.5, s = (a[i] - b[i]) * 0.5 * w;
      oa[i] = (m + s) * pl; ob[i] = (m - s) * pr;
    }
    a = oa; b = ob;
  }
  if (a === l) a = l.slice();
  if (b === r) b = r.slice();
  return [a, b];
}
