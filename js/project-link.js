// Brisa Lab Studio — projeto único (v1.43): Sons, Música, Editor e Vídeo ligados.
// Num projeto "ligado" (state.link), cada som ligado na aba Sons e a música da aba Música
// existem também como faixas no Editor (blocos com c.link = 'stem:<id>' ou 'music').
// Mudou de um lado, aparece do outro:
//  - Sons/Música → Editor (pushLinks): liga/desliga, volume, ajustes, estilo, variação.
//  - Editor → Sons/Música (pullLinks): volume, ajustes, estilo e apagar o bloco (desliga o som).
// Posição, duração, cortes, efeitos de bloco e faixa continuam sendo só do Editor.
import { newSoundClip, newMusicClip, newId, clipDur, unitLen } from './audio/timeline.js';
import { soundById } from './audio/nature.js';

const J = (o) => JSON.stringify(o);
const copy = (o) => JSON.parse(JSON.stringify(o));
const BASE_SEC = 120; // tamanho inicial dos blocos ligados (~2 min); depois é só esticar
const stemLink = (id) => 'stem:' + id;

/** O que interessa da aba Sons + Música (para saber o que mudou). L = duração do loop (s). */
export function mixState(state, L) {
  const stems = {};
  for (const [id, s] of Object.entries(state.stems || {})) if (s.on && s.vol > 0) stems[id] = J({ vol: s.vol, params: s.params || {} });
  return { stems, music: state.music?.on ? J({ ...state.music, vol: 0 }) : null, mvol: state.music?.on ? state.music.vol ?? 0.8 : null, L: Math.round(L * 1000) / 1000, seed: state.seed || 1 };
}

/** O que interessa dos blocos ligados do Editor (o primeiro de cada ligação manda). */
export function tlLinks(tl) {
  const out = {};
  for (const c of [...(tl?.clips || [])].sort((a, b) => a.start - b.start)) {
    if (!c.link || out[c.link]) continue;
    out[c.link] = c.kind === 'musica' ? J({ music: { ...c.music, vol: 0, on: true }, vol: c.vol }) : J({ vol: c.vol, params: c.params || {} });
  }
  return out;
}

const linkedTrack = (tl, link) => tl.tracks.find((t) => t.link === link);
/** Faixa para um som ligado: reaproveita uma faixa vazia "Faixa N" ou cria outra. */
function trackFor(tl, link, name) {
  let tr = linkedTrack(tl, link);
  if (tr && !tl.clips.some((c) => c.track === tr.id && c.link !== link)) return tr.id;
  tr = tl.tracks.find((t) => !t.link && /^Faixa \d+$/.test(t.name) && !tl.clips.some((c) => c.track === t.id));
  if (tr) { tr.name = name; tr.link = link; return tr.id; }
  tr = { id: newId(), name, vol: 1, mute: false, link };
  tl.tracks.push(tr);
  return tr.id;
}
/** Tira a faixa de um som que foi desligado, se ela ficou vazia. */
function dropTrack(tl, link) {
  const tr = linkedTrack(tl, link);
  if (!tr || tl.clips.some((c) => c.track === tr.id)) return;
  if (tl.tracks.length > 1) tl.tracks = tl.tracks.filter((t) => t !== tr); else delete tr.link;
}
/** Repetições para o bloco manter (mais ou menos) a mesma duração com um loop novo. */
function keepDur(c, oldDur) { if (c.dur > 0) return; c.reps = Math.max(1, Math.round(oldDur / unitLen(c))); }

/**
 * Leva o estado de Sons + Música para os blocos ligados do Editor.
 * prev = mixState anterior (null = só garante que tudo existe, sem sobrescrever o que já está lá).
 * Devolve quantas coisas mudaram.
 */
