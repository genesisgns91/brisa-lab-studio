// Brisa Lab Studio — interface principal.
import { WORLD_GROUPS, searchCommons, downloadCommons } from './commons.js';
import { AudioEngine, applyGain, crossfadeInto } from './audio/engine.js';
import { SOUNDS, SOUND_GROUPS, controlsFor, defaultParams, visibleSounds, FREQS, BEATS } from './audio/nature.js';
const VSOUNDS = visibleSounds();
import { STYLES, INSTRUMENTS, FX_PRESETS, PART_NAMES, KEYS, SR, SCALES, DRUMS, defaultMusic, loopSeconds } from './audio/music.js';
import { KIT_COLORS } from './audio/lofi.js';
import { PACKS } from './audio/packs.js';
import { makeWav } from './audio/wav.js';
import { analyze, frameAt } from './video/analysis.js';
import { LAYER_TYPES, COMMON_CONTROLS, BG_DEFAULTS, MEDIA_EDIT_KEYS, MOTIONS, newLayer, drawScene, sceneStack, BG_ID, LAYER_GROUPS, drawLayer } from './video/visuals.js';
import { VFX_TYPES, VFX_GROUPS, VFX_GROUP_ICONS, newVfx, applyVfx, LUTS, parseCube } from './video/vfx.js';
import { CINE_WORDS } from './video/vfx-cine.js';
import * as VLIB from './video/library.js';
import { FONTS, SHAPES, imageSize, ELFX_TYPES, ELFX_GROUPS, newElFx, TEXT_GROUPS, SHAPE_GROUPS, STYLE_GROUPS, BOX_GROUP, TIME_GROUP, span as elSpan, fontCss, elementBox, isSquareShape, BLENDS, KF_KEYS, posed, keyAt, OVERLAY_IMAGES, OVERLAY_FRAMES, MASKS, RMBG, overlaySrc, FILL_MODES, LOOK_GROUPS, fillModeOf, drawText, drawShape } from './video/elements.js';
import { Background } from './video/background.js';
import { Montage, total as montTotal, spans as montSpans } from './video/montagem.js';
import { parts as montSceneParts, baseEnv, render as montRender, MontPlayer } from './video/mont-som.js';
import { createMontUI } from './video/mont-ui.js';
import { animated, setPoint, EASES } from './video/anima.js';
import { createExtras } from './video/extras-ui.js';
import { REGIONS } from './video/elements-mais.js';
import { FORMATS } from './video/formats.js';
import * as CN from './canal.js';
import { capaDoc, renderCapa, dims as capaDims, isArt, newArt, resizeArt } from './capa-editor.js';
import { capaEditor } from './capa-ui.js';
import { createStore, artBlob, loadFonts } from './imagem/arquivo.js'; // v2.0: editor de imagens
import { sizePicker } from './imagem/paineis.js';
import { TOOLS as IMG_TOOLS } from './imagem/ferramentas.js';
import { describe, buildVideoPrompt, parseVideoAi, parseLocal, actionLabel, applyActions, organizePlan, measurable, without, sampleTimes, lightPlan } from './video/assist.js';
import { PRESETS, presetState, defaultState, VISUAL_THEMES, NICHES, nicheState } from './presets.js';
import { masterBlocks, MASTER_DEFAULTS, TARGETS } from './audio/master.js';
import { db, persist } from './db.js';
import { icon, seg, pref, setPref, drawNav, openPalette } from './shell.js';
import { setupUpdates, setupGlossary, setupCompactPlayer, backupReminder, helpBtn, offlineStatus, downloadAllSamples, fmtMB } from './ux.js';
import { sync, initSync, signIn, signOutSync, syncNow, schedulePush, markDeleted, setSyncMedia, MEDIA_MAX, fetchMissingMedia } from './sync.js';
import { mixState, tlLinks, pushLinks, pullLinks, adoptLinks, linkName } from './project-link.js';
import { AUTO_PARAMS, autoAt, lpFreq, Timeline, emptyTimeline, newSoundClip, newMusicClip, newMixClip, newProjClip, newInstClip, newFxClip, newAudioClip, clipName, unitLen, clipEnd, clipDur, setClipDur, setClipReps, splitClip, trackAudible, totalLen, newId, setMissingAudioFetcher } from './audio/timeline.js';
import { CLIP_FX_DEF, CLIP_FX_SECTIONS, FX_AUX, CLIP_FX_PRESETS, FX_CATS, FX_LABELS, FX_SECTION_OF, presetFx, randomFx, activeFx, cleanFx, fxOn, lpHz, hpHz, voicePart, withoutVoice } from './audio/clipfx.js';
import { PULSE_KEYS } from './audio/fxmore.js';
import { biquadCoefs } from './audio/dsp.js';
import { setupPro } from './editor-pro.js';
import { hpAuto } from './audio/strip.js';
import { barSec } from './audio/timeline.js';
import { VOICE_CONTROLS, VOICE_PRESETS, voiceOn } from './audio/voice.js';
import { THEMES, LIBRARY, KITS, PATTERNS, DRUM_NAMES, presetById, instFromPreset, instName, localOptions, notesFromAuto, spbOf } from './audio/instruments.js';
import { smpRefs, smpOf } from './studio-tools.js';
import { EFFECTS, FX_CONTROLS, effectLen } from './audio/effects.js';
import { availableTypes, variantsFor } from './audio/inst-types.js';
import { ROLES as SND_ROLES, register as regSound, unregister as unregSound, savedCustom, customDef, localDesign, buildPrompt as soundPrompt, parseAi as parseSoundAi, loadCustom, persistCustom, defForClip, sanitize as sanitizeSound } from './audio/custom-inst.js';

const $ = (s, el = document) => el.querySelector(s);
const engine = new AudioEngine();
const background = new Background();
Object.defineProperty(background, 'opts', { get: () => state?.scene?.bg });
const bgSeq = new Montage(); // sequência do loop ou, com bg.mont.on, a montagem por cenas (v2.0)
const CLIP_KEYS = () => [...MEDIA_EDIT_KEYS, 'fit', 'zoom', 'pulse', 'shake'];
const isMont = () => !!(state?.scene?.bg?.mont?.on && state.scene.bg.clips?.length);
const isSeq = () => (state?.scene?.bg?.clips?.length || 0) >= 2 || isMont();
const bgSource = () => (isSeq() ? bgSeq : background);
/** Clip escolhido da sequência (ou o primeiro). */
function selBgClip() { const cl = state.scene.bg.clips || []; return cl.find((c) => c.id === vid.clip) || cl[0] || null; }
/** O que os cartões Editar mídia / Movimento editam: a mídia escolhida da sequência ou o fundo único. */
function editBg() { return isSeq() ? bgFill(selBgClip()) : bgFill(state.scene.bg); }
/** O objeto de mídia carregado correspondente (para nome, tipo, duração). */
function editMedia() { return isSeq() ? (bgSeq.items.get(selBgClip()?.id) || background) : background; }
function newClip(mediaId, from) { const o = { id: Math.random().toString(36).slice(2, 9), mediaId, f: 1 }; for (const k of CLIP_KEYS()) o[k] = from ? from[k] ?? BG_DEFAULTS[k] : BG_DEFAULTS[k]; if (!from) for (const k of ['fit', 'zoom', 'pulse', 'shake']) o[k] = state.scene.bg[k] ?? BG_DEFAULTS[k]; return o; }
/** Adiciona uma mídia depois das outras (vira sequência). */
async function appendBgMedia(id) {
  const bg = state.scene.bg;
  if (isMont()) { await montUI.addMedia([id]); return; }
  if (!isSeq()) {
    if (!bg.mediaId) { setBgMedia(id); return; }
    bg.clips = [newClip(bg.mediaId, bg)];
  }
  const c = newClip(id); bg.clips.push(c);
  const n = bg.clips.length; for (const x of bg.clips) x.f = 1 / n;
  vid.clip = c.id;
}
/** Tira uma mídia da sequência; se sobrar uma só, volta ao fundo único com a edição dela. */
function removeClip(c) {
  const bg = state.scene.bg;
  if (isMont()) { montUI.dropScene(c); return; }
  bg.clips = bg.clips.filter((x) => x !== c);
  if (bg.clips.length === 1) { const last = bg.clips[0]; for (const k of CLIP_KEYS()) bg[k] = last[k] ?? BG_DEFAULTS[k]; bg.mediaId = last.mediaId; delete bg.clips; vid.clip = null; }
  else if (!bg.clips.length) { delete bg.clips; bg.mediaId = null; }
}
let state;
let previewAn = null;

// ------------------------------------------------------------------ util UI
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value' && tag === 'textarea') el.value = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}

function slider(label, value, min, max, step, onInput, fmt = (v) => Math.round(v * 100) + '%') {
  const out = h('span', { class: 'val' }, fmt(value));
  const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label,
    oninput: (e) => { const v = parseFloat(e.target.value); out.textContent = fmt(v); onInput(v); } });
  return h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label), input, out);
}
function select(label, options, value, onChange) {
  const sel = h('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) },
    options.map((o) => h('option', { value: o.v, selected: String(o.v) === String(value) }, o.t)));
  return h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label), sel);
}
function toggle(label, checked, onChange, cls = '') {
  return h('label', { class: 'tgl ' + cls }, h('input', { type: 'checkbox', checked, onchange: (e) => onChange(e.target.checked) }), h('span', { class: 'sw' }), h('span', {}, label));
}
function color(label, value, onInput) {
  return h('label', { class: 'ctl color' }, h('span', { class: 'lbl' }, label), h('input', { type: 'color', value, oninput: (e) => onInput(e.target.value) }));
}
function chips(options, value, onPick, cls = '') {
  return h('div', { class: 'chips ' + cls }, options.map((o) => h('button', { class: 'chip' + (o.v === value ? ' on' : ''), type: 'button',
    onclick: () => onPick(o.v) }, o.t)));
}
function card(title, ...kids) { return h('section', { class: 'card' }, title ? h('h3', {}, title) : null, ...kids); }

let toastT;
function toast(msg, ms = 3500) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('act'); el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
}
function toastAct(msg, label, fn, ms = 8000) {
  const el = $('#toast');
  el.replaceChildren(h('span', {}, msg), h('button', { type: 'button', class: 'toastbtn', onclick: () => { el.classList.remove('show', 'act'); fn(); } }, label));
  el.classList.add('show', 'act');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show', 'act'), ms);
}
/** Tempo com décimos (0:06.4), para o cursor do vídeo. */
function fmtTimeP(s) {
  s = Math.max(0, Math.round(s * 10) / 10); const m = Math.floor(s / 60), x = s - m * 60;
  return `${m}:${x.toFixed(1).padStart(4, '0')}`;
}
/** Lê "1:23", "1:23.5", "83" ou "83,5" (segundos). */
function parseTimeStr(v) {
  v = String(v || '').trim().replace(',', '.'); if (!v) return null;
  const p = v.split(':').map(Number); if (p.some((x) => !Number.isFinite(x) || x < 0)) return null;
  return p.reduce((a, x) => a * 60 + x, 0);
}
function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
  return hh ? `${hh}h${String(mm).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ estado
let saveT;
// Durante a fila (ou ao retomar uma exportação de outro projeto) `state` é, por um tempo, o do item exportado.
// O projeto aberto fica guardado aqui e é ELE que vai para o disco e para a sincronização, nunca o do item.
let swapped = null; // { state, proj: id do projeto do item (null = desconhecido), warned }
const projState = () => (swapped ? swapped.state : state);
let storeBad = false; // não deu para LER os projetos: não grava nada por cima deles
let saveErrAt = 0;
function saveFailed(e) {
  console.warn('salvar', e);
  if (Date.now() - saveErrAt < 60000) return;
  saveErrAt = Date.now();
  toast(e?.name === 'QuotaExceededError' || /quota|cheia/i.test(e?.message || '') ? '⚠️ Não consegui salvar: a memória do aparelho está cheia. Libere espaço ou baixe um backup em Exportar.' : '⚠️ Não consegui salvar agora. Vou tentar de novo na próxima mudança.', 9000);
}
const saveState = () => (storeBad ? Promise.resolve() : db.set('kv', 'state', projState()).catch(saveFailed));
function save() {
  pvDirty();
  if (swapped) {
    if (!swapped.warned) { swapped.warned = true; toast('Exportando a fila: o que mudar agora não fica guardado no projeto. Espere terminar para editar.', 7000); }
    return;
  }
  navSoon();
  const pm = curMeta(); if (pm) pm.touched = 1; linkSync(); clearTimeout(saveT); saveT = setTimeout(() => { saveT = null; saveState(); pushHistory(); saveProject(); }, 400);
}
/** Grava já o que estava esperando (sair da aba, fechar, começar a fila). */
function flushNow() {
  if (saveT) { clearTimeout(saveT); saveT = null; saveState(); pushHistory(); }
  return flushProject().catch(saveFailed);
}
function beginSwap(proj = null) { flushNow(); swapped = { state, proj }; }
function endSwap() { if (swapped) { state = swapped.state; swapped = null; } }
const exportBusy = () => !!(exporting || queueRunning || swapped);
/** Trocar de projeto no meio da exportação misturaria os dois: avisa e interrompe o que ia ser feito. */
function needIdle() {
  if (!exportBusy()) return;
  const msg = 'Espere a exportação terminar (ou cancele) para trocar de projeto.';
  toast(msg, 5000); throw Object.assign(new Error(msg), { quiet: true });
}
const exportIdle = async () => { while (exportBusy()) await new Promise((ok) => setTimeout(ok, 500)); };
addEventListener('unhandledrejection', (e) => { if (e.reason?.quiet) e.preventDefault(); }); // o aviso já apareceu na tela

// ---------- projeto único: Sons + Música ⇄ Editor (v1.43, js/project-link.js)
let linkSig = null;
const loopLen = (s = state) => engine.loopSamples(s) / SR;
function linkSigNow() { return { m: mixState(state, loopLen()), t: tlLinks(tlState()) }; }
/** Chamado a cada save(): descobre de que lado foi a mudança e leva para o outro. */
function linkSync() {
  if (!state?.link) { linkSig = null; return; }
  const tl = tlState(), m = mixState(state, loopLen()), prev = linkSig;
  if (!prev) pushLinks(state, tl, loopLen(), null);
  else if (JSON.stringify(m) !== JSON.stringify(prev.m)) pushLinks(state, tl, loopLen(), prev.m);
  else {
    const t = tlLinks(tl);
    if (JSON.stringify(t) !== JSON.stringify(prev.t) && pullLinks(state, tl, prev.t)) {
      pushLinks(state, tl, loopLen(), m); // a duração do loop pode ter mudado (estilo/BPM da música)
      if (engine.playing) engine.apply(state).catch(console.warn);
    }
  }
  linkSig = linkSigNow();
}
/** Depois de abrir/trocar/desfazer: garante que tudo que está ligado existe no Editor, sem mudar o resto. */
function linkLoad() {
  linkSig = null;
  if (!state?.link) return;
  pushLinks(state, tlState(), loopLen(), null);
  linkSig = linkSigNow();
}
/** Liga Sons + Música ao Editor num projeto antigo (sem duplicar o que já foi levado para o Editor). */
function enableLink() {
  const tl = tlState();
  const r = adoptLinks(state, tl, loopLen());
  linkSig = linkSigNow();
  save(); renderAll();
  toast(r.adopted || r.added ? `Projeto ligado: ${r.adopted ? r.adopted + ' bloco(s) do Editor agora seguem Sons/Música' : ''}${r.adopted && r.added ? ' e ' : ''}${r.added ? r.added + ' faixa(s) nova(s) no Editor' : ''}.` : 'Projeto ligado. O que você ligar em Sons e Música aparece no Editor.', 6000);
}

let audioT;
function audioChanged(delay = 350) {
  save();
  clearTimeout(audioT);
  audioT = setTimeout(async () => {
    try {
      if (engine.playing) await engine.apply(state);
      updatePlayer();
      schedulePreviewAnalysis();
    } catch (e) { console.error(e); toast('Erro no áudio: ' + e.message); }
  }, delay);
}

let anT;
function schedulePreviewAnalysis(delay = 900) {
  clearTimeout(anT);
  anT = setTimeout(async () => {
    if (currentTab !== 'video') return;
    try {
      let mix;
      if (isMont()) {
        const sig = ++monAn, S = Math.min(PREVIEW_MAX, montTotal(state.scene.bg.clips)), [a, b] = await Promise.all([montParts(), montBase()]);
        if (sig !== monAn || !isMont()) return;
        mix = await montRender([...a, ...b], S);
        if (sig !== monAn) return;
      } else if (videoSource() === 'timeline') {
        mix = await timeline.mixdown(tlState(), null, PREVIEW_MAX);
      } else mix = await engine.mixdown(state);
      previewAn = analyze(mix, SR, 30);
    } catch (e) { console.warn(e); }
  }, delay);
}

// ------------------------------------------------------------------ player
// a barra de baixo segue a tela: no Editor (e no Vídeo com som do Editor) ela toca a linha do tempo
function playerMode() {
  if (currentTab === 'editor') return 'tl';
  if (currentTab === 'video' && isMont()) return 'mont';
  if (currentTab === 'video' && videoSource() === 'timeline') return 'tl';
  return 'mix';
}
function updatePlayer() {
  const btn = $('#play');
  const mode = playerMode();
  const on = mode === 'tl' ? timeline.playing : mode === 'mont' ? mplay.playing : engine.playing;
  document.body.classList.toggle('player-tl', mode === 'tl');
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-label', on ? 'Pausar' : 'Tocar');
  btn.innerHTML = on ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  if (mode === 'tl') {
    const tl = tlState();
    $('#nowTitle').textContent = '🎚️ Edição (linha do tempo)';
    $('#nowSub').textContent = tl.clips.length ? `${fmtTime(playhead)} / ${fmtTime(totalLen(tl))} · ${tl.clips.length} ${tl.clips.length > 1 ? 'blocos' : 'bloco'}` : 'Linha do tempo vazia';
    return;
  }
  if (mode === 'mont') { const n = state.scene.bg.clips.length; $('#nowTitle').textContent = '🎬 Montagem do vídeo'; $('#nowSub').textContent = `${fmtTime(previewLen())} · ${n} ${n === 1 ? 'cena' : 'cenas'}`; return; }
  $('#nowTitle').textContent = state.presetName || 'Minha mistura';
  const L = engine.loopSamples(state) / SR;
  $('#nowSub').textContent = `Loop de ${fmtTime(L)}${state.music.on ? ' · ' + STYLES[state.music.style].name : ''}`;
}
async function playerClick() {
  if (playerMode() === 'mont') return previewToggle();
  if (playerMode() === 'tl') {
    if (timeline.playing) tlStop(); else await tlPlay();
    updatePlayer(); updateVidPlay();
    return;
  }
  return togglePlay();
}

async function togglePlay() {
  try {
    if (engine.playing || engine.starting) { engine.stop(); } // tocar de novo enquanto prepara = cancelar
    else {
      if (timeline.playing) tlStop();
      stopPreviews();
      $('#play').classList.add('loading');
      await engine.play(state);
      if (state.timer) engine.setTimer(state.timer);
    }
  } catch (e) { console.error(e); toast('Não consegui tocar: ' + e.message); }
  $('#play').classList.remove('loading');
  updatePlayer();
}

engine.on((ev, data) => {
  if (ev === 'busy') $('#busy').classList.toggle('show', data > 0);
  if (ev === 'musicLater') toast('Tocando os sons; a música entra suavemente assim que ficar pronta (só na primeira vez).');
  if (ev === 'timer') $('#timerLeft').textContent = data > 0 ? fmtTime(data) : '';
  if (ev === 'stop' || ev === 'play') updatePlayer();
  if (ev === 'applied') schedulePreviewAnalysis(300);
});

function tickProgress() {
  // parado, a barrinha de progresso não precisa ser recalculada 60×/s (v1.73)
  const idle = !engine.playing && !timeline.playing && !mplay.playing, now = performance.now();
  if (document.hidden || (idle && now - (tickProgress.at || 0) < 300)) { requestAnimationFrame(tickProgress); return; }
  tickProgress.at = now;
  let p = 0;
  if (playerMode() === 'tl') {
    const T = totalLen(tlState()); const pos = timeline.playing ? timeline.position() : playhead;
    p = T > 0 ? Math.min(1, Math.max(0, (pos ?? 0) / T)) : 0;
    if (timeline.playing && (tickProgress.n = (tickProgress.n || 0) + 1) % 15 === 0) { const sub = $('#nowSub'); if (sub) sub.textContent = `${fmtTime(pos ?? 0)} / ${fmtTime(T)}`; }
  } else if (playerMode() === 'mont') p = previewTime() / Math.max(0.1, previewLen());
  else {
    const L = engine.n / SR;
    p = engine.playing ? engine.position() / L : 0;
  }
  const tr = `scaleX(${p.toFixed(4)})`;
  if (tr !== tickProgress.tr) { tickProgress.tr = tr; $('#loopBar').style.transform = tr; }
  requestAnimationFrame(tickProgress);
}

// ------------------------------------------------------------------ MIXER
let mixGroup = 'Chuva', mixQ = '';
const mixOpen = new Set(); // sons com os ajustes finos abertos em "Sua mistura"
const mixOn = () => SOUNDS.filter((s) => state.stems[s.id]?.on);
/** Sons: a biblioteca de um lado (uma lista por vez) e, do outro, só o que está tocando. */
function renderMixer() {
  const root = $('#tab-mixer'); root.innerHTML = '';
  const view = pref('sons', 'sons');
  const go = (v) => { setPref('sons', v); renderMixer(); };
  root.append(projStrip() || '', h('div', { class: 'split' },
    h('div', { class: 'smain' },
      seg([{ v: 'sons', t: 'Sons' }, { v: 'modelos', t: 'Modelos prontos' }, { v: 'presets', t: 'Presets' }, { v: 'meus', t: 'Meus presets' }], view, go, { label: 'De onde começar' }),
      view === 'modelos' ? nichesCard() : view === 'presets' ? presetsCard() : view === 'meus' ? userPresetsCard() : soundsCard()),
    h('aside', { class: 'sside', id: 'mixSide' })));
  renderMixSide();
}
function presetsCard() {
  return card('Presets prontos',
    h('p', { class: 'hint' }, 'Cada preset monta sons, música e visual. Depois ajuste à vontade.'),
    h('div', { class: 'presets' }, PRESETS.map((p) => h('button', { class: 'preset' + (state.presetName === p.name ? ' on' : ''), type: 'button',
      onclick: () => loadPreset(p) }, h('b', {}, p.name), h('small', {}, p.tag + (p.music ? ', com música' : ''))))));
}
function soundsCard() {
  const groups = SOUND_GROUPS.filter((g) => VSOUNDS.some((s) => s.group === g));
  if (!groups.includes(mixGroup) && mixGroup !== '_on') mixGroup = 'Chuva';
  const nOf = (g) => VSOUNDS.filter((s) => s.group === g).length;
  const pick = (v) => { mixGroup = v; mixQ = ''; renderMixer(); };
  const list = h('div', { class: 'sounds' });
  const nav = h('div', { class: 'groupnav' },
    chips([{ v: '_on', t: `Ligados ${mixOn().length}` }, ...groups.map((g) => ({ v: g, t: `${g} ${nOf(g)}` }))], mixGroup, pick, 'small groupchips'),
    h('select', { class: 'groupsel', 'aria-label': 'Grupo de sons', onchange: (e) => pick(e.target.value) },
      [['_on', `Ligados (${mixOn().length})`], ...groups.map((g) => [g, `${g} (${nOf(g)})`])].map(([v, t]) => h('option', { value: v, selected: v === mixGroup }, t))));
  const fill = () => {
    const q = norm(mixQ.trim());
    const shown = q ? VSOUNDS.filter((s) => norm(s.name + ' ' + s.group).includes(q))
      : mixGroup === '_on' ? mixOn() : SOUNDS.filter((s) => s.group === mixGroup && (!s.hidden || state.stems[s.id]?.on));
    nav.classList.toggle('hidden', !!q);
    list.replaceChildren(...(shown.length ? shown.map(soundTile) : [h('p', { class: 'hint' }, q ? 'Nenhum som com esse nome.' : 'Nenhum som ligado ainda. Escolha um grupo e toque nos sons.')]));
  };
  const search = h('input', { type: 'search', class: 'bsearch', placeholder: `Buscar entre ${VSOUNDS.length} sons`, 'aria-label': 'Buscar sons', value: mixQ, oninput: (e) => { mixQ = e.target.value; fill(); } });
  fill();
  return h('section', { class: 'card soundscard' }, search, nav, list);
}
/** O que está tocando: volume, ajustes finos, loop e timer. */
function renderMixSide() {
  const box = $('#mixSide'); if (!box) return;
  const on = mixOn();
  const off = (s) => { state.stems[s.id].on = false; mixOpen.delete(s.id); state.presetName = null; audioChanged(150); renderMixer(); };
  const row = (s) => {
    const st = state.stems[s.id], open = mixOpen.has(s.id);
    const more = h('div', { class: 'mxmore' });
    const fill = () => more.replaceChildren(...(mixOpen.has(s.id) ? soundControls(s.id, st.params, () => { audioChanged(800); }) : []));
    fill();
    const adj = h('button', { type: 'button', class: 'icon-btn', title: 'Ajustes finos', 'aria-label': 'Ajustes de ' + s.name, 'aria-expanded': String(open),
      onclick: () => { mixOpen.has(s.id) ? mixOpen.delete(s.id) : mixOpen.add(s.id); adj.setAttribute('aria-expanded', String(mixOpen.has(s.id))); fill(); } }, icon('ajustes'));
    return h('div', { class: 'mxrow', 'data-sid': s.id },
      h('span', { class: 'mxi', 'aria-hidden': 'true' }, s.icon), h('b', {}, s.name), adj,
      h('button', { type: 'button', class: 'icon-btn', title: 'Desligar', 'aria-label': 'Desligar ' + s.name, onclick: () => off(s) }, '✕'),
      slider('Volume de ' + s.name, st.vol, 0, 1, 0.01, (v) => setStemVol(s, v)), more);
  };
  const L = fmtTime(engine.loopSamples(state) / SR);
  box.replaceChildren(
    h('section', { class: 'card mixcard' }, h('h3', {}, 'Sua mistura', on.length ? h('span', { class: 'count' }, String(on.length)) : null),
      on.length ? h('div', { class: 'mxlist' }, on.map(row)) : h('p', { class: 'hint' }, 'Toque num som da biblioteca para ele entrar aqui. Dá para misturar quantos quiser.'),
      state.music.on ? h('button', { type: 'button', class: 'mxmus', onclick: () => showTab('musica') }, icon('musica'), h('span', {}, 'Música: ' + STYLES[state.music.style].name), h('i', {}, 'Ajustar')) : null,
      h('button', { class: 'btn ghost small', type: 'button', title: 'Gera outra versão (gotas, ondas e pássaros em outros lugares), para não repetir o mesmo áudio entre vídeos', onclick: () => { state.seed = Math.floor(Math.random() * 1e9); audioChanged(); toast('Nova variação dos sons de natureza'); } }, icon('dado'), 'Nova variação dos sons')),
    h('details', { class: 'fold', open: pref('sonsLoop', false), ontoggle: (e) => setPref('sonsLoop', e.currentTarget.open) }, h('summary', {}, 'Duração do loop', h('em', {}, L)),
      state.music.on ? h('p', { class: 'hint' }, `Com a música ligada, o loop acompanha os compassos dela (${L}).`)
        : select('Duração do loop', [30, 45, 60, 90, 120, 180, 240].map((v) => ({ v, t: fmtTime(v) })), state.loopSec, (v) => { state.loopSec = +v; audioChanged(); setTimeout(renderMixSide, 0); })),
    h('details', { class: 'fold', open: pref('sonsTimer', false), ontoggle: (e) => setPref('sonsTimer', e.currentTarget.open) }, h('summary', {}, 'Timer para dormir', h('em', {}, state.timer ? (state.timer >= 60 ? state.timer / 60 + ' h' : state.timer + ' min') : 'desligado')), timerCard()),
    editorCard('sons'));
}
function setStemVol(snd, v) {
  state.stems[snd.id].vol = v;
  // o mesmo volume aparece no som e em "Sua mistura" (no tablet os dois ficam à vista): um acompanha o outro
  document.querySelectorAll(`#tab-mixer [data-sid="${snd.id}"] > .ctl`).forEach((c) => {
    const i = c.querySelector('input'); if (i === document.activeElement && +i.value === v) return;
    i.value = v; c.querySelector('.val').textContent = Math.round(v * 100) + '%';
  });
  if (engine.playing && engine.gains.get(snd.id)) engine.gains.get(snd.id).gain.setTargetAtTime(v, engine.ctx.currentTime, 0.05);
  save(); audioChanged(500);
}

// ---------- Levar o que está tocando (Sons / Música) para o Editor (v1.39.1)
/** what: 'sons' | 'musica' | 'tudo'. Cada som ligado vira uma faixa própria; a música vira outra. Nada é apagado. */
async function sendToEditor(what = 'tudo') {
  const sons = what === 'musica' ? [] : SOUNDS.filter((s) => state.stems[s.id]?.on && state.stems[s.id].vol > 0);
  const withMusic = what !== 'sons' && state.music.on;
  if (!sons.length && !withMusic) { toast(what === 'musica' ? 'Ligue a música primeiro.' : 'Ligue pelo menos um som primeiro.'); return; }
  const dest = await askEditorDest();
  if (!dest) return;
  const fresh = dest === 'new' ? await startFreshProject(withMusic ? 'Nova música' : 'Nova mistura') : null;
  const tl = tlState();
  const start = tl.clips.length ? Math.ceil(totalLen(tl)) : 0; // se já houver algo, entra depois do que existe
  const free = tl.tracks.filter((t) => !tl.clips.some((c) => c.track === t.id));
  const nextTrack = (name) => {
    let tr = start === 0 ? free.shift() : null;
    if (!tr) { tr = { id: newId(), name, vol: 1, mute: false }; tl.tracks.push(tr); } else tr.name = name;
    return tr.id;
  };
  const TARGET = 120; // cerca de 2 minutos; depois é só esticar o bloco no Editor
  const made = [];
  if (withMusic) {
    const c = newMusicClip(state.music, nextTrack('Música'), start);
    c.vol = Math.min(1, state.music.vol ?? 0.8);
    c.reps = Math.max(1, Math.round(TARGET / loopSeconds(state.music)));
    made.push(c);
  }
  for (const snd of sons) {
    const st = state.stems[snd.id];
    const c = newSoundClip(snd.id, nextTrack(snd.name.slice(0, 24)), start);
    c.params = JSON.parse(JSON.stringify(st.params || c.params));
    c.vol = Math.min(1, st.vol);
    c.seed = (state.seed || 1) % 1e6;
    c.reps = Math.max(1, Math.round(TARGET / c.loopSec));
    made.push(c);
  }
  tl.clips.push(...made);
  selClipId = made[0].id; selTrackId = made[0].track; playhead = start;
  engine.stop();
  fitZoom(tl); save();
  showTab('editor');
  const msg = `${made.length} ${made.length === 1 ? 'bloco levado' : 'blocos levados'} para o Editor${start ? ' (depois do que já existia)' : ''}. Toque ▶ Tocar.`;
  if (fresh) freshToast(fresh, msg); else toast(msg);
}

// ---------- Levar para o Editor: juntar ao projeto aberto ou começar outro (v1.41.0)
/** Só pergunta quando o Editor já tem blocos. Resolve 'add' | 'new' | null (desistiu). */
function askEditorDest() {
  const tl = tlState();
  if (!tl.clips.length) return Promise.resolve('add');
  const name = curMeta()?.name || 'este projeto';
  const n = tl.clips.length;
  return new Promise((res) => {
    let done = false;
    const fin = (v) => { if (done) return; done = true; m.remove(); window.removeEventListener('keydown', esc, true); res(v); };
    const opt = (icon, title, sub, v) => h('button', { type: 'button', class: 'destopt', onclick: () => fin(v) },
      h('span', { class: 'destico', 'aria-hidden': 'true' }, icon), h('span', { class: 'desttxt' }, h('b', {}, title), h('small', {}, sub)));
    const m = h('div', { class: 'modal destmodal', role: 'dialog', 'aria-label': 'Levar para o Editor', onclick: (e) => { if (e.target === m) fin(null); } },
      h('div', { class: 'modalbox' },
        h('div', { class: 'row' }, h('h3', {}, 'Levar para o Editor'), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: () => fin(null) }, '✕')),
        h('p', { class: 'hint' }, `O projeto "${name}" já tem ${n} ${n === 1 ? 'bloco' : 'blocos'} (${fmtTime(totalLen(tl))}). O que você prefere?`),
        h('div', { class: 'destopts' },
          opt('➕', 'Adicionar a este projeto', 'entra junto com o que já existe', 'add'),
          opt('✨', 'Começar um projeto novo', `"${name}" fica guardado do jeito que está em 📁 Meus projetos`, 'new'))));
    // captura na janela: assim o Esc fecha só esta pergunta, e não o Estúdio que está por trás
    const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fin(null); } };
    window.addEventListener('keydown', esc, true);
    document.body.append(m);
    setTimeout(() => m.querySelector('.destopt')?.focus(), 30);
  });
}
/** Abre um projeto novo com a linha do tempo e o vídeo vazios. Sons, música e Estúdio continuam como estão
 * (são a origem do que está sendo levado). O projeto anterior é salvo antes (flushProject em newProject). */
async function startFreshProject(base = 'Novo projeto') {
  const prev = { id: curProj, name: curMeta()?.name || 'projeto anterior' };
  const s = JSON.parse(JSON.stringify(state));
  const d = defaultState();
  s.timeline = emptyTimeline();
  s.scene = d.scene; s.pub = {}; delete s.exp;
  if (s.link) { for (const st of Object.values(s.stems)) st.on = false; s.music = { ...s.music, on: false }; s.presetName = null; }
  const p = await newProject(base, s);
  return { prev, id: p.id, name: p.name };
}
/** Aviso com "Desfazer": volta ao projeto anterior e apaga o novo. */
function freshToast(fresh, extra = '') {
  toastAct(`Projeto novo "${fresh.name}" criado. ${extra} O anterior, "${fresh.prev.name}", ficou salvo em 📁.`, 'Desfazer', async () => {
    if (!projIndex.some((p) => p.id === fresh.prev.id)) { toast('O projeto anterior não está mais aqui.'); return; }
    await switchTo(fresh.prev.id);
    await deleteProject(fresh.id);
    if (currentTab === 'editor') renderEditor();
    toast(`De volta ao projeto "${fresh.prev.name}".`);
  }, 9000);
}
/** Situação de cada etapa do projeto, mostrada na navegação (v1.99: antes era uma faixa repetida no topo de cada tela). */
function navStatus() {
  const tl = tlState();
  const sons = SOUNDS.filter((x) => state.stems[x.id]?.on && state.stems[x.id].vol > 0).length;
  const projs = tl.clips.filter((c) => c.kind === 'proj').length;
  const arts = Object.values(state.canal?.capa || {}).filter((d) => d?.W).length;
  return {
    mixer: [sons ? `${sons} ${sons === 1 ? 'som' : 'sons'}` : 'nenhum som', !!sons],
    musica: [state.music.on ? (STYLES[state.music.style]?.name || 'ligada') : 'desligada', !!state.music.on],
    editor: [tl.clips.length ? `${tl.clips.length} ${tl.clips.length === 1 ? 'bloco' : 'blocos'}, ${fmtTime(totalLen(tl))}` : 'vazio', !!tl.clips.length],
    video: [isMont() ? `${state.scene.bg.clips.length} ${state.scene.bg.clips.length === 1 ? 'cena' : 'cenas'}` : projs ? `${projs + 1} projetos` : videoSource() === 'timeline' ? 'som do Editor' : 'loop dos sons', !!(state.scene.bg.mediaId || isMont() || state.scene.layers.length)],
    imagem: [arts ? `${arts} ${arts === 1 ? 'arte' : 'artes'}` : 'capas e artes', !!arts],
  };
}
let navT = 0;
function navSoon() { if (!navT) navT = setTimeout(() => { navT = 0; if (state) drawNav(navStatus()); }, 120); }
/** Aviso no topo da tela, só para projetos antigos que ainda têm Sons/Música separados do Editor. */
function projStrip() {
  return state.link ? null : h('section', { class: 'pstrip unlinked' },
    h('div', { class: 'punlink' },
      h('small', {}, 'Este projeto é de uma versão anterior: Sons e Música ainda estão separados do Editor.'),
      h('button', { class: 'btn small', type: 'button', onclick: confirmEnableLink }, '🔗 Ligar tudo')));
}
function confirmEnableLink() {
  modal('Ligar Sons, Música e Editor?', h('div', {},
    h('p', {}, 'Os sons ligados e a música deste projeto passam a ser faixas do Editor, e o que você mudar num lado aparece no outro.'),
    h('p', { class: 'hint' }, 'Os blocos que você já tinha levado para o Editor são reaproveitados: nada é duplicado nem apagado. Dá para desfazer com ↶.')),
  [{ t: 'Agora não' }, { t: '🔗 Ligar', primary: true, fn: () => { enableLink(); } }]);
}
function editorCard(what) {
  const isMus = what === 'musica';
  if (state.link) {
    return h('section', { class: 'card toeditor linked' },
      h('div', { class: 'toeditor-row' },
        h('small', { class: 'grow' }, isMus ? 'A música já é uma faixa no Editor. O que você muda aqui muda lá.'
          : 'Cada som ligado já é uma faixa no Editor. O que você muda aqui muda lá.'),
        h('button', { class: 'btn small', type: 'button', onclick: () => { engine.stop(); showTab('editor'); } }, 'Ver no Editor')));
  }
  return h('section', { class: 'card toeditor' },
    h('div', { class: 'toeditor-row' },
      h('div', { class: 'grow' }, h('b', {}, isMus ? 'Gostou desta música?' : 'Gostou desta mistura?'),
        h('small', {}, isMus ? 'Leve para o Editor e continue criando: cortar, alongar, juntar com sons e outras músicas.'
          : 'Leve para o Editor: cada som vira uma faixa que você pode cortar, alongar e misturar com música.')),
      h('button', { class: 'btn primary', type: 'button', onclick: () => sendToEditor(isMus ? 'musica' : 'tudo') }, '✏️ Continuar no Editor')),
    !isMus && state.music.on ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => sendToEditor('sons') }, 'Levar só os sons (sem a música)') : null);
}

function soundTile(snd) {
  const s = state.stems[snd.id];
  const tile = h('div', { class: 'sound' + (s.on ? ' on' : ''), 'data-sid': snd.id });
  const btn = h('button', { class: 'sicon', type: 'button', 'aria-pressed': s.on, onclick: () => {
    s.on = !s.on; tile.classList.toggle('on', s.on); btn.setAttribute('aria-pressed', s.on); state.presetName = null; audioChanged(150);
    renderMixSide(); mixCount();
  } }, h('span', { class: 'emo' }, snd.icon), h('span', { class: 'nm' }, snd.name));
  const vol = slider('Volume', s.vol, 0, 1, 0.01, (v) => {
    if (!s.on && v > 0) { s.on = true; tile.classList.add('on'); btn.setAttribute('aria-pressed', true); renderMixSide(); mixCount(); }
    setStemVol(snd, v);
  });
  // no celular o volume e os ajustes ficam no próprio som ligado; no PC, no painel "Sua mistura" (CSS)
  const more = h('details', { ontoggle: () => { if (more.open && more.children.length === 1) more.append(...soundControls(snd.id, s.params, () => audioChanged(800))); } }, h('summary', {}, 'Ajustes'));
  tile.append(btn, vol, more);
  return tile;
}
/** Atualiza só o contador "Ligados" (sem redesenhar a lista e perder a rolagem). */
function mixCount() {
  const n = mixOn().length, c = $('#tab-mixer .groupchips .chip'), o = $('#tab-mixer .groupsel option');
  if (c) c.textContent = `Ligados ${n}`;
  if (o) o.textContent = `Ligados (${n})`;
}

const FMT = {
  st: (v) => (v > 0 ? '+' : '') + v + ' st', db: (v) => (v > 0 ? '+' : '') + v + ' dB',
  pan: (v) => (Math.abs(v) < 0.03 ? 'centro' : v < 0 ? 'E ' + Math.round(-v * 100) + '%' : 'D ' + Math.round(v * 100) + '%'),
  hz: (v) => v.toFixed(1).replace('.0', '') + ' Hz',
};

/** Controles de edição de um som (próprios + altura, graves, agudos, posição, abertura, variação). */
const WAVE_BANDS = [[0, 4, 'Delta', 'sono profundo'], [4, 8, 'Theta', 'meditação, transe'], [8, 13, 'Alfa', 'relaxar, calma'], [13, 30, 'Beta', 'foco, atenção'], [30, 1e9, 'Gama', 'concentração']];
const bandOf = (d) => WAVE_BANDS.find(([a, b]) => d >= a && d < b) || WAVE_BANDS[0];
const hzTxt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',') + ' Hz';
/** Campo de frequência livre (digitar) com botões − / + e lista de atalhos. */
function hzField(label, value, min, max, step, onCh, presets) {
  const inp = h('input', { type: 'number', inputmode: 'decimal', min, max, step: 'any', value: Math.round(value * 100) / 100, 'aria-label': label + ' em Hz', class: 'hzin',
    onchange: (e) => { const v = Math.max(min, Math.min(max, parseFloat(String(e.target.value).replace(',', '.')) || value)); e.target.value = v; onCh(v); } });
  const nudge = (d) => { const v = Math.max(min, Math.min(max, Math.round(((parseFloat(inp.value) || value) + d) * 100) / 100)); inp.value = v; onCh(v); };
  return h('label', { class: 'ctl hzctl' }, h('span', { class: 'lbl' }, label),
    h('div', { class: 'hzrow' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Diminuir', onclick: (e) => { e.preventDefault(); nudge(-step); } }, '−'), inp, h('span', { class: 'hzu' }, 'Hz'),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Aumentar', onclick: (e) => { e.preventDefault(); nudge(step); } }, '+'),
      presets ? h('select', { class: 'hzpre', 'aria-label': 'Atalhos de ' + label, onchange: (e) => { if (e.target.value === '') return; const v = parseFloat(e.target.value); inp.value = v; onCh(v); e.target.value = ''; } },
        h('option', { value: '' }, 'atalhos…'), presets.map((o) => h('option', { value: o.v }, o.t))) : null));
}
/** Binaural: frequência livre em cada ouvido; mostra a diferença e o tipo de onda. */
function binauralControls(params, onChange) {
  params.freq ??= 432; params.beat ??= 6;
  const info = h('div', { class: 'bninfo' });
  const show = () => {
    const L = params.freq, R = params.freq + params.beat, d = Math.abs(params.beat), [, , nm, use] = bandOf(d);
    info.replaceChildren(h('b', {}, `Diferença: ${hzTxt(d)} → ${nm}`), h('small', {}, ` (${use})`),
      ...(d > 40 ? [h('small', { class: 'warn' }, ' · acima de 40 Hz o efeito binaural praticamente some')] : []));
    for (const b of bandsRow.children) b.classList.toggle('on', +b.dataset.v === Math.round(d * 100) / 100);
    rightEl.querySelector('input').value = Math.round(R * 100) / 100;
  };
  const leftEl = hzField('Ouvido esquerdo', params.freq, 20, 1500, 1, (v) => { const R = params.freq + params.beat; params.freq = v; params.beat = Math.round((R - v) * 100) / 100; show(); onChange(); }, FREQS);
  const rightEl = hzField('Ouvido direito', params.freq + params.beat, 20, 1540, 1, (v) => { params.beat = Math.round((v - params.freq) * 100) / 100; show(); onChange(); });
  const bandsRow = h('div', { class: 'chips bnchips' }, BEATS.map((b) => h('button', { type: 'button', class: 'chip small', 'data-v': b.v, onclick: () => { params.beat = b.v; show(); onChange(); } }, b.t)));
  show();
  return [h('p', { class: 'hint' }, 'Cada ouvido recebe um tom. O cérebro "ouve" a diferença entre eles como uma pulsação. Use fones de ouvido.'),
    h('div', { class: 'grid2' }, leftEl, rightEl), info,
    h('span', { class: 'lbl' }, 'Atalho: escolher a onda (ajusta o ouvido direito)'), bandsRow];
}
function soundControls(id, params, onChange) {
  if (id === 'binaural') {
    const els = binauralControls(params, onChange);
    els.push(h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { params.v = ((params.v | 0) + 1) % 1000; onChange(); toast('Nova variação deste som'); } }, '🎲 Variação'),
      h('button', { class: 'btn ghost', type: 'button', onclick: (e) => { params.freq = 432; params.beat = 6; params.v = 0; onChange(); currentTab === 'editor' ? renderEditor() : renderMixer(); } }, 'Restaurar')));
    return els;
  }
  const els = controlsFor(id).map((c) => (c.type === 'select' && (c.options === FREQS || c.options === BEATS))
    ? hzField(c.label, params[c.key] ?? c.def, c.options === BEATS ? 0.5 : 20, c.options === BEATS ? 100 : 1500, c.options === BEATS ? 0.5 : 1, (v) => { params[c.key] = v; onChange(); }, c.options)
    : c.type === 'select'
    ? select(c.label, c.options, params[c.key], (v) => { params[c.key] = isNaN(+v) ? v : parseFloat(v); onChange(); })
    : slider(c.label, params[c.key] ?? c.def, c.min ?? 0, c.max ?? 1, c.step ?? 0.05, (v) => { params[c.key] = v; onChange(); }, FMT[c.fmt]));
  els.push(h('div', { class: 'row' },
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { params.v = ((params.v | 0) + 1) % 1000; onChange(); toast('Nova variação deste som'); } }, '🎲 Variação'),
    h('button', { class: 'btn ghost', type: 'button', onclick: (e) => { for (const c of controlsFor(id)) params[c.key] = c.def; params.v = 0; onChange(); e.target.closest('details')?.parentElement && (currentTab === 'editor' ? renderEditor() : renderMixer()); } }, 'Restaurar')));
  return els;
}

function timerCard() {
  return card('Timer para dormir',
    chips([0, 15, 30, 45, 60, 90, 120, 240, 480].map((v) => ({ v, t: v ? (v >= 60 ? v / 60 + ' h' : v + ' min') : 'Desligado' })), state.timer || 0, (v) => {
      state.timer = v; save(); renderMixer();
      if (engine.playing) engine.setTimer(v);
      toast(v ? `O som vai diminuir e parar em ${v} min` : 'Timer desligado');
    }),
    h('p', { class: 'hint' }, 'O volume diminui suavemente nos últimos 30 segundos.'));
}

function userPresetsCard() {
  const list = h('div', { class: 'upresets' }, h('span', { class: 'hint' }, 'Carregando…'));
  db.all('presets').then((items) => {
    list.innerHTML = '';
    if (!items.length) list.append(h('p', { class: 'hint' }, 'Nenhum preset salvo ainda.'));
    for (const [name, data] of items) {
      list.append(h('div', { class: 'urow' },
        h('button', { class: 'chip', type: 'button', onclick: () => { loadUserPreset(name, data); } }, name),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Apagar ' + name, onclick: async () => { if (confirmInline(name)) { await db.del('presets', name); renderMixer(); } } }, '✕')));
    }
  });
  const inp = h('input', { type: 'text', placeholder: 'Nome do preset', maxlength: 40 });
  return card('Meus presets', h('div', { class: 'row' }, inp, h('button', { class: 'btn', type: 'button', onclick: async () => {
    const name = inp.value.trim() || state.presetName || 'Minha mistura';
    const copy = JSON.parse(JSON.stringify(state));
    await db.set('presets', name, copy); toast('Preset salvo: ' + name); renderMixer();
  } }, 'Salvar')), list);
}
/** Preset salvo (pode ser de uma versão antiga do app): entra atualizado e sem apagar o que já está no Editor. */
function loadUserPreset(name, data) {
  const keepTl = tlState().clips.length > 0;
  const next = migrate(JSON.parse(JSON.stringify(data)));
  next.presetName = name; next.pub = state.pub || {};
  if (state.exp) next.exp = state.exp;
  if (keepTl) { next.timeline = state.timeline; next.link = state.link; }
  state = next;
  linkLoad(); afterLoad(); loadBg().then(() => { if (currentTab === 'video') renderVideo(); });
  toast('Preset carregado' + (keepTl ? '. A linha do tempo do projeto foi mantida.' : ''));
}
const pendingDelete = new Set();
function confirmInline(name) {
  if (pendingDelete.has(name)) { pendingDelete.delete(name); return true; }
  pendingDelete.add(name); toast('Toque de novo em ✕ para apagar "' + name + '"'); setTimeout(() => pendingDelete.delete(name), 4000);
  return false;
}

function loadPreset(p) {
  state = presetState(p, state);
  afterLoad();
  toast('Preset: ' + p.name + (engine.playing ? '' : ' — toque ▶ para ouvir'));
}

function afterLoad() {
  save(); renderAll(); audioChanged(50);
}

// ------------------------------------------------------------------ MÚSICA
function renderMusic() {
  const root = $('#tab-musica'); root.innerHTML = '';
  const m = state.music;
  const changed = (d = 700) => { state.presetName = null; audioChanged(d); };
  const nowTxt = () => `${KEYS[m.key]}, ${m.bars} compassos, ${fmtTime(loopSeconds(m))}`;
  const now = h('small', {}, nowTxt());
  const T = {}; // conteúdo de cada aba; só a aberta vai para a tela
  const styleBtn = ([id, st]) => h('button', { type: 'button', class: 'style' + (m.style === id ? ' on' : ''),
      onclick: () => { const keep = { vol: m.vol, on: true }; state.music = { ...defaultMusic(id), ...keep }; changed(100); renderMusic(); } },
    h('b', {}, st.name), h('small', {}, st.uso));
  const packOf = (id, st) => st.pack || (id === 'lofi' ? 'lofi' : '');
  // um pacote de estilos por vez; começa no do estilo em uso
  const packs = [...Object.entries(PACKS).map(([v, P]) => ({ v, t: P.icon + ' ' + P.name })), { v: '_', t: 'Outros estilos' }];
  const curPack = PACKS[packOf(m.style, STYLES[m.style])] ? packOf(m.style, STYLES[m.style]) : '_';
  if (musPack.style !== m.style) { musPack.style = m.style; musPack.v = curPack; }
  T.estilo = () => card('Estilo',
    chips(packs, musPack.v, (v) => { musPack.v = v; renderMusic(); }, 'small packchips'),
    h('div', { class: 'styles' }, Object.entries(STYLES).filter(([id, st]) => (PACKS[packOf(id, st)] ? packOf(id, st) : '_') === musPack.v).map(styleBtn)));
  if (STYLES[m.style].drums && m.parts.drums) {
    const kitName = (k) => KITS[k]?.name || { lofi: 'Lo-fi sintetizado', boombap: 'Boom bap sintetizado', rnb: 'R&B', foco: 'Foco (bem leve)', transe: 'Transe', rock: 'Rock', trap: 'Trap', latino: 'Latino' }[k] || k;
    const packK = Object.keys(DRUMS).filter((k) => PACKS[KITS[k]?.style]);
    T.batida = () => card('Batida',
      h('p', { class: 'hint' }, 'Troque o ritmo, a cor do som da bateria (vinil, fita, rádio…), a afinação e o balanço. O instrumento da bateria fica na aba Instrumentos.'),
      select('Ritmo', [{ v: '', t: 'Do estilo: ' + kitName(STYLES[m.style].drums) }, ...packK.map((k) => ({ v: k, t: PACKS[KITS[k].style].icon + ' ' + kitName(k) })), ...Object.keys(DRUMS).filter((k) => !packK.includes(k)).map((k) => ({ v: k, t: kitName(k) }))], m.drums || '', (v) => { if (v) m.drums = v; else delete m.drums; changed(); }),
      select('Cor do som da bateria', [{ v: '', t: 'Do ritmo' }, ...Object.entries(KIT_COLORS).map(([v, c]) => ({ v, t: c.name }))], m.kitColor ?? '', (v) => { if (v === '') delete m.kitColor; else m.kitColor = v; changed(); }),
      select('Afinação da bateria', [[-7, 'Bem grave'], [-5, 'Grave'], [-3, 'Um pouco grave'], [-1, 'Levemente grave'], [0, 'Original'], [2, 'Agudo'], [4, 'Bem agudo']].map(([v, t]) => ({ v, t })), m.kitPitch ?? 0, (v) => { m.kitPitch = +v; changed(); }),
      slider('Balanço (swing)', m.swing ?? STYLES[m.style].swing ?? 0, 0, 0.8, 0.01, (v) => { m.swing = v; changed(900); }, (v) => (v < 0.05 ? 'reto' : v < 0.35 ? 'leve' : v < 0.6 ? 'médio' : 'forte')));
  } else T.batida = () => card('Batida', h('p', { class: 'hint' }, `O estilo ${STYLES[m.style].name} não usa bateria. Para ter batida, escolha um estilo com ritmo, como os dos pacotes Lo-fi ou Trap.`));
  T.composicao = () => card('Tom e tamanho',
    h('div', { class: 'grid2' },
      select('Tom', KEYS.map((k, i) => ({ v: i, t: k })), m.key, (v) => { m.key = +v; now.textContent = nowTxt(); changed(); }),
      select('Afinação', [{ v: 440, t: 'Lá = 440 Hz (padrão)' }, { v: 432, t: 'Lá = 432 Hz' }], m.tune || 440, (v) => { m.tune = +v; changed(); }),
      select('Compassos no loop', (STYLES[m.style].fixedBars || [4, 8, 16, 32]).map((v) => ({ v, t: `${v} compassos` })), m.bars, (v) => { m.bars = +v; now.textContent = nowTxt(); changed(); renderMixer(); })),
    h('p', { class: 'hint' }, 'Esta composição é a semente ' + m.seed + '. O botão Nova variação sorteia outra.'));
  T.instrumentos = () => card('Instrumentos',
    h('div', { class: 'parts' }, Object.entries(m.parts).map(([k, p]) => h('div', { class: 'part' + (p.on ? '' : ' off') },
      toggle(PART_NAMES[k], p.on, (v) => { p.on = v; changed(); renderMusic(); }),
      p.inst ? select('Instrumento', Object.entries(INSTRUMENTS).map(([v, t]) => ({ v, t })), p.inst, (v) => { p.inst = v; musicPartSound(p, v); changed(); }) : null,
      p.inst ? h('button', { class: 'chip small sndmk', type: 'button', title: 'Descreva o som e a IA cria o instrumento',
        onclick: () => openSoundMaker({ label: 'Usar em ' + PART_NAMES[k], onUse: (d) => { p.inst = d.id; p.on = true; musicPartSound(p, d.id); changed(100); renderMusic(); toast(`"${d.name}" agora toca em ${PART_NAMES[k]}.`); } }) }, '✨ Criar som com IA') : null,
      slider('Volume', p.vol, 0, 1, 0.01, (v) => { p.vol = v; changed(1000); })))));
  T.efeito = () => card('Efeito',
    chips(Object.entries(FX_PRESETS).map(([v, f]) => ({ v, t: f.name })), m.fx.preset, (v) => { m.fx = { ...FX_PRESETS[v], preset: v }; changed(100); renderMusic(); }),
    slider('Lo-fi (vinil, fita, chiado)', m.fx.lofi, 0, 1, 0.01, (v) => { m.fx.lofi = v; m.fx.preset = null; changed(1000); }),
    slider('Espaço (reverb)', m.fx.space, 0, 1, 0.01, (v) => { m.fx.space = v; m.fx.preset = null; changed(1000); }),
    slider('Calor (saturação)', m.fx.warmth, 0, 1, 0.01, (v) => { m.fx.warmth = v; m.fx.preset = null; changed(1000); }),
    slider('Brilho', m.fx.bright, 0, 1, 0.01, (v) => { m.fx.bright = v; m.fx.preset = null; changed(1000); }));
  const TABS = [['estilo', 'Estilo'], ['instrumentos', 'Instrumentos'], ['batida', 'Batida'], ['composicao', 'Tom e tamanho'], ['efeito', 'Efeito']];
  const cur = T[pref('musica')] ? pref('musica') : 'estilo';
  root.append(projStrip() || '', h('div', { class: 'split music' + (m.on ? '' : ' musoff') },
    h('div', { class: 'smain' },
      seg(TABS.map(([v, t]) => ({ v, t, n: v === 'instrumentos' ? Object.values(m.parts).filter((p) => p.on).length : 0 })), cur, (v) => { setPref('musica', v); renderMusic(); }, { label: 'Partes da música' }),
      T[cur]()),
    h('aside', { class: 'sside' },
      h('section', { class: 'card muscard' },
        toggle('Música ligada', m.on, (v) => { m.on = v; changed(100); renderMusic(); renderMixer(); }, 'big'),
        h('div', { class: 'musnow' }, h('b', {}, STYLES[m.style].name), now),
        h('button', { class: 'btn varbtn', type: 'button', onclick: () => { m.seed = Math.floor(Math.random() * 1e9); changed(50); renderMusic(); toast('Nova variação: outros acordes, melodia e ritmo'); } }, icon('dado'), 'Nova variação'),
        slider('Velocidade (BPM)', m.bpm, 40, 140, 1, (v) => { m.bpm = v; now.textContent = nowTxt(); changed(900); }, (v) => v + ' BPM'),
        slider('Volume da música', m.vol, 0, 1, 0.01, (v) => { m.vol = v; if (engine.playing && engine.gains.get('music')) engine.gains.get('music').gain.setTargetAtTime(v, engine.ctx.currentTime, 0.05); save(); })),
      h('section', { class: 'card studiocard' }, h('h3', {}, 'Compor nota por nota'),
        h('p', { class: 'hint' }, 'No Estúdio você escolhe os instrumentos, desenha as notas e monta o ritmo.'),
        h('button', { class: 'btn', type: 'button', onclick: openStudioUI }, icon('estudio'), 'Abrir o estúdio')),
      m.on ? editorCard('musica') : null)));
}
const musPack = { style: null, v: null };

// ------------------------------------------------------------------ VÍDEO (editor estilo app de vídeo)
let previewCanvas, previewCtx, previewStart = performance.now();
// ---------- v2.0: som da montagem por cenas (cenas + narração/áudios + música do projeto, que abaixa na fala)
const mplay = new MontPlayer(() => engine.ensureCtx());
let monRun = 0, monAn = 0, monBaseMem = null, monReplay = 0;
async function audioFile(id) { const it = (await db.get('audio', id)) || ((await fetchMissingMedia('audio', id)) ? await db.get('audio', id) : null); return it ? new File([it.blob], it.name || 'audio', { type: it.type || it.blob.type }) : null; }
const montParts = () => montSceneParts(state.scene.bg.clips, state.scene.bg.mont, { media: mediaFile, audio: async (id) => (await audioFile(id)) || (onMissingAudio(state.scene.bg.mont.aud.find((a) => a.ref === id) || {}), null) });
/** A música e os sons do projeto como uma parte da montagem ([] = sem som no projeto ou desligado). */
async function montBase() {
  const mont = state.scene.bg.mont, clips = state.scene.bg.clips, S = montTotal(clips), tl = videoSource() === 'timeline';
  if (mont.baseOn === false || (tl ? !tlState().clips.length : !state.music.on && !Object.values(state.stems).some((x) => x.on))) return [];
  const T = tl ? totalLen(tlState()) : 0, max = tl && T > S ? Math.ceil(S / 30) * 30 : null;
  const { scene, exp: e0, pub, canal, aspect, mastering, master, timer, ...snd } = state, { zoom, snap, metro, ruler, region, marks, ...music } = tl ? tlState() : {}, sig = JSON.stringify([tl, max, tl ? music : snd]); // zoom, metrônomo e marcadores não mudam o som
  if (monBaseMem?.sig !== sig) { const m = (monBaseMem = { sig, p: tl ? timeline.mixdown(tlState(), null, max || undefined) : engine.mixdown(state) }); m.p.catch(() => { if (monBaseMem === m) monBaseMem = null; }); }
  const mem = monBaseMem, miss = tlMiss, data = await mem.p;
  if (tl && tlMiss !== miss && monBaseMem === mem) monBaseMem = null; // faltou um áudio: monta de novo quando ele chegar
  return [{ k: 'base', t: 0, d: mont.baseLoop === false ? Math.min(S, data[0].length / SR) : S, data, env: baseEnv(clips, mont, S), loop: mont.baseLoop !== false }];
}
async function montPlay(t) {
  if (engine.playing || engine.starting) engine.stop(); if (timeline.playing) tlStop(); stopPreviews();
  const run = ++monRun, S = previewLen(); let got = 0; const list = [], add = (l) => { got++; if (run !== monRun) return; list.push(...l); if (mplay.playing) l.forEach((p) => mplay.add(p)); };
  const jobs = [montParts(), montBase()].map((p) => p.then(add).catch((e) => { got++; console.warn('som da montagem', e); }));
  $('#vidPlay')?.classList.add('loading');
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 1500))]); // o que demorar entra depois, no ponto certo
  $('#vidPlay')?.classList.remove('loading'); if (run !== monRun || currentTab !== 'video' || !isMont()) return;
  await mplay.play(list.slice(), S, t, () => { vid.scrub = Math.max(0, S - 0.04); updatePlayer(); updateVidPlay(); });
  if (got < 2) toast('Tocando. A música do projeto entra assim que ficar pronta (só na primeira vez).');
  updatePlayer();
}
function montStop() { monRun++; mplay.stop(); $('#vidPlay')?.classList.remove('loading'); updatePlayer(); }
/** O som da montagem mudou: refaz a análise e, se estava tocando, continua do mesmo ponto com o som novo. */
function montSound() {
  schedulePreviewAnalysis(700); if (!mplay.playing) return;
  clearTimeout(monReplay); monReplay = setTimeout(() => { if (mplay.playing && isMont()) montPlay(Math.min(mplay.position() ?? 0, previewLen() - 0.1)); }, 250);
}
const vid = { cat: 'lista', fxGroup: 'Todos', sel: null };
const VCATS = [['lista', '📋', 'No vídeo'], ['cenas', '🎬', 'Cenas'], ['msom', '🎙️', 'Narração e áudios'], ['auto', '⚡', 'Automático'], ['fundo', '🌄', 'Fundo'], ['editar', '✂️', 'Editar mídia'], ['movimento', '🎥', 'Movimento'], ['texto', '🔤', 'Texto'], ['formas', '🔷', 'Formas'], ['imagens', '🖼️', 'Inserir imagem'],
  ['efeitos', '✨', 'Efeitos'], ['filtros', '🎨', 'Filtros'], ['reativos', '〰️', 'Visualizador'], ['modelos', '🧩', 'Modelos e cenas'], ['ajustes', '🎚️', 'Cor e luz'], ['audio', '🎵', 'Áudio'], ['usados', '🧾', 'Usados'], ['ia', '🪄', 'Assistente IA'], ['canal', '🐇', 'Canal']];
// v1.72: um painel só. A barra de ferramentas escolhe o que o painel mostra; um item escolhido (na prévia,
// na linha do tempo ou na lista "No vídeo") sempre abre os controles dele nesse mesmo painel.
// v1.99: 16 ferramentas viraram 8 lugares na barra; as parecidas dividem o mesmo painel, em abas no topo dele.
const VNAV = [['lista', 'camadas', 'No vídeo', ['lista', 'usados']], ['cenas', 'video', 'Cenas', ['cenas', 'msom', 'auto']], ['fundo', 'imagem', 'Fundo', ['fundo', 'editar', 'movimento']], ['imagens', 'formas', 'Imagens', ['imagens', 'formas']],
  ['texto', 'texto', 'Texto', ['texto']], ['efeitos', 'efeitos', 'Efeitos', ['efeitos', 'filtros', 'reativos', 'ajustes']], ['audio', 'som', 'Som', ['audio']],
  ['modelos', 'modelos', 'Modelos', ['modelos', 'canal']], ['ia', 'ia', 'Assistente', ['ia']]];
const VSUB = { cenas: 'Montar cenas', msom: 'Narração e áudios', auto: 'Automático', lista: 'Tudo', usados: 'Só os efeitos', fundo: 'Escolher', editar: 'Editar', movimento: 'Movimento', imagens: 'Inserir imagem', formas: 'Formas',
  efeitos: 'Efeitos', filtros: 'Filtros', reativos: 'Visualizador', ajustes: 'Cor e luz', modelos: 'Modelos e cenas', canal: 'Canal' };
const vgroup = (cat = vid.cat) => VNAV.find((g) => g[3].includes(cat)) || VNAV[0];
/** Abas do painel do Vídeo: as ferramentas do mesmo grupo. */
function vsubs() {
  const g = vgroup();
  return g[3].length < 2 ? null : seg(g[3].map((v) => ({ v, t: VSUB[v] })), vid.cat, (v) => { vid.cat = v; vid.sel = null; vid.asel = null; vid.panel = true; renderVideo(); }, { label: g[2], cls: 'vsubs' });
}
const vopen = (g) => (g[3].includes(vid.last?.[g[0]]) ? vid.last[g[0]] : g[0]);
const LAYER_ICONS = { imagem: '🖼️', forma: '🔷', barras: '📊', classico: '🎛️', onda: '〰️', circulo: '⭕', pulso: '💫', montanhas: '⛰️', formas: '🫧', mandala: '🏵️', particulas: '✨', chuva: '🌦️', texto: '🔤' };
for (const [k, d] of Object.entries(LAYER_TYPES)) if (d.icon && !LAYER_ICONS[k]) LAYER_ICONS[k] = d.icon;
const TEXT_STYLES = [
  { t: 'Título elegante', o: { font: 'serif', italic: true, y: 0.16, size: 0.55, color: '#ffffff', color2: '#ffd9a8' } },
  { t: 'Moderno no centro', o: { font: 'sans', bold: true, y: 0.5, size: 0.7, color: '#ffffff', color2: '#9fd8ff' } },
  { t: 'Legenda embaixo', o: { font: 'sans', y: 0.88, size: 0.32, color: '#f4f4f4', box: 0.45, boxColor: '#000000', shadow: 0 } },
  { t: 'Contorno forte', o: { font: 'impact', y: 0.2, size: 0.65, color: '#ffffff', stroke: 0.6, strokeColor: '#111111', upper: true, shadow: 0.3 } },
  { t: 'Neon', o: { font: 'round', y: 0.5, size: 0.6, color: '#bff7ff', fx: [{ id: 'n1', type: 'brilho', on: true, amount: 0.8, speed: 1, react: 0.4, color: '#4fd8ff' }], shadow: 0 } },
  { t: 'Dourado degradê', o: { font: 'classic', bold: true, y: 0.3, size: 0.6, grad: true, color: '#fff1c1', color2: '#d99a2b', shadow: 0.6 } },
  { t: 'Manuscrito', o: { font: 'hand', y: 0.78, size: 0.5, color: '#ffe8f0', shadow: 0.4 } },
  { t: 'Máquina de escrever', o: { font: 'mono', y: 0.2, size: 0.4, color: '#ffe8c2', fx: [{ id: 'm1', type: 'maquina', on: true, amount: 1, speed: 1, react: 0 }] } },
  { t: 'Título que sobe', o: { font: 'sans', bold: true, y: 0.42, size: 0.7, color: '#ffffff', anIn: 'subir', anOut: 'fade', anDur: 1.2, shadow: 0.5 } },
  { t: 'Pop colorido', o: { font: 'round', bold: true, y: 0.5, size: 0.75, grad: true, color: '#ffe066', color2: '#ff5fa2', stroke: 0.35, strokeColor: '#2b1040', anIn: 'pop', anOut: 'zoom', anDur: 0.6 } },
  { t: 'Impacto', o: { font: 'impact', y: 0.5, size: 1, color: '#ffffff', upper: true, spacing: 0.05, stroke: 0.4, strokeColor: '#000000', anIn: 'esticar', anOut: 'fade', anDur: 0.5, fx: [{ id: 'i1', type: 'tremer', on: true, amount: 0.3, speed: 1, react: 1 }] } },
  { t: 'Faixa inferior', o: { font: 'sans', bold: true, x: 0.28, y: 0.84, size: 0.34, color: '#ffffff', box: 0.75, boxColor: '#1d2b4f', boxRadius: 0.15, align: 'left', anIn: 'esquerda', anOut: 'esquerda', anDur: 0.8, shadow: 0 } },
  { t: 'Citação', o: { text: '“Respire fundo.”', font: 'serif', italic: true, y: 0.5, size: 0.55, color: '#fff7e6', anIn: 'desfoque', anOut: 'desfoque', anDur: 2, shadow: 0.6 } },
  { t: 'Etiqueta que quica', o: { font: 'round', bold: true, y: 0.2, size: 0.4, color: '#1a1a1a', box: 0.95, boxColor: '#ffd166', boxRadius: 1, anIn: 'quicar', anOut: 'fade', anDur: 1, shadow: 0.2 } },
  { t: 'Cai do céu', o: { font: 'classic', y: 0.3, size: 0.6, color: '#e9f6ff', anIn: 'cair', anOut: 'subir', anDur: 1.2, fx: [{ id: 'c1', type: 'flutuar', on: true, amount: 0.3, speed: 0.5, react: 0 }] } },
  { t: 'Holograma', o: { font: 'narrow', bold: true, y: 0.5, size: 0.65, color: '#c9fbff', upper: true, spacing: 0.12, anIn: 'piscarIn', anOut: 'piscarIn', anDur: 0.9, fx: [{ id: 'h1', type: 'holograma', on: true, amount: 0.7, speed: 1, react: 0 }], shadow: 0 } },
  { t: 'Bate com a música', o: { font: 'impact', y: 0.5, size: 0.85, color: '#ffffff', upper: true, stroke: 0.35, strokeColor: '#1b0f2e', fx: [{ id: 'b1', type: 'pulsar', on: true, amount: 0.5, speed: 1, react: 1 }, { id: 'b2', type: 'corBatida', on: true, amount: 0.5, speed: 1, react: 1 }] } },
  { t: 'Entrada de cinema', o: { font: 'classic', y: 0.45, size: 0.75, color: '#f5efe0', spacing: 0.18, upper: true, anIn: 'desfoqueZoom', anOut: 'fade', anDur: 2.2, shadow: 0.7 } },
  { t: 'Cartão virando', o: { font: 'round', bold: true, y: 0.3, size: 0.55, color: '#1a1a1a', box: 0.95, boxColor: '#ffffff', boxRadius: 0.4, anIn: 'virar', anOut: 'virar', anDur: 0.8, shadow: 0.3 } },
  { t: 'Elástico divertido', o: { font: 'round', bold: true, y: 0.5, size: 0.8, grad: true, color: '#7fffd4', color2: '#7f9dff', stroke: 0.3, strokeColor: '#101828', anIn: 'elastico', anOut: 'encolher', anDur: 1, fx: [{ id: 'e1', type: 'gelatina', on: true, amount: 0.35, speed: 1, react: 0.4 }] } },
  { t: 'Rodopio', o: { font: 'sans', bold: true, y: 0.5, size: 0.7, color: '#ffd6a5', anIn: 'rodopio', anOut: 'rodopio', anDur: 1.1, shadow: 0.5 } },
  { t: 'Batimento', o: { text: '♥ Brisa Lab', font: 'serif', italic: true, y: 0.5, size: 0.6, color: '#ff8fab', fx: [{ id: 'k1', type: 'batimento', on: true, amount: 0.6, speed: 1, react: 0 }, { id: 'k2', type: 'brilho', on: true, amount: 0.4, speed: 1, react: 0.2, color: '#ff4f86' }], shadow: 0 } },
  { t: 'Sobe de fora da tela', o: { font: 'impact', y: 0.75, size: 0.7, color: '#ffffff', upper: true, anIn: 'subirForte', anOut: 'descerForte', anDur: 0.9, shadow: 0.5 } },
  { t: 'Calmo flutuando', o: { font: 'hand', y: 0.5, size: 0.6, color: '#ffffff', anIn: 'fade', anOut: 'fade', anDur: 2.5, fx: [{ id: 'f1', type: 'respirar', on: true, amount: 0.25, speed: 0.4, react: 0 }, { id: 'f2', type: 'balancar', on: true, amount: 0.2, speed: 0.4, react: 0 }] } },
];
const SHAPE_STYLES = { cheia: { t: 'Cheia', o: { fill: true, stroke: 0 } }, contorno: { t: 'Só contorno', o: { fill: false, stroke: 0.25 } }, degrade: { t: 'Degradê', o: { fill: true, grad: true } }, vidro: { t: 'Vidro', o: { fill: true, color: '#ffffff', opacity: 0.18, stroke: 0.12, strokeColor: '#ffffff', shadow: 0 } } };


/** De onde vem o som do vídeo e da exportação. Escolha explícita (exp.source) vale; sem escolha, num projeto
 * ligado, usa a linha do tempo assim que ela tiver algo além dos Sons/Música ligados (instrumentos, outros projetos…). */
function videoSource() {
  const tl = tlState();
  if (!tl.clips.length || exp.source === 'mixer') return 'mixer';
  if (exp.source === 'timeline') return 'timeline';
  return state.link && tl.clips.some((c) => !c.link) ? 'timeline' : 'mixer';
}
function previewLen() { if (isMont()) return montTotal(state.scene.bg.clips); return videoSource() === 'timeline' ? totalLen(tlState()) : engine.loopSamples(state) / SR; }
function previewPlaying() { if (isMont()) return mplay.playing; return videoSource() === 'timeline' ? timeline.playing : engine.playing; }
function previewPos() { if (isMont()) return mplay.position(); return videoSource() === 'timeline' ? timeline.position() : engine.position(); }
/** Toca a partir do cursor (linha rosa), como no Editor. */
async function previewPlayFrom(t) {
  vid.demo = null;
  const L = previewLen() || 30; if (!(t >= 0) || t >= L - 0.15) t = 0;
  if (isMont()) { await montPlay(t); updateVidPlay(); return; }
  if (videoSource() === 'timeline') { if (engine.playing || engine.starting) { engine.stop(); updatePlayer(); } await tlPlay(t); }
  else { if (timeline.playing) tlStop(); if (!engine.playing && !engine.starting) { engine.pausedAt = t; await togglePlay(); } }
  updateVidPlay();
}
/** Pausa e deixa o cursor parado onde estava. */
function previewPause() {
  vid.scrub = previewTime();
  if (isMont()) { montStop(); updateVidPlay(); return; }
  if (videoSource() === 'timeline') { if (timeline.playing) tlStop(); } else if (engine.playing || engine.starting) { engine.stop(); updatePlayer(); }
  updateVidPlay();
}
async function previewToggle() {
  if (previewPlaying()) previewPause(); else await previewPlayFrom(vid.scrub ?? previewTime());
  updateVidPlay();
}
const FRAME = 1 / 30;
/** Leva o cursor (linha rosa) para t. Se estava tocando, continua tocando de lá. */
function seekTo(t) {
  const L = previewLen() || 30; t = Math.max(0, Math.min(L - 0.01, t));
  if (previewPlaying()) { previewPlayFrom(t); return; }
  vid.demo = null; vid.scrub = t; cursorUI(t, L);
}
function stepCursor(d) { seekTo((previewPlaying() ? previewTime() : vid.scrub ?? previewTime()) + d); }
/** Atualiza a linha rosa, a alça com o tempo e os relógios. */
function cursorUI(t, L) {
  const ph = $('#vtPlay'); if (ph) ph.style.setProperty('--p', (t / L).toFixed(5));
  const kn = $('#vtKnob'); if (kn) { kn.style.left = (t / L) * 100 + '%'; const s = fmtTimeP(t); if (kn.textContent !== s) kn.textContent = s; }
  const vt = $('#vidTime'); if (vt && !vt.querySelector('input')) { const s = fmtTimeP(t); if (vt.firstChild?.textContent !== s) vt.firstChild.textContent = s; }
}
/** ‹ › andam 1 quadro; segurando, o cursor continua andando cada vez mais rápido. */
function stepBtn(d) {
  const el = h('button', { type: 'button', class: 'icon-btn vstep', title: d < 0 ? 'Voltar 1 quadro (←; Shift+← volta 1 s). Segure para voltar mais.' : 'Avançar 1 quadro (→; Shift+→ avança 1 s). Segure para avançar mais.', 'aria-label': d < 0 ? 'Voltar um quadro' : 'Avançar um quadro' }, d < 0 ? '‹' : '›');
  let tm = 0, n = 0;
  const stop = () => { clearTimeout(tm); tm = 0; };
  const rep = () => { n++; stepCursor(d * (n > 12 ? 0.5 : n > 4 ? 0.2 : FRAME)); tm = setTimeout(rep, n === 1 ? 380 : 90); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); n = 0; rep(); });
  el.addEventListener('pointerup', stop); el.addEventListener('pointerleave', stop); el.addEventListener('pointercancel', stop);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); stepCursor(d * FRAME); } });
  return el;
}
/** O relógio da prévia vira um campo: digite 1:23 para ir direto a esse ponto. */
function timeBox() {
  const el = h('button', { id: 'vidTime', type: 'button', class: 'tltime vtimebtn', title: 'Toque para digitar o tempo exato (ex.: 1:23.5)' }, h('b', {}, fmtTimeP(vid.scrub ?? previewTime())), h('small', {}, ' / ' + fmtTime(previewLen())));
  el.addEventListener('click', () => {
    if (el.querySelector('input')) return;
    const inp = h('input', { type: 'text', inputmode: 'decimal', class: 'vtimeinp', value: fmtTimeP(previewTime()), 'aria-label': 'Ir para o tempo' });
    const done = (go) => { if (!inp.isConnected) return; const t = go ? parseTimeStr(inp.value) : null; el.replaceChildren(h('b', {}, fmtTimeP(t ?? previewTime())), h('small', {}, ' / ' + fmtTime(previewLen()))); if (t != null) seekTo(t); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(true); } else if (e.key === 'Escape') done(false); });
    inp.addEventListener('blur', () => done(true));
    el.replaceChildren(inp); inp.focus(); inp.select();
  });
  return el;
}
function updateVidPlay() {
  const b = $('#vidPlay'); if (!b) return;
  const on = previewPlaying();
  b.textContent = on ? '⏸' : '▶'; b.classList.toggle('on', on);
  b.setAttribute('aria-label', on ? 'Pausar' : 'Tocar');
}

function selItem() {
  const sc = state.scene, s = vid.sel;
  if (!s) return null;
  if (s.k === 'fx') { const o = sc.fx.find((x) => x.id === s.id); return o ? { k: 'fx', o } : null; }
  if (s.k === 'layer') { const o = sc.layers.find((x) => x.id === s.id); return o ? { k: 'layer', o } : null; }
  if (s.k === 'bg') return { k: 'bg', o: sc.bg };
  return null;
}
const vchanged = () => { save(); };

function renderVideo() {
  pvDirty();
  const root = $('#tab-video'); root.innerHTML = ''; root.classList.add('ved');
  const sc = state.scene; if (!sc.fx) sc.fx = [];
  for (const x of [...sc.fx, ...sc.layers]) if (!x.id) x.id = Math.random().toString(36).slice(2, 9);
  syncOrder();
  if (vid.sel && !selItem()) vid.sel = null;
  if (vid.sel?.k === 'bg') vid.sel = null;
  if (vid.sel) vid.asel = null;
  // 'mix' = a faixa única com todo o som deste projeto (Sons + Música + Editor)
  const amix = vid.asel === 'mix' && videoSource() === 'timeline' && tlState().clips.some((c) => c.kind !== 'proj');
  const ac = amix ? { mix: true } : vid.asel ? tlState().clips.find((c) => c.id === vid.asel) || null : null;
  if (!ac) vid.asel = null;
  if ((vid.sel?.id || null) !== (vid.lastSel || null)) { vid.lastSel = vid.sel?.id || null; if (vid.sel) { vid.sec = vid.secNext || null; vid.secNext = null; vid.panel = true; } }
  if ((vid.asel || null) !== (vid.lastAsel || null)) { vid.lastAsel = vid.asel || null; if (vid.asel) vid.panel = true; }
  loadOverlays();
  const wide = innerWidth >= 1200; vid.wide = wide;
  (vid.last ||= {})[vgroup()[0]] = vid.cat;
  previewCanvas = h('canvas', { class: 'preview' + (sc.layers.some((l) => pvCanEdit(l)) ? ' edit' : ''), width: 640, height: 360 });
  previewCtx = previewCanvas.getContext('2d');
  setPreviewAspect();
  previewDrag(previewCanvas);
  const src = videoSource();
  const top = h('div', { class: 'ved-top' },
    h('select', { class: 'fmtsel', 'aria-label': 'Formato do vídeo', title: 'Formato do vídeo', onchange: (e) => { state.aspect = e.target.value; save(); setPreviewAspect(); renderVideo(); } },
      Object.keys(FORMATS).map((v) => h('option', { value: v, selected: v === (state.aspect || '16:9') }, FORMATS[v].ic + ' ' + v + (wide ? ' ' + FORMATS[v].use : '')))),
    h('button', { type: 'button', class: 'chip small srcchip', title: 'Trocar o som do vídeo', onclick: () => { vid.sel = null; vid.asel = null; vid.panel = true; vid.cat = 'audio'; renderVideo(); } }, src === 'timeline' ? (wide ? '🎚️ Som do Editor' : '🎚️ Editor') : (wide ? '🌿 Loop dos sons' : '🌿 Loop')),
    h('button', { type: 'button', class: 'chip small addimg', title: 'Inserir imagens, GIFs ou vídeos por cima (separado do fundo)', onclick: () => pickOverlayFiles() }, '＋🖼️', h('span', { class: 'bbtxt' }, ' Inserir imagem')),
    h('span', { class: 'grow' }),
    h('button', { type: 'button', class: 'chip small guidebtn' + (vid.guides ? ' on' : ''), title: 'Mostrar guias (terços e área segura)', 'aria-pressed': String(!!vid.guides), onclick: () => { vid.guides = !vid.guides; renderVideo(); } }, '⊞', h('span', { class: 'bbtxt' }, ' Guias')),
    h('button', { type: 'button', class: 'chip small bigbtn', title: vid.big ? 'Voltar (Esc)' : 'Ver a prévia em tela grande', 'aria-label': vid.big ? 'Sair da tela grande' : 'Tela grande', onclick: () => setBig(!vid.big) }, vid.big ? '✕' : '⛶', h('span', { class: 'bbtxt' }, vid.big ? ' Fechar' : ' Tela grande')));
  const stage = h('div', { class: 'ved-stage vstage' + (vid.big ? ' vbig' : '') },
    h('div', { class: 'ved-canvas' }, previewCanvas, countEffects() ? compareBtn() : null, wide && selItem() && !vid.big ? selBar(selItem()) : null),
    h('div', { class: 'vtransport' },
      h('button', { type: 'button', class: 'icon-btn', title: 'Voltar ao começo (Home)', 'aria-label': 'Voltar ao começo', onclick: () => { if (previewPlaying()) previewPause(); seekTo(0); } }, '⏮'),
      wide ? stepBtn(-1) : null,
      h('button', { id: 'vidPlay', class: 'vplay', type: 'button', 'aria-label': 'Tocar', onclick: previewToggle }, '▶'),
      wide ? stepBtn(1) : null,
      timeBox(),
      h('span', { id: 'pvFps', class: 'pvfps', hidden: true }),
      h('span', { class: 'grow' }),
      h('select', { class: 'pvqsel', 'aria-label': 'Qualidade da prévia', title: 'Qualidade da prévia (o MP4 sai sempre no tamanho cheio)', onchange: (e) => { vid.pvq = e.target.value; try { localStorage.setItem('brisa-pvq', vid.pvq); } catch {} pvRes.s = vid.pvq === 'leve' ? 0.75 : 1; pvRes.n = 0; setPreviewAspect(); toast('Prévia: ' + PVQ[vid.pvq][0] + ' — ' + PVQ[vid.pvq][2]); } },
        Object.entries(PVQ).map(([v, [t]]) => h('option', { value: v, selected: vid.pvq === v || null }, wide ? '👁 Prévia ' + t : '👁 ' + ({ auto: 'Auto', alta: 'Alta', leve: 'Leve' }[v])))),
      ...(wide ? [] : [top]),
      ...(vid.big ? [h('button', { type: 'button', class: 'chip small', onclick: () => setBig(false) }, '✕ Fechar')] : [])));
  const it = selItem();
  if (vid.cat !== 'efeitos' || it || ac) { vid.fxFor = null; vid.fxScene = null; }
  const editing = !!(it || ac);
  const catName = vgroup()[2];
  const itemCard = () => (it ? vInspector(it) : ac?.mix ? projSoundCard() : ac ? audioClipCard(ac) : null);
  const lib = h('div', { class: 'ved-lib' }, wide ? null : vsubs(), wide ? null : catPanel());
  const insp = h('div', { class: 'ved-insp' }, itemCard());
  // PC: UM painel ao lado da barra de ferramentas. Com um item escolhido ele mostra só os controles desse item;
  // "← Voltar" volta para a ferramenta que estava aberta.
  const pan = wide ? h('div', { class: 'ved-pan' + (editing ? ' editing' : '') },
    h('div', { class: 'vphead' },
      editing ? h('button', { type: 'button', class: 'vpback', title: 'Voltar para ' + catName + ' (Esc)', onclick: () => { vid.sel = null; vid.asel = null; renderVideo(); } }, '← ', h('span', {}, catName)) : h('b', {}, catName),
      editing ? h('span', { class: 'vpedit' }, 'editando') : null),
    editing ? null : vsubs(), editing ? itemCard() : catPanel()) : null;
  if (wide) {
    const rail = h('nav', { class: 'ved-rail', 'aria-label': 'Ferramentas do vídeo' }, ...railButtons(it, wide));
    root.append(top, stage, vtimelineCard(), pan, rail);
  } else {
    // celular/tablet: prévia em cima, linha do tempo grande no meio e as ferramentas num painel que sobe de baixo
    const open = !!vid.panel;
    root.append(...[stage, vtimelineCard(), open ? vSheet(it, ac, it || ac ? insp : lib) : null, h('nav', { class: 'ved-rail mrail', 'aria-label': 'Ferramentas do vídeo' }, ...mobileRail(it, ac))].filter(Boolean));
    root.classList.toggle('pan', open); root.classList.toggle('panbig', open && !!vid.panelBig);
  }
  root.classList.toggle('has-sel', !!(it || ac)); root.classList.toggle('wide', wide);
  updateVidPlay(); fitVideo();
}
/** Deixa o editor do tamanho da tela (sem rolar a página): cada área rola por dentro. */
function fitVideo() {
  const root = $('#tab-video'); if (!root || currentTab !== 'video') return;
  const nav = $('nav.tabs'), nr = nav?.getBoundingClientRect();
  const bottom = nr && nr.top > innerHeight / 2 ? innerHeight - nr.top : 0;
  const topY = root.getBoundingClientRect().top + scrollY;
  root.style.setProperty('--vedh', Math.max(420, innerHeight - topY - bottom - 6) + 'px');
  fitCanvas();
}
/** Encaixa a prévia na área disponível mantendo a proporção do formato. */
function fitCanvas() {
  const box = $('.ved-canvas'); if (!box || !previewCanvas) return;
  const bw = box.clientWidth, bh = box.clientHeight; if (!bw || !bh) return;
  const ar = previewCanvas.width / previewCanvas.height;
  let w = bw, hh = w / ar; if (hh > bh) { hh = bh; w = hh * ar; }
  previewCanvas.style.width = Math.floor(w) + 'px'; previewCanvas.style.height = Math.floor(hh) + 'px';
  // resolução interna acompanha o tamanho mostrado (só muda se a diferença for grande, para não piscar)
  const [nw] = pvSize(); if (Math.abs(nw - previewCanvas.width) / previewCanvas.width > 0.12) setPreviewAspect();
}
new ResizeObserver(() => fitCanvas()).observe(document.documentElement);
addEventListener('resize', () => { if (currentTab !== 'video') return; const w = innerWidth >= 1200; if (w !== vid.wide) renderVideo(); else fitVideo(); });
const VSECS = { texto: ['🔤', 'Texto'], forma: ['🔷', 'Forma'], imagem: ['🖼️', 'Imagem'], estilo: ['🎨', 'Estilo'], ajustes: ['🎚️', 'Ajustes'], efeitos: ['✨', 'Efeitos'], anim: ['🎬', 'Animação'], pos: ['📐', 'Posição'], recorte: ['✂️', 'Recorte'], tempo: ['⏱', 'Tempo'], ordem: ['⇅', 'Ordem'] };
function sectionsFor(it) {
  if (it.k === 'fx') return ['ajustes', 'ordem', 'tempo'];
  const t = it.o.type;
  const main = t === 'texto' || t === 'forma' || t === 'imagem' ? t : 'ajustes';
  return [main, 'ordem', ...(t === 'imagem' ? ['recorte'] : []), ...(main !== 'ajustes' ? ['estilo'] : []), 'efeitos', 'anim', 'pos'];
}
function curSec(it) { const ss = sectionsFor(it); return ss.includes(vid.sec) ? vid.sec : ss[0]; }
function railButtons(it, wide) {
  if (it && !wide) {
    const sec = curSec(it);
    return [h('button', { type: 'button', class: 'vrb back', onclick: () => { vid.sel = null; renderVideo(); } }, h('span', {}, '←'), h('small', {}, 'Voltar')),
      ...sectionsFor(it).map((k) => h('button', { type: 'button', class: 'vrb' + (k === sec ? ' on' : ''), onclick: () => { vid.sec = k; renderVideo(); } }, h('span', {}, VSECS[k][0]), h('small', {}, k === 'efeitos' && it.o.fx?.length ? `Efeitos ${it.o.fx.length}` : VSECS[k][1]))),
      h('i', { class: 'vrsep' }),
      h('button', { type: 'button', class: 'vrb', onclick: () => dupSel(it) }, h('span', {}, '⧉'), h('small', {}, 'Duplicar')),
      h('button', { type: 'button', class: 'vrb', onclick: () => splitSel(it) }, h('span', {}, '✂️'), h('small', {}, 'Dividir')),
      h('button', { type: 'button', class: 'vrb danger', onclick: () => delSel(it) }, h('span', {}, '🗑'), h('small', {}, 'Excluir'))];
  }
  const cur = vgroup();
  return VNAV.map((g) => h('button', { type: 'button', class: 'vrb vcat' + (g === cur ? ' on' : '') + (g === cur && (it || vid.asel) ? ' behind' : ''), 'aria-pressed': String(g === cur),
    title: g[3].map((v) => VSUB[v] || g[2]).join(', '), onclick: () => { vid.cat = vopen(g); vid.sel = null; vid.asel = null; renderVideo(); } }, h('span', {}, icon(g[1])), h('small', {}, g[2])));
}
/** Celular: painel que sobe de baixo com as ferramentas ou os ajustes do item escolhido. */
function vSheet(it, ac, content) {
  const cat = VCATS.find((x) => x[0] === vid.cat);
  const title = it ? elIcon(it.k, it.o) + ' ' + elName(it.k, it.o) : ac?.mix ? '🎵 Som do projeto' : ac ? '🎵 ' + clipName(ac) : cat ? vgroup()[2] : 'Ferramentas';
  const big = !!vid.panelBig;
  const setBigP = (v) => { vid.panelBig = v; renderVideo(); };
  return h('section', { class: 'ved-sheet' + (it || ac ? ' isel' : ''), 'aria-label': 'Painel de edição' },
    h('div', { class: 'vshead' },
      h('button', { type: 'button', class: 'vsgrab', 'aria-label': big ? 'Diminuir o painel' : 'Aumentar o painel', title: big ? 'Diminuir o painel' : 'Aumentar o painel', onclick: () => setBigP(!big) }),
      h('b', { class: 'vstitle' }, title),
      it ? toggle('', it.o.on, (v) => { it.o.on = v; vchanged(); renderVideo(); }, 'compact') : null,
      h('button', { type: 'button', class: 'vsbtn', 'aria-label': big ? 'Diminuir o painel' : 'Aumentar o painel', title: big ? 'Diminuir o painel (ver a linha do tempo)' : 'Aumentar o painel', onclick: () => setBigP(!big) }, big ? '⌄' : '⌃'),
      h('button', { type: 'button', class: 'vsbtn', 'aria-label': 'Fechar o painel', title: 'Fechar o painel', onclick: () => { vid.panel = false; vid.panelBig = false; renderVideo(); } }, '✕')),
    content);
}
/** Celular: barra de baixo. Sem nada escolhido = ferramentas; com um item = ações dele. */
function mobileRail(it, ac) {
  const b = (ic, t, fn, cls = '', extra = {}) => h('button', { type: 'button', class: 'vrb ' + cls, onclick: fn, ...extra }, h('span', { 'aria-hidden': 'true' }, ic), h('small', {}, t));
  const panelBtn = () => b(vid.panel ? '⌄' : '🎛️', vid.panel ? 'Ocultar' : 'Ajustar', () => { vid.panel = !vid.panel; if (!vid.panel) vid.panelBig = false; renderVideo(); }, vid.panel ? 'on' : '', { 'aria-pressed': String(!!vid.panel) });
  if (it) return [b('←', 'Voltar', () => { vid.sel = null; vid.panel = false; vid.panelBig = false; renderVideo(); }, 'back'), panelBtn(),
    b('⇅', 'Ordem', () => { vid.sec = 'ordem'; vid.panel = true; renderVideo(); }, curSec(it) === 'ordem' && vid.panel ? 'on' : '', { title: 'O que fica na frente e atrás' }),
    b('⧉', 'Duplicar', () => dupSel(it)), b('✂️', 'Dividir', () => splitSel(it)),
    ...(it.k === 'layer' && pvCanEdit(it.o) ? [b('◆', 'Marcar', () => { const L = previewLen() || 30, t = previewTime(); keyAt(it.o, t, L); vid.scrub = t; vid.sec = 'anim'; vid.panel = true; vchanged(); renderVideo(); toast('◆ Quadro-chave em ' + fmtTime(t) + '. Mude posição/tamanho/giro em outro ponto e marque de novo.'); }, '', { title: 'Marcar um quadro-chave no cursor' })] : []),
    b('🗑', 'Excluir', () => delSel(it), 'danger')];
  if (ac?.mix) return [b('←', 'Voltar', () => { vid.asel = null; vid.panel = false; vid.panelBig = false; renderVideo(); }, 'back'), panelBtn(),
    b('🎚️', 'Editar sons', () => { vid.asel = null; showTab('editor'); }, '', { title: 'Editar os sons desta faixa no Editor' })];
  if (ac) return [b('←', 'Voltar', () => { vid.asel = null; vid.panel = false; vid.panelBig = false; renderVideo(); }, 'back'), panelBtn(),
    b('🎚️', 'No Editor', () => { selClipId = ac.id; selTrackId = ac.track; vid.asel = null; showTab('editor'); }),
    b('⧉', 'Duplicar', () => dupAudioClip(ac)), b('🗑', 'Excluir', () => delAudioClip(ac), 'danger')];
  const cur = vgroup();
  return VNAV.map((g) => { const on = vid.panel && g === cur;
    return b(icon(g[1]), g[0] === 'ia' ? 'IA' : g[0] === 'lista' ? 'Itens' : g[2], () => { if (on) { vid.panel = false; vid.panelBig = false; } else { vid.cat = vopen(g); vid.panel = true; } renderVideo(); }, 'vcat' + (on ? ' on' : ''), { 'aria-pressed': String(on) }); });
}
function selArr(it) { return it.k === 'fx' ? state.scene.fx : state.scene.layers; }
/** Guarda a ordem de trás para a frente (elementos e efeitos juntos) e deixa as listas na mesma ordem. */
const sidOf = (o) => (o === state.scene.bg ? BG_ID : o.id);
function syncOrder() {
  const sc = state.scene;
  // conserto (v1.60): entre a v1.54 e a v1.59 um elemento novo podia entrar escondido atrás do fundo.
  // Enquanto a pessoa não mudou a ordem do fundo de propósito, o fundo fica atrás de tudo.
  if (!sc.bgMoved && sc.order?.length && sc.order[0] !== BG_ID && sc.order.includes(BG_ID)) sc.order = [BG_ID, ...sc.order.filter((id) => id !== BG_ID)];
  const st = sceneStack(sc), pos = new Map(st.map((e, i) => [e[1], i]));
  sc.order = st.map((e) => sidOf(e[1]));
  sc.layers.sort((a, b) => pos.get(a) - pos.get(b)); (sc.fx || []).sort((a, b) => pos.get(a) - pos.get(b));
  return st;
}
/** A pessoa deixou algo atrás do fundo de propósito? Então a ordem do fundo é respeitada. */
function markBg() { const sc = state.scene; sc.bgMoved = sc.order[0] !== BG_ID; }
/** Põe a cópia logo na frente do original (duplicar/dividir). */
function placeAfter(orig, c) { const sc = state.scene; syncOrder(); const i = sc.order.indexOf(orig.id); sc.order.splice(i + 1, 0, c.id); }
/** Muda a posição na ordem: +1 = um para a frente, -1 = um para trás, 'top' = na frente de tudo, 'bottom' = logo acima do fundo. */
function moveInStack(o, d) {
  const sc = state.scene, st = syncOrder(), i = st.findIndex((e) => e[1] === o); if (i < 0) return false;
  const bi = st.findIndex((e) => e[0] === 'bg');
  let j = d === 'top' ? st.length - 1 : d === 'bottom' ? 0 : d === 'onbg' ? bi + (bi < i ? 1 : 0) : i + d;
  j = Math.max(0, Math.min(st.length - 1, j));
  if (j === i) return false;
  sc.order.splice(i, 1); sc.order.splice(j, 0, sidOf(o)); markBg(); syncOrder(); return true;
}
/** Está atrás de um fundo que cobre a tela? (aí não aparece) */
function hiddenByBg(o) { const sc = state.scene, bg = sc.bg, st = sceneStack(sc), bi = st.findIndex((e) => e[0] === 'bg'); return o !== bg && bi > st.findIndex((e) => e[1] === o) && !bg.hide && (bg.opacity ?? 1) > 0.9 && (bg.scale ?? 1) >= 1 && !bg.posX && !bg.posY && (!bg.fit || bg.fit === 'cover'); }
/** Posição contada de cima (1 = na frente de tudo). */
function stackPos(o) { const st = sceneStack(state.scene); const i = st.findIndex((e) => e[1] === o); return [st.length - i, st.length]; }
function dupSel(it) {
  const arr = selArr(it), c = { ...JSON.parse(JSON.stringify(it.o)), id: uid7() };
  (c.fx || []).forEach((f) => { f.id = uid7(); });
  if ('x' in c && !c.kf?.length) { c.x = Math.min(0.95, (c.x ?? 0.5) + 0.04); c.y = Math.min(0.95, (c.y ?? 0.5) + 0.04); }
  arr.splice(arr.indexOf(it.o) + 1, 0, c); placeAfter(it.o, c);
  if (it.k === 'layer') for (const f of fxOf(it.o.id)) state.scene.fx.push({ ...JSON.parse(JSON.stringify(f)), id: uid7(), only: c.id });
  vid.sel = { k: it.k, id: c.id }; vchanged(); renderVideo(); toast('Duplicado');
}
/** v1.72: efeitos de vídeo presos a um item (fx.only = id do item, ou BG_ID para o fundo). */
function onlyTarget(id) { const sc = state.scene; return id === BG_ID ? sc.bg : sc.layers.find((l) => l.id === id) || null; }
function onlyName(id) { const o = onlyTarget(id); return !o ? '(item apagado)' : id === BG_ID ? 'no fundo' : 'em ' + elName('layer', o); }
function fxOf(id) { return state.scene.fx.filter((f) => f.only === id); }
/** Abre a lista de efeitos para pôr efeitos só neste item. */
function addFxFor(id) { vid.fxFor = id; vid.sel = null; vid.asel = null; vid.cat = 'efeitos'; vid.fxQuery = ''; vid.panel = true; renderVideo(); }
function ownFxBox(id) {
  const list = fxOf(id), o = onlyTarget(id);
  return h('div', { class: 'pgroup ownfx' },
    h('span', { class: 'wgroup' }, id === BG_ID ? '✨ Efeitos só no fundo' : '✨ Efeitos só neste item'),
    h('p', { class: 'hint' }, id === BG_ID ? 'Valem só para a imagem ou vídeo de fundo. Textos, imagens e formas por cima não mudam.' : 'Valem só para ' + (o ? elName('layer', o) : 'este item') + '. O fundo e os outros elementos não mudam. Cada imagem pode ter efeitos diferentes.'),
    list.length ? h('div', { class: 'ellist2' }, list.map((f) => h('div', { class: 'elrow2' + (f.on ? '' : ' off') },
      h('button', { type: 'button', class: 'eleye', 'aria-label': f.on ? 'Desligar' : 'Ligar', onclick: () => { f.on = !f.on; vchanged(); renderVideo(); } }, f.on ? '👁' : '◌'),
      h('button', { type: 'button', class: 'elopen', title: 'Ajustar este efeito', onclick: () => { vid.sel = { k: 'fx', id: f.id }; vid.sec = 'ajustes'; renderVideo(); } },
        h('span', { class: 'elic' }, VFX_TYPES[f.type]?.icon || '✨'), h('span', { class: 'eltx' }, h('b', {}, VFX_TYPES[f.type]?.name || f.type)), h('span', { class: 'elgo' }, 'Ajustar ›')),
      h('button', { type: 'button', class: 'eldel', 'aria-label': 'Excluir efeito', title: 'Excluir este efeito', onclick: () => delSel({ k: 'fx', o: f }) }, '🗑')))) : null,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary small ownadd', onclick: () => addFxFor(id) }, list.length ? '＋ Mais efeitos só aqui' : '＋ Escolher efeitos só aqui')));
}
function delSel(it) { const arr = selArr(it); const name = elName(it.k, it.o); arr.splice(arr.indexOf(it.o), 1);
  if (it.k === 'layer') state.scene.fx = state.scene.fx.filter((f) => f.only !== it.o.id); vid.sel = null; vchanged(); renderVideo(); pushHistory(); toastAct('Excluído: ' + name, 'Desfazer', () => undo()); }
/** PC: barrinha em cima do item escolhido na prévia, com o nome e as ações dele (como nos editores de imagem). */
function selBar(it) {
  return h('div', { class: 'vselbar', id: 'vSelBar', role: 'toolbar', 'aria-label': 'Ações do item escolhido' },
    h('span', { class: 'vsbname' }, elIcon(it.k, it.o) + ' ' + elName(it.k, it.o)),
    h('button', { type: 'button', title: 'Duplicar (Ctrl+D)', 'aria-label': 'Duplicar', onclick: () => dupSel(it) }, '⧉'),
    h('button', { type: 'button', title: 'Dividir no ponto da linha rosa', 'aria-label': 'Dividir', onclick: () => splitSel(it) }, '✂️'),
    h('button', { type: 'button', class: 'del', title: 'Excluir (Delete)', 'aria-label': 'Excluir', onclick: () => delSel(it) }, '🗑'),
    h('button', { type: 'button', title: 'Tirar a seleção (Esc)', 'aria-label': 'Tirar a seleção', onclick: () => { vid.sel = null; renderVideo(); } }, '✕'));
}
function placeSelBar() {
  const bar = $('#vSelBar'); if (!bar || !previewCanvas) return;
  const it = selItem(); if (!it) { bar.hidden = true; return; }
  const cv = previewCanvas, k = pvScale(cv), ox = cv.offsetLeft, oy = cv.offsetTop, cw = cv.offsetWidth;
  let x = ox + cw / 2, y = oy + 8, below = false;
  if (it.k === 'layer' && pvCanEdit(it.o)) {
    try { const bx = pvBox(it.o); x = ox + bx.cx / k; const hh = (Math.abs(bx.w * Math.sin(bx.rot || 0)) + Math.abs(bx.h * Math.cos(bx.rot || 0))) / 2; y = oy + (bx.cy - hh) / k - 48; if (y < oy + 4) { y = oy + (bx.cy + hh) / k + 12; below = true; } } catch {}
  }
  const bw = bar.offsetWidth, box = bar.parentElement.clientWidth, bh = bar.parentElement.clientHeight;
  x = Math.max(bw / 2 + 4, Math.min(box - bw / 2 - 4, x)); y = Math.max(4, Math.min(bh - 40, y));
  bar.style.transform = `translate(${Math.round(x - bw / 2)}px, ${Math.round(y)}px)`; bar.classList.toggle('below', below); bar.hidden = false;
}
/** Divide o elemento no ponto do cursor: a primeira parte termina ali e a cópia começa ali. */
function splitSel(it) {
  const L = previewLen() || 30, t = Math.round(previewTime() * 10) / 10, [a, b] = elSpan(it.o, L);
  if (t <= a + 0.2 || t >= b - 0.2) { toast('Coloque o cursor (linha rosa) no meio do elemento para dividir.'); return; }
  const arr = selArr(it), c = { ...JSON.parse(JSON.stringify(it.o)), id: uid7() };
  (c.fx || []).forEach((f) => { f.id = uid7(); });
  it.o.t1 = t; it.o.anOut = 'nenhuma'; c.t0 = t; c.anIn = 'nenhuma';
  arr.splice(arr.indexOf(it.o) + 1, 0, c); placeAfter(it.o, c);
  // os efeitos presos só a este item valem nas duas partes (como no Duplicar)
  if (it.k === 'layer') for (const f of fxOf(it.o.id)) state.scene.fx.push({ ...JSON.parse(JSON.stringify(f)), id: uid7(), only: c.id });
  vid.sel = { k: it.k, id: c.id }; vchanged(); renderVideo(); toast('Dividido em ' + fmtTime(t) + '. Agora são duas partes que você pode editar separadas.');
}
/** Bloco de som escolhido na linha do tempo do vídeo (é o mesmo bloco do Editor). */
function audioClipCard(c) {
  const tl = tlState();
  const ch = (re = false) => { previewAn = null; save(); if (re) renderVideo(); schedulePreviewAnalysis(400); };
  const tracks = tl.tracks;
  return h('section', { class: 'card aclip' },
    h('div', { class: 'row achead' }, h('h3', {}, clipName(c)), h('span', { class: 'grow' }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: () => { vid.asel = null; renderVideo(); } }, '✕')),
    h('p', { class: 'hint' }, `${KIND_NAMES[c.kind] || 'Som'} · ${tl.tracks.find((t) => t.id === c.track)?.name || ''} · ${fmtTime(c.start)}–${fmtTime(clipEnd(c))}. É o mesmo bloco do Editor: mudar aqui muda lá.`),
    c.link ? h('p', { class: 'linkhint' }, `🔗 Ligado à aba ${c.link === 'music' ? 'Música' : 'Sons'}.`) : null,
    ...clipTab(c, ch),
    select('Faixa', tracks.map((t) => ({ v: t.id, t: t.name })), c.track, (v) => { c.track = v; ch(true); }),
    c.kind === 'proj' ? soundTab(c, ch)[0] : null,
    h('div', { class: 'row' },
      c.kind === 'proj' && projIndex.some((p) => p.id === c.ref) ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { const id = c.ref; switchTo(id).then(() => toast('Projeto aberto: ' + curMeta()?.name)); } }, '📁 Abrir este projeto') : null,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { selClipId = c.id; selTrackId = c.track; vid.asel = null; showTab('editor'); } }, '🎚️ Abrir no Editor'),
      h('button', { class: 'btn ghost danger', type: 'button', onclick: () => delAudioClip(c) }, '🗑 Excluir')));
}
/** A faixa única com o som do projeto: resumo do que tem dentro e atalho para o Editor. */
function projSoundCard() {
  const tl = tlState(), own = tl.clips.filter((c) => c.kind !== 'proj');
  const tracks = tl.tracks.filter((t) => own.some((c) => c.track === t.id));
  const a0 = Math.min(...own.map((c) => c.start)), b0 = Math.max(...own.map((c) => clipEnd(c)));
  return h('section', { class: 'card aclip mixcard' },
    h('div', { class: 'row achead' }, h('h3', {}, '🎵 Som do projeto'), h('span', { class: 'grow' }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: () => { vid.asel = null; renderVideo(); } }, '✕')),
    h('p', { class: 'hint' }, `Todo o som que você criou (Sons, Música e o que montou no Editor) entra no vídeo como uma faixa só: ${fmtTime(a0)}–${fmtTime(b0)}. Para mudar os sons, volumes ou a ordem, use o Editor.`),
    h('div', { class: 'ellist' }, tracks.map((t) => { const cs = own.filter((c) => c.track === t.id);
      return h('button', { type: 'button', class: 'elrow' + (t.mute ? ' off' : ''), title: 'Abrir esta faixa no Editor', onclick: () => { selTrackId = t.id; selClipId = cs[0]?.id || null; vid.asel = null; showTab('editor'); } },
        h('span', {}, t.mute ? '🔇' : '🔊'), h('b', {}, t.name), h('small', {}, `${cs.length} ${cs.length === 1 ? 'bloco' : 'blocos'} · editar`)); })),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', type: 'button', onclick: () => { vid.asel = null; showTab('editor'); } }, '🎚️ Editar os sons no Editor'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { vid.asel = null; vid.panel = true; vid.cat = 'audio'; renderVideo(); } }, '🌿 Trocar o som do vídeo')));
}
function delAudioClip(c) {
  const tl = tlState();
  tl.clips = tl.clips.filter((x) => x !== c); vid.asel = null; previewAn = null;
  save(); if (timeline.playing) tlStop(); renderVideo(); schedulePreviewAnalysis(300);
  toast(c.link ? `Excluído. ${linkName(c.link)} foi desligado neste projeto (↶ desfaz).` : 'Excluído (↶ desfaz).');
}
function dupAudioClip(c) {
  const d = JSON.parse(JSON.stringify(c)); d.id = newId(); d.start = clipEnd(c); delete d.link;
  tlState().clips.push(d); vid.asel = d.id; previewAn = null; save(); renderVideo(); toast('Duplicado: entra logo depois.');
}
function audioRail(c) {
  return [h('button', { type: 'button', class: 'vrb back', onclick: () => { vid.asel = null; renderVideo(); } }, h('span', {}, '←'), h('small', {}, 'Voltar')),
    h('button', { type: 'button', class: 'vrb', onclick: () => { selClipId = c.id; selTrackId = c.track; vid.asel = null; showTab('editor'); } }, h('span', {}, '🎚️'), h('small', {}, 'No Editor')),
    h('i', { class: 'vrsep' }),
    h('button', { type: 'button', class: 'vrb', onclick: () => dupAudioClip(c) }, h('span', {}, '⧉'), h('small', {}, 'Duplicar')),
    h('button', { type: 'button', class: 'vrb danger', onclick: () => delAudioClip(c) }, h('span', {}, '🗑'), h('small', {}, 'Excluir'))];
}
/** Quando nada está escolhido: a lista de tudo que há no vídeo (como as camadas de um editor). */
function projectCard() {
  const sc = state.scene, items = sceneStack(sc).reverse();
  const L = previewLen() || 30;
  const row = ([k, o]) => {
    const isBg = k === 'bg', on = isBg ? !o.hide : o.on;
    const open = () => { if (isBg) { openBgPanel(); return; } vid.sel = { k, id: o.id }; vid.sec = null; vid.asel = null; renderVideo(); };
    const [a, b] = isBg ? [0, L] : elSpan(o, L);
    return h('div', { class: 'elrow2' + (on ? '' : ' off'), 'data-sid': isBg ? BG_ID : o.id },
      h('button', { type: 'button', class: 'eleye', 'aria-label': on ? 'Esconder' : 'Mostrar', title: on ? 'Esconder (continua no projeto)' : 'Mostrar', onclick: () => { if (isBg) o.hide = !o.hide; else o.on = !o.on; vchanged(); renderVideo(); } }, on ? '👁' : '◌'),
      h('button', { type: 'button', class: 'elopen', title: 'Editar só este item', onclick: open },
        h('span', { class: 'elic' }, elIcon(k, o)),
        h('span', { class: 'eltx' }, h('b', {}, elName(k, o)), h('small', {}, (isBg ? 'fundo · ' : k === 'fx' ? 'efeito · ' : '') + (a > 0.05 || b < L - 0.05 ? fmtTime(a) + '–' + fmtTime(b) : 'o vídeo todo') + (o.fx?.length ? ' · ✨' + o.fx.length : '') + (o.lock ? ' · 🔒' : ''))),
        h('span', { class: 'elgo' }, 'Editar ›')),
      isBg ? null : h('button', { type: 'button', class: 'eldel', 'aria-label': 'Excluir ' + elName(k, o), title: 'Excluir', onclick: () => delSel({ k, o }) }, '🗑'));
  };
  return card('No seu vídeo',
    h('p', { class: 'hint' }, items.length > 1 ? 'Tudo que está no vídeo, da frente para trás. Toque em um item para editar só ele; 🗑 exclui; 👁 esconde.' : 'Ainda não há textos, formas, imagens ou efeitos. Use a barra ao lado para adicionar.'),
    items.length ? h('div', { class: 'ellist2' }, items.map(row)) : null,
    h('p', { class: 'hint' }, 'Também dá para escolher tocando no item na prévia ou na linha do tempo. Atalhos no PC: Delete exclui, Ctrl+D duplica, Esc volta.'),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => pickProjects('Juntar um projeto ao vídeo', (p, where) => { const c = addProjectClip(p, where); vid.asel = c.id; renderVideo(); schedulePreviewAnalysis(300); }) }, '📁 Juntar outro projeto'),
      h('button', { class: 'btn ghost danger', type: 'button', onclick: resetVideo }, '↺ Recomeçar'), h('button', { class: 'btn ghost', type: 'button', onclick: () => vExtras.snapshot() }, '📸 Salvar este quadro')));
}

function setBig(on) {
  vid.big = on;
  document.body.classList.toggle('vbig-open', on);
  renderVideo();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && vid.big && !document.querySelector('.modal')) { e.stopPropagation(); setBig(false); } });

// ---------- linha do tempo do vídeo: uma faixa por elemento (de cima para baixo, como no vídeo final)
const uid7 = () => Math.random().toString(36).slice(2, 9);
function elName(k, o) {
  if (k === 'bg' && isMont()) { const n = state.scene.bg.clips.length; return `Cenas · ${n}`; }
  if (k === 'bg') return 'Fundo' + (isSeq() ? ' · sequência' : background.kind !== 'none' ? ' · ' + (background.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 20) : ' · degradê');
  if (k === 'fx') { const d = VFX_TYPES[o.type]; return d.name + (o.type === 'filtro' ? ' · ' + filterName(o.preset) : '') + (o.only ? ' → só ' + onlyName(o.only) : ''); }
  if (o.type === 'forma' && o.reg) return (REGIONS.find((r) => r.v === o.reg)?.t || 'Área') + ' · ' + (SHAPES[o.shape]?.name || 'área').toLowerCase();
  if (o.type === 'texto') return '“' + (o.text || '').replace(/\n/g, ' ').slice(0, 24) + '”';
  if (o.type === 'forma') return (SHAPES[o.shape]?.name || 'Forma');
  if (o.type === 'imagem') return o.name || (OVERLAY_BGS.get(o.id)?.bg?.kind === 'video' ? 'Vídeo por cima' : 'Imagem');
  return LAYER_TYPES[o.type].name;
}
function elIcon(k, o) { return k === 'bg' ? (isSeq() ? '🎞️' : '🌄') : k === 'fx' ? VFX_TYPES[o.type].icon : o.type === 'forma' ? (SHAPES[o.shape]?.icon || '🔷') : (LAYER_ICONS[o.type] || '◆'); }
function countEffects() { const sc = state.scene; return sc.fx.length + sc.layers.reduce((a, l) => a + (l.fx?.length || 0), 0); }
function removeAllEffects() {
  const sc = state.scene; const n = countEffects(); if (!n) { toast('Não há efeitos para remover.'); return; }
  modal('Remover todos os efeitos?', h('p', {}, `Tira os ${n} efeitos (de vídeo e dos textos, formas e visualizadores). Os textos, formas e o fundo continuam. Dá para desfazer com ↶.`),
    [{ t: 'Cancelar' }, { t: 'Remover todos', primary: true, fn: () => { sc.fx = []; for (const l of sc.layers) l.fx = []; if (vid.sel?.k === 'fx') vid.sel = null; vchanged(); renderVideo(); toast('Todos os efeitos foram removidos.'); } }]);
}
function scrollToPanel(sel) {
  const pc = $(sel); if (!pc) return; const st = $('.vstage');
  const off = st && getComputedStyle(st).position === 'sticky' ? st.getBoundingClientRect().bottom : 70;
  window.scrollTo({ top: window.scrollY + pc.getBoundingClientRect().top - off - 8, behavior: 'smooth' });
}
function resetVideo() {
  const sc = state.scene;
  modal('Recomeçar o vídeo do zero?', h('p', {}, 'Tira todos os textos, formas, visualizadores e efeitos, e volta o fundo para o degradê com os ajustes padrão. Suas imagens e vídeos continuam guardados na lista do Fundo. Dá para desfazer com ↶.'),
    [{ t: 'Cancelar' }, { t: 'Recomeçar', primary: true, fn: async () => {
      state.scene = { bg: { ...BG_DEFAULTS, mediaId: null }, layers: [], fx: [], react: sc.react };
      vid.sel = null; vid.scrub = null; vid.panel = true; vid.cat = 'fundo';
      vchanged(); await loadBg(); renderVideo(); toast('Vídeo recomeçado. Escolha uma imagem ou vídeo de fundo.');
    } }]);
}
/** Arrastar na linha do tempo do vídeo. Mouse: na hora. Dedo: rolar é livre; toque e segure para mover
 * (como no Editor); as pontas do item escolhido puxam na hora (now). Toque curto = tap. */
function vtGrab(el, { start, tap, now }) {
  let lp = null, act = null;
  const cancelLp = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.stopPropagation();
    if (e.pointerType === 'touch') {
      if (now?.(e)) { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} act = start(e); return; }
      cancelLp();
      const t0 = { clientX: e.clientX, clientY: e.clientY, target: e.target, pointerId: e.pointerId };
      lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
        lp = null; if (window.__vtPinch) return;
        try { el.setPointerCapture(t0.pointerId); } catch {}
        act = start(t0); el.classList.add('lifted');
        try { navigator.vibrate?.(12); } catch {}
      }, 380) };
      return;
    }
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} act = start(e);
  });
  el.addEventListener('touchmove', (e) => { if (act && e.cancelable) e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (e) => { if (lp || act || matchMedia('(pointer: coarse)').matches) e.preventDefault(); });
  el.addEventListener('pointermove', (e) => {
    if (lp) { if (Math.abs(e.clientX - lp.x) + Math.abs(e.clientY - lp.y) > 8) cancelLp(); return; }
    if (act && window.__vtPinch) { const a = act; act = null; el.classList.remove('lifted'); a.end(); return; }
    act?.move(e);
  });
  const fin = (e) => {
    if (lp) { cancelLp(); if (e.type === 'pointerup') tap?.(); return; }
    if (!act) return;
    const a = act; act = null; el.classList.remove('lifted'); a.end();
  };
  el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
}
/** Vídeo comprido precisa aproximar mais para cortar no quadro certo. */
const vtMaxZ = () => Math.max(24, Math.round((previewLen() || 30) / 4));
/** Pinça (dois dedos) para zoom na linha do tempo do vídeo. */
function vtPinch(scroll, grid) {
  let p = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scroll.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2) return;
    const r = scroll.getBoundingClientRect();
    const x = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
    p = { d: dist(e.touches), z: vid.tz || 1, nz: vid.tz || 1, x, frac: (scroll.scrollLeft + x) / Math.max(1, scroll.scrollWidth) };
    window.__vtPinch = true;
  }, { passive: true });
  scroll.addEventListener('touchmove', (e) => {
    if (!p || e.touches.length !== 2) return;
    e.preventDefault();
    p.nz = Math.max(1, Math.min(vtMaxZ(), p.z * dist(e.touches) / Math.max(10, p.d)));
    grid.style.setProperty('--z', p.nz);
    scroll.scrollLeft = p.frac * scroll.scrollWidth - p.x;
  }, { passive: false });
  const end = (e) => {
    if (!p || e.touches.length >= 2) return;
    const q = p; p = null;
    setTimeout(() => { window.__vtPinch = false; }, 150);
    if (Math.abs(q.nz - q.z) > 0.02) { vid.tz = Math.round(q.nz * 100) / 100; vid.tlScroll = scroll.scrollLeft; renderVideo(); }
  };
  scroll.addEventListener('touchend', end); scroll.addEventListener('touchcancel', end);
}
/** Arrastar o nome de uma linha da linha do tempo para cima/baixo muda a ordem (frente/trás). Toque = escolher. */
function rowReorder(name, rowEl, k, o) {
  const pick = k === 'bg' ? () => openBgPanel() : () => { vid.sel = { k, id: o.id }; vid.asel = null; renderVideo(); };
  // olho/cadeado continuam sendo botões normais
  name.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.stopImmediatePropagation(); }, true);
  vtGrab(name, {
    tap: pick,
    start: (e) => {
      if (e.target?.closest?.('button')) return null;
      const grid = rowEl.closest('.vtgrid'), rows = [...grid.querySelectorAll('.vtrow.vtel')];
      const d = { y0: e.clientY, moved: false, to: rows.indexOf(rowEl) };
      const line = h('i', { class: 'vtdrop' }); grid.append(line);
      return {
        move: (ev) => {
          if (Math.abs(ev.clientY - d.y0) > 6) d.moved = true; if (!d.moved) return;
          rowEl.classList.add('lifting'); rowEl.style.transform = `translateY(${ev.clientY - d.y0}px)`;
          const others = rows.filter((r) => r !== rowEl);
          let b = 0; for (const r of others) { const rc = r.getBoundingClientRect(); if (ev.clientY > rc.top + rc.height / 2) b++; }
          d.to = b;
          const g = grid.getBoundingClientRect(), ref = others[b] || others[b - 1];
          if (ref) { const rc = ref.getBoundingClientRect(); line.style.top = ((others[b] ? rc.top : rc.bottom) - g.top - 1) + 'px'; line.classList.add('on'); }
        },
        end: () => {
          line.remove(); rowEl.classList.remove('lifting'); rowEl.style.transform = '';
          if (!d.moved) { pick(); return; }
          // a tela mostra da frente para trás; a ordem guardada é de trás para a frente
          const sc = state.scene; syncOrder();
          const sid = sidOf(o), shown = [...sc.order].reverse().filter((id) => id !== sid);
          shown.splice(d.to, 0, sid); const before = sc.order.join();
          sc.order = shown.reverse(); markBg(); syncOrder();
          if (k !== 'bg') vid.sel = { k, id: o.id }; vid.asel = null;
          if (sc.order.join() !== before) { vchanged(); toast(orderToast(o)); }
          renderVideo();
        },
      };
    },
  });
}
/** Abre a edição do fundo (mídia ou degradê). */
function openBgPanel() { vid.sel = null; vid.asel = null; vid.panel = true; if (isMont()) { vid.cat = 'cenas'; renderVideo(); return; } vid.cat = background.kind !== 'none' ? 'editar' : 'fundo'; renderVideo(); }
function orderToast(o) { const [p, n] = stackPos(o); const m = p === 1 ? 'Agora está na frente de tudo.' : p === n ? 'Agora está atrás de tudo.' : `Agora é o ${p}º de ${n} (contando da frente).`; return hiddenByBg(o) ? m + ' Está atrás do fundo: só aparece se você deixar o fundo transparente ou menor.' : m; }
function vtimelineCard() {
  const sc = state.scene;
  const L = previewLen() || 30;
  const z = vid.tz || 1;
  const rows = [];
  const snapEdges = (self) => { const e = [0, L, previewTime()]; for (const o of [...sc.layers, ...sc.fx]) { if (o === self) continue; const [a, b] = elSpan(o, L); e.push(a, b); } if (isMont()) e.push(...montUI.edges()); return e; };
  const bar = (k, o) => {
    const [a, b] = elSpan(o, L);
    const el = h('div', { class: 'vtbar' + (k === 'fx' ? ' fx' : ''), style: `left:${(a / L) * 100}%;width:${Math.max(0.5, ((b - a) / L) * 100)}%`, title: 'Arraste para mudar quando aparece; puxe as pontas para mudar a duração (no celular: toque e segure para mover)' },
      h('i', { class: 'vth l', 'data-h': 'l' }), h('span', { class: 'vtlbl' }, elIcon(k, o) + ' ' + elName(k, o)), h('i', { class: 'vth r', 'data-h': 'r' }));
    const isSel = vid.sel?.k === k && vid.sel.id === o.id;
    vtGrab(el, {
      // no celular as pontas do item escolhido puxam na hora; o resto pede toque e segure
      now: (e) => isSel && e.target.dataset.h,
      tap: () => { vid.sel = { k, id: o.id }; vid.asel = null; renderVideo(); },
      start: (e) => {
        const tr = el.parentElement.getBoundingClientRect();
        const d = { mode: e.target.dataset?.h || 'm', x0: e.clientX, a, b, w: tr.width, moved: false, edges: snapEdges(o) };
        vid.sel = { k, id: o.id }; vid.asel = null;
        el.classList.add('drag');
        el.closest('.vtgrid').querySelectorAll('.vtrow.sel').forEach((r) => r.classList.remove('sel')); el.closest('.vtrow').classList.add('sel');
        return {
          move: (ev) => {
            if (Math.abs(ev.clientX - d.x0) > 3) d.moved = true; if (!d.moved) return;
            const dt = ((ev.clientX - d.x0) / d.w) * L, tol = (8 / d.w) * L;
            const snap = (v) => { let best = Math.round(v * 10) / 10, bd = tol; for (const x of d.edges) if (Math.abs(x - v) < bd) { bd = Math.abs(x - v); best = x; } return best; };
            const MIN = Math.min(0.5, L / 4);
            let na = d.a, nb = d.b;
            if (d.mode === 'l') na = Math.max(0, Math.min(d.b - MIN, snap(d.a + dt)));
            else if (d.mode === 'r') nb = Math.min(L, Math.max(d.a + MIN, snap(d.b + dt)));
            else { const len = d.b - d.a; na = snap(d.a + dt); const nb2 = snap(d.b + dt); if (Math.abs(nb2 - (d.b + dt)) < Math.abs(na - (d.a + dt))) na = nb2 - len; na = Math.max(0, Math.min(L - len, na)); nb = na + len; }
            o.t0 = Math.round(na * 100) / 100; o.t1 = nb >= L - 0.05 ? null : Math.round(nb * 100) / 100;
            el.style.left = (na / L) * 100 + '%'; el.style.width = ((nb - na) / L) * 100 + '%';
            vid.scrub = d.mode === 'r' ? Math.max(0, nb - 0.05) : na;
            const tt = $('#vtTime'); if (tt) tt.textContent = `${fmtTime(na)} – ${fmtTime(nb)}`;
          },
          end: () => { el.classList.remove('drag'); if (d.moved) vchanged(); renderVideo(); },
        };
      },
    });
    return el;
  };
  // ---- faixas de áudio do projeto (a linha do tempo do Editor), com outros projetos como blocos
  const audioRows = () => {
    if (isMont()) return montUI.audioRows(L);
    const out = [];
    if (videoSource() !== 'timeline') {
      out.push(h('div', { class: 'vtrow vtaudio' },
        h('div', { class: 'vtname', onclick: () => { vid.sel = null; vid.asel = null; vid.panel = true; vid.cat = 'audio'; renderVideo(); } }, h('span', { class: 'vricon' }, '🌿'), h('span', { class: 'vrname' }, 'Som · loop')),
        h('div', { class: 'vttrack' }, h('button', { type: 'button', class: 'vtbar abar k-mix', style: 'left:0;width:100%', onclick: () => { vid.sel = null; vid.asel = null; vid.panel = true; vid.cat = 'audio'; renderVideo(); } },
          h('span', { class: 'vtlbl' }, `🌿 Loop dos Sons + Música (${fmtTime(L)}) · toque para trocar`)))));
      return out;
    }
    const tl = tlState();
    const edgesA = (self) => { const e = [0, previewTime()]; for (const c of tl.clips) if (c !== self) e.push(c.start, clipEnd(c)); for (const o of [...sc.layers, ...sc.fx]) { const [a, b] = elSpan(o, L); e.push(a, b); } return e; };
    // todo o som deste projeto (Sons + Música + o que foi montado no Editor) entra como UMA faixa;
    // para mexer nos sons dessa faixa, a pessoa vai ao Editor
    const own = tl.clips.filter((c) => c.kind !== 'proj');
    if (own.length) {
      const a0 = Math.min(...own.map((c) => c.start)), b0 = Math.max(...own.map((c) => clipEnd(c))), span = Math.max(0.01, b0 - a0);
      const usedTracks = tl.tracks.filter((t) => own.some((c) => c.track === t.id));
      const allMuted = usedTracks.length && usedTracks.every((t) => t.mute);
      const lanes = usedTracks.map((t, i) => own.filter((c) => c.track === t.id).map((c) => h('i', { class: 'vtmixseg' + (t.mute || c.mute ? ' off' : ''),
        style: `left:${((c.start - a0) / span) * 100}%;width:${Math.max(0.6, (clipDur(c) / span) * 100)}%;top:${16 + (i * 60) / Math.max(1, usedTracks.length)}%;height:${Math.max(6, 60 / Math.max(1, usedTracks.length) - 4)}%` }))).flat();
      const n = usedTracks.length;
      const pick = () => { vid.asel = 'mix'; vid.sel = null; vid.panel = true; renderVideo(); };
      out.push(h('div', { class: 'vtrow vtaudio vtmix' + (vid.asel === 'mix' ? ' sel' : '') + (allMuted ? ' off' : '') },
        h('div', { class: 'vtname', title: 'Som do projeto', onclick: pick }, h('span', { class: 'vricon' }, '🎵'), h('span', { class: 'vrname' }, 'Som do projeto')),
        h('div', { class: 'vttrack' }, h('button', { type: 'button', class: 'vtbar abar k-mixall' + (vid.asel === 'mix' ? ' on' : ''), style: `left:${(a0 / L) * 100}%;width:${Math.max(0.4, (span / L) * 100)}%`,
          title: 'Todo o som do projeto numa faixa. Toque para ver; para editar os sons, use o Editor.', onclick: pick },
        ...lanes, h('span', { class: 'vtlbl' }, `🎵 Som do projeto · ${n} ${n === 1 ? 'faixa' : 'faixas'} · ${fmtTime(span)}`)))));
    }
    // outros projetos juntados ao vídeo: blocos que dá para mover aqui mesmo
    const projClips = tl.clips.filter((c) => c.kind === 'proj');
    for (const tr of projClips.length ? [{ id: '__proj', name: 'Outros projetos' }] : []) {
      const clips = projClips;
      const track = h('div', { class: 'vttrack' });
      for (const c of clips) {
        const el = h('div', { class: 'vtbar abar k-' + c.kind + (vid.asel === c.id ? ' on' : '') + (c.mute ? ' cmuted' : ''), style: `left:${(c.start / L) * 100}%;width:${Math.max(0.4, (clipDur(c) / L) * 100)}%`,
          title: clipName(c) + ' · ' + fmtTime(c.start) + '–' + fmtTime(clipEnd(c)) + ' · arraste para mudar quando entra (no celular: toque e segure)' },
        h('span', { class: 'vtlbl' }, (c.link ? '🔗 ' : '') + clipName(c)));
        vtGrab(el, {
          tap: () => { vid.asel = c.id; vid.sel = null; renderVideo(); },
          start: (e) => {
            const w = track.getBoundingClientRect().width, d = { x0: e.clientX, s: c.start, moved: false, edges: edgesA(c) };
            vid.asel = c.id; vid.sel = null; el.classList.add('drag');
            return {
              move: (ev) => {
                if (Math.abs(ev.clientX - d.x0) > 3) d.moved = true; if (!d.moved) return;
                const dur = clipDur(c), tol = (8 / w) * L;
                let ns = Math.max(0, Math.round((d.s + ((ev.clientX - d.x0) / w) * L) * 10) / 10);
                for (const x of d.edges) { if (Math.abs(x - ns) < tol) { ns = x; break; } if (Math.abs(x - (ns + dur)) < tol) { ns = Math.max(0, x - dur); break; } }
                c.start = ns; el.style.left = (ns / L) * 100 + '%';
                const tt = $('#vtTime'); if (tt) tt.textContent = `${fmtTime(ns)} – ${fmtTime(ns + dur)}`;
              },
              end: () => { el.classList.remove('drag'); if (d.moved) { previewAn = null; save(); if (timeline.playing) tlStop(); schedulePreviewAnalysis(300); } renderVideo(); },
            };
          },
        });
        track.append(el);
      }
      out.push(h('div', { class: 'vtrow vtaudio vtprojs' + (clips.some((c) => c.id === vid.asel) ? ' sel' : '') },
        h('div', { class: 'vtname', title: 'Outros projetos juntados ao vídeo' }, h('span', { class: 'vricon' }, '📁'), h('span', { class: 'vrname' }, tr.name)),
        track));
    }
    return out;
  };
  const row = (k, o) => {
    const selected = vid.sel?.k === k && vid.sel.id === o.id;
    const canLock = k === 'layer' && pvCanEdit(o);
    const track = h('div', { class: 'vttrack' }, bar(k, o), ...Object.values(o.ak || {}).flat().map((p) => h('i', { class: 'vtkf ak', style: `left:${(p.t / L) * 100}%`, title: 'Controle animado em ' + fmtTime(p.t) })), ...(o.kf || []).map((kf) => h('i', { class: 'vtkf', style: `left:${(kf.t / L) * 100}%`, title: 'Quadro-chave em ' + fmtTime(kf.t), onpointerdown: (e) => { e.stopPropagation(); vid.scrub = kf.t; vid.sel = { k, id: o.id }; renderVideo(); } })));
    const name = h('div', { class: 'vtname', title: 'Toque para editar. Segure e arraste para cima ou para baixo para mudar o que fica na frente.' },
        h('button', { type: 'button', class: 'eye', 'aria-label': o.on ? 'Esconder' : 'Mostrar', title: o.on ? 'Esconder' : 'Mostrar', onclick: () => { o.on = !o.on; vchanged(); renderVideo(); } }, o.on ? '👁' : '◌'),
        canLock ? h('button', { type: 'button', class: 'eye lk' + (o.lock ? ' on' : ''), 'aria-label': o.lock ? 'Destravar' : 'Travar', title: o.lock ? 'Travado: não mexe ao tocar na prévia' : 'Travar (não mexe ao tocar na prévia)', onclick: () => { o.lock = !o.lock; vchanged(); renderVideo(); } }, o.lock ? '🔒' : '🔓') : null,
        h('span', { class: 'vricon' }, elIcon(k, o)), h('span', { class: 'vrname' }, elName(k, o)), h('span', { class: 'vtgrip', 'aria-hidden': 'true' }, '⠿'));
    const r = h('div', { class: 'vtrow vtel' + (k === 'fx' ? ' isfx' : '') + (selected ? ' sel' : '') + (o.on ? '' : ' off'), 'data-sid': o.id }, name, track);
    rowReorder(name, r, k, o);
    return r;
  };
  // de cima para baixo = da frente para trás (o de cima aparece na frente; um efeito muda só o que está abaixo dele)
  const stack = sceneStack(sc);
  if (stack.length) rows.push(h('div', { class: 'vtsep vtfront', title: 'O que está mais acima aparece na frente. Um efeito ✨ muda só o que está abaixo dele. Segure e arraste o nome para mudar a ordem.' },
    h('span', {}, '⬆ Frente ', h('small', { class: 'vtfhint' }, vid.wide ? '· o de cima fica na frente · ✨ efeito muda só o que está abaixo dele · arraste o nome para reordenar' : '· de cima = na frente · segure o ícone e arraste')), h('i')));
  const bgWrap = (icon, nm, track) => {
    const bg = sc.bg, name = h('div', { class: 'vtname', title: 'Toque para editar o fundo. Segure e arraste para pôr o fundo na frente ou atrás de outras camadas.' },
      h('button', { type: 'button', class: 'eye', 'aria-label': bg.hide ? 'Mostrar o fundo' : 'Esconder o fundo', title: bg.hide ? 'Mostrar o fundo' : 'Esconder o fundo', onclick: () => { bg.hide = !bg.hide; vchanged(); renderVideo(); } }, bg.hide ? '◌' : '👁'),
      icon, nm, h('span', { class: 'vtgrip', 'aria-hidden': 'true' }, '⠿'));
    const r = h('div', { class: 'vtrow bg vtel isbg' + (bg.hide ? ' off' : ''), 'data-sid': BG_ID }, name, track);
    rowReorder(name, r, 'bg', bg);
    return r;
  };
  const bgRow = () => {
    if (isMont()) return montUI.sceneRow(L, bgWrap);
    if (isSeq()) {
      const segs = bgSeq.segs(L), track = h('div', { class: 'vttrack vtseq' });
      segs.forEach((g, i) => {
        const m = bgSeq.items.get(g.c.id); const on = vid.clip === g.c.id && vid.cat === 'editar' && !vid.sel;
        track.append(h('button', { type: 'button', class: 'vtbar bgbar seg' + (on ? ' on' : ''), style: `left:${(g.s / L) * 100}%;width:${(g.len / L) * 100}%`, title: 'Toque para cortar e editar esta mídia',
          onclick: () => { vid.clip = g.c.id; vid.sel = null; vid.panel = true; vid.cat = 'editar'; renderVideo(); } },
          h('span', { class: 'vtlbl' }, `${i + 1}. ${(m?.name || 'mídia').replace(/\.[a-z0-9]+$/i, '')}`)));
      });
      segs.slice(0, -1).forEach((g, i) => {
        const dv = h('i', { class: 'vtdiv', style: `left:${(g.e / L) * 100}%`, title: 'Arraste para mudar quando troca de mídia' });
        let d = null;
        dv.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dv.setPointerCapture(e.pointerId); d = { x0: e.clientX, w: track.getBoundingClientRect().width, a: segs[i], b: segs[i + 1] }; dv.classList.add('drag'); });
        dv.addEventListener('pointermove', (e) => {
          if (!d) return;
          const MIN = Math.min(1, L / 20), tot = d.a.len + d.b.len;
          const la = Math.max(MIN, Math.min(tot - MIN, Math.round((d.a.len + ((e.clientX - d.x0) / d.w) * L) * 10) / 10));
          const ft = d.a.c.f + d.b.c.f; d.a.c.f = (la / tot) * ft; d.b.c.f = ((tot - la) / tot) * ft;
          dv.style.left = ((d.a.s + la) / L) * 100 + '%'; vid.scrub = d.a.s + la;
        });
        const end = () => { if (!d) return; d = null; dv.classList.remove('drag'); vchanged(); renderVideo(); };
        dv.addEventListener('pointerup', end); dv.addEventListener('pointercancel', end);
        track.append(dv);
      });
      return bgWrap(h('span', { class: 'vricon' }, '🎞️'), h('span', { class: 'vrname' }, `Fundo · ${segs.length} mídias`), track);
    } return bgWrap(h('span', { class: 'vricon' }, '🌄'), h('span', { class: 'vrname' }, 'Fundo · ' + (background.kind !== 'none' ? background.name : 'degradê')),
      h('div', { class: 'vttrack' }, h('button', { type: 'button', class: 'vtbar bgbar', style: 'left:0;width:100%', onclick: () => openBgPanel() }, h('span', { class: 'vtlbl' }, background.kind !== 'none' ? 'repete em loop até o fim · toque para editar' : 'degradê · toque para escolher uma imagem ou vídeo'))));
  };
  for (let i = stack.length - 1; i >= 0; i--) rows.push(stack[i][0] === 'bg' ? bgRow() : row(stack[i][0], stack[i][1]));
  rows.push(h('div', { class: 'vtsep' }, h('span', {}, '🔊 Som'), h('i')), ...audioRows());
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find((x) => L / x <= 8 * z) || 600;
  const ticks = []; for (let x = 0; x <= L + 0.001; x += step) ticks.push(h('span', { class: 'vttick', style: `left:${(x / L) * 100}%` }, fmtTime(x)));
  const t0 = vid.scrub ?? previewTime();
  // marquinhas menores entre os números (5 por intervalo) para ver o tempo com precisão
  const ruler = h('div', { class: 'vtruler', title: 'Toque ou arraste para mover o cursor (linha rosa)', style: `--minor:${((step / 5) / L) * 100}%` }, ...ticks, ...(isMont() ? montUI.marks(L) : []), h('i', { class: 'vtknob', id: 'vtKnob', style: `left:${(t0 / L) * 100}%` }, fmtTimeP(t0)));
  // cursor como no Editor: tocar ou arrastar na régua (ou, no PC, num espaço vazio de uma faixa) move a linha rosa;
  // se estava tocando, continua tocando do ponto novo ao soltar
  const tAt = (x) => { const r = ruler.getBoundingClientRect(); return Math.max(0, Math.min(L - 0.01, ((x - r.left) / r.width) * L)); };
  const setT = (t) => { vid.scrub = t; cursorUI(t, L); };
  let scrub = null;
  const scrubStart = (e, el) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} scrub = { el, was: previewPlaying() }; if (scrub.was) previewPause(); setT(tAt(e.clientX)); el.classList.add('scrubbing'); };
  const scrubMove = (e) => { if (scrub) setT(tAt(e.clientX)); };
  const scrubEnd = () => { if (!scrub) return; const { was, el } = scrub; scrub = null; el.classList.remove('scrubbing');
    if (was) { previewPlayFrom(vid.scrub); return; }
    const s2 = selItem(); if (s2?.o?.kf?.length || vid.sec === 'anim') renderVideo(); };
  ruler.addEventListener('pointerdown', (e) => scrubStart(e, ruler));
  ruler.addEventListener('pointermove', scrubMove); ruler.addEventListener('pointerup', scrubEnd); ruler.addEventListener('pointercancel', scrubEnd);
  const it = selItem();
  const zoomBy = (f) => { vid.tz = Math.max(1, Math.min(vtMaxZ(), Math.round((vid.tz || 1) * f * 100) / 100)); vid.zoomAt = previewTime() / L; renderVideo(); };
  const grid = h('div', { class: 'vtgrid', style: `--z:${z}` },
    h('div', { class: 'vtrow vtrulerrow' }, h('div', { class: 'vtname' }, h('small', { class: 'hint' }, 'Tempo')), h('div', { class: 'vttrack' }, ruler)),
    ...rows, h('div', { class: 'vtplayhead', id: 'vtPlay', style: `--p:${(t0 / L).toFixed(5)}`, title: 'Arraste a linha rosa para ver outro ponto do vídeo' }));
  // a própria linha rosa também pode ser arrastada (não só a régua)
  const phEl = grid.lastChild;
  phEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); scrubStart(e, phEl); });
  phEl.addEventListener('pointermove', (e) => { e.stopPropagation(); scrubMove(e); });
  phEl.addEventListener('pointerup', (e) => { e.stopPropagation(); scrubEnd(); }); phEl.addEventListener('pointercancel', (e) => { e.stopPropagation(); scrubEnd(); });
  const scroll = h('div', { class: 'vtscroll' }, grid);
  // toque numa parte vazia de uma faixa leva o cursor (linha rosa) para lá; no PC dá para arrastar
  const emptyTrack = (e) => { const tr = e.target.closest?.('.vttrack'); return tr && e.target === tr && !tr.closest('.vtrulerrow') ? tr : null; };
  grid.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0 && emptyTrack(e)) scrubStart(e, grid); });
  grid.addEventListener('pointermove', scrubMove); grid.addEventListener('pointerup', scrubEnd); grid.addEventListener('pointercancel', scrubEnd);
  grid.addEventListener('click', (e) => {
    if (e.pointerType === 'mouse' || !emptyTrack(e)) return;
    const t = tAt(e.clientX); if (previewPlaying()) previewPlayFrom(t); else setT(t);
  });
  vtPinch(scroll, grid);
  if (isMont()) montUI.strips(scroll, grid);
  // PC: Ctrl + rodinha do mouse = zoom na linha do tempo (sem Ctrl a rodinha rola normalmente)
  let wz = 1, wzT = 0;
  scroll.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); wz *= e.deltaY < 0 ? 1.15 : 1 / 1.15; clearTimeout(wzT); wzT = setTimeout(() => { const f = wz; wz = 1; zoomBy(f); }, 70); }, { passive: false });
  // botões de zoom: mantém o cursor (linha rosa) no meio da tela
  if (z > 1) requestAnimationFrame(() => {
    if (vid.zoomAt != null) { const lw = grid.firstChild.firstChild.offsetWidth; scroll.scrollLeft = lw + (grid.offsetWidth - lw) * vid.zoomAt - (scroll.clientWidth + lw) / 2; vid.zoomAt = null; }
    else if (vid.tlScroll != null) scroll.scrollLeft = vid.tlScroll;
  });
  else vid.zoomAt = null;
  // mantém a rolagem de cima para baixo entre as atualizações e mostra a faixa do item escolhido
  requestAnimationFrame(() => {
    if (vid.tlScrollY) scroll.scrollTop = vid.tlScrollY;
    const sr = grid.querySelector('.vtrow.sel, .vtbar.abar.on, .vtscene.on'), rr = sr?.closest('.vtrow') || sr; if (!rr) return;
    const top = rr.offsetTop, ruler = grid.firstChild.offsetHeight;
    if (top - ruler < scroll.scrollTop) scroll.scrollTop = top - ruler - 2;
    else if (top + rr.offsetHeight > scroll.scrollTop + scroll.clientHeight) scroll.scrollTop = top + rr.offsetHeight - scroll.clientHeight + 2;
  });
  scroll.addEventListener('scroll', () => { vid.tlScroll = scroll.scrollLeft; vid.tlScrollY = scroll.scrollTop; }, { passive: true });
  return h('section', { class: 'card vtl' },
    h('div', { class: 'vthead' },
      h('b', { class: 'vthtitle' }, 'Linha do tempo'),
      ...(vid.wide ? [] : [stepBtn(-1), stepBtn(1)]),
      h('span', { id: 'vtTime', class: 'vttime' }),
      h('span', { class: 'grow' }),
      ...(isMont() ? montUI.headButtons(it) : []),
      it && vid.wide ? h('button', { class: 'chip small', type: 'button', title: 'Dividir o item escolhido no cursor', onclick: () => splitSel(it) }, '✂️', h('span', { class: 'bbtxt' }, ' Dividir')) : null,
      it && vid.wide && it.k === 'layer' && pvCanEdit(it.o) ? h('button', { class: 'chip small', type: 'button', title: 'Marcar um quadro-chave (◆) neste ponto', onclick: () => { const t = previewTime(); keyAt(it.o, t, L); vid.scrub = t; vid.sec = 'anim'; vchanged(); renderVideo(); toast('◆ Quadro-chave em ' + fmtTime(t) + '. Mude posição/tamanho/giro em outro ponto e marque de novo.'); } }, '◆', h('span', { class: 'bbtxt' }, ' Marcar')) : null,
      h('button', { class: 'chip small addproj', type: 'button', title: 'Juntar outro projeto seu ao vídeo (o som dele entra como um bloco)', onclick: () => pickProjects('Juntar um projeto ao vídeo', (p, where) => { const c = addProjectClip(p, where); vid.asel = c.id; vid.sel = null; renderVideo(); schedulePreviewAnalysis(300); }) }, '📁', h('span', { class: 'bbtxt' }, ' ＋ Projeto')),
      h('div', { class: 'vzoom', role: 'group', 'aria-label': 'Zoom da linha do tempo' },
        h('button', { class: 'chip small vz', type: 'button', title: 'Afastar (ou pinça com dois dedos)', 'aria-label': 'Afastar: diminuir o zoom da linha do tempo', disabled: z <= 1, onclick: () => zoomBy(1 / 1.6) }, '−'),
        h('button', { class: 'chip small vz vzfit', type: 'button', title: 'Ver o vídeo inteiro', 'aria-label': 'Ver o vídeo inteiro na linha do tempo', disabled: z <= 1, onclick: () => { vid.tz = 1; vid.tlScroll = 0; renderVideo(); } }, z > 1 ? Math.round(z * 10) / 10 + '×' : '⤢'),
        h('button', { class: 'chip small vz', type: 'button', title: 'Aproximar (ou pinça com dois dedos)', 'aria-label': 'Aproximar: aumentar o zoom da linha do tempo', disabled: z >= vtMaxZ(), onclick: () => zoomBy(1.6) }, '＋'))),
    scroll);
}

const filterName = (p) => VFX_TYPES.filtro.controls[1].options.find((x) => x.v === p)?.t || p;

// ---------- painel de propriedades do item selecionado
// v1.97: os mesmos controles servem a peças da capa (Exportar › Capa): quem é dono do objeto decide o que redesenhar
const CTL_OWNER = new WeakMap();
function ctrlFor(c, obj, onCh) {
  const own = CTL_OWNER.get(obj);
  onCh ||= own?.ch || vchanged;
  if (obj.ak?.[c.key] && !own) { // v2.0: controle animado: mostra o valor deste ponto e mexer aqui marca ◆ no cursor
    const T = previewTime(), keep = onCh; obj = new Proxy(obj, { get: (o, k) => (k === c.key ? animated(o, previewTime())[k] : o[k]), set: (o, k, v) => { if (k === c.key) { if (!previewPlaying()) vid.scrub = T; setPoint(o, k, previewPlaying() ? previewTime() : T, v); } else o[k] = v; return true; } });
    onCh = () => keep(); c = { ...c, label: '◆ ' + c.label };
  }
  const rerender = own?.re || renderVideo;
  if (c.type === 'color') return color(c.label, obj[c.key], (v) => { obj[c.key] = v; onCh(); });
  if (c.type === 'check') return toggle(c.label, !!obj[c.key], (v) => { obj[c.key] = v; onCh(); });
  if (c.type === 'select') return select(c.label, c.options, obj[c.key], (v) => { obj[c.key] = v; onCh(); rerender(); });
  if (c.type === 'text') return h('label', { class: 'ctl wide' }, h('span', { class: 'lbl' }, c.label), h('textarea', { rows: 2, value: obj[c.key] || '', oninput: (e) => { obj[c.key] = e.target.value; onCh(); } }));
  if (c.type === 'time') {
    const L = previewLen() || 30;
    const isEnd = c.key === 't1';
    const val = isEnd ? (obj.t1 == null ? L : obj.t1) : (obj.t0 || 0);
    return slider(c.label, Math.min(L, val), 0, Math.round(L * 10) / 10, 0.1, (v) => {
      if (isEnd) obj.t1 = v >= L - 0.05 ? null : Math.max((obj.t0 || 0) + 0.2, v); else obj.t0 = Math.min(v, (obj.t1 ?? L) - 0.2);
      vid.scrub = isEnd ? Math.max(0, (obj.t1 ?? L) - 0.05) : obj.t0; onCh();
    }, (v) => (isEnd && v >= L - 0.05 ? 'até o fim' : fmtTime(v) + (v % 1 ? ',' + Math.round((v % 1) * 10) : '')));
  }
  const fmt = c.unit ? (v) => v.toFixed(1).replace('.', ',') + ' ' + c.unit : c.key === 'rot' ? (v) => v + '°' : c.max > 3 ? (v) => String(v) : c.key === 'speed' ? (v) => v.toFixed(1) + '×' : c.min < 0 ? (v) => (v > 0 ? '+' : '') + Math.round(v * 100) + '%' : undefined;
  return slider(c.label, obj[c.key] ?? c.min, c.min, c.max, c.step, (v) => { obj[c.key] = v; onCh(); }, fmt);
}
// ---------- editor de efeitos padronizado (o mesmo para textos, formas e visualizadores)
function elFxEditor(o) {
  o.fx ||= [];
  const allowed = Object.entries(ELFX_TYPES).filter(([, d]) => !d.only || d.only === o.type);
  let cur = o.fx.find((f) => f.id === vid.elfx) || o.fx[o.fx.length - 1];
  const list = o.fx.length ? h('div', { class: 'fxlist' }, o.fx.map((f) => {
    const d = ELFX_TYPES[f.type] || { name: f.type, icon: '✨' };
    return h('div', { class: 'fxchip' + (f === cur ? ' sel' : '') + (f.on ? '' : ' off') },
      h('button', { type: 'button', class: 'fxname', onclick: () => { vid.elfx = f.id; renderVideo(); } }, d.icon + ' ' + d.name),
      h('button', { type: 'button', class: 'fxi', 'aria-label': f.on ? 'Desligar ' + d.name : 'Ligar ' + d.name, title: f.on ? 'Desligar' : 'Ligar', onclick: () => { f.on = !f.on; vchanged(); renderVideo(); } }, f.on ? '👁' : '◌'),
      h('button', { type: 'button', class: 'fxi', 'aria-label': 'Remover ' + d.name, title: 'Remover', onclick: () => { o.fx = o.fx.filter((x) => x !== f); vchanged(); renderVideo(); } }, '✕'));
  })) : h('p', { class: 'hint' }, 'Nenhum efeito neste elemento ainda.');
  const ctrls = cur && ELFX_TYPES[cur.type] ? h('div', { class: 'grid2 fxctrls' }, ELFX_TYPES[cur.type].controls.map((c) => ctrlFor(c, cur))) : null;
  return h('div', { class: 'pgroup' }, h('span', { class: 'wgroup' }, `Efeitos deste elemento (${o.fx.length})`),
    list, ctrls,
    h('p', { class: 'hint' }, 'Estes efeitos mudam só este elemento. Dá para juntar vários (ex.: Preto e branco + Zoom lento).'),
    ...ELFX_GROUPS.flatMap(([g, gname]) => { const its = allowed.filter(([, d]) => (d.group || 'mov') === g); return its.length ? [h('span', { class: 'wgroup' }, gname),
      h('div', { class: 'vfxgrid small' }, its.map(([type, d]) => {
        const has = o.fx.find((f) => f.type === type);
        return h('button', { type: 'button', class: 'vfxtile' + (has ? ' on' : ''), title: has ? 'Já adicionado: toque para ajustar' : 'Adicionar', onclick: () => {
          if (has) vid.elfx = has.id; else { const n = newElFx(type); o.fx.push(n); vid.elfx = n.id; }
          vchanged(); renderVideo();
        } }, h('span', {}, d.icon), h('small', {}, d.name));
      }))] : []; }),
    o.fx.length ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => { o.fx = []; vchanged(); renderVideo(); } }, '🧹 Tirar os efeitos deste elemento') : null);
}
function groupBox(title, ctrls, o, open = false, onChFor) {
  return h('details', { class: 'pgroup pdet', open: open || vid.open?.[title] || null, ontoggle: (e) => { (vid.open ||= {})[title] = e.target.open; } },
    h('summary', { class: 'wgroup' }, title), h('div', { class: 'grid2' }, ctrls.map((c) => ctrlFor(c, o, onChFor?.(c)))));
}
/** Tamanho de imagem/vídeo por cima: de bem pequeno (3%) até cobrir a tela toda. */
const IMG_SIZE = { key: 'size', label: 'Tamanho', min: 0.03, max: 8, step: 0.01 };
/** Atalhos de tamanho: Pequena, Média, Grande, Caber na tela e Tela cheia (calculados pela proporção da imagem). */
// v1.62: inserir imagens/GIF/vídeo por cima (separado do fundo), acessível de qualquer lugar do Vídeo
const overlayPlace = (i) => ({ x: [0.5, 0.32, 0.68, 0.32, 0.68][i % 5] + (Math.floor(i / 5) % 3) * 0.03, y: [0.5, 0.32, 0.32, 0.68, 0.68][i % 5] + (Math.floor(i / 5) % 3) * 0.03 });
async function addOverlayImage(id, name, render = true) {
  const sc = state.scene; const k = sc.layers.filter((l) => l.type === 'imagem').length;
  const n = { ...newLayer('imagem'), mediaId: id, name: (name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 24), ...overlayPlace(k), size: k ? 0.35 : 0.45 };
  sc.layers.push(n); vid.sel = { k: 'layer', id: n.id }; vid.sec = 'imagem'; vid.cat = 'imagens'; vid.panel = true;
  if (render) { await loadOverlays(); vchanged(); renderVideo(); } return n;
}
function pickOverlayFiles() {
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp,image/*,video/*,.gif,.mp4,.webm,.mov', multiple: true, class: 'hidden', onchange: async (e) => {
    const files = [...e.target.files]; file.remove(); if (!files.length) return; let n = 0;
    for (const f of files) {
      const isVid = /^video\//.test(f.type) || /\.(mp4|webm|mov|m4v)$/i.test(f.name);
      if (f.size > (isVid ? 300 : 30) * 1024 * 1024) { toast(`${f.name}: ${isVid ? 'vídeo muito grande (máx. 300 MB)' : 'imagem muito grande (máx. 30 MB)'}.`); continue; }
      if (isVid || /gif$/i.test(f.type)) toast('Preparando o vídeo por cima…');
      const id = 'm' + Date.now() + '_' + n; await db.set('media', id, { name: f.name, type: f.type || (isVid ? 'video/mp4' : 'image/png'), blob: f, added: Date.now() }); await addOverlayImage(id, f.name, false); n++;
    }
    if (n) { await loadOverlays(); vchanged(); renderVideo(); toast(n === 1 ? 'Imagem adicionada. Arraste na prévia para mover; puxe os cantos para mudar o tamanho.' : `${n} imagens adicionadas. Clique numa para mover, redimensionar e pôr efeitos só nela.`); }
  } });
  document.body.append(file); file.click();
}

// v1.69: igualar a luz das imagens (brilho, contraste e cor viva) usando a média de todas ou uma imagem de referência
function imageLightStats(o) {
  const img = overlaySrc(o); if (!img) return null;
  const IW = img.videoWidth || img.displayWidth || img.width, IH = img.videoHeight || img.displayHeight || img.height; if (!IW || !IH) return null;
  const sx = (o.cropL || 0) * IW, sy = (o.cropT || 0) * IH, sw = Math.max(1, (1 - (o.cropL || 0) - (o.cropR || 0)) * IW), sh = Math.max(1, (1 - (o.cropT || 0) - (o.cropB || 0)) * IH);
  const k = Math.min(1, 128 / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * k)), hh = Math.max(1, Math.round(sh * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, sx, sy, sw, sh, 0, 0, w, hh);
  let px; try { px = g.getImageData(0, 0, w, hh).data; } catch { return null; }
  let n = 0, sum = 0, sum2 = 0, chroma = 0;
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3] / 255; if (a < 0.5) continue; // partes transparentes não contam
    const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255, y = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    n++; sum += y; sum2 += y * y; chroma += Math.max(r, gg, b) - Math.min(r, gg, b);
  }
  if (n < 16) return null;
  const m = sum / n; return { m, s: Math.sqrt(Math.max(1e-6, sum2 / n - m * m)), c: chroma / n };
}
function equalizeImageLight(ref = null) {
  const sc = state.scene, list = sc.layers.filter((l) => l.type === 'imagem');
  const st = list.map((o) => [o, imageLightStats(o)]).filter(([, x]) => x);
  if (st.length < (ref ? 1 : 2)) { toast(ref ? 'Não deu para ler esta imagem.' : 'Coloque pelo menos 2 imagens no vídeo para igualar a luz.'); return; }
  const r0 = ref && st.find(([o]) => o.id === ref.id);
  const avg = (f) => st.reduce((a, [, x]) => a + f(x), 0) / st.length;
  // alvo = a referência como ela aparece agora (com seus ajustes) ou a média de todas
  const look = (o, x) => { const b = o.bright ?? 1, c = o.contrast ?? 1; return { m: (x.m * b - 0.5) * c + 0.5, s: x.s * b * c, c: x.c * b * c * (o.sat ?? 1) }; };
  const T = r0 ? look(r0[0], r0[1]) : { m: avg((x) => x.m), s: avg((x) => x.s), c: avg((x) => x.c) };
  const cl = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)) * 100) / 100;
  const before = list.map((o) => [o, o.bright, o.contrast, o.sat]);
  let n = 0;
  for (const [o, x] of st) {
    if (r0 && o === r0[0]) continue;
    // CSS: brightness(b) e depois contrast(c): média (m·b − 0,5)·c + 0,5 e desvio s·b·c
    const den = x.m * T.s - x.s * (T.m - 0.5);
    let b = den > 0.01 ? (0.5 * T.s) / den : T.m / Math.max(0.02, x.m);
    const bb = cl(b, 0.2, 3);
    // se o brilho bateu no limite, o contraste ajuda a chegar na média (luz) em vez do desvio
    let c = T.s / Math.max(0.005, x.s * bb);
    if (bb !== Math.round(b * 100) / 100) { const d = x.m * bb - 0.5; if (Math.abs(d) > 0.02 && (T.m - 0.5) / d > 0) c = (T.m - 0.5) / d; }
    b = bb; c = cl(c, 0.3, 2);
    const sat = x.c * b * c > 0.02 && T.c > 0.02 ? cl(T.c / (x.c * b * c), 0, 2) : (o.sat ?? 1);
    o.bright = b; o.contrast = c; o.sat = sat; n++;
  }
  vchanged(); renderVideo();
  toastAct(r0 ? `Luz de ${n} imagem(ns) igualada à desta.` : `Luz de ${n} imagens igualada (média de todas).`, 'Desfazer', () => { for (const [o, b, c, s] of before) { o.bright = b; o.contrast = c; o.sat = s; } vchanged(); renderVideo(); });
}
function lightRow(o) {
  const k = state.scene.layers.filter((l) => l.type === 'imagem').length;
  if (k < 2) return null;
  return h('div', { class: 'chips small imglight' },
    h('button', { type: 'button', class: 'chip', title: 'Ajusta brilho, contraste e cor viva para todas as imagens ficarem com a mesma luz', onclick: () => equalizeImageLight() }, '☀️ Igualar luz de todas'),
    o ? h('button', { type: 'button', class: 'chip', title: 'As outras imagens ficam com a mesma luz desta', onclick: () => equalizeImageLight(o) }, '🎯 Igualar à esta') : null);
}
function imgSizeRow(o, rr) {
  const set = (fit) => {
    const W = previewCanvas?.width || 1920, H = previewCanvas?.height || 1080, M = Math.min(W, H);
    const [w1, h1] = imageSize({ ...o, size: 1 }, M);
    const tgt = o.kf?.length ? keyAt(o, previewTime(), previewLen() || 30) : o;
    if (typeof fit === 'number') tgt.size = fit;
    else { tgt.size = Math.round((fit === 'cover' ? Math.max(W / w1, H / h1) : Math.min(W / w1, H / h1)) * 1000) / 1000; tgt.x = 0.5; tgt.y = 0.5; tgt.rot = 0; }
    rr();
  };
  return h('div', { class: 'chips small imgsizes' },
    [['Pequena', 0.25], ['Média', 0.6], ['Grande', 1.2], ['⤢ Caber na tela', 'contain'], ['⛶ Tela cheia', 'cover']].map(([t, v]) => h('button', { type: 'button', class: 'chip', onclick: () => set(v) }, t)));
}
/** Painel "Ordem": tudo o que há no vídeo, da frente para trás, com botões para mudar a posição do item escolhido. */
function orderBox(it) {
  const o = it.o, st = sceneStack(state.scene), idx = st.findIndex((e) => e[1] === o);
  const mv = (d) => { if (moveInStack(o, d)) { vchanged(); renderVideo(); toast(orderToast(o)); } else toast(d === 'onbg' ? 'Já está logo acima do fundo.' : d === 'top' || d === 1 ? 'Já está na frente de tudo.' : 'Já está atrás de tudo.'); };
  const go = (k, x) => { if (k === 'bg') { openBgPanel(); return; } vid.sel = { k, id: x.id }; vid.lastSel = x.id; vid.sec = 'ordem'; vid.asel = null; renderVideo(); };
  // efeitos ligados que estão acima deste elemento (são os que mudam ele)
  const above = st.slice(idx + 1).filter(([k, x]) => k === 'fx' && x.on);
  const rows = [];
  for (let i = st.length - 1; i >= 0; i--) {
    const [k, x] = st[i], me = x === o, under = it.k === 'fx' && i < idx, on = k === 'bg' ? !x.hide : x.on;
    rows.push(h('button', { type: 'button', class: 'stackrow' + (k === 'fx' ? ' fx' : '') + (k === 'bg' ? ' isbg' : '') + (me ? ' on' : '') + (on ? '' : ' off') + (under ? ' under' : ''), 'aria-current': me ? 'true' : null, onclick: () => go(k, x) },
      h('span', { class: 'snum' }, String(st.length - i)), h('span', {}, elIcon(k, x)), h('b', {}, elName(k, x)),
      h('small', {}, me ? 'este' : k === 'fx' ? 'efeito' : under ? 'com o efeito' : hiddenByBg(x) ? 'atrás do fundo' : '')));
  }
  const isFx = it.k === 'fx', isBg = it.k === 'bg';
  return h('div', {},
    h('p', { class: 'hint' }, isBg
      ? 'O fundo também pode ir para a frente ou para trás. Ele cobre a tela inteira: o que ficar atrás dele só aparece se você baixar a transparência ou diminuir o fundo (Editar mídia → Tamanho).'
      : isFx
      ? 'Um efeito muda só o que está ABAIXO dele nesta lista (marcado com a faixa roxa). O que está acima fica sem o efeito.'
      : above.length ? `O número 1 aparece na frente de todos. Este elemento recebe ${above.length === 1 ? 'o efeito' : 'os efeitos'} ${above.map(([, x]) => elName('fx', x)).join(', ')}, porque ${above.length === 1 ? 'ele está' : 'eles estão'} acima dele.`
      : 'O número 1 aparece na frente de todos. Nenhum efeito do vídeo está acima deste elemento, então ele fica sem efeitos do vídeo.'),
    h('div', { class: 'stacklist', role: 'list', 'aria-label': 'Ordem, da frente para trás' }, ...rows),
    h('div', { class: 'ordbtns' },
      h('button', { type: 'button', class: 'tbtn', title: 'Na frente de tudo', onclick: () => mv('top') }, '⏫ Frente de tudo'),
      isFx ? h('button', { type: 'button', class: 'tbtn', title: 'Logo acima do fundo: o efeito muda só o fundo e o que estiver atrás dele', onclick: () => mv('onbg') }, '🖼️ Só no fundo')
        : h('button', { type: 'button', class: 'tbtn', title: 'Atrás de tudo', onclick: () => mv('bottom') }, '⏬ Atrás de tudo'),
      h('button', { type: 'button', class: 'tbtn', title: 'Um para a frente', onclick: () => mv(1) }, '⬆ Subir'),
      h('button', { type: 'button', class: 'tbtn', title: 'Um para trás', onclick: () => mv(-1) }, '⬇ Descer')),
    h('p', { class: 'hint' }, vid.wide ? 'Dica: na linha do tempo, arraste o nome de uma linha para cima ou para baixo. Atalho: Ctrl+↑ / Ctrl+↓ (com Shift vai até o fim).' : 'Dica: na linha do tempo, segure o ícone de uma linha e arraste para cima ou para baixo.'));
}
/** Segure para ver o vídeo sem nenhum efeito (antes/depois). */
function compareBtn() {
  const b = h('button', { type: 'button', class: 'cmpbtn', title: 'Segure para ver sem os efeitos (antes); solte para voltar (depois)', 'aria-label': 'Segure para comparar antes e depois dos efeitos' }, h('span', { class: 'cmpa' }, '◐ Antes/depois'), h('span', { class: 'cmpb' }, 'Sem efeitos'));
  const on = (v) => (e) => { if (e.cancelable && v) e.preventDefault(); vid.compare = v; b.classList.toggle('on', v); };
  b.addEventListener('pointerdown', on(true)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, on(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(true)(e); } });
  b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') on(false)(e); });
  return b;
}
const d0 = (o) => LAYER_TYPES[o.type];
/** v2.0: quadros-chave em qualquer controle deslizante ou cor deste item (além de posição, tamanho e giro). */
function akFor(o, ctrls) {
  const seen = new Set(pvCanEdit(o) ? KF_KEYS : []), list = [];
  for (const c of ctrls) if (c && !seen.has(c.key) && ((c.type === 'color' && o[c.key]) || (c.min != null && (!c.type || c.type === 'range')))) { seen.add(c.key); list.push([c.key, c.label, c.min, c.max, c.step]); }
  return list.length ? h('details', { class: 'pgroup pdet', open: !!o.ak || vid.open?.ak || null, ontoggle: (e) => { (vid.open ||= {}).ak = e.target.open; } }, h('summary', { class: 'wgroup' }, '◆ Mudar um controle ao longo do tempo' + (o.ak ? ' · ligado' : '')),
    montUI.akBlock(o, list, previewTime(), (t) => { previewPause(); vid.scrub = t; renderVideo(); }, () => vchanged())) : '';
}
function vInspector(it) {
  const sc = state.scene, o = it.o, L = previewLen() || 30;
  const sec = curSec(it), ss = sectionsFor(it);
  let title, icon, def = null, body = [];
  if (it.k === 'fx') { const d = VFX_TYPES[o.type]; title = d.name; icon = d.icon; def = d.def; }
  else { const d = LAYER_TYPES[o.type]; def = d.def; icon = elIcon('layer', o); title = o.type === 'texto' ? 'Texto' : o.type === 'forma' ? 'Forma · ' + (SHAPES[o.shape]?.name || '') : o.type === 'imagem' ? 'Imagem' : d.name; }
  const rr = () => { vchanged(); renderVideo(); };
  const tbtn = (on, label, tip, fn) => h('button', { type: 'button', class: 'tbtn' + (on ? ' on' : ''), 'aria-pressed': String(!!on), title: tip, onclick: () => { fn(); rr(); } }, label);
  if (sec === 'ajustes' && it.k === 'fx') {
    const d = VFX_TYPES[o.type];
    const ctrls = d.controls.some((c) => c.key === 'amount') ? d.controls : [{ key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 }, ...d.controls];
    const targets = [{ v: '', t: 'Tudo que está abaixo dele' }, { v: BG_ID, t: '🌄 Só no fundo' }, ...sc.layers.map((l) => ({ v: l.id, t: elIcon('layer', l) + ' Só em ' + elName('layer', l) }))];
    if (o.only && !targets.some((x) => x.v === o.only)) targets.push({ v: o.only, t: '(item apagado)' });
    body.push(h('div', { class: 'grid2 onlyrow' }, select('Onde este efeito vale', targets, o.only || '', (v) => { if (v) o.only = v; else delete o.only; vchanged(); renderVideo(); })),
      h('div', { class: 'grid2' }, ctrls.map((c) => ctrlFor(c, o))),
      akFor(o, ctrls),
      h('div', { class: 'row fxreset' },
        h('button', { type: 'button', class: 'btn ghost small', title: 'Volta todos os controles deste efeito ao padrão', onclick: () => { Object.assign(o, JSON.parse(JSON.stringify(d.def))); rr(); } }, '↺ Voltar ao padrão'),
        h('button', { type: 'button', class: 'btn ghost small', title: 'Mostra o efeito na metade, mais forte ou no máximo', onclick: () => { const st = [0.25, 0.5, 0.75, 1]; o.amount = st.find((x) => x > (o.amount ?? 0) + 0.01) ?? 0.25; rr(); toast('Intensidade: ' + Math.round(o.amount * 100) + '%'); } }, '◐ Intensidade ' + Math.round((o.amount ?? 1) * 100) + '%')));
  } else if (sec === 'tempo') {
    body.push(h('p', { class: 'hint' }, 'Quando o efeito aparece e some (entra e sai suave).'), h('div', { class: 'grid2' }, TIME_GROUP[1].slice(0, 2).map((c) => ctrlFor(c, o))));
  } else if (sec === 'texto') {
    body.push(h('label', { class: 'ctl wide' }, h('span', { class: 'lbl' }, 'Texto'), h('textarea', { rows: 2, class: 'txtedit', value: o.text || '', oninput: (e) => { o.text = e.target.value; vchanged(); const n = $('.ved-insp .ihtxt h3'); if (n) n.textContent = 'Texto'; } })),
      h('div', { class: 'row tstyle' },
        tbtn(o.bold, h('b', {}, 'N'), 'Negrito', () => { o.bold = !o.bold; }), tbtn(o.italic, h('i', {}, 'I'), 'Itálico', () => { o.italic = !o.italic; }), tbtn(o.upper, 'AA', 'Tudo maiúsculo', () => { o.upper = !o.upper; }),
        ...[['left', '⇤', 'Alinhar à esquerda'], ['center', '↔', 'Centralizar'], ['right', '⇥', 'Alinhar à direita']].map(([v, ic, tip]) => tbtn((o.align || 'center') === v, ic, tip, () => { o.align = v; })),
        tbtn(o.flipH, '⇋', 'Espelhar (inverter)', () => { o.flipH = !o.flipH; }), tbtn(o.flipV, '⇅', 'Virar de cabeça para baixo', () => { o.flipV = !o.flipV; })),
      h('span', { class: 'wgroup' }, 'Fonte'),
      h('div', { class: 'fontpick' }, (TEXT_GROUPS[0][1].find((c) => c.key === 'font').options).map((f) => h('button', { type: 'button', class: 'fontbtn' + (o.font === f.v ? ' on' : ''), style: `font-family:${fontCss(f.v)}`, onclick: () => { o.font = f.v; rr(); } }, 'Aa', h('small', {}, f.t)))),
      h('div', { class: 'grid2' }, [STYLE_GROUPS[3][1].find((c) => c.key === 'size'), ...TEXT_GROUPS[0][1].filter((c) => c.key === 'spacing' || c.key === 'lineH')].map((c) => ctrlFor(c, o))), ...vExtras.textBox(o));
  } else if (sec === 'forma') {
    body.push(h('div', { class: 'vfxgrid small' }, (o.shape === 'livre' ? [] : Object.entries(SHAPES).filter(([, sh]) => !sh.hidden)).map(([k, sh]) => h('button', { type: 'button', class: 'vfxtile' + (o.shape === k ? ' on' : ''), onclick: () => { o.shape = k; rr(); } }, h('span', {}, sh.icon), h('small', {}, sh.name)))), ...vExtras.shapeBox(o),
      h('div', { class: 'grid2' }, SHAPE_GROUPS[0][1].filter((c) => c.key !== 'shape' && (c.key !== 'ring' || ['anel', 'moldura'].includes(o.shape)) && (c.key !== 'radius' || ['quadrado', 'retangulo'].includes(o.shape))).map((c) => ctrlFor(c, o, c.key === 'w' || c.key === 'h' ? () => {
        if ((o.shape === 'quadrado' || o.shape === 'circulo') && Math.abs((o.w ?? 0.35) - (o.h ?? 0.35)) > 0.005) { o.shape = o.shape === 'quadrado' ? 'retangulo' : 'elipse'; toast(o.shape === 'retangulo' ? 'Virou retângulo para mudar só um lado' : 'Virou elipse para mudar só um lado'); }
        vchanged();
      } : vchanged))));
  } else if (sec === 'imagem') {
    const pick = h('div', { class: 'medialib' });
    db.all('media').then((items) => { for (const [id, m] of items.filter(([, m]) => /^(image|video)\//.test(m.type || '')).sort((a, b) => b[1].added - a[1].added)) pick.append(h('button', { type: 'button', class: 'media' + (o.mediaId === id ? ' on' : ''), title: m.name, onclick: async () => { o.mediaId = id; o.vstart = 0; o.vend = 0; await loadOverlays(); rr(); } }, h('span', {}, mediaIcon(m)), h('small', {}, m.name.slice(0, 18)))); });
    const ob = OVERLAY_BGS.get(o.id)?.bg;
    if (ob && (ob.kind === 'video' || ob.kind === 'gif')) {
      const D = Math.round((ob.D || 1) * 10) / 10;
      body.push(groupBox('🎞️ Vídeo por cima: corte, velocidade e repetição', [
        { key: 'vstart', label: 'Começa em (s)', min: 0, max: D, step: 0.1, unit: 's' }, { key: 'vend', label: 'Termina em (s, 0 = fim)', min: 0, max: D, step: 0.1, unit: 's' },
        { key: 'vspeed', label: 'Velocidade', min: 0.25, max: 3, step: 0.05, unit: '×' },
        { key: 'vloop', label: 'Repetição', type: 'select', options: [{ v: 'normal', t: 'Volta ao começo' }, { v: 'pingpong', t: 'Vai e volta (ping-pong)' }] },
        { key: 'loopXf', label: 'Emenda suave do loop (segundos)', min: 0, max: 3, step: 0.1 },
        { key: 'vramp', label: 'Rampa de velocidade', type: 'select', options: RAMPS }, { key: 'vrampAmt', label: 'Força da rampa', min: 0.1, max: 0.9, step: 0.01 }], o, true));
    }
    body.unshift(imgSizeRow(o, rr), lightRow(o), h('div', { class: 'grid2' }, [IMG_SIZE, { key: 'radius', label: 'Cantos arredondados', min: 0, max: 1, step: 0.01 }, { key: 'stroke', label: 'Borda', min: 0, max: 1, step: 0.01 }, { key: 'strokeColor', label: 'Cor da borda', type: 'color' }].map((c) => ctrlFor(c, o))));
    body.push(h('span', { class: 'wgroup' }, 'Trocar a imagem ou vídeo'), pick);
  } else if (sec === 'recorte') {
    body.push(h('span', { class: 'wgroup' }, 'Formato (máscara)'),
      h('div', { class: 'chips small' }, MASKS.map((m) => h('button', { type: 'button', class: 'chip' + ((o.mask || 'nenhuma') === m.v ? ' on' : ''), onclick: () => { o.mask = m.v; rr(); } }, m.t))),
      groupBox('✂️ Cortar as bordas', [{ key: 'cropL', label: 'Esquerda', min: 0, max: 0.45, step: 0.01 }, { key: 'cropR', label: 'Direita', min: 0, max: 0.45, step: 0.01 }, { key: 'cropT', label: 'Em cima', min: 0, max: 0.45, step: 0.01 }, { key: 'cropB', label: 'Embaixo', min: 0, max: 0.45, step: 0.01 }], o, true),
      groupBox('🌈 Cor da imagem', [{ key: 'bright', label: 'Brilho', min: 0.2, max: 3, step: 0.01 }, { key: 'contrast', label: 'Contraste', min: 0.3, max: 2, step: 0.01 }, { key: 'sat', label: 'Saturação (cor viva)', min: 0, max: 2, step: 0.01 }], o),
      lightRow(o),
      groupBox('🟩 Tirar fundo verde (chroma key)', [{ key: 'ck', label: 'Deixar o fundo transparente', type: 'check' }, { key: 'ckColor', label: 'Cor do fundo a tirar', type: 'color' }, { key: 'ckTol', label: 'Quanto tirar', min: 0.05, max: 0.9, step: 0.01 }, { key: 'ckSoft', label: 'Suavizar a borda', min: 0, max: 0.6, step: 0.01 }], o, !!o.ck),
      h('p', { class: 'hint' }, 'Dica: grave com um pano verde (ou azul) atrás. Ligue o chroma key e aumente "Quanto tirar" até o fundo sumir.'),
      groupBox('🧍 Remover fundo sem tela verde (pessoas)', [{ key: 'rmbg', label: 'Tirar o fundo atrás da pessoa', type: 'check' }, { key: 'rbCut', label: 'Quanto recortar', min: 0.1, max: 0.9, step: 0.01 }, { key: 'rbSoft', label: 'Suavizar a borda', min: 0.02, max: 0.4, step: 0.01 }], o, !!o.rmbg),
      h('p', { class: 'hint' }, 'A IA reconhece pessoas (rosto, corpo, mãos) e apaga o resto. Roda no seu aparelho, grátis; na 1ª vez baixa uns 15 MB. Funciona melhor com uma pessoa bem iluminada; para objetos, use o fundo verde.'));
  } else if (sec === 'estilo') {
    if (o.type !== 'imagem') body.push(...styleSection(o, rr));
    else { body.push(h('div', { class: 'grid2' }, ctrlFor({ key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 }, o))); body.push(groupBox('🌑 Sombra', STYLE_GROUPS[2][1], o, true)); }
    if (o.type === 'texto') body.push(groupBox('▭ ' + BOX_GROUP[0], BOX_GROUP[1], o));
    body.push(h('div', { class: 'grid2' }, ctrlFor({ key: 'blend', label: 'Mistura com o fundo', type: 'select', options: BLENDS }, o)));
  } else if (sec === 'ajustes') {
    const d = LAYER_TYPES[o.type], byKey = Object.fromEntries(COMMON_CONTROLS.map((c) => [c.key, c]));
    if (d.extra.length) body.push(h('div', { class: 'grid2' }, d.extra.map((c) => ctrlFor(c, o))));
    body.push(h('div', { class: 'grid2' }, [byKey.color, byKey.color2, byKey.opacity, { ...byKey.intensity, label: 'Reação ao som' }, byKey.size].map((c) => ctrlFor(c, o))),
      h('div', { class: 'grid2' }, ctrlFor({ key: 'blend', label: 'Mistura com o fundo', type: 'select', options: BLENDS }, o)));
  } else if (sec === 'ordem') {
    body.push(orderBox(it));
  } else if (sec === 'efeitos') {
    body.push(ownFxBox(o.id), h('span', { class: 'wgroup' }, '🎞️ Animações do próprio item (pulsar, brilho, tremer…)'), elFxEditor(o));
  } else if (sec === 'anim') {
    body.push(h('div', { class: 'grid2' }, TIME_GROUP[1].map((c) => ctrlFor(c, o))));
    if (pvCanEdit(o)) body.push(kfBlock(o, L), vExtras.trackBox(o));
    body.push(akFor(o, [...(d0(o)?.extra || []), ...COMMON_CONTROLS, ...(o.type === 'forma' ? SHAPE_GROUPS[0][1] : []), ...(pvCanEdit(o) ? [...STYLE_GROUPS.slice(0, 3).flatMap((g) => g[1]), ...(o.reg ? [{ key: 'regAmt', label: 'Força da área', min: 0.05, max: 1, step: 0.01 }] : []), ...(o.type === 'imagem' ? [['bright', 'Brilho', 0.2, 3], ['contrast', 'Contraste', 0.3, 2], ['sat', 'Saturação (cor viva)', 0, 2]].map(([key, label, min, max]) => ({ key, label, min, max, step: 0.01 })) : [])] : [])]));
    body.push(animLibBox(o));
  } else if (sec === 'pos') {
    const T = previewTime(), kfOn = !!o.kf?.length;
    const proxy = kfOn ? { ...o, ...posed(o, T, L) } : o;
    const onCh = kfOn ? () => { const k = keyAt(o, previewTime(), L); for (const n of KF_KEYS) if (proxy[n] !== undefined) k[n] = proxy[n]; vchanged(); } : vchanged;
    const al = (fx, fy) => { const tgt = kfOn ? keyAt(o, previewTime(), L) : o; const bx = pvBox(o), W = previewCanvas.width, H = previewCanvas.height;
      const ex = fx == null ? null : fx === 0 ? (bx.w / 2) / W + 0.04 : fx === 1 ? 1 - (bx.w / 2) / W - 0.04 : 0.5;
      const ey = fy == null ? null : fy === 0 ? (bx.h / 2) / H + 0.05 : fy === 1 ? 1 - (bx.h / 2) / H - 0.05 : 0.5;
      if (ex != null) tgt.x = Math.round(ex * 1000) / 1000; if (ey != null) tgt.y = Math.round(ey * 1000) / 1000; rr(); };
    if ('x' in o) body.push(h('span', { class: 'wgroup' }, 'Alinhar na tela'), h('div', { class: 'row tstyle' },
      h('button', { type: 'button', class: 'tbtn', title: 'Encostar à esquerda', onclick: () => al(0, null) }, '⇤'), h('button', { type: 'button', class: 'tbtn', title: 'Centro (horizontal)', onclick: () => al(0.5, null) }, '↔'),
      h('button', { type: 'button', class: 'tbtn', title: 'Encostar à direita', onclick: () => al(1, null) }, '⇥'), h('button', { type: 'button', class: 'tbtn', title: 'Encostar em cima', onclick: () => al(null, 0) }, '⤒'),
      h('button', { type: 'button', class: 'tbtn', title: 'Meio (vertical)', onclick: () => al(null, 0.5) }, '↕'), h('button', { type: 'button', class: 'tbtn', title: 'Encostar embaixo', onclick: () => al(null, 1) }, '⤓'),
      h('button', { type: 'button', class: 'tbtn', title: 'Bem no centro', onclick: () => al(0.5, 0.5) }, '⊕')));
    if (kfOn) body.push(h('p', { class: 'hint kfnote' }, `◆ Este elemento tem quadros-chave: as mudanças valem para o ponto ${fmtTime(T)} da linha do tempo.`));
    const pc = pvCanEdit(o) ? [...STYLE_GROUPS[3][1].filter((c) => c.type !== 'check').map((c) => (c.key === 'size' && o.type === 'imagem' ? IMG_SIZE : c)), { key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 }] : [COMMON_CONTROLS.find((c) => c.key === 'x'), COMMON_CONTROLS.find((c) => c.key === 'y'), COMMON_CONTROLS.find((c) => c.key === 'size')];
    body.push(h('div', { class: 'grid2' }, pc.filter(Boolean).map((c) => ctrlFor(c, KF_KEYS.includes(c.key) ? proxy : o, KF_KEYS.includes(c.key) ? onCh : vchanged))));
    body.push(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { vid.sec = 'ordem'; renderVideo(); } }, '⇅ Frente e trás (ordem)')));
    if (pvCanEdit(o)) body.push(h('div', { class: 'grid2' }, toggle('🔒 Travar (não mexe ao tocar na prévia)', !!o.lock, (v) => { o.lock = v; vchanged(); }), toggle('Espelhar ↔', !!o.flipH, (v) => { o.flipH = v; vchanged(); })));
  }
  if (def) body.push(h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', title: 'Volta este item ao jeito padrão', onclick: () => { const keep = { id: o.id, type: o.type, on: true, text: o.text, shape: o.shape, mediaId: o.mediaId, t0: o.t0, t1: o.t1 }; Object.assign(o, JSON.parse(JSON.stringify(def)), keep); delete o.kf; for (const k of Object.keys(keep)) if (keep[k] === undefined) delete o[k]; rr(); } }, '↺ Restaurar tudo ao padrão')));
  return h('section', { class: 'card propcard vinsp' },
    h('div', { class: 'insptop' },
    h('div', { class: 'insphead' }, h('span', { class: 'picon' }, icon), h('div', { class: 'ihtxt' }, h('h3', {}, title)),
      toggle('', o.on, (v) => { o.on = v; rr(); }, 'compact'),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: () => { vid.sel = null; renderVideo(); } }, '✕')),
    // ações sempre no mesmo lugar, logo abaixo do nome: não precisa rolar para achar o Excluir
    h('div', { class: 'row pactions' },
      h('button', { class: 'btn ghost small', type: 'button', title: 'Duplicar (Ctrl+D)', onclick: () => dupSel(it) }, '⧉ Duplicar'),
      h('button', { class: 'btn ghost small', type: 'button', title: 'Cortar em duas partes no ponto da linha rosa', onclick: () => splitSel(it) }, '✂️ Dividir'),
      h('span', { class: 'grow' }),
      h('button', { class: 'btn small danger pdel', type: 'button', title: 'Excluir (Delete)', onclick: () => delSel(it) }, '🗑 Excluir'))),
    h('div', { class: 'vsecs', role: 'tablist' }, ss.map((k) => h('button', { type: 'button', role: 'tab', class: 'vsec' + (k === sec ? ' on' : ''), 'aria-selected': String(k === sec), onclick: () => { vid.sec = k; renderVideo(); } }, h('span', { class: 'vsi' }, VSECS[k][0]), h('span', { class: 'vsl' }, ' ' + VSECS[k][1] + (k === 'efeitos' && o.fx?.length ? ` (${o.fx.length})` : ''))))),
    h('div', { class: 'vsecbody' }, ...body));
}
/** Quadros-chave: o elemento vai sozinho de um ponto ◆ ao outro (posição, tamanho, giro e transparência). */
function kfBlock(o, L) {
  const T = previewTime(), kf = o.kf || [];
  return h('div', { class: 'pgroup kfbox' }, h('span', { class: 'wgroup' }, '◆ Movimento por quadros-chave'),
    h('p', { class: 'hint' }, 'Pare num ponto da linha do tempo, posicione o elemento e marque ◆. Vá para outro ponto, mude posição, tamanho, giro ou transparência e marque de novo. Ele anda sozinho entre os pontos.'),
    h('div', { class: 'row' }, h('button', { class: 'btn small primary kfmark', type: 'button', onclick: () => { const t = previewTime(); keyAt(o, t, L); vid.scrub = t; vchanged(); renderVideo(); } }, `◆ Marcar aqui (${fmtTime(T)})`),
      kf.length ? h('button', { class: 'btn ghost small danger', type: 'button', onclick: () => { delete o.kf; vchanged(); renderVideo(); } }, 'Apagar todos') : null),
    kf.length ? h('div', { class: 'chips' }, kf.map((k) => h('span', { class: 'chip small kfchip' + (Math.abs(k.t - T) < 0.05 ? ' on' : '') },
      h('button', { type: 'button', class: 'kfgo', title: 'Ir para este ponto', onclick: () => { if (previewPlaying()) previewToggle(); vid.scrub = k.t; renderVideo(); } }, '◆ ' + fmtTime(k.t) + (k.t % 1 ? ',' + Math.round((k.t % 1) * 10) : '')),
      h('button', { type: 'button', class: 'kfx', 'aria-label': 'Apagar este ponto', onclick: () => { o.kf = kf.filter((x) => x !== k); if (!o.kf.length) delete o.kf; vchanged(); renderVideo(); } }, '✕')))) : null,
    kf.length > 1 ? select('Como anda entre os pontos', EASES, kf[0].e || 'suave', (v) => { for (const k of kf) k.e = v; vchanged(); }) : null,
    kf.length > 1 ? toggle('Voltar ao primeiro ◆ no fim do loop (sem emenda)', o.kfLoop !== false, (v) => { o.kfLoop = v; vchanged(); }) : null);
}

// ---------- mexer nos elementos direto na prévia: tocar para escolher, arrastar para mover,
// alças nos cantos para o tamanho, alças dos lados para largura/altura (formas) e bolinha de cima para girar
const pv = { guides: null, hover: null };
function pvCanEdit(o) { return o && (o.type === 'texto' || o.type === 'forma' || o.type === 'imagem'); }
function pvBox(o) { return elementBox(previewCtx, previewCanvas.width, previewCanvas.height, posed(o, previewTime(), previewLen() || 30)); }
function pvScale(cv) { const r = cv.getBoundingClientRect(); return cv.width / Math.max(1, r.width); }
function pvLocal(bx, x, y) { const dx = x - bx.cx, dy = y - bx.cy, c = Math.cos(-bx.rot), s = Math.sin(-bx.rot); return [dx * c - dy * s, dx * s + dy * c]; }
function pvHandles(o, bx, k) {
  const hw = bx.w / 2, hh = bx.h / 2;
  const hs = [['nw', -hw, -hh], ['ne', hw, -hh], ['se', hw, hh], ['sw', -hw, hh]];
  if (o.type === 'forma') hs.push(['e', hw, 0], ['w', -hw, 0], ['n', 0, -hh], ['s', 0, hh]);
  hs.push(['rot', 0, -hh - 34 * k]);
  return hs;
}
function pvHit(cv, x, y) {
  const k = pvScale(cv), it = selItem();
  if (it?.k === 'layer' && pvCanEdit(it.o) && it.o.on && !it.o.lock) {
    const bx = pvBox(it.o); const [lx, ly] = pvLocal(bx, x, y);
    // o miolo sempre move (em imagens pequenas no celular, as alças ficavam por cima do centro)
    if (Math.abs(lx) <= bx.w * 0.3 && Math.abs(ly) <= bx.h * 0.3) return { o: it.o, h: 'move', bx };
    let best = null, bd = 22 * k;
    for (const [hn, hx, hy] of pvHandles(it.o, bx, k)) { const dd = Math.hypot(lx - hx, ly - hy); if (dd < bd) { bd = dd; best = hn; } }
    if (best) return { o: it.o, h: best, bx };
    if (Math.abs(lx) <= bx.w / 2 + 8 * k && Math.abs(ly) <= bx.h / 2 + 8 * k) return { o: it.o, h: 'move', bx };
  }
  const L = previewLen() || 30, t = previewTime();
  for (let i = state.scene.layers.length - 1; i >= 0; i--) {
    const o = state.scene.layers[i];
    if (!o.on || o.lock || !pvCanEdit(o) || (o.type === 'texto' && !o.text)) continue;
    const [a, b] = elSpan(o, L); if (t < a - 0.05 || t > b + 0.05) continue;
    const bx = pvBox(o); const [lx, ly] = pvLocal(bx, x, y); const pad = 6 * k;
    if (Math.abs(lx) <= bx.w / 2 + pad && Math.abs(ly) <= Math.max(bx.h / 2, 10 * k) + pad) return { o, h: 'move', bx, pick: true };
  }
  return null;
}
const PV_CURSOR = { move: 'move', nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', e: 'ew-resize', w: 'ew-resize', n: 'ns-resize', s: 'ns-resize', rot: 'grab' };
function previewDrag(cv) {
  let drag = null;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
  cv.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const [x, y] = pt(e);
    const hit = pvHit(cv, x, y);
    const it = selItem();
    if (!hit) {
      // visualizadores com posição: continuam arrastáveis de qualquer ponto
      if (it?.k === 'layer' && 'x' in it.o && !pvCanEdit(it.o)) { e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { o: it.o, tgt: it.o, h: 'free', x0: x, y0: y, ox: it.o.x, oy: it.o.y }; return; }
      if (vid.sel?.k === 'layer') { vid.sel = null; renderVideo(); }
      return;
    }
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const o = hit.o;
    // com quadros-chave, mexer na prévia ajusta o ponto ◆ do tempo atual
    const T = previewTime(), LL = previewLen() || 30;
    if (o.kf?.length && !previewPlaying()) vid.scrub = T;
    const tgt = o.kf?.length ? keyAt(o, T, LL, false) : o, pose = o.kf?.length ? posed(o, T, LL) : o;
    const changedSel = !(vid.sel?.k === 'layer' && vid.sel.id === o.id);
    vid.sel = { k: 'layer', id: o.id };
    drag = { o, tgt, T, h: hit.h, bx: hit.bx, x0: x, y0: y, ox: pose.x, oy: pose.y, size: pose.size ?? 1, w: o.w ?? 0.35, hh: o.h ?? 0.35, rot: pose.rot || 0, moved: false, changedSel,
      a0: Math.atan2(y - hit.bx.cy, x - hit.bx.cx), d0: Math.max(4, Math.hypot(x - hit.bx.cx, y - hit.bx.cy)) };
    if (o.type === 'forma' && 'ewns'.includes(hit.h) && hit.h.length === 1 && isSquareShape(o.shape)) {
      // largura e altura separadas: quadrado vira retângulo, círculo vira elipse
      const m = Math.min(drag.w, drag.hh); o.w = o.h = drag.w = drag.hh = m;
      if (o.shape === 'quadrado') o.shape = 'retangulo'; else if (o.shape === 'circulo') o.shape = 'elipse';
    }
    cv.classList.add('dragging');
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = pt(e);
    if (!drag) { if (e.pointerType === 'mouse') { const hit = pvHit(cv, x, y); cv.style.cursor = hit ? (hit.pick ? 'pointer' : PV_CURSOR[hit.h]) : ''; } return; }
    const o = drag.o, W = cv.width, H = cv.height, k = pvScale(cv), M = Math.min(W, H);
    if (Math.hypot(x - drag.x0, y - drag.y0) > 3 * k) drag.moved = true;
    if (!drag.moved) return;
    if (!drag.tgt) drag.tgt = keyAt(o, drag.T, previewLen() || 30);
    const P = drag.tgt;
    const r2 = (v) => Math.round(v * 1000) / 1000;
    if (drag.h === 'move' || drag.h === 'free') {
      let nx = drag.ox + (x - drag.x0) / W, ny = drag.oy + (y - drag.y0) / H;
      pv.guides = {};
      if (drag.h === 'move') {
        const snap = 8 * k;
        if (Math.abs(nx - 0.5) * W < snap) { nx = 0.5; pv.guides.v = true; }
        if (Math.abs(ny - 0.5) * H < snap) { ny = 0.5; pv.guides.h = true; }
      }
      P.x = r2(Math.max(-0.2, Math.min(1.2, nx))); P.y = r2(Math.max(-0.2, Math.min(1.2, ny)));
    } else if (drag.h === 'rot') {
      let deg = drag.rot + ((Math.atan2(y - drag.bx.cy, x - drag.bx.cx) - drag.a0) * 180) / Math.PI;
      deg = ((deg % 360) + 540) % 360 - 180;
      for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(deg - s) < 4) deg = s;
      P.rot = Math.round(deg);
      pv.guides = { rot: true };
    } else if (drag.h.length === 2) {
      const f = Math.hypot(x - drag.bx.cx, y - drag.bx.cy) / drag.d0;
      P.size = r2(Math.max(0.03, Math.min(o.type === 'imagem' ? 8 : 3, drag.size * f)));
    } else {
      // um lado: o lado oposto fica parado
      const bx = drag.bx, [lx, ly] = pvLocal(bx, x, y);
      const horiz = drag.h === 'e' || drag.h === 'w', sign = drag.h === 'e' || drag.h === 's' ? 1 : -1;
      const half0 = horiz ? bx.w / 2 : bx.h / 2;
      const nl = Math.max(M * 0.01, sign * (horiz ? lx : ly) + half0); // novo comprimento
      const kk = M * (P.size ?? 1);
      if (horiz) o.w = r2(Math.max(0.01, Math.min(2.5, nl / kk))); else o.h = r2(Math.max(0.01, Math.min(2.5, nl / kk)));
      const shift = sign * (nl - 2 * half0) / 2;
      const c = Math.cos(bx.rot), s = Math.sin(bx.rot);
      const gx = horiz ? shift * c : -shift * s, gy = horiz ? shift * s : shift * c;
      P.x = r2(drag.ox + gx / W); P.y = r2(drag.oy + gy / H);
    }
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null; pv.guides = null; cv.classList.remove('dragging');
    if (d.moved) vchanged();
    if (d.moved || d.changedSel) renderVideo();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => {
    const it = selItem();
    if (!it || it.k !== 'layer' || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const P = it.o.kf?.length ? keyAt(it.o, previewTime(), previewLen() || 30) : it.o; P.size = Math.round(Math.max(0.03, Math.min(it.o.type === 'imagem' ? 8 : 3, (P.size ?? 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08))) * 100) / 100; vchanged();
  }, { passive: false });
  cv.title = 'Toque num texto ou forma para escolher; arraste para mover; use as alças para mudar o tamanho e girar';
}
/** Desenha a caixa de seleção com as alças por cima da prévia (não vai para o vídeo exportado). */
function drawPreviewOverlay(ctx) {
  const it = selItem(); const cv = previewCanvas;
  if (!cv) return;
  const W = cv.width, H = cv.height, k = pvScale(cv);
  ctx.save();
  if (vid.guides) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1 * k; ctx.beginPath();
    for (const f of [1 / 3, 2 / 3]) { ctx.moveTo(W * f, 0); ctx.lineTo(W * f, H); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); }
    ctx.stroke(); ctx.strokeStyle = 'rgba(255,207,138,0.7)'; ctx.setLineDash([6 * k, 6 * k]);
    ctx.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,207,138,0.85)'; ctx.font = `${Math.round(10 * k)}px sans-serif`; ctx.fillText('área segura', W * 0.05 + 4 * k, H * 0.05 + 12 * k);
  }
  if (pv.guides?.v || pv.guides?.h) {
    ctx.strokeStyle = 'rgba(255, 80, 200, 0.9)'; ctx.lineWidth = 1.5 * k; ctx.setLineDash([6 * k, 5 * k]); ctx.beginPath();
    if (pv.guides.v) { ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); }
    if (pv.guides.h) { ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (it?.k === 'layer' && pvCanEdit(it.o) && it.o.on) {
    const o = it.o, bx = pvBox(o);
    ctx.translate(bx.cx, bx.cy); ctx.rotate(bx.rot);
    ctx.strokeStyle = '#6ee7d2'; ctx.lineWidth = 1.6 * k; ctx.setLineDash([5 * k, 4 * k]);
    ctx.strokeRect(-bx.w / 2, -bx.h / 2, bx.w, bx.h); ctx.setLineDash([]);
    const hs = pvHandles(o, bx, k);
    const rot = hs.find((x) => x[0] === 'rot');
    ctx.beginPath(); ctx.moveTo(0, -bx.h / 2); ctx.lineTo(0, rot[2]); ctx.stroke();
    for (const [hn, hx, hy] of hs) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 1.5 * k;
      ctx.beginPath();
      if (hn === 'rot') { ctx.arc(hx, hy, 8 * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#0b1220'; ctx.font = `${Math.round(11 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↻', hx, hy + 0.5 * k); continue; }
      const r = (hn.length === 2 ? 6 : 5) * k;
      if (hn.length === 2) ctx.rect(hx - r, hy - r, r * 2, r * 2); else ctx.roundRect ? ctx.roundRect(hx - r * (hn === 'n' || hn === 's' ? 1.6 : 0.8), hy - r * (hn === 'e' || hn === 'w' ? 1.6 : 0.8), r * (hn === 'n' || hn === 's' ? 3.2 : 1.6), r * (hn === 'e' || hn === 'w' ? 3.2 : 1.6), r) : ctx.rect(hx - r, hy - r, r * 2, r * 2);
      ctx.fill(); ctx.stroke();
    }
    if (pv.guides?.rot) { ctx.rotate(-bx.rot); ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.font = `${Math.round(12 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText((o.rot || 0) + '°', 0, -bx.h / 2 - 50 * k); }
  }
  ctx.restore();
}

// ---------- conteúdo de cada categoria
const FX_DROP_LEN = 5;
/** Arrastar um efeito do painel até a linha do tempo: entra no momento e na altura (frente/trás) onde for solto. */
function fxTileDrag(tile, type) {
  let st = null, ghost = null, line = null;
  const d = VFX_TYPES[type];
  const target = (x, y) => {
    const ru = $('#tab-video .vtruler'), sc = $('#tab-video .vtscroll'); if (!ru || !sc) return null;
    const s = sc.getBoundingClientRect(); if (x < s.left || x > s.right || y < s.top - 30 || y > s.bottom) return null;
    const r = ru.getBoundingClientRect(), L = previewLen() || 30;
    const t = Math.round(Math.max(0, Math.min(L - 0.5, ((x - r.left) / r.width) * L)) * 10) / 10;
    const rows = [...document.querySelectorAll('#tab-video .vtrow.vtel')];
    let to = 0; for (const rw of rows) { const rc = rw.getBoundingClientRect(); if (y > rc.top + rc.height / 2) to++; }
    return { t, to, rows, L };
  };
  const show = (e) => {
    ghost.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 46}px)`;
    const tg = target(e.clientX, e.clientY); ghost.classList.toggle('ok', !!tg);
    ghost.lastChild.textContent = tg ? `em ${fmtTime(tg.t)} · solte` : 'leve até a linha do tempo';
    if (!line) { const g = $('#tab-video .vtgrid'); if (g) { line = h('i', { class: 'vtdrop' }); g.append(line); } }
    if (line) { line.classList.toggle('on', !!tg); if (tg) { const g = line.parentElement.getBoundingClientRect(), ref = tg.rows[tg.to] || tg.rows[tg.to - 1]; if (ref) { const rc = ref.getBoundingClientRect(); line.style.top = ((tg.rows[tg.to] ? rc.top : rc.bottom) - g.top - 1) + 'px'; } } }
    const ph = $('#vtPlay'); if (ph && tg) ph.style.setProperty('--p', (tg.t / tg.L).toFixed(4));
  };
  const begin = (e) => {
    st.on = true; tile.classList.add('dragging');
    ghost = h('div', { class: 'fxghost' }, h('b', {}, d.icon + ' ' + d.name), h('small', {}, ''));
    document.body.append(ghost); try { navigator.vibrate?.(10); } catch {}
    show(e);
  };
  const cleanup = () => { ghost?.remove(); line?.remove(); ghost = line = null; tile.classList.remove('dragging'); };
  tile.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    st = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== 'mouse', on: false };
    if (st.touch) st.lp = setTimeout(() => { if (!st) return; try { tile.setPointerCapture(st.id); } catch {} begin({ clientX: st.x, clientY: st.y }); }, 320);
  });
  tile.addEventListener('pointermove', (e) => {
    if (!st) return;
    const far = Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) > 8;
    if (!st.on) { if (st.touch) { if (far) { clearTimeout(st.lp); st = null; } } else if (far) { try { tile.setPointerCapture(e.pointerId); } catch {} begin(e); } return; }
    show(e);
  });
  tile.addEventListener('touchmove', (e) => { if (st?.on && e.cancelable) e.preventDefault(); }, { passive: false });
  tile.addEventListener('contextmenu', (e) => { if (st) e.preventDefault(); });
  const fin = (e) => {
    if (!st) return; clearTimeout(st.lp); const was = st.on; st = null;
    if (!was) return;
    tile.dataset.dragged = '1'; setTimeout(() => { delete tile.dataset.dragged; }, 400);
    const tg = e.type === 'pointerup' ? target(e.clientX, e.clientY) : null; cleanup();
    if (!tg) return;
    const sc = state.scene, n = newVfx(type), L = tg.L;
    n.t0 = tg.t; n.t1 = tg.t + FX_DROP_LEN >= L - 0.05 ? null : Math.round((tg.t + FX_DROP_LEN) * 10) / 10;
    sc.fx.push(n); syncOrder();
    const shown = [...sc.order].reverse().filter((id) => id !== n.id); shown.splice(Math.min(tg.to, shown.length), 0, n.id); sc.order = shown.reverse(); markBg(); syncOrder();
    vid.sel = { k: 'fx', id: n.id }; vid.scrub = tg.t; if (previewPlaying()) previewPause(); vid.scrub = tg.t;
    vchanged(); renderVideo();
    toast(`${d.name}: de ${fmtTime(tg.t)} a ${fmtTime(n.t1 ?? L)}. Puxe as pontas na linha do tempo para mudar.`);
  };
  tile.addEventListener('pointerup', fin); tile.addEventListener('pointercancel', fin);
  tile.addEventListener('click', (e) => { if (tile.dataset.dragged) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
// ---------- v1.71.1: efeitos de texto/forma AVULSOS. Cada um liga uma coisa só; a pessoa combina como quiser.
// tocar liga (com valor inicial e prévia), tocar de novo desliga. Os ajustes de cada um aparecem logo abaixo.
const TEXT_PARTS = [
  { id: 'contorno', t: 'Contorno', is: (o) => o.stroke > 0.01, on: { stroke: 0.3 }, off: { stroke: 0 } },
  { id: 'contorno2', t: 'Segundo contorno', is: (o) => o.stroke2 > 0.01, on: { stroke2: 0.3 }, off: { stroke2: 0 } },
  { id: 'sombra', t: 'Sombra', is: (o) => o.shadow > 0.01, on: { shadow: 0.6 }, off: { shadow: 0 } },
  { id: 'sombraLonga', t: 'Sombra longa', is: (o) => o.longSh > 0.01, on: { longSh: 0.6 }, off: { longSh: 0 } },
  { id: 'brilho', t: 'Brilho (neon)', is: (o) => o.glow > 0.01, on: { glow: 0.7 }, off: { glow: 0 } },
  { id: 'luz', t: 'Luz passando', is: (o) => o.shine > 0.01, on: { shine: 0.7 }, off: { shine: 0 } },
  { id: 'd3', t: '3D (profundidade)', is: (o) => o.depth > 0.01, on: { depth: 0.5 }, off: { depth: 0 } },
  { id: 'inclinar', t: 'Inclinar em 3D', is: (o) => !!(o.tiltX || o.tiltY), on: { tiltY: 25 }, off: { tiltX: 0, tiltY: 0 } },
  { id: 'reflexo', t: 'Reflexo embaixo', is: (o) => o.refl > 0.01, on: { refl: 0.5 }, off: { refl: 0 } },
  { id: 'caixa', t: 'Fundo atrás', only: 'texto', is: (o) => o.box > 0.01, on: { box: 0.6 }, off: { box: 0 } },
  { id: 'degrade', t: 'Degradê', is: (o) => fillModeOf(o) === 'degrade' && o.gradDir !== 'arco', on: { fillMode: 'degrade', grad: true, gradDir: 'diagonal' }, off: { fillMode: 'cor', grad: false } },
  { id: 'arco', t: 'Arco-íris', is: (o) => fillModeOf(o) === 'degrade' && o.gradDir === 'arco', on: { fillMode: 'degrade', grad: true, gradDir: 'arco' }, off: { fillMode: 'cor', grad: false, gradDir: 'diagonal' } },
  { id: 'andando', t: 'Cores andando', is: (o) => o.gradMove > 0.001 && fillModeOf(o) === 'degrade', on: { gradMove: 0.5 }, off: { gradMove: 0 }, needs: { fillMode: 'degrade', grad: true } },
  { id: 'imagem', t: 'Imagem dentro', is: (o) => fillModeOf(o) === 'imagem', on: { fillMode: 'imagem', grad: false, fill: true }, off: { fillMode: 'cor' } },
  { id: 'video', t: 'Vídeo dentro', is: (o) => fillModeOf(o) === 'video', on: { fillMode: 'video', grad: false, fill: true }, off: { fillMode: 'cor' } },
  { id: 'vazado', t: 'Só contorno', is: (o) => fillModeOf(o) === 'nenhum', on: { fillMode: 'nenhum', grad: false, fill: false }, off: { fillMode: 'cor', fill: true } },
];
function toggleTextPart(o, p) {
  const was = p.is(o);
  if (was) Object.assign(o, p.off);
  else { if (p.needs && fillModeOf(o) !== p.needs.fillMode) Object.assign(o, p.needs); Object.assign(o, p.on); }
  if (o.type === 'texto') delete o.fill;
  delete o.tlook; delete o.tlookPrev;
  return !was;
}
/** Miniatura de um estilo rápido: o texto/forma com o estilo, por cima do seu próprio vídeo. */
function lookThumb(o, lk) {
  const cv = h('canvas', { class: 'fxthumb ok', width: 168, height: 96, 'aria-hidden': 'true' });
  try {
    const g = cv.getContext('2d'); const base = thumbBase(); if (base) g.drawImage(base, 0, 0, 168, 96); else { g.fillStyle = '#223'; g.fillRect(0, 0, 168, 96); }
    const el = { ...o, ...(lk.needs || {}), ...JSON.parse(JSON.stringify(lk.o || lk.on)), x: 0.5, y: 0.5, t0: 0, t1: null, anIn: 'nenhuma', anOut: 'nenhuma', fx: [], kf: null, opacity: 1, rot: 0 };
    if (o.type === 'texto') { el.text = (o.text || 'Aa').split('\n')[0].slice(0, 10) || 'Aa'; el.size = Math.min(4, 14 / Math.max(2, el.text.length)); }
    else { el.size = 2; }
    g.save(); (o.type === 'texto' ? drawText : drawShape)(g, 168, 96, 2.5, 10, THUMB_FD, el, 0.35); g.restore();
  } catch (e) { console.warn('efeito de texto', lk.id, e); }
  return cv;
}
function pickFillImage(o, done) {
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,image/*', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; file.remove(); if (!f) return;
    if (f.size > 30 * 1024 * 1024) { toast('Imagem muito grande (máx. 30 MB).'); return; }
    const id = 'm' + Date.now() + '_f'; await db.set('media', id, { name: f.name, type: f.type || 'image/png', blob: f, added: Date.now() });
    o.fillImg = id; o.fillMode = 'imagem'; o.grad = false; if (o.type === 'forma') o.fill = true; await loadOverlays(); done();
  } });
  document.body.append(file); file.click();
}
function fillImgPicker(o, rr) {
  const box = h('div', { class: 'medialib fillpick' },
    h('button', { type: 'button', class: 'media addimg', title: 'Enviar uma foto do aparelho', onclick: () => pickFillImage(o, () => { rr(); demoPreview('Imagem dentro'); }) }, h('span', {}, '＋'), h('small', {}, 'Enviar foto')));
  db.all('media').then((items) => { for (const [id, m] of items.filter(([, m]) => /^image\//.test(m.type || '')).sort((a, b) => b[1].added - a[1].added)) box.append(h('button', { type: 'button', class: 'media' + (o.fillImg === id ? ' on' : ''), title: m.name, onclick: async () => { o.fillImg = id; o.fillMode = 'imagem'; o.grad = false; if (o.type === 'forma') o.fill = true; await loadOverlays(); rr(); demoPreview('Imagem dentro'); } }, h('span', {}, '🖼️'), h('small', {}, m.name.slice(0, 18)))); });
  return [h('span', { class: 'wgroup' }, 'Imagem que vai dentro'), box];
}
/** Aba Estilo de textos e formas: estilos rápidos, preenchimento (cor, degradê, imagem, vídeo), contorno, brilho, sombra, 3D e reflexo. */
function styleSection(o, rr) {
  const mode = fillModeOf(o), op = { key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 };
  const parts = h('div', { class: 'vfxgrid fxgrid looksgrid' }, TEXT_PARTS.filter((p) => !p.only || p.only === o.type).map((p) => { const on = p.is(o);
    return h('button', { type: 'button', class: 'vfxtile fxtile' + (on ? ' on' : ''), 'aria-pressed': String(on), title: on ? 'Toque para desligar' : 'Toque para ligar e testar', onclick: () => {
      const now = toggleTextPart(o, p); rr();
      if (now) { demoPreview(p.t); toast(`${p.t}: ligado. Ajuste logo abaixo; toque de novo para desligar.`); if (p.id === 'imagem' && !o.fillImg) toast('Agora escolha a imagem logo abaixo, em "Imagem que vai dentro".'); } else toast(`${p.t}: desligado.`);
    } }, h('i', { class: 'fxpic' }, lookThumb(o, p), on ? h('em', {}, '✓') : null), h('small', {}, p.t)); }));
  const modeBody = mode === 'degrade' ? [h('div', { class: 'grid2' }, [...LOOK_GROUPS.degrade, op].map((c) => ctrlFor(c, o)))]
    : mode === 'imagem' ? [...fillImgPicker(o, rr), h('div', { class: 'grid2' }, [...LOOK_GROUPS.imagem, op].map((c) => ctrlFor(c, o)))]
    : mode === 'video' ? [h('p', { class: 'hint' }, `A tela fica coberta e o seu vídeo (e o que estiver atrás) aparece só por dentro ${o.type === 'texto' ? 'das letras' : 'da forma'}. Deixe "Quanto cobre" menor para o vídeo aparecer fraquinho em volta.`), h('div', { class: 'grid2' }, [...LOOK_GROUPS.video, op].map((c) => ctrlFor(c, o)))]
    : [h('div', { class: 'grid2' }, [{ key: 'color', label: mode === 'nenhum' ? 'Cor do contorno' : 'Cor', type: 'color' }, ...(mode === 'nenhum' ? [{ key: 'stroke', label: 'Espessura', min: 0, max: 1, step: 0.01 }] : []), op].map((c) => ctrlFor(c, o)))];
  return [
    h('span', { class: 'wgroup' }, '✨ Efeitos (toque liga, toque de novo desliga; junte quantos quiser)'), parts,
    h('span', { class: 'wgroup' }, '🎨 Cor e preenchimento'),
    ...modeBody,
    groupBox('✏️ Contorno (simples e duplo)', LOOK_GROUPS.contorno, o, o.stroke > 0.01 || o.stroke2 > 0.01),
    groupBox('💡 Brilho e luz', LOOK_GROUPS.brilho, o, o.glow > 0.01 || o.shine > 0.01),
    groupBox('🌑 Sombra', [...STYLE_GROUPS[2][1], ...LOOK_GROUPS.sombraLonga], o, o.longSh > 0.01),
    groupBox('🧊 3D e inclinação', LOOK_GROUPS.d3, o, o.depth > 0.01 || !!o.tiltX || !!o.tiltY),
    groupBox('🪞 Reflexo', LOOK_GROUPS.reflexo, o, o.refl > 0.01),
  ];
}
// ---------- prévia ao testar: a imagem anda sozinha por alguns segundos (sem som), mostrando o efeito em movimento
function demoPreview(name, it) {
  if (previewPlaying() || currentTab !== 'video') return;
  const L = previewLen() || 30; let a = vid.scrub ?? previewTime(), b = L;
  if (it && (it.t0 || it.t1 != null)) { a = it.t0 || 0; b = it.t1 ?? L; }
  if (b - a < 0.5) { a = 0; b = L; }
  vid.demo = { a, b: Math.min(b, a + 6), start: performance.now(), dur: 5200, name };
}
// ---------- biblioteca de efeitos (v1.67): busca, miniaturas ao vivo, recentes e looks prontos
const LOOKS = [
  { id: 'lofi', name: 'Sonho lo-fi', icon: '📻', fx: [['filtro', { preset: 'filme', amount: 0.6 }], ['granulado', { amount: 0.35 }], ['poeira', { amount: 0.45 }], ['vinhetaCor', { amount: 0.35, color: '#2a1840' }]] },
  { id: 'noite', name: 'Noite estrelada', icon: '🌌', fx: [['filtro', { preset: 'noite', amount: 0.7 }], ['estrelas', { amount: 0.7 }], ['cadentes', { count: 3 }]] },
  { id: 'chuva', name: 'Chuva melancólica', icon: '🌧️', fx: [['filtro', { preset: 'moody', amount: 0.7 }], ['chuvaFx', { amount: 0.5 }], ['gotas', { count: 25, amount: 0.7 }]] },
  { id: 'templo', name: 'Templo dourado', icon: '🛕', fx: [['filtro', { preset: 'dourado', amount: 0.6 }], ['raios', { amount: 0.45 }], ['fumaca', { amount: 0.5 }], ['poeira', { amount: 0.5 }]] },
  { id: 'medita', name: 'Meditação suave', icon: '🧘', fx: [['orton', { amount: 0.45 }], ['bokeh', { amount: 0.45, count: 14 }], ['respirarLuz', { amount: 0.3 }]] },
  { id: 'vhs', name: 'Fita VHS anos 90', icon: '📼', fx: [['vhs', { amount: 0.5 }], ['rec', { amount: 0.9 }], ['granulado', { amount: 0.3 }]] },
  { id: 'super8', name: 'Memória Super 8', icon: '📽️', fx: [['super8', { amount: 0.75 }], ['luzes', { amount: 0.35 }]] },
  { id: 'outono', name: 'Outono', icon: '🍁', fx: [['filtro', { preset: 'outono', amount: 0.7 }], ['folhas', { count: 22 }], ['luzes', { amount: 0.3 }]] },
  { id: 'inverno', name: 'Inverno', icon: '❄️', fx: [['filtro', { preset: 'frio', amount: 0.6 }], ['neve', { amount: 0.6 }], ['neblina', { amount: 0.35 }]] },
  { id: 'romance', name: 'Romântico', icon: '💞', fx: [['filtro', { preset: 'sonho', amount: 0.6 }], ['petalas', { count: 30 }], ['bokeh', { amount: 0.4, color: '#ffb7cf' }]] },
  { id: 'fogueira', name: 'Fogueira', icon: '🔥', fx: [['filtro', { preset: 'quente', amount: 0.6 }], ['brasas', { count: 60 }], ['fumaca', { amount: 0.35 }], ['respirarLuz', { amount: 0.3, speed: 0.8 }]] },
  { id: 'neon', name: 'Festa neon', icon: '🪩', fx: [['filtro', { preset: 'neon', amount: 0.6 }], ['molduraNeon', { amount: 0.8 }], ['pulsoCor', { amount: 0.5 }], ['zoomBatida', { amount: 0.35 }]] },
  { id: 'epico', name: 'Cinema épico', icon: '🎬', fx: [['filtro', { preset: 'tealOrange', amount: 0.7 }], ['flare', { amount: 0.55 }], ['cinema', { amount: 0.6 }]] },
  { id: 'floresta', name: 'Floresta mágica', icon: '🌳', fx: [['filtro', { preset: 'floresta', amount: 0.5 }], ['vagalumes', { count: 26 }], ['neblina', { amount: 0.35, color: '#cfe8d0' }]] },
  { id: 'musica', name: 'Música no ar', icon: '🎶', fx: [['notas', { count: 12 }], ['pulsoCor', { amount: 0.35, color: '#8a6bff' }], ['brilhoSuave', { amount: 0.35 }]] },
  { id: 'game', name: 'Videogame 8-bit', icon: '🕹️', fx: [['bit8', { size: 0.35 }], ['crt', { amount: 0.4 }]] },
];
const lookFx = (lk) => lk.fx.filter(([t]) => VFX_TYPES[t]).map(([t, ov]) => Object.assign(newVfx(t), ov, { look: lk.id }));
const FX_RECENT_KEY = 'brisa-fx-recentes';
const fxRecent = () => { try { return JSON.parse(localStorage.getItem(FX_RECENT_KEY) || '[]').filter((t) => VFX_TYPES[t]); } catch { return []; } };
function fxRemember(type) { try { const r = fxRecent().filter((t) => t !== type); r.unshift(type); localStorage.setItem(FX_RECENT_KEY, JSON.stringify(r.slice(0, 8))); } catch {} }
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const FX_WORDS = { caleidoTela: 'caleidoscopio espelho mandala triangulo fundo', mandalaFoto: 'mandala polar caleidoscopio circulo flor fundo', inverter: 'virar espelhar girar cabeca baixo negativo', caleidoscopio: 'mandala espelho', neve: 'inverno frio', chuvaFx: 'agua tempestade', relampago: 'raio tempestade trovao', vhs: 'retro antigo fita', filmeAntigo: 'retro velho', granulado: 'grao ruido filme', glitch: 'erro digital', rgb: 'glitch erro', petalas: 'flores sakura romantico', coracoes: 'amor romantico', confete: 'festa aniversario', notas: 'musica', fumaca: 'incenso vapor', brasas: 'fogo faisca', vagalumes: 'luz noite', estrelas: 'brilho', bokeh: 'luz desfocada', lente: 'distorcer peixe bolha', redemoinho: 'girar espiral', tunel: 'zoom infinito', telaDividida: 'grade repetir dividir', rec: 'camera filmadora gravar', polaroid: 'foto moldura', cinema: 'barras filme', kenBurns: 'zoom', zoomRitmo: 'batida zoom', camMao: 'tremer camera', corSeletiva: 'vermelho cor', termico: 'calor', negativo: 'inverter', console4: 'game verde', bit8: 'game pixel', desenho: 'lapis esboco', aquarela: 'pintura arte', halftone: 'quadrinhos pontos', neonBorda: 'contorno brilho borda' };
Object.assign(FX_WORDS, CINE_WORDS);
const FX_FLICK = new Set(['relampago', 'cadentes', 'flash', 'glitch']);
const thumbs = { sig: '', base: null, cache: new Map(), queue: [], busy: false, w: 0, h: 0, t: 0, L: 30 };
const THUMB_FD = { f: 7, bands: new Float32Array(64).fill(0.5), peaks: new Float32Array(64).fill(0.6), wave: new Float32Array(256), level: 0.55, bass: 0.75 };
/** Quadro de base (sem os efeitos do vídeo inteiro) para as miniaturas. */
function thumbBase() {
  const pc = previewCanvas; const pw = pc?.width || 640, ph = pc?.height || 360;
  const w = 168, hh = Math.max(40, Math.round(w * ph / pw)), L = previewLen() || 30, t = Math.min(L - 0.01, Math.max(0, drawPreview.t ?? 0));
  const sig = [w, hh, Math.round(t * 2), state.scene.bg?.mediaId, JSON.stringify(state.scene.layers).length, state.scene.bg?.gradA, state.scene.bg?.motion, (state.scene.bg?.clips || []).length].join('|');
  if (sig !== thumbs.sig || !thumbs.base) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d', { willReadFrequently: true });
    try { drawScene(g, w, hh, t, L, THUMB_FD, { ...state.scene, fx: [] }, bgSource().previewLayers(t, L, { still: true })); } catch { g.fillStyle = '#334'; g.fillRect(0, 0, w, hh); }
    thumbs.sig = sig; thumbs.base = c; thumbs.cache.clear(); thumbs.w = w; thumbs.h = hh; thumbs.t = t; thumbs.L = L;
  }
  return thumbs.base;
}
function renderThumb(key, list) {
  if (thumbs.cache.has(key)) return thumbs.cache.get(key);
  const base = thumbs.base, w = thumbs.w, hh = thumbs.h;
  const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d', { willReadFrequently: true });
  const draw = (t) => { g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-over'; if (typeof list === 'function') list(g, w, hh, t, thumbs.L); else applyVfx(g, w, hh, t, thumbs.L, THUMB_FD, list, 7); };
  const flick = Array.isArray(list) && list.some((o) => FX_FLICK.has(o.type));
  if (!flick) draw(thumbs.t);
  else { // efeitos que só aparecem de vez em quando: procura um instante em que apareçam
    const b = base.getContext('2d').getImageData(0, 0, w, hh).data; let best = -1, bt = thumbs.t;
    for (let i = 0; i < 24; i++) { const t = (thumbs.t + i * thumbs.L / 24 + 0.03) % thumbs.L; draw(t); const d = g.getImageData(0, 0, w, hh).data; let s = 0; for (let j = 0; j < d.length; j += 64) s += Math.abs(d[j] - b[j]); if (s > best) { best = s; bt = t; } }
    draw(bt);
  }
  thumbs.cache.set(key, c); return c;
}
function queueThumb(cv, key, list) {
  const done = thumbs.cache.get(key);
  if (done) { cv.getContext('2d').drawImage(done, 0, 0); cv.classList.add('ok'); return; }
  thumbs.queue.push([cv, key, list]);
  if (thumbs.busy) return; thumbs.busy = true;
  const step = () => {
    const t0 = performance.now();
    while (thumbs.queue.length && performance.now() - t0 < 12) {
      const [c, k, l] = thumbs.queue.shift(); if (!c.isConnected) continue;
      try { c.getContext('2d').drawImage(renderThumb(k, l), 0, 0); c.classList.add('ok'); } catch (e) { console.warn('miniatura', k, e); }
    }
    if (thumbs.queue.length) setTimeout(step, 16); else thumbs.busy = false;
  };
  setTimeout(step, 30);
}
function fxThumbCanvas(key, list) {
  const cv = h('canvas', { class: 'fxthumb', width: thumbs.w, height: thumbs.h, 'aria-hidden': 'true' });
  queueThumb(cv, key, list); return cv;
}
function addFxType(type) {
  const sc = state.scene, n = newVfx(type);
  if (vid.fxAt === 'cursor') { const T = previewLen() || 30, t0 = Math.round(previewTime() * 10) / 10; n.t0 = t0; n.t1 = Math.min(T, t0 + FX_DROP_LEN) >= T - 0.05 ? null : t0 + FX_DROP_LEN; }
  if (vid.fxScene && vid.cat === 'efeitos' && isMont()) { const g = montSpans(sc.bg.clips).find((x) => x.id === vid.fxScene); if (g) { n.t0 = Math.round(g.s * 1000) / 1000; n.t1 = Math.round(g.e * 1000) / 1000; } }
  if (vid.fxFor && vid.cat === 'efeitos' && onlyTarget(vid.fxFor)) { n.only = vid.fxFor; delete n.t0; delete n.t1; }
  sc.fx.push(n); vid.sel = { k: 'fx', id: n.id }; fxRemember(type); return n;
}
function removeFxType(type) {
  const sc = state.scene, old = sc.fx.slice(), d = VFX_TYPES[type];
  const forId = vid.fxFor || null;
  sc.fx = sc.fx.filter((x) => x.type !== type || x.look || (x.only || null) !== forId); if (vid.sel?.k === 'fx' && !sc.fx.some((x) => x.id === vid.sel.id)) vid.sel = null;
  syncOrder(); vchanged(); renderVideo();
  toastAct(`${d?.name || 'Efeito'}: tirado.`, 'Desfazer', () => { sc.fx = old; syncOrder(); vchanged(); renderVideo(); });
}
function toggleViz(type) {
  const sc = state.scene, d = LAYER_TYPES[type], has = sc.layers.filter((l) => l.type === type);
  if (has.length) {
    const old = sc.layers.slice(); sc.layers = sc.layers.filter((l) => l.type !== type); if (vid.sel && has.some((l) => l.id === vid.sel.id)) vid.sel = null;
    vchanged(); renderVideo(); toastAct(`${d.name}: tirado.`, 'Desfazer', () => { sc.layers = old; vchanged(); renderVideo(); }); return;
  }
  const n = newLayer(type); sc.layers.push(n);
  vchanged(); renderVideo(); demoPreview(d.name);
  toastAct(`${d.name}: aplicado. Toque de novo para tirar.`, 'Ajustar', () => { vid.sel = { k: 'layer', id: n.id }; vid.sec = 'ajustes'; vid.panel = true; renderVideo(); });
}
function vizThumbCanvas(type) {
  const o = newLayer(type);
  return fxThumbCanvas('viz:' + type, (g, w, hh, t, L) => drawLayer(g, w, hh, t, L, THUMB_FD, o, 0.32));
}
function applyLook(lk) {
  const sc = state.scene;
  if (sc.fx.some((x) => x.look === lk.id)) { // tocar de novo tira o look
    const old = sc.fx.slice(); sc.fx = sc.fx.filter((x) => x.look !== lk.id); if (vid.sel?.k === 'fx' && !sc.fx.some((x) => x.id === vid.sel.id)) vid.sel = null; syncOrder(); vchanged(); renderVideo();
    toastAct(`Look "${lk.name}" tirado.`, 'Desfazer', () => { sc.fx = old; syncOrder(); vchanged(); renderVideo(); }); return;
  }
  const list = lookFx(lk), before = sc.fx.length;
  if (vid.fxAt === 'cursor') { const T = previewLen() || 30, t0 = Math.round(previewTime() * 10) / 10; for (const n of list) { n.t0 = t0; n.t1 = Math.min(T, t0 + FX_DROP_LEN) >= T - 0.05 ? null : t0 + FX_DROP_LEN; } }
  sc.fx.push(...list); syncOrder(); vid.sel = null; vchanged(); renderVideo(); demoPreview(lk.name, list[0]);
  toastAct(`Look "${lk.name}": ${list.length} efeitos. Toque de novo no look para tirar.`, 'Desfazer', () => { const ids = new Set(list.map((x) => x.id)); sc.fx = sc.fx.filter((x) => !ids.has(x.id)); syncOrder(); vchanged(); renderVideo(); });
  return before;
}
function fxLibrary(sc) {
  // v1.72: sem "Looks" (pacotes de vários efeitos): cada efeito é avulso, a pedido da Gênesis
  const groups = ['Todos', ...VFX_GROUPS];
  // modo "efeitos só neste item": o que for tocado entra preso à imagem/texto/forma (ou ao fundo)
  if (vid.fxFor && !onlyTarget(vid.fxFor)) vid.fxFor = null;
  const forId = vid.fxFor || null;
  const doneFor = () => { const id = vid.fxFor; vid.fxFor = null; if (id === BG_ID) { openBgPanel(); return; } vid.sel = { k: 'layer', id }; vid.secNext = 'efeitos'; renderVideo(); };
  const forBanner = forId ? h('div', { class: 'forbanner' }, h('span', {}, '🎯 Efeitos só ', h('b', {}, onlyName(forId)), h('small', {}, ' · o resto do vídeo não muda')),
    h('button', { type: 'button', class: 'btn small primary', onclick: doneFor }, '✓ Pronto')) : null;
  if (!groups.includes(vid.fxGroup)) vid.fxGroup = 'Todos';
  thumbBase();
  const tileOf = ([type, d]) => {
    const has = sc.fx.find((x) => x.type === type && !x.look && (x.only || null) === (forId || null));
    const tile = h('button', { type: 'button', class: 'vfxtile fxtile' + (has ? ' on' : ''), 'aria-pressed': String(!!has), 'data-n': fold(d.name + ' ' + d.group + ' ' + type + ' ' + (FX_WORDS[type] || '')), title: has ? 'Toque para tirar este efeito' : 'Toque para testar (aplica e mostra a prévia) · arraste até a linha do tempo para pôr num ponto exato', onclick: () => {
      if (has) { removeFxType(type); return; }
      const n = addFxType(type); vid.sel = null; vchanged(); renderVideo(); demoPreview(d.name, n);
      toastAct(`${d.name}: aplicado. Toque de novo para tirar.`, 'Ajustar', () => { vid.sel = { k: 'fx', id: n.id }; vid.sec = 'ajustes'; vid.panel = true; renderVideo(); });
    } }, h('i', { class: 'fxpic' }, fxThumbCanvas(type, [newVfx(type)]), h('b', {}, d.icon), has ? h('em', {}, has.on ? '✓' : '⏸') : null), h('small', {}, d.name));
    fxTileDrag(tile, type);
    return tile;
  };
  const lookTile = (lk) => h('button', { type: 'button', class: 'vfxtile fxtile look' + (sc.fx.some((x) => x.look === lk.id) ? ' on' : ''), 'data-n': fold('look ' + lk.name + ' ' + lk.fx.map(([t]) => VFX_TYPES[t]?.name || '').join(' ')), title: sc.fx.some((x) => x.look === lk.id) ? 'Toque para tirar este look' : 'Põe ' + lk.fx.length + ' efeitos de uma vez', onclick: () => applyLook(lk) },
    h('i', { class: 'fxpic' }, fxThumbCanvas("look:" + lk.id, lookFx(lk)), h('b', {}, lk.icon), sc.fx.some((x) => x.look === lk.id) ? h('em', {}, '✓') : null), h('small', {}, lk.name), h('span', { class: 'fxn' }, lk.fx.length + ' efeitos'));
  const ofGroup = (g) => Object.entries(VFX_TYPES).filter(([t, d]) => d.group === g && t !== 'lut' && t !== 'filtro');
  const total = Object.keys(VFX_TYPES).length - 2;
  const sect = (title, tiles, cls = '') => tiles.length ? [h('span', { class: 'wgroup fxsec' }, title), h('div', { class: 'vfxgrid fxgrid ' + cls }, tiles)] : [];
  const rec = fxRecent();
  let body;
  if (vid.fxGroup === 'Todos') body = [...sect('🕘 Usados há pouco', rec.map((t) => tileOf([t, VFX_TYPES[t]]))),
    ...VFX_GROUPS.flatMap((g) => sect(`${VFX_GROUP_ICONS[g] || ''} ${g}`, ofGroup(g).map(tileOf)))];
  else if (vid.fxGroup === 'Looks') body = sect('⚡ Looks prontos: um toque põe vários efeitos combinando', LOOKS.map(lookTile), 'looks');
  else body = sect(`${VFX_GROUP_ICONS[vid.fxGroup] || ''} ${vid.fxGroup}`, ofGroup(vid.fxGroup).map(tileOf));
  const list = h('div', { class: 'fxlist' }, ...body, h('p', { class: 'hint fxnone', hidden: true }, 'Nenhum efeito com esse nome. Tente outra palavra (ex.: luz, zoom, retrô, flores).'));
  const filter = (q) => {
    const f = fold(q).trim(); vid.fxQuery = q;
    list.querySelectorAll('.fxtile').forEach((t) => { t.hidden = !!f && !t.dataset.n.includes(f); });
    list.querySelectorAll('.fxsec').forEach((s) => { const g = s.nextElementSibling; s.hidden = g && ![...g.children].some((x) => !x.hidden); if (g) g.hidden = s.hidden; });
    list.querySelector('.fxnone').hidden = !!list.querySelector('.fxtile:not([hidden])');
  };
  const search = h('input', { type: 'search', class: 'fxsearch', placeholder: `🔎 Buscar entre ${total} efeitos`, value: vid.fxQuery || '', 'aria-label': 'Buscar efeito',
    oninput: (e) => { if (e.target.value && vid.fxGroup !== 'Todos') { vid.fxGroup = 'Todos'; renderVideo(); setTimeout(() => { const s = $('.fxsearch'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 0); return; } filter(e.target.value); } });
  if (vid.fxQuery) setTimeout(() => filter(vid.fxQuery), 0);
  // tipos de efeito como botões à vista (antes era uma lista que abria)
  const groupSel = h('div', { class: 'fxchips', role: 'group', 'aria-label': 'Tipo de efeito' },
    groups.map((g) => h('button', { type: 'button', class: 'chip small' + (vid.fxGroup === g ? ' on' : ''), 'aria-pressed': String(vid.fxGroup === g), 'data-g': g, onclick: () => { vid.fxGroup = g; vid.fxQuery = ''; renderVideo(); } },
      g === 'Todos' ? `✨ Todos` : `${VFX_GROUP_ICONS[g] || ''} ${g}`)));
  return card('Efeitos de vídeo', forBanner,
    h('div', { class: 'fxhead' }, search,
      h('div', { class: 'fxrow' }, groupSel,
        h('div', { class: 'fxat seg', role: 'group', 'aria-label': 'Onde o efeito novo entra', title: 'Ao tocar num efeito, ele vale no vídeo todo ou só a partir do cursor (5 s)' }, [['todo', '🎬 Todo'], ['cursor', `📍 Cursor`]].map(([v, t]) => h('button', { type: 'button', class: (vid.fxAt || 'todo') === v ? 'on' : '', 'aria-pressed': String((vid.fxAt || 'todo') === v), title: v === 'todo' ? 'O efeito novo vale no vídeo todo' : `O efeito novo entra no cursor e dura ${FX_DROP_LEN} s`, onclick: () => { vid.fxAt = v; renderVideo(); } }, t))))),
    list,
    h('p', { class: 'hint' }, 'As miniaturas mostram o efeito no seu próprio vídeo. Toque para testar: o efeito entra e a prévia anda sozinha por alguns segundos. Toque de novo para tirar. Para ajustar, toque em "Ajustar" no aviso ou no efeito na linha do tempo. No celular, segure e arraste até a linha do tempo para pôr num momento exato.'),
    countEffects() ? h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => { vid.panel = true; vid.cat = 'usados'; renderVideo(); } }, `🧾 Efeitos usados (${countEffects()})`), h('button', { class: 'btn ghost danger', type: 'button', onclick: removeAllEffects }, '🧹 Remover todos')) : null);
}
function catPanel(c = vid.cat) {
  const sc = state.scene;
  if (c === 'lista') return projectCard();
  if (c === 'cenas') return montUI.scenesPanel();
  if (c === 'msom') return montUI.soundPanel();
  if (c === 'auto') return montUI.autoPanel();
  if (isMont() && (c === 'fundo' || c === 'editar')) return montUI.lookPanel();
  if (c === 'ia') return vaiPanel();
  if (c === 'modelos') return libraryPanel();
  if (c === 'canal') return canalPanel();
  if (c === 'fundo') return bgCard();
  if (c === 'editar') return mediaEditCard();
  if (c === 'movimento') return motionCard();
  if (c === 'filtros') return filtersCard();
  if (c === 'efeitos') return fxLibrary(sc);
  if (c === 'reativos') {
    thumbBase();
    const tile = (type) => {
      const d = LAYER_TYPES[type], n = sc.layers.filter((l) => l.type === type).length;
      return h('button', { type: 'button', class: 'vfxtile fxtile' + (n ? ' on' : ''), 'aria-pressed': String(!!n), 'data-n': fold(d.name + ' ' + (d.group || '')), title: n ? 'Toque para tirar' : 'Toque para testar (aplica e mostra a prévia)', onclick: () => toggleViz(type) },
        h('i', { class: 'fxpic' }, vizThumbCanvas(type), h('b', {}, LAYER_ICONS[type] || '◆'), n ? h('em', {}, n > 1 ? '✓' + n : '✓') : null), h('small', {}, d.name));
    };
    const total = LAYER_GROUPS.reduce((a, [, ks]) => a + ks.filter((k) => LAYER_TYPES[k]).length, 0);
    return card(`Visualizadores que reagem ao som (${total})`,
      h('p', { class: 'hint' }, 'Toque para testar: entra no vídeo e a prévia anda sozinha por alguns segundos. Toque de novo para tirar. Para ajustar cores, quantidade e reação ao som, toque em "Ajustar" no aviso ou na camada.'),
      h('div', { class: 'fxlist' }, ...LAYER_GROUPS.flatMap(([g, ks]) => { const tiles = ks.filter((k) => LAYER_TYPES[k]).map(tile); return tiles.length ? [h('span', { class: 'wgroup fxsec' }, g), h('div', { class: 'vfxgrid fxgrid' }, tiles)] : []; })),
      h('p', { class: 'hint' }, 'Combine quantos quiser e arraste na prévia para posicionar. Para ter dois iguais, use Duplicar na camada.'));
  }
  if (c === 'texto') {
    const texts = sc.layers.filter((l) => l.type === 'texto');
    return card('Textos',
      h('p', { class: 'hint' }, 'Toque num estilo para adicionar um texto novo. Pode adicionar quantos quiser; cada um tem a própria fonte, cor, contorno, sombra, tempo e efeitos.'),
      h('div', { class: 'vfxgrid' }, TEXT_STYLES.map((st) => h('button', { type: 'button', class: 'vfxtile txttile', onclick: () => {
        const n = { ...newLayer('texto'), ...JSON.parse(JSON.stringify(st.o)), text: st.o.text || (texts.length ? 'Novo texto' : (state.presetName || 'Brisa Lab')) };
        (n.fx || []).forEach((f) => { f.id = uid7(); });
        if (texts.length) n.y = Math.min(0.9, (st.o.y ?? 0.5) + 0.08 * (texts.length % 4));
        sc.layers.push(n); vid.sel = { k: 'layer', id: n.id }; vchanged(); renderVideo();
        setTimeout(() => { const t = $('.propcard .txtedit'); t?.focus(); t?.select(); }, 60);
      } }, h('span', { style: `font-family:${fontCss(st.o.font)};${st.o.bold ? 'font-weight:700;' : ''}${st.o.italic ? 'font-style:italic;' : ''}` }, 'Aa'), h('small', {}, st.t)))),
      captionsBox(sc), vExtras.capTools(CAP_STYLES[vid.cap?.style]?.o || CAP_STYLES.baixo.o),
      texts.length ? h('div', { class: 'ellist' }, h('span', { class: 'wgroup' }, `Seus textos (${texts.length})`), texts.map((l) => h('button', { type: 'button', class: 'elrow' + (vid.sel?.id === l.id ? ' on' : ''), onclick: () => { vid.sel = { k: 'layer', id: l.id }; renderVideo(); } },
        h('span', { style: `font-family:${fontCss(l.font)}` }, 'Aa'), h('b', {}, (l.text || '(vazio)').replace(/\n/g, ' ').slice(0, 40)), h('small', {}, (l.fx?.length ? '✨' + l.fx.length + ' · ' : '') + 'editar')))) : null);
  }
  if (c === 'formas') {
    const shapes = sc.layers.filter((l) => l.type === 'forma');
    vid.shapeStyle ||= 'cheia';
    return card('Formas',
      h('p', { class: 'hint' }, 'Escolha o jeito e toque numa forma para adicionar. Depois mude cor, tamanho, contorno, sombra, tempo e efeitos.'),
      chips(Object.entries(SHAPE_STYLES).map(([v, x]) => ({ v, t: x.t })), vid.shapeStyle, (v) => { vid.shapeStyle = v; renderVideo(); }, 'small'),
      h('div', { class: 'vfxgrid' }, Object.entries(SHAPES).filter(([, sh]) => !sh.hidden).map(([k, sh]) => h('button', { type: 'button', class: 'vfxtile', onclick: () => {
        const n = { ...newLayer('forma'), shape: k, ...JSON.parse(JSON.stringify(SHAPE_STYLES[vid.shapeStyle].o)) };
        if (k === 'retangulo' || k === 'linha' || k === 'seta') { n.w = k === 'linha' ? 0.6 : 0.5; n.h = k === 'linha' ? 0.3 : 0.28; }
        if (k === 'elipse') { n.w = 0.5; n.h = 0.3; }
        if (sh.w) { n.w = sh.w; n.h = sh.h; } if (k === 'progresso') { const [aw, ah] = FORMATS[state.aspect || '16:9'].ar; n.w = Math.max(1, aw / ah); n.h = 0.014; n.y = 0.99; n.anIn = n.anOut = 'nenhuma'; }
        n.x = k === 'progresso' ? 0.5 : 0.5 + ((shapes.length % 3) - 1) * 0.12;
        sc.layers.push(n); vid.sel = { k: 'layer', id: n.id }; vchanged(); renderVideo();
      } }, h('span', {}, sh.icon), h('small', {}, sh.name)))), ...vExtras.specialTiles(),
      shapes.length ? h('div', { class: 'ellist' }, h('span', { class: 'wgroup' }, `Suas formas (${shapes.length})`), shapes.map((l) => h('button', { type: 'button', class: 'elrow' + (vid.sel?.id === l.id ? ' on' : ''), onclick: () => { vid.sel = { k: 'layer', id: l.id }; renderVideo(); } },
        h('span', {}, SHAPES[l.shape]?.icon || '🔷'), h('b', {}, SHAPES[l.shape]?.name || 'Forma'), h('small', {}, (l.fx?.length ? '✨' + l.fx.length + ' · ' : '') + 'editar')))) : null);
  }
  if (c === 'imagens') {
    const imgs = sc.layers.filter((l) => l.type === 'imagem');
    const add = (id, name) => addOverlayImage(id, name);
    const lib = h('div', { class: 'medialib' });
    db.all('media').then((items) => { const list = items.filter(([, m]) => /^(image|video)\//.test(m.type || '')).sort((a, b) => b[1].added - a[1].added);
      if (!list.length) lib.append(h('p', { class: 'hint' }, 'Nenhuma imagem ou vídeo guardado ainda.'));
      for (const [id, m] of list) lib.append(h('button', { type: 'button', class: 'media', title: m.name, onclick: () => add(id, m.name) }, h('span', {}, mediaIcon(m)), h('small', {}, m.name.slice(0, 18)))); });
    return card('Imagens e vídeos por cima',
      h('p', { class: 'hint' }, 'Separado do fundo: ponha quantas quiser (PNG, JPG, GIF animado ou vídeo). Cada uma pode ficar bem pequena ou cobrir a tela toda: arraste na prévia para mover, puxe os cantos para o tamanho (ou use Pequena / Média / Grande / Tela cheia), ↻ para girar, e em ✨ Efeitos ponha efeitos só nela.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => pickOverlayFiles() }, '＋ Adicionar imagens (pode escolher várias)')),
      vExtras.splitBox(), h('span', { class: 'wgroup' }, 'Suas mídias (toque para pôr no vídeo)'), lib,
      imgs.length ? h('div', { class: 'ellist' }, h('span', { class: 'wgroup' }, `No vídeo (${imgs.length})`), imgs.map((l) => h('button', { type: 'button', class: 'elrow', onclick: () => { vid.sel = { k: 'layer', id: l.id }; renderVideo(); } }, h('span', {}, OVERLAY_BGS.has(l.id) ? '🎞️' : '🖼️'), h('b', {}, elName('layer', l)), h('small', {}, (l.fx?.length ? '✨' + l.fx.length + ' · ' : '') + 'editar')))) : null,
      h('p', { class: 'hint' }, 'Use só imagens suas ou de licença livre (CC0).'));
  }
  if (c === 'usados') {
    const items = [];
    sc.fx.forEach((f) => items.push({ owner: 'Vídeo inteiro', ownerSel: { k: 'fx', id: f.id }, f, d: VFX_TYPES[f.type], remove: () => { sc.fx = sc.fx.filter((x) => x !== f); } }));
    for (const l of [...sc.layers].reverse()) for (const f of l.fx || []) items.push({ owner: elIcon('layer', l) + ' ' + elName('layer', l), ownerSel: { k: 'layer', id: l.id }, f, d: ELFX_TYPES[f.type], remove: () => { l.fx = l.fx.filter((x) => x !== f); } });
    return card(`Efeitos usados (${items.length})`,
      h('p', { class: 'hint' }, 'Todos os efeitos do vídeo num só lugar: no vídeo inteiro e em cada texto, forma ou visualizador.'),
      items.length ? h('div', { class: 'usedlist' }, items.map((x) => h('div', { class: 'usedrow' + (x.f.on ? '' : ' off') },
        h('span', { class: 'vricon' }, x.d?.icon || '✨'),
        h('button', { type: 'button', class: 'usedname', onclick: () => { vid.sel = x.ownerSel; if (x.ownerSel.k === 'layer') vid.elfx = x.f.id; renderVideo(); } }, h('b', {}, x.d?.name || x.f.type), h('small', {}, x.owner + ' · ajustar')),
        h('button', { type: 'button', class: 'fxi', 'aria-label': x.f.on ? 'Desligar' : 'Ligar', title: x.f.on ? 'Desligar' : 'Ligar', onclick: () => { x.f.on = !x.f.on; vchanged(); renderVideo(); } }, x.f.on ? '👁' : '◌'),
        h('button', { type: 'button', class: 'fxi', 'aria-label': 'Remover', title: 'Remover', onclick: () => { x.remove(); vchanged(); renderVideo(); } }, '✕')))) : h('p', { class: 'hint' }, 'Nenhum efeito ainda. Veja as categorias Efeitos, Filtros ou selecione um texto/forma.'),
      items.length ? h('div', { class: 'row' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { const on = items.some((x) => x.f.on); for (const x of items) x.f.on = !on; vchanged(); renderVideo(); } }, items.some((x) => x.f.on) ? '◌ Desligar todos' : '👁 Ligar todos'),
        h('button', { class: 'btn ghost danger', type: 'button', onclick: removeAllEffects }, '🧹 Remover todos os efeitos')) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn ghost danger', type: 'button', onclick: resetVideo }, '↺ Recomeçar o vídeo do zero')),
      h('p', { class: 'hint' }, 'Recomeçar tira também os textos, formas, visualizadores e a imagem de fundo.'));
  }
  if (c === 'ajustes') return colorPanel();
  // áudio
  const tl = tlState(), src = videoSource();
  const re = sc.react || (sc.react = { gain: 1, band: 'graves' });
  const projs = tl.clips.filter((c) => c.kind === 'proj');
  return card('Som do vídeo',
    h('p', { class: 'hint' }, 'O som vem do projeto aberto. Escolha entre o loop dos Sons + Música ou a linha do tempo do Editor (com tudo que está nela). Os efeitos reagem a ele na prévia e no MP4.'),
    h('div', { class: 'srcgrid' },
      h('button', { type: 'button', class: 'srcopt' + (src === 'mixer' ? ' on' : ''), onclick: () => { exp.source = 'mixer'; state.exp = { ...(state.exp || {}), source: 'mixer' }; if (timeline.playing) tlStop(); previewAn = null; save(); renderVideo(); updatePlayer(); schedulePreviewAnalysis(50); } },
        h('b', {}, '🌿 Loop dos Sons + Música'), h('small', {}, 'Loop perfeito de ' + fmtTime(engine.loopSamples(state) / SR) + ', repetido na exportação')),
      h('button', { type: 'button', class: 'srcopt' + (src === 'timeline' ? ' on' : ''), disabled: !tl.clips.length, onclick: () => { exp.source = 'timeline'; state.exp = { ...(state.exp || {}), source: 'timeline' }; if (engine.playing || engine.starting) { engine.stop(); updatePlayer(); } previewAn = null; save(); renderVideo(); updatePlayer(); schedulePreviewAnalysis(50); } },
        h('b', {}, '🎚️ Linha do tempo do projeto'), h('small', {}, tl.clips.length ? `${tl.clips.length} blocos · ${fmtTime(totalLen(tl))}` : 'Vazia: monte o som na aba Editor'))),
    h('span', { class: 'wgroup' }, '📁 Vários projetos num vídeo'),
    h('p', { class: 'hint' }, 'Junte outros projetos seus: o som inteiro de cada um entra como um bloco na linha do tempo (faixa 📁 Projetos). Arraste os blocos para montar a sequência ou sobrepor.'),
    projs.length ? h('div', { class: 'ellist' }, projs.map((c) => h('button', { type: 'button', class: 'elrow', onclick: () => { vid.asel = c.id; vid.sel = null; renderVideo(); } }, h('span', {}, '📁'), h('b', {}, c.name), h('small', {}, fmtTime(c.start) + '–' + fmtTime(clipEnd(c)))))) : null,
    h('button', { class: 'btn', type: 'button', onclick: () => pickProjects('Juntar um projeto ao vídeo', (p, where) => { const c = addProjectClip(p, where); vid.asel = c.id; renderVideo(); schedulePreviewAnalysis(300); }) }, '📁 ＋ Juntar outro projeto'),
    slider('Sensibilidade ao som', re.gain, 0.2, 2.5, 0.05, (v) => { re.gain = v; vchanged(); }, (v) => Math.round(v * 100) + '%'),
    select('Os efeitos reagem a', [{ v: 'graves', t: 'Graves (batidas, pulsos)' }, { v: 'tudo', t: 'Volume geral (mais suave)' }], re.band, (v) => { re.band = v; vchanged(); }),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => showTab('editor') }, '🎚️ Abrir o Editor'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => showTab('exportar') }, '⬇️ Exportar o vídeo')));
}
// ------------------------------------------------------------------ v1.74: assistente (IA) da tela Vídeo
// Pedido em texto → mudanças; "Deixar leve" mede no aparelho o peso de cada item; "Organizar" arruma a edição.
// Nada muda antes de a pessoa conferir a lista e tocar em Aplicar; o Desfazer volta tudo de uma vez.
const vai = { q: '', busy: null, plan: null, last: null };
const VAI_EXAMPLES = ['Coloque o título "Chuva para dormir" no começo', 'Deixe as cores mais quentes e suaves', 'Tire o que deixa o vídeo pesado', 'Organize a edição'];
function vaiItems() { return describe(state.scene, previewLen() || 30, elName); }
/** Caixa de um elemento na tela (0..1), já contando o giro. */
function vaiBox(o) {
  const W = previewCanvas?.width || 1920, H = previewCanvas?.height || 1080, ctx = previewCtx || document.createElement('canvas').getContext('2d');
  const b = elementBox(ctx, W, H, posed(o, previewTime(), previewLen() || 30));
  const c = Math.abs(Math.cos(b.rot)), s = Math.abs(Math.sin(b.rot)), hw = (b.w * c + b.h * s) / 2, hh = (b.w * s + b.h * c) / 2;
  return { x0: (b.cx - hw) / W, x1: (b.cx + hw) / W, y0: (b.cy - hh) / H, y1: (b.cy + hh) / H };
}
function vaiDraw(show = false) {
  if (currentTab !== 'video' || vid.cat !== 'ia' || selItem()) return;
  // no celular o resultado abre o painel grande (senão a lista fica escondida embaixo)
  if (show && !vid.wide) { vid.panel = true; vid.panelBig = true; }
  renderVideo();
  if (show) requestAnimationFrame(() => $('.vaibox .vaires, .vaibox .mixprog')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
function vaiCancel() { vai.busy?.ctl.abort(); vai.busy = null; }
async function vaiAsk(q) {
  q = String(q || '').trim(); if (!q) { toast('Escreva o que quer mudar no vídeo.'); return; }
  vai.q = q; vaiCancel();
  const ctl = new AbortController(); vai.busy = { ctl, msg: 'Entendendo o pedido…', p: 0.3 }; vai.plan = null; vaiDraw(true);
  const L = previewLen() || 30, items = vaiItems();
  let r = null, note = '';
  if (navigator.onLine) {
    try {
      const { ask } = await import('./ai.js');
      const txt = await ask(buildVideoPrompt(q, items, L, state.aspect || '16:9'), { signal: ctl.signal, timeout: 25000 });
      r = parseVideoAi(txt, items, L);
      if (!r.acoes.length) { const loc = parseLocal(q, items, L); if (loc.acoes.length) r = { ...loc, resposta: r.resposta }; }
    } catch (e) {
      if (ctl.signal.aborted) return;
      console.warn('assistente do vídeo', e); note = 'A IA online não respondeu agora; usei o assistente do aparelho.';
    }
  } else note = 'Sem internet: usei o assistente do aparelho, que entende pedidos simples.';
  if (vai.busy?.ctl !== ctl) return;
  if (!r) r = parseLocal(q, items, L);
  vai.busy = null;
  const meta = r.acoes.filter((a) => a.tipo === 'leve' || a.tipo === 'organizar');
  const acts = r.acoes.filter((a) => !meta.includes(a));
  // pedido só de "deixar leve"/"organizar": vai direto para essa ferramenta
  if (!acts.length && meta.length) { if (meta.some((a) => a.tipo === 'leve')) return vaiLight(); return vaiOrganize(); }
  vai.plan = { kind: 'pedido', resposta: r.resposta, note, meta: meta.map((a) => a.tipo),
    items: acts.map((a, i) => ({ key: 'a' + i, title: actionLabel(a, items), why: '', on: true, acts: [a] })) };
  vaiDraw(true);
}
function vaiOrganize() {
  const items = vaiItems(), L = previewLen() || 30;
  const list = organizePlan(state.scene, items, { L, boxOf: vaiBox });
  vai.plan = { kind: 'organizar', items: list, resposta: list.length ? '' : 'Está tudo em ordem: nada escondido, cortado ou sobreposto.' };
  vaiDraw(true);
}
const vaiWait = () => new Promise((r) => setTimeout(r, 0));
/** Mede no próprio aparelho quanto cada item custa para desenhar um quadro (no tamanho do MP4). */
async function vaiLight() {
  vaiCancel(); if (previewPlaying()) previewPause();
  const ctl = new AbortController(); vai.busy = { ctl, msg: 'Medindo quanto cada item pesa…', p: 0 }; vai.plan = null; vaiDraw(true);
  try {
    const sc = state.scene, L = previewLen() || 30, fmt = FORMATS[state.aspect || '16:9'];
    const [W, H] = fmt.sizes[exp.res] || fmt.sizes['1080p'];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { alpha: false });
    const src = bgSource(), fdAt = (t) => (previewAn ? frameAt(previewAn, Math.min(t, previewAn.L - 0.01)) : EMPTY_FD);
    let times = sampleTimes(sc, L, 6);
    const bgl = new Map(times.map((t) => [t, src.previewLayers(t, L)]));
    // getImageData força o desenho a terminar (senão mediria só o pedido, não o trabalho da placa de vídeo)
    const run = (scene, ts = times) => { let tot = 0; for (const t of ts) { const a = performance.now(); drawScene(ctx, W, H, t, L, fdAt(t), scene, bgl.get(t)); ctx.getImageData(0, 0, 1, 1); tot += performance.now() - a; } return tot / ts.length; };
    run(sc, times.slice(0, 2)); await vaiWait();
    let base = Math.min(run(sc), run(sc));
    if (base > 60) times = times.slice(0, 4);
    const list = measurable(sc), costs = [];
    for (let i = 0; i < list.length; i++) {
      if (ctl.signal.aborted) return;
      vai.busy.p = (i + 1) / (list.length + 1); vai.busy.msg = `Medindo ${i + 1} de ${list.length}…`; vaiProg();
      await vaiWait();
      const v = without(sc, list[i]);
      costs.push({ ...list[i], ms: Math.max(0, base - Math.min(run(v), run(v))) });
    }
    base = Math.min(base, run(sc)); // de novo no fim (o aparelho pode ter aquecido)
    if (vai.busy?.ctl !== ctl) return;
    const P = exportPlan(), frames = Math.round(P.block * exp.fps);
    const items = vaiItems();
    const prev = vai.last;
    vai.last = { base, W, H };
    vai.busy = null;
    vai.plan = { kind: 'leve', items: lightPlan(sc, items, { base, costs, exp: { fps: exp.fps, res: exp.res, quality: exp.quality } }), base, prev: prev && prev.W === W ? prev.base : null,
      frames, drawMin: (frames * base) / 60000, mb: estMB(W, H, exp.fps, P.total, exp.quality), total: P.total, W, H, top: costs.filter((c) => c.ms > 0.3).sort((a, b) => b.ms - a.ms).slice(0, 5) };
    vaiDraw(true);
  } catch (e) { if (!ctl.signal.aborted) { console.warn(e); vai.busy = null; toast('Não consegui medir agora: ' + (e.message || e)); vaiDraw(); } }
}
function vaiProg() { const p = $('.vaibox .mixprog'); if (!p || !vai.busy) return; p.querySelector('i').style.width = Math.round(vai.busy.p * 100) + '%'; p.querySelector('.hint').textContent = vai.busy.msg; }
function vaiApply() {
  const pl = vai.plan; if (!pl) return;
  const chosen = pl.items.filter((it) => it.on && it.acts.length); if (!chosen.length) { toast('Marque pelo menos uma mudança.'); return; }
  const old = JSON.stringify({ scene: state.scene, aspect: state.aspect, exp: { fps: exp.fps, res: exp.res, quality: exp.quality } });
  syncOrder();
  const out = applyActions(state.scene, chosen.flatMap((it) => it.acts), { L: previewLen() || 30 });
  if (out.aspect && out.aspect !== state.aspect) { state.aspect = out.aspect; setPreviewAspect(); }
  if (Object.keys(out.exp).length) { Object.assign(exp, out.exp); state.exp = { ...(state.exp || {}), ...out.exp }; }
  syncOrder(); vchanged();
  const kind = pl.kind, n = chosen.length;
  vai.plan = null;
  if (out.added.length === 1 && kind === 'pedido' && n === 1) { const id = out.added[0]; vid.sel = state.scene.layers.some((l) => l.id === id) ? { k: 'layer', id } : { k: 'fx', id }; }
  renderVideo();
  toastAct(`${n} mudança${n > 1 ? 's' : ''} aplicada${n > 1 ? 's' : ''}.`, 'Desfazer', () => {
    const o = JSON.parse(old); state.scene = o.scene; state.aspect = o.aspect; Object.assign(exp, o.exp); state.exp = { ...(state.exp || {}), ...o.exp };
    vid.sel = null; setPreviewAspect(); vchanged(); renderVideo();
  });
  if (kind === 'leve' && vai.last) setTimeout(() => toastAct(`${n} mudança${n > 1 ? 's' : ''} aplicada${n > 1 ? 's' : ''}.`, 'Medir de novo', () => { vid.cat = 'ia'; vid.panel = true; vid.sel = null; vaiLight(); }), 8200);
  // pedido que também falou em "leve"/"organizar": abre a ferramenta em seguida
  if (pl.meta?.includes('leve')) setTimeout(vaiLight, 300); else if (pl.meta?.includes('organizar')) setTimeout(vaiOrganize, 300);
}
const msTxt = (ms) => (ms >= 10 ? Math.round(ms) : ms.toFixed(1).replace('.', ',')) + ' ms';
function vaiPanel() {
  const ta = h('textarea', { class: 'vaiq', rows: 2, maxlength: 600, placeholder: 'Ex.: coloque o título "Sons da floresta" em cima nos primeiros 10 s e deixe as cores mais quentes', value: vai.q,
    oninput: (e) => { vai.q = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); vaiAsk(ta.value); } } });
  const kids = [
    h('p', { class: 'hint' }, 'Peça em palavras o que quer mudar no vídeo. Eu mostro a lista de mudanças antes; nada muda até você tocar em Aplicar, e dá para desfazer.'),
    h('div', { class: 'vaiask' }, ta, h('button', { class: 'btn primary', type: 'button', disabled: !!vai.busy, onclick: () => vaiAsk(ta.value) }, '🪄 Ver mudanças')),
    h('div', { class: 'chips small vaiex' }, VAI_EXAMPLES.map((x) => h('button', { class: 'chip small', type: 'button', onclick: () => { vai.q = x; vaiAsk(x); } }, x))),
    h('div', { class: 'vaitools' },
      h('button', { class: 'btn', type: 'button', disabled: !!vai.busy, onclick: vaiLight }, h('b', {}, '⚡ Deixar leve'), h('small', {}, 'Mede o que pesa na prévia e na exportação')),
      h('button', { class: 'btn', type: 'button', disabled: !!vai.busy, onclick: vaiOrganize }, h('b', {}, '🧹 Organizar'), h('small', {}, 'Ordem, textos cortados ou sobrepostos, sobras'))),
  ];
  if (vai.busy) kids.push(h('div', { class: 'sepprog mixprog' }, h('div', { class: 'sepbar' }, h('i', { style: `width:${Math.round(vai.busy.p * 100)}%` })), h('p', { class: 'hint sepmsg' }, vai.busy.msg)),
    h('button', { class: 'btn ghost danger small', type: 'button', onclick: () => { vaiCancel(); vaiDraw(); } }, '■ Cancelar'));
  const pl = vai.plan;
  if (pl && !vai.busy) {
    const res = [h('h4', {}, pl.kind === 'leve' ? '⚡ Peso do vídeo' : pl.kind === 'organizar' ? '🧹 Organizar' : '🪄 Mudanças sugeridas')];
    if (pl.kind === 'leve') {
      const fps = Math.min(60, Math.floor(1000 / Math.max(1, pl.base)));
      res.push(h('div', { class: 'mixsum' },
        h('p', {}, h('b', {}, `Cada quadro leva ${msTxt(pl.base)} para desenhar`), ` (${pl.W}×${pl.H}, neste aparelho)` + (pl.prev ? `; antes eram ${msTxt(pl.prev)}.` : '.')),
        h('p', { class: 'hint' }, `${fps >= 30 ? '✓ A prévia consegue tocar lisa.' : `A prévia toca a uns ${fps} quadros/s; abaixo de 30 ela reduz a imagem enquanto toca para não engasgar.`} Exportar: desenhar ${pl.frames.toLocaleString('pt-BR')} quadros deve levar ${pl.drawMin < 1 ? 'menos de 1 min' : 'cerca de ' + Math.round(pl.drawMin) + ' min'}, mais a gravação. Arquivo de ${Math.round(pl.total / 60) || 1} min: até ${fmtSize(pl.mb)}.`),
        pl.top.length ? h('p', { class: 'hint small' }, 'O que mais pesa: ' + pl.top.map((c) => `${c.k === 'bg' ? 'fundo' : c.k === 'elfx' ? 'efeito em ' + (vaiItems().find((x) => x.id === c.of)?.name || 'item') : vaiItems().find((x) => x.id === c.id)?.name || 'item'} ${Math.round((100 * c.ms) / Math.max(0.01, pl.base))}%`).join(' · ')) : null));
    }
    if (pl.resposta) res.push(h('p', { class: 'mixai' }, '🤖 ' + pl.resposta));
    if (pl.note) res.push(h('p', { class: 'hint small' }, pl.note));
    const real = pl.items.filter((it) => it.acts.length);
    if (!pl.items.length) res.push(h('p', { class: 'mixok' }, pl.kind === 'leve' ? '✓ Nada pesa demais. O vídeo já está leve.' : pl.kind === 'organizar' ? '✓ ' + (pl.resposta || 'Tudo em ordem.') : 'Não entendi o pedido. Tente com outras palavras, por exemplo: "coloque neve", "tire o texto X", "deixe mais frio".'));
    for (const it of pl.items) res.push(h('div', { class: 'mixit' + (it.on ? ' on' : '') + (it.info ? ' info' : '') },
      it.acts.length ? h('label', { class: 'mixchk' }, h('input', { type: 'checkbox', checked: it.on, onchange: (e) => { it.on = e.target.checked; vaiDraw(); } }), h('span', {}, h('b', {}, it.title), it.why ? h('small', {}, it.why) : null))
        : h('div', { class: 'mixchk' }, h('span', {}, h('b', {}, 'ℹ️ ' + it.title), it.why ? h('small', {}, it.why) : null))));
    const n = real.filter((it) => it.on).length;
    res.push(h('div', { class: 'row fxsfoot' },
      real.length ? h('button', { class: 'btn primary', type: 'button', disabled: !n, onclick: vaiApply }, n ? `Aplicar ${n}` : 'Marque o que quer') : null,
      h('span', { class: 'grow' }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { vai.plan = null; vaiDraw(); } }, real.length ? 'Cancelar' : 'Fechar')));
    kids.push(h('section', { class: 'vaires' }, res));
  }
  return h('section', { class: 'card vaibox' }, h('h3', {}, '🪄 Assistente do vídeo'), ...kids);
}

const THEME_ICONS = { chuva: '🌧️', calmo: '🌙', lofi: '📻', classico: '🎛️', meditacao: '🧘', fogo: '🔥', noite: '🌌', romantico: '🌹', moksha: '🪔' };

// v1.77: Cor e luz do vídeo. Cada correção é uma peça avulsa (liga, desliga e ajusta sozinha),
// na ordem em que um colorista trabalha: luz → branco → cor → estilo. Nenhuma junta vários efeitos.
const COLOR_STEPS = [
  ['Correção de cor', ['exposicao', 'balanco', 'vibracao', 'ajustes']],
  ['Cor criativa', ['rodas', 'splitTone', 'hsl', 'curvas']],
  ['Desfoque e nitidez', ['nitidez', 'desfoque', 'desfoqueFoco']],
  ['Cinema e luz', ['halacao', 'brilhoLuzes', 'anamorfico', 'bleach', 'granulado', 'luzLateral', 'sombraFolhas']],
];
function colorPanel() {
  const sc = state.scene, bg = sc.bg;
  vid.cpOpen ??= 'exposicao';
  const sect = (type) => {
    const d = VFX_TYPES[type]; if (!d) return null;
    const cur = sc.fx.find((x) => x.type === type && !x.only && !x.look);
    // sem o efeito ainda: os controles mostram o padrão; o primeiro ajuste cria o efeito
    const view = cur || { ...JSON.parse(JSON.stringify(d.def)), type };
    let made = cur || null;
    const ensure = () => { if (made) return made; made = { ...newVfx(type), ...view, type, on: true }; made.id = uid7(); sc.fx.push(made); syncOrder(); fxRemember(type);
      const sm = document.querySelector(`.cpsec[data-t="${type}"] summary`); if (sm && !sm.querySelector('.cpon')) sm.append(h('em', { class: 'cpon' }, '✓ ligado')); return made; };
    const onCh = () => { const t = ensure(); if (t !== view) Object.assign(t, view, { id: t.id, type, on: true }); vchanged(); };
    const ctrls = d.controls.some((cc) => cc.key === 'amount') ? d.controls : [{ key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 }, ...d.controls];
    const open = vid.cpOpen === type;
    return h('details', { class: 'pgroup pdet cpsec' + (cur?.on ? ' on' : ''), open: open || null, 'data-t': type, ontoggle: (e) => { if (e.target.open) { vid.cpOpen = type; document.querySelectorAll('.cpsec[open]').forEach((x) => { if (x !== e.target) x.open = false; }); } } },
      h('summary', { class: 'wgroup' }, h('span', {}, d.icon + ' ' + d.name), cur ? h('em', { class: 'cpon' }, cur.on ? '✓ ligado' : '⏸ pausado') : null),
      h('div', { class: 'grid2' }, ctrls.map((cc) => ctrlFor(cc, view, onCh))),
      h('div', { class: 'row fxreset' },
        cur ? h('button', { type: 'button', class: 'btn ghost small', onclick: () => { cur.on = !cur.on; vchanged(); renderVideo(); } }, cur.on ? '⏸ Pausar' : '▶ Ligar') : null,
        cur ? h('button', { type: 'button', class: 'btn ghost small', title: 'Volta os controles ao padrão', onclick: () => { Object.assign(cur, JSON.parse(JSON.stringify(d.def))); vchanged(); renderVideo(); } }, '↺ Padrão') : null,
        cur ? h('button', { type: 'button', class: 'btn ghost small', title: 'Ver na lista de efeitos (tempo, ordem, onde vale)', onclick: () => { vid.sel = { k: 'fx', id: cur.id }; vid.panel = true; renderVideo(); } }, '⚙ Mais opções') : null,
        cur ? h('button', { type: 'button', class: 'btn ghost small danger', onclick: () => { const old = sc.fx.slice(); sc.fx = sc.fx.filter((x) => x !== cur); syncOrder(); vchanged(); renderVideo(); toastAct(d.name + ': tirado.', 'Desfazer', () => { sc.fx = old; syncOrder(); vchanged(); renderVideo(); }); } }, '🗑 Tirar') : h('small', { class: 'hint' }, 'Mexa num controle para ligar.')));
  };
  const on = sc.fx.filter((x) => COLOR_STEPS.some(([, ts]) => ts.includes(x.type)) && x.on).length;
  return card('Cor e luz do vídeo',
    h('p', { class: 'hint' }, 'Cada ajuste é separado: abra, mexa e ele liga sozinho. Use só os que quiser. Vale para o vídeo inteiro (para pôr só numa imagem, use Efeitos dentro dela).' + (on ? ` Ligados agora: ${on}.` : '')),
    vExtras.scopesBox(),
    ...COLOR_STEPS.flatMap(([title, ts]) => [h('span', { class: 'wgroup cpgroup' }, title), ...ts.map(sect)]),
    h('span', { class: 'wgroup cpgroup' }, 'Bordas e grão do fundo'),
    h('div', { class: 'grid2' },
      slider('Vinheta (bordas escuras)', bg.vignette, 0, 1, 0.01, (v) => { bg.vignette = v; vchanged(); }),
      slider('Grão leve no fundo', bg.grain, 0, 1, 0.01, (v) => { bg.grain = v; vchanged(); })),
    h('p', { class: 'hint' }, 'Dica: segure o botão "Comparar" na prévia para ver o antes e depois.'));
}
// ------------------------------------------------------------------ v1.77: biblioteca (modelos, cenas, animações)
let vlib = null, vlibLoading = null;
function libNow() {
  if (vlib) return vlib;
  vlibLoading ||= VLIB.loadLib(db).then((l) => { vlib = l; if (currentTab === 'video') renderVideo(); }).catch((e) => { console.warn('biblioteca', e); vlibLoading = null; });
  return null;
}
const libSave = () => VLIB.saveLib(db, vlib).catch((e) => toast('Não consegui guardar: ' + e.message));
function libThumb() {
  try {
    if (!previewCanvas) return null;
    const w = 192, k = previewCanvas.height / previewCanvas.width, c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * k);
    c.getContext('2d').drawImage(previewCanvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72);
  } catch { return null; }
}
const libName = (cls, ph) => h('input', { type: 'text', class: 'title libname ' + cls, placeholder: ph, maxlength: 60 });
const libGet = (cls, dflt) => (document.querySelector('.libname.' + cls)?.value || '').trim() || dflt;
function libTile(it, kids) {
  return h('div', { class: 'libtile' }, it.thumb ? h('img', { src: it.thumb, alt: '' }) : h('i', { class: 'libnothumb' }, '🎬'),
    h('div', { class: 'libinfo' }, h('b', {}, it.name), h('small', {}, it.desc || new Date(it.when).toLocaleDateString('pt-BR'))), h('div', { class: 'libbtns' }, kids));
}
function libDel(kind, it) {
  const i = vlib[kind].indexOf(it); if (i < 0) return;
  vlib[kind].splice(i, 1); libSave(); renderVideo();
  toastAct(`"${it.name}" apagado da biblioteca.`, 'Desfazer', () => { vlib[kind].splice(i, 0, it); libSave(); renderVideo(); });
}
async function useModel(m, keepBg) {
  const sc = state.scene, old = JSON.parse(JSON.stringify(sc));
  const bgSig = (x) => JSON.stringify([x?.bg?.mediaId, (x?.bg?.clips || []).map((c) => c.id + c.mediaId)]);
  const before = bgSig(sc);
  if (!keepBg && isMont() && !m.scene?.bg?.mont?.on) await montUI.stop(true); // o modelo é do fundo em loop: as cenas ficam guardadas
  const keptMont = state.scene.bg.mont;
  state.scene = VLIB.applyModel(m, state.scene, { keepBg }); if (keptMont && !state.scene.bg.mont) state.scene.bg.mont = keptMont;
  if (m.aspect && !keepBg && m.aspect !== state.aspect) { state.aspect = m.aspect; setPreviewAspect(); }
  vid.sel = null; syncOrder(); save();
  if (bgSig(state.scene) !== before) await loadBg();
  renderVideo();
  const miss = [];
  for (const id of VLIB.mediaIds(state.scene)) if (!(await db.get('media', id).catch(() => null))) miss.push(id);
  toastAct(`Modelo "${m.name}" aplicado.` + (miss.length ? ` ${miss.length} imagem(ns)/vídeo(s) do modelo não estão neste aparelho.` : ''), 'Desfazer', async () => {
    state.scene = old; syncOrder(); save(); await loadBg(); renderVideo();
  });
}
function libraryPanel() {
  const sc = state.scene, lib = libNow();
  const builtIn = h('div', { class: 'vfxgrid' }, Object.keys(VISUAL_THEMES).map((v) => h('button', { type: 'button', class: 'vfxtile', onclick: () => {
    const old = JSON.parse(JSON.stringify(sc));
    const th = VISUAL_THEMES[v](); state.scene = { bg: { ...th.bg, mediaId: sc.bg.mediaId, ...(sc.bg.clips ? { clips: sc.bg.clips } : {}), ...(sc.bg.mont ? { mont: sc.bg.mont } : {}) }, layers: th.layers, fx: th.fx || [], react: sc.react, ...(sc.canal ? { canal: sc.canal } : {}) }; vid.sel = null; save(); renderVideo();
    toastAct('Modelo aplicado: ' + themeName(v), 'Desfazer', () => { state.scene = old; syncOrder(); save(); renderVideo(); });
  } }, h('span', {}, THEME_ICONS[v] || '🎬'), h('small', {}, themeName(v)))));
  if (!lib) return card('Modelos e cenas', h('p', { class: 'hint' }, 'Abrindo a sua biblioteca…'), h('span', { class: 'wgroup' }, '🧩 Modelos prontos'), builtIn);
  const it = selItem(), T = previewTime(), L = previewLen() || 30;
  const tab = vid.libTab || 'modelos';
  const tabs = h('div', { class: 'seg libtabs', role: 'tablist' }, [['modelos', `🧩 Modelos (${lib.models.length})`], ['cenas', `🎬 Cenas (${lib.scenes.length})`], ['anims', `🎞️ Animações (${lib.anims.length})`]].map(([v, t]) =>
    h('button', { type: 'button', role: 'tab', class: tab === v ? 'on' : '', 'aria-selected': String(tab === v), onclick: () => { vid.libTab = v; renderVideo(); } }, t)));
  let body = [];
  if (tab === 'modelos') {
    body = [
      h('p', { class: 'hint' }, 'Um modelo guarda o visual inteiro deste vídeo (fundo, textos, formas, imagens, visualizadores e efeitos) para você começar outro vídeo igual e só trocar o que quiser.'),
      h('div', { class: 'row libsave' }, libName('mod', 'Nome do modelo (ex.: Chuva na janela)'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => { const m = VLIB.makeModel(sc, { name: libGet('mod', state.presetName || 'Meu modelo'), aspect: state.aspect, thumb: libThumb() }); lib.models.unshift(m); libSave(); renderVideo(); toast(`Modelo "${m.name}" guardado ✓`); } }, '💾 Salvar este vídeo como modelo')),
      lib.models.length ? h('div', { class: 'libgrid' }, lib.models.map((m) => libTile(m, [
        h('button', { type: 'button', class: 'btn small primary', title: 'Troca o visual deste vídeo pelo do modelo (com Desfazer)', onclick: () => useModel(m, false) }, 'Usar'),
        h('button', { type: 'button', class: 'btn small ghost', title: 'Usa o modelo mas mantém o fundo que você já escolheu', onclick: () => useModel(m, true) }, 'Usar com meu fundo'),
        h('button', { type: 'button', class: 'btn small ghost danger', 'aria-label': 'Apagar modelo', onclick: () => libDel('models', m) }, '🗑')]))) : h('p', { class: 'hint libempty' }, 'Você ainda não salvou modelos.'),
      h('span', { class: 'wgroup' }, '🧩 Modelos prontos do app'), builtIn];
  } else if (tab === 'cenas') {
    const layers = sc.layers.filter((l) => !l.cap);
    vid.libPick ||= new Set(it?.k === 'layer' ? [it.o.id] : []);
    for (const id of [...vid.libPick]) if (!layers.some((l) => l.id === id)) vid.libPick.delete(id);
    body = [
      h('p', { class: 'hint' }, 'Uma cena é um conjunto de elementos (textos, formas, imagens, visualizadores) com as animações, os efeitos presos a eles e os tempos. Guarde uma vez e ponha de novo em qualquer ponto, neste ou em outro vídeo.'),
      layers.length ? h('details', { class: 'pgroup pdet', open: vid.libPickOpen || null, ontoggle: (e) => { vid.libPickOpen = e.target.open; } },
        h('summary', { class: 'wgroup' }, `💾 Guardar elementos como cena (${vid.libPick.size} marcado${vid.libPick.size === 1 ? '' : 's'})`),
        h('div', { class: 'libpick' }, layers.map((l) => h('label', { class: 'libchk' }, h('input', { type: 'checkbox', checked: vid.libPick.has(l.id) || null, onchange: (e) => { e.target.checked ? vid.libPick.add(l.id) : vid.libPick.delete(l.id); const s2 = e.target.closest('details').querySelector('summary'); s2.textContent = `💾 Guardar elementos como cena (${vid.libPick.size} marcado${vid.libPick.size === 1 ? '' : 's'})`; } }),
          h('span', {}, elIcon('layer', l) + ' ' + elName('layer', l)), h('small', {}, fmtTime(l.t0 || 0) + '–' + (l.t1 == null ? 'fim' : fmtTime(l.t1)))))),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small ghost', onclick: () => { layers.forEach((l) => vid.libPick.add(l.id)); renderVideo(); } }, 'Marcar todos'), h('button', { type: 'button', class: 'btn small ghost', onclick: () => { vid.libPick.clear(); renderVideo(); } }, 'Desmarcar')),
        h('div', { class: 'row libsave' }, libName('cena', 'Nome da cena (ex.: Abertura com título)'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => {
            if (!vid.libPick.size) { toast('Marque pelo menos um elemento.'); return; }
            const n = VLIB.makeScene(sc, [...vid.libPick], { name: libGet('cena', 'Minha cena'), L, thumb: libThumb() });
            n.desc = `${n.layers.length} elemento${n.layers.length > 1 ? 's' : ''} · ${fmtTime(n.dur)}`;
            lib.scenes.unshift(n); libSave(); vid.libPickOpen = false; renderVideo(); toast(`Cena "${n.name}" guardada ✓`);
          } }, '💾 Guardar cena'))) : h('p', { class: 'hint' }, 'Adicione textos, formas, imagens ou visualizadores para guardar como cena.'),
      lib.scenes.length ? h('div', { class: 'libgrid' }, lib.scenes.map((n) => libTile(n, [
        h('button', { type: 'button', class: 'btn small primary', title: 'Põe a cena começando no cursor', onclick: () => {
          const at = Math.max(0, Math.min(L - 0.5, Math.round(previewTime() * 10) / 10)), added = VLIB.placeScene(sc, n, at, L);
          for (const l of added.layers) for (const f of l.fx || []) f.id = uid7();
          syncOrder(); vid.sel = added.layers[0] ? { k: 'layer', id: added.layers[0].id } : null; vchanged(); loadOverlays(); renderVideo();
          const ids = new Set([...added.layers, ...added.fx].map((x) => x.id));
          toastAct(`Cena "${n.name}" posta em ${fmtTime(at)}.`, 'Desfazer', () => { sc.layers = sc.layers.filter((x) => !ids.has(x.id)); sc.fx = sc.fx.filter((x) => !ids.has(x.id)); vid.sel = null; syncOrder(); vchanged(); renderVideo(); });
        } }, `＋ Pôr em ${fmtTime(T)}`),
        h('button', { type: 'button', class: 'btn small ghost danger', 'aria-label': 'Apagar cena', onclick: () => libDel('scenes', n) }, '🗑')]))) : h('p', { class: 'hint libempty' }, 'Nenhuma cena guardada ainda.')];
  } else {
    const tgt = it?.k === 'layer' ? it.o : null;
    body = [
      h('p', { class: 'hint' }, 'Uma animação guarda a entrada, a saída, o caminho por quadros-chave (◆) e as animações do próprio item (pulsar, brilho…). O caminho é guardado como movimento, então funciona em outro item, em qualquer lugar da tela.'),
      tgt ? h('p', { class: 'hint libtarget' }, '🎯 Item escolhido: ', h('b', {}, elName('layer', tgt))) : h('p', { class: 'warn' }, 'Toque num texto, forma ou imagem do vídeo para aplicar ou guardar uma animação.'),
      tgt && VLIB.hasAnim(tgt) ? h('div', { class: 'row libsave' }, libName('anim', 'Nome da animação (ex.: Sobe e brilha)'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => { const a = VLIB.makeAnim(tgt, { name: libGet('anim', 'Animação de ' + elName('layer', tgt)) }); lib.anims.unshift(a); libSave(); renderVideo(); toast(`Animação "${a.name}" guardada ✓`); } }, '💾 Guardar a animação dele')) : null,
      lib.anims.length ? h('div', { class: 'libgrid anims' }, lib.anims.map((a) => libTile({ ...a, thumb: null }, [
        h('button', { type: 'button', class: 'btn small primary', disabled: !tgt || null, title: tgt ? 'Aplica no item escolhido (com Desfazer)' : 'Escolha um item primeiro', onclick: () => applyAnimTo(tgt, a) }, 'Aplicar'),
        h('button', { type: 'button', class: 'btn small ghost danger', 'aria-label': 'Apagar animação', onclick: () => libDel('anims', a) }, '🗑')]))) : h('p', { class: 'hint libempty' }, 'Nenhuma animação guardada ainda.')];
  }
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const n = VLIB.importJson(await f.text(), lib); await libSave(); renderVideo(); toast(n ? `${n} item(ns) novos na biblioteca ✓` : 'Nada novo nesse arquivo (já estava tudo aqui).'); } catch (err) { toast('Não consegui abrir: ' + err.message, 6000); }
  } });
  return card('Modelos e cenas', tabs, ...body,
    h('details', { class: 'pgroup pdet' }, h('summary', { class: 'wgroup' }, '⇅ Levar a biblioteca para outro aparelho'),
      h('p', { class: 'hint' }, 'Salva um arquivo com seus modelos, cenas e animações. No outro aparelho, abra aqui com "Abrir arquivo". Imagens e vídeos usados vão pela sincronização de projetos ou precisam ser importados lá também.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => download(new Blob([VLIB.exportJson(lib)], { type: 'application/json' }), 'brisa-biblioteca-video.json') }, '⬇ Salvar arquivo'),
        h('button', { type: 'button', class: 'btn small ghost', onclick: () => fileIn.click() }, '📂 Abrir arquivo'), fileIn)));
}
function applyAnimTo(o, a) {
  const old = JSON.parse(JSON.stringify(o));
  VLIB.applyAnim(o, a); vchanged(); renderVideo(); demoPreview(a.name, o);
  toastAct(`Animação "${a.name}" aplicada em ${elName('layer', o)}.`, 'Desfazer', () => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, old); vchanged(); renderVideo(); });
}
/** Dentro da seção Animação do item: guardar a animação dele e aplicar uma guardada. */
function animLibBox(o) {
  const lib = libNow();
  return h('details', { class: 'pgroup pdet animlib', open: vid.animLibOpen || null, ontoggle: (e) => { vid.animLibOpen = e.target.open; } },
    h('summary', { class: 'wgroup' }, '🎞️ Minhas animações' + (lib ? ` (${lib.anims.length})` : '')),
    !lib ? h('p', { class: 'hint' }, 'Abrindo…') : h('div', {},
      VLIB.hasAnim(o) ? h('div', { class: 'row libsave' }, libName('anim2', 'Nome (ex.: Sobe e brilha)'),
        h('button', { type: 'button', class: 'btn small primary', onclick: () => { const a = VLIB.makeAnim(o, { name: libGet('anim2', 'Animação de ' + elName('layer', o)) }); lib.anims.unshift(a); libSave(); renderVideo(); toast(`Animação "${a.name}" guardada ✓`); } }, '💾 Guardar esta animação')) : h('p', { class: 'hint' }, 'Dê uma entrada, saída, ◆ ou animação do item para poder guardar.'),
      lib.anims.length ? h('div', { class: 'chips' }, lib.anims.slice(0, 24).map((a) => h('button', { type: 'button', class: 'chip small', title: a.desc || '', onclick: () => applyAnimTo(o, a) }, '▶ ' + a.name))) : null));
}
function filtersCard() {
  const sc = state.scene;
  const cur = sc.fx.find((x) => x.type === 'filtro');
  const opts = VFX_TYPES.filtro.controls[1].options;
  const tiles = [h('button', { type: 'button', class: 'ftile' + (!cur || !cur.on ? ' on' : ''), onclick: () => { sc.fx = sc.fx.filter((x) => x.type !== 'filtro'); vid.sel = null; vchanged(); renderVideo(); } },
    h('canvas', { width: 112, height: 64, 'data-f': '' }), h('small', {}, 'Original'))];
  for (const o of opts) tiles.push(h('button', { type: 'button', class: 'ftile' + (cur?.on && cur.preset === o.v ? ' on' : ''), onclick: () => {
    if (cur) { cur.preset = o.v; cur.on = true; vid.sel = { k: 'fx', id: cur.id }; } else { const n = { ...newVfx('filtro'), preset: o.v }; sc.fx.unshift(n); vid.sel = { k: 'fx', id: n.id }; }
    vchanged(); renderVideo();
  } }, h('canvas', { width: 112, height: 64, 'data-f': o.v }), h('small', {}, o.t.replace(/ \(.*\)/, ''))));
  const grid = h('div', { class: 'fgrid' }, tiles);
  setTimeout(() => drawFilterThumbs(grid), 120);
  return card('Filtros de cor',
    grid,
    cur ? slider('Intensidade do filtro', cur.amount, 0, 1, 0.01, (v) => { cur.amount = v; vchanged(); }) : null,
    lutCard(),
    h('p', { class: 'hint' }, 'Para mais controle (duas cores, cores girando) veja Efeitos → Cor; para brilho e contraste, Ajustes.'),
    h('span', { class: 'wgroup' }, '🎨 Mais efeitos de cor'),
    (thumbBase(), h('div', { class: 'vfxgrid fxgrid' }, Object.entries(VFX_TYPES).filter(([t, d]) => d.group === 'Cor' && t !== 'filtro' && t !== 'ajustes' && t !== 'lut').map(([type, d]) => {
      const has = sc.fx.find((x) => x.type === type);
      return h('button', { type: 'button', class: 'vfxtile fxtile' + (has?.on ? ' on' : ''), onclick: () => { if (!has) { addFxType(type); } else vid.sel = { k: 'fx', id: has.id }; vchanged(); renderVideo(); } },
        h('i', { class: 'fxpic' }, fxThumbCanvas(type, [newVfx(type)]), h('b', {}, d.icon), has ? h('em', {}, has.on ? '✓' : '⏸') : null), h('small', {}, d.name));
    }))));
}
/** LUTs (.cube) do usuário: ficam guardados no aparelho e viram um efeito de cor. */
async function loadLuts() {
  let changed = false;
  for (const f of state.scene.fx) if (f.type === 'lut' && f.lutId && !LUTS.has(f.lutId)) {
    const it = await db.get('kv', 'lut:' + f.lutId).catch(() => null);
    if (it?.text) { try { LUTS.set(f.lutId, parseCube(it.text)); changed = true; } catch (e) { console.warn('LUT', e); } }
  }
  return changed;
}
function lutCard() {
  const sc = state.scene;
  const useLut = (id, name) => {
    let f = sc.fx.find((x) => x.type === 'lut');
    if (!f) { f = newVfx('lut'); sc.fx.unshift(f); }
    Object.assign(f, { lutId: id, lutName: name, on: true }); vid.sel = { k: 'fx', id: f.id };
    loadLuts().then(() => { vchanged(); renderVideo(); });
  };
  const file = h('input', { type: 'file', accept: '.cube', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 20 * 1024 * 1024) { toast('LUT muito grande (máx. 20 MB).'); return; }
    const text = await f.text();
    try { LUTS.set('tmp', parseCube(text)); LUTS.delete('tmp'); } catch (err) { toast(err.message); return; }
    const id = 'l' + Date.now(), name = f.name.replace(/\.cube$/i, '');
    await db.set('kv', 'lut:' + id, { name, text });
    const idx = (await db.get('kv', 'lutIndex').catch(() => null)) || [];
    idx.unshift({ id, name }); await db.set('kv', 'lutIndex', idx);
    useLut(id, name);
  } });
  const cur = sc.fx.find((x) => x.type === 'lut');
  const list = h('div', { class: 'chips small' });
  db.get('kv', 'lutIndex').then((idx) => { for (const x of idx || []) list.append(h('button', { type: 'button', class: 'chip' + (cur?.lutId === x.id && cur.on ? ' on' : ''), onclick: () => useLut(x.id, x.name) }, x.name.slice(0, 24))); }).catch(() => {});
  return h('div', { class: 'pgroup' },
    h('span', { class: 'wgroup' }, '🎞️ LUT de cor (.cube)'),
    h('p', { class: 'hint' }, 'Importe um LUT .cube (o mesmo arquivo usado no DaVinci, Premiere, CapCut PC). Use LUTs seus ou de licença livre.'),
    h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, '📥 Importar LUT'), file,
      cur ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { sc.fx = sc.fx.filter((x) => x !== cur); vid.sel = null; vchanged(); renderVideo(); } }, 'Tirar LUT') : null),
    list,
    cur ? slider('Intensidade do LUT', cur.amount ?? 1, 0, 1, 0.01, (v) => { cur.amount = v; vchanged(); }) : null);
}
function drawFilterThumbs(grid) {
  if (!previewCanvas) return;
  for (const cv of grid.querySelectorAll('canvas')) {
    const g = cv.getContext('2d');
    g.drawImage(previewCanvas, 0, 0, cv.width, cv.height);
    if (cv.dataset.f) applyVfx(g, cv.width, cv.height, 0, 10, EMPTY_FD, [{ type: 'filtro', on: true, amount: 1, preset: cv.dataset.f }]);
  }
}

const RAMPS = [{ v: 'nenhuma', t: 'Constante' }, { v: 'lentoMeio', t: 'Câmera lenta no meio' }, { v: 'rapidoMeio', t: 'Rápido no meio' }, { v: 'acelerar', t: 'Acelerando' }, { v: 'desacelerar', t: 'Desacelerando' }, { v: 'pulsos', t: 'Lento e rápido (2×)' }];
const TRANSITIONS = [{ v: 'suave', t: 'Suave', ic: '🌫️' }, { v: 'corte', t: 'Corte seco', ic: '✂️' }, { v: 'escurecer', t: 'Escurecer', ic: '🌑' }, { v: 'clarear', t: 'Flash branco', ic: '⚪' }, { v: 'flashCor', t: 'Flash rosa', ic: '🌸' }, { v: 'queimar', t: 'Queimar (luz quente)', ic: '🔥' },
  { v: 'zoom', t: 'Zoom', ic: '🔍' }, { v: 'zoomOut', t: 'Afastar', ic: '🔎' }, { v: 'zoomDesfoque', t: 'Zoom com desfoque', ic: '💫' }, { v: 'desfoque', t: 'Desfoque', ic: '🫧' }, { v: 'girar', t: 'Girar', ic: '🔄' }, { v: 'giro360', t: 'Giro completo', ic: '🌀' },
  { v: 'esquerda', t: 'Deslizar ←', ic: '⬅️' }, { v: 'direita', t: 'Deslizar →', ic: '➡️' }, { v: 'cima', t: 'Deslizar ↑', ic: '⬆️' }, { v: 'baixo', t: 'Deslizar ↓', ic: '⬇️' }, { v: 'chicote', t: 'Chicote (rápido)', ic: '💨' }, { v: 'glitch', t: 'Glitch', ic: '⚡' },
  { v: 'cortina', t: 'Cortina →', ic: '▶️' }, { v: 'cortinaEsq', t: 'Cortina ←', ic: '◀️' }, { v: 'cortinaCima', t: 'Cortina ↑', ic: '🔼' }, { v: 'cortinaBaixo', t: 'Cortina ↓', ic: '🔽' }, { v: 'diagonal', t: 'Diagonal', ic: '◤' }, { v: 'abrir', t: 'Abrir do meio', ic: '↔️' },
  { v: 'circulo', t: 'Círculo', ic: '⭕' }, { v: 'quadrado', t: 'Quadrado', ic: '⏹️' }, { v: 'losango', t: 'Losango', ic: '🔷' }, { v: 'coracao', t: 'Coração', ic: '💗' }, { v: 'estrela', t: 'Estrela', ic: '⭐' }, { v: 'relogio', t: 'Relógio', ic: '🕐' },
  { v: 'persiana', t: 'Persiana', ic: '🪟' }, { v: 'listras', t: 'Listras', ic: '🦓' }, { v: 'xadrez', t: 'Quadradinhos', ic: '🏁' }];
/** Grade de transições (ícone + nome), no lugar de uma fileira enorme de botões. */
function trGrid(cur, pick, extra) {
  return h('div', { class: 'vfxgrid trgrid' }, [...(extra || []), ...TRANSITIONS].map((x) => h('button', { type: 'button', class: 'vfxtile' + (cur === x.v ? ' on' : ''), 'aria-pressed': String(cur === x.v), onclick: () => pick(x.v) }, h('span', {}, x.ic || '🎬'), h('small', {}, x.t))));
}
/** O fundo como camada: frente/trás, transparência e mostrar/esconder. */
function bgLayerBox() {
  const bg = state.scene.bg, [p, n] = stackPos(bg);
  return h('details', { class: 'pgroup pdet bgord', open: vid.bgOrdOpen ?? (p !== n || null), ontoggle: (e) => { vid.bgOrdOpen = e.target.open; } },
    h('summary', {}, `⇅ Fundo como camada · ${p === n ? 'atrás de tudo' : p + 'º de ' + n}${(bg.opacity ?? 1) < 1 ? ' · ' + Math.round((bg.opacity ?? 1) * 100) + '%' : ''}${bg.hide ? ' · escondido' : ''}`),
    h('div', { class: 'grid2' },
      slider('Visibilidade do fundo', bg.opacity ?? 1, 0, 1, 0.01, (v) => { bg.opacity = Math.round(v * 100) / 100; vchanged(); }),
      toggle('Mostrar o fundo', !bg.hide, (v) => { bg.hide = !v; vchanged(); renderVideo(); })),
    orderBox({ k: 'bg', o: bg }));
}
function bgCard() {
  const sc = state.scene, bg = sc.bg;
  const file = h('input', { type: 'file', accept: 'image/*,video/*,.gif', multiple: true, class: 'hidden', onchange: async (e) => {
    const files = [...e.target.files].filter((f) => { if (f.size > 300 * 1024 * 1024) { toast(`${f.name}: muito grande (máx. 300 MB).`); return false; } return true; });
    if (!files.length) return;
    if (files.length > 1) toast(`Montando uma sequência com ${files.length} mídias…`);
    for (let k = 0; k < files.length; k++) {
      const f = files[k], id = 'm' + Date.now() + (k ? '_' + k : '');
      await db.set('media', id, { name: f.name, type: f.type, blob: f, added: Date.now() + k });
      if (k === 0 && !vid.addMode) setBgMedia(id); else await appendBgMedia(id);
    }
    save(); await loadBg(); renderVideo();
  } });
  const lib = h('div', { class: 'medialib' });
  const seq = isSeq(), used = new Set(seq ? bg.clips.map((c) => c.mediaId) : [bg.mediaId]);
  const cur = seq ? selBgClip()?.mediaId : bg.mediaId;
  db.all('media').then((items) => {
    lib.append(h('button', { type: 'button', class: 'media' + (!bg.mediaId && !seq ? ' on' : ''), onclick: async () => { setBgMedia(null); save(); await loadBg(); renderVideo(); } }, h('span', {}, '🌈'), h('small', {}, 'Degradê')));
    for (const [id, it] of items.sort((a, b) => b[1].added - a[1].added)) {
      const b = h('button', { type: 'button', class: 'media' + (cur === id ? ' on' : used.has(id) ? ' used' : ''), title: it.name, onclick: async () => { if (vid.addMode) await appendBgMedia(id); else setBgMedia(id); save(); await loadBg(); renderVideo(); } },
        h('span', {}, (it.type || '').startsWith('video') ? '🎞️' : /gif/.test(it.type) ? '🌀' : '🖼️'), h('small', {}, it.name.slice(0, 18)));
      const del = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Remover', onclick: async (e) => {
        e.stopPropagation(); if (!confirmInline(it.name)) return; await db.del('media', id); if (bg.perMedia) delete bg.perMedia[id]; if (isSeq()) { for (const c of [...bg.clips]) if (c.mediaId === id && isSeq()) removeClip(c); if (bg.clips?.length === 1) removeClip(bg.clips[0]); if (!isSeq() && bg.mediaId === id) setBgMedia(null); await loadBg(); } else if (bg.mediaId === id) { setBgMedia(null); await loadBg(); } save(); renderVideo(); } }, '✕');
      lib.append(h('div', { class: 'mwrap' }, b, del));
    }
  });
  const hasMedia = seq || !!bg.mediaId;
  return card('Fundo: imagens, GIFs e vídeos',
    h('div', { class: 'fundohint' }, h('span', {}, 'O fundo ocupa a tela toda. Para pôr fotos, PNG, JPG, GIF ou vídeo por cima, do tamanho que quiser:'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { vid.sel = null; vid.panel = true; vid.cat = 'imagens'; renderVideo(); } }, '🖼️ Inserir imagens por cima')),
    bgLayerBox(), ownFxBox(BG_ID),
    hasMedia ? h('div', { class: 'srcgrid' },
      h('button', { type: 'button', class: 'srcopt' + (!vid.addMode ? ' on' : ''), onclick: () => { vid.addMode = false; renderVideo(); } }, h('b', {}, '🔄 Trocar'), h('small', {}, seq ? 'Troca a mídia escolhida na linha do tempo' : 'A nova mídia substitui a atual')),
      h('button', { type: 'button', class: 'srcopt' + (vid.addMode ? ' on' : ''), onclick: () => { vid.addMode = true; renderVideo(); } }, h('b', {}, '➕ Adicionar depois'), h('small', {}, 'Monta uma sequência: uma mídia depois da outra'))) : null,
    h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => file.click() }, vid.addMode && hasMedia ? '＋ Adicionar arquivo à sequência' : '＋ Escolher arquivo'), file,
      h('span', { class: 'hint' }, seq ? `Sequência com ${bg.clips.length} mídias` : background.kind !== 'none' ? `${background.name} (${{ image: 'imagem', gif: 'GIF', video: 'clipe' }[background.kind]})` : 'Sem arquivo: degradê animado')),
    h('p', { class: 'hint' }, vid.addMode && hasMedia ? 'Toque numa mídia da lista para colocá-la no fim da sequência.' : 'Toque numa mídia da lista para usá-la. Com uma só, ela repete em loop até o fim do vídeo.'),
    lib,
    seq ? h('span', { class: 'wgroup' }, 'Transição entre as mídias') : null,
    seq ? trGrid(bg.tr || 'suave', (v) => { bg.tr = v; for (const c of bg.clips) delete c.tr; vchanged(); renderVideo(); toast('Transição de todas as mídias: ' + (TRANSITIONS.find((x) => x.v === v)?.t || v)); }) : null,
    hasMedia ? h('div', { class: 'grid2' }, slider(seq ? 'Duração da transição' : 'Emenda suave do loop', bg.xf ?? 1.2, 0, 4, 0.1, (v) => { bg.xf = v; vchanged(); }, (v) => (v < 0.05 ? 'sem' : v.toFixed(1).replace('.', ',') + ' s'))) : null,
    hasMedia ? h('p', { class: 'hint' }, seq ? 'Mistura o fim de uma mídia com o começo da próxima, e a última com a primeira: o loop fecha sem emenda.' : 'Nos vídeos e GIFs, mistura o fim com o começo para o loop fechar sem emenda.') : null,
    h('p', { class: 'hint' }, 'Use só imagens/clipes seus ou de licença livre (CC0). GIFs e clipes são ajustados para fechar o loop.'),
    hasMedia ? select('Enquadramento' + (seq ? ' (mídia escolhida)' : ''), [{ v: 'cover', t: 'Preencher' }, { v: 'contain', t: 'Caber inteiro' }, { v: 'contain-blur', t: 'Caber + fundo desfocado' }], editBg().fit, (v) => { editBg().fit = v; vchanged(); }) : null,
    !bg.mediaId ? h('div', { class: 'row' }, color('Cor A', bg.gradA, (v) => { bg.gradA = v; vchanged(); }), color('Cor B', bg.gradB, (v) => { bg.gradB = v; vchanged(); })) : null,
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => { vid.panel = true; vid.cat = 'editar'; renderVideo(); } }, '✂️ Editar a mídia'),
      h('button', { class: 'btn', type: 'button', onclick: () => { vid.panel = true; vid.cat = 'movimento'; renderVideo(); } }, '🎥 Movimento')),
    h('span', { class: 'wgroup' }, 'Aparência'),
    h('div', { class: 'grid2' },
      slider('Escurecer', bg.darken, 0, 1, 0.01, (v) => { bg.darken = v; vchanged(); }),
      slider('Desfoque', bg.blur, 0, 1, 0.01, (v) => { bg.blur = v; vchanged(); }),
      slider('Intensidade do tom', bg.tintAmt, 0, 1, 0.01, (v) => { bg.tintAmt = v; vchanged(); }),
      color('Tom de cor', bg.tint, (v) => { bg.tint = v; vchanged(); })));
}

// ---------- editar a mídia enviada (enquadramento, cor, vídeo)
/** Troca a mídia do fundo: guarda a edição da anterior e a nova começa do padrão (ou da edição que já tinha). */
function setBgMedia(id) {
  const bg = state.scene.bg;
  if (isSeq()) {
    if (!id) { delete bg.clips; bg.mediaId = null; vid.clip = null; return; }
    const c = selBgClip(); if (!c || c.mediaId === id) return;
    for (const k of MEDIA_EDIT_KEYS) c[k] = BG_DEFAULTS[k];
    c.mediaId = id; return;
  }
  if (bg.mediaId === id) return;
  bg.perMedia ||= {};
  if (bg.mediaId) bg.perMedia[bg.mediaId] = Object.fromEntries(MEDIA_EDIT_KEYS.map((k) => [k, bg[k]]));
  const saved = id && bg.perMedia[id];
  for (const k of MEDIA_EDIT_KEYS) bg[k] = saved && saved[k] !== undefined ? saved[k] : BG_DEFAULTS[k];
  bg.mediaId = id;
}
function bgFill(bg) { for (const k of MEDIA_EDIT_KEYS) if (bg[k] === undefined) bg[k] = BG_DEFAULTS[k]; return bg; }
const startFmt = (v) => (v <= 0 ? 'início' : v.toFixed(1).replace('.', ',') + ' s');
const pct = (v) => Math.round(v * 100) + '%';
const signPct = (v) => (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
function mediaEditCard() {
  const bg = editBg(), base = state.scene.bg, background = editMedia();
  const ch = () => vchanged();
  const kind = background.kind;
  if (kind === 'none') {
    return card('Editar a mídia', h('p', { class: 'hint' }, 'Primeiro escolha uma imagem, GIF ou vídeo seu em Fundo. Depois volte aqui para enquadrar, girar, ajustar a cor e o loop.'),
      h('button', { class: 'btn primary', type: 'button', onclick: () => { vid.panel = true; vid.cat = 'fundo'; renderVideo(); } }, '🖼️ Escolher mídia'));
  }
  const D = background.D || 0;
  const vidSec = kind === 'video' || kind === 'gif' ? [
    h('span', { class: 'wgroup' }, kind === 'video' ? 'Vídeo' : 'GIF'),
    h('div', { class: 'srcgrid' },
      h('button', { type: 'button', class: 'srcopt' + (bg.vloop !== 'pingpong' ? ' on' : ''), onclick: () => { bg.vloop = 'normal'; ch(); renderVideo(); } }, h('b', {}, '🔁 Loop normal'), h('small', {}, 'Volta ao começo com uma emenda suave')),
      h('button', { type: 'button', class: 'srcopt' + (bg.vloop === 'pingpong' ? ' on' : ''), onclick: () => { bg.vloop = 'pingpong'; ch(); renderVideo(); } }, h('b', {}, '🔂 Ida e volta'), h('small', {}, 'Toca para frente e depois de trás para frente, sem corte'))),
    h('div', { class: 'grid2' },
      slider('Velocidade', bg.vspeed, 0.25, 2, 0.05, (v) => { bg.vspeed = v; ch(); }, (v) => v.toFixed(2).replace('.', ',') + '×'),
      slider('Começar em', Math.min(bg.vstart, D), 0, Math.max(0.1, D - 0.3), 0.1, (v) => { bg.vstart = v; ch(); }, startFmt),
      slider('Terminar em', bg.vend > 0 ? Math.min(bg.vend, D) : D, 0.3, Math.max(0.4, D), 0.1, (v) => { bg.vend = v >= D - 0.05 ? 0 : v; ch(); }, (v) => (v >= D - 0.05 ? 'fim' : v.toFixed(1).replace('.', ',') + ' s'))),
    h('p', { class: 'hint' }, `Duração original: ${D.toFixed(1).replace('.', ',')} s. ${background.building ? 'Preparando a prévia…' : 'O loop sempre fecha certinho com o áudio.'}`),
    h('span', { class: 'wgroup' }, '🎢 Rampa de velocidade'),
    chips(RAMPS, bg.vramp || 'nenhuma', (v) => { bg.vramp = v; ch(); renderVideo(); }, 'small'),
    bg.vramp && bg.vramp !== 'nenhuma' ? slider('Força da rampa', bg.vrampAmt ?? 0.6, 0.1, 0.9, 0.01, (v) => { bg.vrampAmt = v; ch(); }) : null,
    kind === 'video' ? h('span', { class: 'wgroup' }, '🫳 Estabilizar (tirar a tremida)') : null,
    kind === 'video' ? toggle(background.stabBusy ? 'Estabilizar (analisando o vídeo…)' : 'Estabilizar o vídeo', !!bg.stab, (v) => { bg.stab = v; ch(); if (v) { background.analyzeStab()?.then(() => renderVideo()); toast('Analisando a tremida do vídeo…'); } renderVideo(); }) : null,
    kind === 'video' && bg.stab ? slider('Quanto estabilizar', bg.stabAmt ?? 0.8, 0.2, 1, 0.01, (v) => { bg.stabAmt = v; ch(); }) : null,
    kind === 'video' && bg.stab ? h('p', { class: 'hint' }, 'A imagem é ampliada um pouco para esconder as bordas que se movem. Funciona melhor com tremidas de mão (câmera andando para o lado não é corrigida).') : null,
    kind === 'video' && !isSeq() ? h('span', { class: 'wgroup' }, '🔊 Som do vídeo') : null,
    kind === 'video' && !isSeq() ? toggle('Usar o som do próprio vídeo no MP4', !!base.vaudio, (v) => { base.vaudio = v; ch(); renderVideo(); }) : null,
    kind === 'video' && !isSeq() && base.vaudio ? slider('Volume do som do vídeo', base.vavol ?? 0.8, 0, 1.5, 0.01, (v) => { base.vavol = v; ch(); }, (v) => Math.round(v * 100) + '%') : null,
    kind === 'video' && !isSeq() && base.vaudio ? h('p', { class: 'hint' }, 'O som do vídeo entra misturado com os sons do Mixer/Editor no arquivo final, seguindo o mesmo loop, corte e velocidade do vídeo. Use só vídeos seus ou CC0.') : null,
  ] : [];
  const seq = isSeq(), cl = seq ? base.clips : null, ci = seq ? cl.indexOf(selBgClip()) : 0;
  return card(seq ? `Editar a mídia ${ci + 1} de ${cl.length}` : 'Editar a mídia',
    bgLayerBox(), ownFxBox(BG_ID),
    seq ? h('div', { class: 'chips' }, cl.map((c, i) => h('button', { type: 'button', class: 'chip small' + (i === ci ? ' on' : ''), onclick: () => { vid.clip = c.id; renderVideo(); } }, `${i + 1}. ${(bgSeq.items.get(c.id)?.name || 'mídia').slice(0, 14)}`))) : null,
    seq ? select('Transição ao entrar nesta mídia', [{ v: 'padrao', t: 'Igual às outras' }, ...TRANSITIONS], cl[ci].tr || 'padrao', (v) => { if (v === 'padrao') delete cl[ci].tr; else cl[ci].tr = v; vchanged(); }) : null,
    seq ? h('div', { class: 'row tstyle' },
      h('button', { type: 'button', class: 'tbtn', disabled: ci === 0, title: 'Mais cedo', onclick: () => { [cl[ci - 1], cl[ci]] = [cl[ci], cl[ci - 1]]; vchanged(); renderVideo(); } }, '◀'),
      h('button', { type: 'button', class: 'tbtn', disabled: ci === cl.length - 1, title: 'Mais tarde', onclick: () => { [cl[ci + 1], cl[ci]] = [cl[ci], cl[ci + 1]]; vchanged(); renderVideo(); } }, '▶'),
      h('button', { type: 'button', class: 'tbtn wide', onclick: async () => { const c = selBgClip(); const n = { ...JSON.parse(JSON.stringify(c)), id: uid7() }; cl.splice(ci + 1, 0, n); vid.clip = n.id; vchanged(); await loadBg(); renderVideo(); } }, '⧉ Duplicar'),
      h('button', { type: 'button', class: 'tbtn wide danger', onclick: async () => { removeClip(selBgClip()); vid.clip = null; vchanged(); await loadBg(); renderVideo(); toast('Mídia tirada da sequência (↶ desfaz)'); } }, '🗑 Tirar da sequência')) : null,
    h('p', { class: 'hint' }, background.name),
    h('span', { class: 'wgroup' }, 'Enquadramento'),
    select('Encaixe na tela', [{ v: 'cover', t: 'Preencher' }, { v: 'contain', t: 'Caber inteiro' }, { v: 'contain-blur', t: 'Caber + fundo desfocado' }], bg.fit, (v) => { bg.fit = v; ch(); }),
    h('div', { class: 'grid2' },
      slider('Tamanho (zoom)', bg.scale, 0.05, 3, 0.01, (v) => { bg.scale = v; ch(); }, pct),
      slider('Mover na horizontal', bg.posX, -1, 1, 0.01, (v) => { bg.posX = v; ch(); }, signPct),
      slider('Mover na vertical', bg.posY, -1, 1, 0.01, (v) => { bg.posY = v; ch(); }, signPct)),
    h('div', { class: 'row wrap' },
      h('span', { class: 'lbl' }, 'Girar'),
      chips([0, 90, 180, 270].map((v) => ({ v, t: v + '°' })), bg.rot, (v) => { bg.rot = v; ch(); renderVideo(); }, 'small'),
      toggle('Espelhar ↔', bg.flipH, (v) => { bg.flipH = v; ch(); }),
      toggle('Virar ↕', bg.flipV, (v) => { bg.flipV = v; ch(); })),
    h('span', { class: 'wgroup' }, 'Cor da mídia'),
    h('div', { class: 'grid2' },
      slider('Brilho', bg.bright, 0.3, 1.8, 0.01, (v) => { bg.bright = v; ch(); }, pct),
      slider('Contraste', bg.contrast, 0.3, 1.8, 0.01, (v) => { bg.contrast = v; ch(); }, pct),
      slider('Saturação', bg.sat, 0, 2, 0.01, (v) => { bg.sat = v; ch(); }, pct),
      slider('Matiz', bg.hue, -180, 180, 1, (v) => { bg.hue = v; ch(); }, (v) => Math.round(v) + '°'),
      slider('Desfoque', base.blur, 0, 1, 0.01, (v) => { base.blur = v; ch(); }),
      slider('Escurecer', base.darken, 0, 1, 0.01, (v) => { base.darken = v; ch(); })),
    ...vidSec,
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => {
      for (const k of ['posX', 'posY', 'scale', 'rot', 'flipH', 'flipV', 'bright', 'contrast', 'sat', 'hue', 'vloop', 'vspeed', 'vstart', 'vend']) bg[k] = BG_DEFAULTS[k];
      ch(); renderVideo();
    } }, '↺ Desfazer edição da mídia')));
}

// ---------- movimento animado do fundo (zoom, mover, tremer...)
function motionCard() {
  const bg = editBg();
  const ch = () => vchanged();
  const L = previewLen() || 60, cyc = Math.max(1, Math.round((L * (bg.mSpeed ?? 1)) / 20));
  return card(isSeq() ? `Movimento da mídia ${state.scene.bg.clips.indexOf(selBgClip()) + 1}` : 'Movimento da imagem ou vídeo',
    isSeq() ? h('div', { class: 'chips' }, state.scene.bg.clips.map((c, i) => h('button', { type: 'button', class: 'chip small' + (c === selBgClip() ? ' on' : ''), onclick: () => { vid.clip = c.id; renderVideo(); } }, `${i + 1}. ${(bgSeq.items.get(c.id)?.name || 'mídia').slice(0, 14)}`))) : null,
    h('p', { class: 'hint' }, 'Funciona com a sua mídia e com o degradê. O movimento se repete um número inteiro de vezes por loop, então o vídeo final fecha sem pulos.'),
    h('div', { class: 'vfxgrid' }, Object.entries(MOTIONS).map(([k, m]) => h('button', { type: 'button', class: 'vfxtile' + ((bg.motion || 'nenhum') === k ? ' on' : ''), onclick: () => { bg.motion = k; ch(); renderVideo(); } },
      h('span', {}, m.icon), h('small', {}, m.name)))),
    bg.motion && bg.motion !== 'nenhum' ? h('div', { class: 'grid2' },
      slider('Intensidade', bg.mAmt, 0, 1, 0.01, (v) => { bg.mAmt = v; ch(); }),
      slider('Velocidade', bg.mSpeed, 0.25, 4, 0.05, (v) => { bg.mSpeed = v; ch(); }, (v) => v.toFixed(2).replace('.', ',') + '×')) : null,
    bg.motion && bg.motion !== 'nenhum' ? h('p', { class: 'hint' }, `${cyc} ${cyc > 1 ? 'ciclos' : 'ciclo'} por loop de ${fmtTime(L)}.`) : null,
    h('span', { class: 'wgroup' }, 'Sempre ligados (podem somar com o movimento acima)'),
    h('div', { class: 'grid2' },
      slider('Câmera na mão (tremor leve)', bg.hand, 0, 1, 0.01, (v) => { bg.hand = v; ch(); }),
      slider('Zoom lento (Ken Burns)', bg.zoom, 0, 1, 0.01, (v) => { bg.zoom = v; ch(); }),
      slider('Pulso com os graves', bg.pulse, 0, 1, 0.01, (v) => { bg.pulse = v; ch(); }),
      slider('Vibração com os graves', bg.shake, 0, 1, 0.01, (v) => { bg.shake = v; ch(); })),
    h('p', { class: 'hint' }, 'Para mexer no vídeo inteiro (inclusive textos e visualizadores), use Efeitos → Câmera.'));
}

function themeName(v) { return { chuva: 'Chuva', calmo: 'Calmo', lofi: 'Lo-fi', classico: 'Clássico', meditacao: 'Meditação', fogo: 'Fogo', noite: 'Noite', romantico: 'Romântico', moksha: 'Moksha (dourado)' }[v] || v; }

// v1.77: a prévia desenha no tamanho em que aparece na tela (× densidade da tela), em vez de sempre 960 px.
// Tela grande/PC: fica nítida; celular: desenha menos pixels e fica mais leve. A pessoa escolhe o modo.
const PVQ = { auto: ['Automática', 1280, 'Nítida e se ajusta ao aparelho'], alta: ['Alta', 1920, 'Sempre no tamanho cheio (pode pesar)'], leve: ['Leve', 640, 'Menos detalhe, mais fluida'] };
vid.pvq = (() => { try { const v = localStorage.getItem('brisa-pvq'); return PVQ[v] ? v : 'auto'; } catch { return 'auto'; } })();
function pvSize() {
  const [aw, ah] = (FORMATS[state.aspect] || FORMATS['16:9']).ar;
  const css = parseFloat(previewCanvas?.style.width || '0'), dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const shown = css ? css * dpr * Math.max(1, ah / aw) : 960;
  const long = Math.round(Math.max(480, Math.min(PVQ[vid.pvq]?.[1] || 1280, shown || 960)) / 16) * 16;
  return aw >= ah ? [long, Math.round(long * ah / aw)] : [Math.round(long * aw / ah), long];
}
function setPreviewAspect() {
  if (!previewCanvas) return;
  const [w, hgt] = pvSize();
  if (previewCanvas.width !== w || previewCanvas.height !== hgt) { previewCanvas.width = w; previewCanvas.height = hgt; pvLastKey = ''; pvDirty(); }
  previewCanvas.dataset.aspect = state.aspect;
}

const EMPTY_FD = { f: 0, bands: new Float32Array(64), peaks: new Float32Array(64), wave: new Float32Array(256), level: 0, bass: 0 };
// v1.73: parada, a prévia só redesenha quando algo muda (toque, ajuste, cursor) e no máximo 2×/s fora isso.
// Antes ela desenhava a cena inteira com efeitos 60×/s mesmo parada, e isso deixava o app todo pesado.
var pvDirtyUntil = 0, pvLastDraw = 0, pvLastKey = "";
function pvDirty(ms = 1200) { pvDirtyUntil = Math.max(pvDirtyUntil, performance.now() + ms); }
Background.onFrame = () => pvDirty(250);
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'input', 'change', 'touchmove']) document.addEventListener(ev, () => pvDirty(), { capture: true, passive: true });
const pvRes = { s: 1, ms: 0, n: 0, c: null };
function pvAdapt(ms, sc) {
  // média dos últimos quadros; desce um degrau se passar de ~28 ms (abaixo de ~30 quadros/s), sobe se sobrar folga
  pvRes.ms = pvRes.n ? pvRes.ms * 0.85 + ms * 0.15 : ms; pvRes.n++;
  if (pvRes.n < 12) return;
  const steps = [1, 0.75, 0.5], i = steps.indexOf(pvRes.s);
  if (pvRes.ms > 28 && i < steps.length - 1) { pvRes.s = steps[i + 1]; pvRes.n = 0; }
  else if (pvRes.ms * (steps[i - 1] / sc) ** 2 < 14 && i > 0) { pvRes.s = steps[i - 1]; pvRes.n = 0; }
}
// mostra quantos quadros por segundo a prévia consegue (só tocando), para a pessoa saber se está leve
const pvFps = { n: 0, t: 0, ms: 0 };
function pvStat(ms, sc) {
  const now = performance.now(); pvFps.n++; pvFps.ms += ms;
  if (now - pvFps.t < 1000) return;
  const el = $('#pvFps'); const q = pvFps.t ? Math.round(pvFps.n * 1000 / (now - pvFps.t)) : 0;
  if (el && q) { el.textContent = `${q} qps` + (sc < 1 ? ` · ${Math.round(sc * 100)}%` : ''); el.title = `Prévia: ${q} quadros por segundo, ${Math.round(pvFps.ms / pvFps.n)} ms por quadro` + (sc < 1 ? `, desenhando em ${Math.round(sc * 100)}% do tamanho para não engasgar (o MP4 sai sempre no tamanho cheio)` : ''); el.hidden = false; el.classList.toggle('slow', q < 20); }
  pvFps.n = 0; pvFps.ms = 0; pvFps.t = now;
}
function drawPreview() {
  requestAnimationFrame(drawPreview);
  const off = currentTab !== 'video' || !previewCanvas || document.hidden;
  const playing0 = !off && previewPlaying();
  if (Background.live !== playing0) Background.live = playing0;
  if (off) { if (drawPreview.on) { drawPreview.on = false; Background.pauseAll(); } return; }
  if (!drawPreview.on) { drawPreview.on = true; pvDirty(); }
  // exportando: a prévia fica parada (o aparelho todo trabalha no arquivo; antes as duas disputavam o processador)
  if (exporting) { if (!drawPreview.exp) { drawPreview.exp = true; Background.pauseAll(); } return; }
  if (drawPreview.exp) { drawPreview.exp = false; pvDirty(); }
  const Lsrc = previewLen() || 30;
  const L = isMont() ? Lsrc : previewAn?.L || Lsrc;
  const playing = playing0;
  const pos = playing ? previewPos() : null;
  if (playing) vid.scrub = null;
  // parado = o cursor (linha rosa) fica onde está e a prévia mostra exatamente aquele ponto, como num editor de vídeo
  else if (vid.scrub == null) vid.scrub = Math.min(drawPreview.t || 0, L - 0.001);
  const t = pos !== null && pos !== undefined ? ((pos % L) + L) % L : Math.min(vid.scrub, L - 0.001);
  cursorUI(t, L);
  const ph = $('#vtPlay'); if (ph) {
    // com zoom, a linha do tempo acompanha o vídeo tocando
    if (playing && (vid.tz || 1) > 1 && !window.__vtPinch) { const sc = ph.parentElement.parentElement, x = ph.offsetLeft, lw = ph.parentElement.firstChild.firstChild.offsetWidth;
      if (x > sc.scrollLeft + sc.clientWidth - 24 || x < sc.scrollLeft + lw) sc.scrollLeft = x - lw - 16; }
  }
  // testando um efeito: a imagem anda sozinha uns segundos (sem som) e depois volta ao ponto do cursor
  let td = t, demo = !playing && vid.demo;
  if (playing && vid.demo) vid.demo = null;
  if (demo) { const el = (performance.now() - demo.start) / 1000, span = Math.max(0.5, Math.min(L, demo.b) - demo.a); if (el * 1000 > demo.dur) { vid.demo = demo = null; } else td = Math.min(L - 0.001, demo.a + (el % span)); }
  const now = performance.now(), key = td.toFixed(4) + '|' + L + '|' + (vid.compare ? 1 : 0) + '|' + state.aspect + '|' + (previewAn ? 1 : 0);
  if (!playing && !demo && key === pvLastKey && now > pvDirtyUntil && now - pvLastDraw < 500) { placeSelBar(); return; }
  pvLastKey = key; pvLastDraw = now;
  const fd = previewAn && Math.abs(previewAn.L - Math.min(Lsrc, PREVIEW_MAX)) < 0.05 ? frameAt(previewAn, td % previewAn.L) : EMPTY_FD;
  if (!exporting) updateOverlayFrames(td, L);
  const scn = vid.compare ? { ...state.scene, fx: [], layers: state.scene.layers.map((l) => (l.fx?.length ? { ...l, fx: [] } : l)) } : state.scene;
  // v1.73: tocando num aparelho que não dá conta, a prévia desenha menor (e amplia) para não engasgar.
  // Parada, desenha sempre no tamanho cheio (é quando a pessoa confere os detalhes). O MP4 não muda.
  const moving = playing || !!demo, sc = moving ? (vid.pvq === 'alta' ? 1 : vid.pvq === 'leve' ? Math.min(pvRes.s, 0.75) : pvRes.s) : 1, PW = previewCanvas.width, PH = previewCanvas.height;
  const t0 = performance.now();
  if (sc < 1) {
    const w = Math.round(PW * sc), hh = Math.round(PH * sc);
    if (!pvRes.c) pvRes.c = document.createElement('canvas');
    if (pvRes.c.width !== w || pvRes.c.height !== hh) { pvRes.c.width = w; pvRes.c.height = hh; }
    drawScene(pvRes.c.getContext('2d', { alpha: false }), w, hh, td, L, fd, scn, bgSource().previewLayers(td, L));
    previewCtx.save(); previewCtx.imageSmoothingEnabled = true; previewCtx.imageSmoothingQuality = 'high'; previewCtx.drawImage(pvRes.c, 0, 0, PW, PH); previewCtx.restore();
  } else drawScene(previewCtx, PW, PH, td, L, fd, scn, bgSource().previewLayers(td, L));
  // v1.84: abertura e final do canal (na prévia, no começo e no fim do loop; no arquivo, só no começo e no fim)
  if (state.scene.canal && !vid.compare) { if (!drawPreview.fonts) { drawPreview.fonts = true; CN.loadCanalFonts().then(() => pvDirty()); } CN.drawBookends(previewCtx, PW, PH, td, L, state.scene); }
  if (moving) { const dt = performance.now() - t0; if (vid.pvq !== 'alta') pvAdapt(dt, sc); pvStat(dt, sc); }
  drawPreview.t = t;
  if (!moving) { const fe = $('#pvFps'); if (fe && !fe.hidden) { fe.hidden = true; pvFps.t = 0; } }
  drawPreviewOverlay(previewCtx);
  placeSelBar();
  if (demo) {
    const c = previewCtx, k = previewCanvas.width / 960, txt = '▶ Prévia: ' + (demo.name || 'efeito');
    c.save(); c.font = `600 ${Math.round(15 * k)}px system-ui, sans-serif`; const w = c.measureText(txt).width + 22 * k;
    c.fillStyle = 'rgba(10,14,28,0.62)'; c.beginPath(); c.roundRect ? c.roundRect(10 * k, 10 * k, w, 28 * k, 14 * k) : c.rect(10 * k, 10 * k, w, 28 * k); c.fill();
    c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(txt, 21 * k, 24 * k); c.restore();
  }
  if (playing !== drawPreview.was) { drawPreview.was = playing; updateVidPlay(); }
}
function previewTime() { return drawPreview.t || 0; }
const PREVIEW_MAX = 600; // a análise da prévia usa no máximo 10 min

/** Carrega as imagens sobrepostas (logo, foto) e os vídeos/GIFs por cima (picture-in-picture). */
const OVERLAY_BGS = new Map(); // id da camada -> { bg: Background, mediaId }
const mediaIcon = (m) => (/^video\//.test(m.type || '') ? '🎞️' : /gif$/.test(m.type || '') ? '🌀' : '🖼️');
// ------------------------------------------------------------------ legendas automáticas (Whisper no aparelho)
const CAP_STYLES = {
  baixo: { t: 'Legenda clássica (embaixo)', o: { font: 'sans', y: 0.86, size: 0.3, color: '#ffffff', box: 0.5, boxColor: '#000000', shadow: 0, anIn: 'fade', anOut: 'nenhuma', anDur: 0.2 } },
  destaque: { t: 'Destaque grande (Reels/Shorts)', o: { font: 'sans', bold: true, upper: true, y: 0.7, size: 0.5, color: '#ffffff', stroke: 0.5, strokeColor: '#000000', shadow: 0.4, anIn: 'pop', anOut: 'nenhuma', anDur: 0.18 } },
  suave: { t: 'Suave (meditação)', o: { font: 'serif', italic: true, y: 0.82, size: 0.32, color: '#fff7e8', shadow: 0.7, anIn: 'fade', anOut: 'fade', anDur: 0.5 } },
};
const CAPTIONS_ON = true;
function captionsBox(sc) {
  if (!CAPTIONS_ON && !globalThis.__capTest) return null;
  const cap = (vid.cap ||= { src: 'arquivo', lang: 'portuguese', model: 'rapido', style: 'baixo', file: null, busy: false, msg: '' });
  const bgVideo = !!state.scene.bg.mediaId;
  if (isMont() ? !cap.touched : cap.src === 'montagem') cap.src = isMont() ? 'montagem' : 'arquivo';
  const sel = (label, opts, v, on) => h('label', { class: 'field' }, h('span', {}, label), h('select', { onchange: (e) => { on(e.target.value); } }, Object.entries(opts).map(([k, t]) => h('option', { value: k, selected: v === k }, t))));
  const fileIn = h('input', { type: 'file', accept: 'audio/*,video/*', onchange: (e) => { cap.file = e.target.files[0] || null; } });
  const msg = h('p', { class: 'hint capmsg' }, cap.msg || '');
  const old = sc.layers.filter((l) => l.cap).length;
  return h('details', { class: 'pgroup pdet capbox', open: vid.capOpen || null, ontoggle: (e) => { vid.capOpen = e.target.open; } },
    h('summary', { class: 'wgroup' }, '🎙️ Legendas automáticas da sua voz'),
    h('p', { class: 'hint' }, 'A IA escuta a fala e cria os textos no tempo certo. Roda no seu aparelho, grátis e sem conta. Na 1ª vez baixa o modelo (precisa de internet); depois funciona mais rápido.'),
    h('div', { class: 'grid2' },
      sel('De onde vem a voz', { arquivo: 'Um arquivo de áudio ou vídeo', ...(isMont() ? { montagem: 'As cenas e a narração da montagem' } : bgVideo ? { fundo: 'O vídeo de fundo' } : {}) }, cap.src, (v) => { cap.src = v; cap.touched = true; renderVideo(); }),
      sel('Idioma da fala', { portuguese: 'Português', english: 'Inglês', spanish: 'Espanhol', auto: 'Detectar sozinho' }, cap.lang, (v) => { cap.lang = v; }),
      sel('Qualidade', { rapido: 'Rápida (~40 MB, boa no celular)', preciso: 'Mais precisa (~80 MB, mais lenta)' }, cap.model, (v) => { cap.model = v; }),
      sel('Estilo da legenda', Object.fromEntries(Object.entries(CAP_STYLES).map(([k, x]) => [k, x.t])), cap.style, (v) => { cap.style = v; })),
    cap.src === 'arquivo' ? h('label', { class: 'field' }, h('span', {}, 'Arquivo com a voz'), fileIn) : null,
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn primary', disabled: cap.busy || null, onclick: () => runCaptions(sc, cap, msg) }, cap.busy ? '⏳ Gerando…' : '✨ Gerar legendas'),
      old ? h('button', { type: 'button', class: 'btn ghost danger', onclick: () => { sc.layers = sc.layers.filter((l) => !l.cap); vchanged(); renderVideo(); toast('Legendas automáticas removidas'); } }, `🗑 Tirar as ${old} legendas`) : null),
    msg);
}
async function runCaptions(sc, cap, msgEl) {
  const say = (t) => { cap.msg = t; const el = document.querySelector('.capmsg'); if (el) el.textContent = t; };
  try {
    const L = previewLen() || engine.loopSamples(state) / SR; let mpcm = null;
    if (cap.src === 'montagem' && isMont()) { say('Juntando a fala das cenas…'); const [l, r] = await montRender(await montParts(), Math.min(L, 1800), 16000); mpcm = l.map((v, i) => (v + r[i]) / 2); }
    let file = mpcm || cap.src === 'fundo' ? await mediaFile(state.scene.bg.mediaId) : cap.file;
    if (!file && !mpcm) { say('Escolha primeiro o arquivo com a voz.'); return; }
    cap.busy = true; renderVideo();
    say('Preparando o áudio…');
    const ai = await import('./video/ai-tools.js');
    const { pcm } = mpcm ? { pcm: mpcm } : await ai.decodeTo16k(file, Math.min(600, Math.max(L, 5)));
    const chunks = await ai.transcribe(pcm, { model: cap.model, lang: cap.lang, onProgress: (e) => {
      if (e.phase === 'baixando') say(`Baixando a IA de voz (só na 1ª vez): ${Math.round(e.p * 100)}%${e.mb ? ' de ' + Math.round(e.mb) + ' MB' : ''}`);
      else say('Ouvindo e escrevendo as legendas… (pode levar uns minutos no celular)');
    } });
    const all = ai.shapeCaptions(chunks), lines = all.filter((c) => c.t0 < L);
    if (!lines.length) { say('Não encontrei fala nesse áudio. Confira o idioma ou tente a qualidade "Mais precisa".'); return; }
    const st = CAP_STYLES[cap.style] || CAP_STYLES.baixo;
    sc.layers = sc.layers.filter((l) => !l.cap);
    for (const c of lines) sc.layers.push({ ...newLayer('texto'), ...JSON.parse(JSON.stringify(st.o)), text: c.text, t0: +c.t0.toFixed(2), t1: +Math.min(L, c.t1).toFixed(2), cap: true });
    vchanged();
    say(`Pronto: ${lines.length} legendas criadas ✓` + (all.length > lines.length ? ` (o vídeo tem ${fmtTime(L)}; ${all.length - lines.length} trecho(s) de fala depois disso ficaram de fora)` : '') + '. Toque numa legenda para corrigir o texto.');
  } catch (e) {
    console.warn(e);
    say('Não consegui gerar as legendas: ' + (e.message || e) + (/fetch|network|Failed/i.test(String(e.message)) ? ' (precisa de internet na 1ª vez)' : ''));
  } finally { cap.busy = false; renderVideo(); }
}

// IA de recorte (MediaPipe) carregada só quando alguma imagem usa "remover fundo"
RMBG.want = () => {
  if (RMBG.loading) return;
  RMBG.loading = import('./video/ai-tools.js').then((m) => m.loadSegmenter()).then((seg) => { RMBG.seg = seg; toast('IA de recorte pronta ✓'); })
    .catch((e) => { RMBG.loading = null; toast('Não consegui carregar a IA de recorte: ' + (e.message || e)); });
  toast('Carregando a IA que remove o fundo (só na 1ª vez)…');
};
async function ensureRmbg() {
  if (!state.scene.layers.some((l) => l.type === 'imagem' && l.rmbg) || RMBG.seg) return;
  RMBG.want(); await RMBG.loading;
}
async function loadOverlays() {
  loadLuts();
  await loadFonts(FONTS.filter((f) => state.scene.layers.some((l) => l.type === 'texto' && l.font === f.v))); // v2.0: a letra precisa estar aberta antes de desenhar
  const layers = state.scene.layers.filter((l) => l.type === 'imagem' && l.mediaId);
  let changed = false;
  const live = new Set();
  for (const l of layers) {
    const id = l.mediaId;
    const cur = OVERLAY_BGS.get(l.id);
    if (cur && cur.mediaId === id) { live.add(l.id); continue; }
    if (!cur && OVERLAY_IMAGES.get(id)) continue;
    let it = null; try { it = await getMedia(id); } catch {}
    if (!it) continue;
    const anim = /^video\//.test(it.type || '') || /gif$/i.test(it.type || '');
    if (anim) {
      cur?.bg.dispose();
      const bg = new Background(); bg.forceCache = true;
      const lid = l.id;
      Object.defineProperty(bg, 'opts', { configurable: true, get: () => { const l = state.scene.layers.find((x) => x.id === lid) || {}; return { ...l, xf: l.loopXf ?? 1 }; } });
      OVERLAY_BGS.set(lid, { bg, mediaId: id }); live.add(lid);
      try { await bg.load(await mediaFile(id)); changed = true; } catch (e) { console.warn('vídeo por cima', e); }
      if (bg.kind === 'image') { OVERLAY_IMAGES.set(id, bg.img); bg.img = null; bg.dispose(); OVERLAY_BGS.delete(lid); live.delete(lid); }
      continue;
    }
    if (OVERLAY_IMAGES.has(id)) continue;
    OVERLAY_IMAGES.set(id, null);
    try { const f = await mediaFile(id); if (f) { OVERLAY_IMAGES.set(id, await createImageBitmap(f)); changed = true; } } catch (e) { console.warn('imagem sobreposta', e); OVERLAY_IMAGES.delete(id); }
  }
  // v1.71: imagens que vão dentro de textos e formas
  for (const l of state.scene.layers) {
    const id = (l.type === 'texto' || l.type === 'forma') && l.fillImg; if (!id || OVERLAY_IMAGES.get(id)) continue;
    try { const f = await mediaFile(id); if (f) { OVERLAY_IMAGES.set(id, await createImageBitmap(f)); changed = true; } } catch (e) { console.warn('imagem dentro do texto', e); }
  }
  for (const [lid, e] of OVERLAY_BGS) if (!live.has(lid)) { e.bg.dispose(); OVERLAY_BGS.delete(lid); OVERLAY_FRAMES.delete(lid); }
  for (const [id, b] of OVERLAY_IMAGES) if (!b) OVERLAY_IMAGES.delete(id);
  return changed;
}
/** Quadro atual de cada vídeo/GIF por cima, no tempo t do loop (dentro do tempo da camada). */
function overlayLocal(l, t, L) { const [a, b] = elSpan(l, L); const len = Math.max(0.2, b - a); return { u: Math.max(0, Math.min(len - 0.001, t - a)), len }; }
// v1.75: no fim de cada volta do vídeo/GIF por cima, o fim e o começo aparecem misturados (o fim some aos
// poucos), como já acontecia no fundo. Antes só um dos dois era mostrado e a imagem "pulava" ao reiniciar.
const OVERLAY_MIX = new Map();
function overlayImg(lid, ls) {
  ls = ls.filter((x) => x?.img);
  if (!ls.length) return null;
  if (ls.length === 1 || ls[ls.length - 1].a >= 0.999) return ls[ls.length - 1].img;
  const top = ls[ls.length - 1].img, w = top.videoWidth || top.width, hh = top.videoHeight || top.height;
  if (!w || !hh) return top;
  let c = OVERLAY_MIX.get(lid);
  if (!c) { c = document.createElement('canvas'); OVERLAY_MIX.set(lid, c); }
  if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
  const g = c.getContext('2d'); g.clearRect(0, 0, w, hh);
  for (const x of ls) { g.globalAlpha = Math.max(0, Math.min(1, x.a)); g.drawImage(x.img, 0, 0, w, hh); }
  g.globalAlpha = 1;
  return c;
}
function updateOverlayFrames(t, L) {
  for (const [lid, e] of OVERLAY_BGS) {
    const l = state.scene.layers.find((x) => x.id === lid); if (!l) continue;
    const { u, len } = overlayLocal(l, t, L);
    const img = overlayImg(lid, e.bg.previewLayers(u, len));
    if (img) OVERLAY_FRAMES.set(lid, img); else OVERLAY_FRAMES.delete(lid);
  }
}
/** Para exportar: lê os quadros dos vídeos por cima junto com os quadros do vídeo final. */
function overlayReaders(MB, L, times, size, layers = state.scene.layers, bgs = OVERLAY_BGS) { return overlayReadersOf(MB, L, times, size, layers, bgs); }
async function overlayReadersOf(MB, L, times, size, layers, bgs) {
  const rs = [];
  const sz = { w: Math.round(size.w * 0.7), h: Math.round(size.h * 0.7), soft: size.soft };
  for (const [lid, e] of bgs) {
    const l = layers.find((x) => x.id === lid); if (!l || e.bg.kind === 'none') continue;
    const len = overlayLocal(l, 0, L).len;
    rs.push({ lid, r: await e.bg.exportReader(MB, len, times.map((t) => overlayLocal(l, t, L).u), sz) });
  }
  return {
    get chunk() { return Math.max(0, ...rs.map(({ r }) => r.chunk || 0)); },
    // entrega todos juntos no fim: nada da tela consegue trocar um quadro entre a leitura e o desenho
    next: async (i) => { const got = []; for (const { lid, r } of rs) got.push([lid, await r.next(i)]); for (const [lid, ls] of got) { const img = overlayImg('exp:' + lid, ls); if (img) OVERLAY_FRAMES.set(lid, img); } },
    close() { for (const { r } of rs) r.close(); OVERLAY_FRAMES.clear(); for (const k of [...OVERLAY_MIX.keys()]) if (k.startsWith('exp:')) OVERLAY_MIX.delete(k); },
  };
}
/**
 * v2.3.1: retrato da cena para a exportação, com as mídias abertas só para ela. Antes a exportação lia o projeto
 * aberto na tela: mexer no vídeo, desfazer ou trocar o fundo durante a exportação a derrubava ou estragava o arquivo.
 */
async function exportScene() {
  const scene = JSON.parse(JSON.stringify(state.scene)), files = new Map(), ov = new Map();
  const file = (id) => { if (!files.has(id)) files.set(id, mediaFile(id)); return files.get(id); };
  const lost = (n) => new Error(`não consegui abrir a mídia "${n || 'sem nome'}" deste projeto neste aparelho. Importe o arquivo de novo ou troque a mídia.`);
  let bg;
  if (isSeq()) {
    bg = new Montage(); await bg.sync(scene.bg.clips, file, () => scene.bg);
    for (const c of scene.bg.clips) { const it = bg.items.get(c.id), was = bgSeq.items.get(c.id); if (c.mediaId && (!it || it.kind === 'none') && was && was.kind !== 'none') throw lost(c.name || was.name); if (it && was?.stab) it.stab = was.stab; }
  } else {
    bg = new Background(); Object.defineProperty(bg, 'opts', { get: () => scene.bg });
    if (scene.bg.mediaId && background.kind !== 'none') { const f = await file(scene.bg.mediaId); if (!f) throw lost(background.name); await bg.load(f); bg.stab = background.stab; }
  }
  bg.forExport();
  for (const [lid, e] of OVERLAY_BGS) {
    const l = scene.layers.find((x) => x.id === lid); if (!l || e.bg.kind === 'none') continue;
    const f = await file(e.mediaId); if (!f) throw lost(l.name);
    const b = new Background(); Object.defineProperty(b, 'opts', { get: () => ({ ...l, xf: l.loopXf ?? 1 }) }); await b.load(f); b.stab = e.bg.stab; b.forExport(); ov.set(lid, { bg: b });
  }
  return { scene, background: bg, overlays: (MB, L, times, size) => overlayReaders(MB, L, times, size, scene.layers, ov), dispose() { bg.dispose(); for (const e of ov.values()) e.bg.dispose(); } };
}
/** Imagem/vídeo importado: deste aparelho ou, se ainda não chegou, da conta sincronizada. */
async function getMedia(id) {
  return (await db.get('media', id)) || ((await fetchMissingMedia('media', id)) ? db.get('media', id) : null);
}
async function mediaFile(id) {
  const it = await getMedia(id); if (!it) return null;
  return it.blob instanceof File ? it.blob : new File([it.blob], it.name, { type: it.type });
}
async function loadBg() {
  if (isSeq()) {
    background.dispose();
    await bgSeq.sync(state.scene.bg.clips, mediaFile, () => state.scene.bg);
    if (isMont()) { if (bgSeq.missing?.length) toast('Estas mídias ainda não estão neste aparelho: ' + [...new Set(bgSeq.missing)].slice(0, 3).join(', '), 7000); pvDirty(); montSound(); }
    return;
  }
  bgSeq.dispose();
  const id = state.scene.bg.mediaId;
  if (!id) { background.dispose(); return; }
  try {
    const it = await getMedia(id);
    if (!it) { // com a sincronização ligada, o arquivo pode estar chegando: não apaga a referência
      if (!sync.on) state.scene.bg.mediaId = null; else toast('A mídia de fundo deste projeto ainda não chegou neste aparelho.', 8000);
      background.dispose(); return;
    }
    const f = it.blob instanceof File ? it.blob : new File([it.blob], it.name, { type: it.type });
    await background.load(f);
  } catch (e) { console.error(e); toast('Não consegui abrir a mídia: ' + e.message); background.dispose(); }
}

// ------------------------------------------------------------------ EDITOR (linha do tempo)
const timeline = new Timeline(engine);
// v2.1: mesa de mixagem, metrônomo, trecho, marcadores, gravação por cima, velocidade/tom, faixas separadas (editor-pro.js)
const pro = setupPro({ h, seg, slider, select, toggle, engine, timeline, db, toast, modal: (...a) => modal(...a), popMenu: (...a) => popMenu(...a), askName: (...a) => askName(...a),
  tl: () => tlState(), save: () => save(), changed: () => tlChanged(), render: () => { if (currentTab === 'editor') renderEditor(); }, view: (c) => updateClipView(c), replaySoon: (d) => replaySoon(d),
  play: (from, o) => tlPlay(from, o), stop: () => tlStop(), playhead: () => playhead, setPlayhead: (t) => { playhead = Math.max(0, t); if (currentTab === 'editor') renderEditor(); },
  selClips: () => (multiOn() ? selClips() : selClip() ? [selClip()] : []), selTrack: () => selTrackId, pick: (ids) => { clearMulti(); if (ids.length === 1) selClipId = ids[0]; else { selClipId = null; for (const i of ids) msel.add(i); } },
  busy: (v) => setBusy(v), fmtTime, cleanFx, KEYS, trackColor: (t, x) => trackColor(t, x), download: (b, n) => download(b, n), projName: () => safeName(curMeta()?.name || 'musica'),
  debounce: (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; } });
// Áudio importado em outro aparelho que ainda não chegou neste: busca na conta; se não der, toca o resto e avisa.
setMissingAudioFetcher((id) => fetchMissingMedia('audio', id));
const missingNow = new Set();
let missingT = null;
function onMissingAudio(c) {
  missingNow.add(c.name || 'áudio importado');
  clearTimeout(missingT);
  missingT = setTimeout(() => toast(missingAudioMsg(), 12000), 300);
}
function missingAudioMsg() {
  const names = [...missingNow].map((n) => `"${n}"`).join(', ');
  const why = !sync.on ? 'Ligue a sincronização (Meus projetos → ☁️) neste aparelho e no outro.'
    : !sync.withMedia ? 'Ligue "Levar também imagens e áudios importados" na sincronização do outro aparelho.'
    : `Abra o Brisa Lab (versão nova) no aparelho onde você importou, com internet, para ele enviar o arquivo (até ${MEDIA_MAX / 1048576} MB). Depois toque de novo aqui.`;
  return `⚠️ Tocando sem ${names}: ${missingNow.size > 1 ? 'esses áudios ainda não chegaram' : 'esse áudio ainda não chegou'} neste aparelho. ${why}`;
}
let tlMiss = 0;
timeline.onMissing = (c) => { tlMiss++; onMissingAudio(c); };
let selClipId = null, selTrackId = null, playhead = 0;

function tlState() {
  if (!state.timeline) state.timeline = emptyTimeline();
  const tl = state.timeline;
  if (tl.key === undefined) tl.key = 0;
  if (!tl.bpm) tl.bpm = 70;
  return tl;
}

/** PC: o Editor ocupa exatamente a altura livre da janela. */
function fitEditor() {
  const root = $('#tab-editor'); if (!root || currentTab !== 'editor') return;
  root.style.setProperty('--edh', Math.max(460, innerHeight - (root.getBoundingClientRect().top + scrollY) - 14) + 'px');
}
addEventListener('resize', fitEditor);
// tocar num bloco ou no nome de uma faixa abre os ajustes dele no painel ao lado (adicionar um som não troca de painel)
$('#tab-editor').addEventListener('click', (e) => {
  if (!e.target.closest('.clip, .trackhead') || e.target.closest('.ms, .tmore, .tcolor, .thandle, input, .cfxbtn')) return;
  if (ed.pane === 'ajustar') return;
  ed.pane = 'ajustar';
  setTimeout(() => { if (currentTab === 'editor' && $('.edpan')?.dataset.pane !== 'ajustar') renderEditor(); }, 0);
}, true);

function setBusy(on) { $('#busy').classList.toggle('show', on || engine.busy > 0); }

async function tlPlay(from = playhead, { rec = false } = {}) {
  const tl = tlState(), range = pro.range(tl);
  if (range && !rec && (from < range.a - 0.01 || from >= range.b - 0.05)) from = range.a;
  if (!tl.clips.length) { toast('Adicione sons ou músicas na linha do tempo primeiro.'); return; }
  if (engine.playing || engine.starting) engine.stop(0.3);
  stopPreviews();
  const btn = $('#tlPlay'); btn?.classList.add('loading');
  setBusy(true);
  try {
    const loop = () => !rec && ((tl.loopAll && currentTab === 'editor') || currentTab === 'video');
    // v1.82: a repetição emenda sozinha na hora exata; aqui só chega o fim de verdade
    await timeline.play(tl, Math.min(from, Math.max(0, totalLen(tl) - 0.1)), () => {
      if (loop()) tlPlay(0); else { playhead = 0; updateTlButtons(); updateVidPlay(); }
    }, { loop, range: currentTab === 'video' ? null : range });
    if (timeline.playing && timeline.late) toast(timeline.late > 1 ? `${timeline.late} blocos novos entram suavemente assim que ficarem prontos.` : 'Um bloco novo entra suavemente assim que ficar pronto (só na primeira vez).', 4000);
  } catch (e) { console.error(e); toast('Erro ao tocar: ' + e.message); }
  setBusy(false); btn?.classList.remove('loading');
  updateTlButtons();
}
function tlStop() { if (timeline.playing) playhead = timeline.position() ?? playhead; timeline.stop(); updateTlButtons(); }
function updateTlButtons() {
  updatePlayer();
  const b = $('#tlPlay'); if (!b) return;
  b.querySelector('.ti').replaceChildren(toolIcon(timeline.playing ? '⏸' : '▶'));
  b.querySelector('small').textContent = timeline.playing ? 'Pausar' : 'Tocar';
  b.classList.toggle('on', timeline.playing);
}

function tlChanged(rerender = true) {
  save();
  if (rerender) renderEditor();
}

function renderEditor() {
  const root = $('#tab-editor'); if (!root) return;
  const tl = tlState();
  const scrollX = $('.tlscroll', root)?.scrollLeft || 0;
  const listY = $('.blist', root)?.scrollTop || 0, panelY = $('.edpan', root)?.scrollTop || 0, wasPane = $('.edpan', root)?.dataset.pane;
  const laneY = $('.tlscroll', root)?.scrollTop || 0;
  // redesenhar esvazia a tela por um instante e o navegador volta a página ao topo: guarda a rolagem
  const pageY = currentTab === 'editor' ? scrollY : 0;
  root.style.minHeight = root.offsetHeight + 'px';
  root.innerHTML = '';
  if (!selTrackId || !tl.tracks.find((t) => t.id === selTrackId)) selTrackId = tl.tracks[0]?.id;
  if (selClipId && !tl.clips.find((x) => x.id === selClipId)) selClipId = null;
  syncMulti();
  // v1.99: no PC o Editor cabe na tela (cada área rola por dentro). Um painel só ao lado da linha do tempo:
  // "Sons" para adicionar, "Ajustar" para o bloco ou a faixa escolhida.
  const top = h('div', { class: 'sttop' }, projectBar(tl), tl.clips.length ? null : startCard(tl), timelineCard(tl, scrollX, laneY));
  const c = tl.clips.find((x) => x.id === selClipId);
  if (timeline.bypassFx && timeline.bypassClip !== selClipId) endBypass();
  document.body.classList.toggle('clipsel', !!c || multiOn());
  // bloco escolhido na linha do tempo → painel "Ajustar"; som recém-adicionado → continua em "Adicionar sons"
  const selKey = multiOn() ? 'multi' : selClipId;
  if (selKey !== ed.selWas) { if (selKey && !ed.keepPane) ed.pane = 'ajustar'; ed.selWas = selKey; }
  ed.keepPane = false;
  if (!tl.tracks.length) ed.pane = 'sons'; // sem faixa não há o que ajustar
  const pane = ed.pane === 'ajustar' ? 'ajustar' : 'sons';
  const adjName = multiOn() ? 'Ajustar marcados' : c ? 'Ajustar bloco' : 'Ajustar faixa';
  const insp = pane === 'ajustar' ? h('div', { class: 'stinsp' }, multiOn() ? multiCard() : c ? inspector(c) : selTrackId ? trackCard(tl) : null) : null;
  const pan = h('div', { class: 'edpan', 'data-pane': pane },
    seg([{ v: 'sons', t: 'Adicionar sons' }, { v: 'ajustar', t: adjName }], pane, (v) => { ed.pane = v; renderEditor(); }, { label: 'Painel do Editor' }),
    insp || browserPanel(tl));
  root.append(projStrip() || '', h('div', { class: 'studio' }, top, pan));
  root.style.minHeight = '';
  if (pageY && Math.abs(scrollY - pageY) > 2) window.scrollTo(0, pageY);
  requestAnimationFrame(() => { const l = $('.blist', root); if (l) l.scrollTop = listY; const bp = $('.edpan', root); if (bp && bp.dataset.pane === wasPane) bp.scrollTop = panelY; });
  updateTlButtons();
  pro.refresh();
  fitEditor();
  queueWaves(tl);
  initTimelineGestures();
}

// ---------- barra de ferramentas (agrupada por função, como num estúdio)
const TOOL_ICONS = {'🔂': '<path d="M4 7v10M20 7v10M8 12h8"/><path d="m13 9 3 3-3 3M11 9l-3 3 3 3"/>', '⚑': '<path d="M6 21V4"/><path d="M6 5h11l-2.500 3.500L17 12H6"/>', '⏺': '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>', '🎚': '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="3.5" y="13" width="5" height="3" rx="1" fill="currentColor"/><rect x="9.5" y="7" width="5" height="3" rx="1" fill="currentColor"/><rect x="15.5" y="11" width="5" height="3" rx="1" fill="currentColor"/>', '⏮': '<path d="M6 5v14"/><path d="M19 6 9 12l10 6z"/>', '▶': '<path d="M7 5v14l12-7z" fill="currentColor" stroke="none"/>', '⏸': '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>', '🔁': '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>', '↶': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', '↷': '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>', '✂': '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>', '🧲': '<path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 7h4M14 7h4"/>', '〰': '<path d="M3 15c3 0 3-6 6-6s3 6 6 6 3-6 6-6"/>', '🎛': '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>', '🎧': '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>', '⧉': '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>', '🗑': '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>', '✕': '<path d="M6 6l12 12M18 6 6 18"/>', '🔇': '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>', '🔈': '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>', '☑': '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.5 3 3 5.5-6.5"/>', '⇅': '<path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4"/>', '◐': '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0 1 12 3.5z" fill="currentColor" stroke="none"/>', '✥': '<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>', '✓': '<path d="m5 12.5 4.5 4.5L19 7.5"/>', '▣': '<rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3 2.5"/><rect x="7" y="7" width="6" height="5" rx="1.2"/><rect x="11" y="12" width="6" height="5" rx="1.2"/>', '🗣': '<circle cx="9" cy="9" r="4"/><path d="M2.5 20.5a6.5 6.5 0 0 1 13 0"/><path d="M17 7.5a4 4 0 0 1 0 5M19.5 5a7.5 7.5 0 0 1 0 10"/>', '⊟': '<rect x="3" y="7" width="8" height="10" rx="2"/><rect x="13" y="7" width="8" height="10" rx="2"/><path d="M12 3v3M12 18v3"/>'};
function toolIcon(icon) { const d = TOOL_ICONS[icon]; if (!d) return icon; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.9'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = d; return s; }
function tool(icon, label, onclick, opt = {}) {
  return h('button', { type: 'button', class: 'tool' + (opt.on ? ' on' : '') + (opt.cls ? ' ' + opt.cls : ''), id: opt.id, disabled: !!opt.disabled,
    title: opt.title || label, 'aria-label': opt.title || label, 'aria-pressed': opt.toggle ? String(!!opt.on) : null, onclick },
  h('span', { class: 'ti', 'aria-hidden': 'true' }, toolIcon(icon)), h('small', {}, label));
}
function tgroup(label, ...kids) {
  return h('div', { class: 'tgroup', role: 'group', 'aria-label': label }, h('span', { class: 'tglabel' }, label), h('div', { class: 'tgbody' }, ...kids));
}

function selClip() { return tlState().clips.find((x) => x.id === selClipId) || null; }

function splitAtPlayhead() {
  const tl = tlState(), c = selClip();
  const t = timeline.playing ? timeline.position() ?? playhead : playhead;
  // sem bloco selecionado: corta o bloco da faixa selecionada que está sob o cursor
  const target = c && t > c.start && t < clipEnd(c) ? c : tl.clips.find((x) => x.track === selTrackId && t > x.start && t < clipEnd(x));
  if (!target) { toast('Coloque o cursor (linha rosa) sobre um bloco para cortar.'); return; }
  const right = splitClip(target, t);
  if (!right) { toast('O cursor está muito perto da borda do bloco.'); return; }
  tl.clips.push(right); selClipId = right.id; selTrackId = right.track;
  tlChanged(); toast('Bloco dividido em dois ✂');
}
function duplicateClip(c) {
  const tl = tlState();
  const d = JSON.parse(JSON.stringify(c)); d.id = newId(); d.start = clipEnd(c); delete d.grp; if (d.kind === 'som') d.seed = Math.floor(Math.random() * 1e6);
  tl.clips.push(d); selClipId = d.id; tlChanged(); toast('Bloco duplicado ⧉');
}
function deleteClip(c) {
  const tl = tlState();
  tl.clips = tl.clips.filter((x) => x !== c); selClipId = null; tlChanged(); toast('Bloco apagado (Ctrl+Z desfaz)');
}
// ---------- v1.47: vários blocos de uma vez (marcar, apagar, mudar de faixa, lado, volume, mover)
// msel guarda os blocos marcados. Com 2 ou mais (ou no modo "Selecionar vários" do celular)
// a barra de baixo vira a barra de ações em lote e o painel da direita mostra os ajustes em grupo.
const msel = new Set();
let selMode = false;
const multiOn = () => selMode || msel.size > 1;
function selClips() { return tlState().clips.filter((x) => msel.has(x.id)); }
function clearMulti() { msel.clear(); selMode = false; }
function syncMulti() {
  const tl = tlState();
  for (const id of [...msel]) if (!tl.clips.some((x) => x.id === id)) msel.delete(id);
  // alguém escolheu um bloco por fora (ex.: "Abrir no Editor" no Vídeo): volta à seleção simples
  if (selClipId && msel.size && !msel.has(selClipId)) clearMulti();
  if (!selMode && msel.size === 1) { selClipId = [...msel][0]; msel.clear(); }
  if (multiOn()) selClipId = null;
}
// marca/desmarca um bloco (Ctrl/Shift + clique no PC, toque no modo "vários" no celular)
function toggleMsel(c) {
  if (!msel.size && selClipId && selClipId !== c.id) msel.add(selClipId);
  const g = grpOf(c).length ? grpOf(c) : [c];
  if (msel.has(c.id)) for (const x of g) msel.delete(x.id); else for (const x of g) msel.add(x.id);
  selTrackId = c.track; clipTapAt = Date.now();
  if (!selMode && msel.size === 1) { selClipId = [...msel][0]; msel.clear(); } else selClipId = null;
  renderEditor();
}
function startSelMode(c = null) {
  selMode = true; msel.clear();
  if (c || selClip()) msel.add((c || selClip()).id);
  selClipId = null; renderEditor();
  toast('Toque nos blocos para marcar ou desmarcar. Segure um marcado para mover todos juntos.');
}
function selectAllClips(only = null) {
  const tl = tlState(), list = only ? tl.clips.filter((x) => x.track === only) : tl.clips;
  if (!list.length) return;
  msel.clear(); for (const x of list) msel.add(x.id);
  if (msel.size === 1 && !selMode) { selClipId = list[0].id; msel.clear(); } else selClipId = null;
  renderEditor();
}
// na faixa: Ctrl/Shift + clique no nome (ou toque no modo "vários") marca/desmarca todos os blocos dela
function toggleTrackSel(tr) {
  const tl = tlState(), list = tl.clips.filter((x) => x.track === tr.id);
  if (!list.length) { toast('Essa faixa ainda não tem blocos.'); return; }
  if (!msel.size && selClipId) msel.add(selClipId);
  const all = list.every((x) => msel.has(x.id));
  for (const x of list) all ? msel.delete(x.id) : msel.add(x.id);
  selTrackId = tr.id;
  if (!selMode && msel.size === 1) { selClipId = [...msel][0]; msel.clear(); } else selClipId = null;
  renderEditor();
}
const nBlocos = (n) => n + (n === 1 ? ' bloco' : ' blocos');
function batchDone(msg, re = true) {
  save(); if (re) renderEditor(); else for (const x of selClips()) updateClipView(x);
  replaySoon(re ? 200 : 600); if (msg) toast(msg);
}
function batchDelete() {
  const list = selClips(); if (!list.length) return;
  const tl = tlState(); tl.clips = tl.clips.filter((x) => !msel.has(x.id));
  clearMulti(); selClipId = null; tlChanged(); replaySoon(200);
  toast(nBlocos(list.length) + ' apagado' + (list.length === 1 ? '' : 's') + ' (↶ desfaz)');
}
function batchDuplicate() {
  const list = selClips(); if (!list.length) return;
  const tl = tlState();
  const a = Math.min(...list.map((x) => x.start)), b = Math.max(...list.map(clipEnd));
  msel.clear();
  const gmap = {};
  for (const c of list) {
    const d = JSON.parse(JSON.stringify(c)); d.id = newId(); d.start = c.start + (b - a);
    // cópia de um grupo vira um grupo novo (mover a cópia não arrasta o original)
    if (d.grp) d.grp = gmap[d.grp] ||= 'g' + newId();
    if (d.kind === 'som') d.seed = Math.floor(Math.random() * 1e6);
    tl.clips.push(d); msel.add(d.id);
  }
  selClipId = null; tlChanged(); replaySoon(200);
  toast('Cópias coladas logo depois (' + nBlocos(list.length) + '). Elas já estão marcadas.');
}
function batchMute() {
  const list = selClips(); if (!list.length) return;
  const all = list.every((x) => x.mute);
  for (const x of list) x.mute = !all;
  batchDone(all ? 'Som ativado em ' + nBlocos(list.length) : nBlocos(list.length) + ' em silêncio');
}
function batchShift(dt, dTrack = 0) {
  const list = selClips(); if (!list.length) return;
  const tl = tlState();
  const minS = Math.min(...list.map((x) => x.start));
  dt = Math.max(-minS, dt);
  const idx = list.map((x) => tl.tracks.findIndex((t) => t.id === x.track));
  dTrack = Math.max(-Math.min(...idx), Math.min(tl.tracks.length - 1 - Math.max(...idx), dTrack));
  list.forEach((x, i) => { x.start = Math.round((x.start + dt) * 1000) / 1000; x.track = tl.tracks[idx[i] + dTrack].id; });
  batchDone(null);
}
function batchToTrack(id) {
  const list = selClips(); if (!list.length) return;
  const tl = tlState();
  if (id === 'new') { const tr = { id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false }; tl.tracks.push(tr); id = tr.id; }
  for (const x of list) x.track = id;
  selTrackId = id;
  batchDone(nBlocos(list.length) + ' agora na faixa ' + (tl.tracks.find((t) => t.id === id)?.name || ''));
}
const setPan = (x, v) => { x.fx = cleanFx({ ...(x.fx || {}), pan: Math.abs(v) < 0.02 ? 0 : v }) || null; };
const avg = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);

// partes dos ajustes em grupo (usadas no painel da direita e nas janelinhas do celular)
function batchParts(redraw) {
  const tl = tlState(), list = selClips(), bar = barSec(tl);
  const live = () => batchDone(null, false);
  const panNow = avg(list.map((x) => x.fx?.pan || 0));
  return {
    track: () => h('div', { class: 'bsec' }, h('span', { class: 'lbl' }, 'Mudar de faixa (canal)'),
      h('div', { class: 'btracks' }, tl.tracks.map((t) => h('button', { type: 'button', class: 'chip btrack' + (list.length && list.every((x) => x.track === t.id) ? ' on' : ''), style: `--tc:${trackColor(tl, t)}`,
        onclick: () => { batchToTrack(t.id); redraw?.(); } }, h('i', { class: 'dot' }), t.name)),
      h('button', { type: 'button', class: 'chip', onclick: () => { batchToTrack('new'); redraw?.(); } }, '＋ Faixa nova'))),
    pan: () => h('div', { class: 'bsec' }, h('span', { class: 'lbl' }, 'Lado do som (esquerda ↔ direita)'),
      chips([{ v: -1, t: '◀ Esquerda' }, { v: -0.5, t: 'Mais à esquerda' }, { v: 0, t: 'Centro' }, { v: 0.5, t: 'Mais à direita' }, { v: 1, t: 'Direita ▶' }],
        list.every((x) => Math.abs((x.fx?.pan || 0) - panNow) < 0.01) ? Math.round(panNow * 2) / 2 : null,
        (v) => { for (const x of list) setPan(x, v); batchDone('Lado ajustado em ' + nBlocos(list.length), false); redraw?.(); }, 'small'),
      slider('Todos no mesmo lado', panNow, -1, 1, 0.01, (v) => { for (const x of list) setPan(x, v); live(); }, panFmt),
      list.length > 1 ? h('button', { type: 'button', class: 'chip', title: 'Espalha os blocos da esquerda para a direita, na ordem da linha do tempo',
        onclick: () => { const s = [...list].sort((a, b) => a.start - b.start || tl.tracks.findIndex((t) => t.id === a.track) - tl.tracks.findIndex((t) => t.id === b.track)); s.forEach((x, i) => setPan(x, -0.7 + (1.4 * i) / (s.length - 1))); batchDone('Blocos espalhados de um lado ao outro', false); redraw?.(); } }, '↔ Espalhar pelos lados') : null),
    vol: () => h('div', { class: 'bsec' }, h('span', { class: 'lbl' }, 'Volume'),
      h('div', { class: 'chips small' },
        h('button', { type: 'button', class: 'chip', onclick: () => { for (const x of list) x.vol = Math.max(0, x.vol * 0.708); batchDone('Mais baixo (−3 dB) em ' + nBlocos(list.length), false); redraw?.(); } }, '🔉 Mais baixo'),
        h('button', { type: 'button', class: 'chip', onclick: () => { for (const x of list) x.vol = Math.min(1.5, x.vol * 1.413); batchDone('Mais alto (+3 dB) em ' + nBlocos(list.length), false); redraw?.(); } }, '🔊 Mais alto')),
      slider('Todos com o mesmo volume', avg(list.map((x) => x.vol)), 0, 1.5, 0.01, (v) => { for (const x of list) x.vol = v; live(); }, volFmt),
      slider('Entrada suave (fade in)', avg(list.map((x) => x.fadeIn || 0)), 0, 30, 0.1, (v) => { for (const x of list) x.fadeIn = Math.max(0, Math.min(v, clipDur(x) - (x.fadeOut || 0))); live(); }, secFmt),
      slider('Saída suave (fade out)', avg(list.map((x) => x.fadeOut || 0)), 0, 30, 0.1, (v) => { for (const x of list) x.fadeOut = Math.max(0, Math.min(v, clipDur(x) - (x.fadeIn || 0))); live(); }, secFmt)),
    move: () => h('div', { class: 'bsec' }, h('span', { class: 'lbl' }, 'Mover juntos'),
      h('div', { class: 'bmove' },
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(-bar); redraw?.(); } }, '⟨ 1 compasso'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(bar); redraw?.(); } }, '1 compasso ⟩'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(-0.1); redraw?.(); } }, '⟨ 0,1 s'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(0.1); redraw?.(); } }, '0,1 s ⟩'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(-1); redraw?.(); } }, '⟨ 1 s'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(1); redraw?.(); } }, '1 s ⟩'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(0, -1); redraw?.(); } }, '▲ Faixa de cima'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(0, 1); redraw?.(); } }, '▼ Faixa de baixo'),
        h('button', { type: 'button', class: 'chip', title: 'O primeiro bloco começa onde está o cursor (linha rosa)', onclick: () => { batchShift(playhead - Math.min(...selClips().map((x) => x.start))); redraw?.(); } }, '⇥ Começar no cursor'),
        h('button', { type: 'button', class: 'chip', onclick: () => { batchShift(-Math.min(...selClips().map((x) => x.start))); redraw?.(); } }, '⏮ Para o início')),
      h('p', { class: 'hint' }, matchMedia('(pointer: coarse)').matches ? 'Ou toque e segure um bloco marcado e arraste: todos vão juntos.' : 'Ou arraste um bloco marcado: todos vão juntos. Setas ← → movem pelo passo escolhido em ⏱ Passo (Shift: 0,1 s); ↑ ↓ trocam de faixa.')),
    fx: () => h('div', { class: 'bsec' }, h('span', { class: 'lbl' }, 'Regular o som de todos'),
      h('p', { class: 'hint' }, 'Cada controle que você mexer passa a valer igual em todos os marcados; os outros ficam como estão.'),
      h('div', { class: 'fxpanel' }, ...(list.length ? manualFxMany(list, live).els : []), presetsBox(presetGrid(null, (id, pfx, name) => {
        const base = id.startsWith('meu:') ? { ...pfx } : presetFx(id, 1);
        for (const x of list) { const o = { ...base, pan: x.fx?.pan || 0, ...voicePart(x.fx) }; if (PULSE_KEYS.some((k) => o[k] > 0)) o.bpm = tl.bpm || 90; x.fx = cleanFx(o) || null; x.fxp = { id, k: 1 }; }
        batchDone('Efeito "' + name + '" em ' + nBlocos(list.length)); redraw?.();
      }, { noDelete: true }))),
      h('div', { class: 'chips small' },
        fxCopied() ? h('button', { type: 'button', class: 'chip', title: 'Colar os efeitos copiados de "' + fxCopied().from + '"', onclick: () => { if (pasteFx(list)) { batchDone('Efeitos de "' + fxCopied().from + '" colados em ' + nBlocos(list.length)); redraw?.(); } } }, '📥 Colar efeitos copiados') : null,
        list.some((x) => fxOn(x.fx)) ? h('button', { type: 'button', class: 'chip', onclick: () => { for (const x of list) { x.fx = x.fx?.pan ? { pan: x.fx.pan } : null; delete x.fxp; } batchDone('Efeitos tirados de ' + nBlocos(list.length)); redraw?.(); } }, '↺ Tirar os efeitos') : null)),
  };
}
// ---------- v1.56: grupos de blocos (um conjunto que se move, duplica e apaga junto)
// c.grp = id do grupo. Tocar/clicar num bloco do grupo marca o conjunto inteiro; tocar de novo num
// bloco já marcado escolhe só ele (para editar um bloco sem desfazer o grupo).
function grpOf(c) {
  if (!c?.grp) return [];
  const g = tlState().clips.filter((x) => x.grp === c.grp);
  return g.length > 1 ? g : [];
}
const grpMarked = (g) => g.length && g.length === msel.size && g.every((x) => msel.has(x.id));
function selectGroup(c) {
  const g = grpOf(c); if (!g.length) return false;
  msel.clear(); for (const x of g) msel.add(x.id);
  selClipId = null; selTrackId = c.track; clipTapAt = Date.now();
  renderEditor(); return true;
}
function groupSel() {
  const list = selClips(); if (list.length < 2) { toast('Marque 2 ou mais blocos para agrupar.'); return; }
  const id = 'g' + newId();
  for (const x of list) x.grp = id;
  batchDone('Grupo criado com ' + nBlocos(list.length) + '. Agora eles se movem, duplicam e apagam juntos.');
}
function ungroupSel() {
  const list = selClips().filter((x) => x.grp); if (!list.length) return;
  for (const x of list) delete x.grp;
  batchDone('Grupo desfeito: cada bloco voltou a ser independente.');
}
const selHasGroup = () => selClips().some((x) => grpOf(x).length);

// ---------- menus pequenos (botão direito / toque e segure) e escolha de cor
let popByTouch = false;
function popMenu(x, y, items, cls = '') {
  document.querySelector('.popmenu')?.remove();
  const close = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', esc, true); removeEventListener('resize', close); };
  const out = (e) => { if (!m.contains(e.target)) close(); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const m = h('div', { class: 'popmenu ' + cls, role: 'menu' }, items.filter(Boolean).map((it) => it.node ? it.node(close)
    : it.sep ? h('hr', {})
    : h('button', { type: 'button', role: 'menuitem', class: 'pmi' + (it.danger ? ' danger' : ''), disabled: !!it.disabled, onclick: () => { if (m.byTouch && Date.now() - m.openAt < 450) return; close(); it.fn(); } },
      h('span', { class: 'pmic' }, it.i || ''), h('span', {}, it.t), it.k ? h('kbd', {}, it.k) : null)));
  // o "clique" que o celular gera ao soltar o dedo não pode escolher um item sem querer
  m.openAt = Date.now(); m.byTouch = popByTouch; popByTouch = false;
  document.body.append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px';
  setTimeout(() => { addEventListener('pointerdown', out, true); addEventListener('keydown', esc, true); addEventListener('resize', close); }, 0);
  return m;
}
const MORE_COLORS = ['#6ee7d2', '#ff8fa3', '#c3e88d', '#89ddff', '#f78c6c', '#d4bfff', '#ffd6a5', '#a0c4ff'];
function colorPicker(x, y, tl, tr) {
  const pick = (col) => { if (col) tr.color = col; else delete tr.color; tlChanged(); };
  popMenu(x, y, [{ node: (close) => h('div', { class: 'pmcolors' },
    h('div', { class: 'pmlbl' }, 'Cor da faixa ' + tr.name),
    h('div', { class: 'pmsw' }, [...TRACK_COLORS, ...MORE_COLORS].map((col) => h('button', { type: 'button', class: 'swatch' + (trackColor(tl, tr) === col ? ' on' : ''), style: `background:${col}`, 'aria-label': 'Cor ' + col, onclick: () => { close(); pick(col); } }))),
    h('div', { class: 'row pmrow' },
      h('label', { class: 'chip pmcustom' }, '🎨 Outra cor', h('input', { type: 'color', value: trackColor(tl, tr), onchange: (e) => { close(); pick(e.target.value); } })),
      tr.color ? h('button', { type: 'button', class: 'chip', onclick: () => { close(); pick(null); } }, '↺ Automática') : null)) }], 'pmcolor');
}
function moveTrack(tl, from, to) {
  to = Math.max(0, Math.min(tl.tracks.length - 1, to));
  if (from === to) return false;
  const [tr] = tl.tracks.splice(from, 1); tl.tracks.splice(to, 0, tr);
  return true;
}
function deleteTrack(tl, tr) {
  if (tl.tracks.length < 2) { toast('O projeto precisa de pelo menos uma faixa.'); return; }
  const n = tl.clips.filter((x) => x.track === tr.id).length;
  tl.clips = tl.clips.filter((x) => x.track !== tr.id); tl.tracks = tl.tracks.filter((x) => x !== tr);
  if (selTrackId === tr.id) selTrackId = null;
  clearMulti(); selClipId = null; tlChanged(); replaySoon(200);
  toast('Faixa "' + tr.name + '" excluída' + (n ? ' com ' + nBlocos(n) : '') + ' (↶ desfaz)');
}
function duplicateTrack(tl, tr) {
  const nt = { ...JSON.parse(JSON.stringify(tr)), id: newId(), name: (tr.name + ' (cópia)').slice(0, 24) };
  delete nt.link; delete nt.solo;
  tl.tracks.splice(tl.tracks.indexOf(tr) + 1, 0, nt);
  const gmap = {};
  for (const c of tl.clips.filter((x) => x.track === tr.id)) {
    const d = JSON.parse(JSON.stringify(c)); d.id = newId(); d.track = nt.id; delete d.link;
    if (d.grp) d.grp = gmap[d.grp] ||= 'g' + newId();
    tl.clips.push(d);
  }
  selTrackId = nt.id; clearMulti(); selClipId = null; tlChanged(); toast('Faixa duplicada');
}
function renameTrackInline(tr) {
  const btn = document.querySelector(`#tab-editor .trackhead[data-track="${tr.id}"] .tname`); if (!btn) return;
  const inp = h('input', { type: 'text', class: 'tnamein', value: tr.name, maxlength: 24, 'aria-label': 'Nome da faixa' });
  let done = false;
  const ok = (save_) => { if (done) return; done = true; if (save_ && inp.value.trim()) tr.name = inp.value.trim(); tlChanged(); };
  inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(true); else if (e.key === 'Escape') ok(false); });
  inp.addEventListener('blur', () => ok(true));
  btn.replaceWith(inp); inp.focus(); inp.select();
}
function trackMenu(x, y, tl, tr) {
  const i = tl.tracks.indexOf(tr), n = tl.clips.filter((c) => c.track === tr.id).length;
  const replay = () => { if (timeline.playing) tlPlay(timeline.position() ?? playhead); };
  popMenu(x, y, [
    { node: () => h('div', { class: 'pmlbl' }, h('i', { class: 'dot', style: `background:${trackColor(tl, tr)}` }), tr.name) },
    { i: '✎', t: 'Renomear', fn: () => renameTrackInline(tr) },
    { i: '🎨', t: 'Mudar a cor', fn: () => colorPicker(x, y, tl, tr) },
    { i: '🎛', t: 'Regular graves, estéreo, efeitos…', disabled: !n, fn: () => { clearMulti(); selClipId = null; toggleTrackSel(tr); if (multiOn()) openBatchSheet('fx'); else if (selClip()) openFxSheet(selClip()); } },
    { i: '🎚', t: 'Abrir na mesa de mixagem', fn: () => pro.openMixer(tr.id) },
    { i: '☑', t: 'Marcar todos os blocos dela', disabled: !n, fn: () => { clearMulti(); toggleTrackSel(tr); } },
    { sep: 1 },
    { i: '↑', t: 'Subir', disabled: i === 0, fn: () => { moveTrack(tl, i, i - 1); tlChanged(); } },
    { i: '↓', t: 'Descer', disabled: i === tl.tracks.length - 1, fn: () => { moveTrack(tl, i, i + 1); tlChanged(); } },
    { i: '＋', t: 'Nova faixa abaixo', fn: () => { const nt = { id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false }; tl.tracks.splice(i + 1, 0, nt); selTrackId = nt.id; tlChanged(); } },
    { i: '⧉', t: 'Duplicar faixa', fn: () => duplicateTrack(tl, tr) },
    { i: tr.mute ? '🔈' : '🔇', t: tr.mute ? 'Ativar o som' : 'Silenciar', fn: () => { tr.mute = !tr.mute; tlChanged(); replay(); } },
    { i: '🎧', t: tr.solo ? 'Tirar do solo' : 'Ouvir só esta (solo)', fn: () => { tr.solo = !tr.solo; tlChanged(); replay(); } },
    { i: '⬇', t: 'Baixar esta faixa (WAV)…', disabled: !n, fn: () => partDownloadMenu(x, y, { track: tr }) },
    { i: '⬇', t: 'Baixar todas as faixas separadas (ZIP)…', fn: () => pro.stemsMenu(x, y) },
    { i: '📼', t: 'Juntar tudo num áudio só', disabled: !n, fn: () => pro.bounce(tr) },
    { sep: 1 },
    { i: '🗑', t: 'Excluir faixa' + (n ? ' (' + nBlocos(n) + ')' : ''), danger: true, disabled: tl.tracks.length < 2, fn: () => deleteTrack(tl, tr) },
  ], 'pmtrack');
}
function clipMenu(x, y, c) {
  const tl = tlState();
  // clicar com o botão direito num bloco fora da seleção escolhe ele (ou o grupo dele) primeiro
  if (!msel.has(c.id) && selClipId !== c.id) { clearMulti(); if (grpOf(c).length) { for (const g of grpOf(c)) msel.add(g.id); selClipId = null; } else selClipId = c.id; selTrackId = c.track; renderEditor(); }
  if (multiOn()) {
    const list = selClips();
    popMenu(x, y, [
      { node: () => h('div', { class: 'pmlbl' }, '☑ ' + nBlocos(list.length)) },
      list.length > 1 ? { i: '▣', t: 'Agrupar', k: 'Ctrl+G', fn: groupSel } : null,
      selHasGroup() ? { i: '⊟', t: 'Desagrupar', k: 'Ctrl+Shift+G', fn: ungroupSel } : null,
      { i: '⧉', t: 'Duplicar', k: 'Ctrl+D', fn: batchDuplicate },
      { i: '⇅', t: 'Mudar de faixa…', fn: () => openBatchSheet('track') },
      { i: '◐', t: 'Lado do som…', fn: () => openBatchSheet('pan') },
      { i: '🔈', t: 'Volume…', fn: () => openBatchSheet('vol') },
      { i: '🎛', t: 'Efeitos…', fn: () => openBatchSheet('fx') },
      fxCopied() ? { i: '📥', t: 'Colar efeitos', k: 'Ctrl+Shift+V', fn: () => { if (pasteFx(list)) batchDone('Efeitos colados em ' + nBlocos(list.length)); } } : null,
      { i: '🔇', t: list.every((z) => z.mute) ? 'Ativar o som' : 'Silenciar', k: 'M', fn: batchMute },
      { i: '⬇', t: 'Baixar os marcados (WAV)…', fn: () => partDownloadMenu(x, y, { clips: list }) },
      { sep: 1 },
      { i: '🗑', t: 'Apagar', k: 'Delete', danger: true, fn: batchDelete },
    ], 'pmclip');
    return;
  }
  popMenu(x, y, [
    { node: () => h('div', { class: 'pmlbl' }, clipName(c)) },
    c.kind === 'inst' ? { i: '🎹', t: c.inst.inst === 'kit' ? 'Editar batidas' : 'Editar notas', fn: () => openClipNotes(c) } : null,
    { i: '🎛', t: 'Efeitos…', fn: () => openFxSheet(c) },
    fxOn(c.fx) ? { i: '📋', t: 'Copiar efeitos', k: 'Ctrl+Shift+C', fn: () => copyFx(c) } : null,
    fxCopied() ? { i: '📥', t: 'Colar efeitos', k: 'Ctrl+Shift+V', fn: () => { pasteFx([c]); tlChanged(); replaySoon(200); toast('Efeitos colados em "' + clipName(c) + '"'); } } : null,
    c.kind === 'audio' ? { i: '🗣', t: 'Mudar tom e timbre da voz…', fn: () => { fxUi.open.voz = true; openFxSheet(c); } } : null,
    c.kind === 'audio' ? { i: '✂', t: 'Separar partes (voz, bateria…)', fn: () => openSeparate({ clip: c }) } : null,
    c.kind === 'audio' ? { i: '🧲', t: 'Encaixar no andamento do projeto', fn: () => pro.fitTempo(c) } : null,
    c.kind === 'audio' ? { i: '🔪', t: 'Cortar em cada batida', fn: () => pro.sliceHits(c) } : null,
    { i: '🎧', t: 'Ouvir só este', fn: () => auditionToggle(c) },
    { i: '✂', t: 'Dividir no cursor', k: 'S', fn: splitAtPlayhead },
    { i: '⧉', t: 'Duplicar', k: 'Ctrl+D', fn: () => duplicateClip(c) },
    c.grp ? { i: '⊟', t: 'Tirar do grupo', fn: () => { delete c.grp; tlChanged(); toast('Bloco fora do grupo'); } } : null,
    { i: c.mute ? '🔈' : '🔇', t: c.mute ? 'Ativar o som' : 'Silenciar', k: 'M', fn: () => { c.mute = !c.mute; tlChanged(); replaySoon(100); } },
    { i: '⬇', t: 'Baixar este bloco (WAV)…', fn: () => partDownloadMenu(x, y, { clips: [c] }) },
    (() => { const tr = tl.tracks.find((t) => t.id === c.track); return tr ? { i: '⬇', t: 'Baixar a faixa inteira (WAV)…', fn: () => partDownloadMenu(x, y, { track: tr }) } : null; })(),
    { sep: 1 },
    { i: '🗑', t: 'Apagar', k: 'Delete', danger: true, fn: () => deleteClip(c) },
  ], 'pmclip');
}
// v1.86: baixar uma faixa, um bloco ou os blocos marcados (botão direito) em WAV
let partBusy = false;
function partDownloadMenu(x, y, what) {
  const label = what.track ? 'a faixa "' + what.track.name + '"' : what.clips.length > 1 ? nBlocos(what.clips.length) : 'o bloco "' + clipName(what.clips[0]) + '"';
  popMenu(x, y, [
    { node: () => h('div', { class: 'pmlbl' }, '⬇ Baixar ' + label) },
    { i: '🎚', t: 'Som original (sem masterizar)', fn: () => partFormatMenu(x, y, what, false) },
    { i: '✨', t: 'Masterizado (volume de publicação)', fn: () => partFormatMenu(x, y, what, true) },
  ], 'pmdl');
}
// v1.87: formato do arquivo (MP3 é o padrão: leve e abre em qualquer lugar; a última escolha fica lembrada)
const PART_FMTS = [
  { v: 'mp3', i: '🎵', t: 'MP3 320 kbps (leve, abre em tudo)' },
  { v: 'm4a', i: '📦', t: 'M4A / AAC (leve, ótima qualidade)' },
  { v: 'wav', i: '💽', t: 'WAV sem perda (arquivo grande)' },
];
function partFormatMenu(x, y, what, master) {
  const last = localStorage.getItem('brisa-part-fmt') || 'mp3';
  const list = [...PART_FMTS].sort((a, b) => (b.v === last) - (a.v === last));
  popMenu(x, y, [
    { node: () => h('div', { class: 'pmlbl' }, 'Formato do arquivo') },
    ...list.map((f) => ({ i: f.i, t: f.t, fn: () => { localStorage.setItem('brisa-part-fmt', f.v); downloadPart(what, master, f.v); } })),
  ], 'pmdl');
}
async function downloadPart(what, master, fmt = 'wav') {
  if (partBusy) { toast('Espere: ainda estou preparando o download anterior.'); return; }
  const tl = tlState();
  // uma cópia só com o que vai sair: solo/mudo das outras faixas não interferem
  let tracks, clips, from = 0, to;
  if (what.track) {
    clips = tl.clips.filter((c) => c.track === what.track.id && !c.mute);
    tracks = [{ ...what.track, mute: false, solo: false }];
    if (!clips.length) { toast('Esta faixa não tem blocos com som.'); return; }
    to = Math.max(...clips.map(clipEnd));
  } else {
    clips = what.clips.map((c) => ({ ...c, mute: false }));
    const ids = new Set(clips.map((c) => c.track));
    tracks = tl.tracks.filter((t) => ids.has(t.id)).map((t) => ({ ...t, mute: false, solo: false }));
    from = Math.min(...clips.map((c) => c.start)); to = Math.max(...clips.map(clipEnd));
  }
  partBusy = true;
  const name = safeName((state.presetName || 'brisa') + ' ' + (what.track ? what.track.name : what.clips.length > 1 ? 'blocos' : clipName(what.clips[0]))).replace(/-+/g, '-');
  toast('⏳ Preparando o ' + fmt.toUpperCase() + '…', 60000);
  try {
    missingNow.clear();
    const mix = await timeline.mixdown({ ...tl, tracks, clips, master: master ? tl.master : { vol: 1 }, loopAll: false }, null, to);
    if (missingNow.size) throw new Error(missingAudioMsg().replace(/^⚠️ Tocando sem/, 'Faltam'));
    const a = Math.round(from * SR);
    const blocks = [[mix[0].subarray(a), mix[1].subarray(a)]];
    if (master) masterBlocks(blocks, SR, { ...MASTER_DEFAULTS, ...(state.mastering || {}), target: exp.loud ?? -14 });
    else {
      // sem masterizar: só baixa o volume se for estourar (acima de 0 dB)
      let pk = 0; for (const c of blocks[0]) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pk) pk = v; }
      if (pk > 0.999) { const g = 0.999 / pk; blocks[0] = blocks[0].map((c) => c.map((v) => v * g)); }
    }
    let blob, ext = 'wav';
    if (fmt === 'wav') blob = makeWav(blocks, SR, { bits: exp.bits || 24 });
    else {
      const { exportAudio } = await import('./video/export.js');
      const res = await exportAudio(blocks, { sr: SR, fmt, title: name, onProgress: (x) => x.p > 0.3 && x.p < 0.99 && toast('⏳ ' + x.phase + ' ' + Math.round(x.p * 100) + '%', 60000) });
      blob = res.blob; ext = res.ext;
    }
    download(blob, name + '.' + ext);
    const mb = blob.size / 1048576;
    toast(`⬇ ${name}.${ext} pronto (${fmtTime(blocks[0][0].length / SR)}, ${mb < 1 ? Math.max(1, Math.round(mb * 1024)) + ' KB' : fmtSize(mb)})`, 5000);
  } catch (e) { console.error(e); toast('Não consegui baixar: ' + (e.message || e), 8000); }
  finally { partBusy = false; }
}
const BATCH_TITLES = { track: '⇅ Mudar de faixa', pan: '◐ Lado do som', vol: '🔈 Volume', move: '✥ Mover juntos', fx: '🎛 Efeitos' };
function openBatchSheet(part) {
  document.querySelector('.modal.fxsheet')?.remove();
  const body = h('div', { class: 'fxsbody' });
  const draw = () => { if (!selClips().length) { close(); return; } body.replaceChildren(batchParts(draw)[part]()); head.textContent = BATCH_TITLES[part] + ' · ' + nBlocos(selClips().length); };
  const close = () => { m.remove(); document.removeEventListener('keydown', esc); renderEditor(); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const head = h('h3', {});
  const m = h('div', { class: 'modal fxsheet batchsheet', role: 'dialog', 'aria-label': BATCH_TITLES[part], onclick: (e) => { if (e.target === m) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, head, h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      body, h('div', { class: 'row fxsfoot' }, h('button', { class: 'btn primary', type: 'button', onclick: close }, 'Pronto'))));
  document.addEventListener('keydown', esc);
  document.body.append(m);
  draw();
}
// barra de baixo com vários blocos marcados
function multiBar(tl) {
  const list = selClips(), n = list.length, all = n && n === tl.clips.length;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const none = !n;
  return h('div', { class: 'clipbar multibar' },
    h('div', { class: 'cbname' }, h('i', { class: 'dot mdot' }), h('b', {}, n ? (grpMarked(grpOf(list[0])) ? '▣ Grupo · ' + nBlocos(n) : '☑ ' + nBlocos(n) + ' marcado' + (n === 1 ? '' : 's')) : 'Marque os blocos'),
      h('small', {}, n ? fmtTime(Math.min(...list.map((x) => x.start))) + '–' + fmtTime(Math.max(...list.map(clipEnd))) : coarse ? 'toque nos blocos ou no nome da faixa' : 'Ctrl/Shift + clique, ou arraste no vazio')),
    h('div', { class: 'cbtools' },
      tool('☑', all ? 'Nenhum' : 'Todos', () => { if (all) { msel.clear(); renderEditor(); } else selectAllClips(); }, { title: all ? 'Desmarcar todos' : 'Marcar todos os blocos (Ctrl+A)' }),
      tool('⇅', 'Faixa', () => openBatchSheet('track'), { disabled: none, title: 'Mudar os marcados de faixa (canal)' }),
      tool('◐', 'Lado', () => openBatchSheet('pan'), { disabled: none, title: 'Esquerda, centro ou direita' }),
      tool('🔈', 'Volume', () => openBatchSheet('vol'), { disabled: none, title: 'Volume e entradas/saídas suaves' }),
      tool('✥', 'Mover', () => openBatchSheet('move'), { disabled: none, title: 'Mover todos juntos' }),
      tool('🎛', 'Efeitos', () => openBatchSheet('fx'), { disabled: none, title: 'Regular graves, agudos, estéreo, reverb e outros efeitos em todos' }),
      selHasGroup() && grpMarked(grpOf(list[0]))
        ? tool('⊟', 'Separar', ungroupSel, { title: 'Desfazer o grupo (Ctrl+Shift+G)' })
        : tool('▣', 'Agrupar', groupSel, { disabled: n < 2, title: 'Juntar os marcados num grupo: movem, duplicam e apagam juntos (Ctrl+G)' }),
      tool('⧉', 'Duplicar', batchDuplicate, { disabled: none, title: 'Duplicar todos (Ctrl+D)' }),
      tool(n && list.every((x) => x.mute) ? '🔈' : '🔇', n && list.every((x) => x.mute) ? 'Ativar' : 'Silenciar', batchMute, { disabled: none, title: 'Silenciar ou ativar todos (M)' }),
      tool('🗑', 'Apagar', batchDelete, { cls: 'danger', disabled: none, title: 'Apagar todos os marcados (Delete)' }),
      tool('✓', 'Pronto', () => { clearMulti(); renderEditor(); }, { cls: 'accent', title: 'Sair da seleção (Esc)' })));
}
// painel da direita (PC) com todos os ajustes em grupo
function multiCard() {
  const list = selClips();
  if (!list.length) return h('section', { class: 'card inspcard' }, h('h3', {}, '☑ Selecionar vários'),
    h('p', { class: 'hint' }, matchMedia('(pointer: coarse)').matches ? 'Toque nos blocos para marcar. Tocar no nome de uma faixa marca todos os blocos dela.' : 'Ctrl ou Shift + clique marca blocos; arrastar no espaço vazio da linha do tempo marca vários de uma vez; Ctrl/Shift + clique no nome da faixa marca a faixa inteira; Ctrl+A marca tudo.'));
  const P = batchParts(() => renderEditor());
  return h('section', { class: 'card inspcard multicard' },
    h('div', { class: 'insphead' }, h('i', { class: 'dot mdot' }),
      h('div', { class: 'ihtxt' }, h('h3', {}, '☑ ' + nBlocos(list.length) + ' marcados'), h('small', { class: 'hint' }, [...new Set(list.map((x) => clipName(x)))].slice(0, 4).join(' · ') + (new Set(list.map((x) => clipName(x))).size > 4 ? '…' : ''))),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sair da seleção (Esc)', title: 'Sair da seleção (Esc)', onclick: () => { clearMulti(); renderEditor(); } }, '✕')),
    h('div', { class: 'inspbody' }, P.track(), P.pan(), P.vol(), P.move(), P.fx()));
}
// PC: arrastar no espaço vazio das faixas desenha um retângulo e marca os blocos que ele toca
function lassoStart(e, lanes) {
  if (e.pointerType !== 'mouse' || e.button !== 0 || !e.target.classList.contains('lane')) return;
  const x0 = e.clientX, y0 = e.clientY, add = e.ctrlKey || e.metaKey || e.shiftKey;
  const base = new Set(add ? [...msel, ...(selClipId ? [selClipId] : [])] : []);
  let box = null;
  const move = (ev) => {
    if (!box && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 7) return;
    if (!box) { box = h('div', { class: 'lasso' }); document.body.append(box); }
    const l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY), r = Math.max(x0, ev.clientX), b = Math.max(y0, ev.clientY);
    Object.assign(box.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: b - t + 'px' });
    for (const el of lanes.querySelectorAll('.clip')) {
      const q = el.getBoundingClientRect(), hit = q.right > l && q.left < r && q.bottom > t && q.top < b;
      el.classList.toggle('msel', hit || base.has(el.dataset.id));
    }
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up);
    if (!box) return;
    box.remove(); clipTapAt = Date.now();
    msel.clear(); for (const el of lanes.querySelectorAll('.clip.msel')) msel.add(el.dataset.id);
    selClipId = null;
    if (msel.size === 1) { selClipId = [...msel][0]; msel.clear(); }
    renderEditor();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}

function sendToVideo() {
  const tl = tlState();
  if (!tl.clips.length) { toast('Monte o som na linha do tempo primeiro.'); return; }
  exp.source = 'timeline'; state.exp = { ...(state.exp || {}), source: 'timeline' }; save();
  if (timeline.playing) tlStop();
  previewAn = null;
  showTab('video');
  toast('O vídeo agora usa o som do Editor. Toque ▶ na prévia para ver os efeitos reagindo.');
}

// ---------- painel de edição colado na linha do tempo (tocar, desfazer, cortar, zoom e ações do bloco)
function editDock(tl) {
  const T = totalLen(tl), c = selClip(), snap = tl.snap !== false;
  const main = h('div', { class: 'dock' },
    h('div', { class: 'dgrp dplay' },
      tool('⏮', 'Início', () => { const was = timeline.playing; tlStop(); playhead = 0; if (was) tlPlay(0); else renderEditor(); }, { title: 'Voltar ao início (Home)' }),
      h('button', { id: 'tlPlay', class: 'tool play-tool', type: 'button', title: 'Tocar / pausar (Espaço)', 'aria-label': 'Tocar ou pausar', onclick: () => (timeline.playing ? tlStop() : tlPlay()) },
        h('span', { class: 'ti' }, toolIcon(timeline.playing ? '⏸' : '▶')), h('small', {}, 'Tocar')),
      h('span', { id: 'tlTime', class: 'tltime' }, `${fmtTime(playhead)} / ${fmtTime(T)}`),
      tool('🔁', 'Repetir', () => { tl.loopAll = !tl.loopAll; tlChanged(); }, { on: tl.loopAll, toggle: true, title: 'Repetir tudo ao chegar no fim' })),
    h('div', { class: 'dgrp' },
      tool('✂', 'Dividir', splitAtPlayhead, { title: 'Dividir o bloco no cursor (S)' }),
      tool('🧲', 'Ímã', () => { tl.snap = !snap; tlChanged(); toast(tl.snap ? 'Ímã ligado: blocos grudam nas bordas, no cursor e nas batidas' : 'Ímã desligado: movimento livre'); }, { on: snap, toggle: true, title: 'Ímã (grudar nas bordas e batidas)' }),
      tool('⏱', 'Passo ' + (STEPS.find((o) => o.v === (tl.step ?? 'auto'))?.s || 'Auto'), (e) => { const r = e.currentTarget.getBoundingClientRect(); stepMenu(r.left, r.bottom + 4); }, { cls: 'steptool', title: 'De quanto em quanto o bloco anda ao mover e aparar (1 s, ½ s, 0,1 s…)' }),
      tool('🔂', 'Trecho', () => pro.toggleRegion(), { on: pro.regionOn(tl), toggle: true, title: 'Repetir só um trecho (L). Com um bloco escolhido, usa o tamanho dele' }),
      tool('⚑', 'Marcar', (e) => { const r = e.currentTarget.getBoundingClientRect(); pro.markMenu(r.left, r.bottom + 4); }, { title: 'Marcar uma parte da música no cursor: verso, refrão…' }),
      tool('⏺', 'Gravar', () => pro.recPanel(), { on: pro.recording(), title: 'Gravar voz ou instrumento por cima da música (R)' }),
      tool('〰', 'Curvas', () => { ed.auto = ed.auto ? null : 'vol'; renderEditor(); }, { on: !!ed.auto, toggle: true, title: 'Automação: curvas de volume, filtro e reverb da faixa' })),
    // celular: zoom em botões grandes (no PC fica a barra deslizante)
    h('div', { class: 'dgrp dzoom', role: 'group', 'aria-label': 'Zoom da linha do tempo' },
      tool('−', 'Menos', () => zoomBy(1 / 1.6), { title: 'Diminuir o zoom (ou pinça com dois dedos)' }),
      tool('＋', 'Mais', () => zoomBy(1.6), { title: 'Aumentar o zoom (ou pinça com dois dedos)' }),
      tool('⤢', 'Tudo', () => { fitZoom(tl); save(); renderTimelineOnly(); const sc = $('#tab-editor .tlscroll'); if (sc) sc.scrollLeft = 0; }, { title: 'Ver a linha do tempo inteira' })),
    zoomBar(tl));
  // barra do bloco selecionado: tudo o que se faz com ele, logo acima das faixas
  const bar = multiOn() ? multiBar(tl) : c
    ? h('div', { class: 'clipbar k-' + c.kind, style: `--tc:${trackColor(tl, tl.tracks.find((t) => t.id === c.track) || tl.tracks[0])}` },
      h('div', { class: 'cbname' }, h('i', { class: 'dot' }), h('b', {}, clipName(c)),
        h('span', { class: 'nudge', role: 'group', 'aria-label': 'Ajuste fino da posição' },
          h('button', { type: 'button', class: 'nbtn', title: 'Voltar ' + fmtStep(nudgeStep(tl)) + ' (←; Shift+← = 0,1 s)', 'aria-label': 'Voltar ' + fmtStep(nudgeStep(tl)), onclick: () => nudgeSel(-1) }, '‹'),
          h('small', { class: 'cbtime', title: 'Começo do bloco' }, fmtPrecise(c.start)),
          h('button', { type: 'button', class: 'nbtn', title: 'Avançar ' + fmtStep(nudgeStep(tl)) + ' (→; Shift+→ = 0,1 s)', 'aria-label': 'Avançar ' + fmtStep(nudgeStep(tl)), onclick: () => nudgeSel(1) }, '›'),
          h('small', { class: 'nstep' }, fmtStep(nudgeStep(tl))))),
      h('div', { class: 'cbtools' },
        c.kind === 'inst' ? tool('🎹', c.inst.inst === 'kit' ? 'Batidas' : 'Notas', () => openClipNotes(c), { cls: 'accent', title: c.inst.inst === 'kit' ? 'Editar as batidas deste bloco' : 'Editar as notas deste bloco (com assistente de IA)' }) : null,
        tool('🎛', 'Efeitos', () => openFxSheet(c), { on: fxOn(c.fx), cls: c.kind === 'inst' ? '' : 'accent', title: 'Regular graves, agudos, estéreo, reverb e outros efeitos deste som' }),
        c.kind === 'audio' ? tool('🗣', 'Voz', () => { fxUi.open.voz = true; openFxSheet(c); }, { on: voiceOn(c.fx), title: 'Mudar o tom e o timbre da voz (grave, aguda, masculina, feminina…)' }) : null,
        c.kind === 'audio' ? tool('✂', 'Separar', () => openSeparate({ clip: c }), { title: 'Separar voz, bateria, baixo e outros instrumentos (IA no aparelho)' }) : null,
        tool('🎧', 'Ouvir', () => auditionToggle(c), { title: 'Ouvir só este bloco (toque de novo ou Esc para parar)' }),
        tool('⧉', 'Duplicar', () => duplicateClip(c), { title: 'Duplicar (Ctrl+D)' }),
        tool(c.mute ? '🔈' : '🔇', c.mute ? 'Ativar' : 'Silenciar', () => { c.mute = !c.mute; tlChanged(); replaySoon(100); }, { on: c.mute, title: 'Silenciar este bloco (M)' }),
        tool('🗑', 'Apagar', () => deleteClip(c), { cls: 'danger', title: 'Apagar (Delete)' }),
        grpOf(c).length ? tool('▣', 'Grupo', () => selectGroup(c), { title: 'Marcar o grupo inteiro deste bloco' }) : null,
        tool('☑', 'Vários', () => startSelMode(c), { title: 'Selecionar vários blocos (no PC: Ctrl ou Shift + clique)' }),
        tool('✕', 'Fechar', () => { selClipId = null; renderEditor(); }, { title: 'Tirar a seleção (Esc)' })))
    : h('div', { class: 'clipbar empty' }, ...trackNoteBtns(tl, tl.tracks.find((t) => t.id === selTrackId), 'btn small'), h('span', { class: 'hint' }, tl.clips.length ? 'Toque num bloco para editar, duplicar ou pôr efeitos.' : 'Arraste um som para uma faixa, ou toque ＋ no som.'),
      tl.clips.length > 1 ? h('button', { class: 'btn small ghost', type: 'button', title: 'Marcar vários blocos para apagar, mudar de faixa, de lado, volume ou mover juntos', onclick: () => startSelMode() }, '☑ Selecionar vários') : null);
  const extra = [];
  const instClips = tl.clips.filter((x) => x.kind === 'inst');
  if (ed.auto) extra.push(h('div', { class: 'row autobar' },
    chips(Object.entries(AUTO_PARAMS).map(([v, p]) => ({ v, t: p.name })), ed.auto, (v) => { ed.auto = v; renderEditor(); }, 'small'),
    h('span', { class: 'hint' }, `Faixa: ${tl.tracks.find((t) => t.id === selTrackId)?.name}. Toque na curva para criar um ponto, arraste para mover, toque num ponto sem arrastar para apagar.`)));
  if (instClips.some((x) => x.inst.key !== tl.key || x.inst.bpm !== tl.bpm)) extra.push(h('div', { class: 'row autobar' }, h('span', { class: 'hint' }, 'Alguns instrumentos estão em outro tom ou andamento.'),
    h('button', { class: 'chip', type: 'button', onclick: () => { for (const x of instClips) { x.inst.key = tl.key; x.inst.bpm = tl.bpm; } tlChanged(); toast('Todos os instrumentos agora estão em ' + KEYS[tl.key] + ', ' + tl.bpm + ' BPM'); } }, 'Afinar todos com o projeto')));
  return h('div', { class: 'edock' }, main, bar, ...extra);
}

// ---------- "Revisar mixagem" (v1.64): a IA ouve cada bloco e sugere volume, encaixe, tempo, tom e equalização
const mix = { job: null, res: null, feats: null, roles: null, names: null, ai: null, useAi: true, mon: 'fone', phase: 'idle', open: {} };
let mixMod = null;
const loadMix = () => (mixMod ||= import('./audio/mixcheck.js'));
/** Nomes que a pessoa reconhece (pedaços do mesmo áudio ganham o tempo em que começam). */
function mixNames(tl) {
  const base = new Map(), cnt = new Map();
  for (const c of tl.clips) { const n = clipName(c).replace(/^\S+\s+/, '').trim() || clipName(c); base.set(c.id, n); cnt.set(n, (cnt.get(n) || 0) + 1); }
  const out = new Map();
  for (const c of tl.clips) { const n = base.get(c.id); out.set(c.id, cnt.get(n) > 1 ? `${n} (${fmtTime(c.start)})` : n); }
  return out;
}
function mixSetMonitor(kind, M) {
  mix.mon = kind;
  timeline.setMonitor(kind === 'fone' || !M ? null : (ctx, inp, out) => M.monitorChain(ctx, kind, inp, out));
}
function mixRecompute(M) {
  const tl = tlState();
  mix.roles = new Map(tl.clips.map((c) => [c.id, c.mixRole && M.ROLES[c.mixRole] ? c.mixRole : mix.ai?.roles.get(c.id) || M.guessRole(c, mix.feats.get(c.id), tl.tracks.find((t) => t.id === c.track)?.name)]));
  mix.names = mixNames(tl);
  mix.res = M.review(tl, mix.feats, mix.roles, { names: mix.names, mastering: state.mastering, loud: exp.loud ?? -14, hint: tl.mixHint || '', aiActs: mix.ai?.acts || [], showAll: mix.showAll });
}
/** Pede à IA online (opcional) para ler o pedido da pessoa junto com as medidas. */
async function mixAskAi(M, tl, signal) {
  const { ask } = await import('./ai.js');
  const txt = await ask(M.buildAiPrompt(tl, mix.feats, mix.roles, mix.res.summary, mix.names, tl.mixHint || ''), { signal, timeout: 25000 });
  mix.ai = M.parseAi(txt, tl);
  mixRecompute(M);
}
/** Caixa "Explique o que está ruim": texto livre que a revisão usa para olhar com mais atenção. */
function mixHintBox(onGo, label) {
  const tl = tlState();
  const ta = h('textarea', { class: 'mixhint', rows: 3, maxlength: 600, placeholder: 'Ex.: no começo o vocal dividido (um na esquerda, outro na direita e outro no meio) fica legal no fone, mas na TV ou no mono fica muito ruim.',
    'aria-label': 'Explique para a IA o que está ruim', value: tl.mixHint || '', oninput: (e) => { tlState().mixHint = e.target.value; } });
  return h('div', { class: 'mixhintbox' },
    h('label', { class: 'lbl' }, '📌 Explique para a IA o que está ruim (opcional)'), ta,
    h('p', { class: 'hint small' }, 'Pode escrever do seu jeito: qual som (voz, bateria…), quando (começo, fim, 1:20) e onde soa ruim (TV, carro, celular, mono). A IA olha isso com mais atenção e marca o que você pediu.'),
    onGo ? h('button', { class: 'btn small', type: 'button', onclick: () => { save(); onGo(); } }, label) : null);
}
async function mixAnalyze(redraw) {
  const tl = tlState();
  if (!tl.clips.length) { toast('Monte o som na linha do tempo primeiro.'); return; }
  if (mix.job) return;
  const ctrl = new AbortController();
  mix.job = { ctrl, msg: 'Preparando os sons…', p: 0 }; mix.phase = 'analisando'; mix.ai = null; mix.apply = null; mix.showAll = false; redraw();
  try {
    const M = await loadMix();
    if (timeline.playing) tlStop();
    const datas = await timeline.prepare(tl, (k, n, c) => { if (ctrl.signal.aborted) throw new DOMException('Cancelado', 'AbortError'); mix.job.msg = `Gerando o áudio ${k} de ${n}: ${clipName(c)}`; mix.job.p = 0.4 * k / n; redraw(true); });
    mix.feats = new Map();
    let k = 0;
    for (const c of tl.clips) {
      if (ctrl.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
      k++; mix.job.msg = `Ouvindo ${k} de ${tl.clips.length}: ${clipName(c)}`; mix.job.p = 0.4 + 0.5 * k / tl.clips.length; redraw(true);
      await new Promise((r) => setTimeout(r, 0));
      const d = datas.get(c.id); if (d) mix.feats.set(c.id, M.analyzeClip(c, d, SR));
    }
    mixRecompute(M);
    if (mix.useAi && navigator.onLine) {
      mix.job.msg = 'Pedindo à IA para entender o que é cada faixa…'; mix.job.p = 0.93; redraw(true);
      try {
        const { ask } = await import('./ai.js');
        await mixAskAi(M, tl, ctrl.signal);
      } catch (e) { if (ctrl.signal.aborted) throw e; mix.ai = { roles: new Map(), resumo: '', dicas: [], err: e.message }; }
    }
    mix.phase = 'pronto';
  } catch (e) {
    mix.phase = 'idle';
    if (e?.name !== 'AbortError') { console.warn(e); toast('Não consegui revisar: ' + (e.message || e), 7000); }
  } finally { mix.job = null; redraw(); }
}
/** Ouve o trecho do bloco como está (antes) ou com o ajuste (depois). */
async function mixListen(c, patch) {
  stopPreviews();
  const M = await loadMix();
  const x = JSON.parse(JSON.stringify(c));
  if (patch) for (const [k, v] of Object.entries(patch)) { if (k === 'fx') x.fx = { ...(x.fx || {}), ...v }; else if (k === 'inst') Object.assign(x.inst, v); else x[k] = v; }
  const ctx = engine.ensureCtx(); await ctx.resume();
  const tok = (timeline.audTok = {}); timeline.onAud?.(true);
  let d; try { d = await timeline.data(x); } catch (e) { timeline.audTok = null; timeline.onAud?.(false); toast('Não consegui gerar a prévia: ' + e.message); return; }
  if (timeline.audTok !== tok) return;
  const [l, r] = M.playedWindow(x, d, SR, 12).map((ch) => ch.slice()); // cópia: não mexer no áudio guardado
  // entradas/saídas do bloco (para ouvir o estalo antes e depois)
  const n = l.length, fi = Math.round((x.fadeIn || 0) * SR), fo = Math.round((x.fadeOut || 0) * SR), endIn = Math.round(clipDur(x) * SR) <= n;
  for (let i = 0; i < Math.min(fi, n); i++) { const g = Math.sin((i / fi) * Math.PI / 2) ** 2; l[i] *= g; r[i] *= g; }
  if (endIn) for (let i = 0; i < Math.min(fo, n); i++) { const g = Math.sin((i / fo) * Math.PI / 2) ** 2; l[n - 1 - i] *= g; r[n - 1 - i] *= g; }
  const buf = ctx.createBuffer(2, l.length, SR); buf.copyToChannel(l, 0); buf.copyToChannel(r, 1);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = Math.min(1.5, x.vol ?? 1);
  const mon = mix.mon !== 'fone' ? M.monitorChain(ctx, mix.mon, g, engine.limiter) : (g.connect(engine.limiter), []);
  src.connect(g); src.start();
  timeline.aud = src;
  src.onended = () => { for (const n of mon) { try { n.disconnect(); } catch {} } try { g.disconnect(); } catch {} if (timeline.aud === src) { timeline.aud = null; timeline.audTok = null; timeline.onAud?.(false); } };
}
async function openMixReview() {
  document.querySelector('.modal.mixsheet')?.remove();
  const M = await loadMix();
  const close = () => { mix.job?.ctrl.abort(); stopPreviews(); if (timeline.playing) tlStop(); mixSetMonitor('fone', M); m.remove(); document.removeEventListener('keydown', esc); mix.draw = () => {}; };
  const esc = (e) => { if (e.key === 'Escape' && !previewActive()) { e.stopPropagation(); close(); } };
  const body = h('div', { class: 'fxsbody mixbody' });
  const tl0 = tlState();
  if (mix.feats && tl0.clips.some((c) => !mix.feats.has(c.id))) mix.phase = 'idle'; // a linha do tempo mudou
  const draw = (light) => {
    if (light && mix.job) { const p = $('.mixprog', body); if (p) { p.querySelector('i').style.width = Math.round(mix.job.p * 100) + '%'; p.querySelector('.hint').textContent = mix.job.msg; return; } }
    const tl = tlState(), res = mix.res;
    const monRow = h('div', { class: 'mixmon' }, h('span', { class: 'lbl' }, 'Ouvir como:'),
      chips(M.MONITORS.map((o) => ({ v: o.id, t: o.name })), mix.mon, (v) => { mixSetMonitor(v, M); draw(); }, 'small'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { if (timeline.playing) tlStop(); else tlPlay(); setTimeout(draw, 300); } }, timeline.playing ? '⏸ Pausar' : '▶ Tocar tudo'));
    const kids = [];
    if (mix.phase === 'analisando' && mix.job) {
      kids.push(h('p', { class: 'hint' }, 'Estou ouvindo cada bloco da linha do tempo: volume, ataques (batida), notas, afinação, graves e agudos. Tudo no seu aparelho.'),
        h('div', { class: 'sepprog mixprog' }, h('div', { class: 'sepbar' }, h('i', { style: `width:${Math.round(mix.job.p * 100)}%` })), h('p', { class: 'hint sepmsg' }, mix.job.msg)),
        h('div', { class: 'row fxsfoot' }, h('button', { class: 'btn ghost danger', type: 'button', onclick: () => mix.job?.ctrl.abort() }, '■ Cancelar')));
    } else if (mix.phase === 'idle' || !res) {
      kids.push(h('p', { class: 'hint' }, 'A IA ouve todas as faixas do Editor (os recortes de instrumentos, frases e cantos), entende o que é cada uma e sugere ajustes para soar bem no fone, no carro e na TV:'),
        h('ul', { class: 'mixwhat' }, Object.values(M.CATS).map((c) => h('li', {}, c.icon + ' ' + c.name)), h('li', {}, '🧩 Reconhece o que é cada recorte: voz, instrumento, batida, grave, efeito ou ambiente')),
        h('p', { class: 'hint small' }, 'Você vê cada sugestão, pode ouvir antes e escolhe o que aplicar. Nada muda sem você tocar em Aplicar, e o ↶ Desfazer volta tudo.'),
        mixHintBox(),
        toggle('Usar também a IA online para entender as faixas pelo nome e o seu pedido (grátis; sem internet funciona só no aparelho)', mix.useAi, (v) => { mix.useAi = v; }),
        h('div', { class: 'row fxsfoot' }, h('button', { class: 'btn primary', type: 'button', onclick: () => mixAnalyze(draw) }, '🎚 Revisar minha mixagem'), h('span', { class: 'grow' }), h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Fechar')));
    } else {
      const S = res.summary;
      const roleTxt = Object.entries(S.roles).map(([r, n]) => `${n} ${M.ROLES[r].icon} ${M.ROLES[r].name.toLowerCase()}`).join(', ');
      kids.push(h('div', { class: 'mixsum' },
        h('p', {}, h('b', {}, `Ouvi ${S.clips} bloco${S.clips > 1 ? 's' : ''}: `), roleTxt + '.'),
        h('p', { class: 'hint' }, [S.key ? `🎼 Tom: ${S.key}` : null, S.bpm ? `⏱ Batida: ${S.bpm} BPM` : '⏱ Sem batida constante', S.tune ? `Afinação de referência: ${S.tune > 0 ? '+' : '−'}${Math.abs(S.tune)} centésimos` : null].filter(Boolean).join(' · ')),
        mix.ai?.resumo ? h('p', { class: 'mixai' }, '🤖 ' + mix.ai.resumo) : null,
        mix.ai?.dicas?.length ? h('ul', { class: 'mixai' }, mix.ai.dicas.map((d) => h('li', {}, d))) : null,
        mix.ai?.err ? h('p', { class: 'hint small' }, 'A IA online não respondeu agora; a revisão foi feita só no aparelho.') : null));
      kids.push(monRow);
      // pedido com as palavras da pessoa (pode mudar e pedir de novo sem ouvir tudo outra vez)
      const hintDet = h('details', { class: 'pdet mixroles', open: !!(tl.mixHint || mix.open.hint), ontoggle: (e) => { mix.open.hint = e.target.open; } },
        h('summary', {}, tl.mixHint ? '📌 Seu pedido (toque para mudar)' : '📌 Explicar o problema com as suas palavras'),
        mixHintBox(async () => {
          mix.open.hint = true; mix.ai = mix.ai ? { ...mix.ai, acts: [] } : null; mixRecompute(M); draw();
          if (mix.useAi && navigator.onLine && (tlState().mixHint || '').trim()) {
            toast('Pedindo à IA para ler o seu pedido…');
            try { await mixAskAi(M, tlState()); } catch (e) { mix.ai = { ...(mix.ai || { roles: new Map(), dicas: [] }), err: e.message }; }
            draw();
          }
          $('.mixsheet .mixcat')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }, '📌 Atender meu pedido'));
      kids.push(hintDet);
      // o que é cada som (a pessoa pode corrigir)
      const det = h('details', { class: 'pdet mixroles', open: !!mix.open.roles, ontoggle: (e) => { mix.open.roles = e.target.open; } },
        h('summary', {}, '🧩 O que é cada som (toque para corrigir)'),
        h('div', { class: 'mixrlist' }, tl.clips.filter((c) => mix.feats.has(c.id)).sort((a, b) => a.start - b.start).map((c) => h('label', { class: 'mixr' },
          h('span', { class: 'mixrn' }, mix.names.get(c.id)),
          h('select', { 'aria-label': 'O que é ' + mix.names.get(c.id), onchange: (e) => { c.mixRole = e.target.value; save(); mixRecompute(M); draw(); } },
            Object.entries(M.ROLES).map(([v, r]) => h('option', { value: v, selected: mix.roles.get(c.id) === v }, r.icon + ' ' + r.name)))))));
      kids.push(det);
      const hid = res.summary.hidden || 0;
      if (!res.items.length) kids.push(h('p', { class: 'mixok' }, hid ? '✓ Não achei nada novo para mudar. O que eu sugeri antes já foi aplicado (ou você deixou de lado).' : '✓ Não achei nada importante para mudar. A mistura está equilibrada.'));
      if (hid || mix.showAll) kids.push(h('div', { class: 'mixseen' },
        h('span', {}, mix.showAll ? 'Mostrando tudo, inclusive o que você já aplicou ou deixou de lado.' : `✓ ${hid} sugest${hid === 1 ? 'ão' : 'ões'} que você já aplicou ou deixou desmarcada${hid === 1 ? '' : 's'} não aparece${hid === 1 ? '' : 'm'} de novo. Se mexer no bloco, ele é revisto do zero.`),
        h('button', { class: 'chip small', type: 'button', onclick: () => { mix.showAll = !mix.showAll; mixRecompute(M); draw(); } }, mix.showAll ? 'Esconder de novo' : 'Ver todas de novo')));
      for (const [cat, info] of Object.entries(M.CATS)) {
        const list = cat === 'pedido' ? res.items.filter((it) => it.hint) : res.items.filter((it) => it.cat === cat && !it.hint);
        if (!list.length) continue;
        const allOn = list.every((it) => it.on);
        kids.push(h('section', { class: 'mixcat' },
          h('div', { class: 'row mixcath' }, h('h4', {}, `${info.icon} ${info.name}`), h('span', { class: 'grow' }),
            h('button', { class: 'chip small', type: 'button', onclick: () => { for (const it of list) it.on = !allOn; draw(); } }, allOn ? 'Desmarcar' : 'Marcar todos')),
          list.map((it) => {
            const c = it.clip && tl.clips.find((x) => x.id === it.clip);
            return h('div', { class: 'mixit' + (it.on ? ' on' : '') },
              h('label', { class: 'mixchk' }, h('input', { type: 'checkbox', checked: it.on, disabled: mix.phase === 'aplicado' || null, onchange: (e) => { it.on = e.target.checked; draw(); } }),
                h('span', {}, h('b', {}, it.title), h('small', {}, it.why))),
              c && (it.listen || it.cat === 'encaixe') ? h('div', { class: 'mixlis' },
                h('button', { class: 'chip small', type: 'button', onclick: () => mixListen(c, null) }, '🎧 Antes'),
                h('button', { class: 'chip small', type: 'button', onclick: () => mixListen(c, it.patch) }, '🎧 Depois')) : null,
              it.seek !== undefined ? h('div', { class: 'mixlis' }, h('button', { class: 'chip small', type: 'button', onclick: () => { playhead = it.seek; tlPlay(it.seek); } }, '▶ Ouvir esse trecho')) : null);
          })));
      }
      if (res.notes.length) kids.push(h('ul', { class: 'mixnotes hint small' }, res.notes.map((n) => h('li', {}, n))));
      const nOn = res.items.filter((it) => it.on).length;
      const abox = mixApplyBox();
      kids.push(h('div', { class: 'row fxsfoot' + (abox ? ' hasapply' : '') }, abox,
        mix.phase === 'aplicado'
          ? h('button', { class: 'btn primary', type: 'button', disabled: mix.apply?.st === 'aplicando' || null, onclick: () => mixAnalyze(draw) }, '🔁 Revisar de novo')
          : h('button', { class: 'btn primary', type: 'button', disabled: !nOn || null, onclick: () => mixApply(M, res, draw) }, `✓ Aplicar ${nOn} ajuste${nOn === 1 ? '' : 's'}`),
        h('span', { class: 'grow' }),
        mix.phase === 'aplicado' ? null : h('button', { class: 'btn small ghost', type: 'button', onclick: () => mixAnalyze(draw) }, '🔁 Ouvir de novo'),
        h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Fechar')));
    }
    body.replaceChildren(...kids.filter(Boolean));
  };
  const m = h('div', { class: 'modal fxsheet mixsheet', role: 'dialog', 'aria-label': 'Revisar mixagem', onclick: (e) => { if (e.target === m && !mix.job) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, h('h3', {}, '🎚 Revisar mixagem com IA'), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      body));
  document.addEventListener('keydown', esc);
  document.body.append(m);
  if (mix.phase === 'aplicado' && mix.apply?.st !== 'aplicando') { mix.phase = 'idle'; mix.apply = null; }
  mix.draw = draw;
  draw();
}

/** Aplica os ajustes marcados e confirma: aplicando (com progresso) → pronto, ou erro por bloco. */
async function mixApply(M, res, draw) {
  if (mix.apply?.st === 'aplicando') return;
  const adj = res.items.filter((it) => it.on).length;
  const A = mix.apply = { st: 'aplicando', adj, k: 0, n: 0, blocks: 0, errs: [], skipped: 0 };
  const own = draw; draw = () => (mix.draw || own)();
  draw();
  const env = { mastering: state.mastering };
  try {
    M.applyItems(tlState(), res.items, env);
  } catch (e) {
    console.warn(e);
    A.st = 'erro'; A.fatal = e?.message || String(e);
    draw();
    toast('✕ Não consegui aplicar a mixagem. Nada foi mudado.');
    return;
  }
  for (const it of res.items) it.applied = it.on && !env.skipped.includes(it);
  A.skipped = env.skipped.length;
  mix.phase = 'aplicado';
  if (timeline.playing) tlStop();
  tlChanged();
  const clips = env.touched.map((id) => tlState().clips.find((c) => c.id === id)).filter(Boolean);
  A.blocks = clips.length; A.n = clips.length;
  draw();
  // prepara o som de cada bloco já com os ajustes: só aí dá para dizer que está pronto
  let i = 0;
  const work = async () => {
    while (i < clips.length) {
      const c = clips[i++];
      try { await timeline.data(c); } catch (e) {
        console.warn(e);
        A.errs.push({ id: c.id, name: mix.names?.get(c.id) || c.name || 'Bloco', msg: e?.missing ? 'o áudio não está neste aparelho' : (e?.message || 'erro ao preparar o som') });
      }
      A.k++; draw();
    }
  };
  await Promise.all([work(), work()]);
  A.st = A.errs.length || A.skipped ? 'erro' : 'pronto';
  draw();
  const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (A.st === 'pronto') toastAct(`✓ Mixagem aplicada: ${s(adj, 'ajuste')} em ${s(A.blocks, 'bloco')}. Som pronto.`, 'Desfazer', undo);
  else toastAct(`⚠ Mixagem aplicada com ${s(A.errs.length + A.skipped, 'problema')}. Veja no painel.`, 'Desfazer', undo);
}

function mixApplyBox() {
  const A = mix.apply; if (!A) return null;
  const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (A.st === 'aplicando') {
    const pct = A.n ? Math.round((A.k / A.n) * 100) : 0;
    return h('div', { class: 'mixapply run', role: 'status', 'aria-live': 'polite' },
      h('b', {}, '⏳ Aplicando os ajustes…'),
      h('small', {}, A.n ? `Preparando o som com os ajustes: bloco ${Math.min(A.k + 1, A.n)} de ${A.n}. Pode fechar, continua sozinho.` : 'Mudando os blocos na linha do tempo…'),
      h('div', { class: 'mixbar' }, h('i', { style: `width:${pct}%` })));
  }
  if (A.st === 'pronto') return h('div', { class: 'mixapply ok', role: 'status', 'aria-live': 'polite' },
    h('b', {}, `✓ Deu certo! ${s(A.adj, 'ajuste')} aplicado${A.adj === 1 ? '' : 's'} em ${s(A.blocks, 'bloco')}.`),
    h('small', {}, 'O som já está pronto com as mudanças. Toque ▶ e compare no "Ouvir como". Se não gostar, ↶ Desfazer volta como era.'));
  return h('div', { class: 'mixapply err', role: 'alert' },
    h('b', {}, A.fatal ? '✕ Não deu certo. Nada foi mudado.' : `⚠ Aplicado, mas com ${s(A.errs.length + A.skipped, 'problema')}.`),
    A.fatal ? h('small', {}, `Motivo: ${A.fatal}. Tente "Revisar de novo".`) : null,
    A.skipped ? h('small', {}, `${s(A.skipped, 'ajuste')} não ${A.skipped === 1 ? 'pôde' : 'puderam'} ser aplicado${A.skipped === 1 ? '' : 's'}: o bloco foi apagado ou movido depois da revisão. Toque em "Revisar de novo".`) : null,
    A.errs.length ? h('ul', {}, A.errs.map((e) => h('li', {}, `${e.name}: ${e.msg}`))) : null,
    !A.fatal && A.blocks > A.errs.length ? h('small', {}, A.blocks - A.errs.length === 1 ? 'O outro bloco ficou pronto com os ajustes.' : `Os outros ${A.blocks - A.errs.length} blocos ficaram prontos com os ajustes.`) : null,
    !A.fatal ? h('small', {}, 'Os ajustes ficaram salvos. Se esse bloco não tocar, use ↶ Desfazer ou "Revisar de novo".') : null);
}

// ---------- compositor: um pedido em texto vira a linha do tempo inteira
const COMPOSE_EXAMPLES = [
  { t: '🌙 Sono profundo · 30 min', v: 'Composição instrumental de 30 minutos para sono profundo, atmosfera etérea e acolhedora. Drone harmônico suave com frequências graves entre 100 e 200 Hz e camadas sutis em 432 Hz. Chuva leve, vento suave, água corrente e pássaros muito distantes, em volume baixo com entradas e saídas graduais. Tigelas tibetanas com ressonâncias longas, handpan com notas espaçadas, flauta de bambu lenta e piano com poucas notas cristalinas. Reverberação ampla, ecos profundos, sem batidas, sem picos ou silêncios.' },
  { t: '🧘 Meditação tibetana · 20 min', v: 'Meditação de 20 minutos em estilo tibetano, com drone grave contínuo, tigelas tibetanas espaçadas, sinos dos ventos suaves, vento nas folhas e flauta de bambu bem lenta. Reverberação ampla e transições muito suaves.' },
  { t: '📚 Estudo com chuva · 60 min', v: 'Música calma de 60 minutos para estudar e focar, com chuva na janela, piano suave, harpa e textura atmosférica leve. Sem batidas marcadas, volume uniforme.' },
  { t: '🕉️ Mantra hindu · 30 min', v: 'Meditação de mantra hindu de 30 minutos. Tanpura em drone contínuo afinada em 136,1 Hz (OM), mantra OM suave ao fundo, kirtan Hare Krishna com harmônio bem distante entrando e saindo, sinos de templo em Rishikesh de vez em quando, sitar lento, flauta bansuri com notas longas e harmônio em textura. Fonte de jardim ao fundo. Reverberação ampla, sem batidas, transições muito suaves.' },
  { t: '📿 Canto budista · 30 min', v: 'Meditação budista de 30 minutos com monges budistas cantando sutras ao fundo, drone grave contínuo, tigelas tibetanas com ressonâncias longas, gongo espaçado, trompa tibetana distante, vento suave e shakuhachi lento. Reverberação de templo, sem batidas.' },
  { t: '✨ Gnóstico · 30 min', v: 'Composição contemplativa gnóstica de 30 minutos, mística e luminosa. Coro etéreo em textura contínua, órgão de igreja bem distante, sinos tubulares espaçados, drone em 432 Hz, lareira bem baixinho, chuva leve ao longe. Reverberação de catedral, ecos profundos, sem batidas.' },
  { t: '🥁 Xamânico · 20 min', v: 'Jornada xamânica de 20 minutos ao redor da fogueira. Tambor xamânico meditativo constante, fogueira crepitando, didgeridoo em drone, flauta nativa com melodias lentas, noite de verão com grilos e vento suave nas árvores. Reverberação natural, clima de ritual.' },
  { t: '⛩️ Templo zen · 20 min', v: 'Meditação zen de 20 minutos em um templo japonês: canto em uníssono com sino ao fundo, fonte de jardim, bambuzal ao vento, shakuhachi bem lento, tigelas de cristal espaçadas e kalimba com poucas notas. Reverberação ampla, sem batidas.' },
  { t: '🌊 Mar e ocarina · 15 min', v: 'Relaxamento de 15 minutos com mar calmo ao longe, brisa suave, ocarina com melodias lentas, kalimba com poucas notas e pad etéreo.' },
];
let composing = null, composeLast = null;

// ---------- "Compor com IA": variar o som atual / combinar com um instrumento / criar do zero (v1.49)
const PADISH = /pad|coro|choir|orgao|organ|harmon|tanpura|drone|cordas|strings|textur/i;
/** Papel de um instrumento na composição (lead, soft, bowl, pad) pelo nome e pela faixa. */
function papelOf(id, trackName = '', pat = '') {
  if (/textura/i.test(trackName) || pat === 'drone' || PADISH.test(id)) return 'pad';
  if (/segunda voz/i.test(trackName)) return 'soft';
  if (/tigela|tacas|sinosTub|gongo|bowl/i.test(id)) return 'bowl';
  return 'lead';
}
/** Briefing a partir do que já está na linha do tempo (mesmos instrumentos e sons). */
function briefFromTimeline(tl) {
  const prev = tl.composeBrief;
  const b = prev ? JSON.parse(JSON.stringify(prev)) : { titulo: '', objetivo: 'relax', afinacao: 440, droneHz: [], droneFaixa: null, camadasHz: [], natureza: [], instrumentos: [], reverb: null, eco: null, batidas: false, distantes: [] };
  b.minutos = Math.max(1, Math.min(120, Math.round(totalLen(tl) / 60) || b.minutos || 10));
  b.tom = tl.key ?? b.tom;
  if (prev) return b; // já sabemos exatamente como foi composta
  const trName = (c) => tl.tracks.find((t) => t.id === c.track)?.name || '';
  const nat = new Map(), ins = new Map();
  for (const c of tl.clips) {
    if (c.kind === 'som') {
      if (c.ref === 'droneHz') { if (c.params?.freq && b.droneHz.length < 3) b.droneHz.push(+c.params.freq); continue; }
      if (c.ref === 'tomSuave') { if (c.params?.freq && b.camadasHz.length < 4) b.camadasHz.push(+c.params.freq); continue; }
      if (!nat.has(c.ref)) nat.set(c.ref, { id: c.ref, distante: (c.fx?.lp ?? 1) < 0.65 });
    } else if (c.kind === 'inst' && c.inst) {
      if (c.inst.inst === 'kit') { if (!b.batidas && KITS[c.inst.kit]) b.batidas = { kit: c.inst.kit, db: -25, baixo: null }; continue; }
      if (c.inst.tune === 432) b.afinacao = 432;
      if (!ins.has(c.inst.inst)) ins.set(c.inst.inst, { inst: c.inst.inst, papel: papelOf(c.inst.inst, trName(c), c.inst.pat) });
    }
  }
  b.drone = b.droneHz.length > 0;
  b.natureza = [...nat.values()].slice(0, 8);
  b.instrumentos = [...ins.values()].filter((i) => INSTRUMENTS[i.inst]).slice(0, 7);
  return b;
}
/** Coloca o instrumento escolhido no centro da composição. Devolve a nota explicativa. */
function focusBrief(brief, f) {
  if (f.kit) { brief.batidas = { ...(typeof brief.batidas === 'object' && brief.batidas ? brief.batidas : { db: -25, baixo: null }), kit: f.kit }; return `Composição montada em volta da batida "${KITS[f.kit]?.name || f.kit}".`; }
  const papel = papelOf(f.inst);
  const rest = (brief.instrumentos || []).filter((i) => i.inst !== f.inst);
  // o escolhido vira a voz principal; os outros leads viram segunda voz, para ele aparecer em todas as seções
  brief.instrumentos = papel === 'pad' ? [{ inst: f.inst, papel: 'pad' }, ...rest.filter((i) => i.papel !== 'pad')]
    : [{ inst: f.inst, papel: papel === 'bowl' ? 'bowl' : 'lead' }, ...rest.map((i) => (i.papel === 'lead' ? { ...i, papel: 'soft' } : i))];
  if (papel === 'bowl' && !brief.instrumentos.some((i) => i.papel === 'lead')) { const l = rest.find((i) => i.papel !== 'pad'); if (l) brief.instrumentos.push({ ...l, papel: 'lead' }); }
  brief.instrumentos = brief.instrumentos.slice(0, 6);
  return `Composição montada em volta de ${instLabel(f.inst)}: ${papel === 'pad' ? 'ele faz o fundo contínuo' : papel === 'bowl' ? 'ele marca os toques longos' : 'ele é a melodia principal em todas as seções'}, e os outros instrumentos e sons foram escolhidos para combinar com ele.`;
}
const instLabel = (id) => String(INSTRUMENTS[id] || id).replace(/^🎙️\s*/, '');
/** Variação leve: mantém blocos, volumes e efeitos; troca só as notas automáticas e as variações dos sons. */
function varyTimeline(tl) {
  const map = new Map(); const nw = (old) => { if (!map.has(old)) map.set(old, Math.floor(Math.random() * 1e9)); return map.get(old); };
  let n = 0, kept = 0;
  for (const c of tl.clips) {
    if (c.kind === 'som') { c.seed = nw('s' + c.seed) % 1e6; n++; }
    else if (c.kind === 'inst' && c.inst) { if (Array.isArray(c.inst.notes) && c.inst.notes.length) { kept++; continue; } c.inst.seed = nw('i' + c.inst.seed); n++; }
    else if (c.kind === 'musica' && c.music) { c.music.seed = nw('m' + c.music.seed); n++; }
  }
  return { n, kept };
}
/** Prepara o briefing para compor em volta das faixas atuais (v1.51). */
function keepPlan(brief, role) {
  const cur = tlState();
  // fica tudo o que não foi criado por uma composição anterior "em volta" (assim "Compor de novo" não acumula)
  const clips = cur.clips.filter((c) => !c.ai);
  const tids = new Set(clips.map((c) => c.track));
  const kept = JSON.parse(JSON.stringify({ tracks: cur.tracks.filter((t) => !t.ai || tids.has(t.id)), clips }));
  const len = totalLen({ ...cur, clips });
  brief.minutos = Math.max(1, Math.min(120, Math.ceil(len / 60)));
  brief.tom = cur.key ?? brief.tom;
  // faixas com ritmo/notas: a composição segue o mesmo andamento
  const rhythm = kept.clips.some((c) => ['inst', 'musica', 'proj', 'mix'].includes(c.kind));
  if (rhythm) brief.ajustes = { ...(brief.ajustes || {}), bpm: cur.bpm };
  const mine = new Set(kept.clips.filter((c) => c.kind === 'inst' && c.inst).map((c) => (c.inst.inst === 'kit' ? 'kit' : c.inst.inst)));
  brief.instrumentos = (brief.instrumentos || []).filter((i) => !mine.has(i.inst));
  if (mine.has('kit')) brief.batidas = false; // já tem batida: não põe outra
  const sounds = new Set(kept.clips.filter((c) => c.kind === 'som').map((c) => c.ref));
  brief.natureza = (brief.natureza || []).filter((n) => !sounds.has(n.id));
  return { role, kept, len, bpm: cur.bpm, rhythm, ids: new Set(kept.clips.map((c) => c.id)) };
}
/** Junta a composição nova com as faixas que já existiam. */
function mergeKept(res, keep) {
  const tl = res.tl;
  if (keep.role === 'principal') {
    // sua faixa é a principal: a composição vira acompanhamento (sem melodia própria competindo)
    const lead = new Set(tl.tracks.filter((t) => /^(Melodia|Segunda voz)$/.test(t.name)).map((t) => t.id));
    const rest = tl.clips.filter((c) => !lead.has(c.track));
    if (rest.length) { tl.clips = rest; tl.tracks = tl.tracks.filter((t) => !lead.has(t.id)); res.resumo.instrumentos = [...new Set(rest.filter((c) => c.kind === 'inst' && c.inst).map((c) => (c.inst.inst === 'kit' ? (KITS[c.inst.kit]?.name || 'Batida') : instLabel(c.inst.inst))))]; for (const k of Object.keys(res.meta.levels)) if (!rest.some((c) => c.id === k)) delete res.meta.levels[k]; }
  }
  for (const t of tl.tracks) t.ai = 1;
  for (const c of tl.clips) c.ai = 1;
  tl.tracks = [...keep.kept.tracks, ...tl.tracks];
  tl.clips = [...keep.kept.clips, ...tl.clips];
  // só áudio gravado/sons (sem notas): vale o andamento da composição (ex.: batida lenta pedida)
  if (res.tl.bpm && keep.bpm && keep.rhythm) tl.bpm = keep.bpm;
  const end = res.meta.T;
  res.notas.unshift(keep.role === 'principal'
    ? 'Sua faixa ficou como estava e é a voz principal: a IA compôs só o acompanhamento (fundo, sons, toques e ritmo) em volta dela, no mesmo tom e andamento.'
    : 'Sua faixa ficou como estava e virou uma parte da composição: a IA acrescentou melodia, fundo e sons que combinam com ela, no mesmo tom e andamento.');
  if (keep.len < end - 20) res.notas.push(`A composição tem ${fmtTime(end)} e suas faixas ${fmtTime(keep.len)}: estique ou repita seus blocos se quiser que elas toquem até o fim.`);
}
/** Ajusta o volume da composição em volta do volume da sua faixa (a sua não muda). */
function balanceAround(tl, keep, msMap) {
  let U = -Infinity;
  for (const c of tl.clips) if (keep.ids.has(c.id)) { const m = msMap.get(c.id); if (m > 1e-9) U = Math.max(U, 10 * Math.log10(m * (c.vol || 0) ** 2)); }
  if (!Number.isFinite(U)) return;
  // referência da composição: melodia em ~-22 dB; a sua fica uns 6 dB acima (principal) ou no mesmo nível (parte)
  const want = U - (keep.role === 'principal' ? 6 : 1);
  const f = Math.min(2, Math.max(0.3, Math.pow(10, (want + 22) / 20)));
  for (const c of tl.clips) if (!keep.ids.has(c.id)) c.vol = +Math.min(1.5, c.vol * f).toFixed(4);
}
/** Instrumentos dos blocos marcados na linha do tempo (para "combinar com"). */
function selectedInsts(tl) {
  const ids = new Set([...msel, selClipId].filter(Boolean));
  const out = [];
  for (const c of tl.clips) if (ids.has(c.id) && c.kind === 'inst' && c.inst) {
    const v = c.inst.inst === 'kit' ? 'kit:' + c.inst.kit : c.inst.inst;
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

async function runCompose(desc, useAi, ui, pre = null, opts = {}) {
  const ctl = (composing = new AbortController());
  const C = await import('./composer.js');
  let brief = opts.brief ? JSON.parse(JSON.stringify(opts.brief)) : pre ? pre.brief : C.parseLocal(desc), aiNote = '';
  if (useAi && !pre && !opts.brief) {
    ui('Pedindo à IA para escolher os sons e o clima…', 0.05);
    try {
      const { ask } = await import('./ai.js');
      const txt = await ask(C.buildComposerPrompt(desc), { signal: ctl.signal, timeout: 35000 });
      const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      brief = C.mergeAi(brief, j);
      aiNote = 'A IA escolheu o clima e completou os detalhes; os números e sons que você citou foram respeitados.';
    } catch (e) {
      if (ctl.signal.aborted) throw e;
      aiNote = `A IA não respondeu agora (${e.message}). Montei só com a leitura do seu pedido, que funciona sem internet.`;
    }
  }
  if (ctl.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
  const focusNote = opts.focus ? focusBrief(brief, opts.focus) : '';
  // compor EM VOLTA das faixas que já existem (elas ficam como estão)
  const keep = opts.keep ? keepPlan(brief, opts.keep.role) : null;
  ui('Montando seções, camadas e transições…', 0.1);
  const res = C.compose(brief);
  if (focusNote) res.notas.unshift(focusNote);
  if (keep) mergeKept(res, keep);
  if (opts.brief) res.notas.unshift(opts.note || 'Nova versão com os mesmos instrumentos e sons: arranjo, notas e variações novas.');
  res.tl.composeBrief = JSON.parse(JSON.stringify(brief));
  if (pre) {
    res.notas.unshift(...pre.notas);
    if (brief.loud) { exp.loud = brief.loud; state.exp = { ...(state.exp || {}), loud: brief.loud }; res.notas.push(`Volume final do vídeo ajustado para ${brief.loud} LUFS na exportação.`); }
    // questionário: os sons já vêm das regras; a IA (opcional) só dá nome, título e descrição
    if (useAi) {
      ui('Pedindo à IA um nome, título e descrição…', 0.1);
      try {
        const [{ ask }, R] = await Promise.all([import('./ai.js'), import('./recipes.js')]);
        const txt = await ask(R.buildRecipePrompt(brief, res.resumo), { signal: ctl.signal, timeout: 20000 });
        const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
        if (j.titulo) res.resumo.titulo = brief.titulo = String(j.titulo).slice(0, 70);
        brief.titulo_youtube = String(j.titulo_youtube || '').slice(0, 100);
        brief.descricao_youtube = String(j.descricao_youtube || '').slice(0, 900);
        brief.tags = Array.isArray(j.tags) ? j.tags.slice(0, 15).map((x) => String(x).slice(0, 30)) : [];
        aiNote = 'Os sons seguiram as regras do questionário; a IA deu o nome, o título e a descrição.';
      } catch (e) {
        if (ctl.signal.aborted) throw e;
        aiNote = `A IA não respondeu agora (${e.message}); a música foi montada só pelas regras do questionário.`;
      }
    }
  }
  if (ctl.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
  if (timeline.playing) tlStop();
  if (engine.playing || engine.starting) { engine.stop(); updatePlayer(); }
  state.timeline = res.tl; playhead = 0; selClipId = null; selTrackId = res.tl.tracks[0]?.id; ed.auto = null;
  fitZoom(res.tl); save(); renderEditor();
  const datas = await timeline.prepare(res.tl, (k, n, c) => {
    if (ctl.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
    ui(`Gerando os sons ${k} de ${n}: ${clipName(c)}…`, 0.1 + 0.88 * (k / n));
  });
  // nivela o volume entre as seções com base no áudio real
  ui('Nivelando o volume entre as seções…', 0.99);
  const msMap = new Map(), pkMap = new Map();
  for (const c of res.tl.clips) {
    const d = datas.get(c.id); if (!d) continue;
    const [l, r] = d; let a = 0, k = 0, pk = 0;
    for (let i = 0; i < l.length; i += 16) { a += l[i] * l[i] + r[i] * r[i]; k += 2; }
    for (let i = 0; i < l.length; i++) { const x = Math.abs(l[i]), y = Math.abs(r[i]); if (x > pk) pk = x; if (y > pk) pk = y; }
    msMap.set(c.id, k ? a / k : 0); pkMap.set(c.id, pk);
  }
  // 1) cada bloco no volume do seu papel (medido no áudio real); 2) seções niveladas entre si
  for (const c of res.tl.clips) {
    const db = res.meta.levels[c.id], m = msMap.get(c.id);
    if (db === undefined || !(m > 1e-9)) continue;
    // sem picos: nenhum bloco passa de ~-6 dBFS sozinho
    c.vol = +Math.min(1.5, 0.42 / Math.max(1e-3, pkMap.get(c.id) || 0), Math.max(0.01, Math.pow(10, db / 20) / Math.sqrt(m))).toFixed(4);
  }
  C.levelSections(keep ? { ...res.tl, clips: res.tl.clips.filter((c) => !keep.ids.has(c.id)) } : res.tl, res.meta, (c) => msMap.get(c.id));
  if (keep) balanceAround(res.tl, keep, msMap);
  save();
  composing = null;
  queueWaves(res.tl); renderEditor();
  // projeto ainda sem nome próprio: ganha o título da composição
  const pm = curMeta();
  if (pm && /^(Novo projeto|Meu projeto)( \d+)?$/.test(pm.name)) { pm.name = uniqueName(res.resumo.titulo); updProjBtn(); flushProject(); }
  if (pre) import('./recipes.js').then((R) => R.remember(brief._combo));
  return (composeLast = { ...res, brief, aiNote });
}

function composeResult(res) {
  const R = res.resumo, b = res.brief;
  const copy = (txt) => { navigator.clipboard?.writeText(txt).then(() => toast('Copiado!')).catch(() => toast('Não consegui copiar')); };
  const li = (k, v) => (v ? h('li', {}, h('b', {}, k + ': '), v) : null);
  return h('div', { class: 'plan composeres' },
    h('b', {}, '✓ ' + R.titulo),
    h('ul', { class: 'clist' },
      li('Duração', `${fmtTime(R.duracao)} em ${R.secoes} seções de ~${fmtTime(R.secaoSeg)}, cada uma com variação nova`),
      li('Harmonia', `tom de ${R.tom}, escala ${R.escala}, afinação ${R.afinacao} Hz, ${R.bpm} BPM, clima ${R.tema}`),
      li('Natureza', R.natureza.join(', ')),
      li('Instrumentos', R.instrumentos.join(', ')),
      li('Linha do tempo', `${R.faixas} faixas e ${R.blocos} blocos, com entradas e saídas graduais`)),
    ...res.notas.map((n) => h('p', { class: 'hint' }, 'ℹ️ ' + n)),
    res.aiNote ? h('p', { class: 'hint' }, '🤖 ' + res.aiNote) : null,
    b.titulo_youtube ? h('div', { class: 'row' }, h('span', { class: 'hint' }, 'Título: ' + b.titulo_youtube), h('button', { class: 'chip', type: 'button', onclick: () => copy(b.titulo_youtube) }, 'Copiar')) : null,
    b.descricao_youtube ? h('div', { class: 'row' }, h('span', { class: 'hint' }, b.descricao_youtube), h('button', { class: 'chip', type: 'button', onclick: () => copy(b.descricao_youtube + (b.tags?.length ? '\n\n' + b.tags.map((t) => '#' + t.replace(/\s+/g, '')).join(' ') : '')) }, 'Copiar')) : null);
}

// questionário: objetivo → estilo → cultura → sons → detalhes (cada resposta pode ficar em "automático")
let RECIPES_MOD = null;
async function renderQuiz(box) {
  const R = RECIPES_MOD || (RECIPES_MOD = await import('./recipes.js'));
  state.quiz = { ...R.DEFAULT_ANSWERS, ...(state.quiz || {}) };
  const q = state.quiz;
  const set = (k, v) => { q[k] = v; delete q.receita; save(); renderQuiz(box); };
  const pickRow = (opts, k, auto = true) => h('div', { class: 'chips qchips' },
    ...(auto ? [h('button', { class: 'chip' + (q[k] === 'auto' ? ' on' : ''), type: 'button', onclick: () => set(k, 'auto') }, '🎲 A IA escolhe')] : []),
    ...Object.entries(opts).map(([v, o]) => h('button', { class: 'chip' + (q[k] === v ? ' on' : ''), type: 'button', onclick: () => set(k, v) }, (o.icon ? o.icon + ' ' : '') + (o.name || o))));
  const P = R.PURPOSES[q.objetivo] || R.PURPOSES.relax;
  const sonsAuto = !Array.isArray(q.sons) || q.sons.includes('auto');
  const toggleSom = (v) => {
    let s = sonsAuto ? [] : [...q.sons];
    s = s.includes(v) ? s.filter((x) => x !== v) : [...s, v];
    q.sons = s.slice(-4); delete q.receita; save(); renderQuiz(box);
  };
  const step = (n, title, hint, ...kids) => h('div', { class: 'qstep' }, h('div', { class: 'qhead' }, h('b', {}, `${n}. ${title}`), hint ? h('span', { class: 'hint' }, hint) : null), ...kids);
  // aviso do que foge das regras do objetivo
  const warn = [];
  const evitar = sonsAuto ? [] : q.sons.filter((s) => P.forbidSons.includes(s));
  if (evitar.length) warn.push(`${evitar.map((s) => R.SONS[s].name).join(', ')} costuma atrapalhar ${P.name.toLowerCase()}: vai ficar bem ao fundo.`);
  if (P.beats === 'nunca' && ['suave', 'marcada'].includes(q.batida)) warn.push(['meditacao', 'mantra', 'yoga'].includes(q.objetivo) ? 'Neste objetivo a batida vira percussão ritual bem baixa (tambor, tabla, damaru).' : `Para ${P.name.toLowerCase()} as batidas atrapalham: a música vai sair sem batida.`);
  if (q.cultura !== 'auto' && R.CULTURES[q.cultura]?.subs) warn.push(R.CULTURES[q.cultura].subs);
  box.replaceChildren(
    h('div', { class: 'qstep' }, h('div', { class: 'qhead' }, h('b', {}, 'Receitas prontas'), h('span', { class: 'hint' }, 'toque para preencher tudo; cada vez sai uma combinação diferente')),
      h('div', { class: 'chips qchips' }, ...R.RECIPES.map((rc) => h('button', { class: 'chip' + (q.receita === rc.id ? ' on' : ''), type: 'button', onclick: () => { state.quiz = { ...rc.a, sons: [...rc.a.sons], receita: rc.id }; save(); renderQuiz(box); } }, rc.icon + ' ' + rc.name)))),
    step(1, 'Para que é a música?', P.dica, pickRow(R.PURPOSES, 'objetivo', false)),
    step(2, 'Estilo', null, pickRow(R.STYLES, 'estilo')),
    step(3, 'Cultura ou tema', null, pickRow(R.CULTURES, 'cultura')),
    step(4, 'Sons de fundo', 'gravações reais; até 4', h('div', { class: 'chips qchips' },
      h('button', { class: 'chip' + (sonsAuto ? ' on' : ''), type: 'button', onclick: () => { q.sons = ['auto']; delete q.receita; save(); renderQuiz(box); } }, '🎲 A IA escolhe'),
      h('button', { class: 'chip' + (!sonsAuto && !q.sons.length ? ' on' : ''), type: 'button', onclick: () => { q.sons = []; delete q.receita; save(); renderQuiz(box); } }, '🔇 Nenhum'),
      ...Object.entries(R.SONS).map(([v, o]) => h('button', { class: 'chip' + (!sonsAuto && q.sons.includes(v) ? ' on' : '') + (P.forbidSons.includes(v) ? ' meh' : ''), type: 'button', onclick: () => toggleSom(v) }, o.icon + ' ' + o.name)))),
    step(5, 'Detalhes', `${P.bpm[0]}–${P.bpm[1]} BPM neste objetivo`,
      h('div', { class: 'qgrid' },
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Batida'), h('select', { onchange: (e) => set('batida', e.target.value) }, Object.entries(R.BATIDAS).map(([v, t]) => h('option', { value: v, selected: q.batida === v }, t)))),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Cantos'), h('select', { onchange: (e) => set('vozes', e.target.value) }, Object.entries(R.VOZES).map(([v, t]) => h('option', { value: v, selected: q.vozes === v }, t)))),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Duração'), h('select', { onchange: (e) => set('minutos', +e.target.value) }, [5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => h('option', { value: m, selected: +q.minutos === m }, m < 60 ? m + ' min' : m / 60 + (m === 60 ? ' hora' : ' horas'))))),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Afinação'), h('select', { onchange: (e) => set('afinacao', +e.target.value) }, [440, 432].map((f) => h('option', { value: f, selected: +q.afinacao === f }, f + ' Hz')))),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Elementos'), h('select', { onchange: (e) => set('elementos', e.target.value) }, [h('option', { value: 'auto', selected: q.elementos === 'auto' }, 'Automático (' + R.ELEMENTOS[P.elementos].name.split(' (')[0].toLowerCase() + ')'), ...Object.entries(R.ELEMENTOS).map(([v, o]) => h('option', { value: v, selected: q.elementos === v }, o.name))])),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'BPM'), h('input', { type: 'number', min: 40, max: 140, step: 1, placeholder: `auto (${P.bpm[0]}–${P.bpm[1]})`, value: q.bpm === 'auto' ? '' : q.bpm, onchange: (e) => set('bpm', e.target.value === '' ? 'auto' : Math.max(40, Math.min(140, Math.round(+e.target.value)))) })),
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Volume final'), h('select', { onchange: (e) => set('volume', e.target.value) }, Object.entries(R.VOLUMES).map(([v, t]) => h('option', { value: v, selected: String(q.volume) === v }, v === 'auto' ? `Automático (${P.loud} LUFS)` : t)))))),
    step(6, 'Frequências', 'opcional; binaural só funciona com fones',
      h('div', { class: 'chips qchips' }, ...Object.entries(R.FREQ_TIPOS).map(([v, t]) => h('button', { class: 'chip' + (q.freqTipo === v ? ' on' : ''), type: 'button', onclick: () => set('freqTipo', v) }, t))),
      q.freqTipo !== 'nenhuma' ? h('div', { class: 'qgrid' },
        q.freqTipo !== 'tom' ? h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Onda / pulso'), h('select', { onchange: (e) => set('onda', e.target.value) }, Object.entries(R.ONDAS).map(([v, o]) => h('option', { value: v, selected: q.onda === v }, o.name)))) : null,
        q.freqTipo !== 'tom' && q.onda === 'livre' ? h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Pulso (Hz)'), h('input', { type: 'number', min: 0.5, max: 45, step: 0.1, value: q.ondaHz, onchange: (e) => set('ondaHz', Math.max(0.5, Math.min(45, +e.target.value || 6))) })) : null,
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Tom (portadora)'), h('select', { onchange: (e) => set('portadora', e.target.value) },
          h('option', { value: 'auto', selected: q.portadora === 'auto' }, 'No tom da música'),
          h('option', { value: 'hz', selected: q.portadora === 'hz' }, 'Hz que eu escolher'),
          ...[2, 3, 4].flatMap((o) => R.NOTAS_PT.map((n, k) => { const m = 12 * (o + 1) + k; return h('option', { value: 'n' + m, selected: q.portadora === 'n' + m }, `${n}${o} (${(+q.afinacao === 432 ? 432 : 440) * Math.pow(2, (m - 69) / 12) >= 100 ? ((+q.afinacao === 432 ? 432 : 440) * Math.pow(2, (m - 69) / 12)).toFixed(1) : ((+q.afinacao === 432 ? 432 : 440) * Math.pow(2, (m - 69) / 12)).toFixed(2)} Hz)`); })))),
        q.portadora === 'hz' ? h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Portadora (Hz)'), h('input', { type: 'number', min: 40, max: 1500, step: 0.01, value: q.portadoraHz, onchange: (e) => set('portadoraHz', Math.max(40, Math.min(1500, +e.target.value || 200))) })) : null,
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Volume da frequência'), h('select', { onchange: (e) => set('freqNivel', e.target.value) }, [['baixo', 'Baixo (por baixo da música)'], ['medio', 'Médio']].map(([v, t]) => h('option', { value: v, selected: q.freqNivel === v }, t))))) : null),
    step(7, 'Detalhes em texto (opcional)', 'soma às respostas acima',
      h('textarea', { rows: 3, class: 'composeta qextra', placeholder: 'Ex.: bem minimalista, piano com pouquíssimas notas, sem pássaros, drone em 136,1 Hz, 55 bpm, chuva bem distante…', value: q.extra || '', oninput: (e) => { q.extra = e.target.value; delete q.receita; save(); } })),
    ...warn.map((w) => h('p', { class: 'hint qwarn' }, 'ℹ️ ' + w)),
    h('p', { class: 'hint' }, 'O que ficar em 🎲 é sorteado dentro das regras do objetivo, e o app evita repetir combinações que você já usou. As frequências são só estética, sem promessa de efeito terapêutico.'));
}

// estúdio de instrumentos (canais, passos e piano roll) — carregado só quando abre
let studioOpen = null;
async function openStudioUI(at) {
  try {
    const m = await import('./studio.js');
    studioOpen?.close();
    studioOpen = m.openStudio({ h, state, engine, save, toast, stopPreviews, tlState, tlStop, totalLen, newId, newInstClip, fmtTime, openSoundMaker, db, saveAudio: pro.saveAudio, download,
      showTab: (t) => showTab(t), askEditorDest, startFreshProject, freshToast, onClose: () => { studioOpen = null; if (currentTab === 'editor') renderEditor(); } });
    if (typeof at === 'string') studioOpen.show(at);
  } catch (e) { console.error(e); toast('Não consegui abrir o estúdio: ' + e.message); }
}

// editar as notas de um bloco de instrumento da linha do tempo no Estúdio (piano roll + assistente de notas)
async function openClipNotes(c) {
  if (!c || c.kind !== 'inst') return;
  if (timeline.playing) tlStop();
  stopPreviews();
  try {
    const m = await import('./studio.js');
    studioOpen?.close();
    studioOpen = m.openStudio({ h, state, engine, save, toast, stopPreviews, tlState, tlStop, totalLen, newId, newInstClip, fmtTime, openSoundMaker, db, saveAudio: pro.saveAudio, download, clipEnd, clipName,
      editClip: c,
      afterApply: (n) => { if (n) { tlChanged(); toast(n > 1 ? `Notas atualizadas em ${n} blocos. ↶ Desfazer volta como estava.` : 'Notas do bloco atualizadas. ↶ Desfazer volta como estava.'); } },
      onClose: () => { studioOpen = null; if (currentTab === 'editor') renderEditor(); } });
  } catch (e) { console.error(e); toast('Abrindo o editor simples de notas.'); openRoll(c); }
}

function openComposer() {
  document.querySelector('.modal.composer')?.remove();
  const tl = tlState();
  const ta = h('textarea', { rows: 7, class: 'composeta', placeholder: 'Ex.: 30 minutos para dormir, com drone grave suave, chuva leve, pássaros distantes, tigelas tibetanas, handpan e piano com poucas notas…', value: state.composeDesc || '', oninput: (e) => { state.composeDesc = e.target.value; save(); } });
  let useAi = state.composeAi !== false;
  const prog = h('div', { class: 'cprog' }), bar = h('i', {});
  const progWrap = h('div', { class: 'cprogwrap', hidden: true }, h('div', { class: 'cbar' }, bar), prog);
  const out = h('div', {}, composeLast ? composeResult(composeLast) : null);
  const ui = (msg, p) => { progWrap.hidden = false; prog.textContent = msg; if (p !== undefined) bar.style.width = Math.round(p * 100) + '%'; };
  let mode = state.composeMode === 'texto' ? 'texto' : 'quiz';
  const quizBox = h('div', { class: 'quiz' });
  const textBox = h('div', {});
  // o que fazer: variar o que já existe, combinar com um instrumento ou criar do zero
  const hasClips = tl.clips.length > 0;
  let goal = state.composeGoal || (hasClips ? 'variar' : 'zero');
  if (goal === 'variar' && !hasClips) goal = 'zero';
  const selNow = selectedInsts(tl);
  if (selNow.length && !state.composeGoal) goal = 'combinar';
  let focus = selNow[0] || state.composeFocus || (INSTRUMENTS.rPiano ? 'rPiano' : Object.keys(INSTRUMENTS)[0]);
  let varMode = state.composeVar === 'arranjo' ? 'arranjo' : 'notas';
  let keepOn = hasClips && state.composeKeep !== false;
  let keepRole = state.composeKeepRole === 'parte' ? 'parte' : 'principal';
  const goalBox = h('div', { class: 'cgoals', role: 'radiogroup', 'aria-label': 'O que a IA deve fazer' });
  const goalExtra = h('div', { class: 'cgoalx' });
  const palette = () => {
    const b = briefFromTimeline(tlState());
    const ins = b.instrumentos.map((i) => instLabel(i.inst));
    const nat = b.natureza.map((x) => (SOUNDS.find((s) => s.id === x.id)?.name || x.id).replace(/^🎙️\s*/, ''));
    return [ins.length ? 'Instrumentos: ' + ins.join(', ') : null, nat.length ? 'Sons: ' + nat.join(', ') : null, b.batidas ? 'Batida: ' + (KITS[b.batidas.kit]?.name || '') : null].filter(Boolean).join(' · ') || 'Blocos da linha do tempo atual';
  };
  const focusSelect = () => {
    const types = availableTypes();
    const opt = (v, t) => h('option', { value: v, selected: v === focus }, t);
    const seen = new Set();
    return h('select', { 'aria-label': 'Instrumento escolhido', onchange: (e) => { focus = e.target.value; state.composeFocus = focus; save(); } },
      selNow.length ? h('optgroup', { label: 'Marcados na linha do tempo' }, selNow.map((v) => { seen.add(v); return opt(v, '✓ ' + (v.startsWith('kit:') ? '🥁 ' + (KITS[v.slice(4)]?.name || v) : instLabel(v))); })) : null,
      ...types.map((t) => h('optgroup', { label: t.icon + ' ' + t.name }, t.insts.filter((i) => INSTRUMENTS[i] && !seen.has(i)).map((i) => opt(i, instLabel(i))))));
  };
  const drawGoal = () => {
    const card = (v, icon, title, sub, dis) => h('button', { class: 'cgoal' + (goal === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': goal === v ? 'true' : 'false', disabled: !!dis,
      onclick: () => { goal = v; state.composeGoal = v; save(); drawGoal(); } }, h('span', { class: 'cgi' }, icon), h('span', {}, h('b', {}, title), h('small', {}, dis || sub)));
    goalBox.replaceChildren(
      card('variar', '🔁', 'Variar o som atual', 'mesmos instrumentos e sons, numa versão nova', hasClips ? null : 'a linha do tempo ainda está vazia'),
      card('combinar', '🎯', 'Compor em volta', hasClips ? 'mantém suas faixas e a IA cria o resto, com a sua como principal ou como parte' : 'escolha um instrumento e a IA monta o resto em volta dele'),
      card('zero', '✨', 'Criar do zero', 'uma composição nova pelo questionário ou texto'));
    if (goal === 'variar') {
      goalExtra.replaceChildren(
        h('p', { class: 'hint' }, '🎼 ' + palette()),
        h('div', { class: 'chips' }, ...[['notas', '🎲 Só trocar notas e variações'], ['arranjo', '🧩 Refazer o arranjo']].map(([v, t]) => h('button', { class: 'chip' + (varMode === v ? ' on' : ''), type: 'button', onclick: () => { varMode = v; state.composeVar = v; save(); drawGoal(); } }, t))),
        h('p', { class: 'hint' }, varMode === 'notas' ? 'Mantém os blocos, volumes, cortes e efeitos no lugar. Cada instrumento ganha notas novas e cada som uma variação nova. Notas que você editou à mão ficam como estão.'
          : 'Recompõe a linha do tempo com os mesmos instrumentos, sons e tom: seções, entradas, notas e variações novas. Substitui a linha do tempo atual (↶ Desfazer volta).'));
    } else if (goal === 'combinar' && hasClips && keepOn) {
      const mineC = tlState().clips.filter((c) => !c.ai);
      const names = [...new Set(mineC.map((c) => clipName(c)))].slice(0, 6);
      goalExtra.replaceChildren(
        h('div', { class: 'chips' }, ...[[true, '🧩 Manter minhas faixas e compor em volta'], [false, '🆕 Composição nova com um instrumento']].map(([v, t]) => h('button', { class: 'chip' + (keepOn === v ? ' on' : ''), type: 'button', onclick: () => { keepOn = v; state.composeKeep = v; save(); drawGoal(); } }, t))),
        h('p', { class: 'hint' }, '🎼 Suas faixas (ficam como estão): ' + names.join(', ') + (new Set(mineC.map((c) => clipName(c))).size > names.length ? '…' : '') + (tlState().clips.some((c) => c.ai) ? ' · o que a IA criou antes será trocado' : '')),
        h('div', { class: 'chips' }, ...[['principal', '⭐ A minha é a principal'], ['parte', '🎻 A minha é uma parte']].map(([v, t]) => h('button', { class: 'chip' + (keepRole === v ? ' on' : ''), type: 'button', onclick: () => { keepRole = v; state.composeKeepRole = v; save(); drawGoal(); } }, t))),
        h('p', { class: 'hint' }, keepRole === 'principal' ? 'A IA cria só o acompanhamento (fundo, sons da natureza, toques e ritmo), mais baixo que a sua faixa, sem outra melodia competindo.'
          : 'A IA cria a música completa, com melodia própria, e a sua faixa entra como mais um elemento, no mesmo volume.'),
        h('p', { class: 'hint' }, 'Tudo no mesmo tom e andamento do projeto. O resto (para que é, estilo, sons) segue o questionário ou o texto abaixo.'));
    } else if (goal === 'combinar') {
      goalExtra.replaceChildren(
        hasClips ? h('div', { class: 'chips' }, ...[[true, '🧩 Manter minhas faixas e compor em volta'], [false, '🆕 Composição nova com um instrumento']].map(([v, t]) => h('button', { class: 'chip' + (keepOn === v ? ' on' : ''), type: 'button', onclick: () => { keepOn = v; state.composeKeep = v; save(); drawGoal(); } }, t))) : null,
        h('label', { class: 'mini-ctl cfocus' }, h('span', { class: 'lbl' }, 'Instrumento'), focusSelect()),
        h('p', { class: 'hint' }, selNow.length ? 'Os instrumentos dos blocos marcados aparecem primeiro.' : 'Dica: marque um bloco de instrumento na linha do tempo antes de abrir e ele já vem escolhido.'),
        h('p', { class: 'hint' }, 'O resto (para que é, estilo, sons) segue o questionário ou o texto abaixo.'));
    } else goalExtra.replaceChildren();
    const showForm = goal !== 'variar';
    tabs.hidden = !showForm; quizBox.hidden = !showForm || mode !== 'quiz'; textBox.hidden = !showForm || mode !== 'texto';
    if (warnP) warnP.hidden = (goal === 'variar' && varMode === 'notas') || (goal === 'combinar' && keepOn);
    if (aiTog) aiTog.hidden = goal === 'variar';
    btn.textContent = composing ? 'Cancelar' : goal === 'variar' ? '🔁 Criar variação' : goal === 'combinar' ? (hasClips && keepOn ? '🎯 Compor em volta da minha faixa' : '🎯 Compor com ele') : composeLast ? '✨ Compor de novo' : '✨ Compor';
  };
  let warnP = null, aiTog = null;
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    if (composing) { composing.abort(); return; }
    if (goal === 'variar' && varMode === 'notas') {
      const r = varyTimeline(tlState());
      if (!r.n) { toast(r.kept ? 'Todos os instrumentos têm notas editadas à mão: escolha "Refazer o arranjo".' : 'Nada para variar.'); return; }
      if (timeline.playing) tlStop();
      tlChanged(); queueWaves(tlState());
      out.replaceChildren(h('div', { class: 'plan composeres' }, h('b', {}, '✓ Variação pronta'),
        h('p', { class: 'hint' }, `${r.n} ${r.n > 1 ? 'blocos ganharam' : 'bloco ganhou'} notas ou variações novas, com os mesmos instrumentos, sons, volumes e efeitos.` + (r.kept ? ` ${r.kept} ${r.kept > 1 ? 'blocos com notas editadas à mão ficaram' : 'bloco com notas editadas à mão ficou'} como estava.` : '') + ' Toque de novo para outra versão; ↶ Desfazer volta.')));
      listen.hidden = false;
      toast('Variação pronta. Toque ▶ para ouvir.');
      return;
    }
    let desc = '', pre = null, opts = {};
    if (goal === 'variar') opts = { brief: briefFromTimeline(tlState()) };
    else if (goal === 'combinar') opts = hasClips && keepOn ? { keep: { role: keepRole } } : { focus: focus.startsWith('kit:') ? { kit: focus.slice(4) } : { inst: focus } };
    if (goal === 'variar') desc = 'Nova versão com os mesmos instrumentos e sons';
    else if (mode === 'quiz') {
      const R = await import('./recipes.js');
      const C = await import('./composer.js');
      pre = R.buildBrief(state.quiz, { seed: Date.now(), history: R.loadHistory(), extra: state.quiz.extra?.trim() ? C.parseLocal(state.quiz.extra) : null });
      desc = R.describeAnswers(state.quiz, pre.brief);
    } else {
      desc = ta.value.trim(); if (desc.length < 8) { toast('Descreva a composição que você quer.'); return; }
      state.composeDesc = desc; save();
    }
    btn.textContent = 'Cancelar'; out.innerHTML = '';
    try {
      const res = await runCompose(desc, useAi && goal !== 'variar', ui, pre, opts);
      ui('Pronto! Toque ▶ para ouvir.', 1);
      out.append(composeResult(res));
      drawGoal();
      listen.hidden = false;
      toast('Composição pronta: ' + res.resumo.titulo);
    } catch (e) {
      composing = null;
      if (e.name === 'AbortError') ui('Cancelado. Use ↶ Desfazer para voltar à linha do tempo anterior.', 0);
      else { console.error(e); ui('Não deu certo: ' + e.message, 0); }
    }
    btn.textContent = goal === 'variar' ? '🔁 Outra variação' : goal === 'combinar' ? '🎯 Compor de novo' : '✨ Compor de novo';
  } }, '✨ Compor');
  const listen = h('button', { class: 'btn', type: 'button', hidden: !composeLast, onclick: () => { close(); tlStop(); playhead = 0; tlPlay(0); } }, '▶ Ouvir agora');
  textBox.append(
    h('p', { class: 'hint' }, 'Descreva a duração, o clima, os sons, os instrumentos, as frequências e os efeitos. O assistente monta a linha do tempo inteira: escolhe um tom para tudo, posiciona cada som em seções que vão mudando, cuida das entradas, saídas, volumes e efeitos. Depois você pode ajustar qualquer bloco.'),
    ta,
    h('div', { class: 'cexamples' }, h('span', { class: 'lbl' }, 'Exemplos:'), ...COMPOSE_EXAMPLES.map((x) => h('button', { class: 'chip small', type: 'button', onclick: () => { ta.value = x.v; state.composeDesc = x.v; save(); } }, x.t))));
  const tabs = h('div', { class: 'ctabs', role: 'tablist' });
  const setMode = (m) => {
    mode = m; state.composeMode = m; save();
    quizBox.hidden = m !== 'quiz'; textBox.hidden = m !== 'texto';
    tabs.replaceChildren(...[['quiz', '📋 Questionário'], ['texto', '✍️ Texto livre']].map(([v, t]) => h('button', { class: 'ctab' + (v === m ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': v === m, onclick: () => setMode(v) }, t)));
    if (m === 'quiz' && !quizBox.childElementCount) renderQuiz(quizBox);
  };
  setMode(mode);
  const close = () => { modal.remove(); document.removeEventListener('keydown', esc); renderEditor(); };
  aiTog = toggle('🤖 Usar a IA online (no questionário ela dá nome, título e descrição; no texto livre também escolhe sons e clima)', useAi, (v) => { useAi = v; state.composeAi = v; save(); });
  warnP = tl.clips.length ? h('p', { class: 'hint' }, '⚠️ Isso substitui a linha do tempo atual. Dá para voltar com ↶ Desfazer.') : null;
  drawGoal();
  const esc = (e) => { if (e.key === 'Escape' && !composing) { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', esc);
  const modal = h('div', { class: 'modal composer', role: 'dialog', 'aria-label': 'Compor com IA', onclick: (e) => { if (e.target === modal && !composing) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row' }, h('h3', {}, '✨ Compor com IA'), h('span', { class: 'grow' }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: () => { if (composing) composing.abort(); close(); } }, '✕')),
      h('p', { class: 'cgoalq' }, h('b', {}, 'O que você quer fazer?')), goalBox, goalExtra,
      tabs, quizBox, textBox,
      aiTog,
      warnP,
      h('div', { class: 'row' }, btn, listen),
      progWrap, out));
  document.body.append(modal);
  if (mode === 'texto') ta.focus();
}

// ---------- projeto (tom, andamento) e próximo passo, logo abaixo da linha do tempo
function projectBar(tl) {
  const act = (ic, t, fn, title, cls = '') => h('button', { class: 'btn small edact ' + cls, type: 'button', onclick: fn, title }, icon(ic), h('span', {}, t));
  const mv = h('input', { type: 'range', class: 'edvol', min: 0, max: 1, step: 0.01, value: state.master, 'aria-label': 'Volume geral', title: 'Volume geral',
    oninput: (e) => { const g = $('#master'); g.value = e.target.value; g.dispatchEvent(new Event('input')); } });
  return h('div', { class: 'projbar' },
    h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Tom'),
      h('select', { 'aria-label': 'Tom do projeto', onchange: (e) => { tl.key = +e.target.value; tlChanged(); } }, KEYS.map((k, i) => h('option', { value: i, selected: i === tl.key }, k)))),
    h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'BPM'),
      h('input', { type: 'number', class: 'bpmin', min: 40, max: 220, step: 1, value: tl.bpm, 'aria-label': 'Andamento do projeto', onchange: (e) => { pro.setBpm(e.target.value, tl); tlChanged(); replaySoon(200); } })),
    h('button', { type: 'button', class: 'btn small ghost tempob' + (tl.metro ? ' on' : ''), title: 'Metrônomo, compasso e achar o BPM batendo no ritmo', onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); pro.tempoMenu(r.left, r.bottom + 4); } }, (tl.metro ? '◉ ' : '') + (tl.sig || [4, 4]).join('/')),
    h('label', { class: 'mini-ctl edvolbox' }, icon('som'), mv),
    h('span', { class: 'grow' }),
    h('div', { class: 'edacts' },
      act('ia', 'Compor com IA', openComposer, 'Descreva o que você quer e a IA monta a linha do tempo', 'composebtn'),
      // a revisão da mixagem fica sempre à vista, com nome (pedido da Gênesis)
      act('mixagem', 'Revisar mixagem', () => (tl.clips.length ? openMixReview() : toast('Adicione sons na linha do tempo primeiro.')), 'A IA ouve as faixas e equilibra volume, encaixe, tempo, tom e graves/agudos', 'mixbtn'),
      act('ajustes', 'Mesa', () => pro.openMixer(), 'Mesa de mixagem: volume, equalizador, compressor, reverb e eco de cada faixa', 'mesabtn'),
      act('estudio', 'Estúdio', openStudioUI, 'Criar seus próprios sons: instrumentos, notas, ritmo e BPM', 'studiobtn'),
      act('video', 'Usar no vídeo', sendToVideo, 'Usar este som no vídeo (aba Vídeo)', 'primary')));
}

function newProjectFromEditor(tab = 'editor') {
  const prev = { id: curProj, name: curMeta()?.name || 'projeto anterior' };
  askName('Começar um projeto novo', uniqueName('Novo projeto'), async (v) => {
    const p = await newProject(v);
    showTab(typeof tab === 'string' ? tab : 'editor');
    freshToast({ prev, id: p.id, name: p.name }, 'Está tudo vazio para começar.');
  });
}

// ---------- janela de efeitos do som: só este bloco ou todas as cópias dele
const copyKey = (c) => c.kind + '|' + clipName(c);
function openFxSheet(c, scope = 'one') {
  document.querySelector('.modal.fxsheet')?.remove();
  const tl = tlState();
  const copies = () => tl.clips.filter((x) => x !== c && copyKey(x) === copyKey(c));
  const spread = () => { if (scope !== 'all') return; for (const x of copies()) x.fx = c.fx ? { ...c.fx, pan: x.fx?.pan || 0 } : (x.fx?.pan ? { pan: x.fx.pan } : null); };
  const body = h('div', { class: 'fxsbody' });
  const draw = () => {
    const box = body.closest('.modalbox'), y = box?.scrollTop || 0;
    body.innerHTML = '';
    requestAnimationFrame(() => { if (box) box.scrollTop = y; });
    const n = copies().length;
    body.append(
      n ? h('div', { class: 'fxscope' }, h('span', { class: 'lbl' }, 'Aplicar em'),
        chips([{ v: 'one', t: '🎯 Só neste bloco' }, { v: 'all', t: `🔁 Em todas as cópias (${n + 1})` }], scope, (v) => { scope = v; if (v === 'all') { spread(); save(); renderEditor(); replaySoon(); toast(`Efeitos copiados para ${n + 1} blocos iguais`); } draw(); }, 'small'))
        : h('p', { class: 'hint' }, 'Este som aparece só uma vez na linha do tempo.'),
      ...fxTab(c, ch),
      h('div', { class: 'grid2' },
        slider('Volume', c.vol, 0, 1.5, 0.01, (v) => { c.vol = v; if (scope === 'all') for (const x of copies()) x.vol = v; ch(); }, volFmt)));
  };
  function ch(re = false) {
    spread(); save();
    updateClipView(c); if (scope === 'all') for (const x of copies()) updateClipView(x);
    replaySoon();
    if (re) { draw(); renderEditor(); }
  }
  const close = () => { modal.remove(); document.removeEventListener('keydown', esc); endBypass(); fxUi.open.voz = false; renderEditor(); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', esc);
  const modal = h('div', { class: 'modal fxsheet', role: 'dialog', 'aria-label': 'Efeitos do som', onclick: (e) => { if (e.target === modal) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, h('h3', {}, '🎛 ' + clipName(c)), h('span', { class: 'grow' }),
        h('button', { class: 'icon-btn', type: 'button', title: 'Tocar / pausar', 'aria-label': 'Tocar ou pausar', onclick: () => (timeline.playing ? tlStop() : tlPlay(c.start)) }, '⏯'),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      body,
      h('div', { class: 'row fxsfoot' }, h('button', { class: 'btn primary', type: 'button', onclick: close }, 'Pronto'))));
  draw();
  document.body.append(modal);
}

// ---------- linha do tempo: cabeçalhos de faixa (mixer) + blocos
const TRACK_COLORS = ['#8fd3c7', '#b7a6ff', '#f5b6d0', '#ffe08a', '#7fb8ff', '#ffb38a', '#9be38f', '#e7a6ff'];
const trackColor = (tl, tr) => tr.color || TRACK_COLORS[tl.tracks.indexOf(tr) % TRACK_COLORS.length];

function trackHead(tl, tr, RH) {
  const anySolo = tl.tracks.some((t) => t.solo);
  const vol = h('input', { type: 'range', class: 'hvol', min: 0, max: 1.5, step: 0.01, value: tr.vol, 'aria-label': 'Volume de ' + tr.name, title: 'Volume da faixa',
    oninput: (e) => { tr.vol = +e.target.value; save(); redrawWaves(); }, onchange: () => { pushHistory(); if (timeline.playing) tlPlay(timeline.position() ?? playhead); } });
  const head = h('div', { class: 'trackhead' + (tr.id === selTrackId ? ' sel' : '') + (tr.mute || (anySolo && !tr.solo) ? ' quiet' : ''), style: `height:${RH}px;--tc:${trackColor(tl, tr)}`, 'data-track': tr.id,
    oncontextmenu: (e) => { e.preventDefault(); if (Date.now() - (head.lpAt || 0) < 900) return; trackMenu(e.clientX, e.clientY, tl, tr); },
    onclick: (e) => { if (e.target.closest('button,input')) return; if (Date.now() - (head.lpAt || 0) < 900) return; if (selMode || e.ctrlKey || e.metaKey || e.shiftKey) { toggleTrackSel(tr); return; } clearMulti(); selTrackId = tr.id; selClipId = null; renderEditor(); } },
  h('div', { class: 'threw' },
    h('span', { class: 'thandle', title: 'Arraste para subir ou descer a faixa', 'aria-label': 'Arrastar para mudar a ordem de ' + tr.name, role: 'button' }, '⠿'),
    h('button', { type: 'button', class: 'tcolor', style: `background:${trackColor(tl, tr)}`, title: 'Mudar a cor da faixa', 'aria-label': 'Cor de ' + tr.name,
      onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); colorPicker(r.left, r.bottom + 4, tl, tr); } }),
    h('button', { type: 'button', class: 'tname' + (tr.link ? ' tlinked' : ''), title: tr.link ? `Ligada à aba ${tr.link === 'music' ? 'Música' : 'Sons'} (${linkName(tr.link)})` : 'Selecionar faixa (Ctrl/Shift + clique marca todos os blocos dela)', onclick: (e) => { if (Date.now() - (head.lpAt || 0) < 900) return; if (selMode || e.ctrlKey || e.metaKey || e.shiftKey) { toggleTrackSel(tr); return; } clearMulti(); selTrackId = tr.id; selClipId = null; renderEditor(); } }, tr.link ? '🔗 ' : '', tr.name),
    h('button', { type: 'button', class: 'ms' + (tr.mute ? ' on m' : ''), title: tr.mute ? 'Ativar faixa' : 'Silenciar faixa (mute)', 'aria-label': 'Silenciar ' + tr.name, 'aria-pressed': String(!!tr.mute), onclick: () => { tr.mute = !tr.mute; tlChanged(); if (timeline.playing) tlPlay(timeline.position() ?? playhead); } }, 'M'),
    h('button', { type: 'button', class: 'ms' + (tr.solo ? ' on s' : ''), title: tr.solo ? 'Tirar do solo' : 'Ouvir só esta faixa (solo)', 'aria-label': 'Ouvir só ' + tr.name, 'aria-pressed': String(!!tr.solo), onclick: () => { tr.solo = !tr.solo; tlChanged(); if (timeline.playing) tlPlay(timeline.position() ?? playhead); } }, 'S')),
  h('div', { class: 'threw2' }, vol,
    h('button', { type: 'button', class: 'tmore', title: 'Opções da faixa (ou botão direito)', 'aria-label': 'Opções de ' + tr.name, onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); trackMenu(r.left, r.bottom + 4, tl, tr); } }, '⋯')));
  trackHeadGestures(head, tl, tr, RH);
  return head;
}
// alça ⠿: arrastar sobe/desce a faixa. Celular: segurar no nome também abre as opções.
function trackHeadGestures(head, tl, tr, RH) {
  const hd = head.querySelector('.thandle');
  let d = null;
  hd.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    try { hd.setPointerCapture(e.pointerId); } catch {}
    const heads = [...head.parentElement.querySelectorAll('.trackhead[data-track]')];
    d = { y: e.clientY, from: tl.tracks.indexOf(tr), to: tl.tracks.indexOf(tr), heads };
    head.classList.add('tdrag');
  });
  hd.addEventListener('pointermove', (e) => {
    if (!d) return;
    const dy = e.clientY - d.y;
    head.style.transform = `translateY(${dy}px)`;
    d.to = Math.max(0, Math.min(tl.tracks.length - 1, d.from + Math.round(dy / RH)));
    d.heads.forEach((x, i) => { x.classList.toggle('tdropA', i === d.to && d.to < d.from); x.classList.toggle('tdropB', i === d.to && d.to > d.from); });
  });
  const up = () => {
    if (!d) return;
    const { from, to, heads } = d; d = null;
    head.classList.remove('tdrag'); head.style.transform = '';
    heads.forEach((x) => x.classList.remove('tdropA', 'tdropB'));
    if (moveTrack(tl, from, to)) { selTrackId = tr.id; tlChanged(); toast('Faixa "' + tr.name + '" ' + (to < from ? 'subiu' : 'desceu')); }
  };
  hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
  hd.addEventListener('touchmove', (e) => { if (d && e.cancelable) e.preventDefault(); }, { passive: false });
  // toque e segure no nome da faixa (celular) = menu de opções
  let lp = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.target.closest('.thandle,.ms,.tmore,.tcolor,input')) return;
    const x = e.clientX, y = e.clientY;
    lp = { x, y, t: setTimeout(() => { lp = null; head.lpAt = Date.now(); try { navigator.vibrate?.(12); } catch {} popByTouch = true; trackMenu(x, y, tl, tr); }, 480) };
  });
  const cancel = (e) => { if (lp && (!e || e.type !== 'pointermove' || Math.abs(e.clientX - lp.x) + Math.abs(e.clientY - lp.y) > 8)) { clearTimeout(lp.t); lp = null; } };
  head.addEventListener('pointermove', cancel); head.addEventListener('pointerup', () => cancel()); head.addEventListener('pointercancel', () => cancel());
}

function timelineCard(tl, scrollX, scrollY0 = 0) {
  const T = totalLen(tl);
  const Z = tl.zoom, RH = rowH();
  const width = Math.max((T + 90) * Z, 900);
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => s * Z >= 60) || 1200;
  // marquinhas de segundo (e de décimo, com bastante zoom) para posicionar com precisão
  const ruler = h('div', { class: 'ruler' + (Z >= 5 ? ' secs' : '') + (Z >= 40 ? ' tenths' : ''), style: `width:${width}px;--sec:${Z}px`, title: 'Toque ou arraste para mover o cursor' });
  // arrastar na régua move o cursor (scrub)
  let scrub = null;
  const setHead = (e) => { const x = e.clientX - ruler.getBoundingClientRect().left; playhead = Math.max(0, x / Z); const hd = $('#tlHead'); if (hd) hd.style.left = playhead * Z + 'px'; const t = $('#tlTime'); if (t) t.textContent = `${fmtTime(playhead)} / ${fmtTime(totalLen(tl))}`; };
  ruler.addEventListener('pointerdown', (e) => { e.preventDefault(); ruler.setPointerCapture(e.pointerId); scrub = { was: timeline.playing }; if (timeline.playing) timeline.stop(); setHead(e); });
  ruler.addEventListener('pointermove', (e) => { if (scrub) setHead(e); });
  const endScrub = () => { if (!scrub) return; const was = scrub.was; scrub = null; if (was) tlPlay(playhead); else updateTlButtons(); };
  ruler.addEventListener('pointerup', endScrub); ruler.addEventListener('pointercancel', endScrub);
  if (!pro.rulerTicks(tl, Z, width, ruler)) for (let s = 0; s * Z < width; s += step) ruler.append(h('span', { style: `left:${s * Z}px` }, fmtTime(s)));
  const barPx = barSec(tl) * Z;
  const fine = (typeof tl.step === 'number' || tl.step === 'free') && Z >= 8;
  const lanes = h('div', { class: 'lanes' + (fine ? ' secgrid' : ''), style: `width:${width}px;--bar:${barPx}px;--sec:${Z * (typeof tl.step === 'number' && tl.step >= 0.5 ? tl.step : 1)}px` });
  const heads = h('div', { class: 'theads' },
    h('div', { class: 'rulerpad' }, h('button', { type: 'button', class: 'addtrack', title: 'Nova faixa', onclick: () => { const tr = { id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false }; tl.tracks.push(tr); selTrackId = tr.id; selClipId = null; tlChanged(); } }, '＋ Faixa'), helpBtn('ms')));
  tl.tracks.forEach((tr, ti) => {
    const lane = h('div', { class: 'lane' + (tr.id === selTrackId ? ' sel' : '') + (!trackAudible(tl, tr) ? ' muted' : ''), style: `height:${RH}px;--tc:${trackColor(tl, tr)}`, 'data-track': tr.id,
      onclick: (e) => {
        if (e.target !== lane || Date.now() - clipTapAt < 450) return;
        // toque no vazio: seleciona a faixa e leva o cursor até ali
        selTrackId = tr.id; selClipId = null; if (!selMode) msel.clear();
        playhead = Math.max(0, (e.clientX - lane.getBoundingClientRect().left) / Z);
        if (timeline.playing) tlPlay(playhead); else renderEditor();
      } });
    for (const c of tl.clips.filter((x) => x.track === tr.id)) lane.append(clipEl(c, ti));
    lanes.append(lane);
    heads.append(trackHead(tl, tr, RH));
    if (ed.auto && tr.id === selTrackId) { const a = autoLane(tl, tr, width); lanes.append(a.lane); heads.append(a.head); }
  });
  pro.decorateRuler(tl, Z, ruler, lanes);
  lanes.addEventListener('pointerdown', (e) => lassoStart(e, lanes));
  const nl = Math.round(RH * 0.75);
  lanes.append(h('div', { class: 'lane newlane', style: `height:${nl}px`, 'data-track': 'new' }, h('span', {}, 'Solte aqui para criar uma faixa nova')));
  heads.append(h('div', { class: 'trackhead newhead', style: `height:${nl}px` }));
  const head = h('div', { id: 'tlHead', class: 'tlhead', style: `left:${playhead * Z}px` });
  const scroll = h('div', { class: 'tlscroll' }, h('div', { class: 'tlinner', style: `width:${width}px` }, ruler, lanes, head));
  // Ctrl + roda do mouse (ou pinça no trackpad) = zoom; roda sobre a régua também
  scroll.addEventListener('wheel', (e) => {
    const onRuler = !!e.target.closest?.('.ruler');
    if (!e.ctrlKey && !e.metaKey && !onRuler) return;
    if (onRuler && !e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const x = e.clientX - scroll.getBoundingClientRect().left;
    const k = Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006);
    zoomBy(k, x);
  }, { passive: false });
  requestAnimationFrame(() => { scroll.scrollLeft = scrollX; scroll.scrollTop = scrollY0; });
  // PC: as faixas rolam para baixo dentro do quadro; os nomes acompanham
  scroll.addEventListener('scroll', () => { if (heads.scrollTop !== scroll.scrollTop) heads.scrollTop = scroll.scrollTop; }, { passive: true });
  heads.addEventListener('wheel', (e) => { if (scroll.scrollHeight > scroll.clientHeight + 1 && !e.ctrlKey) { scroll.scrollTop += e.deltaY; e.preventDefault(); } }, { passive: false });
  return h('section', { class: 'card tlcard' }, editDock(tl), h('div', { class: 'tlgrid' }, heads, scroll),
    h('p', { class: 'hint tlhint' }, tl.clips.length ? (matchMedia('(pointer: coarse)').matches
      ? 'Deslize para rolar. Toque num bloco para selecionar; toque e segure para mover. No bloco selecionado, puxe as bordas para aparar. Dois dedos (pinça) ou − ＋ dão zoom.'
      : 'Clique num bloco para editar volume e efeitos. Arraste o meio para mover, as bordas para aparar, e as bolinhas no topo para o fade. Ctrl + roda dá zoom.') : 'Espaço toca e pausa. Ctrl + roda do mouse dá zoom.'));
}

function autoLane(tl, tr, width) {
  const key = ed.auto, P = AUTO_PARAMS[key], Z = tl.zoom, H = 96;
  if (!tr.auto) tr.auto = {};
  const pts = (tr.auto[key] ||= []);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', width); svg.setAttribute('height', H); svg.classList.add('autosvg');
  const yOf = (v) => 8 + (1 - v) * (H - 16), vOf = (y) => Math.max(0, Math.min(1, 1 - (y - 8) / (H - 16)));
  const draw = () => {
    svg.innerHTML = '';
    const line = document.createElementNS(NS, 'polyline');
    const ps = pts.length ? [[0, yOf(pts[0].v)], ...pts.map((p) => [p.t * Z, yOf(p.v)]), [width, yOf(pts[pts.length - 1].v)]] : [[0, yOf(P.def)], [width, yOf(P.def)]];
    line.setAttribute('points', ps.map((p) => p.join(',')).join(' '));
    line.setAttribute('stroke', P.color); line.setAttribute('fill', 'none'); line.setAttribute('stroke-width', '2');
    svg.append(line);
    pts.forEach((p, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p.t * Z); c.setAttribute('cy', yOf(p.v)); c.setAttribute('r', 7); c.setAttribute('fill', P.color); c.dataset.i = i;
      svg.append(c);
    });
  };
  const label = (v) => key === 'vol' ? Math.round(v * 100) + '%' : key === 'lp' ? (lpFreq(v) >= 1000 ? (lpFreq(v) / 1000).toFixed(1) + ' kHz' : Math.round(lpFreq(v)) + ' Hz') : key === 'pan' ? panFmt((v - 0.5) * 2) : key === 'hp' ? (v < 0.003 ? 'desligado' : hzFmt(hpAuto(v))) : Math.round(v * 100) + '%';
  const tip = h('span', { class: 'autotip' });
  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    const rect = svg.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    let i = e.target.dataset?.i !== undefined ? +e.target.dataset.i : -1;
    if (i < 0) { pts.push({ t: Math.max(0, x / Z), v: vOf(y) }); pts.sort((a, b) => a.t - b.t); i = pts.findIndex((p) => p.t === Math.max(0, x / Z)); drag = { i, moved: true, isNew: true }; }
    else drag = { i, moved: false, x: e.clientX, y: e.clientY };
    draw(); tip.textContent = fmtTime(pts[i].t) + ' · ' + label(pts[i].v);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
    drag.moved = true;
    const rect = svg.getBoundingClientRect();
    const p = pts[drag.i]; p.t = Math.max(0, (e.clientX - rect.left) / Z); p.v = vOf(e.clientY - rect.top);
    const cur = p; pts.sort((a, b) => a.t - b.t); drag.i = pts.indexOf(cur);
    draw(); tip.textContent = fmtTime(cur.t) + ' · ' + label(cur.v);
  });
  const end = () => {
    if (!drag) return;
    if (!drag.moved) pts.splice(drag.i, 1);
    drag = null; draw(); pushHistory(); save();
    if (timeline.playing) tlPlay(timeline.position() ?? playhead);
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  draw();
  return {
    lane: h('div', { class: 'lane autolane', style: `height:${H}px` }, svg),
    head: h('div', { class: 'trackhead autohead', style: `height:${H}px` },
      h('span', { class: 'tname' }, '〰 ' + P.name), tip,
      h('button', { type: 'button', class: 'ms', 'aria-label': 'Apagar automação', title: 'Apagar automação', onclick: () => { tr.auto[key] = []; tlChanged(); } }, '✕')),
  };
}

function startCard(tl) {
  return h('section', { class: 'card startcard' }, h('h3', {}, 'Como você quer começar?'),
    h('p', { class: 'hint' }, 'A IA monta a música inteira a partir do que você descrever. Ou escolha sons no painel e arraste para as faixas.'),
    h('button', { class: 'btn primary', type: 'button', onclick: openComposer }, '✨ Compor com IA'),
    h('button', { class: 'btn', type: 'button', onclick: openStudioUI }, '🎛️ Criar no estúdio (notas, ritmo, BPM)'),
    h('button', { class: 'btn', type: 'button', onclick: () => {
      const [t1, t2, t3, t4] = tl.tracks.map((t) => t.id);
      tl.key = 2; tl.bpm = 64;
      const rain = newSoundClip('chuva', t1, 0); rain.reps = 6; rain.fadeIn = 5; rain.fadeOut = 8;
      const pad = newInstClip(instFromPreset({ ...presetById('med-pad'), theme: 'meditacao' }, tl, 11), t2, 0); pad.reps = 8; pad.fadeIn = 6;
      const fl = newInstClip(instFromPreset({ ...presetById('ind-bansuri-alap'), theme: 'indiano' }, tl, 7), t3, 30); fl.reps = 4; fl.fadeIn = 3;
      const gong = newFxClip('tigelaFx', t4 || t3, 0); gong.every = 45; gong.reps = 4;
      tl.clips.push(rain, pad, fl, gong); fitZoom(tl); tlChanged(); toast('Exemplo carregado. Toque ▶ Tocar.');
    } }, '✨ Carregar exemplo'));
}

// botões "Editar notas" para os blocos de instrumento de uma faixa
function trackNoteBtns(tl, tr, cls) {
  const list = tr ? tl.clips.filter((x) => x.track === tr.id && x.kind === 'inst').sort((a, b) => a.start - b.start) : [];
  if (!list.length) return [];
  const one = list.length === 1;
  return [h('div', { class: 'row tnotes' }, list.slice(0, 4).map((x) => h('button', { class: cls + ' notesbtn', type: 'button', onclick: () => { selClipId = x.id; openClipNotes(x); } },
    (x.inst.inst === 'kit' ? '🥁 Editar batidas' : '🎹 Editar notas') + (one ? '' : ' · ' + fmtTime(x.start)))))];
}
function trackCard(tl) {
  const tr = tl.tracks.find((t) => t.id === selTrackId);
  const list = tl.clips.filter((x) => x.track === tr.id), n = list.length;
  const replay = () => { pushHistory(); if (timeline.playing) tlPlay(timeline.position() ?? playhead); };
  return h('section', { class: 'card inspcard' },
    h('div', { class: 'insphead', style: `--tc:${trackColor(tl, tr)}` }, h('i', { class: 'dot' }), h('h3', {}, 'Faixa: ' + tr.name), h('span', { class: 'grow' }), h('small', { class: 'hint' }, n + (n === 1 ? ' bloco' : ' blocos'))),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Nome'), h('input', { type: 'text', value: tr.name, maxlength: 24, onchange: (e) => { tr.name = e.target.value || tr.name; tlChanged(); } })),
    h('div', { class: 'grid2' },
      slider('Volume da faixa', tr.vol, 0, 1.5, 0.01, (v) => { tr.vol = v; save(); redrawWaves(); replaySoon(600); }, volFmt),
      slider('Pan (esquerda ↔ direita)', tr.pan || 0, -1, 1, 0.01, (v) => { tr.pan = Math.abs(v) < 0.02 ? 0 : v; save(); replaySoon(600); }, panFmt)),
    h('div', { class: 'row' },
      toggle('Silenciar (M)', !!tr.mute, (v) => { tr.mute = v; tlChanged(); replay(); }),
      toggle('Solo (S)', !!tr.solo, (v) => { tr.solo = v; tlChanged(); replay(); })),
    h('div', { class: 'row swatches' }, h('span', { class: 'lbl' }, 'Cor'), TRACK_COLORS.map((col) => h('button', { type: 'button', class: 'swatch' + (trackColor(tl, tr) === col ? ' on' : ''), style: `background:${col}`, 'aria-label': 'Cor ' + col, onclick: () => { tr.color = col; tlChanged(); } }))),
    h('button', { class: 'btn', type: 'button', onclick: () => pro.openMixer(tr.id) }, '🎚 Abrir na mesa de mixagem'),
    ...trackNoteBtns(tl, tr, 'btn'),
    n ? h('div', { class: 'bsec fxpanel' }, h('span', { class: 'lbl' }, '🎛 Regular o som da faixa'),
      h('p', { class: 'hint' }, n > 1 ? `Vale para os ${n} blocos desta faixa. Para mexer em um só, toque nele na linha do tempo.` : 'Vale para o bloco desta faixa.'),
      ...manualFxMany(list, () => { save(); for (const x of list) updateClipView(x); replaySoon(600); }).els) : null,
    h('p', { class: 'hint' }, 'Toque 〰 Automação na barra para desenhar curvas de volume, filtro e reverb desta faixa ao longo do tempo.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { const i = tl.tracks.indexOf(tr); if (i > 0) { [tl.tracks[i - 1], tl.tracks[i]] = [tl.tracks[i], tl.tracks[i - 1]]; tlChanged(); } } }, '↑ Subir'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { const i = tl.tracks.indexOf(tr); if (i < tl.tracks.length - 1) { [tl.tracks[i + 1], tl.tracks[i]] = [tl.tracks[i], tl.tracks[i + 1]]; tlChanged(); } } }, '↓ Descer'),
      tl.tracks.length > 1 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => {
        if (!confirmInline(tr.name)) return;
        tl.clips = tl.clips.filter((x) => x.track !== tr.id); tl.tracks = tl.tracks.filter((x) => x !== tr); selTrackId = null; tlChanged();
      } }, '✕ Remover faixa') : null));
}

// ---------- painel de sons (navegador estilo estúdio)
const ed = { pane: 'sons', instMode: 'tipo', itype: 'flautas', iinst: null, auto: null, cat: 'amb', group: 'Chuva', theme: 'meditacao', fxGroup: 'Meditação', q: '', options: [], optQ: '', optBusy: null, optSrc: '', sm: { q: '', opts: [], src: '', busy: null } };
const libSeeds = new Map();
const rowH = () => (innerWidth >= 1000 ? 84 : 66);

function libSeed(key) { if (!libSeeds.has(key)) libSeeds.set(key, Math.floor(Math.random() * 1e9)); return libSeeds.get(key); }

function browserPanel(tl) {
  const cats = [['amb', '🌿', 'Ambientes'], ['fx', '✨', 'Efeitos'], ['inst', '🎻', 'Instrumentos'], ['mus', '🎹', 'Músicas'], ['mundo', '🌍', 'Sons do mundo'], ['meus', '🎙️', 'Meus áudios'], ['proj', '📁', 'Projetos'], ['ai', '🤖', 'Assistente']];
  const list = h('div', { class: 'blist' });
  const search = h('input', { type: 'search', class: 'bsearch', placeholder: 'Buscar som, instrumento ou efeito…', value: ed.q, 'aria-label': 'Buscar',
    oninput: (e) => { ed.q = e.target.value; fillList(); } });
  const tabs = h('div', { class: 'btabs', role: 'tablist' }, cats.map(([v, ic, t]) => h('button', { type: 'button', role: 'tab', class: 'btab' + (ed.cat === v ? ' on' : ''), 'aria-selected': ed.cat === v,
    onclick: () => { ed.cat = v; ed.q = ''; renderEditor(); } }, h('span', {}, ic), t)));
  const sub = h('div', {});
  function fillList() {
    list.innerHTML = ''; sub.innerHTML = '';
    const q = norm(ed.q.trim());
    if (q) { for (const it of allLibItems(tl)) if (norm(it.name + ' ' + (it.sub || '') + ' ' + (it.tags || '')).includes(q)) list.append(libItem(it)); if (!list.children.length) list.append(h('p', { class: 'hint' }, 'Nada encontrado. Experimente o Assistente para criar um som novo.')); return; }
    if (ed.cat === 'amb') {
      if (!VSOUNDS.some((s) => s.group === ed.group)) ed.group = 'Chuva';
      sub.append(chips(SOUND_GROUPS.filter((g) => VSOUNDS.some((s) => s.group === g)).map((g) => ({ v: g, t: g + ' ' + VSOUNDS.filter((s) => s.group === g).length })), ed.group, (v) => { ed.group = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, 'Loops longos e contínuos: chuva, mar, vento, ruídos… Ficam ótimos repetidos por horas.'));
      for (const it of ambItems(ed.group)) list.append(libItem(it));
    } else if (ed.cat === 'fx') {
      sub.append(chips([...new Set(EFFECTS.map((s) => s.group))].map((g) => ({ v: g, t: g })), ed.fxGroup, (v) => { ed.fxGroup = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, 'Sons pontuais que aparecem poucas vezes: um gongo a cada minuto, um trovão distante, uma transição.'));
      for (const it of fxItems(ed.fxGroup)) list.append(libItem(it));
    } else if (ed.cat === 'inst' && ed.instMode !== 'estilo') {
      const types = availableTypes();
      const ty = types.find((t) => t.id === ed.itype) || types[0];
      if (!ty.insts.includes(ed.iinst)) ed.iinst = ty.insts[0];
      sub.append(chips([{ v: 'tipo', t: '🎻 Por instrumento' }, { v: 'estilo', t: '🎨 Por estilo' }], 'tipo', (v) => { ed.instMode = v; fillList(); }, 'small modechips'),
        h('div', { class: 'typegrid' }, types.map((t) => h('button', { type: 'button', class: 'typetile' + (t.id === ty.id ? ' on' : ''), onclick: () => { ed.itype = t.id; ed.iinst = null; fillList(); } }, h('span', {}, t.icon), h('small', {}, t.name)))),
        chips(ty.insts.map((i) => ({ v: i, t: INSTRUMENTS[i] })), ed.iinst, (v) => { ed.iinst = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, `Variações de ${INSTRUMENTS[ed.iinst].replace('🎙️ ', '')} no tom ${KEYS[tl.key]} e ${tl.bpm} BPM do projeto. ▶ ouve, 🎲 sorteia outra frase, ＋ adiciona. 🎙️ = gravação real.`));
      for (const it of typeItems(tl, ty.id, ed.iinst)) list.append(libItem(it));
    } else if (ed.cat === 'inst') {
      sub.append(chips([{ v: 'tipo', t: '🎻 Por instrumento' }, { v: 'estilo', t: '🎨 Por estilo' }], 'estilo', (v) => { ed.instMode = v; fillList(); }, 'small modechips'));
      sub.append(chips([{ v: '_real', t: '🎙️ Instrumentos reais' }, ...Object.entries(THEMES).map(([v, t]) => ({ v, t: t.icon + ' ' + t.name }))], ed.theme, (v) => { ed.theme = v; fillList(); }, 'small'));
      if (ed.theme === '_real') list.append(h('p', { class: 'hint' }, '🎙️ Gravações de instrumentos de verdade (domínio público, CC0): sinos, taças, gongos, piano, sax, cordas, sopros e percussão. Já vêm dentro do app, sem conta e sem download manual.'));
      list.append(h('p', { class: 'hint' }, `Frases em loop no tom ${KEYS[tl.key]} e ${tl.bpm} BPM do projeto, para tudo combinar. Use 🎲 para ouvir outra variação.`));
      for (const it of instItems(tl, ed.theme)) list.append(libItem(it));
    } else if (ed.cat === 'mus') {
      list.append(h('p', { class: 'hint' }, 'Músicas completas (vários instrumentos juntos), compostas por código.'));
      for (const it of musItems()) list.append(libItem(it));
    } else if (ed.cat === 'mundo') {
      list.append(worldPanel());
    } else if (ed.cat === 'meus') {
      list.append(myAudioPanel());
    } else if (ed.cat === 'proj') {
      list.append(h('p', { class: 'hint' }, 'Seus outros projetos: o som inteiro de cada um entra como um bloco. Ótimo para juntar várias faixas num vídeo só. Se você mudar o projeto depois, o bloco acompanha.'));
      const items = projItems();
      if (!items.length) list.append(h('p', { class: 'hint' }, 'Você ainda não tem outros projetos salvos. Crie em 📁 Meus projetos.'));
      for (const it of items) list.append(libItem(it));
    } else {
      list.append(soundMakerPanel(tl), optionsPanel(tl), aiCard());
    }
  }
  fillList();
  return h('aside', { class: 'browser card' }, h('h3', {}, 'Sons'), search, tabs, sub, list);
}

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function ambItems(group) {
  return VSOUNDS.filter((s) => !group || s.group === group).map((s) => ({ key: 'amb:' + s.id, icon: s.icon, name: s.name, sub: s.group + ' · loop', tags: 'ambiente natureza',
    make: (t, st) => { const c = newSoundClip(s.id, t, st); c.seed = libSeed('amb:' + s.id) % 1e6; return c; } }));
}
function fxItems(group) {
  return EFFECTS.filter((e) => !group || e.group === group).map((e) => ({ key: 'fx:' + e.id, icon: e.icon, name: e.name, sub: `${e.group} · ${e.dur} s · pontual`, tags: 'efeito',
    make: (t, st) => { const c = newFxClip(e.id, t, st); c.seed = libSeed('fx:' + e.id) % 1e6; return c; } }));
}
const isRealPreset = (p) => /^r[A-Z]/.test(p.inst) || (p.inst === 'kit' && /^r[A-Z]/.test(Object.keys(KITS[p.kit]?.p[0] || {})[0] || ''));
function instItems(tl, theme) {
  if (theme === '_real') return Object.keys(LIBRARY).flatMap((th) => instItems(tl, th).filter((it) => it.real));
  return LIBRARY[theme].map((p) => {
    const key = 'inst:' + p.id;
    return { key, icon: THEMES[theme].icon, name: p.name, sub: instName(p) + ' · ' + PATTERNS[p.pat], tags: THEMES[theme].name + ' instrumento' + (isRealPreset(p) ? ' real gravado amostra' : ''), reroll: true, real: isRealPreset(p),
      make: (t, st) => newInstClip(instFromPreset({ ...p, theme }, tl, libSeed(key)), t, st) };
  });
}
function typeItems(tl, typeId, inst) {
  return variantsFor(typeId, inst).map((p) => {
    const key = 'tipo:' + p.id;
    return { key, icon: THEMES[p.theme]?.icon || '🎵', name: p.vname, sub: INSTRUMENTS[inst].replace('🎙️ ', '') + ' · ' + PATTERNS[p.pat], tags: INSTRUMENTS[inst] + ' instrumento ' + typeId, reroll: true, real: /^r[A-Z]/.test(inst),
      make: (t, st) => newInstClip(instFromPreset({ ...p, name: p.name }, tl, libSeed(key)), t, st) };
  });
}
function musItems() {
  const out = Object.entries(STYLES).map(([id, st]) => ({ key: 'mus:' + id, icon: '🎹', name: st.name, sub: st.uso, tags: 'música completa', reroll: true,
    make: (t, s) => newMusicClip(defaultMusic(id, libSeed('mus:' + id)), t, s) }));
  out.unshift({ key: 'mus:aba', icon: '🎼', name: 'Música da aba Música', sub: STYLES[state.music.style].name, make: (t, s) => newMusicClip(state.music, t, s) },
    { key: 'mus:mix', icon: '🎚️', name: 'Mistura atual da aba Sons', sub: state.presetName || 'Minha mistura', make: (t, s) => newMixClip(state, t, s) });
  return out;
}
function projItems() {
  return [...projIndex].filter((p) => p.id !== curProj).sort((a, b) => b.updated - a.updated).map((p) => ({ key: 'proj:' + p.id, icon: '📁', name: p.name,
    sub: `${fmtTime(projLen(p))} · ${p.clips ? p.clips + ' blocos' : 'Sons + Música'}`, tags: 'projeto meus projetos',
    make: (t, st) => newProjClip(p, projLen(p), t, st) }));
}
function allLibItems(tl) {
  const types = availableTypes();
  return [...ambItems(), ...fxItems(), ...Object.keys(LIBRARY).flatMap((th) => instItems(tl, th)), ...types.flatMap((t) => t.insts.flatMap((i) => typeItems(tl, t.id, i))), ...musItems()];
}

let auditionBtn = null;
function libItem(it) {
  const playBtn = h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Ouvir ' + it.name, title: 'Ouvir',
    onclick: (e) => { e.stopPropagation(); audition(playBtn, it.make(null, 0)); } }, '▶');
  const row = h('div', { class: 'litem', title: 'Arraste para a linha do tempo' },
    h('span', { class: 'handle', 'aria-hidden': 'true' }, '⠿'),
    h('span', { class: 'licon' }, it.icon),
    h('span', { class: 'ltxt' }, h('b', {}, it.name), it.sub ? h('small', {}, it.sub) : null),
    it.reroll ? h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Outra variação de ' + it.name, title: 'Outra variação',
      onclick: (e) => { e.stopPropagation(); if (it.onReroll) it.onReroll(); else libSeeds.set(it.key, Math.floor(Math.random() * 1e9)); if (auditionBtn === playBtn) auditionBtn = null; audition(playBtn, it.make(null, 0)); } }, '🎲') : null,
    playBtn,
    it.extra ? h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': it.extra.title + ': ' + it.name, title: it.extra.title, onclick: (e) => { e.stopPropagation(); it.extra.fn(); } }, it.extra.icon) : null,
    it.onDelete ? h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Apagar ' + it.name, title: 'Apagar', onclick: (e) => { e.stopPropagation(); it.onDelete(); } }, '✕') : null,
    h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Adicionar ' + it.name, title: 'Adicionar à faixa selecionada',
      onclick: (e) => { e.stopPropagation(); addFromLib(it.make); } }, '＋'));
  libDraggable(row, it);
  return row;
}

async function audition(btn, clip) {
  if (auditionBtn === btn) { stopPreviews(); return; }
  if (worldAudio && !worldAudio.paused) worldAudio.pause();
  if (auditionBtn) auditionBtn.textContent = '▶';
  auditionBtn = btn; btn.textContent = '…'; setBusy(true);
  try {
    const p = timeline.audition(clip);
    // espera a geração começar a tocar
    await new Promise((r) => setTimeout(r, 30));
    const done = p.then(() => { if (auditionBtn === btn) { btn.textContent = '▶'; auditionBtn = null; } });
    timeline.data(clip).then(() => { setBusy(false); if (auditionBtn === btn) btn.textContent = '■'; }).catch(() => {}); // o erro aparece pelo `done`
    await done;
  } catch (e) { console.error(e); toast('Não consegui gerar a prévia: ' + e.message); btn.textContent = '▶'; auditionBtn = null; }
  setBusy(false);
}

// ---------- Parar qualquer prévia (v1.14): botão flutuante + tecla Esc ----------
let worldPlayBtn = null;
const stopPill = h('button', { id: 'stopPrev', class: 'stopPrev', type: 'button', title: 'Parar a prévia (Esc)', 'aria-label': 'Parar a prévia', onclick: () => stopPreviews() }, '⏹ Parar prévia');
document.body.append(stopPill);
function previewActive() { return timeline.auditioning || !!(worldAudio && !worldAudio.paused); }
function updateStopPill() { stopPill.classList.toggle('show', previewActive()); }
function stopPreviews() {
  timeline.stopAudition();
  if (worldAudio && !worldAudio.paused) worldAudio.pause();
  if (worldPlayBtn) worldPlayBtn.textContent = '▶';
  if (auditionBtn) { auditionBtn.textContent = '▶'; auditionBtn = null; }
  setBusy(false);
  updateStopPill();
}
timeline.onAud = () => setTimeout(updateStopPill, 0);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && previewActive()) { e.preventDefault(); e.stopImmediatePropagation(); stopPreviews(); }
}, true);
/** Ouvir um bloco; se já houver prévia tocando, o mesmo botão para. */
function auditionToggle(c) { if (previewActive()) { stopPreviews(); return; } timeline.audition(c).catch((e) => toast('Não consegui gerar a prévia: ' + e.message)); }

function addFromLib(make) {
  const tl = tlState();
  const probe = make(selTrackId, 0);
  probe.start = probe.kind === 'efeito' ? Math.round(playhead * 4) / 4 : trackEnd(selTrackId);
  addClip(probe);
}

function libDraggable(row, it) {
  let st = null, ghost = null, marker = null, overLane = null;
  const clear = () => { ghost?.remove(); marker?.remove(); overLane?.classList.remove('drop'); ghost = marker = overLane = null; };
  row.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('button')) return;
    const handle = !!e.target.closest('.handle');
    if (e.pointerType !== 'mouse' && !handle) return; // no toque, arraste pela alça ⠿ (o resto rola a lista)
    e.preventDefault();
    row.setPointerCapture(e.pointerId);
    st = { x: e.clientX, y: e.clientY, moved: false };
  });
  row.addEventListener('pointermove', (e) => {
    if (!st) return;
    if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 6) return;
    if (!st.moved) { st.moved = true; ghost = h('div', { class: 'dragghost' }, it.icon + ' ' + it.name); document.body.append(ghost); }
    ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 8}px)`;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const lane = under?.closest?.('.lane');
    if (lane !== overLane) { overLane?.classList.remove('drop'); overLane = lane; lane?.classList.add('drop'); marker?.remove(); marker = null; }
    if (lane) {
      const tl = tlState();
      const x = e.clientX - lane.getBoundingClientRect().left;
      if (!marker) { marker = h('div', { class: 'dropmark' }); lane.append(marker); }
      marker.style.left = Math.max(0, x) + 'px';
      marker.dataset.t = fmtTime(Math.max(0, x / tl.zoom));
      // rola a linha do tempo perto das bordas
      const sc = lane.closest('.tlscroll'), r = sc.getBoundingClientRect();
      if (e.clientX > r.right - 40) sc.scrollLeft += 12; else if (e.clientX < r.left + 40) sc.scrollLeft -= 12;
    }
  });
  const end = (e) => {
    if (!st) return;
    const was = st; st = null;
    const lane = overLane;
    if (!was.moved) { clear(); return; }
    if (lane && e.type === 'pointerup') {
      const tl = tlState();
      let trackId = lane.dataset.track;
      if (trackId === 'new') { const tr = { id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false }; tl.tracks.push(tr); trackId = tr.id; }
      const x = e.clientX - lane.getBoundingClientRect().left;
      const c = it.make(trackId, 0);
      let s = Math.max(0, x / tl.zoom);
      s = c.kind === 'inst' ? Math.round(s / (60 / c.inst.bpm)) * (60 / c.inst.bpm) : Math.round(s * 4) / 4;
      c.start = s; selTrackId = trackId;
      clear();
      addClip(c);
      return;
    }
    clear();
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
}


// ---------- meus áudios: gravar e importar (só obra própria ou CC0)
let pendingAudio = null, rec = null;
const LICENSES = { proprio: 'Obra própria (gravação/composição minha)', cc0: 'CC0 1.0 — domínio público', pd: 'Domínio público' };
const licShort = (l) => (l === 'cc0' ? 'CC0' : l === 'pd' ? 'domínio público' : 'obra sua');

// ---------- Sons do mundo: gravações CC0 / domínio público do Wikimedia Commons
const world = { q: '', results: null, busy: false, err: '', saved: {} };
let worldAudio = null;
function worldPanel() {
  const wrap = h('div', { class: 'optpanel' });
  const draw = () => {
    wrap.replaceChildren();
    const inp = h('input', { type: 'text', placeholder: 'Ex.: singing bowl, tabla, sitar…', value: world.q, 'aria-label': 'Buscar no Wikimedia Commons',
      onkeydown: (e) => { if (e.key === 'Enter') go(inp.value); } });
    wrap.append(h('b', {}, '🌍 Sons do mundo (domínio público)'),
      h('p', { class: 'hint' }, 'Gravações reais do Wikimedia Commons. Só aparecem arquivos CC0 ou de domínio público: livres para monetizar, sem conta. Toque num instrumento, ouça com ▶ e salve com ＋. O autor e a licença ficam registrados.'),
      h('div', { class: 'row' }, inp, h('button', { class: 'btn', type: 'button', onclick: () => go(inp.value) }, '🔎 Buscar')));
    if (world.busy) wrap.append(h('p', { class: 'hint' }, '⏳ Procurando…'));
    else if (world.err) wrap.append(h('p', { class: 'hint' }, '⚠️ ' + world.err));
    else if (world.results) {
      wrap.append(h('small', { class: 'wgroup' }, `Resultados para "${world.q}" (${world.results.length})`));
      if (!world.results.length) wrap.append(h('p', { class: 'hint' }, 'Nenhuma gravação livre (CC0/domínio público) encontrada para esse termo. Tente outro nome, em inglês.'));
      const list = h('div', { class: 'opts' });
      for (const it of world.results) list.append(worldRow(it, draw));
      wrap.append(list);
    }
    for (const g of WORLD_GROUPS) {
      wrap.append(h('small', { class: 'wgroup' }, g.name),
        chips(g.items.map(([t, q]) => ({ v: q, t })), world.q, (v) => go(v), 'small'));
    }
  };
  const go = async (q) => {
    q = (q || '').trim(); if (!q) return;
    world.q = q; world.busy = true; world.err = ''; draw();
    try { world.results = await searchCommons(q); }
    catch (e) { world.results = null; world.err = navigator.onLine ? 'Não consegui falar com o Wikimedia Commons (' + e.message + ').' : 'Sem internet agora. A busca precisa de conexão; depois de salvos, os sons funcionam offline.'; }
    world.busy = false; draw();
  };
  draw();
  return wrap;
}
function worldRow(it, redraw) {
  const savedId = world.saved[it.title];
  if (savedId) {
    return libItem({ key: 'aud:' + savedId, icon: '🌍', name: it.name, sub: `salvo · ${it.licName} · arraste para a linha do tempo`,
      make: (t, s) => newAudioClip({ name: it.name, duration: world.savedDur?.[it.title] || 10 }, savedId, t, s) });
  }
  const mb = it.size ? (it.size / 1048576).toFixed(1) + ' MB' : '';
  const play = h('button', { class: 'icon-btn lbtn', type: 'button', title: 'Ouvir', 'aria-label': 'Ouvir ' + it.name, onclick: () => {
    if (worldAudio && worldAudio.dataset.t === it.title && !worldAudio.paused) { stopPreviews(); return; }
    stopPreviews();
    worldAudio = new Audio(it.mp3 || it.url); worldAudio.dataset.t = it.title; worldPlayBtn = play;
    worldAudio.onended = worldAudio.onpause = () => { play.textContent = '▶'; updateStopPill(); };
    worldAudio.onplay = updateStopPill;
    worldAudio.play().then(() => { play.textContent = '■'; }).catch((e) => toast('Não consegui tocar: ' + e.message));
  } }, '▶');
  const add = h('button', { class: 'icon-btn lbtn', type: 'button', title: 'Salvar nos meus áudios', 'aria-label': 'Salvar ' + it.name, onclick: async () => {
    if (it.size > 60 * 1048576) { toast('Arquivo grande demais (máx. 60 MB).'); return; }
    add.disabled = true; add.textContent = '⏳';
    try {
      const { blob, duration, type } = await downloadCommons(it);
      if (duration > 1800) throw new Error('áudio com mais de 30 minutos');
      const id = 'w' + Date.now();
      await db.set('audio', id, { name: it.name.slice(0, 60), type, blob, duration, license: it.license, source: it.page, author: it.author, added: Date.now(), commons: it.title });
      world.saved[it.title] = id; (world.savedDur ||= {})[it.title] = duration;
      toast('Salvo com a licença registrada (' + it.licName + ').'); redraw();
    } catch (e) { add.disabled = false; add.textContent = '＋'; toast('Não deu para salvar: ' + e.message, 6000); }
  } }, '＋');
  return h('div', { class: 'litem' },
    h('span', { class: 'licon', 'aria-hidden': 'true' }, it.license === 'cc0' ? '🆓' : '📜'),
    h('span', { class: 'ltxt' }, h('b', {}, it.name), h('small', {}, `${it.licName} · ${it.author}${mb ? ' · ' + mb : ''}`)),
    play, add);
}

async function audioDuration(blob) {
  const ctx = new OfflineAudioContext(1, 1, 48000);
  const ab = await ctx.decodeAudioData(await blob.arrayBuffer());
  return ab.duration;
}

async function importAudio(blob, name, own = false) {
  if (blob.size > 200 * 1024 * 1024) { toast('Arquivo muito grande (máx. 200 MB).'); return; }
  setBusy(true);
  try {
    const duration = await audioDuration(blob);
    if (duration > 1800) { toast('Use áudios de até 30 minutos.'); return; }
    pendingAudio = { blob, name: name.slice(0, 60), type: blob.type, duration, own };
    ed.cat = 'meus'; ed.q = ''; ed.pane = 'sons';
    renderEditor(); if (currentTab !== 'editor') showTab('editor');
  } catch (e) { toast('Não consegui ler este áudio: ' + e.message, 6000); }
  finally { setBusy(false); }
}

let recAsking = false;
async function toggleRec() {
  if (rec) { if (rec.mr.state !== 'inactive') rec.mr.stop(); return; }
  if (recAsking) return; // já está pedindo o microfone
  recAsking = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const mr = new MediaRecorder(stream);
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(rec?.iv); rec = null;
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      await importAudio(blob, 'Gravação ' + new Date().toLocaleString('pt-BR'), true);
    };
    rec = { mr, t0: Date.now(), iv: setInterval(() => { const b = $('#recBtn'); if (b) b.textContent = '■ Parar (' + fmtTime((Date.now() - rec.t0) / 1000) + ')'; }, 500) };
    mr.start(1000);
    renderEditor();
  } catch (e) { toast('Não consegui usar o microfone: ' + e.message, 6000); }
  finally { recAsking = false; }
}

function licenseForm() {
  const p = pendingAudio;
  const lic = { v: p.own ? 'proprio' : 'cc0' };
  const nm = h('input', { type: 'text', value: p.name, maxlength: 60, 'aria-label': 'Nome do áudio' });
  const src = h('input', { type: 'text', placeholder: 'Origem: link da página ou "gravado por mim"', value: p.own ? 'Gravado no Brisa Lab Studio' : '' });
  const au = h('input', { type: 'text', placeholder: 'Autor', value: p.own ? 'Eu' : '' });
  return h('div', { class: 'plan' },
    h('b', {}, 'Registrar licença: ' + fmtTime(p.duration)),
    h('p', { class: 'hint' }, 'Para publicar no YouTube com segurança, use só áudio seu ou CC0. Outras licenças não são aceitas aqui.'),
    nm,
    select('Licença', Object.entries(LICENSES).map(([v, t]) => ({ v, t })), lic.v, (v) => { lic.v = v; }),
    src, au,
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: async () => {
        if (lic.v === 'cc0' && !/\S{4,}/.test(src.value)) { toast('Para CC0, informe a origem (link da página do arquivo).'); return; }
        const id = 'a' + Date.now();
        try { await db.set('audio', id, { name: nm.value.trim() || p.name, type: p.type, blob: p.blob, duration: p.duration, license: lic.v, source: src.value.trim(), author: au.value.trim(), added: Date.now() }); }
        catch (e) { toast('Não consegui salvar o áudio: ' + quotaMsg(e), 7000); return; }
        pendingAudio = null; toast('Áudio salvo com a licença registrada.'); renderEditor();
      } }, 'Salvar áudio'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { pendingAudio = null; renderEditor(); } }, 'Descartar')));
}

function myAudioPanel() {
  const file = h('input', { type: 'file', accept: 'audio/*', class: 'hidden', onchange: async (e) => { const f = e.target.files[0]; if (f) await importAudio(f, f.name.replace(/\.[^.]+$/, '')); } });
  const list = h('div', { class: 'opts' });
  const wrap = h('div', { class: 'optpanel' },
    h('b', {}, 'Seus áudios'),
    h('p', { class: 'hint' }, 'Grave sua voz, mantras ou instrumentos, ou importe arquivos seus ou CC0. A licença de cada um fica registrada (veja "Licenças do projeto" em Exportar).'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, '📂 Importar'),
      h('button', { id: 'recBtn', class: 'btn' + (rec ? ' rec' : ''), type: 'button', onclick: toggleRec }, rec ? '■ Parar gravação' : '🎙️ Gravar'), file),
    pendingAudio ? licenseForm() : null, list);
  db.all('audio').then((items) => {
    for (const [id, it] of items.sort((a, b) => b[1].added - a[1].added)) {
      list.append(libItem({ key: 'aud:' + id, icon: it.license === 'proprio' ? '🎙️' : '🌐', name: it.name, sub: `${fmtTime(it.duration)} · ${licShort(it.license)}${it.commons ? ' · Wikimedia' : ''}`,
        make: (t, s) => newAudioClip(it, id, t, s),
        extra: { icon: '✂️', title: 'Separar partes (voz, bateria…)', fn: () => openSeparate({ audioId: id }) },
        onDelete: async () => {
          if ((state.scene.bg.mont?.aud || []).some((a) => a.ref === id)) { toast('Este áudio está na montagem do Vídeo. Tire de lá primeiro.'); return; }
          if (tlState().clips.some((c) => c.ref === id)) { toast('Este áudio está na linha do tempo. Apague os blocos primeiro.'); return; }
          if (smpRefs([tlState().clips, state.studio?.patterns]).includes(id)) { toast('Este áudio é o som de um instrumento seu neste projeto. Troque o instrumento antes de apagar.', 6000); return; }
          if (!pendingDelete.has(it.name)) { // outros projetos podem estar usando este áudio
            const used = [];
            for (const p of projIndex) { if (p.id === curProj) continue; const o = await db.get('kv', projKey(p.id)).catch(() => null); if ([...(o?.timeline?.clips || []), ...(o?.scene?.bg?.mont?.aud || [])].some((c) => c.ref === id) || smpRefs([o?.timeline?.clips, o?.studio?.patterns]).includes(id)) used.push(p.name); }
            if (used.length) { confirmInline(it.name); toast(`Este áudio é usado em: ${used.slice(0, 3).join(', ')}${used.length > 3 ? '…' : ''}. Se apagar, ele some de lá também. Toque de novo em ✕ para apagar.`, 7000); return; }
          }
          if (!confirmInline(it.name)) return;
          await db.del('audio', id); renderEditor();
        } }));
    }
    if (!items.length) list.append(h('p', { class: 'hint' }, 'Nenhum áudio ainda.'));
  });
  return wrap;
}

// ---------- Separar partes de um áudio (v1.58): voz, bateria, baixo, outros (IA HT-Demucs no aparelho)
const sep = { job: null, want: ['vocals', 'drums', 'bass', 'other'], join: false, engine: 'auto' };
let sepMod = null;
const loadSep = () => (sepMod ||= import('./audio/separate.js'));
const sepPill = h('button', { id: 'sepPill', class: 'sepPill', type: 'button', title: 'Ver a separação em andamento', onclick: () => sep.job && openSeparate(sep.job.src) });
document.body.append(sepPill);
function sepStatus() {
  const j = sep.job; if (!j) return '';
  const pc = Math.round((j.p || 0) * 100) + '%';
  if (j.phase === 'baixando') return `Baixando a IA (só na 1ª vez): ${pc}${j.mb ? ' de ' + Math.round(j.mb) + ' MB' : ''}`;
  if (j.phase === 'preparando') return 'Abrindo a IA…';
  if (j.phase === 'lendo') return 'Lendo o áudio…';
  if (j.phase === 'salvando') return 'Salvando as partes…';
  if (j.phase === 'conferindo') return 'Conferindo se a placa de vídeo separa certo (só na 1ª vez)…';
  if (j.phase === 'separando') return `Separando: ${pc}` + (j.eta != null && j.p > 0.02 ? ` · falta ~${fmtTime(Math.max(1, j.eta))}` : '') + (j.device === 'webgpu' ? ' · placa de vídeo' : '');
  return 'Preparando…';
}
function sepPaint() {
  sepPill.classList.toggle('show', !!sep.job && !document.querySelector('.modal.sepsheet'));
  sepPill.textContent = sep.job ? '✂️ ' + sepStatus() : '';
  const m = document.querySelector('.sepsheet .sepmsg'); if (m && sep.job) m.textContent = sepStatus();
  const b = document.querySelector('.sepsheet .sepbar i'); if (b && sep.job) b.style.width = Math.round((sep.job.phase === 'separando' ? sep.job.p : sep.job.phase === 'baixando' ? sep.job.p * 0.999 : 0) * 100) + '%';
}

/** src: { clip } (bloco do Editor) ou { audioId } (item de "Seus áudios"). */
async function openSeparate(src) {
  document.querySelector('.modal.sepsheet')?.remove();
  const id = src.clip ? src.clip.ref : src.audioId;
  const it = await db.get('audio', id);
  if (!it) { toast('Áudio não encontrado (foi apagado?)'); return; }
  const M = await loadSep();
  const cached = await M.modelCached();
  const close = () => { m.remove(); document.removeEventListener('keydown', esc); sepPaint(); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const body = h('div', { class: 'fxsbody sepbody' });
  const draw = () => {
    const running = !!sep.job;
    const mine = running && sep.job.id === id;
    const pick = (sid) => { const i = sep.want.indexOf(sid); if (i >= 0) sep.want.splice(i, 1); else sep.want.push(sid); sep.want.sort((a, b) => M.STEMS.findIndex((x) => x.id === a) - M.STEMS.findIndex((x) => x.id === b)); draw(); };
    body.replaceChildren(...[
      h('p', { class: 'hint' }, `A IA ouve "${it.name}" (${fmtTime(it.duration)}) e separa as partes da música. Roda no seu aparelho, grátis e sem conta.`),
      it.stemOf ? h('p', { class: 'hint warn' }, 'Este áudio já é uma parte separada. Separar de novo raramente melhora.') : null,
      h('div', { class: 'sepgrid', role: 'group', 'aria-label': 'Partes que você quer' }, M.STEMS.map((st) =>
        h('button', { type: 'button', class: 'sepopt' + (sep.want.includes(st.id) ? ' on' : ''), 'aria-pressed': String(sep.want.includes(st.id)), disabled: running || null, onclick: () => pick(st.id) },
          h('span', { class: 'sepic' }, st.icon), h('b', {}, st.name), h('small', {}, st.hint)))),
      h('div', { class: 'seg sepmode', role: 'radiogroup', 'aria-label': 'Como entregar' },
        h('button', { type: 'button', class: 'chip' + (!sep.join ? ' on' : ''), disabled: running || null, onclick: () => { sep.join = false; draw(); } }, '☰ Uma faixa para cada parte'),
        h('button', { type: 'button', class: 'chip' + (sep.join ? ' on' : ''), disabled: running || sep.want.length < 2 || null, onclick: () => { sep.join = true; draw(); } }, '⊕ Juntar numa faixa só')),
      h('p', { class: 'hint' }, sep.join && sep.want.length > 1
        ? `Vai criar 1 áudio "${it.name} (${M.joinLabel(sep.want)})". Para tirar um elemento, desmarque só ele (ex.: desmarque Voz para ficar com o instrumental).`
        : `Vai criar ${sep.want.length} áudio${sep.want.length > 1 ? 's' : ''}` + (src.clip ? ', cada um numa faixa nova logo abaixo, no mesmo ponto do bloco. O bloco original fica silenciado.' : ' em "Seus áudios".')),
      h('div', { class: 'seg sepmode', role: 'radiogroup', 'aria-label': 'Onde a IA trabalha' },
        h('button', { type: 'button', class: 'chip' + (sep.engine !== 'cpu' ? ' on' : ''), disabled: running || null, title: 'Usa a placa de vídeo quando ela separa certo (confere na 1ª vez)', onclick: () => { sep.engine = 'auto'; draw(); } }, '⚡ Automático'),
        h('button', { type: 'button', class: 'chip' + (sep.engine === 'cpu' ? ' on' : ''), disabled: running || null, title: 'Mais lento, mas não depende da placa de vídeo', onclick: () => { sep.engine = 'cpu'; draw(); } }, '🧠 Só o processador')),
      M.gpuVerdict() === 'bad' ? h('p', { class: 'hint small' }, '⚠️ A placa de vídeo deste aparelho separou errado num teste, então o app usa o processador (mais lento, mas certo). ',
        h('button', { type: 'button', class: 'linkbtn', disabled: running || null, onclick: () => { M.resetGpuVerdict(); toast('A placa de vídeo será testada de novo na próxima separação'); draw(); } }, 'Testar a placa de novo')) : null,
      h('p', { class: 'hint small' }, (cached ? '✓ IA já baixada (funciona sem internet). ' : `Na 1ª vez baixa a IA (~${M.SEP_MODEL_MB} MB, precisa de internet); depois fica guardada. `)
        + 'Leva alguns minutos (no celular, mais); pode fechar esta janela e continuar usando o app.'),
      h('p', { class: 'hint small' }, '⚖️ Use só em áudio seu ou CC0. Separar a música de outra pessoa não a torna sua: o YouTube continua reconhecendo (Content ID).'),
      running ? h('div', { class: 'sepprog' },
        h('div', { class: 'sepbar' }, h('i', {})),
        h('p', { class: 'hint sepmsg' }, mine ? sepStatus() : 'Já há outra separação em andamento. Espere ela terminar.')) : null,
      h('div', { class: 'row fxsfoot' },
        running
          ? h('button', { class: 'btn ghost danger', type: 'button', onclick: () => { sep.job?.ctrl.abort(); } }, '■ Cancelar')
          : h('button', { class: 'btn primary', type: 'button', disabled: !sep.want.length || null, onclick: () => runSeparate(src, id, it, M, draw) }, '✂️ Separar'),
        h('span', { class: 'grow' }),
        !running && cached ? h('button', { class: 'btn small ghost', type: 'button', title: 'Libera ~' + M.SEP_MODEL_MB + ' MB; baixa de novo quando usar', onclick: async () => { await M.deleteModel(); toast('IA de separação apagada do aparelho'); close(); } }, '🗑 Apagar a IA') : null,
        h('button', { class: 'btn ghost', type: 'button', onclick: close }, running ? 'Continuar em segundo plano' : 'Fechar'))].filter(Boolean));
    sepPaint();
  };
  const m = h('div', { class: 'modal fxsheet sepsheet', role: 'dialog', 'aria-label': 'Separar partes do áudio', onclick: (e) => { if (e.target === m) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, h('h3', {}, '✂️ Separar partes'), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      body));
  m.redraw = draw;
  document.addEventListener('keydown', esc);
  document.body.append(m);
  draw();
}

async function runSeparate(src, id, it, M, draw) {
  if (sep.job) return;
  const want = [...sep.want], join = sep.join && want.length > 1;
  const ctrl = new AbortController();
  sep.job = { id, src, ctrl, phase: 'lendo', p: 0 };
  const redraw = () => document.querySelector('.modal.sepsheet')?.redraw?.();
  redraw();
  try {
    const out = await M.separateAudio(it.blob, { want, join, engine: sep.engine, signal: ctrl.signal, onProgress: (e) => {
      if (e.phase === 'gpu') { if (!e.ok) toast('A placa de vídeo separou errado; continuando no processador (mais lento, mas certo).', 6000); return; }
      Object.assign(sep.job, e); sepPaint();
    } });
    sep.job.phase = 'salvando'; sepPaint();
    const made = [];
    const parts = join ? [['mix', M.joinLabel(want), '🎚️']] : want.map((w) => [w, M.stemInfo(w).name, M.stemInfo(w).icon]);
    const n = out.stems[parts[0][0]][0].length;
    for (const [k, label, icon] of parts) {
      const aid = 'a' + Date.now() + k;
      const rec = { name: `${it.name} (${label})`.slice(0, 60), type: 'audio/wav', blob: M.stemWav(out.stems[k]), duration: n / M.SEP_SR,
        license: it.license, source: `Separado de "${it.name}" com a IA HT-Demucs (MIT)` + (it.source ? ' · origem: ' + it.source : ''), author: it.author || '',
        added: Date.now(), stemOf: id, stem: join ? want.join('+') : k };
      await db.set('audio', aid, rec);
      made.push({ aid, rec, label, icon });
    }
    // partes que saíram quase mudas (a música pode não ter esse instrumento)
    const quiet = parts.filter(([k]) => (out.level?.[k] ?? 0) < -40).map(([, label]) => label.toLowerCase());
    const allQuiet = quiet.length === parts.length;
    let where = 'em "Seus áudios"';
    const c = src.clip && tlState().clips.find((x) => x.id === src.clip.id);
    if (c) {
      stemsToTimeline(c, made, !allQuiet); // tudo mudo: o original continua tocando
      where = (made.length > 1 ? 'em faixas novas abaixo do bloco' : 'numa faixa nova abaixo do bloco') + (allQuiet ? '' : ' (o original ficou silenciado)');
    } else if (currentTab === 'editor') renderEditor();
    const how = out.device === 'webgpu' ? 'placa de vídeo' : 'processador';
    let msg = `Pronto ✓ ${made.length > 1 ? made.length + ' partes' : '1 áudio'} ${where} · ${fmtTime(out.secs)} no ${how}.`;
    if (quiet.length) { const nm = quiet.join(', '); msg += ` ⚠️ ${nm[0].toUpperCase() + nm.slice(1)} saiu quase sem som: este áudio talvez não tenha ${quiet.length > 1 ? 'essas partes' : 'essa parte'}.` + (allQuiet ? ' Por isso o original continua tocando.' : ''); }
    else if (c) msg += ' Para ouvir o original de novo, toque nele e em 🔈 Ativar.';
    if (c) toastAct(msg, '↶ Desfazer', () => undo(), 15000); else toast(msg, 9000);
  } catch (e) {
    if (e?.name === 'AbortError') toast('Separação cancelada');
    else { console.warn(e); toast('Não consegui separar: ' + (e.message || e) + (/fetch|network|Failed|baixar/i.test(String(e.message)) ? ' (precisa de internet na 1ª vez)' : ''), 8000); }
  } finally {
    sep.job = null; sepPaint();
    document.querySelector('.modal.sepsheet')?.remove();
  }
}

/** Põe as partes separadas no Editor: uma faixa nova para cada, no mesmo ponto e corte do bloco original. */
function stemsToTimeline(c, made, muteOriginal = true) {
  const tl = tlState();
  const ti = Math.max(0, tl.tracks.findIndex((t) => t.id === c.track));
  const grp = made.length > 1 ? 'g' + newId() : null;
  made.forEach((x, i) => {
    const tr = { id: newId(), name: (x.icon + ' ' + x.label).slice(0, 24), vol: 1, mute: false };
    tl.tracks.splice(ti + 1 + i, 0, tr);
    const d = JSON.parse(JSON.stringify(c));
    d.id = newId(); d.track = tr.id; d.ref = x.aid; d.name = x.rec.name; d.len = x.rec.duration; d.mute = false;
    delete d.link; delete d.ai;
    if (grp) d.grp = grp; else delete d.grp;
    tl.clips.push(d);
  });
  if (muteOriginal) c.mute = true;
  clearMulti(); selClipId = null; selTrackId = tl.tracks[ti + 1]?.id || selTrackId;
  tlChanged(); replaySoon(200);
}

/** O projeto usa gravações reais (CC0) da pasta samples/? */
function usesRealSamples() {
  const js = JSON.stringify({ tl: state.timeline, m: state.music });
  const realKits = Object.entries(KITS).filter(([, k]) => /^r[A-Z]/.test(Object.keys(k.p[0])[0])).map(([id]) => id);
  return /"inst":"r[A-Z]|"ref":"s[A-Z]/.test(js) || realKits.some((k) => js.includes(`"kit":"${k}"`)) || /"style":"(mantra|jazzReal|bluesReal|reggae|classica)"/.test(js);
}
/** Gravações reais de natureza, cantos e ambientes (sons 🎙️ do mixer ou da linha do tempo). */
function usesRealNature() {
  const real = new Set(SOUNDS.flatMap((s) => (s.real ? [s.id] : [])));
  return Object.entries(state.stems).some(([id, v]) => v.on && v.vol > 0 && real.has(id)) || (state.timeline?.clips || []).some((c) => (c.kind === 'som' && real.has(c.ref)) || (c.kind === 'mix' && [...real].some((id) => c.mix?.stems?.[id]?.on || c.stems?.[id]?.on)));
}
const usesOwnAudio = () => (state.timeline?.clips || []).some((c) => c.kind === 'audio') || smpRefs(state.timeline?.clips).length > 0;
const NATURE_NOTE = 'Gravações reais de natureza, cantos e ambientes 🎙️: domínio público ou CC0 (lista completa em LICENCAS.md do Brisa Lab Studio) — uso livre, inclusive comercial.';
const SAMPLES_NOTE = 'Gravações de instrumentos 🎙️: bibliotecas CC0 (domínio público) VCSL e VSCO 2 CE (Versilian Studios) e FreePats — uso livre, inclusive comercial, sem atribuição obrigatória.';

async function licenseText() {
  const items = await db.all('audio');
  const lines = ['REGISTRO DE LICENÇAS — ' + (state.presetName || 'Projeto Brisa Lab'), '',
    'Música, instrumentos, sons de natureza e efeitos: gerados por síntese no Brisa Lab Studio (código original).', ''];
  if (usesRealSamples()) lines.push(SAMPLES_NOTE, '');
  if (usesRealNature()) lines.push(NATURE_NOTE, '');
  if (items.length) lines.push('Áudios gravados ou importados:');
  for (const [, it] of items) lines.push(`- "${it.name}" (${fmtTime(it.duration)}) — ${LICENSES[it.license] || it.license}; origem: ${it.source || '—'}; autor: ${it.author || '—'}; adicionado em ${new Date(it.added).toLocaleDateString('pt-BR')}`);
  const media = (await db.all('media')).filter(([id]) => !/_(capafinal|edit|arte)$/.test(id)); // as capas são feitas no próprio app
  if (media.length) { lines.push('', 'Imagens e clipes de fundo (confirme que são seus ou CC0):'); for (const [, m] of media) lines.push(`- ${m.name}`); }
  return lines.join('\n');
}

// ---------- piano roll e sequenciador de bateria
let rollLen = 2;
function openRoll(c) {
  const k = c.inst;
  if (!Array.isArray(k.notes)) k.notes = notesFromAuto(k);
  const isKit = k.inst === 'kit';
  const steps = k.bars * spbOf(k);
  const base = 48 + (k.key || 0) + 12 * (k.oct || 0);
  const sc = SCALES[k.scale] || SCALES.major;
  const rows = isKit
    ? [...new Set([...Object.keys(KITS[k.kit]?.p[0] || {}), ...k.notes.filter((n) => n.drum).map((n) => n.drum), 'kick', 'snare', 'hat'])].map((d) => ({ drum: d, label: DRUM_NAMES[d] || smpOf(d)?.name || d }))
    : Array.from({ length: 37 }, (_, i) => { const n = base + 36 - i; const pc = ((n - base) % 12 + 12) % 12; return { n, label: KEYS[n % 12] + (Math.floor(n / 12) - 1), inScale: sc.includes(pc), root: pc === 0 }; });
  const CW = 24, RH = isKit ? 30 : 18;
  const grid = h('div', { class: 'rollgrid', style: `width:${steps * CW}px;height:${rows.length * RH}px;--cw:${CW}px;--rh:${RH}px;--bar:${spbOf(k) * CW}px;--beat:${4 * CW}px` });
  const rowOf = (nt) => rows.findIndex((r) => (isKit ? r.drum === nt.drum : r.n === nt.n));
  rows.forEach((r, i) => { if (!isKit && r.inScale) grid.append(h('div', { class: 'rollrow' + (r.root ? ' root' : ''), style: `top:${i * RH}px;height:${RH}px` })); });
  const draw = () => {
    grid.querySelectorAll('.rnote').forEach((e) => e.remove());
    k.notes.forEach((nt, idx) => {
      const ri = rowOf(nt); if (ri < 0) return;
      grid.append(h('div', { class: 'rnote', 'data-i': idx, style: `left:${nt.s * CW}px;top:${ri * RH + 1}px;width:${(isKit ? 1 : nt.d) * CW - 2}px;height:${RH - 2}px;opacity:${0.45 + (nt.v ?? 0.7) * 0.55}` }));
    });
  };
  grid.addEventListener('click', (e) => {
    const r = grid.getBoundingClientRect();
    if (e.target.classList.contains('rnote')) { k.notes.splice(+e.target.dataset.i, 1); draw(); changed(); return; }
    const s = Math.floor((e.clientX - r.left) / CW), ri = Math.floor((e.clientY - r.top) / RH);
    if (s < 0 || s >= steps || ri < 0 || ri >= rows.length) return;
    const row = rows[ri];
    k.notes.push(isKit ? { s, drum: row.drum, v: 0.85 } : { s, n: row.n, d: Math.min(rollLen, steps - s), v: 0.75 });
    draw(); changed();
    if (!isKit) previewNote(row.n);
  });
  let chT;
  const changed = () => { clearTimeout(chT); chT = setTimeout(() => { save(); updateClipView(c); }, 300); };
  const labels = h('div', { class: 'rolllabels', style: `height:${rows.length * RH}px` }, rows.map((r) => h('div', { class: 'rlabel' + (r.root ? ' root' : '') + (r.inScale === false ? ' off' : ''), style: `height:${RH}px` }, r.label)));
  const close = () => { modal.remove(); document.removeEventListener('keydown', esc); renderEditor(); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  const modal = h('div', { class: 'modal', role: 'dialog', 'aria-label': isKit ? 'Sequenciador de bateria' : 'Piano roll' },
    h('div', { class: 'modalbox wide' },
      h('div', { class: 'row' }, h('h3', {}, (isKit ? '🥁 Sequenciador: ' : '🎹 Piano roll: ') + clipName(c)), h('span', { class: 'grow' }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: close }, '✕')),
      h('p', { class: 'hint' }, isKit ? 'Toque numa casa para ligar a batida; toque de novo para apagar. Cada coluna é 1/16 de compasso.'
        : 'Toque numa casa vazia para criar uma nota; toque numa nota para apagar. Linhas claras são notas da escala (as mais fortes são a tônica).'),
      h('div', { class: 'row' },
        isKit ? null : chips([1, 2, 4, 8, 16].map((v) => ({ v, t: { 1: '1/16', 2: '1/8', 4: '1/4', 8: '1/2', 16: '1 compasso' }[v] })), rollLen, (v) => { rollLen = v; modal.querySelectorAll('.lenchips .chip').forEach((b, i) => b.classList.toggle('on', [1, 2, 4, 8, 16][i] === v)); }, 'small lenchips'),
        h('button', { class: 'btn', type: 'button', onclick: () => auditionToggle(c) }, '▶ Ouvir / ⏹'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { k.notes = []; draw(); changed(); } }, 'Limpar'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { delete k.notes; save(); close(); toast('Voltou para a composição automática'); } }, 'Voltar ao automático')),
      h('div', { class: 'rollwrap' }, labels, h('div', { class: 'rollscroll' }, grid))));
  document.body.append(modal);
  draw();
}

let noteCtxT;
function previewNote(n) {
  try {
    const ctx = engine.ensureCtx(); ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
    g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    o.connect(g).connect(engine.limiter); o.start(); o.stop(ctx.currentTime + 0.45);
  } catch {}
  void noteCtxT;
}

// ---------- assistente: opções de instrumento
function optionsPanel(tl) {
  const inp = h('input', { type: 'text', placeholder: 'Ex.: quero um som de flauta tranquilo', value: ed.optQ, oninput: (e) => { ed.optQ = e.target.value; } });
  const out = h('div', { class: 'opts' });
  const draw = () => {
    out.innerHTML = '';
    if (ed.optSrc) out.append(h('p', { class: 'hint' }, ed.optSrc));
    ed.options.forEach((o, i) => {
      const it = { key: 'opt:' + i, icon: THEMES[o.theme]?.icon || '🎵', name: o.name, sub: `${instName(o)} · ${PATTERNS[o.pat]}${o.desc ? ' — ' + o.desc : ''}`,
        reroll: true, onReroll: () => { o.seed = Math.floor(Math.random() * 1e9); },
        make: (t, s) => { o.key = tl.key; o.bpm = tl.bpm; return newInstClip(o, t, s); } };
      const row = libItem(it);
      out.append(row);
    });
  };
  const go = async () => {
    const q = inp.value.trim(); if (!q) { toast('Descreva o som que você quer (ex.: flauta tranquila).'); return; }
    ed.optQ = q;
    if (ed.optBusy) { ed.optBusy.abort(); }
    const ctl = (ed.optBusy = new AbortController());
    btn.textContent = 'Criando opções…';
    try {
      const { ask, buildOptionsPrompt, parseOptions } = await import('./ai.js');
      const txt = await ask(buildOptionsPrompt(q, tl), { signal: ctl.signal, timeout: 25000 });
      ed.options = parseOptions(txt, tl); ed.optSrc = 'Opções criadas pelo assistente. Ouça (▶), arraste a que gostar ou peça outras.';
    } catch (e) {
      if (e.name === 'AbortError') return;
      ed.options = localOptions(q, tl); ed.optSrc = (navigator.onLine ? 'O assistente não respondeu agora, ' : 'Sem internet, ') + 'então montei opções com a biblioteca do aparelho.';
    } finally { if (ed.optBusy === ctl) ed.optBusy = null; btn.textContent = '✨ Gerar opções'; }
    draw();
  };
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: go }, '✨ Gerar opções');
  draw();
  return h('div', { class: 'optpanel' },
    h('b', {}, 'Peça um instrumento'),
    h('p', { class: 'hint' }, 'Descreva o som e escolha entre algumas opções. Se nenhuma servir, gere outras.'),
    inp, btn,
    ed.options.length ? h('button', { class: 'btn ghost', type: 'button', onclick: go }, '↻ Gerar outras opções') : null,
    out);
}

// ---------- Criar som por texto (v1.59): a IA transforma o pedido em parâmetros da síntese ----------
const SND_EXAMPLES = ['um pad etéreo com brilho de vidro', 'um sino tibetano grave', 'flauta suave com ar', 'harpa brilhante e longa', 'baixo quente e macio', 'órgão antigo de fita', 'drone escuro e profundo', 'teclado lo-fi'];
let sndTmp = 0;
/** Configuração de bloco para tocar um som criado, no tom e BPM do projeto. */
function soundCfg(def, tl, seed = 7, bars = 4) {
  const R = SND_ROLES[def.role] || SND_ROLES.melodia;
  return { ...instFromPreset({ name: def.name, theme: R.theme, inst: def.id, pat: R.pat, dens: R.dens, oct: R.oct, bars }, tl, seed), icon: '✨' };
}
/** Guarda um som da lista de opções em "Meus sons" (id fixo). */
function keepSound(def) {
  if (!def.tmp) return Promise.resolve(def);
  unregSound(def.id);
  def.id = 'u_' + newId(); def.tmp = false; def.created = Date.now();
  regSound(def);
  return persistCustom(db).then(() => def);
}
function dropSound(def, refresh = renderEditor) {
  unregSound(def.id); persistCustom(db); refresh();
  toastAct(`"${def.name}" foi apagado. Os blocos que já usam este som continuam tocando.`, 'Desfazer', () => { regSound(def); persistCustom(db); refresh(); });
}
/** A receita de um som criado, para guardar numa parte da música ou num bloco. */
function musicPartSound(p, id) { if (customDef(id)) p.cdef = defForClip(id); else delete p.cdef; }
function soundItem(def, tl, ctx = null) {
  const refresh = ctx?.refresh || renderEditor;
  const it = { key: 'snd:' + def.id, icon: '✨', name: def.name, sub: `${(SND_ROLES[def.role] || SND_ROLES.melodia).name}${def.desc ? ' — ' + def.desc : ''}`, tags: 'meus sons criado ia ' + (def.prompt || ''),
    reroll: true, onReroll: () => { def.seed = Math.floor(Math.random() * 1e9); },
    onDelete: def.tmp ? null : () => dropSound(def, refresh),
    make: (t, s) => {
      if (t !== null && def.tmp) { keepSound(def).then(() => { toast(`"${def.name}" foi salvo em Meus sons.`); setTimeout(refresh, 50); }); }
      return newInstClip(soundCfg(def, tl, def.seed || 7), t, s);
    } };
  const row = libItem(it);
  const acts = h('div', { class: 'sndacts' },
    ctx?.onUse ? h('button', { class: 'chip on snduse', type: 'button', onclick: async () => { await keepSound(def); ctx.onUse(def); } }, '✅ ' + ctx.label) : null,
    def.tmp ? h('button', { class: 'chip', type: 'button', onclick: async () => { await keepSound(def); toast(`"${def.name}" foi salvo em Meus sons. Ele aparece também no Estúdio, em ✨ Meus sons.`); refresh(); } }, '💾 Salvar') : null,
    h('button', { class: 'chip', type: 'button', onclick: () => openSoundAdjust(def, ctx?.refresh) }, '🎛 Ajustar'));
  return h('div', { class: 'snditem' + (def.tmp ? ' tmp' : '') }, row, acts);
}
function soundMakerPanel(tl, ctx = null) {
  const sm = ed.sm;
  const inp = h('input', { type: 'text', placeholder: 'Ex.: um pad etéreo com brilho de vidro', value: sm.q, 'aria-label': 'Descreva o som', oninput: (e) => { sm.q = e.target.value; },
    onkeydown: (e) => { if (e.key === 'Enter') go(); } });
  const out = h('div', { class: 'opts' });
  const draw = () => {
    out.innerHTML = '';
    if (sm.src) out.append(h('p', { class: 'hint' }, sm.src));
    for (const d of sm.opts) out.append(soundItem(d, tl, ctx));
  };
  async function go() {
    const q = inp.value.trim(); if (!q) { toast('Descreva o som (ex.: um sino tibetano grave).'); inp.focus(); return; }
    sm.q = q;
    sm.busy?.abort();
    const ctl = (sm.busy = new AbortController());
    btn.disabled = true; btn.textContent = 'Criando o som…';
    let list, src;
    try {
      const { ask } = await import('./ai.js');
      const txt = await ask(soundPrompt(q), { signal: ctl.signal, timeout: 25000 });
      list = parseSoundAi(txt, q);
      if (list.length < 3) list = [...list, ...localDesign(q, 3).slice(list.length)];
      src = ctx ? `Sons criados pelo assistente. Toque ▶ para ouvir e ✅ ${ctx.label} no que gostar.` : 'Sons criados pelo assistente. ▶ ouve, 💾 salva, 🎛 ajusta, ＋ põe na linha do tempo.';
    } catch (e) {
      if (e.name === 'AbortError') return;
      list = localDesign(q, 3);
      src = (navigator.onLine ? 'O assistente não respondeu agora, ' : 'Sem internet, ') + 'então criei os sons aqui no aparelho. ▶ ouve, 💾 salva, 🎛 ajusta.';
    }
    for (const d of sm.opts) if (d.tmp) unregSound(d.id);
    sm.opts = list.map((d) => ({ ...d, id: 'u_tmp' + (++sndTmp), tmp: true, prompt: q }));
    sm.opts.forEach(regSound);
    if (sm.busy === ctl) sm.busy = null;
    btn.disabled = false; btn.textContent = '✨ Criar som';
    sm.src = src; draw();
    (ctx ? out : $('#tab-editor .opts'))?.scrollIntoView?.({ block: 'nearest' });
  }
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: go }, sm.busy ? 'Criando o som…' : '✨ Criar som');
  draw();
  const mine = savedCustom();
  return h('div', { class: 'optpanel sndmaker' },
    h('b', {}, '✨ Criar um som novo'),
    h('p', { class: 'hint' }, 'Descreva com suas palavras o timbre que imagina. O app cria o som do zero (sem gravações) e você pode salvar, ajustar e usar no Editor e no Estúdio.'),
    inp,
    h('div', { class: 'chips small sndex' }, SND_EXAMPLES.map((x) => h('button', { class: 'chip', type: 'button', onclick: () => { inp.value = sm.q = x; go(); } }, x))),
    btn, out,
    mine.length ? h('div', { class: 'sndmine' }, h('b', {}, `✨ Meus sons (${mine.length})`), h('p', { class: 'hint' }, 'Também aparecem em Instrumentos › ✨ Meus sons, na aba Música e no Estúdio.'), mine.map((d) => soundItem(d, tl, ctx))) : null);
}
/** v1.89: o mesmo "Criar um som novo" numa janela, para usar na aba Música e no Estúdio. */
function openSoundMaker({ label = 'Usar', title = '✨ Criar som com IA', onUse } = {}) {
  const body = h('div', { class: 'sndmodalbody' });
  const close = () => { stopPreviews(); modal.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('.sndsheet')) { e.stopPropagation(); close(); } };
  const ctx = { label, refresh: () => body.replaceChildren(soundMakerPanel(tlState(), ctx)), onUse: (def) => { close(); onUse?.(def); } };
  document.addEventListener('keydown', esc);
  const modal = h('div', { class: 'modal fxsheet sndmodal', role: 'dialog', 'aria-label': 'Criar som com IA', onclick: (e) => { if (e.target === modal) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, h('h3', {}, title), h('span', { class: 'grow' }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      body));
  ctx.refresh();
  document.body.append(modal);
  setTimeout(() => body.querySelector('input[type=text]')?.focus(), 50);
}

/** Ajustes do som em palavras simples. Salvar atualiza também os blocos que usam o som. */
function openSoundAdjust(def, after = null) {
  const tl = tlState();
  const d = sanitizeSound(JSON.parse(JSON.stringify(def)));
  d.id = 'u_tmpadj'; d.tmp = true;
  const g = () => d.gen;
  const env = () => g().env;
  const pluck = () => g().type === 'pluck';
  const logS = (lo, hi) => ({ to: (v) => Math.log(v / lo) / Math.log(hi / lo), from: (x) => lo * Math.pow(hi / lo, x) });
  const LP = logS(200, 12000), AT = logS(0.001, 4), RL = logS(0.05, 10);
  const secs = (v) => (v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(1).replace('.', ',') + ' s');
  const pct = (v) => Math.round(v * 100) + '%';
  let replayT = 0;
  const changed = () => { regSound(d); clearTimeout(replayT); if (auditionBtn === playBtn) replayT = setTimeout(() => { auditionBtn = null; listen(); }, 500); };
  const listen = () => { regSound(d); audition(playBtn, newInstClip(soundCfg(d, tl, def.seed || 7), null, 0)); };
  const playBtn = h('button', { class: 'btn', type: 'button', onclick: listen }, '▶');
  const body = h('div', { class: 'sndadj' });
  const draw = () => {
    body.replaceChildren(
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Nome'), h('input', { type: 'text', value: d.name, maxlength: 40, oninput: (e) => { d.name = e.target.value.slice(0, 40) || 'Som novo'; } })),
      select('Uso', Object.entries(SND_ROLES).map(([v, r]) => ({ v, t: r.name })), d.role, (v) => { d.role = v; changed(); }),
      h('div', { class: 'grid2' },
        slider('Brilho', g().lp ? LP.to(g().lp) : 1, 0, 1, 0.01, (x) => { if (x >= 0.99) delete g().lp; else g().lp = Math.round(LP.from(x)); changed(); }, (x) => (x >= 0.99 ? 'aberto' : x < 0.3 ? 'abafado' : x < 0.6 ? 'suave' : 'brilhante')),
        pluck() ? slider('Duração da corda', g().pluck[2], 0.8, 0.995, 0.001, (v) => { g().pluck[2] = v; changed(); }, (v) => (v > 0.985 ? 'longa' : v > 0.95 ? 'média' : 'curta'))
          : slider('Começo (ataque)', AT.to(env()[0]), 0, 1, 0.01, (x) => { env()[0] = +AT.from(x).toFixed(3); changed(); }, (x) => secs(AT.from(x))),
        pluck() ? null : slider('Some em (duração)', RL.to(env()[3]), 0, 1, 0.01, (x) => { const v = +RL.from(x).toFixed(2); env()[3] = v; env()[1] = Math.max(0.05, Math.min(12, v * 1.2)); changed(); }, (x) => secs(RL.from(x))),
        pluck() ? null : slider('Sustentação', env()[2], 0, 1, 0.01, (v) => { env()[2] = v; changed(); }, pct),
        g().type === 'fm' ? slider('Metal / brilho do sino', g().mod, 0, 20, 0.1, (v) => { g().mod = v; changed(); }, (v) => v.toFixed(1).replace('.', ',')) : null,
        pluck() ? null : slider('Vibrato (ondular)', g().vib ? g().vib[1] : 0, 0, 0.4, 0.01, (v) => { if (v < 0.005) delete g().vib; else g().vib = [g().vib?.[0] || 5.5, v]; changed(); }, (v) => pct(v / 0.4)),
        slider('Pulsar (tremor)', g().trem ? g().trem[1] : 0, 0, 1, 0.01, (v) => { if (v < 0.01) delete g().trem; else g().trem = [g().trem?.[0] || 4, v]; changed(); }, pct),
        slider('Largura (coro)', g().chorus || 0, 0, 1, 0.01, (v) => { if (v < 0.01) delete g().chorus; else g().chorus = v; changed(); }, pct),
        slider('Calor', d.color.sat || 0, 0, 0.8, 0.01, (v) => { if (v < 0.01) delete d.color.sat; else d.color.sat = v; changed(); }, (v) => pct(v / 0.8)),
        slider('Sujeira (distorção)', g().dist || 0, 0, 0.8, 0.01, (v) => { if (v < 0.01) delete g().dist; else g().dist = v; changed(); }, (v) => pct(v / 0.8)),
        slider('Fita antiga', d.color.wow || 0, 0, 1, 0.01, (v) => { if (v < 0.01) delete d.color.wow; else d.color.wow = v; changed(); }, pct),
        slider('Oitava', d.oct || 0, -2, 2, 1, (v) => { d.oct = v; changed(); }, (v) => (v > 0 ? '+' + v : String(v)))),
      h('p', { class: 'hint' }, 'O volume de cada bloco fica no próprio bloco (🎛 no Editor), como nos outros instrumentos.'));
  };
  const close = () => { clearTimeout(replayT); stopPreviews(); unregSound(d.id); if (customDef(def.id)) regSound(customDef(def.id)); modal.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const apply = async () => {
    const keep = { name: d.name.trim() || 'Som novo', role: d.role, oct: d.oct, gen: d.gen, color: d.color };
    Object.assign(def, JSON.parse(JSON.stringify(keep)));
    if (def.tmp) await keepSound(def); else { regSound(def); await persistCustom(db); }
    // blocos que já usam este som passam a tocar a versão nova
    let n = 0;
    for (const c of tl.clips) if (c.kind === 'inst' && c.inst.inst === def.id) { c.inst.cdef = defForClip(def.id); n++; }
    for (const c of tl.clips) if (c.kind === 'musica' && c.music?.parts) for (const p of Object.values(c.music.parts)) if (p.inst === def.id) { musicPartSound(p, def.id); n++; }
    for (const p of Object.values(state.music?.parts || {})) if (p.inst === def.id) musicPartSound(p, def.id);
    close(); tlChanged(); after?.();
    toast(`"${def.name}" foi salvo em Meus sons${n ? ` e ${n} ${n > 1 ? 'blocos foram atualizados' : 'bloco foi atualizado'}` : ''}.`);
  };
  document.addEventListener('keydown', esc);
  const modal = h('div', { class: 'modal fxsheet sndsheet', role: 'dialog', 'aria-label': 'Ajustar som', onclick: (e) => { if (e.target === modal) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row fxshead' }, h('h3', {}, '🎛 Ajustar som'), h('span', { class: 'grow' }), playBtn,
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      h('p', { class: 'hint' }, 'Mexa nos controles e toque ▶ para ouvir. Nada muda até você tocar em Salvar.'),
      body,
      h('div', { class: 'row fxsfoot' }, h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Cancelar'), h('button', { class: 'btn primary', type: 'button', onclick: apply }, '💾 Salvar'))));
  regSound(d); draw();
  document.body.append(modal);
}

// ---------- zoom da linha do tempo ----------
const ZMIN = 0.25, ZMAX = 60;
const zToSlider = (z) => Math.round((Math.log(z / ZMIN) / Math.log(ZMAX / ZMIN)) * 100);
const sliderToZ = (v) => ZMIN * Math.pow(ZMAX / ZMIN, v / 100);
let zoomRaf = 0, zoomPend = null;
// muda o zoom mantendo fixo o instante que está sob anchorX (px dentro da área visível)
function setZoom(z, anchorX) {
  const tl = tlState();
  const sc = $('#tab-editor .tlscroll');
  const vw = sc?.clientWidth || 300;
  if (anchorX == null) {
    // âncora: o cursor, se estiver visível; senão o meio da tela
    const hx = playhead * tl.zoom - (sc?.scrollLeft || 0);
    anchorX = hx >= 0 && hx <= vw ? hx : vw / 2;
  }
  const base = zoomPend || { t: ((sc?.scrollLeft || 0) + anchorX) / tl.zoom };
  zoomPend = { t: base.t, x: anchorX };
  tl.zoom = Math.max(ZMIN, Math.min(ZMAX, z));
  if (zoomRaf) return;
  zoomRaf = requestAnimationFrame(() => {
    zoomRaf = 0;
    const p = zoomPend; zoomPend = null;
    save(); renderTimelineOnly();
    const sc2 = $('#tab-editor .tlscroll');
    if (sc2 && p) sc2.scrollLeft = Math.max(0, p.t * tl.zoom - p.x);
  });
}
// redesenha só a linha do tempo (não interrompe o arrasto do controle de zoom)
function renderTimelineOnly() {
  const root = $('#tab-editor'); const card = root && $('.tlcard', root);
  if (!card) return renderEditor();
  const tl = tlState();
  const fresh = timelineCard(tl, $('.tlscroll', card)?.scrollLeft || 0, $('.tlscroll', card)?.scrollTop || 0);
  $('.tlgrid', card).replaceWith($('.tlgrid', fresh));
  const rng = $('.zoombar input', card);
  if (rng && document.activeElement !== rng) rng.value = zToSlider(tl.zoom);
  const lbl = $('.zlbl', card); if (lbl) lbl.textContent = zoomLabel(tl.zoom);
  queueWaves(tl);
}
const zoomBy = (k, anchorX) => setZoom(tlState().zoom * k, anchorX);
function zoomLabel(z) {
  const sc = $('#tab-editor .tlscroll');
  const secs = (sc?.clientWidth || Math.min(innerWidth, 900) - 120) / z;
  return secs >= 90 ? `${Math.round(secs / 60)} min na tela` : `${Math.round(secs)} s na tela`;
}
function zoomBar(tl) {
  const lbl = h('span', { class: 'zlbl' }, zoomLabel(tl.zoom));
  const rng = h('input', { type: 'range', min: 0, max: 100, step: 1, value: zToSlider(tl.zoom), 'aria-label': 'Zoom da linha do tempo',
    oninput: (e) => { setZoom(sliderToZ(+e.target.value)); } });
  return h('div', { class: 'zoombar' },
    h('span', { class: 'zic', title: 'Zoom' }, '🔍'),
    h('button', { type: 'button', class: 'zbtn', title: 'Afastar (−)', 'aria-label': 'Diminuir o zoom', onclick: () => zoomBy(1 / 1.5) }, '−'),
    rng,
    h('button', { type: 'button', class: 'zbtn', title: 'Aproximar (+)', 'aria-label': 'Aumentar o zoom', onclick: () => zoomBy(1.5) }, '＋'),
    h('button', { type: 'button', class: 'zbtn wide', title: 'Mostrar tudo na tela', onclick: () => { fitZoom(tl); save(); renderEditor(); const sc = $('#tab-editor .tlscroll'); if (sc) sc.scrollLeft = 0; } }, '↔ Tudo'),
    lbl);
}
// pinça com dois dedos (celular/tablet) e roda do mouse
let pinch = null;
function initTimelineGestures() {
  const root = $('#tab-editor'); if (!root || root.dataset.zg) return;
  root.dataset.zg = '1';
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  // durante a pinça a linha do tempo só é esticada (sem redesenhar, para não perder os dedos); ao soltar, aplica o zoom
  root.addEventListener('touchstart', (e) => {
    const sc = e.target.closest?.('.tlscroll');
    if (!sc || e.touches.length !== 2) return;
    const r = sc.getBoundingClientRect();
    const x = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
    const inner = $('.tlinner', sc);
    pinch = { d: dist(e.touches), z: tlState().zoom, k: 1, x, inner };
    inner.style.transformOrigin = `${sc.scrollLeft + x}px 0`;
    window.__brisaPinch = true;
  }, { passive: true });
  root.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const z = Math.max(ZMIN, Math.min(ZMAX, pinch.z * dist(e.touches) / Math.max(10, pinch.d)));
    pinch.k = z / pinch.z;
    pinch.inner.style.transform = `scaleX(${pinch.k})`;
    const lbl = $('#tab-editor .zlbl'); if (lbl) lbl.textContent = zoomLabel(z);
  }, { passive: false });
  const end = (e) => {
    if (!pinch || e.touches.length >= 2) return;
    const p = pinch; pinch = null;
    p.inner.style.transform = ''; p.inner.style.transformOrigin = '';
    if (Math.abs(p.k - 1) > 0.01) setZoom(p.z * p.k, p.x);
    setTimeout(() => { window.__brisaPinch = false; }, 150);
  };
  root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
  // Safari (trackpad/gesture)
  root.addEventListener('gesturestart', (e) => { if (e.target.closest?.('.tlscroll')) e.preventDefault(); });
}

// ajusta o zoom para a linha do tempo inteira caber na tela
function fitZoom(tl) {
  const w = Math.max(240, (document.querySelector('#tab-editor .tlscroll')?.clientWidth || (document.querySelector('#tab-editor')?.clientWidth || innerWidth) - 150) - 20);
  const z = w / Math.max(10, totalLen(tl));
  tl.zoom = Math.max(ZMIN, Math.min(60, z >= 1 ? Math.floor(z * 2) / 2 : Math.floor(z * 100) / 100));
}

function trackEnd(trackId) {
  const tl = tlState();
  return tl.clips.filter((c) => c.track === trackId).reduce((m, c) => Math.max(m, clipEnd(c)), 0);
}

function addClip(c) {
  const tl = tlState();
  tl.clips.push(c); selClipId = c.id; selTrackId = c.track; ed.keepPane = true;
  tlChanged();
  toast('Adicionado: ' + clipName(c) + ' (' + c.reps + '× ' + fmtTime(unitLen(c)) + ')');
}

// ---------- formatos de valores
const volFmt = (v) => (v <= 0.001 ? 'mudo' : Math.round(v * 100) + '% · ' + (20 * Math.log10(v) >= 0 ? '+' : '') + (20 * Math.log10(v)).toFixed(1) + ' dB');
const panFmt = (v) => (Math.abs(v) < 0.02 ? 'centro' : (v < 0 ? 'E ' : 'D ') + Math.round(Math.abs(v) * 100) + '%');
const hzFmt = (f) => (f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz');
const FXFMT = {
  db: (v) => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB',
  lp: (v) => (v >= 0.999 ? 'desligado' : hzFmt(lpHz(v))),
  hp: (v) => (v <= 0.001 ? 'desligado' : hzFmt(hpHz(v))),
  pct: (v) => Math.round(v * 100) + '%',
  s: (v) => v.toFixed(2) + ' s',
  pan: panFmt,
  rate: (v) => (v < 1 ? (Math.round(v * 100) / 100).toString().replace('.', ',') : v.toFixed(1).replace('.', ',')) + (v < 0.3 ? ' (bem lento)' : v > 2 ? ' (rápido)' : ''),
  st: (v) => (Math.abs(v) < 0.01 ? 'original' : (v > 0 ? '+' : '−') + String(Math.round(Math.abs(v) * 100) / 100).replace('.', ',') + (Math.abs(v) === 1 ? ' semitom' : ' semitons')),
};
const secFmt = (v) => (v < 10 ? v.toFixed(1) : Math.round(v)) + ' s';

// ---------- forma de onda nos blocos
const peaksMap = new WeakMap();
const PPS = 100; // picos por segundo
function peaksOf(data) {
  let p = peaksMap.get(data[0]);
  if (p) return p;
  const [l, r] = data, per = SR / PPS, n = Math.ceil(l.length / per);
  const pk = new Float32Array(n);
  let max = 1e-6;
  for (let k = 0; k < n; k++) {
    let m = 0;
    const a = Math.floor(k * per), b = Math.min(l.length, Math.floor((k + 1) * per));
    for (let i = a; i < b; i += 4) { const v = Math.abs(l[i] + r[i]) * 0.5; if (v > m) m = v; }
    pk[k] = m; if (m > max) max = m;
  }
  p = { pk, max };
  peaksMap.set(data[0], p);
  return p;
}
function drawWave(cv, c) {
  const tl = tlState(), Z = tl.zoom, dur = clipDur(c);
  const W = Math.max(8, Math.min(4096, Math.ceil(dur * Z))), H = 64;
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const data = timeline.peek(c);
  cv.parentElement?.classList.toggle('pending', !data);
  const tr = tl.tracks.find((t) => t.id === c.track);
  const gain = Math.min(1.25, c.vol * (tr?.vol ?? 1));
  // v1.78: o Editor redesenha a tela inteira a cada mudança; a forma de onda que não mudou é reaproveitada
  // (o mesmo desenho já pronto) em vez de ser calculada de novo para todos os blocos
  const key = data && `${W}|${dur}|${gain}|${c.fadeIn}|${c.fadeOut}|${c.off || 0}`;
  const hit = data && waveCache.get(c.id);
  if (hit && hit.key === key && hit.data === data[0]) {
    if (hit.cv === cv) return;
    if (!hit.cv.isConnected && cv.parentElement) { hit.cv.className = cv.className; cv.replaceWith(hit.cv); return; }
  }
  if (!data && !cv._drawn) return; // tela nova ainda vazia: nada a limpar (evita criar o desenho à toa)
  const g = cv.getContext('2d');
  g.clearRect(0, 0, W, H);
  if (!data) { cv._drawn = false; return; }
  cv._drawn = true;
  waveCache.set(c.id, { key, data: data[0], cv });
  const P = peaksOf(data), u = data[0].length / SR, n = P.pk.length;
  const fi = c.fadeIn, fo = c.fadeOut, off = c.off || 0;
  g.fillStyle = 'rgba(8, 12, 24, 0.55)';
  const sp = dur / W;
  for (let x = 0; x < W; x++) {
    const t = x * sp;
    let env = 1;
    if (fi > 0 && t < fi) env = Math.sin((t / fi) * Math.PI / 2) ** 2;
    if (fo > 0 && t > dur - fo) env *= Math.sin(Math.max(0, (dur - t) / fo) * Math.PI / 2) ** 2;
    const tt = (off + t) % u;
    const i0 = Math.floor(tt * PPS) % n, cnt = Math.max(1, Math.ceil(sp * PPS));
    let m = 0;
    for (let k = 0; k < cnt; k++) { const v = P.pk[(i0 + k) % n]; if (v > m) m = v; }
    const a = Math.min(1, (m / P.max) * gain * env * 0.95);
    const y = Math.max(0.5, a * (H / 2 - 3));
    g.fillRect(x, H / 2 - y, 1, y * 2);
  }
}
const waveQ = { busy: false, list: [] };
const waveCache = new Map();
function queueWaves(tl) {
  timeline.prune(tl);
  if (waveCache.size > tl.clips.length) { const ids = new Set(tl.clips.map((c) => c.id)); for (const k of waveCache.keys()) if (!ids.has(k)) waveCache.delete(k); }
  for (const c of tl.clips) if (!timeline.peek(c) && !waveQ.list.includes(c.id)) waveQ.list.push(c.id);
  pumpWaves();
}
async function pumpWaves() {
  if (waveQ.busy) return;
  waveQ.busy = true;
  while (waveQ.list.length) {
    if (exporting) { await new Promise((r) => setTimeout(r, 1500)); continue; }
    const id = waveQ.list.shift();
    const c = tlState().clips.find((x) => x.id === id);
    if (!c) continue;
    if (!timeline.peek(c)) { try { await timeline.data(c); } catch (e) { console.warn('forma de onda', e); } }
    try { redrawClip(id); } catch (e) { console.warn('forma de onda', e); }
    await new Promise((r) => setTimeout(r, 20));
  }
  waveQ.busy = false;
}
function redrawClip(id) {
  const c = tlState().clips.find((x) => x.id === id);
  const cv = document.querySelector(`#tab-editor .clip[data-id="${id}"] canvas.wave`);
  if (c && cv) drawWave(cv, c);
}
function redrawWaves() { for (const c of tlState().clips) redrawClip(c.id); }

// ---------- ímã: bordas de outros blocos, cursor e batidas
// v1.57: passo de movimento escolhido pela pessoa (Auto = batidas; ou 1 s, ½ s, 0,1 s, livre)
const STEPS = [{ v: 'auto', t: 'Auto (batidas)', s: 'Auto' }, { v: 'bar', t: 'Compasso', s: 'Comp.' }, { v: 'beat', t: 'Batida', s: 'Batida' }, { v: 1, t: '1 segundo', s: '1 s' }, { v: 0.5, t: '½ segundo', s: '½ s' }, { v: 0.1, t: '0,1 segundo', s: '0,1 s' }, { v: 'free', t: 'Livre (centésimos)', s: 'Livre' }];
function stepOf(tl) {
  const st = tl.step ?? 'auto', beat = 60 / tl.bpm;
  if (typeof st === 'number') return st;
  if (st === 'bar') return barSec(tl);
  if (st === 'beat') return beat;
  if (st === 'free') return 0.01;
  const Z = tl.zoom; // automático: a menor divisão da batida que ainda dá para ver na tela
  for (const g of [beat / 4, beat / 2, beat, barSec(tl)]) if (g * Z >= 12) return g;
  return 1;
}
// passo dos botões ‹ › e das setas: o passo escolhido, ou 1 s no automático
const nudgeStep = (tl) => (typeof tl.step === 'number' ? tl.step : tl.step === 'free' ? 0.1 : tl.step === 'bar' || tl.step === 'beat' ? stepOf(tl) : 1);
const fmtStep = (v) => (v >= 1 ? (Math.round(v * 100) / 100 + ' s').replace('.', ',') : (Math.round(v * 1000) / 1000 + ' s').replace('.', ','));
function stepMenu(x, y) {
  const tl = tlState(), cur = tl.step ?? 'auto';
  popMenu(x, y, [
    { node: () => h('div', { class: 'pmlbl' }, 'Passo para mover e aparar') },
    ...STEPS.map((o) => ({ i: o.v === cur ? '●' : '', t: o.t + (o.v === 'bar' || o.v === 'beat' ? ' · ' + fmtStep(o.v === 'bar' ? barSec(tl) : 60 / tl.bpm) : ''), fn: () => { tl.step = o.v; tlChanged(); toast('Passo: ' + o.t + (tl.snap === false ? '' : ' (o ímã ainda gruda nas bordas dos blocos e no cursor)')); } })),
  ], 'pmstep');
}
function nudgeSel(dir, fine = false) {
  const tl = tlState(), st = fine ? 0.1 : nudgeStep(tl);
  if (multiOn()) { batchShift(dir * st); return; }
  const c = selClip(); if (!c) return;
  c.start = Math.max(0, Math.round((c.start + dir * st) * 1000) / 1000);
  save(); updateClipView(c); replaySoon();
  const tm = document.querySelector('.clipbar .cbtime'); if (tm) tm.textContent = fmtPrecise(c.start);
}
function snapTime(tl, t, exclude, extra = []) {
  const grid = stepOf(tl);
  if (tl.snap === false) return { t: Math.max(0, Math.round(Math.round(t / grid) * grid * 1000) / 1000), hit: false };
  const Z = tl.zoom;
  // passos finos pedem um ímã mais fraco, para não "pular" a posição desejada
  let best = null, bd = (typeof tl.step === 'number' || tl.step === 'free' ? 6 : 10) / Z;
  const cands = [0, playhead, ...extra];
  for (const o of tl.clips) if (o !== exclude) cands.push(o.start, clipEnd(o));
  for (const x of cands) { const d = Math.abs(x - t); if (d < bd) { bd = d; best = x; } }
  if (best !== null) return { t: best, hit: true };
  return { t: Math.round(Math.round(t / grid) * grid * 1000) / 1000, hit: false };
}

function layoutClip(el, c) {
  const tl = tlState(), Z = tl.zoom;
  const u = unitLen(c), dur = clipDur(c), w = Math.max(8, dur * Z);
  el.style.left = c.start * Z + 'px'; el.style.width = w + 'px';
  el.style.setProperty('--u', u * Z + 'px');
  el.style.setProperty('--o', ((c.off || 0) % u) * Z + 'px');
  el.style.setProperty('--fi', Math.min(w, c.fadeIn * Z) + 'px');
  el.style.setProperty('--fo', Math.min(w, c.fadeOut * Z) + 'px');
  el.classList.toggle('narrow', w < 70);
  const r = el.querySelector('.creps');
  if (r) r.textContent = c.dur > 0 ? fmtTime(dur) : '×' + c.reps;
  const nm = el.querySelector('.cname'); if (nm) nm.textContent = clipName(c);
  const cv = el.querySelector('canvas.wave'); if (cv) drawWave(cv, c);
}

let replayT = null;
function replaySoon(delay = 600) {
  if (!timeline.playing) return;
  clearTimeout(replayT);
  replayT = setTimeout(() => { if (timeline.playing) tlPlay(timeline.position() ?? playhead); }, delay);
}

let clipTapAt = 0; // o toque que seleciona um bloco redesenha a tela; o "click" que vem depois não pode cair na faixa
// nem num botão da barra do bloco, que acabou de aparecer debaixo do dedo (antes o bloco andava sozinho ao ser tocado)
document.addEventListener('click', (e) => { if (e.detail > 0 && Date.now() - clipTapAt < 300 && e.target.closest?.('.clipbar')) { e.preventDefault(); e.stopPropagation(); } }, true);
function clipEl(c, trackIdx) {
  const tl = tlState(), Z = tl.zoom;
  const tip = h('span', { class: 'dragtip' });
  const trc = tl.tracks[trackIdx]?.color, inGrp = grpOf(c).length > 0;
  const el = h('div', { class: 'clip k-' + c.kind + (c.id === selClipId ? ' sel' : '') + (msel.has(c.id) ? ' msel' : '') + (c.mute ? ' cmuted' : '') + (inGrp ? ' ingrp' : ''), 'data-id': c.id, title: clipName(c) + (inGrp ? ' (em grupo)' : ''), style: trc ? `--cb:${trc}` : null },
    h('canvas', { class: 'wave', height: 64 }),
    h('i', { class: 'fadeov fin' }), h('i', { class: 'fadeov fout' }),
    h('span', { class: 'cname' }, c.link ? '🔗 ' : '', clipName(c)),
    h('span', { class: 'cbadges' }, inGrp ? h('b', { class: 'gbadge', title: 'Em grupo: move, duplica e apaga junto' }, '▣') : null, fxOn(c.fx) ? h('b', { title: 'Tem efeitos' }, 'FX') : null, c.mute ? h('b', { title: 'Silenciado' }, '🔇') : null, h('span', { class: 'creps' })),
    h('div', { class: 'trimL', title: 'Puxe para aparar o começo' }),
    h('div', { class: 'grip', title: 'Puxe para aparar ou repetir mais vezes' }, '⟩'),
    h('div', { class: 'fh fin', title: 'Fade de entrada: puxe para o lado' }),
    h('div', { class: 'fh fout', title: 'Fade de saída: puxe para o lado' }),
    c.id === selClipId ? h('button', { type: 'button', class: 'cfxbtn', title: 'Efeitos deste som', 'aria-label': 'Efeitos deste som',
      onpointerdown: (e) => e.stopPropagation(), onclick: (e) => { e.stopPropagation(); openFxSheet(c); } }, '🎛') : null,
    tip);
  layoutClip(el, c);
  let drag = null, lp = null;
  const begin = (pid, x, y, mode, touch) => {
    try { el.setPointerCapture(pid); } catch {}
    drag = { x, y, start: c.start, dur: clipDur(c), off: c.off || 0, fi: c.fadeIn, fo: c.fadeOut, ti: trackIdx, mode, moved: false, touch, snap: { ...c } };
    // bloco de um grupo ainda não marcado: pegar nele pega o grupo inteiro
    if (mode === 'move' && !selMode && !msel.has(c.id)) {
      const g = grpOf(c);
      if (g.length) { msel.clear(); for (const x of g) msel.add(x.id); drag.grpPick = true; el.closest('.lanes')?.querySelectorAll('.clip').forEach((n) => n.classList.toggle('msel', msel.has(n.dataset.id))); }
    }
    // bloco marcado junto com outros: arrastar leva o grupo todo
    if (mode === 'move' && msel.has(c.id) && msel.size > 1) {
      drag.group = tl.clips.filter((o) => o !== c && msel.has(o.id)).map((o) => ({ o, start: o.start, ti: tl.tracks.findIndex((t) => t.id === o.track), el: el.closest('.lanes')?.querySelector(`.clip[data-id="${o.id}"]`) }));
    }
  };
  const cancelLp = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    // PC: Ctrl/Cmd ou Shift + clique marca/desmarca o bloco (vários de uma vez)
    if (e.pointerType !== 'touch' && (e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); e.stopPropagation(); toggleMsel(c); return; }
    const cl = e.target.classList;
    const mode = cl.contains('grip') ? 'trimR' : cl.contains('trimL') ? 'trimL' : cl.contains('fin') ? 'fadeIn' : cl.contains('fout') ? 'fadeOut' : 'move';
    if (e.pointerType === 'touch') {
      // celular: rolar a linha do tempo é livre. As alças do bloco selecionado puxam na hora;
      // para mover o bloco, toque e segure um instante (ele "levanta") e arraste.
      if (mode !== 'move' && c.id === selClipId) { e.preventDefault(); begin(e.pointerId, e.clientX, e.clientY, mode, true); return; }
      cancelLp();
      lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
        const l = lp; lp = null;
        if (!l || window.__brisaPinch) return;
        // modo "vários": segurar um bloco desmarcado também o marca, e o grupo inteiro se move
        if (selMode && !msel.has(c.id)) { msel.add(c.id); el.classList.add('msel'); }
        begin(e.pointerId, l.x, l.y, 'move', true);
        drag.lifted = true;
        el.classList.add('lifted', 'dragging'); tip.textContent = 'Arraste para mover';
        try { navigator.vibrate?.(12); } catch {}
      }, 380) };
      return;
    }
    e.preventDefault(); begin(e.pointerId, e.clientX, e.clientY, mode, false);
  });
  // enquanto o bloco está levantado (ou uma alça é puxada), o dedo não rola a tela
  el.addEventListener('touchmove', (e) => { if (drag && drag.touch && e.cancelable) e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    // PC: botão direito abre as opções do bloco (no celular, segurar continua sendo mover)
    if (lp || drag || e.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches) return;
    clipMenu(e.clientX, e.clientY, c);
  });
  el.addEventListener('pointermove', (e) => {
    if (lp) { if (Math.abs(e.clientX - lp.x) + Math.abs(e.clientY - lp.y) > 8) cancelLp(); return; }
    if (!drag) return;
    // segundo dedo na tela = pinça de zoom: desfaz o arrasto
    if (window.__brisaPinch) { for (const k of Object.keys(c)) if (!(k in drag.snap)) delete c[k]; Object.assign(c, drag.snap); for (const g of drag.group || []) { g.o.start = g.start; if (g.el) { g.el.style.transform = ''; g.el.classList.remove('dragging'); layoutClip(g.el, g.o); } } drag = null; el.classList.remove('dragging', 'lifted'); el.style.transform = ''; layoutClip(el, c); return; }
    const dx = (e.clientX - drag.x) / Z, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(dy) < 5) return;
    if (!drag.moved) { drag.moved = true; el.classList.add('dragging'); }
    const u = unitLen(c);
    let label = '';
    if (drag.mode === 'move') {
      let s = drag.start + dx;
      const a = snapTime(tl, s, c), b = snapTime(tl, s + drag.dur, c);
      s = a.hit || !b.hit ? a.t : b.t - drag.dur;
      const G = drag.group || [];
      // o grupo não passa do começo nem sai das faixas existentes
      const minS = Math.min(drag.start, ...G.map((g) => g.start));
      c.start = Math.max(drag.start - minS, s);
      const tis = [drag.ti, ...G.map((g) => g.ti)];
      const dti = Math.max(-Math.min(...tis), Math.min(tl.tracks.length - 1 - Math.max(...tis), Math.round(dy / rowH())));
      const ti = drag.ti + dti;
      el.style.transform = `translateY(${dti * rowH()}px)`;
      drag.newTi = ti; drag.dti = dti;
      for (const g of G) { g.o.start = g.start + (c.start - drag.start); if (g.el) { g.el.classList.add('dragging'); g.el.style.transform = `translateY(${dti * rowH()}px)`; layoutClip(g.el, g.o); } }
      label = (G.length ? (G.length + 1) + ' blocos · ' : '') + 'Início ' + fmtPrecise(c.start) + (ti !== drag.ti ? ' · ' + tl.tracks[ti].name : '');
    } else if (drag.mode === 'trimR') {
      const base = drag.start - drag.off;
      const units = []; for (let k = 1; k < 400 && base + k * u < drag.start + drag.dur + 600; k++) units.push(base + k * u);
      let e2 = snapTime(tl, drag.start + drag.dur + dx, c, units).t;
      e2 = Math.max(drag.start + 0.1, e2);
      setClipDur(c, e2 - drag.start); if (c.off > 0) c.dur = e2 - drag.start;
      label = 'Duração ' + fmtPrecise(clipDur(c)) + (c.dur > 0 ? '' : ' (' + c.reps + '×)');
    } else if (drag.mode === 'trimL') {
      const base = drag.start - drag.off;
      const units = []; for (let k = 0; k < 400 && base + k * u < drag.start + drag.dur; k++) units.push(base + k * u);
      let s = snapTime(tl, drag.start + dx, c, units).t;
      s = Math.max(0, Math.min(drag.start + drag.dur - 0.1, s));
      const d = s - drag.start;
      c.start = s; c.off = (((drag.off + d) % u) + u) % u; if (c.off < 1e-4 || u - c.off < 1e-4) c.off = 0;
      setClipDur(c, drag.dur - d); if (c.off > 0) c.dur = drag.dur - d;
      label = 'Começa em ' + fmtPrecise(c.start) + ' · ' + fmtPrecise(clipDur(c));
    } else if (drag.mode === 'fadeIn') {
      c.fadeIn = Math.round(Math.max(0, Math.min(clipDur(c) - c.fadeOut, drag.fi + dx)) * 10) / 10;
      label = 'Entrada suave ' + secFmt(c.fadeIn);
    } else {
      c.fadeOut = Math.round(Math.max(0, Math.min(clipDur(c) - c.fadeIn, drag.fo - dx)) * 10) / 10;
      label = 'Saída suave ' + secFmt(c.fadeOut);
    }
    tip.textContent = label;
    layoutClip(el, c);
  });
  const end = (e) => {
    if (lp) {
      // toque curto (sem segurar): só seleciona
      cancelLp();
      if (e?.type === 'pointerup' && selMode) { toggleMsel(c); return; }
      if (e?.type === 'pointerup' && !msel.has(c.id) && grpOf(c).length) { selectGroup(c); return; }
      if (e?.type === 'pointerup' && (selClipId !== c.id || msel.size)) { clipTapAt = Date.now(); msel.clear(); selClipId = c.id; selTrackId = c.track; renderEditor(); }
      return;
    }
    if (!drag) return;
    const d = drag; drag = null;
    el.classList.remove('dragging', 'lifted');
    if (d.moved && d.mode === 'move' && d.newTi !== undefined) {
      c.track = tl.tracks[d.newTi].id;
      for (const g of d.group || []) g.o.track = tl.tracks[g.ti + (d.dti || 0)].id;
    }
    if (d.moved && d.group?.length) { clipTapAt = Date.now(); selTrackId = c.track; selClipId = null; tlChanged(); replaySoon(200); return; }
    if (d.grpPick) { clipTapAt = Date.now(); selClipId = null; selTrackId = c.track; renderEditor(); return; }
    if (d.moved) { msel.clear(); selClipId = c.id; selTrackId = c.track; tlChanged(); replaySoon(200); return; }
    if (selMode) { toggleMsel(c); return; }
    if (selClipId !== c.id || msel.size) { clipTapAt = Date.now(); msel.clear(); selClipId = c.id; selTrackId = c.track; renderEditor(); }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('dblclick', () => auditionToggle(c));
  return el;
}
const fmtPrecise = (s) => { s = Math.round(s * 10) / 10; const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };

// ---------- painel do bloco selecionado (abas: Bloco · Efeitos · Som)
const KIND_NAMES = { som: 'Ambiente', inst: 'Instrumento', efeito: 'Efeito pontual', musica: 'Música', mix: 'Mistura', audio: 'Meu áudio', proj: 'Outro projeto' };
function inspector(c) {
  const tl = tlState();
  const ch = (re = false) => { save(); if (re) renderEditor(); else updateClipView(c); replaySoon(); };
  const tabs = [['clip', '🎚️ Bloco'], ['fx', '🎛️ Efeitos' + (fxOn(c.fx) ? ' •' : '')], ['som', '🎵 Som']];
  const tab = tabs.some(([v]) => v === ed.itab) ? ed.itab : 'clip';
  const body = h('div', { class: 'inspbody' });
  if (tab === 'clip') body.append(...clipTab(c, ch));
  else if (tab === 'fx') body.append(...fxTab(c, ch));
  else body.append(...soundTab(c, ch));
  return h('section', { class: 'card inspcard' },
    h('div', { class: 'insphead k-' + c.kind },
      h('i', { class: 'dot' }),
      h('div', { class: 'ihtxt' }, h('h3', {}, clipName(c)), h('small', { class: 'hint' }, `${KIND_NAMES[c.kind] || ''} · ${tl.tracks.find((t) => t.id === c.track)?.name || ''} · ${fmtTime(c.start)}–${fmtTime(clipEnd(c))}`)),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar (Esc)', title: 'Fechar (Esc)', onclick: () => { selClipId = null; renderEditor(); } }, '✕')),
    h('div', { class: 'itabs', role: 'tablist' }, tabs.map(([v, t]) => h('button', { type: 'button', role: 'tab', class: 'itab' + (v === tab ? ' on' : ''), 'aria-selected': String(v === tab), onclick: () => { ed.itab = v; renderEditor(); } }, t))),
    body);
}

function clipTab(c, ch) {
  const u = unitLen(c), dur = clipDur(c);
  const reps = h('b', { class: 'repn' }, String(c.reps));
  const setFx = (k, v) => { c.fx = { ...(c.fx || {}), [k]: v }; };
  return [
    h('div', { class: 'grid2' },
      slider('Volume', c.vol, 0, 1.5, 0.01, (v) => { c.vol = v; ch(); }, volFmt),
      slider('Pan (esquerda ↔ direita)', c.fx?.pan || 0, -1, 1, 0.01, (v) => { setFx('pan', Math.abs(v) < 0.02 ? 0 : v); ch(); }, panFmt),
      slider('Entrada suave (fade in)', c.fadeIn, 0, Math.max(1, Math.min(30, dur)), 0.1, (v) => { c.fadeIn = Math.min(v, dur - c.fadeOut); ch(); }, secFmt),
      slider('Saída suave (fade out)', c.fadeOut, 0, Math.max(1, Math.min(30, dur)), 0.1, (v) => { c.fadeOut = Math.min(v, dur - c.fadeIn); ch(); }, secFmt)),
    h('div', { class: 'grid2' },
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Começa em (segundos)'), h('input', { type: 'number', min: 0, step: 0.1, value: Math.round(c.start * 100) / 100, onchange: (e) => { c.start = Math.max(0, +e.target.value || 0); ch(true); } })),
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Duração (segundos)'), h('input', { type: 'number', min: 0.1, step: 0.1, value: Math.round(dur * 100) / 100, onchange: (e) => { setClipDur(c, Math.max(0.1, +e.target.value || dur)); if (c.off > 0) c.dur = Math.max(0.1, +e.target.value || dur); ch(true); } }))),
    h('div', { class: 'row repsrow' },
      h('span', { class: 'lbl' }, 'Repetições do loop'),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Menos repetições', onclick: () => { setClipReps(c, c.reps - 1); ch(true); } }, '−'),
      reps,
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Mais repetições', onclick: () => { setClipReps(c, c.reps + 1); ch(true); } }, '+'),
      h('span', { class: 'hint' }, `${fmtTime(u)} cada${c.dur > 0 ? ' · aparado em ' + fmtPrecise(dur) : ''}`)),
    toggle('Silenciar este bloco', !!c.mute, (v) => { c.mute = v; ch(true); }),
  ];
}

// 🗣️ Voz: mudar tom e timbre de uma voz gravada (PSOLA em js/audio/voice.js, no aparelho)
function voiceBox(c, ch, open = true) {
  const fx = { ...CLIP_FX_DEF, ...(c.fx || {}) };
  const vp = voicePart(c.fx); // só para saber qual pronto está ativo
  const curV = Object.entries(VOICE_PRESETS).find(([, p]) => ['vPitch', 'vForm', 'vExpr'].every((k) => (p.fx[k] ?? CLIP_FX_DEF[k]) === (vp[k] ?? CLIP_FX_DEF[k])))?.[0] || null;
  const setV = (o) => { c.fx = cleanFx({ ...withoutVoice(c.fx), ...o }) || null; };
  return h('details', { class: 'fxgroup voicebox', open, ontoggle: (e) => { fxUi.open.voz = e.target.open; } },
    h('summary', {}, '🗣️ Voz: tom e timbre' + (voiceOn(c.fx) ? ' •' : '')),
    h('p', { class: 'hint' }, 'Para gravações de voz (fala ou canto de uma pessoa só). Muda a altura e o "jeito" da voz mantendo respiração, sotaque e entonação. Mudanças pequenas soam mais naturais.'),
    chips(Object.entries(VOICE_PRESETS).map(([v, p]) => ({ v, t: p.name })), curV, (v) => { setV(VOICE_PRESETS[v].fx); ch(true); }, 'small fxpresets'),
    h('div', { class: 'grid2' }, VOICE_CONTROLS.map((k) => slider(k.label, fx[k.key], k.min, k.max, k.step, (v) => { setV({ ...voicePart(c.fx), [k.key]: v }); ch(); }, FXFMT[k.fmt]))),
    pro.tuneBox(c, ch),
    h('p', { class: 'hint' }, 'Dica: para trocar de voz masculina ↔ feminina, mexa no Tom e no Timbre juntos. Só o Tom muito alto ou baixo soa artificial.'));
}

// ---------- v1.68: painel de efeitos do bloco em seções (prontos, voz, equalizar, espaço, movimento, ritmo, lo-fi, volume, cor)
// v1.88: a regulagem manual fica sempre à vista; `open` guarda quais grupos a pessoa abriu ou fechou
const fxUi = { cat: 'all', q: '', open: { eq: true, color: true, space: true } };
const FX_MINE_KEY = 'brisa-fx-meus', FX_CLIP_KEY = 'brisa-fx-copia';
const fxMine = () => { try { return JSON.parse(localStorage.getItem(FX_MINE_KEY) || '[]'); } catch { return []; } };
const fxCopied = () => { try { return JSON.parse(localStorage.getItem(FX_CLIP_KEY) || 'null'); } catch { return null; } };
/** Copia os efeitos (menos o lado do som, que é de cada bloco). */
function copyFx(c) {
  const fx = { ...(cleanFx(c.fx) || {}) }; delete fx.pan;
  localStorage.setItem(FX_CLIP_KEY, JSON.stringify({ fx, from: clipName(c), fxp: c.fxp || null }));
  toast(Object.keys(fx).length ? 'Efeitos copiados de "' + clipName(c) + '". Toque em outro bloco e use 📥 Colar efeitos.' : 'Este bloco não tem efeitos para copiar.');
}
/** Cola os efeitos copiados em vários blocos (mantém o lado do som de cada um). */
function pasteFx(list) {
  const cp = fxCopied(); if (!cp) { toast('Copie os efeitos de um bloco primeiro (📋 Copiar efeitos).'); return false; }
  for (const x of list) { x.fx = cleanFx({ ...cp.fx, pan: x.fx?.pan || 0 }) || null; if (cp.fxp) x.fxp = { ...cp.fxp }; else delete x.fxp; }
  return true;
}
/** Tempo do eco que cai na batida do projeto. */
const beatEcho = (bpm, beats) => Math.round((60 / (bpm || 90)) * beats * 1000) / 1000;

/** Curva do equalizador (graves → agudos) desenhada a partir dos mesmos filtros do processamento. */
function eqCurve(fx) {
  const cv = h('canvas', { class: 'eqcurve', width: 600, height: 120, 'aria-label': 'Curva do equalizador' });
  const draw = () => {
    const W = cv.width, H = cv.height, g = cv.getContext('2d'); if (!g) return;
    const sr = 48000, bands = [];
    if (fx.hp > 0.001) bands.push(['hp', hpHz(fx.hp), 0.707, 0]);
    if (fx.lp < 0.999) bands.push(['lp', Math.min(sr * 0.45, lpHz(fx.lp)), 0.707, 0]);
    if (fx.low) bands.push(['ls', 180, 0.707, fx.low]);
    if (fx.mid) bands.push(['peak', 1100, 0.8, fx.mid]);
    if (fx.high) bands.push(['hs', 5200, 0.707, fx.high]);
    if (fx.sub) bands.push(['peak', 55, 0.9, fx.sub]);
    if (fx.pres) bands.push(['peak', 3000, 0.9, fx.pres]);
    if (fx.air) bands.push(['hs', 12000, 0.707, fx.air]);
    const co = bands.map(([t, f, q, gn]) => biquadCoefs(t, f, q, sr, gn));
    const dbAt = (f) => {
      const w = 2 * Math.PI * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
      let db = 0;
      for (const [b0, b1, b2, a1, a2] of co) {
        const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
        db += 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di) + 1e-12);
      }
      return db;
    };
    g.clearRect(0, 0, W, H);
    const y = (db) => H / 2 - Math.max(-18, Math.min(18, db)) / 18 * (H / 2 - 8);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '18px system-ui';
    for (const [f, t] of [[50, 'graves'], [500, 'médios'], [5000, 'agudos']]) { const x = Math.log(f / 20) / Math.log(1000) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillText(t, x + 4, H - 6); }
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, '#8fd3c7'); grad.addColorStop(1, '#b7a6ff');
    g.strokeStyle = grad; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x <= W; x += 3) { const f = 20 * Math.pow(1000, x / W), yy = y(dbAt(f)); x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = 'rgba(143,211,199,.08)'; g.fill();
  };
  cv.redraw = draw; requestAnimationFrame(draw);
  return cv;
}

/** Grade de efeitos prontos (com busca, categorias e "Meus efeitos"). onPick(id, fx, nome). */
function presetGrid(cur, onPick, opts = {}) {
  const wrap = h('div', { class: 'fxpick' });
  const draw = () => {
    wrap.innerHTML = '';
    const mine = fxMine();
    const cats = [...FX_CATS, ...(mine.length ? [{ id: 'meus', t: '⭐ Meus efeitos' }] : [])];
    const q = fxUi.q.trim().toLowerCase();
    let items = fxUi.cat === 'meus' ? mine.map((m, i) => ({ id: 'meu:' + i, name: '⭐ ' + m.name, fx: m.fx }))
      : Object.entries(CLIP_FX_PRESETS).filter(([id, p]) => id !== 'limpo' && (fxUi.cat === 'all' || p.cat === fxUi.cat)).map(([id, p]) => ({ id, name: p.name, fx: p.fx }));
    if (q) items = [...Object.entries(CLIP_FX_PRESETS).filter(([id]) => id !== 'limpo').map(([id, p]) => ({ id, name: p.name, fx: p.fx })), ...mine.map((m, i) => ({ id: 'meu:' + i, name: '⭐ ' + m.name, fx: m.fx }))]
      .filter((it) => it.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q.normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
    const search = h('input', { type: 'search', class: 'fxq', placeholder: '🔎 Procurar efeito (ex.: rádio, eco, sonho)', value: fxUi.q, 'aria-label': 'Procurar efeito pronto',
      oninput: (e) => { fxUi.q = e.target.value; const pos = e.target.selectionStart; draw(); const s = wrap.querySelector('.fxq'); s.focus(); s.setSelectionRange(pos, pos); } });
    wrap.append(search,
      q ? null : h('div', { class: 'fxcats', role: 'tablist' }, cats.map((ct) => h('button', { type: 'button', role: 'tab', class: 'fxcat' + (ct.id === fxUi.cat ? ' on' : ''), 'aria-selected': String(ct.id === fxUi.cat), onclick: () => { fxUi.cat = ct.id; draw(); } }, ct.t))),
      // celular: lista compacta no lugar dos botões (sobra espaço para os efeitos)
      q ? null : h('select', { class: 'fxcatsel', 'aria-label': 'Grupo de efeitos', onchange: (e) => { fxUi.cat = e.target.value; draw(); } }, cats.map((ct) => h('option', { value: ct.id, selected: ct.id === fxUi.cat }, ct.t))),
      items.length ? h('div', { class: 'fxpgrid' }, items.map((it) => {
        const [ic, ...rest] = it.name.split(' ');
        const hasIc = /\p{Extended_Pictographic}/u.test(ic);
        const btn = h('button', { type: 'button', class: 'fxp' + (it.id === cur ? ' on' : ''), title: it.name, onclick: () => onPick(it.id, it.fx, it.name) },
          h('span', { class: 'fxpi', 'aria-hidden': 'true' }, hasIc ? ic : '🎛️'), h('span', { class: 'fxpn' }, hasIc ? rest.join(' ') : it.name));
        if (it.id.startsWith('meu:') && !opts.noDelete) btn.append(h('span', { class: 'fxpdel', role: 'button', title: 'Apagar dos meus efeitos', 'aria-label': 'Apagar ' + it.name,
          onclick: (e) => { e.stopPropagation(); const m = fxMine(); m.splice(+it.id.slice(4), 1); localStorage.setItem(FX_MINE_KEY, JSON.stringify(m)); if (!m.length) fxUi.cat = 'all'; draw(); toast('Apagado dos seus efeitos'); } }, '✕'));
        return btn;
      })) : h('p', { class: 'hint' }, 'Nenhum efeito com esse nome. Tente outra palavra.'));
  };
  draw();
  return wrap;
}

/**
 * Regulagem manual completa (graves, médios, agudos, estéreo, reverb, eco…), em grupos que abrem e fecham.
 * `get()` devolve o fx inteiro (com os padrões) e `apply(patch)` grava; serve para um bloco, vários ou a faixa toda.
 * Devolve { els, sync }: sync() acerta os controles na tela quando o valor muda por fora (ex.: modelo pronto).
 */
function manualFx({ get, apply, bpm }) {
  const f = get(), syncs = [];
  // tamanho da sala, tempo do eco etc. só são gravados com o reverb/eco ligado: guarda o que foi escolhido antes disso
  const AUX = { revSize: 'rev', echoTime: 'echo', echoFb: 'echo', pingpong: 'echo' };
  const aux = {};
  const put = (k, v) => {
    if (AUX[k]) aux[k] = v;
    const patch = { [k]: v };
    for (const a of Object.keys(aux)) if (AUX[a] === k) patch[a] = aux[a];
    apply(patch); sync(k);
  };
  const sync = (skip) => {
    Object.assign(f, get());
    for (const a of Object.keys(aux)) { if (f[AUX[a]] > 0) delete aux[a]; else f[a] = aux[a]; }
    for (const fn of syncs) fn(skip);
  };
  const els = CLIP_FX_SECTIONS.map((S) => {
    const keys = S.items.map((k) => k.key);
    const curve = S.id === 'eq' ? eqCurve(f) : null;
    if (curve) syncs.push(() => curve.redraw());
    const grid = h('div', { class: 'grid2' });
    for (const k of S.items) {
      if (k.type === 'bool') {
        const el = toggle(k.label, !!f[k.key], (v) => put(k.key, v)); grid.append(el);
        const inp = el.querySelector('input'); syncs.push(() => { inp.checked = !!f[k.key]; });
      } else if (k.type === 'sel') {
        const el = select(k.label, k.opts, f[k.key], (v) => put(k.key, isNaN(+v) ? v : +v)); grid.append(el);
        const sel = el.querySelector('select'); syncs.push(() => { sel.value = String(f[k.key]); });
      } else {
        const fmt = FXFMT[k.fmt], el = slider(k.label, f[k.key], k.min, k.max, k.step, (v) => put(k.key, v), fmt); grid.append(el);
        const inp = el.querySelector('input'), out = el.querySelector('.val');
        syncs.push((skip) => { if (skip === k.key) return; inp.value = f[k.key]; out.textContent = fmt(f[k.key]); });
      }
      if (k.beat) {
        const beats = [[1, '1 batida'], [0.75, '¾ (pontuado)'], [0.5, '½'], [0.25, '¼'], [2, '2 batidas']].map(([b, t]) => {
          const btn = h('button', { type: 'button', class: 'chip', onclick: () => { apply({ echoTime: beatEcho(bpm, b), ...(f.echo > 0 ? {} : { echo: 0.35 }) }); delete aux.echoTime; sync(); } }, t);
          const mark = () => btn.classList.toggle('on', Math.abs(f.echoTime - beatEcho(bpm, b)) < 0.003);
          mark(); syncs.push(mark); return btn;
        });
        grid.append(h('div', { class: 'ctl beatrow' }, h('span', { class: 'lbl' }, 'Eco na batida (' + bpm + ' BPM)'), h('div', { class: 'chips small' }, beats)));
      }
    }
    const zero = h('button', { type: 'button', class: 'btn small ghost', onclick: () => {
      for (const k of keys) delete aux[k];
      apply(Object.fromEntries(keys.map((k) => [k, CLIP_FX_DEF[k]]))); sync();
    } }, '↺ Zerar ' + S.group.toLowerCase());
    const sum = h('summary', {}, h('span', { 'aria-hidden': 'true' }, S.icon + ' '), S.group);
    const mark = () => { const on = keys.some((k) => !FX_AUX.has(k) && f[k] !== CLIP_FX_DEF[k]); sum.classList.toggle('has', on); zero.style.display = on ? '' : 'none'; };
    mark(); syncs.push(mark);
    return h('details', { class: 'fxgroup fxman', 'data-sec': S.id, open: !!fxUi.open[S.id], ontoggle: (e) => { fxUi.open[S.id] = e.target.open; } },
      sum, h('p', { class: 'hint' }, S.tip), ...(curve ? [curve] : []), grid,
      ...(S.id === 'pulse' ? [h('p', { class: 'hint' }, `Segue o andamento do projeto: ${bpm} BPM. Mudou o BPM? Mexa de novo num ajuste daqui para acompanhar.`)] : []),
      zero);
  });
  return { els, sync };
}
/** Grava um ajuste manual num bloco (deixa de ser "o modelo pronto"; o pulso segue o BPM do projeto). */
function patchFx(x, patch, bpm) {
  const o = { ...(x.fx || {}), ...patch };
  if (Object.keys(patch).some((k) => PULSE_KEYS.includes(k) || k === 'pulseDiv')) o.bpm = bpm;
  x.fx = cleanFx(o) || null;
  if (x.fxp && Object.keys(patch).some((k) => k !== 'pan')) delete x.fxp;
}
/** Regulagem manual de vários blocos ao mesmo tempo (marcados ou a faixa inteira): mexer num controle vale para todos. */
function manualFxMany(list, live) {
  const bpm = tlState().bpm || 90;
  const get = () => {
    const all = list.map((x) => ({ ...CLIP_FX_DEF, ...(x.fx || {}) })), o = { ...CLIP_FX_DEF };
    for (const S of CLIP_FX_SECTIONS) for (const k of S.items) o[k.key] = k.type === 'bool' ? all.every((a) => a[k.key]) : k.type === 'sel' ? all[0][k.key] : avg(all.map((a) => a[k.key]));
    return o;
  };
  return manualFx({ get, bpm, apply: (patch) => { for (const x of list) patchFx(x, patch, bpm); live(); } });
}
/** Grupo recolhido com os modelos prontos: um extra, depois da regulagem manual. */
function presetsBox(...kids) {
  return h('details', { class: 'fxgroup fxready', open: !!fxUi.open.presets, ontoggle: (e) => { fxUi.open.presets = e.target.open; } },
    h('summary', {}, '✨ Modelos prontos (opcional)'), ...kids.filter(Boolean));
}

function fxTab(c, ch) {
  const bpm = tlState().bpm || 90;
  const fx = () => ({ ...CLIP_FX_DEF, ...(c.fx || {}) });
  const root = h('div', { class: 'fxpanel' });
  function draw() {
    root.innerHTML = '';
    const onRow = h('div', { class: 'fxon', 'aria-live': 'polite' });
    const man = manualFx({ get: fx, bpm, apply: (patch) => { patchFx(c, patch, bpm); live(); } });
    const clear = h('button', { class: 'btn ghost small', type: 'button', onclick: () => { const p = fx().pan; c.fx = p ? { pan: p } : null; delete c.fxp; ch(true); redraw(); toast('Efeitos tirados (↶ desfaz)'); } }, '↺ Tirar todos');
    const goTo = (sec) => { const d = root.querySelector(sec === 'voz' ? '.voicebox' : `.fxman[data-sec="${sec}"]`); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
    const paintOn = () => {
      const act = activeFx(c.fx), v = voiceOn(c.fx);
      onRow.innerHTML = '';
      if (!act.length && !v) onRow.append(h('span', { class: 'hint' }, 'Arraste os controles abaixo para regular o som do seu jeito.'));
      else {
        onRow.append(h('span', { class: 'lbl' }, 'Ligados'));
        if (v) onRow.append(h('span', { class: 'fxonc' }, h('button', { type: 'button', onclick: () => goTo('voz') }, '🗣️ Voz'),
          h('button', { type: 'button', class: 'x', 'aria-label': 'Tirar a mudança de voz', onclick: () => { c.fx = cleanFx(withoutVoice(c.fx)) || null; ch(true); redraw(); } }, '✕')));
        for (const k of act) onRow.append(h('span', { class: 'fxonc' },
          h('button', { type: 'button', title: 'Ajustar', onclick: () => goTo(FX_SECTION_OF[k]) }, FX_LABELS[k]),
          h('button', { type: 'button', class: 'x', 'aria-label': 'Desligar ' + FX_LABELS[k], title: 'Desligar', onclick: () => { patchFx(c, { [k]: CLIP_FX_DEF[k] }, bpm); live(); man.sync(); } }, '✕')));
      }
      clear.style.display = fxOn(withoutVoice(c.fx)) || v ? '' : 'none';
    };
    const live = () => {
      paintOn(); ch();
      // regulou à mão: já não é "o modelo", então ele se desmarca e a força dele não pode apagar o ajuste
      if (!c.fxp) { root.querySelector('.fxp.on')?.classList.remove('on'); root.querySelector('.fxamt')?.remove(); }
    };
    // troca o efeito inteiro (modelo pronto, sorteio), mantendo o lado do som e a voz
    const swap = (base) => { const o = { ...base, pan: fx().pan, ...voicePart(c.fx) }; if (PULSE_KEYS.some((x) => o[x] > 0)) o.bpm = bpm; c.fx = cleanFx(o) || null; };
    const ready = presetsBox(
      h('p', { class: 'hint' }, 'Um modelo só põe os controles acima numa posição inicial. Depois regule cada um à mão.'),
      presetGrid(c.fxp?.id || null, (id, pfx, name) => {
        const mine = id.startsWith('meu:'), k = mine ? 1 : c.fxp?.k ?? 1;
        swap(mine ? pfx : presetFx(id, k)); c.fxp = { id, k };
        ch(true); redraw(); toast('Efeito: ' + name);
      }),
      c.fxp && !c.fxp.id.startsWith('meu:') ? h('div', { class: 'fxamt' }, slider('Força do efeito "' + CLIP_FX_PRESETS[c.fxp.id]?.name + '"', c.fxp.k, 0.2, 1.5, 0.05, (v) => {
        const id = c.fxp.id; swap(presetFx(id, v)); c.fxp = { id, k: v }; live(); man.sync();
      }, (v) => Math.round(v * 100) + '%')) : null,
      h('div', { class: 'row fxmore' },
        h('button', { type: 'button', class: 'btn small', title: 'Sorteia uma combinação de efeitos', onclick: () => { const r = randomFx(); swap(r.fx); delete c.fxp; ch(true); redraw(); toast('🎲 ' + r.names.join(' + ')); } }, '🎲 Surpreenda-me'),
        h('button', { type: 'button', class: 'btn small', title: 'Guardar esta regulagem para usar em outros blocos e projetos', onclick: () => {
          if (!activeFx(c.fx).length) { toast('Regule algum controle primeiro.'); return; }
          const name = (prompt('Nome do seu efeito:', c.fxp?.id && CLIP_FX_PRESETS[c.fxp.id] ? CLIP_FX_PRESETS[c.fxp.id].name.replace(/^\S+\s/, '') + ' (meu)' : 'Meu efeito') || '').trim();
          if (!name) return;
          const m = fxMine(); const o = { ...(cleanFx(c.fx) || {}) }; delete o.pan;
          m.unshift({ name: name.slice(0, 40), fx: o }); localStorage.setItem(FX_MINE_KEY, JSON.stringify(m.slice(0, 40)));
          fxUi.cat = 'meus'; fxUi.q = ''; redraw(); toast('⭐ Guardado em "Meus efeitos"');
        } }, '⭐ Guardar como meu efeito')));
    const cp = fxCopied();
    const foot = h('div', { class: 'row fxfoot' },
      h('button', { class: 'btn ghost small', type: 'button', onclick: () => auditionToggle(c) }, '🎧 Ouvir'),
      abBtn(c),
      h('button', { class: 'btn ghost small', type: 'button', title: 'Copiar os efeitos deste bloco para colar em outros', onclick: () => { copyFx(c); } }, '📋 Copiar'),
      cp ? h('button', { class: 'btn ghost small', type: 'button', title: 'Colar os efeitos copiados de "' + cp.from + '"', onclick: () => { pasteFx([c]); ch(true); redraw(); toast('Efeitos de "' + cp.from + '" colados'); } }, '📥 Colar') : null,
      clear);
    root.append(onRow, ...(c.kind === 'audio' ? [voiceBox(c, (re) => { paintOn(); ch(re); if (re) redraw(); }, !!fxUi.open.voz)] : []), ...man.els, ready, foot);
    paintOn();
  }
  // redesenha tudo (quando o pai não redesenha, como na janela de efeitos)
  function redraw() { if (root.isConnected) draw(); }
  draw();
  return [root];
}

/** Botão de comparar: alterna entre ouvir o bloco com e sem os efeitos. */
function abBtn(c) {
  const b = h('button', { type: 'button', class: 'btn ghost small abbtn' + (timeline.bypassFx ? ' on' : ''), title: 'Comparar: ouvir sem os efeitos e voltar',
    'aria-pressed': String(!!timeline.bypassFx), onclick: () => {
      timeline.bypassFx = !timeline.bypassFx; timeline.bypassClip = c.id;
      b.classList.toggle('on', timeline.bypassFx); b.setAttribute('aria-pressed', String(timeline.bypassFx));
      b.textContent = timeline.bypassFx ? '🅱 Ouvindo SEM efeitos' : '🅰🅱 Comparar';
      if (timeline.playing) tlPlay(timeline.position() ?? playhead);
      else timeline.audition(c).catch(() => {});
      toast(timeline.bypassFx ? 'Ouvindo sem efeitos. Toque de novo para voltar.' : 'Ouvindo com os efeitos');
    } }, timeline.bypassFx ? '🅱 Ouvindo SEM efeitos' : '🅰🅱 Comparar');
  return b;
}
/** Sai do modo "sem efeitos" (ao fechar o painel ou trocar de bloco). */
function endBypass() { if (!timeline.bypassFx) return; timeline.bypassFx = false; replaySoon(50); }

function soundTab(c, ch) {
  const els = [];
  if (c.link) els.push(h('p', { class: 'linkhint' }, `🔗 Ligado à aba ${c.link === 'music' ? 'Música' : 'Sons'}: ${c.link === 'music' ? 'estilo, ajustes' : 'ajustes'} e volume mudam lá também. Apagar este bloco ${c.link === 'music' ? 'desliga a música' : 'desliga o som'} deste projeto.`));
  if (c.kind === 'proj') {
    const m = projIndex.find((p) => p.id === c.ref);
    els.push(h('p', { class: 'hint' }, m ? `O som inteiro do projeto "${m.name}" (${fmtTime(projLen(m))}), salvo ${fmtDate(m.updated)}. Mudou o projeto? Este bloco acompanha.` : 'Esse projeto foi apagado; o bloco fica em silêncio.'),
      m ? h('button', { class: 'btn', type: 'button', onclick: () => switchTo(m.id).then(() => toast('Projeto aberto: ' + m.name)) }, '📁 Abrir este projeto') : null);
    return els;
  }
  if (c.kind === 'som') {
    els.push(select('Duração de cada repetição', [10, 15, 20, 30, 45, 60, 90, 120].map((v) => ({ v, t: fmtTime(v) })), c.loopSec, (v) => { c.loopSec = +v; ch(true); }));
    els.push(h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => { c.seed = Math.floor(Math.random() * 1e6); ch(true); timeline.audition(c); } }, '🎲 Nova variação')));
    els.push(h('details', { open: true }, h('summary', {}, 'Editar o som (altura, timbre, posição…)'), ...soundControls(c.ref, c.params, () => ch())));
  } else if (c.kind === 'inst') {
    const k = c.inst;
    const isKit = k.inst === 'kit';
    els.push(
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => { k.seed = Math.floor(Math.random() * 1e9); ch(true); toast('Nova variação deste instrumento'); } }, '🎲 Nova variação'),
        h('button', { class: 'btn', type: 'button', onclick: () => openClipNotes(c) }, isKit ? '🥁 Editar batidas' : '🎹 Editar notas')),
      Array.isArray(k.notes) ? h('p', { class: 'hint' }, `Notas editadas à mão (${k.notes.length}). "Nova variação" não muda as notas; use "Voltar ao automático" no editor de notas.`) : null,
      h('div', { class: 'grid2' },
        select('Instrumento', [{ v: 'kit', t: '🥁 Percussão' }, ...Object.entries(INSTRUMENTS).map(([v, t]) => ({ v, t }))], k.inst, (v) => {
          k.inst = v; if (v === 'kit') { k.pat = 'ritmo'; k.kit = k.kit || 'lofi'; } else if (k.pat === 'ritmo') k.pat = 'melodia';
          k.name = v === 'kit' ? KITS[k.kit].name : INSTRUMENTS[v]; ch(true); }),
        isKit ? select('Ritmo', Object.entries(KITS).map(([v, t]) => ({ v, t: t.name })), k.kit, (v) => { k.kit = v; k.name = KITS[v].name; ch(true); })
          : select('O que tocar', Object.entries(PATTERNS).filter(([v]) => v !== 'ritmo').map(([v, t]) => ({ v, t })), k.pat, (v) => { k.pat = v; ch(); }),
        select('Clima (tema)', Object.entries(THEMES).map(([v, t]) => ({ v, t: t.icon + ' ' + t.name })), k.theme, (v) => { k.theme = v; ch(); }),
        isKit ? null : select('Escala', Object.keys(SCALES).map((v) => ({ v, t: v })), k.scale, (v) => { k.scale = v; ch(); }),
        select('Tom', KEYS.map((x, i) => ({ v: i, t: x })), k.key, (v) => { k.key = +v; ch(); }),
        select('Compassos por repetição', [1, 2, 4, 8, 16].map((v) => ({ v, t: v + (v > 1 ? ' compassos' : ' compasso') })), k.bars, (v) => { k.bars = +v; ch(true); })),
      slider('Velocidade (BPM)', k.bpm, 40, 220, 1, (v) => { k.bpm = v; ch(); }, (v) => v + ' BPM'),
      isKit ? null : slider('Altura (oitava)', k.oct, -2, 2, 1, (v) => { k.oct = v; ch(); }, (v) => (v > 0 ? '+' : '') + v),
      slider('Quantidade de notas', k.dens, 0.1, 0.95, 0.05, (v) => { k.dens = v; ch(); }),
      slider('Espaço (reverb)', k.space, 0, 1, 0.05, (v) => { k.space = v; ch(); }),
      slider('Brilho (timbre)', k.bright, 0, 1, 0.05, (v) => { k.bright = v; ch(); }),
      slider('Lo-fi (fita e vinil)', k.lofi, 0, 1, 0.05, (v) => { k.lofi = v; ch(); }));
  } else if (c.kind === 'audio') {
    els.push(...pro.audioTools(c, ch));
    els.push(slider('Intervalo entre as repetições', Math.max(c.every || 0, c.len), Math.ceil(c.len), Math.max(300, Math.ceil(c.len) + 60), 1, (v) => { c.every = v; ch(); }, (v) => fmtTime(v)),
      h('p', { class: 'hint' }, 'Com intervalo maior que a duração, o áudio toca, fica em silêncio e volta (bom para mantras e frases).'));
  } else if (c.kind === 'efeito') {
    const minE = Math.ceil(effectLen(c.ref, c.params));
    els.push(
      slider('Intervalo entre as vezes', Math.max(c.every, minE), minE, 300, 1, (v) => { c.every = v; ch(); }, (v) => fmtTime(v)),
      h('p', { class: 'hint' }, `O efeito toca ${c.reps}× (uma vez a cada ${fmtTime(unitLen(c))}). Mude quantas vezes na aba Bloco.`),
      ...FX_CONTROLS.map((k) => slider(k.label, c.params[k.key] ?? k.def, k.min, k.max, k.step, (v) => { c.params[k.key] = v; ch(); }, FMT[k.fmt])),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => { c.seed = Math.floor(Math.random() * 1e6); ch(); timeline.audition(c); } }, '🎲 Variação')));
  } else if (c.kind === 'musica') {
    const m = c.music;
    els.push(select('Estilo', Object.entries(STYLES).map(([v, st]) => ({ v, t: st.name })), m.style, (v) => { c.music = { ...defaultMusic(v), vol: m.vol }; ch(true); }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { m.seed = Math.floor(Math.random() * 1e9); ch(true); toast('Nova composição para este bloco'); } }, '🎲 Nova variação'),
      slider('Velocidade (BPM)', m.bpm, 40, 140, 1, (v) => { m.bpm = v; ch(true); }, (v) => v + ' BPM'),
      select('Tom', KEYS.map((k, i) => ({ v: i, t: k })), m.key, (v) => { m.key = +v; ch(); }),
      select('Compassos por repetição', (STYLES[m.style].fixedBars || [4, 8, 16, 32]).map((v) => ({ v, t: v + ' compassos' })), m.bars, (v) => { m.bars = +v; ch(true); }),
      chips(Object.entries(FX_PRESETS).map(([v, f]) => ({ v, t: f.name })), m.fx.preset, (v) => { m.fx = { ...FX_PRESETS[v], preset: v }; ch(true); }, 'small'),
      h('details', {}, h('summary', {}, 'Instrumentos'), ...Object.entries(m.parts).map(([k, p]) => h('div', { class: 'part' },
        toggle(PART_NAMES[k], p.on, (v) => { p.on = v; ch(); }),
        p.inst ? select('Instrumento', Object.entries(INSTRUMENTS).map(([v, t]) => ({ v, t })), p.inst, (v) => { p.inst = v; ch(); }) : null,
        slider('Volume', p.vol, 0, 1, 0.01, (v) => { p.vol = v; ch(); })))));
  } else {
    els.push(h('p', { class: 'hint' }, `Mistura salva: ${Object.keys(c.stems).length} sons${c.music ? ' + música' : ''}.`));
  }
  els.push(h('p', { class: 'hint' }, 'Sons novos levam alguns segundos para gerar na primeira vez; depois ficam guardados no aparelho.'));
  return els;
}

function updateClipView(c) {
  // atualização leve sem redesenhar a tela inteira
  const T = totalLen(tlState());
  const t = $('#tlTime'); if (t) t.textContent = `${fmtTime(playhead)} / ${fmtTime(T)}`;
  const el = document.querySelector(`#tab-editor .clip[data-id="${c.id}"]`);
  if (el) layoutClip(el, c);
  if (!timeline.peek(c)) { if (!waveQ.list.includes(c.id)) waveQ.list.push(c.id); clearTimeout(updateClipView.t); updateClipView.t = setTimeout(pumpWaves, 900); }
}

function tickTimeline() {
  requestAnimationFrame(tickTimeline);
  if (currentTab !== 'editor') return;
  const pos = timeline.position();
  if (pos === null) return;
  playhead = Math.max(0, pos);
  const tl = tlState();
  const head = $('#tlHead'); if (head) head.style.left = playhead * tl.zoom + 'px';
  const t = $('#tlTime'); if (t) t.textContent = `${fmtTime(playhead)} / ${fmtTime(totalLen(tl))}`;
}

// ------------------------------------------------------------------ ASSISTENTE (IA opcional)
let aiBusy = null, aiLast = null, aiTarget = 'timeline';
function aiCard() {
  const ta = h('textarea', { rows: 3, placeholder: 'Ex.: música indiana suave com bansuri e chuva leve para dormir, estilo templo ao amanhecer', value: state.aiDesc || '', oninput: (e) => { state.aiDesc = e.target.value; save(); } });
  const out = h('div', {});
  if (aiLast) out.append(planCard(aiLast));
  const btn = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    if (aiBusy) { aiBusy.abort(); return; }
    const desc = ta.value.trim(); if (!desc) { toast('Descreva o som que você quer.'); return; }
    state.aiDesc = desc; save();
    if (aiTarget === 'timeline') { state.composeDesc = desc; save(); openComposer(); return; }
    aiBusy = new AbortController(); btn.textContent = 'Pensando… (toque para cancelar)';
    try {
      const { ask, buildPrompt, parsePlan } = await import('./ai.js');
      const txt = await ask(buildPrompt(desc, aiTarget), { signal: aiBusy.signal });
      aiLast = parsePlan(txt);
      applyPlan(aiLast, aiTarget);
      toast('Pronto! O assistente montou "' + aiLast.titulo + '". Toque ▶ para ouvir.');
    } catch (e) { if (e.name !== 'AbortError') toast(e.message, 7000); }
    aiBusy = null; btn.textContent = '✨ Criar com o assistente';
    renderAll();
  } }, aiBusy ? 'Pensando… (toque para cancelar)' : '✨ Criar com o assistente');
  return card('✨ Assistente de composição (online, opcional)',
    h('p', { class: 'hint' }, 'Descreva o clima e o propósito. O assistente escolhe estilo, tom, instrumentos, sons e o arranjo. O áudio continua sendo gerado aqui, por código. Sem internet, tudo funciona, só o assistente não.'),
    ta,
    chips([{ v: 'timeline', t: 'Montar na linha do tempo' }, { v: 'mixer', t: 'Montar no mixer (loop)' }], aiTarget, (v) => { aiTarget = v; renderEditor(); }, 'small'),
    btn, out);
}

function planCard(p) {
  const copy = (txt) => { navigator.clipboard?.writeText(txt).then(() => toast('Copiado!')).catch(() => toast('Não consegui copiar')); };
  return h('div', { class: 'plan' },
    h('b', {}, p.titulo),
    p.titulo_youtube ? h('div', { class: 'row' }, h('span', { class: 'hint' }, 'Título: ' + p.titulo_youtube), h('button', { class: 'chip', type: 'button', onclick: () => copy(p.titulo_youtube) }, 'Copiar')) : null,
    p.descricao_youtube ? h('div', { class: 'row' }, h('span', { class: 'hint' }, p.descricao_youtube), h('button', { class: 'chip', type: 'button', onclick: () => copy(p.descricao_youtube + (p.tags.length ? '\n\n' + p.tags.map((t) => '#' + t.replace(/\s+/g, '')).join(' ') : '')) }, 'Copiar')) : null,
    h('p', { class: 'hint' }, 'Revise e personalize o título e a descrição antes de publicar.'));
}

function planMusic(p) {
  if (!p.estilo) return null;
  const m = defaultMusic(p.estilo);
  if (p.bpm) m.bpm = Math.round(p.bpm);
  if (p.tom !== null) m.key = Math.round(p.tom);
  if (p.efeito) m.fx = { ...FX_PRESETS[p.efeito], preset: p.efeito };
  for (const [k, v] of Object.entries(p.instrumentos)) if (m.parts[k]) m.parts[k].inst = v;
  for (const [k, v] of Object.entries(p.partes)) if (m.parts[k]) m.parts[k].on = v;
  m.vol = p.volume_musica; m.on = true;
  return m;
}

function applyPlan(p, target) {
  const m = planMusic(p);
  if (m) state.music = m;
  if (p.visual && VISUAL_THEMES[p.visual]) { const th = VISUAL_THEMES[p.visual](); const sc = state.scene; state.scene = { ...(sc.canal ? { canal: sc.canal } : {}), ...(sc.react ? { react: sc.react } : {}), bg: { ...th.bg, mediaId: sc.bg.mediaId, ...(sc.bg.clips ? { clips: sc.bg.clips } : {}), ...(sc.bg.mont ? { mont: sc.bg.mont } : {}) }, layers: th.layers, fx: th.fx || [] }; }
  const paramsFor = (id, s) => ({ ...defaultParams(id), amt: s.intensidade ?? 0.5, pitch: s.altura || 0, bass: s.graves || 0, treble: s.agudos || 0 });
  if (target === 'mixer') {
    for (const v of Object.values(state.stems)) v.on = false;
    for (const s of p.sons) Object.assign(state.stems[s.id], { on: true, vol: s.volume, params: paramsFor(s.id, s) });
    if (!m) state.music.on = false;
    state.presetName = p.titulo;
    if (engine.playing) audioChanged(50);
  } else {
    const tl = tlState();
    tl.clips = [];
    const maxTr = Math.max(4, ...p.linha.map((c) => c.faixa));
    while (tl.tracks.length < maxTr) tl.tracks.push({ id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false });
    const items = p.linha.length ? p.linha : [
      ...(m ? [{ tipo: 'musica', faixa: 1, inicio: 0, repeticoes: 3, fade_in: 4, fade_out: 6, volume: p.volume_musica }] : []),
      ...p.sons.map((s, i) => ({ tipo: 'som', id: s.id, faixa: Math.min(maxTr, i + 2), inicio: 0, repeticoes: 6, duracao_loop: 30, fade_in: 3, fade_out: 5, volume: s.volume })),
    ];
    for (const it of items) {
      const track = tl.tracks[it.faixa - 1].id;
      let c;
      if (it.tipo === 'musica') { if (!state.music) continue; c = newMusicClip(m || state.music, track, it.inicio); }
      else { c = newSoundClip(it.id, track, it.inicio); const s = p.sons.find((x) => x.id === it.id) || {}; c.params = paramsFor(it.id, s); c.loopSec = [10, 15, 20, 30, 45, 60, 90, 120].reduce((a, b) => (Math.abs(b - it.duracao_loop) < Math.abs(a - it.duracao_loop) ? b : a)); }
      Object.assign(c, { reps: it.repeticoes, fadeIn: it.fade_in, fadeOut: it.fade_out, vol: it.volume });
      tl.clips.push(c);
    }
    fitZoom(tl);
    state.presetName = p.titulo;
  }
  save();
}

// ------------------------------------------------------------------ EXPORTAR
const exp = { durMin: 60, variations: 1, loud: -16, fadeIn: 0, fadeOut: 0, bits: 24, afmt: 'm4a', quality: 'equilibrada', res: '1080p', fps: 30, direct: true, codec: 'avc', mbps: 8, vloop: 0, asom: 'pcm', hw: 'auto' };
// tamanho do arquivo (mesma tabela de export.js, copiada para não carregar o módulo só para estimar)
const VQ = { equilibrada: [0.5, 'Equilibrada'], leve: [0.28, 'Leve'], maxima: [1, 'Máxima'] };
const VCODECS = { avc: ['H.264', 1, 'abre em qualquer lugar'], hevc: ['H.265 (HEVC)', 0.6, 'arquivo ~40% menor, mesma qualidade'], av1: ['AV1', 0.5, 'arquivo ~50% menor, demora mais'] };
/** Taxa de vídeo (bits/s) que a exportação vai usar. */
function vBitrate(W, H, fps, q = exp.quality) {
  if (q === 'personalizada') return Math.round(Math.max(0.5, Math.min(120, exp.mbps || 8)) * 1e6);
  const px = W * H; const base = px <= 409920 ? 3.5e6 : px <= 921600 ? 6.5e6 : px <= 2073600 ? 10e6 : px <= 3686400 ? 18e6 : 42e6;
  return base * (fps > 30 ? 1.5 : 1) * (VQ[q] || VQ.equilibrada)[0] * (VCODECS[exp.codec]?.[1] || 1);
}
// v1.85: som sem perda (PCM 24 bits) = 2,3 Mbps a mais no arquivo
function estMB(W, H, fps, sec, q) { return ((vBitrate(W, H, fps, q) + (exp.asom === 'pcm' ? 2304000 : 320000)) * sec) / 8 / 1048576; }
/** Até que segundo o vídeo tem algo com tempo marcado (texto, efeito, ◆): a imagem em loop não pode cortar antes. */
function visualEnd(sc = state.scene) {
  let e = 0;
  for (const o of [...sc.layers, ...(sc.fx || [])]) {
    if (o.t1 != null) e = Math.max(e, o.t1); else if (o.t0) e = Math.max(e, o.t0 + 1);
    for (const k of [...(o.kf || []), ...Object.values(o.ak || {}).flat()]) e = Math.max(e, k.t);
  }
  return e;
}
/** Tempo estimado da exportação, pela última exportação feita neste aparelho. */
function estExportSec(W, H, frames) {
  try {
    const st = JSON.parse(localStorage.getItem('brisa-ultima-exportacao') || 'null'); if (!st?.msPerFrame || !st.res) return null;
    const m = /^(\d+)x(\d+)/.exec(st.res); if (!m) return null;
    return (frames * st.msPerFrame * Math.max(0.3, (W * H) / (+m[1] * +m[2]))) / 1000 + 3;
  } catch { return null; }
}
const fmtSize = (mb) => mb >= 1024 ? (mb / 1024).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(mb)) + ' MB';
let exporting = null;

// v1.94: estado da navegação da tela Exportar (aba, painel do canal, etapa do canal) guardado neste aparelho
const EXP_UI_KEY = 'brisa-exportar-ui';
let expUiCache = null;
function expUi() {
  if (!expUiCache) { try { expUiCache = JSON.parse(localStorage.getItem(EXP_UI_KEY) || '{}') || {}; } catch { expUiCache = {}; } }
  if (!['arquivo', 'canal', 'mais'].includes(expUiCache.tab)) expUiCache.tab = 'arquivo';
  return expUiCache;
}
function expUiSave(rerender = true) {
  try { localStorage.setItem(EXP_UI_KEY, JSON.stringify(expUiCache || {})); } catch {}
  if (rerender) { renderExport(); const t = $('#tab-exportar .exptabs'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' }); }
}
function renderExport() {
  const root = $('#tab-exportar'); root.innerHTML = '';
  root.classList.add('exp2');
  Object.assign(exp, state.exp || {});
  root.append(projStrip() || '');
  // v1.94: a tela é dividida em 3 abas (uma coisa de cada vez, sem rolar a tela toda) — nada foi tirado
  const ui = expUi();
  const mont = isMont(); // v2.0: montagem por cenas toca uma vez (ou repete, se a pessoa quiser)
  const fromTl = videoSource() === 'timeline';
  const tlT = totalLen(tlState());
  const L = mont ? montTotal(state.scene.bg.clips) : fromTl ? tlT : engine.loopSamples(state) / SR;
  const K = !mont && !fromTl && state.music.on ? exp.variations : 1;
  const block = L * K;
  const durMin = mont ? exp.montMin || 0 : exp.durMin;
  const repeats = durMin === 0 ? 1 : Math.max(1, Math.round((durMin * 60) / block));
  const total = repeats * block;
  const ch = () => { state.exp = { ...exp }; save(); if (!benchBusy) benchBox?.replaceChildren(); renderExport(); };
  if (K > 1 && !exporting) warmVariations(K);
  const fmtSel = FORMATS[state.aspect || '16:9'];
  if (!fmtSel.sizes[exp.res]) exp.res = '1080p';

  const cWhat = card('1. O que exportar e por quanto tempo',
    chips([{ v: 'mixer', t: '🌿 Loop dos Sons + Música' }, { v: 'timeline', t: '🎚️ Linha do tempo do projeto (Editor)' }], fromTl ? 'timeline' : 'mixer', (v) => { exp.source = v; ch(); }),
    mont ? h('p', { class: 'hint expmont' }, `🎬 Seu vídeo é uma montagem com ${state.scene.bg.clips.length} cenas (${fmtTime(L)}). O som das cenas, a narração e os áudios entram junto; a escolha acima é só a música de fundo.`) : h('p', { class: 'hint' }, fromTl ? 'Tudo o que está no Editor (e os projetos que você colocou no Vídeo) entra no arquivo.' : 'Um loop perfeito dos sons e da música, repetido até a duração escolhida (dá para variar a música).'),
    !mont && fromTl && !tlT ? h('p', { class: 'warn' }, 'A linha do tempo está vazia. Monte seu som na aba Editor.') : null,
    !mont && fromTl && tlT > 1200 ? h('p', { class: 'warn' }, `A linha do tempo tem ${fmtTime(tlT)}: no vídeo, cada quadro dela é desenhado, então demora. Para vídeos de horas, prefira repetir um trecho menor.`) : null,
    h('div', { class: 'grid2' }, select('Duração final', [{ v: 0, t: mont ? `O vídeo uma vez (${fmtTime(block)})` : fromTl ? `A linha do tempo uma vez (${fmtTime(block)})` : `Só 1 loop (${fmtTime(block)})` }, ...[3, 10, 30, 60, 120, 180, 480, 600].map((v) => ({ v, t: v >= 60 ? v / 60 + ' hora' + (v > 60 ? 's' : '') : v + ' minutos' }))], durMin, (v) => { if (mont) exp.montMin = +v; else exp.durMin = +v; ch(); }),
    !mont && !fromTl && state.music.on ? select('Variações da música', [1, 2, 3, 4, 6, 8].map((v) => ({ v, t: v === 1 ? '1 (repete o mesmo loop)' : `${v} variações (${fmtTime(L * v)} sem repetir)` })), exp.variations, (v) => { exp.variations = +v; ch(); }) : null),
    h('p', { class: 'hint' }, `Resultado: ${fmtTime(total)} — ${repeats}× um bloco de ${fmtTime(block)}. ${mont ? '' : 'O fim emenda no começo sem corte.'}`),
    !mont && !fromTl && state.music.on && K === 1 && total > 600 ? h('p', { class: 'warn' }, 'Dica para o YouTube: em vídeos longos use 4 ou mais variações para o áudio não ficar repetitivo.') : null,
    select('Entrada e saída suave (fade)', [{ v: '0/0', t: 'Sem fade (loop perfeito)' }, { v: '3/8', t: 'Entrada 3 s / saída 8 s' }, { v: '5/30', t: 'Entrada 5 s / saída 30 s' }], `${exp.fadeIn}/${exp.fadeOut}`, (v) => { const [a, b] = v.split('/').map(Number); exp.fadeIn = a; exp.fadeOut = b; ch(); }));

  // v1.79: a barra de progresso é sempre a mesma (redesenhar a tela durante a exportação não a apaga mais)
  const prog = expProg ||= h('div', { class: 'progress hidden' }, h('div', { class: 'pbar' }, h('i')), h('div', { class: 'ptext' }), h('div', { class: 'pdet hint' }), h('button', { class: 'btn ghost pcancel', type: 'button', onclick: () => exporting?.abort() }, 'Cancelar'));
  const afmt = exp.afmt === 'wav' ? 'wav' + exp.bits : exp.afmt === 'mp3' ? 'mp3' : 'm4a';
  const audMB = { mp3: total * 320000 / 8 / 1048576, m4a: total * 256000 / 8 / 1048576, wav24: total * SR * 6 / 1048576, wav16: total * SR * 4 / 1048576 };
  const audFmt = select('Formato da música', [
      { v: 'm4a', t: `M4A · ~${fmtSize(audMB.m4a)}` },
      { v: 'mp3', t: `MP3 320 kbps · ~${fmtSize(audMB.mp3)}` },
      { v: 'wav24', t: `WAV 24 bits · ~${fmtSize(audMB.wav24)}` },
      { v: 'wav16', t: `WAV 16 bits · ~${fmtSize(audMB.wav16)}` }], afmt, (v) => { if (v === 'm4a' || v === 'mp3') exp.afmt = v; else { exp.afmt = 'wav'; exp.bits = +v.slice(3); } ch(); });
  const audHint = h('p', { class: 'hint' }, afmt === 'mp3' ? 'MP3 abre em qualquer celular, computador ou programa e fica cerca de 8× menor que o WAV.' : afmt === 'm4a' ? 'M4A (AAC 256 kbps) tem qualidade de streaming e fica cerca de 10× menor que o WAV. Use WAV só se for editar o som em outro programa ou enviar a uma distribuidora que exija.' : 'WAV é sem perda e fica bem grande; no celular demora mais para salvar.');
  const audBtn = h('button', { class: 'btn', type: 'button', onclick: () => doWav(repeats, K, prog) }, '⬇ Salvar só a música (' + (afmt === 'mp3' ? 'MP3' : afmt === 'm4a' ? 'M4A' : 'WAV') + ')');

  const sizes = Object.keys(fmtSel.sizes).map((v) => ({ v, t: `${v} (${fmtSel.sizes[v].join('×')})` }));
  const [vW, vH] = fmtSel.sizes[exp.res];
  // imagem em loop (só para a linha do tempo longa): opções que não cortam nada marcado no tempo
  const vEnd = visualEnd(), seq = isSeq();
  const vlOpts = fromTl && tlT > 60 && !seq ? [30, 60, 120, 300].filter((v) => v < tlT - 1 && v >= vEnd && (vBitrate(vW, vH, exp.fps) / 8) * v < 600e6) : [];
  if (!vlOpts.includes(exp.vloop)) exp.vloop = 0;
  const vl = exp.vloop, drawFrames = vl ? Math.round(vl * exp.fps) + (Math.round(block * exp.fps) % Math.round(vl * exp.fps)) : Math.round(block * exp.fps);
  const eta = estExportSec(vW, vH, drawFrames);
  const custom = exp.quality === 'personalizada';
  benchBox ||= h('div', { class: 'bench' });
  const cVideo = card('2. Imagem e som do vídeo',
    h('p', { class: 'hint' }, `Formato ${state.aspect} — mude na aba Vídeo.`),
    h('div', { class: 'grid2' },
      select('Resolução', sizes, exp.res, (v) => { exp.res = v; ch(); }),
      select('Quadros por segundo', [{ v: 24, t: '24 fps (cinema)' }, { v: 25, t: '25 fps (padrão PAL)' }, { v: 30, t: '30 fps (recomendado)' }, { v: 50, t: '50 fps (suave)' }, { v: 60, t: '60 fps (mais suave, mais lento)' }], exp.fps, (v) => { exp.fps = +v; ch(); }),
      select('Qualidade / tamanho do arquivo', [...Object.entries(VQ).map(([v, [, t]]) => ({ v, t: `${t} · até ${fmtSize(estMB(vW, vH, exp.fps, total, v))}` })), { v: 'personalizada', t: 'Personalizada (escolher a taxa)' }], VQ[exp.quality] || custom ? exp.quality : 'equilibrada', (v) => { exp.quality = v; ch(); }),
      select('Formato do vídeo (codec)', Object.entries(VCODECS).map(([v, [t, , d]]) => ({ v, t: `${t} — ${d}` })), VCODECS[exp.codec] ? exp.codec : 'avc', (v) => { exp.codec = v; ch(); })),
    custom ? h('div', { class: 'grid2' }, slider('Taxa do vídeo', exp.mbps || 8, 1, 80, 0.5, (v) => { exp.mbps = v; state.exp = { ...exp }; save(); const el = $('.mbpsinfo'); if (el) el.textContent = `Arquivo: até ${fmtSize(estMB(vW, vH, exp.fps, total))}.`; }, (v) => v.toFixed(1).replace('.', ',') + ' Mbps'),
      h('p', { class: 'hint mbpsinfo' }, `Arquivo: até ${fmtSize(estMB(vW, vH, exp.fps, total))}.`)) : null,
    h('p', { class: 'hint' }, custom ? 'Referência do YouTube (SDR): 1080p30 ≈ 8 Mbps, 1080p60 ≈ 12, 1440p ≈ 16–24, 4K ≈ 35–45. Cenas calmas ficam boas com bem menos.' : 'Equilibrada é a recomendada. O YouTube recomprime todo vídeo enviado; em cenas calmas de loop, Equilibrada e Leve ficam iguais a olho e sobem bem mais rápido. Máxima segue a taxa recomendada pelo YouTube (arquivo grande).'),
    exp.codec !== 'avc' ? h('p', { class: 'hint' }, `${VCODECS[exp.codec][0]}: se este aparelho não conseguir gravar nesse formato, o app usa o H.264 sozinho e avisa no fim.`) : null,
    select('Som dentro do vídeo', [{ v: 'pcm', t: 'Sem perda · PCM 24 bits, arquivo .mov (recomendado para o YouTube)' }, { v: 'aac', t: 'Compactado · AAC, arquivo .mp4 (abre em qualquer lugar)' }], exp.asom === 'aac' ? 'aac' : 'pcm', (v) => { exp.asom = v; ch(); }),
    h('p', { class: 'hint' }, exp.asom === 'aac' ? 'O AAC do navegador no Windows vai só até 192 kbps. Para o som sair impecável no YouTube, prefira "Sem perda".' : `O som entra exatamente como saiu do app, sem compressão nenhuma (igual ao WAV 24 bits): ~${fmtSize(total * 288000 / 1048576)} a mais no arquivo. O YouTube aceita .mov; não deixa a exportação mais lenta.`),
    vlOpts.length ? select('Imagem do vídeo (linha do tempo longa)', [{ v: 0, t: `Desenhar tudo (${fmtTime(block)} de imagem)` }, ...vlOpts.map((v) => ({ v, t: `Repetir a imagem a cada ${v < 60 ? v + ' s' : v / 60 + ' min'} (bem mais rápido)` }))], exp.vloop || 0, (v) => { exp.vloop = +v; ch(); }) : null,
    vl ? h('p', { class: 'hint' }, `O som toca inteiro (${fmtTime(block)}). A imagem é desenhada por ${fmtTime(vl)} e se repete sem emenda: ${drawFrames.toLocaleString('pt-BR')} quadros em vez de ${Math.round(block * exp.fps).toLocaleString('pt-BR')}. Os visualizadores reagem ao som desse primeiro trecho.`) : null,
    !mont && fromTl && tlT > 60 && !vlOpts.length && (seq || vEnd >= tlT - 1) ? h('p', { class: 'hint' }, seq ? 'Com vários fundos em sequência a imagem é desenhada inteira.' : 'Há textos ou efeitos marcados até o fim: a imagem é desenhada inteira.') : null,
    'showSaveFilePicker' in window ? toggle('Salvar direto no disco (ideal para vídeos longos)', exp.direct, (v) => { exp.direct = v; ch(); }) : h('p', { class: 'hint' }, 'Neste navegador o vídeo fica na memória até baixar; para vídeos de horas use o Chrome/Edge no computador.'));
  const vidBtn = h('button', { class: 'btn primary big', type: 'button', onclick: () => askMp4(repeats, K, prog, benchBox, { W: vW, H: vH, block, total, drawFrames, vlOpts, fromTl }) }, exp.asom === 'aac' ? '🎬 Exportar MP4' : '🎬 Exportar vídeo (.mov)');
  const qual = custom ? `${(exp.mbps || 8).toFixed(1).replace('.', ',')} Mbps` : (VQ[exp.quality] || VQ.equilibrada)[1];
  const sumRow = (k, v, tab) => h('div', { class: 'srow' }, h('span', {}, k), h('b', {}, v), tab ? h('button', { class: 'linkbtn', type: 'button', onclick: () => { ui.tab = 'arquivo'; expUiSave(); $(tab)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 'mudar') : null);
  const cSum = h('section', { class: 'card expsum' },
    h('h3', {}, 'Resumo e exportar'),
    h('div', { class: 'srows' },
      sumRow('Som', mont ? 'Cenas, narração e música' : fromTl ? 'Linha do tempo do Editor' : 'Loop dos Sons + Música'),
      sumRow('Duração', `${fmtTime(total)}${repeats > 1 ? ` (${repeats}× ${fmtTime(block)})` : ''}`),
      sumRow('Vídeo', `${state.aspect} · ${vW}×${vH} · ${exp.fps} fps · ${qual}`),
      sumRow('Arquivo', `${exp.asom === 'aac' ? '.mp4 (som AAC)' : '.mov (som sem perda)'} · até ${fmtSize(estMB(vW, vH, exp.fps, total))}`),
      eta ? sumRow('Tempo estimado', `~${fmtTime(Math.round(eta))}`) : null),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Nome do arquivo'), h('input', { type: 'text', class: 'title', placeholder: 'Nome do arquivo', value: state.presetName || 'brisa-lab', id: 'vidName' })),
    vidBtn,
    benchBox,
    h('p', { class: 'hint' }, total >= JOB_MIN_SEC ? 'Pode trocar de aba ou minimizar: a exportação segue e o progresso aparece no título da aba. Se a página recarregar ou fechar, ao abrir de novo o app continua de onde parou.' : 'Pode trocar de aba ou minimizar: a exportação segue e o progresso aparece no título da aba.'),
    globalThis.Notification && Notification.permission === 'default' ? h('button', { class: 'btn ghost', type: 'button', onclick: async () => { try { await Notification.requestPermission(); } catch {} renderExport(); } }, '🔔 Avisar quando terminar (notificação do sistema)') : null,
    h('p', { class: 'hint' }, vl ? `Desenha ${drawFrames.toLocaleString('pt-BR')} quadros e repete a imagem já codificada.` : fromTl ? `Desenha ${Math.round(block * exp.fps).toLocaleString('pt-BR')} quadros (a linha do tempo inteira${repeats > 1 ? `, depois repete ${repeats}×` : ''}).` : `Desenha ${Math.round(block * exp.fps).toLocaleString('pt-BR')} quadros uma vez e repete o bloco já codificado.`),
    h('details', { class: 'expaud', open: ui.aud || null, ontoggle: (e) => { ui.aud = e.target.open; expUiSave(false); } }, h('summary', {}, '🎵 Só a música (sem vídeo)'), audFmt, audHint, audBtn));
  const cTips = card('Antes de publicar no YouTube', h('ul', { class: 'tips' },
    h('li', {}, 'Faça cada vídeo diferente: nova variação de música e de sons, outro fundo e outros efeitos.'),
    h('li', {}, 'Use 4+ variações em vídeos longos; evite subir o mesmo loop com títulos diferentes.'),
    h('li', {}, 'Use só imagens e clipes seus ou CC0, e guarde a origem (veja LICENCAS.md).'),
    h('li', {}, 'Título, descrição e capa feitos por você, explicando o propósito (dormir, estudar…).'),
    h('li', {}, 'Veja o LEIA-ME para o guia completo de monetização.')));
  // abas
  const TABS = [['arquivo', '🎬', 'Criar o arquivo'], ['canal', '🐇', 'Canal e YouTube'], ['mais', '🗂', 'Fila, backup e mais']];
  root.append(h('nav', { class: 'exptabs', role: 'tablist' }, TABS.map(([k, ic, t]) => h('button', { type: 'button', role: 'tab', class: 'exptab' + (ui.tab === k ? ' on' : ''), 'aria-selected': String(ui.tab === k), onclick: () => { ui.tab = k; expUiSave(); } }, h('span', { class: 'ic' }, ic), h('span', {}, t)))));
  root.append(prog);
  if (ui.tab === 'canal') {
    const PANES = [['capas', '🖼 Capa'], ['canal', '🐇 Título, prompt e conto'], ['kit', '📝 Kit de publicação'], ['dicas', '✅ Antes de publicar']];
    const pane = PANES.some(([k]) => k === ui.yt) ? ui.yt : 'capas';
    root.append(h('div', { class: 'exppane' },
      h('div', { class: 'chips expsub' }, PANES.map(([k, t]) => h('button', { type: 'button', class: 'chip' + (pane === k ? ' on' : ''), 'aria-pressed': String(pane === k), onclick: () => { ui.yt = k; expUiSave(); } }, t))),
      pane === 'capas' ? canalCapasCard() : pane === 'canal' ? canalCard() : pane === 'kit' ? pubCard() : cTips));
  } else if (ui.tab === 'mais') {
    root.append(h('div', { class: 'exppane expgrid' }, queueCard(), licensesCard(), syncCard(), backupCard(), offlineCard()));
  } else {
    root.append(h('div', { class: 'exppane expmain' }, h('div', { class: 'expcol' }, cWhat, cVideo, masterCard()), h('div', { class: 'expside' }, cSum)));
  }

}

// Variações da música: compõe em segundo plano (com folga) enquanto a pessoa ajusta a
// exportação; ficam no cache do aparelho e a exportação já começa com elas prontas.
let warmVarT = null;
function warmVariations(K) {
  clearTimeout(warmVarT);
  warmVarT = setTimeout(() => {
    const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 300));
    const m0 = { ...state.music };
    let k = 1;
    const step = () => {
      if (k >= K || exporting || JSON.stringify({ ...state.music, vol: 0 }) !== JSON.stringify({ ...m0, vol: 0 })) return;
      const m = { ...m0, seed: (m0.seed + k * 7919) >>> 0 }; k++;
      engine.getMusic(m).catch(() => {}).finally(() => idle(step, { timeout: 3000 }));
    };
    idle(step, { timeout: 3000 });
  }, 1500);
}

async function buildBlocks(K, onPhase, signal) {
  let blocks;
  const phase = onPhase, stopIf = () => { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); };
  onPhase = (t) => { stopIf(); phase(t); }; // cancelar vale também enquanto o som é preparado
  if (isMont()) {
    onPhase('Juntando o som das cenas, da narração e da música…'); missingNow.clear();
    for (const c of state.scene.bg.clips) if (c.mediaId && !(await getMedia(c.mediaId).catch(() => null))) throw new Error(`A cena "${c.name || 'sem nome'}" ainda não está neste aparelho. Abra o Brisa Lab no aparelho onde você importou ou troque a mídia.`);
    const [a, b] = await Promise.all([montParts(), montBase()]); stopIf();
    if (missingNow.size) { clearTimeout(missingT); throw new Error(missingAudioMsg().replace(/^⚠️ Tocando sem/, 'Faltam')); }
    blocks = [await montRender([...a, ...b], montTotal(state.scene.bg.clips))];
  } else if (videoSource() === 'timeline') {
    const tl = tlState();
    if (!tl.clips.length) throw new Error('A linha do tempo está vazia.');
    missingNow.clear();
    blocks = [await timeline.mixdown(tl, (k, n, c) => onPhase(`Gerando ${k}/${n}: ${clipName(c)}…`))];
    if (missingNow.size) { clearTimeout(missingT); throw new Error(missingAudioMsg().replace(/^⚠️ Tocando sem/, 'Faltam')); }
  } else if (!state.music.on || K <= 1) {
    onPhase('Mixando o áudio…');
    blocks = [await engine.mixdown(state)];
  } else {
    const mus = [];
    for (let k = 0; k < K; k++) {
      if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      onPhase(`Compondo variação ${k + 1} de ${K}…`);
      const m = { ...state.music, seed: (state.music.seed + k * 7919) >>> 0 };
      const { data } = await engine.getMusic(m);
      mus.push(data);
    }
    const xf = mus.map((d, k) => crossfadeInto(mus[(k - 1 + K) % K], d, SR, 2));
    blocks = [];
    for (let k = 0; k < K; k++) blocks.push(await engine.mixdown(state, { musicData: xf[k] }));
  }
  if (state.scene.bg.vaudio && !isSeq() && background.kind === 'video') {
    onPhase('Misturando o som do vídeo…');
    for (const bl of blocks) {
      const va = await background.audioLoop(bl[0].length / SR, SR, state.scene.bg.vavol ?? 0.8);
      if (!va) { toast('Este vídeo não tem som (ou o navegador não conseguiu ler).'); break; }
      for (let c = 0; c < 2; c++) { const d = (bl[c] = Float32Array.from(bl[c])), v = va[c]; for (let i = 0; i < d.length; i++) d[i] += v[i]; }
    }
  }
  if (isMont() && !blocks.some((b) => b[0].some((v) => Math.abs(v) > 1e-5))) return blocks; // vídeo sem som: nada para masterizar
  onPhase('Masterizando (compressor, limitador e volume final)…');
  await new Promise((r) => setTimeout(r, 0));
  lastMaster = masterBlocks(blocks, SR, { ...MASTER_DEFAULTS, ...(state.mastering || {}), target: exp.loud ?? -14 });
  onPhase(`Masterizado: ${lastMaster.after.toFixed(1)} LUFS, pico ${lastMaster.peak.toFixed(1)} dBTP`);
  return blocks;
}

let expProg = null, expPill = null, pillT = null;
/** Selo fixo com o andamento da exportação, visível em qualquer tela (toque abre Exportar; ✕ cancela). */
function pillUI(p, txt, done) {
  if (!expPill) {
    expPill = h('div', { class: 'exppill hidden', role: 'status' },
      h('button', { type: 'button', class: 'eptxt', onclick: () => showTab('exportar') }),
      h('button', { type: 'button', class: 'epx', 'aria-label': 'Cancelar exportação', title: 'Cancelar exportação', onclick: () => exporting?.abort() }, '✕'));
    document.body.append(expPill);
  }
  clearTimeout(pillT);
  expPill.querySelector('.eptxt').textContent = done ? txt : `⏳ ${Math.floor((p || 0) * 100)}% · ${txt}`;
  expPill.querySelector('.epx').hidden = !!done;
  expPill.classList.toggle('hidden', currentTab === 'exportar' && !document.hidden);
  if (done) pillT = setTimeout(() => expPill.classList.add('hidden'), 8000);
}
function progUI(prog) {
  prog = expProg || prog;
  prog.classList.remove('hidden');
  const bar = prog.querySelector('.pbar i'), txt = prog.querySelector('.ptext'), det = prog.querySelector('.pdet');
  if (det) det.textContent = '';
  const cancel = prog.querySelector('.pcancel'); if (cancel) cancel.hidden = false;
  let lastP = 0;
  return ({ p, phase, eta, detail }) => {
    if (p !== undefined) { bar.style.width = (p * 100).toFixed(1) + '%'; lastP = p; }
    // v1.78: com a aba no fundo, o progresso aparece no título da aba
    if (p !== undefined && p < 1) document.title = `${Math.floor(p * 100)}% · Exportando · Brisa Lab`;
    txt.textContent = phase + (eta ? ` · faltam ~${fmtTime(eta)}` : '');
    if (detail !== undefined && det) det.textContent = detail;
    const end = p === 1 || /^(Cancelado|Erro)/.test(phase || '');
    if (end && cancel) cancel.hidden = true;
    pillUI(lastP, end ? phase : (phase || '').replace(/…$/, '') + (eta ? ` · ~${fmtTime(eta)}` : ''), end);
  };
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function safeName(s) { return (s || 'brisa-lab').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-').toLowerCase() || 'brisa-lab'; }

async function doWav(repeats, K, prog, fname, resume = null) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  if (!resume) await autoSnapshot('exportação do WAV');
  // v1.78: se a página recarregar no meio, o app refaz a música sozinho ao abrir (o som é rápido de refazer)
  const job = resume || (exportPlan().total >= JOB_MIN_SEC ? { id: 'j' + Date.now(), kind: 'wav', name: fname || state.presetName, repeats, K, queueId: curQueueId, proj: swapped ? swapped.proj : curProj, created: Date.now(), state: JSON.parse(JSON.stringify(state)), exp: { ...exp, direct: false } } : null);
  if (job && !resume) await saveJob(job).catch(() => {});
  try { return await withExportLock(async () => { try {
    const t0 = performance.now();
    const blocks = await buildBlocks(K, (phase) => ui({ phase, p: 0.1 }), exporting.signal);
    const base = safeName(fname || state.presetName);
    if (exp.afmt !== 'wav') {
      const { exportAudio, tempWritable } = await import('./video/export.js');
      const tmp = await tempTarget(tempWritable, base + '.' + (exp.afmt === 'mp3' ? 'mp3' : 'm4a'), (blocks.reduce((x, b) => x + b[0].length, 0) * repeats / SR) * 330000 / 8);
      let res;
      try {
        res = await exportAudio(blocks, { sr: SR, fmt: exp.afmt, repeats, fadeIn: exp.fadeIn, fadeOut: exp.fadeOut, writable: tmp?.writable, signal: exporting.signal, title: state.presetName, onProgress: (x) => ui({ ...x, p: 0.1 + x.p * 0.9 }) });
      } catch (e) { await tmp?.discard(); throw e; }
      const file = res.blob || await tmp.file();
      download(file, base + '.' + res.ext);
      if (job) await dropJob(job);
      ui({ phase: `Música pronta ✓ em ${fmtTime((performance.now() - t0) / 1000)} (${res.ext.toUpperCase()} ${Math.round(res.bitrate / 1000)} kbps, ${fmtSize(file.size / 1048576)})`, p: 1 });
      exportDone('🎵 Música pronta', base + '.' + res.ext);
      exporting = null; return true;
    }
    ui({ phase: 'Gerando WAV…', p: 0.8 });
    await new Promise((r) => setTimeout(r, 0));
    const blob = makeWav(blocks, SR, { repeats, bits: exp.bits, fadeIn: exp.fadeIn, fadeOut: exp.fadeOut });
    download(blob, base + '.wav');
    if (job) await dropJob(job);
    ui({ phase: `WAV pronto ✓ em ${fmtTime((performance.now() - t0) / 1000)} (${fmtSize(blob.size / 1048576)})`, p: 1 });
    exportDone('🎵 Música pronta', base + '.wav');
    exporting = null; return true;
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Erro: ' + quotaMsg(e), 8000); } ui({ phase: e.name === 'AbortError' ? 'Cancelado' : 'Erro: ' + quotaMsg(e) }); if (job) await dropJob(job); exportDone(null); }
  exporting = null; return false; }); } finally { exporting = null; }
}

let lastExportStats = null;
/**
 * Arquivo temporário do app só se couber no espaço livre do navegador; vídeos pequenos
 * podem ficar na memória. Se não couber de jeito nenhum, avisa antes de gastar tempo.
 */
async function tempTarget(tempWritable, name, bytes) {
  let free = Infinity;
  try { const e = await navigator.storage?.estimate?.(); if (e?.quota) free = e.quota - (e.usage || 0); } catch {}
  if (free > bytes * 1.15) { const t = await tempWritable(name); if (t) return t; }
  if (bytes < 1.2 * 1073741824) return null; // cabe na memória
  throw new Error(`falta espaço no aparelho para este arquivo (precisa de até ~${fmtSize(bytes / 1048576)}, há ~${fmtSize(free / 1048576)} livres para o app). Libere espaço, escolha "Leve" ou uma duração menor.`);
}
// o navegador usa o mesmo nome de erro ("Quota") para disco cheio e para um codificador que ele fechou por estar parado
const quotaMsg = (e) => (/reclaim/i.test(e?.message || '') ? 'o navegador fechou o codificador porque a janela ficou parada ou escondida. Deixe a janela do app aberta na tela e tente de novo.' : e?.name === 'QuotaExceededError' || /quota/i.test(e?.message || '') ? 'falta espaço no aparelho para terminar o arquivo. Libere espaço, escolha "Leve" ou uma duração menor.' : e?.message);
// v1.78: exportações longas viram um "trabalho" salvo: o vídeo é desenhado em pedaços guardados
// no disco do app e, se a página recarregar ou fechar, o app continua do último pedaço ao abrir.
const JOB_MIN_SEC = 90; // vídeos mais curtos que isso exportam do jeito direto (terminam em segundos)
const saveJob = (job) => db.set('kv', 'exportJob', job);
const dropJob = async (job) => { try { await db.del('kv', 'exportJob'); } catch {} try { const { clearJobFiles } = await import('./video/export-job.js'); await clearJobFiles(job?.id || null); } catch {} };
let curQueueId = null;
/** Segura uma "trava" do navegador durante a exportação: outra aba não continua o mesmo trabalho ao mesmo tempo. */
function withExportLock(fn) { return navigator.locks?.request ? navigator.locks.request('brisa-exportando', fn) : fn(); }
// v1.85: antes de exportar, um teste de ~5 s com a cena de verdade mede a placa de vídeo e o processador
// deste aparelho; a pessoa vê o tempo estimado de cada um, o que mais pesa e atalhos para ir mais rápido.
const HWMODE = { hw: 'prefer-hardware', sw: 'prefer-software' };
let benchBox = null, benchBusy = false, benchMs = null;
async function askMp4(repeats, K, prog, box, info) {
  if (exporting || benchBusy) return;
  benchBusy = true;
  box.replaceChildren(h('p', { class: 'hint' }, '⏱ Medindo a velocidade deste aparelho com a sua cena (uns 10 segundos)…'));
  const { W, H, block, total, drawFrames, vlOpts, fromTl } = info;
  const fps = exp.fps;
  let r = null;
  try {
    await loadOverlays(); await loadLuts(); await ensureRmbg();
    const ex = await import('./video/export.js');
    r = await ex.benchExport({ width: W, height: H, fps, scene: state.scene, background: bgSource(), overlays: overlayReaders, L: Math.max(0.5, fromTl && exp.vloop ? exp.vloop : block / Math.max(1, K)),
      quality: exp.quality === 'personalizada' ? 'equilibrada' : exp.quality, bitrate: exp.quality === 'personalizada' ? vBitrate(W, H, fps) : undefined, codec: VCODECS[exp.codec] ? exp.codec : 'avc' });
  } catch (e) { console.warn('[teste de velocidade]', e); }
  benchBusy = false;
  let last = null; try { last = JSON.parse(localStorage.getItem('brisa-ultima-exportacao') || 'null'); } catch {}
  const prep = last?.buildPerSec != null ? last.buildPerSec * block : null; // preparar o som (pela última exportação)
  // tempo total: quadros desenhados + preparar o som + juntar/repetir (pequeno) + folga de 10% (som e arquivo em paralelo)
  // o teste curto erra um pouco para cima (a exportação real desenha e codifica ao mesmo tempo); depois de
  // cada exportação o app compara o real com o teste e corrige as próximas estimativas neste aparelho
  let cal = 1; try { cal = +localStorage.getItem('brisa-calib-exportacao2') || 1; } catch {}
  const est = (ms, frames = drawFrames) => frames * ms * cal / 1000 + (prep ?? 3) + total / 600 + 2;
  const go = (mode) => { exp.hw = mode; state.exp = { ...exp }; save(); box.replaceChildren(); benchMs = modes.find(([k]) => NAMES[k][0] === mode)?.[1].ms || null; doMp4(repeats, K, prog); };
  const modes = r ? Object.entries(r.modes).filter(([, m]) => m).sort((a, b) => a[1].ms - b[1].ms) : [];
  if (!modes.length) {
    box.replaceChildren(h('p', { class: 'hint' }, 'Não deu para medir a velocidade agora. A exportação usa a placa de vídeo quando o aparelho tem.'),
      h('button', { class: 'btn primary', type: 'button', onclick: () => go('auto') }, '▶ Começar a exportação'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => box.replaceChildren() }, 'Cancelar'));
    return;
  }
  const NAMES = { 'prefer-hardware': ['hw', '⚡ Placa de vídeo (GPU)'], 'prefer-software': ['sw', '🧠 Processador (CPU)'] };
  const best = modes[0][1];
  const parts = [['o desenho da cena (camadas, efeitos, visualizadores)', best.draw], ['a leitura do vídeo de fundo', best.bg], ['o codificador de vídeo', best.enc]].sort((a, b) => b[1] - a[1]);
  const tips = [];
  const scaleTo = (w, hh) => est(best.ms * Math.max(0.3, (w * hh) / (W * H)));
  if (parts[0][0].startsWith('o desenho') && vlOpts.length && !exp.vloop) {
    const v = vlOpts.includes(60) ? 60 : vlOpts[0], fr = Math.round(v * fps) + (Math.round(block * fps) % Math.round(v * fps));
    tips.push(`Em "Imagem do vídeo", escolha "Repetir a imagem a cada ${v < 60 ? v + ' s' : v / 60 + ' min'}": ~${fmtTime(Math.round(est(best.ms, fr)))}. O som continua inteiro e sem perda.`);
  }
  if (W * H > 2073600) tips.push(`Em 1080p: ~${fmtTime(Math.round(scaleTo(1920, 1080)))}. O YouTube mostra 1080p muito bem; 4K só compensa com imagem muito detalhada.`);
  if (fps > 30) tips.push(`Em 30 fps: ~${fmtTime(Math.round(est(best.ms, Math.round(drawFrames * 30 / fps))))} (metade dos quadros). Cenas calmas ficam iguais a olho.`);
  if (r.peak && r.spots > 1 && r.peak.ms > best.ms * 1.6) tips.push(`O trecho mais pesado fica perto de ${fmtTime(Math.round(r.peak.t))} (${r.peak.ms.toFixed(0)} ms por quadro): veja o que aparece ali.`);
  if (parts[0][0].startsWith('a leitura')) tips.push('O vídeo de fundo é o que mais pesa: um clipe de fundo em 1080p (e não 4K) é lido bem mais rápido.');
  box.replaceChildren(h('div', { class: 'benchres' },
    h('p', {}, h('b', {}, `Tempo estimado (${W}×${H}, ${fps} fps, ${drawFrames.toLocaleString('pt-BR')} quadros para desenhar):`)),
    ...modes.map(([k, m], i) => h('button', { class: 'btn ' + (i ? 'ghost' : 'primary'), type: 'button', onclick: () => go(NAMES[k][0]) },
      `${NAMES[k][1]} · ~${fmtTime(Math.round(est(m.ms)))}${i === 0 && modes.length > 1 ? ' · mais rápido' : ''}`)),
    h('p', { class: 'hint' }, `Cada quadro leva ~${best.ms.toFixed(0)} ms; o que mais pesa é ${parts[0][0]} (${parts[0][1].toFixed(0)} ms).` + (prep == null ? ' Inclui uns segundos para preparar o som (a 1ª exportação mede isso).' : '') + (r.spots > 1 ? ` Medido em ${r.spots} pontos do vídeo, do começo ao fim.` : '')),
    h('p', { class: 'hint' }, 'Deixe a janela do app aberta na tela, mesmo que pequena num canto: minimizada ou coberta, o Windows e o navegador reduzem a força dela e a exportação pode ficar várias vezes mais lenta.'),
    tips.length ? h('ul', { class: 'tips' }, ...tips.map((t) => h('li', {}, t))) : null,
    h('button', { class: 'btn ghost', type: 'button', onclick: () => box.replaceChildren() }, 'Cancelar')));
}
async function doMp4(repeats, K, prog, fname, resume = null) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  if (mplay.playing) previewPause();
  if (contBox) contBox.remove();
  const signal = exporting.signal;
  const vext = exp.asom === 'aac' ? 'mp4' : 'mov';
  const name = resume?.name || safeName(fname || $('#vidName')?.value || state.presetName) + '.' + vext;
  let writable = null, tmp = null, handle = resume?.handle || null, job = resume, src = null, step = 'escolher onde salvar';
  const t0 = performance.now();
  try {
    // v2.3.1: pergunta onde salvar logo no toque. O navegador só abre essa janela nos primeiros segundos depois
    // do toque; antes vinha uma cópia de segurança no meio e, num projeto grande, a exportação já começava com erro.
    if (!resume && exp.direct && 'showSaveFilePicker' in window) {
      try {
        handle = await window.showSaveFilePicker({ suggestedName: name, types: [vext === 'mov' ? { description: 'Vídeo MOV (som sem perda)', accept: { 'video/quicktime': ['.mov'] } } : { description: 'Vídeo MP4', accept: { 'video/mp4': ['.mp4'] } }] });
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        console.warn('[exportação] sem a janela de salvar', e); toast('O navegador não abriu a janela de salvar: o vídeo vai para a pasta Downloads.', 7000);
      }
    }
    if (!resume) await autoSnapshot('exportação do vídeo');
    step = 'preparar';
    if ((await navigator.locks?.query?.())?.held?.some((l) => l.name === 'brisa-exportando')) ui({ phase: 'Esperando: há uma exportação em outra janela ou aba do Brisa Lab. Feche a outra para começar aqui.', p: 0 });
    return await withExportLock(async () => {
    const [W, H] = FORMATS[state.aspect || '16:9'].sizes[exp.res];
    const plan = exportPlan();
    const ex = await import('./video/export.js');
    const ej = await import('./video/export-job.js');
    // pedaços desenhados + arquivo final (se não for direto para o disco) precisam caber no espaço do app
    const drawSec = !plan.mont && plan.fromTl && exp.vloop ? exp.vloop : plan.block;
    let useJob = !!resume;
    if (!useJob && plan.total >= JOB_MIN_SEC && ej.jobSupported()) {
      let free = Infinity;
      try { const e = await navigator.storage?.estimate?.(); if (e?.quota) free = e.quota - (e.usage || 0); } catch {}
      const need = estMB(W, H, exp.fps, drawSec, exp.quality) + (handle ? 0 : estMB(W, H, exp.fps, plan.total, exp.quality));
      useJob = free > need * 1048576 * 1.2;
    }
    // arquivo escolhido pela pessoa; se o Windows não deixar gravar nele (aberto em outro programa), vai para Downloads
    const openDirect = async () => { try { return await handle.createWritable(); } catch (e) { console.warn('[exportação] arquivo escolhido indisponível', e); toDownloads = true; return null; } };
    let toDownloads = false;
    if (!useJob && handle) writable = await openDirect();
    if (useJob && !job) {
      await dropJob(null); // sobras de trabalhos antigos
      job = { id: 'j' + Date.now(), kind: 'mp4', name, repeats, K, handle, queueId: curQueueId, proj: swapped ? swapped.proj : curProj, created: Date.now(), state: JSON.parse(JSON.stringify(state)), exp: { ...exp } };
      await saveJob(job);
    }
    // sem "salvar direto": grava num arquivo temporário do app (não enche a memória do celular)
    if (!useJob && !writable) {
      tmp = await tempTarget(ex.tempWritable, name, estMB(W, H, exp.fps, plan.total, exp.quality) * 1048576);
      writable = tmp?.writable || null;
    }
    step = 'abrir as mídias';
    await loadOverlays(); await loadLuts(); await ensureRmbg();
    src = await exportScene();
    step = 'preparar o som';
    const tb0 = performance.now();
    const blocks = await buildBlocks(K, (phase) => ui({ phase, p: 0 }), signal);
    const tBuild = (performance.now() - tb0) / 1000;
    const wasPlaying = engine.playing;
    step = 'gravar o vídeo';
    const opts = {
      width: W, height: H, fps: exp.fps, repeats, scene: src.scene, background: src.background, sr: SR, overlays: src.overlays,
      fadeIn: exp.fadeIn, fadeOut: exp.fadeOut, onProgress: ui, signal, writable, title: state.presetName, quality: exp.quality === 'personalizada' ? 'equilibrada' : exp.quality,
      bitrate: exp.quality === 'personalizada' ? vBitrate(W, H, exp.fps) : undefined, codec: VCODECS[exp.codec] ? exp.codec : 'avc',
      visualLoop: !plan.mont && plan.fromTl && exp.vloop ? exp.vloop : 0,
      bookends: CN.bookendsForExport(src.scene),
      hw: HWMODE[exp.hw] || null, lossless: exp.asom !== 'aac',
    };
    if (opts.bookends) await CN.loadCanalFonts();
    // vídeo curto: se a placa de vídeo falhar, recomeça sozinho pelo processador
    const direct = async () => {
      try { return await ex.exportMp4(blocks.map((audio) => ({ audio })), opts); } catch (e) {
        if (!e?.part || signal.aborted) throw e;
        console.warn('[exportação] recomeçando pelo processador', e); ui({ phase: 'A placa de vídeo falhou; recomeçando pelo processador…', p: 0 });
        if (tmp) { await tmp.discard(); tmp = null; writable = null; } else { try { await writable?.abort?.(); } catch {} writable = handle && !toDownloads ? await openDirect() : null; }
        if (!writable) { tmp = await tempTarget(ex.tempWritable, name, estMB(W, H, exp.fps, plan.total, exp.quality) * 1048576); writable = tmp?.writable || null; }
        const r = await ex.exportMp4(blocks.map((audio) => ({ audio })), { ...opts, writable, hw: 'prefer-software', softDecode: true });
        r.stats.fallback = true; return r;
      }
    };
    const res = useJob
      ? await ej.exportMp4Job(blocks.map((audio) => ({ audio })), { ...opts, job, saveJob: () => saveJob(job),
        finalWritable: async () => {
          if (handle) {
            try {
              let perm = await handle.queryPermission?.({ mode: 'readwrite' });
              if (perm !== 'granted' && navigator.userActivation?.isActive) perm = await handle.requestPermission?.({ mode: 'readwrite' });
              if (perm === 'granted' || perm === undefined) return (writable = await handle.createWritable());
            } catch (e) { console.warn('[exportação] arquivo escolhido indisponível', e); }
            toDownloads = true;
          }
          tmp = await tempTarget(ex.tempWritable, name, estMB(W, H, exp.fps, plan.total, exp.quality) * 1048576);
          return (writable = tmp?.writable || null);
        } })
      : await direct();
    const file = res.blob || (tmp ? await tmp.file() : null);
    if (file) download(file, name);
    if (job) await dropJob(job);
    const st = res.stats;
    lastExportStats = { ...st, build: tBuild, buildPerSec: tBuild / Math.max(1, plan.block), total: (performance.now() - t0) / 1000, res: `${W}x${H}@${exp.fps}`, quality: exp.quality, size: file?.size || 0, dur: res.duration, when: new Date().toISOString() };
    if (!st.resumed) try { localStorage.setItem('brisa-ultima-exportacao', JSON.stringify(lastExportStats)); } catch {}
    // só aprende com exportações normais: janela escondida ou falha no meio não dizem nada sobre a próxima
    if (benchMs && st.msPerFrame && st.frames > 300 && !st.resumed && !st.fallback && !st.retries && !(st.parts?.pEscondida > 0.2)) try { localStorage.setItem('brisa-calib-exportacao2', String(Math.max(0.4, Math.min(3, st.msPerFrame / benchMs)).toFixed(3))); } catch {}
    benchMs = null;
    console.info('[exportação]', lastExportStats);
    const cname = { avc1: 'H.264', hvc1: 'H.265', av01: 'AV1', vp09: 'VP9' }[res.codec.split('.')[0]] || res.codec.split('.')[0].toUpperCase();
    const aname = res.audio.startsWith('pcm') ? 'som PCM 24 bits sem perda' : `${res.audio.toUpperCase()} ${Math.round(st.abitrate / 1000)} kbps`;
    ui({ phase: `Vídeo pronto ✓ em ${fmtTime(lastExportStats.total)}${st.resumed ? ' (continuado depois de recarregar)' : ''} (${cname} + ${aname}, ${fmtTime(res.duration)}${file ? ', ' + fmtSize(file.size / 1048576) : ''})`, p: 1,
      detail: `preparar o som ${fmtTime(Math.round(tBuild))} · ` + (st.parts ? ex.detailText(st.parts, W, H, exp.fps, { hardwareAcceleration: st.hw }) + ` · ${st.frames.toLocaleString('pt-BR')} quadros desenhados` + (st.parts.juntar != null ? ` · juntar ${st.parts.juntar} s` : '') : '') });
    if (toDownloads) toast('O navegador não deixou gravar no arquivo escolhido: o vídeo foi para a pasta Downloads.', 8000);
    if (st.fallback) toast('A placa de vídeo falhou no meio e o app terminou o vídeo pelo processador. O arquivo está completo.', 9000);
    if (exp.codec && exp.codec !== 'avc' && !res.codec.startsWith(exp.codec === 'hevc' ? 'hvc1' : 'av01')) toast(`Este aparelho não grava ${VCODECS[exp.codec][0]}: o vídeo saiu em ${cname}.`, 7000);
    if (wasPlaying && !engine.playing) updatePlayer();
    exportDone('🎬 Vídeo pronto', name);
    exporting = null; return true;
    });
  } catch (e) {
    const cancel = signal.aborted || (e.name === 'AbortError' && step === 'escolher onde salvar'), kept = !cancel && job?.done?.length;
    if (!cancel) { console.error(e); toast('Erro: ' + quotaMsg(e), 8000); }
    ui({ phase: cancel ? 'Cancelado' : 'Erro: ' + quotaMsg(e) });
    try { if (tmp) await tmp.discard(); else await writable?.abort?.(); } catch {}
    // v2.3.1: com erro, o que já ficou pronto continua guardado e a pessoa escolhe continuar; cancelado, apaga
    if (kept) { job.failed = Date.now(); await saveJob(job).catch(() => {}); } else if (job) await dropJob(job);
    exportDone(null);
    if (!cancel) exportFailed(e, step, kept ? job : null);
  } finally { src?.dispose(); }
  exporting = null; return false;
}

let contBox = null;
/** Exportação com erro: continuar de onde parou (se há trecho pronto) e copiar os detalhes técnicos. */
function exportFailed(e, step, job) {
  const pct = job ? Math.floor((job.units?.reduce((a, u, k) => a + (job.done.includes(k) ? u.i1 - u.i0 : 0), 0) / Math.max(1, job.units?.reduce((a, u) => a + u.i1 - u.i0, 0))) * 100) : 0;
  contBox?.remove(); if (!expProg) return;
  const info = e && [`Brisa Lab · erro ao exportar (${step})`, `${e.name}: ${e.message}`, e.cause && `causa: ${e.cause.name || ''} ${e.cause.message || e.cause}`, `${state.aspect} ${exp.res} ${exp.fps} fps · ${exp.codec} · ${exp.quality} · ${exp.hw} · ${exp.asom}`,
    job && `pronto: ${pct}% (${job.done.length} de ${job.units?.length} pedaços)`, expProg.querySelector('.pdet')?.textContent, navigator.userAgent, String(e.stack || '').split('\n').slice(0, 6).join('\n')].filter(Boolean).join('\n');
  if (info) try { localStorage.setItem('brisa-ultimo-erro-exportacao', info); } catch {}
  contBox = h('div', { class: 'row expcont' },
    job ? h('button', { class: 'btn primary', type: 'button', onclick: () => { contBox.remove(); resumeExportJob(true).catch((x) => toast(x.message)); } }, `↻ Continuar de onde parou (${pct}% pronto)`) : null,
    info ? h('button', { class: 'btn ghost', type: 'button', onclick: () => navigator.clipboard?.writeText(info).then(() => toast('Detalhes copiados. Cole na conversa com o Claude.')).catch(() => toast('Não consegui copiar')) }, '📋 Copiar detalhes do erro') : null);
  expProg.classList.remove('hidden'); expProg.append(contBox);
}

/** Fim da exportação: título da aba e aviso do sistema (se a pessoa permitiu), útil com a aba no fundo. */
function exportDone(msg, name) {
  if (!msg) { updProjBtn(); return; }
  if (document.hidden) {
    document.title = '✓ ' + msg.replace(/^\S+\s/, '') + ' · Brisa Lab';
    document.addEventListener('visibilitychange', () => updProjBtn(), { once: true });
    try { if (globalThis.Notification?.permission === 'granted') new Notification('Brisa Lab Studio', { body: `${msg}: ${name}`, icon: 'icons/icon-192.png' }); } catch {}
  } else updProjBtn();
}

/** Ao abrir o app: se uma exportação foi interrompida (recarregou, fechou, o navegador fechou a aba), continua. */
async function resumeExportJob(asked = false) {
  const job = await db.get('kv', 'exportJob').catch(() => null);
  if (!job) { import('./video/export-job.js').then((m) => m.clearJobFiles(null)).catch(() => {}); return; }
  if (navigator.locks?.query) { const q = await navigator.locks.query(); if (q.held?.some((l) => l.name === 'brisa-exportando')) return; } // outra aba está exportando
  if (exporting || queueRunning) return;
  if (job.failed && !asked) { // parou com erro da última vez: oferece continuar, sem começar sozinho
    if (!expProg) renderExport();
    expProg.querySelector('.ptext').textContent = `A exportação de "${job.name}" parou com erro. O que ficou pronto está guardado.`; expProg.querySelector('.pcancel').hidden = true;
    exportFailed(null, '', job); toastAct(`A exportação de "${job.name}" parou no meio.`, 'Ver', () => showTab('exportar'), 9000); return;
  }
  if (asked) { delete job.failed; job.tries = 0; }
  job.tries = (job.tries || 0) + 1;
  if (job.tries > 3) { await dropJob(job); toast('A exportação de "' + job.name + '" foi interrompida várias vezes e foi cancelada. Tente uma resolução menor ou "Leve".', 9000); return; }
  await saveJob(job);
  const origExp = { ...exp };
  const swap = JSON.stringify(state) !== JSON.stringify(job.state);
  showTab('exportar');
  toast(`Continuando a exportação de "${job.name}" de onde parou…`, 6000);
  let ok = false;
  try {
    if (swap) { beginSwap(job.proj || null); state = migrate(JSON.parse(JSON.stringify(job.state))); }
    Object.assign(exp, job.exp, job.kind === 'mp4' ? {} : { direct: false });
    if (swap) state.exp = { ...(state.exp || {}), ...exp }; // abrir a tela Exportar relê daqui
    if (!job.exp?.asom) exp.asom = 'aac'; // trabalho de antes da v1.85: o som já saiu em AAC
    if (swap) await loadBg();
    if (!$('#tab-exportar .progress')) renderExport();
    const prog = $('#tab-exportar .progress');
    ok = job.kind === 'mp4' ? await doMp4(job.repeats, job.K, prog, job.name, job) : await doWav(job.repeats, job.K, prog, job.name, job);
  } finally {
    Object.assign(exp, origExp);
    if (swap) { endSwap(); await loadBg(); renderAll(); }
  }
  const it = job.queueId && queue.find((x) => x.id === job.queueId);
  if (it) { it.status = ok ? 'pronto ✓' : 'erro'; saveQueue(); renderExportList(); if (queue.some((x) => x.status !== 'pronto ✓' && x.status !== 'erro')) runQueue(); }
}


// ------------------------------------------------------------------ plano de exportação
function exportPlan() {
  const fromTl = videoSource() === 'timeline';
  const mont = isMont(), durMin = mont ? exp.montMin || 0 : exp.durMin;
  const L = mont ? montTotal(state.scene.bg.clips) : fromTl ? totalLen(tlState()) : engine.loopSamples(state) / SR;
  const K = !mont && !fromTl && state.music.on ? exp.variations : 1;
  const block = L * K;
  const repeats = durMin === 0 ? 1 : Math.max(1, Math.round((durMin * 60) / Math.max(1, block)));
  return { mont, fromTl, L, K, block, repeats, total: repeats * block };
}

// ------------------------------------------------------------------ masterização
let lastMaster = null;
function masterCard() {
  const m = (state.mastering ||= { ...MASTER_DEFAULTS });
  const ch = () => { save(); };
  const report = h('div', { class: 'meter' });
  const showReport = (r) => {
    report.innerHTML = '';
    if (!r) { report.append(h('span', { class: 'hint' }, 'Toque em "Medir" para ver o volume (LUFS) e o pico real antes de exportar.')); return; }
    const ok = Math.abs(r.after - (exp.loud ?? -14)) < 1 && r.peak <= (m.ceiling ?? -1) + 0.3;
    report.append(
      h('div', { class: 'mrow' }, h('span', {}, 'Antes'), h('b', {}, r.before.toFixed(1) + ' LUFS')),
      h('div', { class: 'mrow' }, h('span', {}, 'Depois'), h('b', {}, r.after.toFixed(1) + ' LUFS')),
      h('div', { class: 'mrow' }, h('span', {}, 'Pico real'), h('b', {}, r.peak.toFixed(1) + ' dBTP')),
      h('div', { class: 'mbar' }, h('i', { style: `width:${Math.max(0, Math.min(100, (r.after + 36) / 30 * 100))}%` }), h('em', { style: `left:${Math.max(0, Math.min(100, ((exp.loud ?? -14) + 36) / 30 * 100))}%` })),
      h('p', { class: ok ? 'hint' : 'warn' }, ok ? '✓ Dentro do padrão escolhido.' : 'Fora do alvo: aumente a compressão ou escolha um alvo mais baixo.'));
  };
  showReport(lastMaster);
  return card('Masterização final',
    toggle('Masterizar (compressor + limitador)', m.on, (v) => { m.on = v; ch(); }),
    select('Volume do YouTube (alvo)', TARGETS, exp.loud, (v) => { exp.loud = +v; state.exp = { ...exp }; ch(); }),
    slider('Compressão (deixa o volume mais uniforme)', m.comp, 0, 1, 0.01, (v) => { m.comp = v; ch(); }),
    slider('Calor (saturação de fita)', m.warmth, 0, 1, 0.01, (v) => { m.warmth = v; ch(); }),
    slider('Largura estéreo', m.width, 0, 1.6, 0.01, (v) => { m.width = v; ch(); }),
    select('Teto do limitador', [{ v: -1, t: '−1 dBTP (recomendado YouTube)' }, { v: -2, t: '−2 dBTP (mais seguro)' }, { v: -0.3, t: '−0,3 dBTP' }], m.ceiling, (v) => { m.ceiling = +v; ch(); }),
    report,
    h('button', { class: 'btn', type: 'button', onclick: async (e) => {
      const b = e.currentTarget; b.textContent = 'Medindo…'; b.disabled = true;
      try { await buildBlocks(1, () => {}); showReport(lastMaster); } catch (err) { toast(err.message); }
      b.textContent = '📊 Medir'; b.disabled = false;
    } }, '📊 Medir'),
    h('p', { class: 'hint' }, 'O YouTube toca tudo perto de −14 LUFS. Para dormir, um alvo mais baixo evita sustos de volume.'));
}

// ------------------------------------------------------------------ kit de publicação
const hms = (s) => { s = Math.round(s); const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60; return (hh ? hh + ':' + String(mm).padStart(2, '0') : String(mm).padStart(2, '0')) + ':' + String(ss).padStart(2, '0'); };

function chapters() {
  const p = exportPlan();
  const out = [];
  if (p.mont) { // capítulos = marcadores com nome da montagem
    for (const m of state.scene.bg.mont.marks || []) out.push([m.t, m.n || 'Parte']); out.sort((a, b) => a[0] - b[0]);
    if (out.length && out[0][0] >= 10) out.unshift([0, 'Início']); if (out.length) out[0][0] = 0;
  } else if (p.fromTl) {
    const tl = tlState();
    const starts = new Map();
    for (const c of [...tl.clips].sort((a, b) => a.start - b.start)) {
      const t = Math.round(c.start);
      const name = clipName(c).replace(/^\S+\s/, '');
      const near = [...starts.keys()].find((x) => Math.abs(x - t) < 15);
      const key = near ?? t;
      starts.set(key, [...(starts.get(key) || []), name]);
    }
    for (let k = 0; k < p.repeats; k++) for (const [t, names] of starts) out.push([t + k * p.block, (k ? `(${k + 1}ª vez) ` : '') + 'Entra: ' + names.slice(0, 3).join(' + ')]);
    if (!out.length || out[0][0] > 0) out.unshift([0, 'Início']);
    out[0][0] = 0;
  } else {
    const total = p.total;
    const step = total >= 3 * 3600 ? 3600 : total >= 3600 ? 900 : total >= 1200 ? 300 : Math.max(60, Math.round(total / 4 / 60) * 60);
    const purpose = state.pub?.sub || '';
    for (let t = 0, i = 1; t < total - 30; t += step, i++) out.push([t, t === 0 ? 'Início' : step >= 3600 ? `Hora ${i}` : `Parte ${i}`]);
    void purpose;
  }
  const clean = out.filter((c, i) => i === 0 || c[0] - out[i - 1][0] >= 10);
  return clean.length >= 3 ? clean.map(([t, n]) => `${hms(t)} ${n}`).join('\n') : '';
}

const ptJoin = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '');
function descriptionText() {
  const pub = state.pub || {};
  const p = exportPlan();
  const ch = chapters();
  const tags = (pub.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  return [
    pub.title || state.presetName || 'Brisa Lab',
    '',
    pub.purpose || 'Sons relaxantes para dormir, estudar e meditar.',
    '',
    `⏱️ Duração: ${hms(p.total)}`,
    (Object.entries(state.stems).some(([id, v]) => v.on && /binaural|isocronico/.test(id)) || /fones/i.test(pub.purpose || '')) ? '🎧 Use fones de ouvido para o efeito binaural.' : null,
    ch ? '\n📍 Capítulos\n' + ch : null,
    '',
    usesRealSamples() || usesRealNature() || usesOwnAudio() ? '🎼 Música criada no Brisa Lab Studio com ' + ptJoin(['síntese original', usesRealSamples() ? 'gravações de instrumentos em domínio público (CC0)' : '', usesRealNature() ? 'gravações reais de natureza e ambientes em domínio público (CC0)' : '', usesOwnAudio() ? 'áudios próprios ou CC0' : ''].filter(Boolean)) + '.' : '🎼 Música e sons criados por síntese original (sem samples de terceiros) no Brisa Lab Studio.',
    '',
    tags.slice(0, 3).map((t) => '#' + t.replace(/\s+/g, '')).join(' '),
  ].filter((x) => x !== null).join('\n');
}

function pubCard() {
  const pub = (state.pub ||= {});
  const ch = () => save();
  const copy = (txt) => navigator.clipboard?.writeText(txt).then(() => toast('Copiado!')).catch(() => toast('Não consegui copiar'));
  const desc = h('textarea', { rows: 10, value: descriptionText() });
  const input = (label, key, ph, after) => h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label),
    h('input', { type: 'text', value: pub[key] || '', placeholder: ph, oninput: (e) => { pub[key] = e.target.value; ch(); after?.(); } }));
  let tT;
  const later = () => { clearTimeout(tT); tT = setTimeout(() => { desc.value = descriptionText(); }, 500); };
  return card('Kit de publicação (YouTube)',
    h('p', { class: 'hint' }, 'Título, capítulos, descrição e tags prontos para copiar. Revise e personalize antes de publicar.'),
    input('Título do vídeo', 'title', 'Ex.: Chuva para Dormir — 8 Horas', later),
    h('p', { class: 'hint' }, `${(pub.title || '').length}/100 caracteres`),
    input('Para que serve (vai na descrição)', 'purpose', 'Ex.: chuva suave para adormecer rápido…', later),
    // v1.95: a capa fica num lugar só (🖼 Capa). O estilo antigo deste Kit continua lá: "Faixa escura com selo".
    h('div', { class: 'row' }, h('p', { class: 'hint' }, 'A capa fica em 🖼 Capa, no alto desta aba (o estilo antigo deste Kit está lá como "Faixa escura com selo").'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { const u = expUi(); u.tab = 'canal'; u.yt = 'capas'; expUiSave(); } }, '🖼 Editar a capa')),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Descrição com capítulos'), desc),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => copy(desc.value) }, 'Copiar descrição'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { desc.value = descriptionText(); } }, '↻ Refazer descrição'),
      pub.title ? h('button', { class: 'btn ghost', type: 'button', onclick: () => copy(pub.title) }, 'Copiar título') : null),
    input('Tags (separadas por vírgula)', 'tags', 'chuva, dormir, relaxar…'),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => copy((pub.tags || '').split(',').map((t) => t.trim()).filter(Boolean).join(', ').slice(0, 500)) }, 'Copiar tags'),
      h('span', { class: 'hint' }, 'O YouTube aceita até 500 caracteres de tags.')),
    !chapters() ? h('p', { class: 'hint' }, 'Capítulos aparecem quando o vídeo tem pelo menos 3 partes de 10 s ou mais.') : null);
}

// ------------------------------------------------------------------ v1.84: canal The Rabbit Hole Radio
// Tudo o que o guia do canal pede, como peças separadas: categoria, título "Echoes of …", prompt de imagem,
// conto do narrador, descrição bilíngue, capa 1280×720, checklist e (na aba Vídeo) abertura, final e
// movimentos sutis. Nada substitui o que já existe; o Kit de publicação continua igual.
const CANAL_CAP_KEY = 'brisa-canal-capitulo';
const canalLastCap = () => { try { return +localStorage.getItem(CANAL_CAP_KEY) || 0; } catch { return 0; } };
function canalState() {
  const fresh = !state.canal;
  const c = CN.canalOf(state);
  if (fresh) c.chapter = canalLastCap() + 1;
  return c;
}
function canalCopy(txt, what = 'Copiado!') { navigator.clipboard?.writeText(txt).then(() => toast(what)).catch(() => toast('Não consegui copiar. Selecione o texto e copie.')); }
function canalIssuesBox(list) { return list.length ? h('ul', { class: 'canalwarn' }, list.map((x) => h('li', {}, '⚠️ ' + x))) : h('p', { class: 'hint canalok' }, '✓ Tudo certo pelo guia.'); }

function canalCard() {
  const c = canalState();
  const cat = CN.CATEGORIAS[c.cat] || CN.CATEGORIAS.sono;
  const sv = () => save();
  const plan = exportPlan();
  const durT = CN.durationText(plan.total);
  // saídas que mudam enquanto a pessoa digita (sem redesenhar a tela inteira, para não perder o foco)
  const outTitle = h('b', { class: 'canaltitle' }), titleWarn = h('div'), promptOut = h('textarea', { rows: 9, readonly: true, class: 'canalcode' }), phWarn = h('p', { class: 'hint' });
  const narrOut = h('textarea', { rows: 7, readonly: true, class: 'canalcode' }), enWarn = h('div'), ptWarn = h('div');
  const descOut = h('textarea', { rows: 12, class: 'canalcode' });
  let tT;
  const refresh = (thumb = true) => {
    outTitle.textContent = CN.youtubeTitle(c);
    titleWarn.replaceChildren(canalIssuesBox(CN.titleIssues(c)));
    promptOut.value = CN.imagePrompt(c);
    const ph = CN.placeholders(promptOut.value);
    phWarn.textContent = ph.length ? `Ainda falta trocar: ${ph.join(' · ')}` : '✓ Sem [colchetes] para trocar.';
    narrOut.value = CN.narratorPrompt(c);
    enWarn.replaceChildren(...CN.taleIssues(c.taleEn, 'en').map((x) => h('p', { class: 'hint warnline' }, '⚠️ ' + x)));
    ptWarn.replaceChildren(...CN.taleIssues(c.talePt, 'pt').map((x) => h('p', { class: 'hint warnline' }, '⚠️ ' + x)));
    if (document.activeElement !== descOut) descOut.value = CN.description(c, durT);
    if (thumb) { clearTimeout(tT); tT = setTimeout(() => canalThumbHook?.(), 350); }
  };
  const inp = (label, key, ph, { area = 0, after } = {}) => h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label),
    h(area ? 'textarea' : 'input', { ...(area ? { rows: area } : { type: 'text' }), value: c[key] || '', placeholder: ph || '', oninput: (e) => { c[key] = e.target.value; sv(); after?.(); refresh(); } }));
  const rerender = () => { save(); renderExport(); };

  setTimeout(() => refresh(true), 30);

  const fam = c.fam && CN.FAMILIAS[c.fam] ? c.fam : cat.fams[0];
  const swatches = (k) => h('div', { class: 'canalsw', title: CN.FAMILIAS[k].uso }, CN.FAMILIAS[k].cores.map(([hx, , pt]) => h('i', { style: `background:${hx}`, title: `${pt} ${hx}` })), h('small', {}, CN.FAMILIAS[k].t));
  const mode = CN.sceneMode(c.cat, c.mode);
  const checks = CN.CHECKLIST.filter(([k]) => c.check[k]).length;
  const vIssues = CN.videoIssues(state, { VFX_TYPES, LAYER_TYPES, MOTIONS });

  return canalSteps(h('section', { class: 'card canal' },
    h('h3', {}, '🐇 Canal · The Rabbit Hole Radio'),
    h('p', { class: 'hint' }, 'Cada vídeo é um capítulo do mesmo livro de contos. Monte aqui o título, o prompt da pintura, o conto do narrador, a descrição bilíngue e a capa no formato do canal. A abertura, o final e os movimentos sutis ficam na aba Vídeo, em 🐇 Canal.'),
    // 1. categoria
    h('span', { class: 'wgroup' }, '1. Categoria do áudio'),
    h('div', { class: 'chips' }, Object.entries(CN.CATEGORIAS).map(([k, x]) => h('button', { type: 'button', class: 'chip' + (c.cat === k ? ' on' : ''), 'aria-pressed': String(c.cat === k), onclick: () => { c.cat = k; c.fam = ''; c.light = ''; c.world = ''; rerender(); } }, x.icon + ' ' + x.t))),
    h('div', { class: 'canalinfo' },
      h('p', {}, h('b', {}, 'Modo: '), CN.MODE_T[cat.mode], ' · ', h('b', {}, 'Exemplo: '), h('i', {}, cat.ex)),
      h('div', { class: 'canalfams' }, cat.fams.map(swatches))),
    // 2. capítulo e título
    h('span', { class: 'wgroup' }, '2. Capítulo e título'),
    h('div', { class: 'grid2' },
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Número do capítulo'),
        h('input', { type: 'number', min: 1, step: 1, value: c.chapter, oninput: (e) => { c.chapter = Math.max(1, Math.round(+e.target.value || 1)); try { localStorage.setItem(CANAL_CAP_KEY, String(Math.max(canalLastCap(), c.chapter))); } catch {} sv(); refresh(false); } })),
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Echoes of …'), h('input', { type: 'text', value: CN.placeOf(c.place), placeholder: CN.placeOf(cat.ex), oninput: (e) => { c.place = e.target.value; sv(); refresh(); } })),
      inp('Função do áudio (em inglês)', 'fn', cat.fn),
      inp('Frequência ou estilo', 'freq', cat.freq),
      select('Separador no título', [{ v: ' · ', t: 'Echoes of … · função' }, { v: ' | ', t: 'Echoes of … | função' }], c.sep || ' · ', (v) => { c.sep = v; sv(); refresh(false); }),
      inp('Título em português (vai só na descrição)', 'ptTitle', 'Ecos do Poço de Luar')),
    h('div', { class: 'canalout' }, h('span', { class: 'lbl' }, 'Título no YouTube'), outTitle,
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => canalCopy(CN.youtubeTitle(c), 'Título copiado!') }, 'Copiar título'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { const pub = (state.pub ||= {}); pub.title = CN.youtubeTitle(c); pub.thumb = CN.chapterTitle(c); pub.tags = [CN.CATEGORIAS[c.cat].en, c.freq, 'the rabbit hole radio'].filter(Boolean).join(', '); save(); toast('Título levado para o Kit de publicação'); renderExport(); } }, '→ Usar no Kit de publicação'))),
    titleWarn,
    // 3. prompt de imagem
    h('span', { class: 'wgroup' }, '3. Prompt da pintura (STYLE + WORLD + MODO + LIGHT + RABBIT + END)'),
    h('div', { class: 'grid2' },
      select('Modo da cena', [{ v: '', t: `Da categoria (${CN.MODE_T[cat.mode]})` }, { v: 'min', t: 'Minimalista' }, { v: 'max', t: 'Maximalista' }], c.mode || '', (v) => { c.mode = v; rerender(); }),
      cat.light.includes('{PALETTE}') ? select('Família de cor', Object.entries(CN.FAMILIAS).map(([v, f]) => ({ v, t: f.t })), fam, (v) => { c.fam = v; rerender(); }) : null),
    inp('WORLD (o lugar)', 'world', cat.world, { area: 2 }),
    mode === 'max' ? inp('3 a 5 detalhes do dia a dia do lugar', 'details', 'ex.: a woman drying cloth, a dog asleep on the steps, smoke from a tea stall') : h('div', { class: 'grid2' },
      inp('Cor dominante', 'domColor', 'ex.: pale ochre sand'),
      select('Horizonte', [{ v: 'low', t: 'Baixo' }, { v: 'high', t: 'Alto' }], c.horizon, (v) => { c.horizon = v; sv(); refresh(false); }),
      inp('O marco (landmark)', 'landmark', 'ex.: a small distant pyramid')),
    inp('LIGHT (luz e paleta)', 'light', CN.lightText({ ...c, light: '' }), { area: 2 }),
    h('div', { class: 'grid2' },
      select('Onde fica o coelho', CN.POSICOES.map(([v, , t]) => ({ v, t })), c.pos, (v) => { c.pos = v; sv(); refresh(false); }),
      select('Como aparece', CN.VISTAS.map(([v, , t]) => ({ v, t })), c.view, (v) => { c.view = v; sv(); refresh(false); }),
      inp('O que ele observa', 'looks', 'ex.: the river at dawn'),
      select('Tamanho', [{ v: 1, t: '1% da imagem' }, { v: 2, t: '2% da imagem' }], c.size, (v) => { c.size = +v; sv(); refresh(false); })),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Prompt pronto'), promptOut), phWarn,
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => canalCopy(CN.imagePrompt(c), 'Prompt copiado!') }, 'Copiar prompt'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => canalCopy(CN.P_NEG, 'Prompt negativo copiado!') }, 'Copiar prompt negativo')),
    h('p', { class: 'hint' }, 'Gere a imagem no gerador que você já usa e traga a pintura para o Fundo do vídeo. O app não envia o prompt para nenhum serviço.'),
    // 4. narrador
    h('span', { class: 'wgroup' }, '4. Conto do narrador'),
    inp('Cena (o que a pintura mostra)', 'scene', 'place, culture, time of day, main elements', { area: 2 }),
    inp('Áudio', 'audio', [cat.en, c.freq || cat.freq].join(', ')),
    h('details', { class: 'canaldet' }, h('summary', {}, 'Ver o prompt do narrador'), narrOut,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => canalCopy(CN.narratorPrompt(c), 'Prompt do narrador copiado!') }, 'Copiar prompt do narrador')),
    h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Escrevendo…';
      try {
        const { ask } = await import('./ai.js');
        const r = CN.parseNarrator(await ask(CN.narratorAskPrompt(c), { timeout: 35000 }));
        if (!r) throw new Error('a resposta veio fora do formato');
        c.taleEn = r.en; c.talePt = r.pt; if (r.ptTitle) c.ptTitle = r.ptTitle; save(); renderExport(); toast('Conto escrito. Revise antes de publicar.');
      } catch (err) { toast('Não deu para escrever agora: ' + err.message); b.disabled = false; b.textContent = '✍️ Escrever o conto com o assistente'; }
    } }, '✍️ Escrever o conto com o assistente'), h('span', { class: 'hint' }, 'Usa o mesmo assistente do app (online). Ou cole o texto abaixo.')),
    inp('Conto em inglês (60 a 120 palavras)', 'taleEn', '', { area: 5 }), enWarn,
    inp('Conto em português', 'talePt', '', { area: 5 }), ptWarn,
    // 5. descrição
    h('span', { class: 'wgroup' }, '5. Descrição bilíngue'),
    h('div', { class: 'grid2' },
      inp('Duração (se vazio, usa a da exportação)', 'dur', durT.en || 'ex.: 8 hours'),
      inp('Hashtags (separadas por vírgula)', 'tags', CN.hashtags(c).replace(/#/g, '').split(' ').join(', ')),
      inp('Link do capítulo anterior', 'prev', 'https://youtu.be/…'),
      inp('Link do próximo capítulo', 'next', 'deixe vazio se ainda não existe')),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Descrição pronta (dá para editar aqui antes de copiar)'), descOut),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => canalCopy(descOut.value, 'Descrição copiada!') }, 'Copiar descrição'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { descOut.value = CN.description(c, durT); } }, '↻ Refazer descrição')),
    // 6. capa: desde a v1.93 fica no cartão próprio "Capas no padrão do canal", no alto da tela Exportar
    h('span', { class: 'wgroup' }, '6. Capa (thumbnail 1280×720)'),
    h('div', { class: 'row' }, h('p', { class: 'hint' }, 'A capa do vídeo e a capa do canal ficam em 🖼 Capas, no alto desta aba. Ela usa o título e a linha de função que você montou aqui.'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { const u = expUi(); u.tab = 'canal'; u.yt = 'capas'; expUiSave(); } }, '🖼 Ir para as capas')),
    // 7. checklist
    h('span', { class: 'wgroup' }, `7. Checklist antes de postar (${checks}/${CN.CHECKLIST.length})`),
    h('div', { class: 'canalcheck' }, CN.CHECKLIST.map(([k, t]) => toggle(t, !!c.check[k], (v) => { c.check[k] = v; save(); renderExport(); }))),
    h('span', { class: 'lbl' }, 'Conferência automática do vídeo'),
    canalIssuesBox(vIssues.map((x) => x[1])),
    checks === CN.CHECKLIST.length && !vIssues.length && !CN.titleIssues(c).length ? h('p', { class: 'canalok' }, '✓ Pronto para postar.') : null));
}

// v1.93: capas no padrão do manual da marca, num cartão próprio no alto da tela Exportar.
// Capa do vídeo (thumbnail 1280×720, seção "Thumbnails") e capa do canal (2560×1440, seção "Capa e avatar").
// A imagem pode ser um momento do vídeo, a pintura do fundo sem efeitos ou outra imagem escolhida.
let canalThumbHook = null;
async function capaImage(id) {
  if (!id) return null;
  const it = await getMedia(id).catch(() => null);
  if (!it?.blob || !String(it.type || it.blob.type || '').startsWith('image/')) return null;
  try { return await createImageBitmap(it.blob); } catch { return null; }
}
function capaBgId() {
  const bg = state.scene.bg;
  return bg.mediaId || bg.clips?.[0]?.mediaId || null;
}
/** Pinta a imagem da capa em g (W×H). Devolve false se não houver imagem (aí fica o Papel). */
async function paintCapa(g, W, H, o) {
  g.fillStyle = CN.CORES.papel; g.fillRect(0, 0, W, H);
  if (o.src === 'video') {
    const L = previewAn?.L || previewLen() || engine.n / SR || 30;
    const t = Math.max(0, Math.min(L - 0.01, (o.t ?? 0.37) * L));
    const fd = previewAn ? frameAt(previewAn, t) : EMPTY_FD;
    try { drawScene(g, W, H, t, L, fd, state.scene, bgSource().previewLayers(t, L, { still: true })); return true; } catch { return false; }
  }
  const img = await capaImage(o.src === 'fundo' ? capaBgId() : o.mediaId);
  if (!img) return false;
  CN.drawCover(g, img, W, H, o.fy ?? 0.5); img.close?.();
  return true;
}
// v1.96: editor de capa (js/capa-ui.js): a imagem e cada texto/forma são peças que se clicam e se arrastam na prévia.
// Os estilos da v1.93–v1.95 (do manual, manuscrita, faixa com selo) viraram "Modelos" e a capa antiga é convertida.
let capaEd = null;
const CAPA_TAGLINE = 'Echoes of other worlds · new chapters every week';
const pics = createStore({ db, getMedia, toast });
async function capaBase(bg, kind) {
  const { W, H } = capaDims(canalState().capa?.[kind] || kind);
  if (['cor', 'degrade', 'padrao', 'nada'].includes(bg.src)) return { img: null };
  if (bg.src === 'video') {
    const cv = h('canvas', { width: W, height: H });
    const ok = await paintCapa(cv.getContext('2d'), W, H, { src: 'video', t: bg.t });
    return ok ? { img: cv } : { img: null, msg: 'Não consegui pegar o quadro do vídeo.' };
  }
  const img = await pics.pic(bg.src === 'fundo' ? capaBgId() : bg.mediaId);
  if (img) return { img };
  return { img: null, msg: bg.src === 'fundo' ? 'O fundo do vídeo não é uma imagem (ou ainda não foi escolhido).' : isArt(canalState().capa?.[kind]) ? 'Ponha a imagem de fundo' : 'Ponha a imagem da capa' };
}
const capaBind = (c) => (b) => (b === 'title' ? CN.chapterTitle(c) : b === 'sub' ? CN.functionLine(c) : b === 'name' ? CN.CANAL.name : b === 'tagline' ? CAPA_TAGLINE : '');
/** Painel de texto/forma da capa: os mesmos controles do editor de vídeo (fontes, estilos rápidos, Estilo, fundo do texto). */
function capaItemPanel(o, hk) {
  CTL_OWNER.set(o, { ch: hk.changed, re: hk.rerender });
  const rr = hk.rerender;
  const tbtn = (on, label, tip, fn) => h('button', { type: 'button', class: 'tbtn' + (on ? ' on' : ''), 'aria-pressed': String(!!on), title: tip, onclick: () => { fn(); rr(); } }, label);
  const out = [];
  if (o.type === 'imagem') { // v2.0: foto em camada, com os mesmos controles da imagem do editor de vídeo
    const g2 = (l) => h('div', { class: 'grid2' }, l.map((c) => ctrlFor(c, o)));
    out.push(hk.sec('Tamanho e aparência', g2([{ key: 'size', label: 'Tamanho', min: 0.03, max: 8, step: 0.01, unit: '×' }, { key: 'rot', label: 'Girar (graus)', min: -180, max: 180, step: 1 }, { key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 }, { key: 'blend', label: 'Mistura com o fundo', type: 'select', options: BLENDS }])),
      hk.sec('Formato e borda', h('div', { class: 'chips small' }, MASKS.map((m) => h('button', { type: 'button', class: 'chip' + ((o.mask || 'nenhuma') === m.v ? ' on' : ''), onclick: () => { o.mask = m.v; rr(); } }, m.t))),
        g2([{ key: 'radius', label: 'Cantos arredondados', min: 0, max: 1, step: 0.01 }, { key: 'stroke', label: 'Borda', min: 0, max: 1, step: 0.01 }, { key: 'strokeColor', label: 'Cor da borda', type: 'color' }])),
      groupBox('🌑 Sombra', STYLE_GROUPS[2][1], o, o.shadow > 0.01),
      groupBox('🟩 Tirar uma cor (fundo verde)', [{ key: 'ck', label: 'Deixar essa cor transparente', type: 'check' }, { key: 'ckColor', label: 'Cor a tirar', type: 'color' }, { key: 'ckTol', label: 'Quanto tirar', min: 0.05, max: 0.9, step: 0.01 }, { key: 'ckSoft', label: 'Suavizar a borda', min: 0, max: 0.6, step: 0.01 }], o, !!o.ck));
    return out;
  }
  if (o.type === 'texto') {
    out.push(hk.sec('Letra',
      h('div', { class: 'row tstyle' },
        tbtn(o.bold, h('b', {}, 'N'), 'Negrito', () => { o.bold = !o.bold; }), tbtn(o.italic, h('i', {}, 'I'), 'Itálico', () => { o.italic = !o.italic; }), tbtn(o.upper, 'AA', 'Tudo maiúsculo', () => { o.upper = !o.upper; }),
        ...[['left', '⇤', 'Alinhar à esquerda'], ['center', '↔', 'Centralizar'], ['right', '⇥', 'Alinhar à direita']].map(([v, ic, tip]) => tbtn((o.align || 'center') === v, ic, tip, () => { o.align = v; }))),
      h('div', { class: 'fontpick' }, (TEXT_GROUPS[0][1].find((c) => c.key === 'font').options).map((f) => h('button', { type: 'button', class: 'fontbtn' + (o.font === f.v ? ' on' : ''), title: f.t, style: `font-family:${fontCss(f.v)}`, onclick: () => { o.font = f.v; rr(); } }, 'Aa', h('small', {}, f.t)))),
      h('div', { class: 'grid2' }, [{ key: 'size', label: 'Tamanho', min: 0.05, max: 6, step: 0.01, unit: '×' }, ...TEXT_GROUPS[0][1].filter((c) => c.key === 'spacing' || c.key === 'lineH'), { key: 'rot', label: 'Girar (graus)', min: -180, max: 180, step: 1 }].map((c) => ctrlFor(c, o)))));
    out.push(h('details', { class: 'ced-sec ced-det' }, h('summary', {}, h('h4', {}, 'Estilos prontos do Vídeo')),
      h('div', { class: 'vfxgrid ced-styles' }, TEXT_STYLES.map((st) => h('button', { type: 'button', class: 'vfxtile txttile', title: 'Usar este estilo (mantém o texto, o lugar e o tamanho)', onclick: () => {
        const keep = { text: o.text, x: o.x, y: o.y, size: o.size, bind: o.bind, name: o.name, id: o.id };
        const look = JSON.parse(JSON.stringify(st.o)); for (const k of ['x', 'y', 'size', 'text', 'anIn', 'anOut', 'anDur', 'fx']) delete look[k];
        Object.assign(o, { ...newLayer('texto'), t0: 0, t1: null, anIn: 'nenhuma', anOut: 'nenhuma', fx: [], intensity: 0 }, look, keep); o.autoInk = false; rr();
      } }, h('span', { style: `font-family:${fontCss(st.o.font)};${st.o.bold ? 'font-weight:700;' : ''}${st.o.italic ? 'font-style:italic;' : ''}` }, 'Aa'), h('small', {}, st.t))))));
  } else {
    out.push(hk.sec('Forma',
      h('div', { class: 'vfxgrid small' }, [...Object.entries(SHAPES).filter(([, x]) => !x.hidden), ['faixaSuave', { icon: '🌫', name: 'Faixa suave' }]].map(([k, sh]) => h('button', { type: 'button', class: 'vfxtile' + (o.shape === k ? ' on' : ''), onclick: () => { o.shape = k; rr(); } }, h('span', {}, sh.icon), h('small', {}, sh.name)))),
      o.shape === 'faixaSuave' ? h('div', { class: 'grid2' }, [{ key: 'color', label: 'Cor da faixa', type: 'color' }, { key: 'opacity', label: 'Transparência', min: 0, max: 1, step: 0.01 }].map((c) => ctrlFor(c, o)))
        : h('div', { class: 'grid2' }, [...SHAPE_GROUPS[0][1].filter((c) => c.key !== 'shape' && (c.key !== 'ring' || o.shape === 'anel') && (c.key !== 'radius' || ['quadrado', 'retangulo'].includes(o.shape))), { key: 'size', label: 'Tamanho', min: 0.05, max: 6, step: 0.01, unit: '×' }, { key: 'rot', label: 'Girar (graus)', min: -180, max: 180, step: 1 }].map((c) => ctrlFor(c, o)))));
  }
  if (o.shape !== 'faixaSuave') {
    out.push(h('section', { class: 'ced-sec ced-vstyle' }, h('h4', {}, 'Estilo (o mesmo do editor de vídeo)'), ...styleSection(o, rr)));
    if (o.type === 'texto') out.push(groupBox('▭ ' + BOX_GROUP[0], BOX_GROUP[1], o, o.box > 0.01));
    out.push(h('div', { class: 'grid2' }, ctrlFor({ key: 'blend', label: 'Mistura com o fundo', type: 'select', options: BLENDS }, o)));
  }
  return out;
}
/** Imagens "dentro das letras" das peças da capa (Estilo › Imagem dentro) precisam estar carregadas para desenhar. */
async function capaLoadFills(items) {
  await pics.loadPics(items);
  for (const o of items) {
    if (!o.fillImg || OVERLAY_IMAGES.get(o.fillImg)) continue;
    const it = await getMedia(o.fillImg).catch(() => null);
    if (it?.blob) try { OVERLAY_IMAGES.set(o.fillImg, await createImageBitmap(it.blob)); } catch { /* imagem quebrada: desenha sem ela */ }
  }
}
/** Cartão do editor. No Vídeo › Canal (Exportar) abre a capa escolhida lá; na aba Imagem, a arte escolhida nela. */
function canalCapasCard(where = 'capaTab') {
  const c = canalState();
  const kind = c.capa?.[c[where]] || c[where] === 'canal' ? c[where] : 'video', inTab = where === 'imgTab';
  const pub = (state.pub ||= {});
  const bindText = capaBind(c);
  const doc = capaDoc(c, kind, pub, bindText), art = isArt(doc);
  let pT;
  const persist = () => { clearTimeout(pT); pT = setTimeout(() => { save(); navSoon(); }, 250); };
  const again = () => { save(); inTab ? renderImage() : renderExport(); };
  const open = (k) => { if (art) doc.at = Date.now(); if (inTab || (c.capa?.[k] && isArt(c.capa[k]))) { c.imgTab = k; if (c.capa?.[k]?.W) c.capa[k].at = Date.now(); save(); inTab ? renderImage() : showTab('imagem'); } else { c.capaTab = k; again(); } };
  capaEd = capaEditor({
    ui: { h, slider, color, toggle }, doc, c, pub, bindText,
    getBase: capaBase,
    storeImage: async (f) => { const id = 'm' + Date.now() + Math.random().toString(36).slice(2, 5) + '_capa'; await db.set('media', id, { name: f.name || 'imagem-colada.png', type: f.type || 'image/png', blob: f, added: Date.now() }); return id; },
    listImages: async () => (await db.all('media')).filter(([id, m]) => m?.blob && !/_(capafinal|edit)$/.test(id) && /^image\//.test(m.type || m.blob.type || '')).sort((a, b) => (b[1].added || 0) - (a[1].added || 0)).slice(0, 12).map(([id, m]) => ({ id, name: m.name, blob: m.blob })),
    listSaved: async (k) => (await db.all('media')).filter(([id, m]) => /_capafinal$/.test(id) && m?.blob && m.capa === k).sort((a, b) => (b[1].added || 0) - (a[1].added || 0)).slice(0, 8).map(([id, m]) => ({ id, name: m.name, blob: m.blob })),
    redownload: (m) => { download(m.blob, m.name); toast(`Baixado de novo: ${m.name}`); },
    persist, setKind: open,
    newArt: (name, W, H, bg) => { open(newArt(c, { name, W, H, bg }).kind); },
    copyArt: (d, name, W, H) => { const n = newArt(c, { name, W, H }), src = JSON.parse(JSON.stringify(d)), z = capaDims(d); Object.assign(n, src, { kind: n.kind, name, W: z.W, H: z.H, at: Date.now() }); for (const it of n.items) if (it.bind) { it.text = String(it.text || '').trim() || bindText(it.bind); it.bind = null; } resizeArt(n, W, H); open(n.kind); toast(`Cópia em ${W}×${H} pronta. A original continua guardada.`); },
    dupArt: (d) => { const n = newArt(c, { name: d.name + ' (cópia)', W: d.W, H: d.H }); Object.assign(n, JSON.parse(JSON.stringify(d)), { kind: n.kind, name: d.name + ' (cópia)', at: Date.now() }); save(); },
    delArt: (d) => { delete c.capa[d.kind]; const cur = c[where] === d.kind; if (cur) delete c[where]; save(); if (cur) again(); toastAct(`"${d.name}" apagada.`, 'Desfazer', () => { c.capa[d.kind] = d; if (cur) c[where] = d.kind; save(); if (cur) again(); }); },
    newEdit: pics.newEdit,
    segmenter: () => import('./video/ai-tools.js').then((m) => (capaMask = m.personMask, m.loadSegmenter())), personMask: (seg, cv) => capaMask(seg, cv),
    toVideo: async (d, base, how) => {
      await capaLoadFills(d.items); const b = await artBlob(renderCapa(h('canvas'), d, base, bindText), { fmt: 'png', toast }); if (!b) { toast('Não consegui gerar a imagem.'); return; }
      const id = 'm' + Date.now() + '_arte', name = (d.name || 'Capa') + '.png'; await db.set('media', id, { name, type: 'image/png', blob: b, added: Date.now() });
      if (how === 'camada') { await addOverlayImage(id, name, false); await loadOverlays(); } else { if (isMont()) await montUI.swapMedia(selBgClip(), id); else setBgMedia(id); await loadBg(); vid.sel = null; }
      vchanged(); showTab('video'); toast(how === 'camada' ? 'Imagem posta por cima do vídeo.' : isMont() ? 'Imagem posta na cena escolhida.' : 'Imagem posta como fundo do vídeo.');
    },
    save: async (d, base) => {
      await capaLoadFills(d.items);
      const z = capaDims(d), sc = d.scale || 1, size = `${Math.round(z.W * sc)}x${Math.round(z.H * sc)}`;
      const cv = renderCapa(h('canvas'), d, base, bindText, sc);
      if (d.bg.src === 'nada' && ['jpg', 'pdf'].includes(d.fmt)) toast('JPG e PDF não guardam transparência: o fundo saiu branco. Use PNG para sair transparente.', 6000);
      const b = await artBlob(cv, { fmt: d.fmt, q: d.q ?? 0.94, maxMB: art || sc > 1 ? 0 : kind === 'video' ? 2 : 6, toast });
      if (!b) { toast('Não consegui gerar o arquivo.'); return; }
      const t = d.items.find((x) => x.type === 'texto' && !x.hidden), ext = { 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' }[b.type] || '.jpg';
      const nm = (art ? safeName(d.name) + '-' : kind === 'video' ? safeName((t && CAPA_TEXT(t, bindText)) || CN.chapterTitle(c)) + '-capa-' : safeName(CN.CANAL.name) + '-capa-do-canal-') + size + ext;
      download(b, nm);
      // guarda uma cópia no app (as 8 últimas de cada tipo) para baixar de novo depois
      if (ext !== '.pdf') try {
        await db.set('media', 'm' + Date.now() + '_capafinal', { name: nm, type: b.type, blob: b, added: Date.now(), capa: kind });
        const old = (await db.all('media')).filter(([id, m]) => /_capafinal$/.test(id) && m?.capa === kind).sort((x, y) => (y[1].added || 0) - (x[1].added || 0)).slice(8);
        for (const [id] of old) await db.del?.('media', id);
      } catch { /* sem espaço: o arquivo já foi baixado */ }
      toast(art ? `✓ Imagem baixada: ${nm}. Está na pasta Downloads do aparelho.` : `✓ Capa baixada: ${nm}. Está na pasta Downloads do aparelho (e fica também em ✨ Modelos › Capas que você já baixou).`, 7000);
    },
    toast, toastAct, fontsReady: Promise.all([CN.loadCanalFonts(), loadFonts()]), fontCss,
    videoTexts: () => state.scene.layers.filter((l) => l.type === 'texto' && String(l.text || '').trim()),
    itemPanel: capaItemPanel, loadFills: capaLoadFills,
  });
  const card = h('section', { class: 'card capas ced-card' + (inTab ? ' ced-full' : ''), id: inTab ? 'imgEditor' : 'canalCapas' }, capaEd.root);
  // no computador, a capa abre encaixada na tela (barra de cima, prévia, texto e painel sem rolar)
  if (innerWidth >= 1000 && !inTab) setTimeout(() => { const r = card.getBoundingClientRect(); if (r.top > 140 && card.isConnected) scrollBy({ top: r.top - 122 }); }, 60);
  if (!pics.cleaned) { pics.cleaned = true; setTimeout(() => pics.clean([state, hist.past]).catch(() => {}), 8000); }
  return card;
}
let capaMask = null;
/** Aba Imagem (v2.0): o mesmo editor da capa, para criar qualquer imagem. Sem nada aberto, mostra o que dá para criar. */
function renderImage(start = false) {
  const root = $('#tab-imagem'), c = canalState();
  if (!start && c.imgTab && (c.imgTab === 'video' || c.imgTab === 'canal' || c.capa?.[c.imgTab])) { root.replaceChildren(canalCapasCard('imgTab')); return; }
  const go = (k) => { c.imgTab = k; save(); renderImage(); }, mine = Object.values(c.capa || {}).filter((d) => d?.W).length;
  const tile = (t, d, k) => h('button', { type: 'button', class: 'ced-go', 'data-go': k, onclick: () => go(k) }, h('b', {}, t), h('small', {}, d));
  root.replaceChildren(h('section', { class: 'card ced-start' }, h('h3', {}, 'O que você quer criar?'),
    h('p', { class: 'hint' }, 'Escolha um tamanho para começar uma arte nova. Fotos, textos, formas, pincéis e modelos ficam na tela seguinte, e dá para mudar o tamanho depois.'),
    h('div', { class: 'ced-gos' }, tile('Capa do vídeo', 'Miniatura do YouTube, 1280×720', 'video'), tile('Capa do canal', 'Faixa do YouTube, 2560×1440', 'canal'),
      mine ? h('button', { type: 'button', class: 'ced-go', onclick: () => { go(Object.values(c.capa).filter((d) => d?.W).sort((a, b) => (b.at || 0) - (a.at || 0))[0].kind); capaEd.openArts(); } }, h('b', {}, `Suas artes (${mine})`), h('small', {}, 'Abrir uma arte deste projeto')) : null,
      h('button', { type: 'button', class: 'ced-go', onclick: () => { const f = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const x = f.files[0]; f.remove(); if (x) editPhoto(x); } }); document.body.append(f); f.click(); } }, h('b', {}, 'Editar uma foto'), h('small', {}, 'Abre no tamanho da própria foto'))),
    sizePicker(h, (name, W, H, bg) => go(newArt(c, { name, W, H, bg }).kind), {})));
}
/** Abre uma foto do aparelho para editar, com a arte do tamanho dela. */
async function editPhoto(f) {
  try {
    const id = 'm' + Date.now() + '_capa'; await db.set('media', id, { name: f.name, type: f.type || 'image/png', blob: f, added: Date.now() });
    const im = await pics.pic(id); if (!im) throw new Error('formato não reconhecido');
    const a = newArt(canalState(), { name: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40), W: im.width, H: im.height, bg: { src: 'arquivo', mediaId: id } }); if (/png|webp|svg/.test(f.type)) a.fmt = 'png';
    canalState().imgTab = a.kind; save(); showTab('imagem');
  } catch (e) { toast('Não consegui abrir a foto: ' + (e.message || e)); }
}
const CAPA_TEXT = (t, bindText) => (String(t.text || '').trim() || (t.bind ? bindText(t.bind) : '')).split('\n')[0];
// mudou o título/função no cartão 🐇 Canal: a capa acompanha (textos ligados ao canal)
canalThumbHook = () => { if (capaEd?.root.isConnected) capaEd.refresh(); };

// v1.94: o cartão do canal mostra uma etapa de cada vez (1 a 7), com "Próxima" no fim — nada fica escondido para sempre:
// todas as etapas continuam no mesmo cartão e a etapa escolhida fica guardada neste aparelho.
function canalSteps(sec) {
  const kids = [...sec.children], groups = [];
  let cur = null;
  for (const el of kids) {
    if (el.matches?.('span.wgroup')) { cur = { title: el.textContent, els: [el] }; groups.push(cur); }
    else if (cur) cur.els.push(el);
  }
  if (groups.length < 2) return sec;
  const ui = expUi();
  const i0 = Math.max(0, Math.min(groups.length - 1, ui.canalStep | 0));
  const nav = h('div', { class: 'chips canalsteps' }, groups.map((g, i) => h('button', { type: 'button', class: 'chip' + (i === i0 ? ' on' : ''), 'aria-pressed': String(i === i0), title: g.title, onclick: () => { ui.canalStep = i; expUiSave(); } }, g.title.replace(/\s*\(.*$/, '').replace(/^(\d+)\.\s*/, '$1 · '))));
  groups[0].els[0].before(nav);
  groups.forEach((g, i) => { if (i !== i0) for (const el of g.els) el.classList.add('stephide'); });
  const last = groups[i0].els[groups[i0].els.length - 1];
  last.after(h('div', { class: 'row stepnav' },
    i0 > 0 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { ui.canalStep = i0 - 1; expUiSave(); } }, '← Anterior') : null,
    i0 < groups.length - 1 ? h('button', { class: 'btn', type: 'button', onclick: () => { ui.canalStep = i0 + 1; expUiSave(); } }, 'Próxima: ' + groups[i0 + 1].title.replace(/^\d+\.\s*/, '').replace(/\s*\(.*$/, '') + ' →') : null));
  return sec;
}

// Painel 🐇 Canal na aba Vídeo: abertura, final e movimentos sutis (cada um separado, com padrões calmos)
const CANAL_MOVES = [
  ['neblina', 'fx', 'Névoa passando', { amount: 0.35, speed: 0.4, color: '#e7e5e2' }],
  ['nuvens', 'fx', 'Nuvens bem lentas', { amount: 0.35, speed: 0.3, color: '#f3ebdd' }],
  ['aguaSuperficie', 'layer', 'Água tremulando', { intensity: 0.45, waves: 0.3, shine: 0.3, caust: 0.2, speed: 0.5, opacity: 0.8 }],
  ['neve', 'fx', 'Neve caindo', { amount: 0.45, speed: 0.5, count: 90, wind: 0.1 }],
  ['chuvaFx', 'fx', 'Chuva caindo', { amount: 0.35, speed: 0.8, count: 120, wind: 0.1 }],
  ['lanternas', 'fx', 'Lanternas e chamas piscando', {}],
  ['estrelas', 'fx', 'Estrelas cintilando', { amount: 0.4, count: 30, color: '#f3ebdd' }],
  ['fumaca', 'fx', 'Fumaça subindo', { amount: 0.35, speed: 0.4, color: '#e7e5e2' }],
  ['poeira', 'fx', 'Poeira no ar', { amount: 0.3, speed: 0.4, count: 40, color: '#f3ebdd' }],
  ['calor', 'fx', 'Ar tremendo', { amount: 0.15, speed: 0.4 }],
  ['respirarLuz', 'fx', 'Luz respirando', { amount: 0.18, speed: 0.3 }],
  ['papel', 'fx', 'Papel de aquarela', {}],
];
function canalMoveOn(k, kind) { return kind === 'fx' ? state.scene.fx.some((f) => f.type === k) : state.scene.layers.some((l) => l.type === k); }
function canalMoveToggle(k, kind, name, o) {
  const sc = state.scene;
  if (kind === 'fx' && !VFX_TYPES[k]) return toast('Efeito indisponível');
  if (canalMoveOn(k, kind)) {
    const oldF = sc.fx.slice(), oldL = sc.layers.slice();
    if (kind === 'fx') sc.fx = sc.fx.filter((f) => f.type !== k); else sc.layers = sc.layers.filter((l) => l.type !== k);
    if (vid.sel && !sc.fx.some((x) => x.id === vid.sel.id) && !sc.layers.some((x) => x.id === vid.sel.id)) vid.sel = null;
    syncOrder(); vchanged(); renderVideo();
    toastAct(`${name}: tirado.`, 'Desfazer', () => { sc.fx = oldF; sc.layers = oldL; syncOrder(); vchanged(); renderVideo(); });
    return;
  }
  const n = kind === 'fx' ? newVfx(k) : newLayer(k);
  Object.assign(n, JSON.parse(JSON.stringify(o)));
  if ('react' in n) n.react = 0;
  if (kind === 'fx') sc.fx.push(n); else sc.layers.push(n);
  syncOrder(); vchanged(); renderVideo(); demoPreview(name, n);
  toastAct(`${name}: aplicado com movimento calmo. Toque de novo para tirar.`, 'Ajustar', () => { vid.sel = { k: kind === 'fx' ? 'fx' : 'layer', id: n.id }; vid.panel = true; renderVideo(); });
}
function canalPanel() {
  const sc = state.scene, c = canalState();
  const b = (sc.canal ||= CN.bookendDefaults());
  const d0 = CN.bookendDefaults();
  b.intro = { ...d0.intro, ...(b.intro || {}) }; b.outro = { ...d0.outro, ...(b.outro || {}) };
  const ch = (re = false) => { vchanged(); pvDirty(); if (re) renderVideo(); };
  const L = previewLen() || 30;
  const bgm = sc.bg || {};
  const slowZoom = bgm.motion === 'zoomVV' && (bgm.mAmt ?? 1) <= 0.2;
  const issues = CN.videoIssues(state, { VFX_TYPES, LAYER_TYPES, MOTIONS });
  CN.loadCanalFonts().then(() => pvDirty());
  return h('section', { class: 'card canal' },
    h('h3', {}, '🐇 Canal · The Rabbit Hole Radio'),
    h('p', { class: 'hint' }, 'Pintura parada com movimento sutil e em loop, câmera fixa e o coelho parado. A abertura e o final só aparecem no começo e no fim do arquivo exportado (não a cada repetição do loop).'),
    (state.aspect || '16:9') !== '16:9' || !['1080p', '4K'].includes(exp.res)
      ? h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { state.aspect = '16:9'; if (!['1080p', '4K'].includes(exp.res)) { exp.res = '1080p'; state.exp = { ...(state.exp || {}), ...exp }; } save(); setPreviewAspect(); renderVideo(); toast('Formato do canal: 16:9 em 1080p'); } }, '📐 Usar o formato do canal (16:9, 1080p)'), h('span', { class: 'hint' }, 'O canal usa 1920×1080 ou 3840×2160.'))
      : h('p', { class: 'hint canalok' }, `✓ Formato do canal: 16:9 em ${exp.res}.`),
    // abertura
    h('span', { class: 'wgroup' }, 'Abertura (opcional)'),
    toggle('Título do capítulo no começo do vídeo', !!b.intro.on, (v) => { b.intro.on = v; if (v && !String(b.intro.text || '').trim()) b.intro.text = CN.placeOf(c.place) ? CN.chapterTitle(c) : 'Echoes of …'; ch(true); if (v) { vid.scrub = 1; demoPreview('Abertura', { t0: 0, t1: b.intro.dur }); } }),
    b.intro.on ? h('div', {},
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Texto'), h('input', { type: 'text', value: b.intro.text || '', oninput: (e) => { b.intro.text = e.target.value; ch(); } })),
      CN.placeOf(c.place) && b.intro.text !== CN.chapterTitle(c) ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => { b.intro.text = CN.chapterTitle(c); ch(true); } }, `Usar "${CN.chapterTitle(c)}"`) : null,
      h('div', { class: 'grid2' },
        slider('Duração', b.intro.dur, 4, 10, 0.5, (v) => { b.intro.dur = v; ch(); }, (v) => String(v).replace('.', ',') + ' s'),
        slider('Fade (entrada e saída)', b.intro.fade, 0.4, 3, 0.1, (v) => { b.intro.fade = v; ch(); }, (v) => v.toFixed(1).replace('.', ',') + ' s'),
        select('Cor', [{ v: 'nanquim', t: 'Nanquim #4A3C31 (fundo claro)' }, { v: 'papel', t: 'Papel #F3EBDD (fundo escuro)' }, { v: 'cor', t: 'Outra cor' }], b.intro.ink, (v) => { b.intro.ink = v; ch(true); }),
        b.intro.ink === 'cor' ? color('Cor do título', b.intro.color || CN.CORES.nanquim, (v) => { b.intro.color = v; ch(); }) : null,
        slider('Tamanho', b.intro.size, 0.6, 1.6, 0.01, (v) => { b.intro.size = v; ch(); }),
        slider('Distância da esquerda', b.intro.x, 0.02, 0.5, 0.005, (v) => { b.intro.x = v; ch(); }),
        slider('Distância do alto', b.intro.y, 0.02, 0.5, 0.005, (v) => { b.intro.y = v; ch(); })),
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Linha pequena embaixo (opcional, em Karla)'), h('input', { type: 'text', value: b.intro.sub || '', placeholder: `ex.: Chapter ${c.chapter}`, oninput: (e) => { b.intro.sub = e.target.value; ch(); } })),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { vid.scrub = 0; demoPreview('Abertura', { t0: 0, t1: b.intro.dur }); pvDirty(); } }, '▶ Ver a abertura na prévia')) : null,
    // final
    h('span', { class: 'wgroup' }, 'Final'),
    toggle('Fade lento no fim do vídeo', !!b.outro.on, (v) => { b.outro.on = v; ch(true); }),
    b.outro.on ? h('div', {},
      chips([{ v: 'papel', t: 'Para a cor Papel #F3EBDD' }, { v: 'cor', t: 'Para outra cor' }, { v: 'cena', t: 'Fica na própria cena (só o som some)' }], b.outro.to, (v) => { b.outro.to = v; ch(true); }, 'small'),
      b.outro.to === 'cor' ? color('Cor do final', b.outro.color || CN.CORES.papel, (v) => { b.outro.color = v; ch(); }) : null,
      b.outro.to !== 'cena' ? slider('Duração do fade', b.outro.dur, 2, 30, 0.5, (v) => { b.outro.dur = v; ch(); }, (v) => String(v).replace('.', ',') + ' s') : null,
      h('p', { class: 'hint' }, `O som some junto se você escolher a entrada/saída suave em Exportar → Duração (agora: ${exp.fadeOut ? `saída de ${exp.fadeOut} s` : 'sem fade no som'}).`),
      b.outro.to !== 'cena' ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { vid.scrub = Math.max(0, L - b.outro.dur - 1); demoPreview('Final', { t0: Math.max(0, L - b.outro.dur - 1), t1: L }); pvDirty(); } }, '▶ Ver o final na prévia') : null) : null,
    // movimento sutil
    h('span', { class: 'wgroup' }, 'Movimento sutil em loop (toque para pôr ou tirar; cada um é separado)'),
    h('div', { class: 'vfxgrid' }, CANAL_MOVES.filter(([k, kind]) => (kind === 'fx' ? VFX_TYPES[k] : LAYER_TYPES[k])).map(([k, kind, name, o]) => {
      const on = canalMoveOn(k, kind), ic = kind === 'fx' ? VFX_TYPES[k].icon : LAYER_TYPES[k].icon || '🌊';
      return h('button', { type: 'button', class: 'vfxtile' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => canalMoveToggle(k, kind, name, o) }, h('span', {}, ic), h('small', {}, name));
    }),
    h('button', { type: 'button', class: 'vfxtile' + (slowZoom ? ' on' : ''), 'aria-pressed': String(slowZoom), onclick: () => {
      const bg = editBg();
      if (slowZoom) { bg.motion = 'nenhum'; } else { bg.motion = 'zoomVV'; bg.mAmt = 0.08; bg.mSpeed = 0.25; bg.hand = 0; bg.pulse = 0; }
      vchanged(); renderVideo(); if (!slowZoom) toast('Zoom bem lento, vai e volta (fecha o loop sem emenda). Ajuste em Movimento.');
    } }, h('span', {}, '🔭'), h('small', {}, 'Zoom bem lento (vai e volta)'))),
    h('p', { class: 'hint' }, 'Os movimentos entram calmos e sem reagir à música. Para mudar onde ficam (ex.: as lanternas), toque em "Ajustar" no aviso. O coelho fica parado: não ponha movimento nele.'),
    h('span', { class: 'wgroup' }, 'Conferir pelo guia do canal'),
    canalIssuesBox(issues.map((x) => x[1])));
}

// ------------------------------------------------------------------ fila de exportação
let queue = [], queueRunning = false;
db.get('kv', 'queue').then((q) => { queue = Array.isArray(q) ? q : []; }).catch(() => {});
const saveQueue = () => db.set('kv', 'queue', queue).catch(console.warn);

function queueCard() {
  const list = h('div', { class: 'qlist' }, queue.map((it, i) => h('div', { class: 'qrow' },
    h('span', {}, (it.kind === 'mp4' ? '🎬 ' : '🎵 ') + it.name),
    h('small', { class: 'hint' }, it.status || 'na fila'),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Remover da fila', onclick: () => { queue.splice(i, 1); saveQueue(); renderExport(); } }, '✕'))));
  const add = (kind) => {
    const name = ($('#vidName')?.value || state.presetName || 'brisa-lab').trim();
    queue.push({ id: newId(), kind, name, proj: curProj, state: JSON.parse(JSON.stringify(state)), exp: { ...exp, direct: false }, status: 'na fila' });
    saveQueue(); toast('Adicionado à fila: ' + name); renderExport();
  };
  return card('Fila de exportação',
    h('p', { class: 'hint' }, 'Guarde vários projetos como estão agora e exporte todos em sequência (deixe o computador ligado). Cada item baixa sozinho ao terminar.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => add('mp4') }, '＋ MP4 na fila'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => add('wav') }, '＋ Música na fila')),
    queue.length ? list : h('p', { class: 'hint' }, 'A fila está vazia.'),
    queue.length ? h('button', { class: 'btn primary', type: 'button', disabled: queueRunning, onclick: runQueue }, queueRunning ? 'Exportando a fila…' : `▶ Exportar ${queue.length} ${queue.length > 1 ? 'itens' : 'item'}`) : null);
}

async function runQueue() {
  if (queueRunning || exporting) return;
  queueRunning = true;
  const origExp = { ...exp };
  beginSwap();
  const prog = $('#tab-exportar .progress');
  try {
    for (const it of queue.filter((x) => x.status !== 'pronto ✓')) {
      it.status = 'exportando…'; saveQueue(); renderExportList();
      swapped.proj = it.proj || null;
      state = migrate(JSON.parse(JSON.stringify(it.state))); Object.assign(exp, it.exp, { direct: false });
      if (!it.exp.afmt) exp.afmt = 'wav'; // itens antigos da fila eram WAV
      state.exp = { ...(state.exp || {}), ...exp }; // abrir a tela Exportar relê daqui
      await loadBg();
      const p = exportPlan();
      curQueueId = it.id;
      const ok = it.kind === 'mp4' ? await doMp4(p.repeats, p.K, prog, it.name) : await doWav(p.repeats, p.K, prog, it.name);
      curQueueId = null;
      it.status = ok ? 'pronto ✓' : 'erro'; saveQueue(); renderExportList();
    }
  } finally {
    curQueueId = null;
    Object.assign(exp, origExp); endSwap();
    queueRunning = false;
    await loadBg(); renderAll();
    if (currentTab !== 'exportar') renderExport();
  }
}
function renderExportList() { const q = $('#tab-exportar .qlist'); if (!q) return; q.querySelectorAll('.qrow small').forEach((el, i) => { el.textContent = queue[i]?.status || ''; }); }


// ------------------------------------------------------------------ PROJETOS (vários, com nome)
// Cada projeto guarda o estado inteiro (sons, música, linha do tempo, vídeo) em kv 'proj:<id>'.
// O projeto aberto é salvo sozinho a cada mudança.
let projIndex = [], curProj = null, projT = null, lastJson = { id: null, j: '' };
const projKey = (id) => 'proj:' + id;
const curMeta = () => projIndex.find((p) => p.id === curProj) || null;
function projStats(s) { const tl = s?.timeline; return { dur: tl ? totalLen(tl) : 0, clips: tl?.clips?.length || 0, loop: s ? Math.round(engine.loopSamples(s) / SR * 100) / 100 : 0, sons: s ? Object.values(s.stems || {}).filter((x) => x.on && x.vol > 0).length : 0, mus: !!s?.music?.on }; }
async function saveIndex() { if (storeBad) return; await db.set('kv', 'projIndex', projIndex); await db.set('kv', 'curProj', curProj); schedulePush(); }
async function flushProject() {
  clearTimeout(projT); projT = null;
  const p = curMeta(); if (!p || storeBad) return;
  const st = projState(), j = JSON.stringify(st);
  if (lastJson.id === p.id && lastJson.j === j) return; // nada mudou: não marca como editado (evita "editar" só por abrir)
  const mark = lastJson = { id: p.id, j };
  const stats = projStats(st);
  try {
    await db.set('kv', projKey(p.id), JSON.parse(j));
    Object.assign(p, { updated: Date.now() }, stats);
    await saveIndex();
  } catch (e) { if (lastJson === mark) lastJson = { id: null, j: '' }; throw e; } // não gravou: tenta de novo na próxima
  schedulePush();
}
function saveProject() { clearTimeout(projT); projT = setTimeout(() => flushProject().catch(saveFailed), 700); }
function updProjBtn() { const n = $('#projName'); if (n) n.textContent = curMeta()?.name || 'Projeto'; document.title = (curMeta()?.name ? curMeta().name + ' · ' : '') + 'Brisa Lab Studio'; }
/** Lê do disco com novas tentativas (o banco pode estar ocupado logo ao abrir). */
async function readKv(key) {
  for (let k = 0; ; k++) {
    try { return await db.get('kv', key); } catch (e) { if (k >= 2) throw e; await new Promise((ok) => setTimeout(ok, 300)); }
  }
}
async function loadProjects(hasState = true) {
  try {
    projIndex = (await readKv('projIndex')) || [];
    curProj = await readKv('curProj');
    if (!projIndex.length) { // lista perdida, mas os projetos ainda estão no aparelho: monta a lista de novo
      const keys = (await db.keys('kv')).filter((k) => String(k).startsWith('proj:'));
      const sent = (await db.get('kv', 'syncMeta').catch(() => null))?.pushed || {}; // data do último envio: uma versão mais nova na conta continua ganhando
      for (const k of keys) {
        const st = await db.get('kv', k); if (!st) continue;
        projIndex.push({ id: k.slice(5), name: uniqueName(st.presetName || 'Projeto recuperado'), created: Date.now(), updated: sent[k.slice(5)] + 1 || Date.now(), touched: 1, ...projStats(migrate(st)) });
      }
      if (projIndex.length) await saveIndex();
    }
  } catch (e) {
    storeBad = true; console.error(e);
    projIndex = [{ id: newId(), name: 'Meu projeto', created: Date.now(), updated: Date.now() }]; curProj = projIndex[0].id;
    toast('⚠️ Não consegui ler os projetos guardados neste aparelho. Nada foi apagado. Feche outras abas do Brisa Lab e recarregue; o que você criar agora não será salvo.', 15000);
    updProjBtn(); return;
  }
  if (!projIndex.length) {
    const p = { id: newId(), name: 'Meu projeto', created: Date.now(), updated: Date.now(), ...projStats(state) };
    projIndex.push(p); curProj = p.id;
    await db.set('kv', projKey(p.id), JSON.parse(JSON.stringify(state)));
    await saveIndex();
  } else {
    const known = !!curMeta();
    if (!known) curProj = [...projIndex].sort((a, b) => b.updated - a.updated)[0].id;
    const saved = await db.get('kv', projKey(curProj)).catch(() => null);
    // sem projeto aberto conhecido, o que está na memória pode ser de outro: abre o guardado
    if ((!known || !hasState) && saved) { state = migrate(JSON.parse(JSON.stringify(saved))); Object.assign(exp, { source: undefined }, state.exp || {}); saveState(); }
    if (!known) await saveIndex();
    lastJson = { id: curProj, j: saved ? JSON.stringify(migrate(JSON.parse(JSON.stringify(saved)))) : '' }; // se fechou antes de gravar o projeto, grava agora
  }
  updProjBtn();
}
function uniqueName(base) {
  const names = new Set(projIndex.map((p) => p.name));
  if (!names.has(base)) return base;
  for (let i = 2; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
}
async function switchTo(id, newState) {
  needIdle();
  await flushProject();
  if (timeline.playing) tlStop();
  engine.stop();
  const data = newState || (await db.get('kv', projKey(id)));
  if (!data) { toast('Não encontrei esse projeto.'); return; }
  state = migrate(JSON.parse(JSON.stringify(data)));
  curProj = id;
  lastJson = { id, j: newState ? '' : JSON.stringify(state) };
  selClipId = null; selTrackId = null; playhead = 0; composeLast = null; previewAn = null;
  vid.asel = null;
  Object.assign(exp, { source: undefined }, state.exp || {});
  linkLoad(); refreshProjClips();
  hist.past = []; hist.future = []; hist.last = JSON.stringify(state); updUndo();
  await saveState();
  await flushProject().catch(saveFailed);
  await loadBg();
  renderAll(); updatePlayer(); updProjBtn();
  if (currentTab === 'video') { renderVideo(); schedulePreviewAnalysis(50); }
}
/** Projeto novo de verdade: sons, música, Editor e vídeo vazios, tudo ligado. */
function emptyProject() {
  const s = migrate(null);
  for (const st of Object.values(s.stems)) st.on = false;
  s.music = { ...s.music, on: false };
  s.presetName = null; s.link = true; s.timeline = emptyTimeline();
  return s;
}
async function newProject(name, fromState = null) {
  needIdle();
  await flushProject();
  const p = { id: newId(), name: uniqueName(name || 'Novo projeto'), created: Date.now(), updated: Date.now() };
  const s = fromState ? JSON.parse(JSON.stringify(fromState)) : emptyProject();
  Object.assign(p, projStats(s));
  projIndex.push(p);
  await db.set('kv', projKey(p.id), s);
  await switchTo(p.id, s);
  return p;
}
async function deleteProject(id, fromSync = false) {
  if (id === curProj) { if (fromSync) await exportIdle(); else needIdle(); }
  projIndex = projIndex.filter((p) => p.id !== id);
  await db.del('kv', projKey(id));
  if (!fromSync) markDeleted(id);
  if (id === curProj) {
    curProj = null;
    if (projIndex.length) await switchTo([...projIndex].sort((a, b) => b.updated - a.updated)[0].id);
    else await newProject('Novo projeto');
  }
  await saveIndex(); updProjBtn();
}
// ------------------------------------------------------------------ outros projetos como blocos (v1.43)
// Um bloco 'proj' toca o som inteiro de outro projeto salvo: a linha do tempo dele, ou (se estiver vazia)
// os Sons + Música em loop. É gerado na hora a partir do projeto salvo, então mudanças nele aparecem aqui.
const projAudioMem = new Map(); // `${id}|${updated}` -> Promise<[l, r]> (só os últimos)
/** Tamanho do som de um projeto salvo (segundos). */
const projLen = (m) => (m?.clips ? m.dur : m?.loop) || 60;
async function renderProjectAudio(id, stack) {
  const meta = projIndex.find((p) => p.id === id);
  if (!meta) throw new Error('o projeto foi apagado');
  const key = id + '|' + meta.updated;
  if (projAudioMem.has(key)) return projAudioMem.get(key);
  const job = (async () => {
    const raw = id === curProj ? projState() : await db.get('kv', projKey(id));
    if (!raw) throw new Error('não encontrei o projeto salvo');
    const s = migrate(JSON.parse(JSON.stringify(raw)));
    const sub = new Timeline(engine); // instância própria: não mexe no cache da linha do tempo aberta
    const inner = new Set(stack); inner.add(id);
    sub.projAudio = (c) => projAudioFor(c, inner);
    sub.onMissing = (c) => { onMissingAudio(c); setTimeout(() => projAudioMem.delete(key)); }; // não guarda o som incompleto
    let tl = s.timeline;
    if (!tl?.clips?.length) { // projeto só com Sons/Música: um loop deles
      const any = Object.values(s.stems || {}).some((x) => x.on && x.vol > 0) || s.music?.on;
      if (!any) throw new Error('o projeto está vazio');
      const c = newMixClip(s, 't', 0); Object.assign(c, { reps: 1, fadeIn: 0, fadeOut: 0, vol: 1 });
      tl = { tracks: [{ id: 't', name: 'Mix', vol: 1, mute: false }], clips: [c] };
    }
    return sub.mixdown(tl);
  })();
  projAudioMem.set(key, job); job.catch(() => projAudioMem.delete(key));
  while (projAudioMem.size > 3) projAudioMem.delete(projAudioMem.keys().next().value);
  return job;
}
const projWarned = new Set();
async function projAudioFor(c, stack = new Set([swapped ? swapped.proj : curProj])) {
  const warn = (msg) => { if (projWarned.has(c.ref + msg)) return; projWarned.add(c.ref + msg); toast(msg, 6000); };
  if (stack.has(c.ref)) { warn(`"${c.name}" não pode tocar dentro dele mesmo; o bloco fica em silêncio.`); return null; }
  try {
    const d = await renderProjectAudio(c.ref, stack);
    const len = Math.round((d[0].length / SR) * 100) / 100;
    if (stack.size === 1 && Math.abs(len - (c.len || 0)) > 0.05) { // o projeto mudou de tamanho: o bloco acompanha
      setTimeout(() => {
        let n = 0; for (const x of tlState().clips) if (x.kind === 'proj' && x.ref === c.ref && Math.abs((x.len || 0) - len) > 0.05) { x.len = len; n++; }
        if (n) { save(); if (currentTab === 'editor') renderEditor(); if (currentTab === 'video') renderVideo(); }
      }, 0);
    }
    return d;
  } catch (e) { warn(`Não consegui tocar o projeto "${c.name}": ${e.message}. O bloco fica em silêncio.`); return null; }
}
timeline.projAudio = (c) => projAudioFor(c);
/** Blocos de outros projetos acompanham o nome e as mudanças salvas deles. */
function refreshProjClips() {
  for (const c of tlState().clips) {
    if (c.kind !== 'proj') continue;
    const m = projIndex.find((p) => p.id === c.ref); if (!m) continue;
    if (c.name !== m.name) c.name = m.name;
    if (c.upd !== m.updated) { c.upd = m.updated; c.len = projLen(m); }
  }
}
/** Escolher um dos meus projetos salvos (menos o aberto). */
function pickProjects(title, onPick) {
  const others = [...projIndex].filter((p) => p.id !== curProj).sort((a, b) => b.updated - a.updated);
  const where = { v: vid.scrub > 0.05 ? 'cursor' : 'fim' };
  const body = h('div', {},
    h('p', { class: 'hint' }, 'O som inteiro do projeto entra como um bloco numa faixa própria. Se você mudar o projeto depois, o bloco acompanha.'),
    others.length ? h('div', { class: 'projlist pickproj' }, others.map((p) => h('button', { type: 'button', class: 'projopen pickrow', onclick: () => { m.remove(); onPick(p, where.v); } },
      h('b', {}, '📁 ' + p.name),
      h('small', {}, `${fmtTime(projLen(p))} · ${p.clips ? p.clips + ' blocos no Editor' : [p.sons ? p.sons + ' sons' : '', p.mus ? 'música' : ''].filter(Boolean).join(' + ') || 'Sons + Música'} · salvo ${fmtDate(p.updated)}`))))
      : h('p', { class: 'warn' }, 'Você ainda não tem outros projetos salvos. Crie um em 📁 Meus projetos.'),
    others.length ? h('div', {}, h('span', { class: 'lbl' }, 'Onde colocar'), chips([{ v: 'fim', t: '⏭ Depois do último bloco' }, { v: 'cursor', t: '📍 No cursor (linha rosa)' }], where.v, (v) => { where.v = v; m.querySelectorAll('.wherechips .chip').forEach((b, i) => b.classList.toggle('on', ['fim', 'cursor'][i] === v)); }, 'small wherechips')) : null);
  const m = modal(title, body, [{ t: 'Fechar' }]);
  m.classList.add('projects');
}
/** Coloca outro projeto como bloco numa faixa "📁 Projetos" da linha do tempo deste. */
function addProjectClip(meta, where = 'fim', at = null) {
  const tl = tlState();
  let tr = tl.tracks.find((t) => t.projs);
  if (!tr) { tr = { id: newId(), name: '📁 Projetos', vol: 1, mute: false, projs: true }; tl.tracks.push(tr); }
  const lastEnd = tl.clips.filter((c) => c.track === tr.id).reduce((m, c) => Math.max(m, clipEnd(c)), 0);
  let start = at ?? (where === 'cursor' ? (currentTab === 'video' ? previewTime() : playhead) : lastEnd);
  // sem sobrepor outro projeto na mesma faixa: se cair em cima, vai para uma faixa nova
  const len = projLen(meta);
  const c = newProjClip(meta, len, tr.id, Math.max(0, Math.round(start * 10) / 10));
  if (tl.clips.some((x) => x.track === tr.id && x.start < clipEnd(c) - 0.01 && clipEnd(x) > c.start + 0.01)) {
    const t2 = { id: newId(), name: '📁 Projetos ' + (tl.tracks.filter((t) => t.projs).length + 1), vol: 1, mute: false, projs: true };
    tl.tracks.push(t2); c.track = t2.id;
  }
  tl.clips.push(c);
  // o vídeo passa a usar a linha do tempo (é onde o projeto entrou)
  if (exp.source === 'mixer') { exp.source = 'timeline'; state.exp = { ...(state.exp || {}), source: 'timeline' }; }
  previewAn = null;
  save();
  toast(`📁 "${meta.name}" entrou em ${fmtTime(c.start)} (${fmtTime(len)}). O som é gerado na primeira vez que tocar.`, 5000);
  return c;
}

// ------------------------------------------------------------------ sincronização entre aparelhos (Firebase)
// Recebe uma versão mais nova de um projeto vinda de outro aparelho.
async function syncWrite(m, st) {
  if (m.id === curProj) await exportIdle(); // no meio da exportação não dá para trocar o projeto aberto
  m = { ...m, touched: 1 };
  const i = projIndex.findIndex((p) => p.id === m.id);
  if (i >= 0) projIndex[i] = { ...projIndex[i], ...m }; else projIndex.push(m);
  await db.set('kv', projKey(m.id), st);
  if (m.id === curProj) {
    // troca o projeto aberto sem salvar por cima (o salvamento marcaria a hora de agora e reenviaria)
    clearTimeout(saveT); clearTimeout(projT); projT = null;
    if (timeline.playing) tlStop();
    engine.stop();
    state = migrate(JSON.parse(JSON.stringify(st)));
    lastJson = { id: m.id, j: JSON.stringify(state) };
    selClipId = null; selTrackId = null; composeLast = null; previewAn = null;
    Object.assign(exp, { source: undefined }, state.exp || {});
    linkLoad();
    hist.past = []; hist.future = []; hist.last = JSON.stringify(state); updUndo();
    await saveState();
    await loadBg();
    renderAll(); updatePlayer();
    if (currentTab === 'video') { renderVideo(); schedulePreviewAnalysis(50); }
  }
  await db.set('kv', 'projIndex', projIndex);
  updProjBtn(); document.dispatchEvent(new Event('brisa-projects'));
}
// "Meu projeto" vazio criado sozinho num aparelho novo: não vai para a nuvem e some quando chegam os projetos de verdade.
const isPristine = (p) => p && !p.touched && !p.clips && p.name === 'Meu projeto';
async function dropPristine() {
  await exportIdle();
  const p = curMeta();
  if (!isPristine(p) || projIndex.length < 2) return;
  const next = [...projIndex].filter((x) => x.id !== p.id).sort((a, b) => b.updated - a.updated)[0];
  const st = await db.get('kv', projKey(next.id)); if (!st) return;
  clearTimeout(saveT); clearTimeout(projT); projT = null;
  projIndex = projIndex.filter((x) => x.id !== p.id); await db.del('kv', projKey(p.id));
  curProj = next.id;
  await syncWrite(next, st);
  await saveIndex();
}
async function syncRemove(id) {
  if (!projIndex.some((p) => p.id === id)) return;
  await deleteProject(id, true);
  document.dispatchEvent(new Event('brisa-projects'));
}
async function syncSnapshot(id, why) {
  const st = id === curProj ? projState() : await db.get('kv', projKey(id));
  if (!st) return;
  const snaps = ((await db.get('kv', 'snaps').catch(() => null)) || []).slice(0, 4);
  snaps.unshift({ id: newId(), proj: id, name: projIndex.find((p) => p.id === id)?.name || 'Projeto', why, date: Date.now(), state: JSON.parse(JSON.stringify(st)) });
  await db.set('kv', 'snaps', snaps);
}
function startSync() {
  initSync({ db, list: () => projIndex, pristine: isPristine, read: async (id) => { if (id === curProj) { await flushProject(); return projState(); } return db.get('kv', projKey(id)); },
    write: syncWrite, remove: syncRemove, snapshot: syncSnapshot, toast, afterPull: dropPristine }).catch(console.warn);
  sync.listeners.add(updSyncBadge);
}
function updSyncBadge() {
  const b = $('#projBtn'); if (!b) return;
  b.dataset.sync = !sync.on ? '' : sync.status === 'busy' || sync.status === 'starting' ? 'busy' : sync.status === 'error' || sync.status === 'signedout' ? 'err' : sync.user ? 'ok' : '';
  b.title = sync.on && sync.user ? 'Meus projetos (sincronizados com ' + (sync.user.email || 'sua conta') + ')' : 'Meus projetos: abrir, salvar, criar';
}
function syncStatusText() {
  if (!sync.on) return 'Desligada: os projetos ficam só neste aparelho.';
  if (!sync.user) return sync.status === 'starting' ? 'Conectando…' : 'Saiu da conta. Entre de novo para continuar sincronizando.';
  const when = sync.last ? 'última vez ' + fmtDate(sync.last) : 'ainda não sincronizou';
  return ({ busy: 'Sincronizando…', offline: 'Sem internet agora: sincroniza quando voltar.', error: sync.error })[sync.status] || `Ligada com ${sync.user.email || 'sua conta Google'} · ${when}.`;
}
function syncCard() {
  const box = h('div', { class: 'syncbox' });
  const draw = () => {
    if (!box.isConnected && box.dataset.drawn) { sync.listeners.delete(draw); return; }
    box.dataset.drawn = '1';
    box.replaceChildren(
      h('p', { class: 'syncstat ' + (sync.status === 'error' ? 'err' : sync.user ? 'ok' : '') }, h('span', { class: 'dot' }), syncStatusText()),
      sync.on && sync.user
        ? h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', disabled: sync.status === 'busy', onclick: () => syncNow() }, '↻ Sincronizar agora'),
          h('button', { class: 'btn ghost', type: 'button', onclick: () => modal('Desligar a sincronização?', h('p', {}, 'Os projetos continuam neste aparelho e na sua conta, mas param de ir e vir entre os aparelhos.'), [{ t: 'Cancelar' }, { t: 'Desligar', primary: true, fn: () => { signOutSync(); } }]) }, 'Desligar'))
        : h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: async () => { try { await signIn(); toast('Pronto! Seus projetos agora vão e vêm entre os aparelhos.'); } catch (e) { toast(e.message, 9000); } } }, 'Entrar com Google e ligar')),
      sync.on && sync.user ? toggle(`Levar também imagens e áudios importados (até ${MEDIA_MAX / 1048576} MB cada)`, sync.withMedia, (v) => setSyncMedia(v)) : null,
      sync.skipped?.length ? h('p', { class: 'warn' }, 'Ficaram só neste aparelho (grandes demais): ' + sync.skipped.join(', ')) : null);
  };
  sync.listeners.add(draw); draw();
  return card('☁️ Sincronizar celular e computador',
    h('p', { class: 'hint' }, 'Entre com a mesma conta Google no celular e no computador: os projetos vão sozinhos de um para o outro. Tudo continua funcionando sem internet e sincroniza quando a conexão volta. Só você vê os seus projetos.'),
    box);
}

function askName(title, value, ok) {
  const inp = h('input', { type: 'text', class: 'title', value, maxlength: 60, 'aria-label': 'Nome do projeto' });
  const m = modal(title, h('div', {}, inp), [{ t: 'Cancelar' }, { t: 'Salvar', primary: true, fn: () => { const v = inp.value.trim(); if (!v) { toast('Dê um nome ao projeto.'); return false; } ok(v); } }]);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); [...m.querySelectorAll('.btn.primary')].pop()?.click(); } });
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
}
const fmtDate = (t) => { const d = new Date(t), now = new Date(); const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === now.toDateString() ? 'hoje, ' + hm : d.toLocaleDateString('pt-BR') + ', ' + hm; };

async function openProjects() {
  await flushProject().catch(saveFailed);
  document.querySelector('.modal.projects')?.remove();
  const list = h('div', { class: 'projlist' });
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'brisa-lab-studio' || !data.project) throw new Error('este arquivo não é um projeto do Brisa Lab');
      close(); await newProject(data.name || f.name.replace(/\.json$/i, ''), data.project); toast('Projeto aberto: ' + curMeta().name);
    } catch (err) { toast('Não consegui abrir: ' + err.message, 6000); }
  } });
  const draw = () => {
    list.innerHTML = '';
    for (const p of [...projIndex].sort((a, b) => b.updated - a.updated)) {
      const cur = p.id === curProj;
      list.append(h('div', { class: 'projrow' + (cur ? ' cur' : '') },
        h('button', { type: 'button', class: 'projopen', title: cur ? 'Projeto aberto' : 'Abrir este projeto', onclick: async () => { if (cur) { close(); return; } close(); await switchTo(p.id); toast('Projeto aberto: ' + p.name); } },
          h('b', {}, (cur ? '● ' : '') + p.name),
          h('small', {}, `${cur ? 'aberto agora · ' : ''}salvo ${fmtDate(p.updated)}${p.clips ? ` · ${p.clips} blocos, ${fmtTime(p.dur)}` : ' · linha do tempo vazia'}`)),
        h('div', { class: 'projacts' },
          h('button', { type: 'button', class: 'icon-btn', title: 'Renomear', 'aria-label': 'Renomear ' + p.name, onclick: () => askName('Renomear projeto', p.name, async (v) => { p.name = v; p.updated = Date.now(); await saveIndex(); schedulePush(1000); updProjBtn(); draw(); }) }, '✏️'),
          h('button', { type: 'button', class: 'icon-btn', title: 'Duplicar (fazer uma cópia)', 'aria-label': 'Duplicar ' + p.name, onclick: async () => {
            const s = cur ? projState() : await db.get('kv', projKey(p.id));
            const c = { id: newId(), name: uniqueName(p.name + ' (cópia)'), created: Date.now(), updated: Date.now(), ...projStats(s) };
            projIndex.push(c); await db.set('kv', projKey(c.id), JSON.parse(JSON.stringify(s))); await saveIndex(); draw(); toast('Cópia criada: ' + c.name);
          } }, '⧉'),
          h('button', { type: 'button', class: 'icon-btn', title: 'Baixar como arquivo', 'aria-label': 'Baixar ' + p.name, onclick: async () => {
            const s = cur ? projState() : await db.get('kv', projKey(p.id));
            download(new Blob([JSON.stringify({ app: 'brisa-lab-studio', v: 1, name: p.name, date: new Date().toISOString(), project: s })], { type: 'application/json' }), safeName(p.name) + '.brisa.json');
          } }, '⬇'),
          h('button', { type: 'button', class: 'icon-btn danger', title: 'Apagar', 'aria-label': 'Apagar ' + p.name, onclick: () => modal('Apagar projeto?', h('p', {}, `"${p.name}" será apagado deste aparelho e não dá para desfazer. Os seus áudios e imagens importados continuam guardados.`),
            [{ t: 'Cancelar' }, { t: 'Apagar', primary: true, fn: () => { deleteProject(p.id).then(draw); } }]) }, '🗑'))));
    }
  };
  draw();
  const syncLine = h('div', { class: 'syncline' });
  const drawSync = () => {
    if (!m.isConnected && syncLine.dataset.drawn) { sync.listeners.delete(drawSync); return; }
    syncLine.dataset.drawn = '1';
    syncLine.replaceChildren(h('span', { class: 'syncstat ' + (sync.status === 'error' ? 'err' : sync.user ? 'ok' : '') }, h('span', { class: 'dot' }), '☁️ ' + syncStatusText()),
      sync.user ? h('button', { class: 'btn ghost small', type: 'button', disabled: sync.status === 'busy', onclick: () => syncNow() }, '↻ Agora')
        : h('button', { class: 'btn small', type: 'button', onclick: async () => { try { await signIn(); toast('Sincronização ligada.'); } catch (e) { toast(e.message, 9000); } } }, 'Ligar com Google'));
  };
  const onProj = () => draw();
  document.addEventListener('brisa-projects', onProj);
  if (sync.user) syncNow();
  const m = h('div', { class: 'modal projects', role: 'dialog', 'aria-label': 'Meus projetos', onclick: (e) => { if (e.target === m) close(); } },
    h('div', { class: 'modalbox' },
      h('div', { class: 'row' }, h('h3', {}, '📁 Meus projetos'), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: () => close() }, '✕')),
      h('p', { class: 'hint' }, 'O projeto aberto é salvo sozinho a cada mudança, aqui no aparelho. Abra outro quando quiser: este fica guardado do jeito que está.'),
      syncLine,
      h('div', { class: 'row projtop' },
        h('button', { class: 'btn primary small', type: 'button', onclick: () => askName('Novo projeto', uniqueName('Novo projeto'), async (v) => { close(); await newProject(v); toast('Projeto criado: ' + v); }) }, '＋ Novo projeto'),
        h('button', { class: 'btn small', type: 'button', onclick: () => askName('Salvar uma cópia com outro nome', uniqueName((curMeta()?.name || 'Projeto') + ' (cópia)'), async (v) => { close(); needIdle(); await newProject(v, state); toast('Agora você está editando a cópia "' + v + '"'); }) }, '💾 Salvar como…'),
        h('button', { class: 'btn ghost small', type: 'button', onclick: () => fileIn.click() }, '⬆ Abrir arquivo'), fileIn),
      list,
      h('p', { class: 'hint' }, 'Dica: "⬇" baixa o projeto como arquivo para guardar ou levar a outro aparelho (áudios e imagens importados ficam no backup completo, na aba Exportar).')));
  const esc = (e) => { if (e.key === 'Escape' && document.querySelectorAll('.modal').length === 1) close(); };
  function close() { m.remove(); document.removeEventListener('keydown', esc); document.removeEventListener('brisa-projects', onProj); sync.listeners.delete(drawSync); }
  document.addEventListener('keydown', esc);
  document.body.append(m);
  sync.listeners.add(drawSync); drawSync();
}

// ------------------------------------------------------------------ backup
function toB64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error || new Error('arquivo ilegível')); r.readAsDataURL(blob); }); }
async function fromB64(url) { return (await fetch(url)).blob(); }

// cópia automática do projeto antes de cada exportação (guarda as 5 últimas, aqui no aparelho)
async function autoSnapshot(why) {
  if (swapped) return; // item da fila: o projeto aberto não mudou
  try {
    await flushProject();
    const snaps = ((await db.get('kv', 'snaps').catch(() => null)) || []).slice(0, 4);
    snaps.unshift({ id: newId(), proj: curProj, name: curMeta()?.name || 'Projeto', why, date: Date.now(), state: JSON.parse(JSON.stringify(state)) });
    await db.set('kv', 'snaps', snaps);
  } catch (e) { console.warn('snapshot', e); }
}

/** O que a pessoa guardou fora dos projetos: Meus sons, Meus efeitos, biblioteca do vídeo e LUTs. */
async function readExtras(withLuts) {
  const x = { customInst: await db.get('kv', 'customInst'), vlib: await db.get('kv', 'vlib'), fxMine: fxMine() };
  if (withLuts) {
    x.lutIndex = (await db.get('kv', 'lutIndex')) || []; x.luts = {};
    for (const { id } of x.lutIndex) x.luts[id] = await db.get('kv', 'lut:' + id);
  }
  return x;
}
async function restoreExtras(x) {
  if (!x) return;
  const join = (now, old) => { const seen = new Set((now || []).map((o) => o.id)); return [...(now || []), ...(old || []).filter((o) => o?.id && !seen.has(o.id))]; }; // nada do que já existe é trocado
  if (Array.isArray(x.customInst)) { await db.set('kv', 'customInst', join(await db.get('kv', 'customInst'), x.customInst)); await loadCustom(db); }
  if (x.vlib) {
    const now = (await db.get('kv', 'vlib')) || {}, out = {};
    for (const k of ['models', 'scenes', 'anims']) out[k] = join(now[k], x.vlib[k]);
    await db.set('kv', 'vlib', out); vlib = null;
  }
  if (Array.isArray(x.lutIndex)) {
    for (const { id } of x.lutIndex) if (x.luts?.[id]) await db.set('kv', 'lut:' + id, x.luts[id]);
    await db.set('kv', 'lutIndex', join(await db.get('kv', 'lutIndex'), x.lutIndex));
  }
  if (Array.isArray(x.fxMine)) {
    const now = fxMine(), seen = new Set(now.map((o) => JSON.stringify(o)));
    localStorage.setItem(FX_MINE_KEY, JSON.stringify([...now, ...x.fxMine.filter((o) => !seen.has(JSON.stringify(o)))].slice(0, 40)));
  }
}
const BK_MEDIA = ',"media":[', BK_AUDIO = '],"audio":[';
/** Arquivo em linhas (uma por mídia): continua sendo um JSON comum, mas não precisa caber inteiro na memória. */
async function downloadBackup(withMedia = true) {
  setBusy(true);
  try {
    await flushProject();
    const projects = await Promise.all(projIndex.map(async (p) => ({ meta: p, state: p.id === curProj ? projState() : await db.get('kv', projKey(p.id)) })));
    const data = { app: 'brisa-lab-studio', v: 2, date: new Date().toISOString(), state: projState(), projects, curProj, presets: await db.all('presets'), queue, extras: await readExtras(withMedia) };
    const head = JSON.stringify(data), parts = [];
    let lost = 0;
    if (withMedia) {
      const add = async (store) => {
        let first = true;
        for (const id of await db.keys(store)) {
          const m = await db.get(store, id);
          if (!m?.blob) continue;
          let b64; try { b64 = await toB64(m.blob); } catch (e) { console.warn('backup', id, e); lost++; continue; }
          parts.push(new Blob([(first ? '' : ',') + '\n' + JSON.stringify({ id, meta: { ...m, blob: undefined }, data: b64 })])); first = false;
        }
      };
      parts.push(head.slice(0, -1) + BK_MEDIA); await add('media');
      parts.push('\n' + BK_AUDIO); await add('audio');
      parts.push('\n]}');
    } else parts.push(head);
    download(new Blob(parts, { type: 'application/json' }), 'brisa-backup-' + new Date().toISOString().slice(0, 10) + '.json');
    await db.set('kv', 'lastBackup', Date.now());
    if (lost) toast(`Backup feito, mas ${lost} arquivo(s) não puderam ser lidos e ficaram de fora.`, 7000);
  } catch (err) { toast('Erro no backup: ' + err.message); }
  setBusy(false);
}
/** Lê o backup. onMedia(store, item) recebe cada imagem/áudio, um por vez. */
async function readBackup(f, onMedia) {
  const check = (d) => { if (d?.app !== 'brisa-lab-studio') throw new Error('Este arquivo não é um backup do Brisa Lab.'); return d; };
  const rd = f.stream().pipeThrough(new TextDecoderStream()).getReader();
  let buf = [], data = null, store = 'media', any = false;
  const line = async (s) => {
    if (!data) { if (!s.endsWith(BK_MEDIA)) return false; data = check(JSON.parse(s.slice(0, -BK_MEDIA.length) + '}')); return true; }
    if (s === BK_AUDIO) { store = 'audio'; return true; }
    if (s === ']}' || !s) return true;
    await onMedia(store, JSON.parse(s.endsWith(',') ? s.slice(0, -1) : s)); return true;
  };
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    let i, from = 0;
    while ((i = value.indexOf('\n', from)) >= 0) {
      buf.push(value.slice(from, i)); from = i + 1; any = true;
      if (!(await line(buf.join('')))) { rd.cancel().catch(() => {}); data = null; return whole(); } // arquivo antigo, reformatado
      buf = [];
    }
    buf.push(value.slice(from));
  }
  if (!any) return whole(buf.join(''));
  if (!data || buf.join('') !== ']}') throw new Error('o arquivo está incompleto');
  return data;
  async function whole(txt) { // backups de antes: um JSON só
    const d = check(JSON.parse(txt ?? await f.text()));
    for (const m of d.media || []) await onMedia('media', m);
    for (const a of d.audio || []) await onMedia('audio', a);
    return d;
  }
}

function backupCard() {
  let withMedia = true;
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      needIdle();
      setBusy(true);
      await flushNow(); // o que estava esperando para salvar não pode cair por cima do projeto restaurado
      const data = await readBackup(f, async (store, m) => { if (m?.id && m.data) await db.set(store, m.id, { ...m.meta, blob: await fromB64(m.data) }); });
      for (const [k, v] of data.presets || []) await db.set('presets', k, v);
      await restoreExtras(data.extras);
      if (Array.isArray(data.queue)) { queue = data.queue; saveQueue(); }
      if (Array.isArray(data.projects) && data.projects.length) {
        for (const { meta, state: ps } of data.projects) { if (!meta?.id || !ps) continue; projIndex = projIndex.filter((p) => p.id !== meta.id); projIndex.push(meta); await db.set('kv', projKey(meta.id), ps); }
        curProj = null; // o aberto pode ter sido trocado pelo do backup: não salvar por cima
        await db.set('kv', 'projIndex', projIndex);
        await switchTo(data.curProj && projIndex.some((p) => p.id === data.curProj) ? data.curProj : data.projects[0].meta.id);
        await saveIndex();
        toast('Backup restaurado com ' + data.projects.length + ' projeto(s).'); return;
      }
      if (data.state) { state = migrate(data.state); await loadBg(); }
      afterLoad(); toast('Backup restaurado.');
    } catch (err) { if (!curMeta() && projIndex.length) curProj = projIndex[0].id; if (!err.quiet) toast('Não consegui restaurar: ' + err.message, 7000); }
    finally { setBusy(false); e.target.value = ''; }
  } });
  const snapsBox = h('div', { class: 'snaps' });
  db.get('kv', 'snaps').then((snaps) => {
    if (!snaps?.length) return;
    snapsBox.append(h('p', { class: 'hint' }, 'Cópias automáticas (feitas antes de cada exportação). Abrir cria um projeto novo; o atual não muda.'),
      ...snaps.map((sn) => h('div', { class: 'snaprow' },
        h('span', {}, h('b', {}, sn.name), h('small', {}, `antes da ${sn.why} · ${fmtDate(sn.date)}`)),
        h('button', { class: 'btn ghost small', type: 'button', onclick: async () => { await newProject(sn.name + ' (cópia de ' + new Date(sn.date).toLocaleDateString('pt-BR') + ')', sn.state); toast('Cópia aberta como projeto novo.'); } }, 'Abrir'))));
  }).catch(() => {});
  return card('Backup e restauração',
    h('p', { class: 'hint' }, 'Salve tudo num arquivo (projetos, seus presets, fila e, se quiser, imagens e áudios) para levar a outro aparelho ou guardar.'),
    toggle('Incluir imagens, clipes e áudios (arquivo maior)', withMedia, (v) => { withMedia = v; }),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => downloadBackup(withMedia) }, '⬇ Baixar backup'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => file.click() }, '⬆ Restaurar backup'), file),
    snapsBox);
}

function offlineCard() {
  const info = h('p', { class: 'hint' }, 'Verificando…');
  const bar = h('div', { class: 'pbar hidden' }, h('i'));
  let ctrl = null;
  const btn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    if (ctrl) { ctrl.abort(); return; }
    ctrl = new AbortController(); btn.textContent = 'Parar'; bar.classList.remove('hidden');
    try {
      const r = await downloadAllSamples((d, n, b, tb) => { bar.firstChild.style.width = (100 * d / n).toFixed(1) + "%"; info.textContent = `Baixando… ${d} de ${n} (${fmtMB(b)} de ${fmtMB(tb)})`; }, ctrl.signal);
      toast(r.aborted ? 'Download pausado. Toque de novo para continuar.' : r.fail ? `Pronto, mas ${r.fail} arquivo(s) falharam. Tente de novo.` : 'Pronto! Todos os sons funcionam sem internet.');
    } catch (e) { toast('Erro: ' + e.message); }
    ctrl = null; bar.classList.add('hidden'); refresh();
  } }, '⬇ Baixar todos os sons');
  const refresh = () => offlineStatus().then((st) => {
    const ok = st.have >= st.total;
    info.textContent = ok ? `✓ Todos os ${st.total} sons já estão neste aparelho. Funciona sem internet.` : `${st.have} de ${st.total} sons já estão neste aparelho. Baixe o resto (${fmtMB(st.missing.reduce((a, [, b]) => a + b, 0))}) para usar tudo sem internet.`;
    btn.textContent = ok ? '✓ Tudo baixado' : '⬇ Baixar todos os sons'; btn.disabled = ok;
  }).catch((e) => { info.textContent = 'Não deu para verificar: ' + e.message; });
  refresh();
  return card('Usar sem internet', info, bar, h('div', { class: 'row' }, btn),
    h('p', { class: 'hint' }, 'Sem isso, cada gravação real é guardada só na primeira vez que você usa. Use o Wi-Fi: são cerca de 74 MB.'));
}

function licensesCard() {
  const ta = h('textarea', { rows: 6, readonly: true, value: 'Carregando…' });
  licenseText().then((t) => { ta.value = t; });
  return card('Licenças do projeto',
    h('p', { class: 'hint' }, 'Registro automático da origem de cada áudio e mídia. Guarde junto com o vídeo.'),
    ta,
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => navigator.clipboard?.writeText(ta.value).then(() => toast('Copiado!')) }, 'Copiar'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => download(new Blob([ta.value], { type: 'text/plain' }), safeName(state.presetName) + '-licencas.txt') }, '⬇ Baixar .txt')));
}

// ------------------------------------------------------------------ modelos por nicho
function nichesCard() {
  return card('Modelos prontos para o YouTube',
    h('p', { class: 'hint' }, 'Um toque monta o áudio, o visual, os efeitos, a duração e o texto de publicação. Depois personalize para o vídeo ficar único.'),
    h('div', { class: 'presets' }, NICHES.map((n) => h('button', { class: 'preset niche' + (state.pub?.niche === n.id ? ' on' : ''), type: 'button',
      onclick: () => { state = nicheState(n, state); Object.assign(exp, state.exp); afterLoad(); loadBg(); toast(`Modelo "${n.name}" aplicado. Veja a duração e o kit em Exportar.`); } },
    h('span', { class: 'nicon' }, n.icon), h('b', {}, n.name), h('small', {}, `${n.exp.durMin >= 60 ? n.exp.durMin / 60 + ' h' : n.exp.durMin + ' min'} · ${n.exp.loud} LUFS`)))));
}


// ------------------------------------------------------------------ desfazer / refazer
const hist = { past: [], future: [], last: null };
function pushHistory() {
  if (swapped) return;
  const snap = JSON.stringify(state);
  if (snap === hist.last) return;
  if (hist.last) { hist.past.push(hist.last); if (hist.past.length > 80) hist.past.shift(); }
  hist.last = snap; hist.future = [];
  updUndo();
}
function restoreSnap(snap) {
  const sig = (st) => JSON.stringify([st?.scene?.bg?.mediaId, (st?.scene?.bg?.clips || []).map((c) => c.id + c.mediaId)]);
  const before = sig(state);
  state = migrate(JSON.parse(snap)); hist.last = snap; linkLoad();
  if (sig(state) !== before || isSeq()) loadBg().then(() => { if (currentTab === 'video') renderVideo(); });
  Object.assign(exp, { source: undefined }, state.exp || {});
  saveState();
  renderAll(); if (engine.playing) audioChanged(100); replaySoon(200);
  updUndo();
}
function undo() { if (swapped) { toast('Espere a exportação terminar para desfazer.'); return; } if (!hist.past.length) { toast('Nada para desfazer'); return; } hist.future.push(hist.last); restoreSnap(hist.past.pop()); toast('Desfeito'); }
function redo() { if (swapped) { toast('Espere a exportação terminar para refazer.'); return; } if (!hist.future.length) { toast('Nada para refazer'); return; } hist.past.push(hist.last); restoreSnap(hist.future.pop()); toast('Refeito'); }
function updUndo() { for (const id of ['#undo', '#edUndo']) { const u = $(id); if (u) u.disabled = !hist.past.length; } for (const id of ['#redo', '#edRedo']) { const r = $(id); if (r) r.disabled = !hist.future.length; } }

// ------------------------------------------------------------------ atalhos de teclado
const SHORTCUTS = [
  ['Espaço', 'Tocar / pausar (no Editor, a linha do tempo)'], ['Ctrl+Z', 'Desfazer'], ['Ctrl+Shift+Z ou Ctrl+Y', 'Refazer'],
  ['Ctrl+K', 'Buscar qualquer ferramenta, som ou comando'], ['1 a 6', 'Trocar de aba'], ['Delete', 'Apagar o bloco selecionado'], ['Ctrl+D', 'Duplicar o bloco selecionado'],
  ['S', 'Dividir o bloco no cursor'], ['M', 'Silenciar o bloco selecionado'],
  ['Ctrl/Shift + clique', 'Marcar vários blocos (ou arraste no espaço vazio)'], ['Ctrl+A', 'Marcar todos os blocos'], ['Ctrl+G / Ctrl+Shift+G', 'Agrupar / desagrupar os marcados'], ['Botão direito', 'Opções do bloco ou da faixa'], ['← → ↑ ↓', 'Mover o bloco ou os marcados pelo passo (Shift: 0,1 s)'], ['Ctrl + roda do mouse', 'Zoom na linha do tempo'],
  ['X', 'Mesa de mixagem'], ['L', 'Repetir só um trecho'], ['C', 'Metrônomo'], ['R', 'Gravar por cima da música'],
  ['+ / −', 'Zoom da linha do tempo'], ['J / K / L', 'No Vídeo por cenas: voltar, pausar e avançar'], ['[ e ]', 'No Vídeo por cenas: cortar a cena do cursor até o começo ou até o fim'], ['Home', 'Voltar ao início'], ['Esc', 'Fechar janelas / tirar seleção'], ['?', 'Mostrar esta ajuda'],
];
function onKey(e) {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
  if (mod && e.key.toLowerCase() === 'k' && !document.querySelector('.modal')) { e.preventDefault(); openSearch(); return; }
  if (typing || document.querySelector('.modal')) return;
  const tl = tlState();
  const sel = tl.clips.find((x) => x.id === selClipId);
  if (e.code === 'Space' && !/^(BUTTON|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); if (currentTab === 'editor') (timeline.playing ? tlStop() : tlPlay()); else if (currentTab === 'video') previewToggle(); else togglePlay(); return; }
  if (!mod && /^[1-6]$/.test(e.key)) { showTab(['mixer', 'musica', 'editor', 'video', 'imagem', 'exportar'][+e.key - 1]); return; }
  if (e.key === '?') { showHelp(); return; }
  if (currentTab === 'video') {
    if (vid.asel && !selItem()) {
      const c = tlState().clips.find((x) => x.id === vid.asel);
      if (e.key === 'Escape') { vid.asel = null; renderVideo(); } else if (c && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); delAudioClip(c); }
      return;
    }
    if (isMont() && montUI.onKey(e, mod)) { e.preventDefault(); return; }
    const it = selItem();
    // setas sem nada para mover = andar com o cursor (1 quadro; Shift = 1 s); Home/End = começo/fim
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !mod && (!it || it.k === 'bg' || !('x' in it.o))) { e.preventDefault(); stepCursor((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : FRAME)); return; }
    if (e.key === 'Home') { e.preventDefault(); seekTo(0); return; }
    if (e.key === 'End') { e.preventDefault(); seekTo((previewLen() || 30) - 0.05); return; }
    if (!it || it.k === 'bg') return;
    const arr = it.k === 'fx' ? state.scene.fx : state.scene.layers;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(it); }
    else if (!mod && e.key.toLowerCase() === 's') { e.preventDefault(); splitSel(it); }
    else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); dupSel(it); }
    else if (mod && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const d = e.key === 'ArrowUp' ? (e.shiftKey ? 'top' : 1) : (e.shiftKey ? 'bottom' : -1); if (moveInStack(it.o, d)) { vchanged(); renderVideo(); } }
    else if (e.key.startsWith('Arrow') && 'x' in it.o) { e.preventDefault(); const st = e.shiftKey ? 0.05 : 0.01; if (e.key === 'ArrowLeft') it.o.x -= st; if (e.key === 'ArrowRight') it.o.x += st; if (e.key === 'ArrowUp') it.o.y -= st; if (e.key === 'ArrowDown') it.o.y += st; it.o.x = Math.round(it.o.x * 1000) / 1000; it.o.y = Math.round(it.o.y * 1000) / 1000; clearTimeout(onKey.t); onKey.t = setTimeout(vchanged, 400); }
    else if (e.key === 'Escape' && !vid.big) { vid.sel = null; renderVideo(); }
    return;
  }
  if (currentTab !== 'editor') return;
  if (!mod && !e.altKey && !e.shiftKey) {
    const k = e.key.toLowerCase();
    if (k === 'l') { pro.toggleRegion(); return; }
    if (k === 'c') { tl.metro = !tl.metro; tlChanged(); toast(tl.metro ? 'Metrônomo ligado' : 'Metrônomo desligado'); return; }
    if (k === 'r') { pro.recPanel(); return; }
    if (k === 'x') { pro.openMixer(); return; }
  }
  if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAllClips(); return; }
  if (mod && e.shiftKey && e.key.toLowerCase() === 'c' && selClip()) { e.preventDefault(); copyFx(selClip()); return; }
  if (mod && e.shiftKey && e.key.toLowerCase() === 'v') { const l = multiOn() ? selClips() : selClip() ? [selClip()] : []; if (l.length && pasteFx(l)) { e.preventDefault(); batchDone('Efeitos colados em ' + nBlocos(l.length)); } return; }
  if (mod && e.key.toLowerCase() === 'g') { e.preventDefault(); if (!multiOn()) { const s1 = selClip(); if (s1 && grpOf(s1).length && e.shiftKey) { delete s1.grp; tlChanged(); } return; } e.shiftKey ? ungroupSel() : groupSel(); return; }
  if (multiOn()) {
    const k = e.key;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); batchDelete(); return; }
    if (mod && k.toLowerCase() === 'd') { e.preventDefault(); batchDuplicate(); return; }
    if (!mod && k.toLowerCase() === 'm') { batchMute(); return; }
    if (k === 'Escape') { clearMulti(); renderEditor(); return; }
    if (k.startsWith('Arrow') && msel.size) {
      e.preventDefault();
      const st = e.shiftKey ? 0.1 : nudgeStep(tl);
      if (k === 'ArrowLeft') batchShift(-st); else if (k === 'ArrowRight') batchShift(st); else batchShift(0, k === 'ArrowUp' ? -1 : 1);
      return;
    }
  }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && sel && !multiOn()) { e.preventDefault(); nudgeSel(e.key === 'ArrowLeft' ? -1 : 1, e.shiftKey); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); deleteClip(sel); }
  else if (mod && e.key.toLowerCase() === 'd' && sel) { e.preventDefault(); duplicateClip(sel); }
  else if (!mod && e.key.toLowerCase() === 's') { e.preventDefault(); splitAtPlayhead(); }
  else if (!mod && e.key.toLowerCase() === 'm' && sel) { sel.mute = !sel.mute; tlChanged(); replaySoon(100); }
  else if (e.key === '+' || e.key === '=') zoomBy(1.25);
  else if (e.key === '-') zoomBy(1 / 1.25);
  else if (e.key === 'Home') { const was = timeline.playing; tlStop(); playhead = 0; if (was) tlPlay(0); else renderEditor(); }
  else if (e.key === 'Escape') { selClipId = null; renderEditor(); }
}

function modal(title, body, actions = []) {
  const close = () => m.remove();
  const m = h('div', { class: 'modal', role: 'dialog', 'aria-label': title, onclick: (e) => { if (e.target === m) close(); } },
    h('div', { class: 'modalbox' }, h('div', { class: 'row' }, h('h3', {}, title), h('span', { class: 'grow' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: close }, '✕')),
      body, actions.length ? h('div', { class: 'row end' }, actions.map((a) => h('button', { class: 'btn' + (a.primary ? ' primary small' : ' ghost'), type: 'button', onclick: () => { if (a.fn?.() !== false) close(); } }, a.t))) : null));
  const esc = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } };
  document.addEventListener('keydown', esc);
  document.body.append(m);
  return m;
}
function showHelp() {
  modal('Atalhos e ajuda', h('div', {},
    h('table', { class: 'keys' }, SHORTCUTS.map(([k, d]) => h('tr', {}, h('td', {}, h('kbd', {}, k)), h('td', {}, d)))),
    h('p', { class: 'hint' }, 'Tudo é salvo automaticamente no aparelho e funciona sem internet (só o assistente precisa dela).')),
  [{ t: 'Ver o tutorial de novo', fn: () => { setTimeout(() => startTour(0), 50); } }, { t: 'Fechar', primary: true }]);
}

// ------------------------------------------------------------------ buscar no app (Ctrl+K)
function commands() {
  const go = (t, fn) => () => { showTab(t); fn?.(); };
  const vtool = (cat) => () => { vid.sel = null; vid.asel = null; vid.panel = true; vid.cat = cat; showTab('video'); };
  const exportar = (tab, yt) => () => { const u = expUi(); if (tab) u.tab = tab; if (yt) u.yt = yt; showTab('exportar'); };
  const imgTool = (tool, home) => () => { const k = canalState(); if (!k.imgTab || (!k.capa?.[k.imgTab] && k.imgTab !== 'canal')) k.imgTab = 'video'; showTab('imagem'); capaEd.go(tool, home); };
  const c = (g, ic, t, run, x = {}) => ({ g, ic, t, run, ...x });
  const playing = playerMode() === 'tl' ? timeline.playing : engine.playing;
  return [
    c('Ações', 'tocar', playing ? 'Pausar' : 'Tocar', () => playerClick(), { top: 1, key: 'Espaço', k: 'play ouvir parar' }),
    c('Ações', 'ia', 'Compor com IA', go('editor', () => openComposer()), { top: 1, k: 'criar musica composicao pedir' }),
    c('Ações', 'mixagem', 'Revisar mixagem com IA', go('editor', () => (tlState().clips.length ? openMixReview() : toast('Adicione sons na linha do tempo primeiro.'))), { top: 1, k: 'equilibrar volume masterizar' }),
    c('Ações', 'ajustes', 'Mesa de mixagem', go('editor', () => pro.openMixer()), { top: 1, k: 'mixer volume equalizador eq compressor gate sidechain duck grupo bus master limitador reverb eco pan fader' }),
    c('Música profissional', 'editor', 'Metrônomo ligado ou desligado', go('editor', () => { const tl = tlState(); tl.metro = !tl.metro; tlChanged(); toast(tl.metro ? 'Metrônomo ligado' : 'Metrônomo desligado'); }), { key: 'C', k: 'clique tempo ritmo' }),
    c('Música profissional', 'editor', 'Compasso, régua e achar o BPM', go('editor', () => setTimeout(() => $('.tempob')?.click(), 60)), { k: 'tap tempo 3/4 6/8 andamento' }),
    c('Música profissional', 'editor', 'Repetir só um trecho', go('editor', () => pro.toggleRegion()), { key: 'L', k: 'loop ab regiao' }),
    c('Música profissional', 'editor', 'Marcar verso, refrão ou outra parte', go('editor', () => pro.markMenu(innerWidth / 2 - 110, 160)), { k: 'marcador estrutura' }),
    c('Música profissional', 'editor', 'Gravar por cima da música', go('editor', () => pro.recPanel()), { key: 'R', k: 'microfone voz cantar overdub' }),
    c('Música profissional', 'editor', 'Baixar todas as faixas separadas (ZIP)', go('editor', () => pro.stemsMenu(innerWidth / 2 - 110, 160)), { k: 'stems multitrack exportar' }),
    ...[['Mudar velocidade ou tom de um áudio', 'time stretch pitch transpor'], ['Encaixar um áudio no andamento do projeto', 'warp sincronizar bpm'], ['Cortar um áudio nas batidas', 'slice fatiar quantizar'], ['Tirar ruído de fundo de uma gravação', 'chiado limpar denoise']].map(([t, k]) => c('Música profissional', 'editor', t, go('editor', () => { const a = selClip()?.kind === 'audio' ? selClip() : tlState().clips.find((x) => x.kind === 'audio'); if (!a) { toast('Coloque um áudio na linha do tempo primeiro (Meus áudios).'); return; } clearMulti(); selClipId = a.id; ed.itab = 'som'; ed.pane = 'ajustar'; renderEditor(); }), { k })),
    c('Música profissional', 'editor', 'Afinar a voz automaticamente', go('editor', () => { const a = selClip()?.kind === 'audio' ? selClip() : tlState().clips.find((x) => x.kind === 'audio'); if (!a) { toast('Coloque uma voz gravada na linha do tempo primeiro.'); return; } fxUi.open.voz = true; openFxSheet(a); }), { k: 'autotune afinacao cantar' }),
    ...[['Tocar e gravar com o teclado', 'keys', 'ao vivo piano teclado midi usb pads bateria gravar tocar'], ['Abrir ou baixar arquivo MIDI (.mid)', 'midi', 'importar exportar notas partitura'], ['Usar meu áudio como instrumento', 'mine', 'sampler amostra sample voz'],
      ['Transformar notas (encaixar, arpejo, dedilhar…)', 'notes', 'quantizar humanizar legato strum acorde arpejador'], ['Mudar o compasso da música (3/4, 6/8…)', 'sig', 'valsa tempo']].map(([t, w, k]) => c('Música profissional', 'estudio', t, go('musica', () => openStudioUI(w)), { k })),
    c('Ações', 'estudio', 'Abrir o Estúdio (notas e ritmo)', go('musica', () => openStudioUI()), { top: 1, k: 'piano roll batida instrumento' }),
    c('Ações', 'imagem', 'Inserir imagem no vídeo', go('video', () => pickOverlayFiles()), { top: 1, k: 'foto gif png logo' }),
    c('Ações', 'video', 'Montar vídeo por cenas', vtool('cenas'), { top: 1, k: 'cortar aparar clipes juntar videos timeline montagem edicao velocidade reverso congelar' }),
    c('Vídeo', 'video', 'Pôr vídeos e fotos como cenas', go('video', () => montUI.pickFiles()), { k: 'importar adicionar clipe' }),
    c('Vídeo', 'som', 'Gravar narração', go('video', () => (isMont() ? montUI.record('voz') : vtool('msom')())), { k: 'voz microfone locucao dublagem' }),
    c('Vídeo', 'video', 'Gravar a câmera ou a tela', vtool('cenas'), { k: 'webcam screen captura' }),
    c('Vídeo', 'ajustes', 'Tirar pausas, achar cenas e cortar no ritmo', vtool('auto'), { k: 'silencio automatico batida beat jump cut' }),
    c('Vídeo', 'modelos', 'Modelos de montagem (vlog, aula, propaganda…)', vtool('cenas'), { k: 'template convite receita podcast trailer noticia' }),
    c('Vídeo', 'formas', 'Desfocar rosto, lupa, holofote', vtool('formas'), { k: 'censura pixel borrar area destaque' }),
    c('Vídeo', 'formas', 'Desenhar à mão na tela', go('video', () => vExtras.draw()), { k: 'rabisco caneta' }),
    c('Vídeo', 'imagem', 'Dividir a tela', vtool('imagens'), { k: 'split screen lado a lado colagem' }),
    c('Vídeo', 'texto', 'Legendas: importar ou baixar SRT', vtool('texto'), { k: 'subtitle vtt karaoke' }),
    c('Vídeo', 'imagem', 'Salvar este quadro como imagem', go('video', () => vExtras.snapshot()), { k: 'png foto frame print captura' }),
    c('Vídeo', 'ajustes', 'Medidores de cor e luz', vtool('ajustes'), { k: 'histograma vetorscopio waveform scopes' }),
    c('Ações', 'exportar', 'Exportar vídeo', exportar('arquivo'), { top: 1, k: 'baixar mp4 mov salvar arquivo' }),
    c('Ações', 'exportar', 'Exportar só a música', exportar('arquivo'), { k: 'baixar mp3 wav m4a audio' }),
    c('Ações', 'imagem', 'Editar a capa', exportar('canal', 'capas'), { top: 1, k: 'thumbnail miniatura youtube' }),
    c('Ações', 'imagem', 'Criar uma imagem nova', () => { showTab('imagem'); renderImage(true); }, { top: 1, k: 'arte post story logo cartaz convite banner flyer tamanho foto editar' }),
    ...[['modelos', 'Modelos de arte', 'venda promocao evento convite'], ['elementos', 'Figurinhas, formas e molduras de foto', 'emoji sticker'], ['camadas', 'Camadas da imagem', 'ordem travar esconder'], ['arte', 'Tamanho da imagem e ajustes da arte', 'redimensionar filtro pdf webp transparente']].map(([v, t, k]) => c('Ferramentas da imagem', 'imagem', t, imgTool(null, v), { k })),
    ...IMG_TOOLS.filter((t) => t[0] !== 'mover' && t[0] !== 'mao').map((t) => c('Ferramentas da imagem', 'imagem', t[1] + ' (imagem)', imgTool(t[0]), { k: 'foto retocar pintar editar' })),
    c('Ferramentas da imagem', 'imagem', 'Remover o fundo de uma foto', () => { imgTool('selecionar')(); toast('Toque em "Pessoa (IA)" ou "Fundo liso", ou marque a parte com a varinha ou o laço.'); }, { k: 'recortar transparente png pessoa' }),
    c('Ações', 'exportar', 'Fila, licenças e backup', exportar('mais'), { k: 'copia seguranca sincronizar offline' }),
    c('Projeto', 'projeto', 'Meus projetos', () => openProjects(), { top: 1, k: 'abrir trocar renomear apagar' }),
    c('Projeto', 'mais', 'Novo projeto', () => newProjectFromEditor(currentTab), { top: 1, k: 'comecar criar vazio' }),
    c('Projeto', 'desfazer', 'Desfazer', undo, { key: 'Ctrl+Z' }),
    c('Projeto', 'desfazer', 'Refazer', redo, { key: 'Ctrl+Y' }),
    c('Projeto', 'ajuda', 'Atalhos e ajuda', () => showHelp(), { top: 1, key: '?', k: 'tutorial teclado' }),
    ...[['mixer', 'sons', 'Sons'], ['musica', 'musica', 'Música'], ['editor', 'editor', 'Editor'], ['video', 'video', 'Vídeo'], ['imagem', 'imagem', 'Imagem'], ['exportar', 'exportar', 'Exportar']].map(([t, ic, n], i) => c('Ir para', ic, n, go(t), { key: String(i + 1) })),
    ...[['modelos', 'Modelos prontos para o YouTube'], ['presets', 'Presets prontos'], ['meus', 'Meus presets']].map(([v, t]) => c('Sons', 'sons', t, () => { setPref('sons', v); showTab('mixer'); })),
    c('Sons', 'relogio', 'Timer para dormir', () => { setPref('sonsTimer', true); showTab('mixer'); }, { k: 'desligar sozinho' }),
    ...[['estilo', 'Estilo da música'], ['instrumentos', 'Instrumentos da música'], ['batida', 'Batida'], ['composicao', 'Tom e tamanho da música'], ['efeito', 'Efeito da música (lo-fi, reverb)']].map(([v, t]) => c('Música', 'musica', t, () => { setPref('musica', v); showTab('musica'); })),
    ...[['amb', 'Ambientes'], ['fx', 'Efeitos sonoros'], ['inst', 'Instrumentos'], ['mus', 'Músicas'], ['mundo', 'Sons do mundo'], ['meus', 'Meus áudios'], ['proj', 'Projetos'], ['ai', 'Criar som com IA']].map(([v, t]) => c('Adicionar no Editor', 'editor', t, () => { ed.cat = v; ed.q = ''; ed.pane = 'sons'; showTab('editor'); }, { k: 'faixa importar gravar' })),
    ...VNAV.flatMap((g) => g[3].map((v) => c('Ferramentas do vídeo', g[1], VCATS.find((x) => x[0] === v)[2], vtool(v), { k: g[2] + ' ' + (VSUB[v] || '') }))),
    c('Ferramentas do vídeo', 'texto', 'Legendas automáticas', () => { vid.capOpen = true; vtool('texto')(); setTimeout(() => document.querySelector('#tab-video .capbox')?.scrollIntoView({ block: 'center' }), 250); }, { k: 'legenda transcrever fala voz whisper' }),
    c('Ferramentas do vídeo', 'imagem', 'Cortar, velocidade e estabilizar o fundo', vtool('editar'), { k: 'aparar camera lenta rapido tremida girar zoom' }),
    c('Ferramentas do vídeo', 'imagem', 'Remover o fundo de uma imagem ou vídeo', () => { vtool('lista')(); toast('Toque na imagem que você inseriu e abra "Recorte": lá estão remover fundo e tela verde.'); }, { k: 'tela verde chroma recorte pessoa transparente' }),
    c('Editar no Editor', 'editor', 'Separar partes de um áudio', () => { ed.cat = 'meus'; ed.q = ''; ed.pane = 'sons'; showTab('editor'); toast('Em Meus áudios, toque em ✂️ ao lado do áudio que você quer separar.'); }, { k: 'voz vocal bateria baixo stems isolar karaoke' }),
    ...VSOUNDS.map((s) => ({ g: 'Ligar um som', em: s.icon, t: s.name, k: s.group, on: state.stems[s.id]?.on, run: () => {
      const st = state.stems[s.id]; st.on = !st.on; state.presetName = null; mixGroup = s.group; setPref('sons', 'sons'); audioChanged(150); showTab('mixer'); toast(s.name + (st.on ? ' ligado' : ' desligado')); } })),
    ...Object.entries(STYLES).map(([id, st]) => c('Trocar o estilo da música', 'musica', st.name, () => { state.music = { ...defaultMusic(id), vol: state.music.vol, on: true }; state.presetName = null; audioChanged(100); setPref('musica', 'estilo'); showTab('musica'); toast('Estilo: ' + st.name); }, { k: st.uso, on: state.music.on && state.music.style === id })),
  ];
}
const openSearch = () => { if (vid.big) setBig(false); openPalette(commands()); };

// ------------------------------------------------------------------ tutorial inicial
const TOUR = [
  { tab: 'mixer', t: 'Bem-vindo ao Brisa Lab Studio 🌿', d: 'Aqui você cria som e vídeo em loop para dormir, estudar e meditar. Ligue os sons que quiser ou abra "Modelos prontos". O que está tocando aparece em "Sua mistura".' },
  { tab: 'musica', t: 'Música composta por código', d: 'Escolha um estilo (lo-fi, raga, orquestra, gótico…), o tom, a afinação (440 ou 432 Hz) e os instrumentos. Toda variação é original.' },
  { tab: 'editor', t: 'Editor de estúdio', d: 'Arraste ambientes, efeitos, instrumentos e seus próprios áudios para as faixas. Use Automação para o som "respirar" e 🎹 Editar notas para mudar a melodia.' },
  { tab: 'video', t: 'Vídeo com efeitos', d: 'Escolha um fundo (imagem, GIF ou clipe), um tema visual e efeitos como luz, filtros e câmera. Tudo reage ao som e fecha o loop.' },
  { tab: 'imagem', t: 'Imagens e capas', d: 'Crie capas, posts, cartazes e convites em qualquer tamanho: camadas, pincéis, recorte de fundo, ajustes de foto e modelos prontos.' },
  { tab: 'exportar', t: 'Exportar e publicar', d: 'Defina a duração, masterize no padrão do YouTube, gere capa, capítulos e descrição, e exporte em MP4 ou WAV. Dá para montar uma fila de vídeos.' },
];
function startTour(i = 0) {
  document.querySelector('.modal.tour')?.remove();
  if (i >= TOUR.length) { db.set('kv', 'tourDone', true); return; }
  const st = TOUR[i];
  showTab(st.tab);
  const m = modal(st.t, h('div', {}, h('p', {}, st.d), h('div', { class: 'dots' }, TOUR.map((_, k) => h('i', { class: k === i ? 'on' : '' })))),
    [{ t: 'Pular', fn: () => { db.set('kv', 'tourDone', true); } }, { t: i < TOUR.length - 1 ? 'Próximo →' : 'Começar', primary: true, fn: () => { setTimeout(() => startTour(i + 1), 30); } }]);
  m.classList.add('tour');
}

// ------------------------------------------------------------------ navegação
let currentTab = 'mixer';
function showTab(id) {
  if (id !== 'video' && mplay.playing) previewPause();
  currentTab = id;
  if (vid.big && id !== 'video') { vid.big = false; document.body.classList.remove('vbig-open'); } // sai da tela grande (senão o menu continuava escondido)
  document.body.classList.toggle('on-video', id === 'video');
  document.body.classList.toggle('on-editor', id === 'editor');
  document.body.classList.toggle('on-image', id === 'imagem');
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + id));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
  if (id === 'video' || id === 'editor') refreshProjClips();
  if (id === 'mixer') renderMixer(); // o Editor pode ter mudado sons/música (projeto ligado)
  if (id === 'musica') renderMusic();
  if (id === 'video') { renderVideo(); schedulePreviewAnalysis(50); }
  if (id === 'exportar') renderExport();
  if (id === 'imagem') renderImage();
  if (id === 'editor') renderEditor();
  if (expPill && exporting) expPill.classList.toggle('hidden', id === 'exportar');
  updatePlayer(); drawNav(navStatus());
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderMixer(); renderMusic();
  if (currentTab === 'video') renderVideo();
  if (currentTab === 'exportar') renderExport();
  if (currentTab === 'imagem') renderImage();
  if (currentTab === 'editor') renderEditor();
  updatePlayer(); drawNav(navStatus());
}

function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') { d.link = true; return d; }
  const out = { ...d, ...s };
  out.stems = { ...d.stems };
  for (const [k, v] of Object.entries(s.stems || {})) if (out.stems[k]) out.stems[k] = { ...out.stems[k], ...v, params: { ...out.stems[k].params, ...(v.params || {}) } };
  out.music = { ...d.music, ...(s.music || {}) };
  if (!STYLES[out.music.style] || !out.music.parts) out.music = { ...defaultMusic('ambiente'), vol: out.music.vol ?? 0.8, on: false }; // estilo que este app não conhece
  out.mastering = { ...MASTER_DEFAULTS, ...(s.mastering || {}) };
  out.pub = s.pub || {};
  out.timeline = s.timeline && Array.isArray(s.timeline.tracks) && s.timeline.tracks.length ? s.timeline : emptyTimeline();
  // projeto único (v1.43): projetos antigos com algo no Editor ficam como estavam até a pessoa ligar
  out.link = typeof s.link === 'boolean' ? s.link : !out.timeline.clips?.length;
  out.scene = { ...(s.scene?.canal ? { canal: s.scene.canal } : {}), bg: { ...BG_DEFAULTS, ...(s.scene?.bg || {}) }, layers: (s.scene?.layers || d.scene.layers).filter((l) => LAYER_TYPES[l.type]).map((l) => ({ ...LAYER_TYPES[l.type].def, ...(l.type === 'texto' && l.italic === undefined ? { italic: l.font === 'serif' } : {}), ...l, fx: Array.isArray(l.fx) ? l.fx : [] })),
    fx: (s.scene?.fx || d.scene.fx || []).filter((x) => VFX_TYPES[x.type]).map((x) => ({ ...VFX_TYPES[x.type].def, ...x })),
    react: { gain: 1, band: 'graves', ...(s.scene?.react || {}) }, ...(Array.isArray(s.scene?.order) ? { order: s.scene?.bgMoved || s.scene.order[0] === '__bg' || !s.scene.order.includes('__bg') ? s.scene.order : ['__bg', ...s.scene.order.filter((id) => id !== '__bg')] } : {}), ...(s.scene?.bgMoved ? { bgMoved: true } : {}) };
  return out;
}

const vExtras = createExtras({
  h, slider, select, toggle, color, modal, toast, toastAct, fmtTime, db, vid, get state() { return state; }, newLayer, vchanged, renderVideo: () => renderVideo(), previewPause, previewTime, previewLen, seekTo, elSpan, posed, drawScene, EMPTY_FD, FORMATS, bgSource, imageSize, pickOverlayFiles, download, loadOverlays,
  canvas: () => previewCanvas, frameNow: (t) => (previewAn ? frameAt(previewAn, t % previewAn.L) : EMPTY_FD),
});
const montUI = createMontUI({
  h, slider, select, toggle, color, chips, card, seg, icon, modal, toast, toastAct, fmtTime, fmtTimeP, db, vid, get state() { return state; }, bgSeq, CLIP_KEYS, BG_DEFAULTS,
  isMont, newClip, newLayer, newVfx, newElFx, mediaFile, audioFile, mediaIcon, vtGrab, trGrid, TRANSITIONS, RAMPS, MOTIONS, groupBox, ownFxBox, bgLayerBox, elSpan, ctrlFor, EASES, setAspect: () => setPreviewAspect(), FORMATS, SR,
  previewTime, previewLen, previewPlaying, previewPause, previewPlayFrom, seekTo, loadBg, loadOverlays, vchanged, renderVideo: () => renderVideo(), montSound, setSource: (v) => { exp.source = v; state.exp = { ...(state.exp || {}), source: v }; }, montParts, montBase, montRender, videoSource, syncOrder, pushHistory: () => pushHistory(), undo: () => undo(),
  pick: (o) => Object.assign(vid, { sel: null, asel: null, panel: true }, o), schedule: (d) => schedulePreviewAnalysis(d), canvas: () => previewCanvas, showTab: (t) => showTab(t), FX_NAMES: (t) => VFX_TYPES[t], MEDIA_MB: 2000,
});
async function init() {
  await loadCustom(db); // v1.59: Meus sons (criados por texto) antes de qualquer renderização
  const stored = await readKv('state').catch(() => null);
  state = migrate(stored);
  Object.assign(exp, state.exp || {});
  document.querySelectorAll('nav.tabs button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#play').addEventListener('click', playerClick);
  $('#master').value = state.master;
  $('#master').addEventListener('input', (e) => { state.master = parseFloat(e.target.value); if (engine.master) engine.master.gain.setTargetAtTime(state.master, engine.ctx.currentTime, 0.05); save(); });
  document.addEventListener('keydown', onKey);
  $('#projBtn').addEventListener('click', openProjects);
  await loadProjects(!!stored);
  linkLoad();
  startSync();
  $('#undo').addEventListener('click', undo); $('#redo').addEventListener('click', redo); $('#help').addEventListener('click', showHelp); $('#search').addEventListener('click', openSearch); $('#newProj').addEventListener('click', () => newProjectFromEditor(currentTab));
  hist.last = JSON.stringify(state); updUndo();
  renderAll();
  await loadBg();
  requestAnimationFrame(tickProgress);
  requestAnimationFrame(drawPreview);
  requestAnimationFrame(tickTimeline);
  persist();
  // v1.78: ao trocar de aba, minimizar ou fechar, grava na hora o que estava esperando para salvar
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
  addEventListener('pagehide', flushNow);
  setTimeout(() => resumeExportJob().catch((e) => console.warn('[exportação] não deu para continuar', e)), 1500);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => { if (!engine.playing && !timeline.playing) playerClick(); });
    navigator.mediaSession.setActionHandler('pause', () => { if (timeline.playing) { tlStop(); updatePlayer(); updateVidPlay(); } else if (engine.playing) togglePlay(); });
  }
  setupUpdates({ beforeReload: flushProject });
  setupGlossary();
  setupCompactPlayer();
  backupReminder({ db, synced: () => sync.on, onBackup: () => downloadBackup(true),
    hasContent: async () => projIndex.some((p) => p.clips > 0) || state.timeline?.clips?.length > 0 });
  if (!globalThis.Tone) toast('Tone.js não carregou — a música não vai funcionar.');
  // prepara os sons do projeto em segundo plano: quando você tocar ▶ já está pronto
  const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 800));
  idle(() => engine.warm(state), { timeout: 2500 });
  if (!(await db.get('kv', 'tourDone').catch(() => true)) && !navigator.webdriver) setTimeout(() => startTour(0), 600);
}

init().catch((e) => { console.error(e); document.body.prepend(h('p', { class: 'warn' }, 'Erro ao iniciar: ' + e.message)); });

// para testes automatizados
globalThis.__brisa = { renderEditor: () => renderEditor(), engine, timeline, get state() { return state; }, background, buildBlocks, exp, undo, redo, get queue() { return queue; }, runQueue, get lastMaster() { return lastMaster; }, get lastExportStats() { return lastExportStats; }, startTour, bgSeq, loadOverlays, overlayReaders, get vid() { return vid; }, mplay, montParts, montBase, get montUI() { return montUI; }, get vExtras() { return vExtras; }, exportPlan, renderVideo: () => renderVideo(), newVfx, newLayer, sceneStack, save: () => save(), hist };
globalThis.__brisaTest = {
  names: () => projIndex.map((p) => p.name),
  rename: async (n) => { const p = curMeta(); p.name = n; p.updated = Date.now(); p.touched = 1; await flushProject(); await saveIndex(); updProjBtn(); },
  open: (n) => switchTo(projIndex.find((p) => p.name === n).id),
  del: (n) => deleteProject(projIndex.find((p) => p.name === n).id),
  save: () => save(),
  syncNow: () => syncNow(),
  meta: () => ({ cur: curProj, idx: projIndex.map((p) => [p.id, p.name, p.updated]) }),
  sync: () => ({ status: sync.status, error: sync.error, user: !!sync.user }),
  src: () => videoSource(),
  importOld: (name, st) => newProject(name, st),
};
