// Brisa Lab Studio — v1.77: biblioteca reutilizável do editor de vídeo.
// Três tipos, guardados no aparelho (IndexedDB, chave 'vlib'):
//  - modelos: o visual inteiro (fundo, elementos, efeitos), para começar outro vídeo igual;
//  - cenas: alguns elementos (textos, formas, imagens, visualizadores) com os efeitos presos
//    a eles e os tempos relativos, para pôr de novo em qualquer ponto da linha do tempo;
//  - animações: entrada/saída, quadros-chave (como deslocamento) e animações do próprio item,
//    para aplicar em outro item.
// Este arquivo só transforma dados (sem tela); a interface fica em app.js.

const KEY = 'vlib';
import { shiftPoints } from './anima.js';
const clone = (x) => JSON.parse(JSON.stringify(x));
const uid = () => Math.random().toString(36).slice(2, 9);
const LIMIT = 300; // itens por tipo

export async function loadLib(db) {
  const v = await db.get('kv', KEY); // se a leitura falhar, quem chama tenta de novo (vazio seria gravado por cima)
  return { models: v?.models || [], scenes: v?.scenes || [], anims: v?.anims || [] };
}
export async function saveLib(db, lib) {
  for (const k of ['models', 'scenes', 'anims']) lib[k] = (lib[k] || []).slice(0, LIMIT);
  await db.set('kv', KEY, lib);
}

/** Ids de mídia usados (para avisar se a mídia sumiu e para levar junto na cópia). */
export function mediaIds(x) {
  const out = new Set();
  JSON.stringify(x, (k, v) => { if ((k === 'mediaId' || k === 'fillImg') && typeof v === 'string') out.add(v); return v; });
  return [...out];
}

// ---------------------------------------------------------------- modelos (o vídeo inteiro)
export function makeModel(scene, { name, aspect, thumb }) {
  return { id: uid(), name: name || 'Meu modelo', when: Date.now(), aspect: aspect || '16:9', thumb: thumb || null, scene: clone(scene) };
}
/** Cena nova a partir do modelo. keepBg = mantém o fundo atual (arquivo e edição). Ids novos. */
export function applyModel(model, cur, { keepBg = false } = {}) {
  const s = clone(model.scene);
  const map = new Map();
  for (const o of [...(s.layers || []), ...(s.fx || [])]) { const n = uid(); map.set(o.id, n); o.id = n; }
  for (const f of s.fx || []) if (f.only && map.has(f.only)) f.only = map.get(f.only);
  if (s.order) s.order = s.order.map((id) => map.get(id) || id);
  if (keepBg) s.bg = clone(cur.bg);
  s.react = s.react || cur.react;
  return s;
}

// ---------------------------------------------------------------- cenas (alguns elementos)
/** Guarda os elementos escolhidos, com os efeitos presos a eles, e os tempos a partir do 1º. */
export function makeScene(scene, ids, { name, L, thumb }) {
  const set = new Set(ids);
  const layers = clone((scene.layers || []).filter((l) => set.has(l.id)));
  const fx = clone((scene.fx || []).filter((f) => f.only && set.has(f.only)));
  const t0 = Math.min(...layers.map((l) => l.t0 || 0));
  const end = Math.max(...layers.map((l) => (l.t1 == null ? L : l.t1)));
  for (const o of [...layers, ...fx]) {
    if (o.t0 != null) o.t0 = +(o.t0 - t0).toFixed(3);
    if (o.t1 != null) o.t1 = +(o.t1 - t0).toFixed(3);
    if (o.kf) for (const k of o.kf) k.t = +(k.t - t0).toFixed(3);
    shiftPoints(o, -t0);
  }
  // "até o fim" vira uma duração fixa (a cena vai para outro ponto, com outro fim)
  for (const l of layers) if (l.t1 == null) l.t1 = +(end - t0).toFixed(3);
  return { id: uid(), name: name || 'Minha cena', when: Date.now(), dur: +(end - t0).toFixed(3), thumb: thumb || null, layers, fx };
}
/** Põe a cena no vídeo a partir de `at` (segundos). Devolve os itens novos. */
export function placeScene(sc, scn, at, L) {
  const layers = clone(scn.layers), fx = clone(scn.fx || []), map = new Map();
  for (const o of layers) { const n = uid(); map.set(o.id, n); o.id = n; }
  for (const f of fx) { f.id = uid(); f.only = map.get(f.only) || f.only; }
  const fit = (o) => {
    if (o.t0 != null) o.t0 = Math.min(L - 0.2, +(o.t0 + at).toFixed(3));
    if (o.t1 != null) { o.t1 = +(o.t1 + at).toFixed(3); if (o.t1 >= L - 0.05) o.t1 = null; }
    if (o.kf) for (const k of o.kf) k.t = +(k.t + at).toFixed(3);
    shiftPoints(o, at);
  };
  layers.forEach(fit); fx.forEach(fit);
  sc.layers.push(...layers); sc.fx.push(...fx);
  return { layers, fx };
}