export function pushLinks(state, tl, L, prev) {
  const now = mixState(state, L);
  let n = 0;
  const linked = tl.clips.filter((c) => c.link);
  // 1) o que foi desligado sai do Editor
  for (const c of linked) {
    const off = c.link === 'music' ? !now.music : !now.stems[c.link.slice(5)];
    if (!off) continue;
    tl.clips = tl.clips.filter((x) => x !== c); n++;
    dropTrack(tl, c.link);
  }
  // 2) o que foi ligado entra, alinhado com os outros blocos ligados
  const rest = tl.clips.filter((c) => c.link);
  const base = rest.length ? { start: Math.min(...rest.map((c) => c.start)), dur: Math.max(...rest.map(clipDur)) } : { start: 0, dur: L * Math.max(1, Math.round(BASE_SEC / L)) };
  const reps = Math.max(1, Math.round(base.dur / L));
  if (now.music && !rest.some((c) => c.link === 'music')) {
    const c = newMusicClip(state.music, trackFor(tl, 'music', '🎹 Música'), base.start);
    Object.assign(c, { link: 'music', vol: now.mvol, reps, fadeIn: 0, fadeOut: 0 });
    tl.clips.push(c); n++;
  }
  for (const id of Object.keys(now.stems)) {
    const link = stemLink(id);
    if (rest.some((c) => c.link === link)) continue;
    const st = state.stems[id], snd = soundById(id);
    const c = newSoundClip(id, trackFor(tl, link, ((snd?.icon || '') + ' ' + (snd?.name || id)).trim().slice(0, 26)), base.start);
    Object.assign(c, { link, params: copy(st.params || c.params), vol: st.vol, seed: now.seed, loopSec: now.L, reps, fadeIn: 0, fadeOut: 0 });
    tl.clips.push(c); n++;
  }
  if (!prev) return n;
  // 3) o que mudou em Sons/Música vai para os blocos que já existiam
  for (const c of tl.clips) {
    if (!c.link || !linked.includes(c)) continue;
    if (c.link === 'music') {
      if (now.music !== prev.music) { const d = clipDur(c); c.music = copy({ ...state.music, on: true }); keepDur(c, d); n++; }
      if (now.mvol !== prev.mvol && c.vol !== now.mvol) { c.vol = now.mvol; n++; }
      continue;
    }
    const id = c.link.slice(5), st = state.stems[id];
    if (now.stems[id] !== prev.stems[id]) { c.vol = st.vol; c.params = copy(st.params || {}); n++; }
    if (now.seed !== prev.seed) { c.seed = now.seed; n++; }
    if (now.L !== prev.L && Math.abs(c.loopSec - now.L) > 1e-3) { const d = clipDur(c); c.loopSec = now.L; keepDur(c, d); n++; }
  }
  return n;
}

/**
 * Leva o que mudou nos blocos ligados do Editor para Sons + Música.
 * prev = tlLinks anterior. Bloco ligado apagado no Editor = som (ou música) desligado.
 */
export function pullLinks(state, tl, prev) {
  const now = tlLinks(tl);
  let n = 0;
  for (const [link, j] of Object.entries(now)) {
    if (prev[link] === j) continue;
    const v = JSON.parse(j);
    if (link === 'music') state.music = { ...copy(v.music), on: true, vol: v.vol };
    else { const st = state.stems[link.slice(5)]; if (!st) continue; Object.assign(st, { on: true, vol: v.vol, params: copy(v.params) }); }
    n++;
  }
  for (const link of Object.keys(prev)) {
    if (now[link]) continue;
    if (link === 'music') { if (state.music?.on) { state.music.on = false; n++; } } else { const st = state.stems[link.slice(5)]; if (st?.on) { st.on = false; n++; } }
    dropTrack(tl, link);
  }
  return n;
}

/**
 * Liga um projeto antigo (Sons/Música separados do Editor). Blocos que já existem no Editor com o
 * mesmo som (ou a mesma música) passam a ser os blocos ligados — nada é duplicado — e o Editor manda
 * nos ajustes deles. O que estiver ligado em Sons/Música e não existir no Editor entra numa faixa nova.
 */
export function adoptLinks(state, tl, L) {
  let adopted = 0;
  const free = (c) => !c.link && !tl.clips.some((x) => x.link && x.link === (c.kind === 'musica' ? 'music' : stemLink(c.ref)));
  if (state.music?.on) {
    const c = [...tl.clips].sort((a, b) => a.start - b.start).find((x) => x.kind === 'musica' && x.music?.style === state.music.style && free(x))
      || tl.clips.find((x) => x.kind === 'musica' && free(x));
    if (c) { c.link = 'music'; adopted++; }
  }
  for (const [id, s] of Object.entries(state.stems || {})) {
    if (!(s.on && s.vol > 0)) continue;
    for (const c of [...tl.clips].sort((a, b) => a.start - b.start)) if (c.kind === 'som' && c.ref === id && !c.link) { c.link = stemLink(id); adopted++; }
  }
  // os blocos adotados mandam nos ajustes de Sons/Música
  pullLinks(state, tl, {});
  const added = pushLinks(state, tl, L, null);
  state.link = true;
  return { adopted, added };
}

export const isLinkedClip = (c) => !!c?.link;
export const linkName = (link) => (link === 'music' ? 'Música' : soundById(link.slice(5))?.name || link.slice(5));
