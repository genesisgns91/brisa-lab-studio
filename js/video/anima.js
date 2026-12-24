// Brisa Lab Studio — v2.0: quadros-chave em qualquer controle (não só posição e tamanho) e curvas de movimento.
// Um item animado tem o.ak = { controle: [{ t, v, e }] }: t em segundos, v o valor, e a curva até o próximo ponto.
// Este arquivo só faz contas: a tela fica em mont-ui.js e o desenho em visuals.js.

const c01 = (x) => Math.max(0, Math.min(1, x));
export const EASES = [
  { v: 'suave', t: 'Suave' }, { v: 'linear', t: 'Constante' }, { v: 'entrar', t: 'Começa devagar' }, { v: 'sair', t: 'Termina devagar' },
  { v: 'mola', t: 'Mola' }, { v: 'quicar', t: 'Quicar' }, { v: 'segurar', t: 'Segurar e pular' },
];
export const EASE = {
  suave: (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  linear: (u) => u,
  entrar: (u) => u * u * u,
  sair: (u) => 1 - Math.pow(1 - u, 3),
  mola: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.pow(2, -8 * u) * Math.cos(u * 11)),
  quicar: (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) { u -= 1.5 / d; return n * u * u + 0.75; } if (u < 2.5 / d) { u -= 2.25 / d; return n * u * u + 0.9375; } u -= 2.625 / d; return n * u * u + 0.984375; },
  segurar: (u) => (u >= 1 ? 1 : 0),
};
export const easeOf = (k) => EASE[k] || EASE.suave;

function mixColor(a, b, u) {
  const p = (h) => { const n = parseInt(String(h).slice(1), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(Math.max(0, Math.min(255, v + (y[i] - v) * u))).toString(16).padStart(2, '0')).join('');
}
/** Valor de uma lista de pontos (em ordem de tempo) no instante t. */
export function valueAt(list, t) {
  if (!list?.length) return undefined;
  if (t <= list[0].t) return list[0].v;
  const z = list[list.length - 1]; if (t >= z.t) return z.v;
  let i = 0; while (i < list.length - 1 && list[i + 1].t <= t) i++;
  const a = list[i], b = list[i + 1], u = easeOf(a.e)(c01((t - a.t) / Math.max(1e-6, b.t - a.t)));
  return typeof a.v === 'string' ? mixColor(a.v, b.v, c01(u)) : a.v + (b.v - a.v) * u;
}
/** O item com os controles animados já no valor do instante t (sem animação devolve o próprio objeto). */
export function animated(o, t) {
  const ak = o?.ak; if (!ak) return o;
  let out = null;
  for (const k in ak) { const v = valueAt(ak[k], t); if (v !== undefined) (out ||= { ...o })[k] = v; }
  return out || o;
}
/** Marca (ou troca) o valor de um controle no instante t. */
export function setPoint(o, key, t, v, e) {
  const list = ((o.ak ||= {})[key] ||= []);
  t = Math.round(t * 1000) / 1000;
  let p = list.find((x) => Math.abs(x.t - t) < 0.04);
  if (p) p.v = v; else { p = { t, v, e: 'suave' }; list.push(p); list.sort((a, b) => a.t - b.t); }
  if (e) p.e = e;
  return p;
}
export function dropPoint(o, key, p) {
  const l = o.ak?.[key]; if (!l) return;
  o.ak[key] = l.filter((x) => x !== p);
  if (!o.ak[key].length) delete o.ak[key];
  if (!Object.keys(o.ak).length) delete o.ak;
}
/** Anda todos os pontos no tempo (quando a cena a que o item pertence muda de lugar). */
export function shiftPoints(o, d) {
  if (!d) return;
  for (const l of Object.values(o.ak || {})) for (const p of l) p.t = Math.round((p.t + d) * 1000) / 1000;
}