// ---------------------------------------------------------------- animações
const ANIM_KEYS = ['anIn', 'anOut', 'anDur', 'kfLoop'];
export function hasAnim(o) { return !!(o && ((o.anIn && o.anIn !== 'nenhuma') || (o.anOut && o.anOut !== 'nenhuma') || o.kf?.length || o.fx?.length)); }
/** Guarda a animação do item: os quadros-chave viram deslocamentos a partir da posição dele. */
export function makeAnim(o, { name }) {
  const a = { id: uid(), name: name || 'Minha animação', when: Date.now() };
  for (const k of ANIM_KEYS) if (o[k] !== undefined) a[k] = o[k];
  if (o.kf?.length) {
    const t0 = o.t0 || 0, bx = o.x ?? 0.5, by = o.y ?? 0.5, bs = o.size || 1, br = o.rot || 0, bo = o.opacity ?? 1;
    a.kf = o.kf.map((k) => ({ dt: +(k.t - t0).toFixed(3), dx: (k.x ?? bx) - bx, dy: (k.y ?? by) - by, ds: (k.size ?? bs) / (bs || 1), dr: (k.rot ?? br) - br, op: (k.opacity ?? bo) / (bo || 1) }));
  }
  if (o.fx?.length) a.efx = clone(o.fx);
  a.desc = describeAnim(a);
  return a;
}
/** Aplica no item (substitui a animação dele). */
export function applyAnim(o, a) {
  for (const k of ANIM_KEYS) { if (a[k] !== undefined) o[k] = a[k]; else delete o[k]; }
  if (a.kf?.length) {
    const t0 = o.t0 || 0, bx = o.x ?? 0.5, by = o.y ?? 0.5, bs = o.size || 1, br = o.rot || 0, bo = o.opacity ?? 1;
    o.kf = a.kf.map((k) => ({ t: +(t0 + k.dt).toFixed(3), x: bx + k.dx, y: by + k.dy, size: bs * k.ds, rot: br + k.dr, opacity: Math.max(0, Math.min(1, bo * k.op)) }));
  } else delete o.kf;
  if (a.efx?.length) o.fx = clone(a.efx).map((f) => ({ ...f, id: uid() }));
  else if (o.fx) o.fx = [];
  return o;
}
export function describeAnim(a) {
  const p = [];
  if (a.anIn && a.anIn !== 'nenhuma') p.push('entra: ' + a.anIn);
  if (a.anOut && a.anOut !== 'nenhuma') p.push('sai: ' + a.anOut);
  if (a.kf?.length) p.push(a.kf.length + ' ◆');
  if (a.efx?.length) p.push(a.efx.length + ' animação' + (a.efx.length > 1 ? 'ões' : '') + ' do item');
  return p.join(' · ') || 'sem movimento';
}

// ---------------------------------------------------------------- levar para outro aparelho
export function exportJson(lib) { return JSON.stringify({ app: 'brisa-lab', kind: 'biblioteca-video', v: 1, ...lib }); }
export function importJson(text, lib) {
  const d = JSON.parse(text);
  if (d.kind !== 'biblioteca-video') throw new Error('Este arquivo não é uma biblioteca de vídeo do Brisa Lab.');
  let n = 0;
  for (const k of ['models', 'scenes', 'anims']) for (const it of d[k] || []) {
    if (!it || typeof it !== 'object' || !it.id) continue;
    if (lib[k].some((x) => x.id === it.id)) continue;
    lib[k].unshift(it); n++;
  }
  return n;
}
