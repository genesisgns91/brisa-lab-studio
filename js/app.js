// Brisa Lab Studio — interface principal.
import { WORLD_GROUPS, searchCommons, downloadCommons } from './commons.js';
import { AudioEngine, applyGain, crossfadeInto } from './audio/engine.js';
import { SOUNDS, controlsFor, defaultParams } from './audio/nature.js';
import { STYLES, INSTRUMENTS, FX_PRESETS, PART_NAMES, KEYS, SR, SCALES, defaultMusic, loopSeconds } from './audio/music.js';
import { makeWav } from './audio/wav.js';
import { analyze, frameAt } from './video/analysis.js';
import { LAYER_TYPES, COMMON_CONTROLS, BG_DEFAULTS, newLayer, drawScene } from './video/visuals.js';
import { VFX_TYPES, VFX_GROUPS, newVfx } from './video/vfx.js';
import { Background } from './video/background.js';
import { FORMATS } from './video/formats.js';
import { PRESETS, presetState, defaultState, VISUAL_THEMES, NICHES, nicheState } from './presets.js';
import { masterBlocks, MASTER_DEFAULTS, TARGETS } from './audio/master.js';
import { db, persist } from './db.js';
import { AUTO_PARAMS, autoAt, lpFreq, Timeline, emptyTimeline, newSoundClip, newMusicClip, newMixClip, newInstClip, newFxClip, newAudioClip, clipName, unitLen, clipEnd, totalLen, newId } from './audio/timeline.js';
import { THEMES, LIBRARY, KITS, PATTERNS, DRUM_NAMES, presetById, instFromPreset, instName, localOptions, notesFromAuto } from './audio/instruments.js';
import { EFFECTS, FX_CONTROLS, effectLen } from './audio/effects.js';

const $ = (s, el = document) => el.querySelector(s);
const engine = new AudioEngine();
const background = new Background();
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
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
}
function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
  return hh ? `${hh}h${String(mm).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ estado
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { db.set('kv', 'state', state).catch(console.warn); pushHistory(); }, 400); }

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
      const mix = await engine.mixdown(state);
      previewAn = analyze(mix, SR, 30);
    } catch (e) { console.warn(e); }
  }, delay);
}

// ------------------------------------------------------------------ player
function updatePlayer() {
  const btn = $('#play');
  btn.classList.toggle('on', engine.playing);
  btn.setAttribute('aria-label', engine.playing ? 'Pausar' : 'Tocar');
  btn.innerHTML = engine.playing ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  $('#nowTitle').textContent = state.presetName || 'Minha mistura';
  const L = engine.loopSamples(state) / SR;
  $('#nowSub').textContent = `Loop de ${fmtTime(L)}${state.music.on ? ' · ' + STYLES[state.music.style].name : ''}`;
}

async function togglePlay() {
  try {
    if (engine.playing) { engine.stop(); }
    else {
      if (timeline.playing) tlStop();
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
  const L = engine.n / SR;
  const p = engine.playing ? engine.position() / L : 0;
  $('#loopBar').style.transform = `scaleX(${p})`;
  requestAnimationFrame(tickProgress);
}

// ------------------------------------------------------------------ MIXER
function renderMixer() {
  const root = $('#tab-mixer'); root.innerHTML = '';
  const tags = [...new Set(PRESETS.map((p) => p.tag))];
  root.append(nichesCard());
  root.append(card('Presets prontos',
    h('p', { class: 'hint' }, 'Toque para carregar. Cada preset monta sons, música e visual. Depois ajuste à vontade.'),
    h('div', { class: 'presets' }, PRESETS.map((p) => h('button', { class: 'preset' + (state.presetName === p.name ? ' on' : ''), type: 'button',
      onclick: () => loadPreset(p) }, h('b', {}, p.name), h('small', {}, p.tag + (p.music ? ' · música' : '')))))),
  );
  root.append(userPresetsCard());

  const groups = [...new Set(SOUNDS.map((s) => s.group))];
  for (const g of groups) {
    root.append(card(g, h('div', { class: 'sounds' }, SOUNDS.filter((s) => s.group === g).map(soundTile))));
  }
  root.append(card('Loop e variação',
    state.music.on ? h('p', { class: 'hint' }, `Com música ligada, o loop acompanha os compassos (${fmtTime(loopSeconds(state.music))}).`)
      : select('Duração do loop', [30, 45, 60, 90, 120, 180, 240].map((v) => ({ v, t: fmtTime(v) })), state.loopSec, (v) => { state.loopSec = +v; audioChanged(); }),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { state.seed = Math.floor(Math.random() * 1e9); audioChanged(); toast('Nova variação dos sons de natureza'); } }, '🎲 Nova variação dos sons'),
    h('p', { class: 'hint' }, 'Gera outra versão (gotas, ondas, pássaros em outros lugares) — bom para não repetir o mesmo áudio entre vídeos.')));
  root.append(timerCard());
}

function soundTile(snd) {
  const s = state.stems[snd.id];
  const tile = h('div', { class: 'sound' + (s.on ? ' on' : '') });
  const btn = h('button', { class: 'sicon', type: 'button', 'aria-pressed': s.on, onclick: () => {
    s.on = !s.on; tile.classList.toggle('on', s.on); btn.setAttribute('aria-pressed', s.on); state.presetName = null; audioChanged(150);
  } }, h('span', { class: 'emo' }, snd.icon), h('span', { class: 'nm' }, snd.name));
  const vol = slider('Volume', s.vol, 0, 1, 0.01, (v) => {
    s.vol = v; if (!s.on && v > 0) { s.on = true; tile.classList.add('on'); }
    if (engine.playing && engine.gains.get(snd.id)) engine.gains.get(snd.id).gain.setTargetAtTime(v, engine.ctx.currentTime, 0.05);
    save(); audioChanged(500);
  });
  const extra = soundControls(snd.id, s.params, () => audioChanged(800));
  tile.append(btn, vol, h('details', {}, h('summary', {}, 'Ajustes'), ...extra));
  return tile;
}

const FMT = {
  st: (v) => (v > 0 ? '+' : '') + v + ' st', db: (v) => (v > 0 ? '+' : '') + v + ' dB',
  pan: (v) => (Math.abs(v) < 0.03 ? 'centro' : v < 0 ? 'E ' + Math.round(-v * 100) + '%' : 'D ' + Math.round(v * 100) + '%'),
};

/** Controles de edição de um som (próprios + altura, graves, agudos, posição, abertura, variação). */
function soundControls(id, params, onChange) {
  const els = controlsFor(id).map((c) => c.type === 'select'
    ? select(c.label, c.options, params[c.key], (v) => { params[c.key] = parseFloat(v); onChange(); })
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
        h('button', { class: 'chip', type: 'button', onclick: () => { state = { ...data, presetName: name }; afterLoad(); toast('Preset carregado'); } }, name),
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
  root.append(card(null,
    toggle('Música ligada', m.on, (v) => { m.on = v; changed(100); renderMusic(); renderMixer(); }, 'big'),
    h('p', { class: 'hint' }, 'A música é composta por código a cada variação e renderizada em loop perfeito. Os instrumentos 🎙️ usam gravações reais em domínio público (CC0).')));
  root.append(card('Estilo',
    h('div', { class: 'styles' }, Object.entries(STYLES).map(([id, st]) => h('button', { type: 'button', class: 'style' + (m.style === id ? ' on' : ''),
      onclick: () => { const keep = { vol: m.vol, on: true }; state.music = { ...defaultMusic(id), ...keep }; changed(100); renderMusic(); } },
    h('b', {}, st.name), h('small', {}, st.uso))))));
  root.append(card('Composição',
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => { m.seed = Math.floor(Math.random() * 1e9); changed(50); toast('Nova variação: outros acordes, melodia e ritmo'); } }, '🎲 Nova variação'),
      h('span', { class: 'hint' }, 'Semente ' + m.seed)),
    slider('Andamento (BPM)', m.bpm, 40, 140, 1, (v) => { m.bpm = v; changed(900); }, (v) => v + ' BPM'),
    select('Tom', KEYS.map((k, i) => ({ v: i, t: k })), m.key, (v) => { m.key = +v; changed(); }),
    select('Afinação', [{ v: 440, t: 'Lá = 440 Hz (padrão)' }, { v: 432, t: 'Lá = 432 Hz' }], m.tune || 440, (v) => { m.tune = +v; changed(); }),
    select('Compassos no loop', (STYLES[m.style].fixedBars || [4, 8, 16, 32]).map((v) => ({ v, t: `${v} compassos` })), m.bars, (v) => { m.bars = +v; changed(); renderMixer(); }),
    slider('Volume da música', m.vol, 0, 1, 0.01, (v) => { m.vol = v; if (engine.playing && engine.gains.get('music')) engine.gains.get('music').gain.setTargetAtTime(v, engine.ctx.currentTime, 0.05); save(); })));
  root.append(card('Instrumentos',
    h('div', { class: 'parts' }, Object.entries(m.parts).map(([k, p]) => h('div', { class: 'part' },
      toggle(PART_NAMES[k], p.on, (v) => { p.on = v; changed(); }),
      p.inst ? select('Instrumento', Object.entries(INSTRUMENTS).map(([v, t]) => ({ v, t })), p.inst, (v) => { p.inst = v; changed(); }) : null,
      slider('Volume', p.vol, 0, 1, 0.01, (v) => { p.vol = v; changed(1000); }))))));
  root.append(card('Efeito',
    chips(Object.entries(FX_PRESETS).map(([v, f]) => ({ v, t: f.name })), m.fx.preset, (v) => { m.fx = { ...FX_PRESETS[v], preset: v }; changed(100); renderMusic(); }),
    slider('Lo-fi (vinil, fita, chiado)', m.fx.lofi, 0, 1, 0.01, (v) => { m.fx.lofi = v; m.fx.preset = null; changed(1000); }),
    slider('Espaço (reverb)', m.fx.space, 0, 1, 0.01, (v) => { m.fx.space = v; m.fx.preset = null; changed(1000); }),
    slider('Calor (saturação)', m.fx.warmth, 0, 1, 0.01, (v) => { m.fx.warmth = v; m.fx.preset = null; changed(1000); }),
    slider('Brilho', m.fx.bright, 0, 1, 0.01, (v) => { m.fx.bright = v; m.fx.preset = null; changed(1000); })));
}

// ------------------------------------------------------------------ VÍDEO
let previewCanvas, previewCtx, previewStart = performance.now();
function renderVideo() {
  const root = $('#tab-video'); root.innerHTML = '';
  const sc = state.scene;
  previewCanvas = h('canvas', { class: 'preview', width: 640, height: 360 });
  previewCtx = previewCanvas.getContext('2d');
  setPreviewAspect();
  root.append(h('div', { class: 'previewWrap' }, previewCanvas,
    chips(Object.keys(FORMATS).map((v) => ({ v, t: v })), state.aspect, (v) => { state.aspect = v; save(); setPreviewAspect(); renderVideo(); }, 'small')));

  root.append(card('Tema visual', chips(Object.keys(VISUAL_THEMES).map((v) => ({ v, t: themeName(v) })), null, (v) => {
    const th = VISUAL_THEMES[v](); state.scene = { bg: { ...th.bg, mediaId: sc.bg.mediaId }, layers: th.layers, fx: th.fx || [] }; save(); renderVideo();
  })));

  root.append(vfxCard());

  const file = h('input', { type: 'file', accept: 'image/*,video/*,.gif', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 300 * 1024 * 1024) { toast('Arquivo muito grande (máx. 300 MB).'); return; }
    const id = 'm' + Date.now();
    await db.set('media', id, { name: f.name, type: f.type, blob: f, added: Date.now() });
    sc.bg.mediaId = id; save(); await loadBg(); renderVideo();
  } });
  const lib = h('div', { class: 'medialib' });
  db.all('media').then((items) => {
    lib.append(h('button', { type: 'button', class: 'media' + (!sc.bg.mediaId ? ' on' : ''), onclick: async () => { sc.bg.mediaId = null; save(); await loadBg(); renderVideo(); } }, 'Degradê'));
    for (const [id, it] of items.sort((a, b) => b[1].added - a[1].added)) {
      const b = h('button', { type: 'button', class: 'media' + (sc.bg.mediaId === id ? ' on' : ''), title: it.name, onclick: async () => { sc.bg.mediaId = id; save(); await loadBg(); renderVideo(); } },
        h('span', {}, (it.type || '').startsWith('video') ? '🎞️' : /gif/.test(it.type) ? '🌀' : '🖼️'), h('small', {}, it.name.slice(0, 18)));
      const del = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Remover', onclick: async (e) => {
        e.stopPropagation(); if (!confirmInline(it.name)) return; await db.del('media', id); if (sc.bg.mediaId === id) { sc.bg.mediaId = null; await loadBg(); } save(); renderVideo(); } }, '✕');
      lib.append(h('div', { class: 'mwrap' }, b, del));
    }
  });
  const bg = sc.bg;
  const bgCh = () => save();
  root.append(card('Fundo: imagem, GIF ou clipe',
    h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, '＋ Escolher arquivo'), file,
      h('span', { class: 'hint' }, background.kind !== 'none' ? `${background.name} (${{ image: 'imagem', gif: 'GIF', video: 'clipe' }[background.kind]})` : 'Sem arquivo: degradê animado')),
    lib,
    h('p', { class: 'hint' }, 'Use só imagens/clipes seus ou de licença livre (CC0). GIFs e clipes são ajustados para fechar o loop; clipes ganham uma transição suave no ponto de emenda.'),
    select('Enquadramento', [{ v: 'cover', t: 'Preencher' }, { v: 'contain', t: 'Caber inteiro' }, { v: 'contain-blur', t: 'Caber + fundo desfocado' }], bg.fit, (v) => { bg.fit = v; bgCh(); }),
    !bg.mediaId ? h('div', { class: 'row' }, color('Cor A', bg.gradA, (v) => { bg.gradA = v; bgCh(); }), color('Cor B', bg.gradB, (v) => { bg.gradB = v; bgCh(); })) : null,
    slider('Zoom lento (Ken Burns)', bg.zoom, 0, 1, 0.01, (v) => { bg.zoom = v; bgCh(); }),
    slider('Pulso com os graves', bg.pulse, 0, 1, 0.01, (v) => { bg.pulse = v; bgCh(); }),
    slider('Vibração suave', bg.shake, 0, 1, 0.01, (v) => { bg.shake = v; bgCh(); }),
    slider('Escurecer', bg.darken, 0, 1, 0.01, (v) => { bg.darken = v; bgCh(); }),
    slider('Desfoque', bg.blur, 0, 1, 0.01, (v) => { bg.blur = v; bgCh(); }),
    h('div', { class: 'row' }, color('Tom de cor', bg.tint, (v) => { bg.tint = v; bgCh(); })),
    slider('Intensidade do tom', bg.tintAmt, 0, 1, 0.01, (v) => { bg.tintAmt = v; bgCh(); }),
    slider('Vinheta', bg.vignette, 0, 1, 0.01, (v) => { bg.vignette = v; bgCh(); }),
    slider('Grão de filme', bg.grain, 0, 1, 0.01, (v) => { bg.grain = v; bgCh(); })));

  const addSel = h('select', { 'aria-label': 'Adicionar efeito' }, Object.entries(LAYER_TYPES).map(([v, t]) => h('option', { value: v }, t.name)));
  root.append(card('Efeitos que reagem ao som',
    h('div', { class: 'row' }, addSel, h('button', { class: 'btn', type: 'button', onclick: () => { sc.layers.push(newLayer(addSel.value)); save(); renderVideo(); } }, 'Adicionar')),
    h('p', { class: 'hint' }, 'Combine quantos quiser. A ordem da lista é a ordem de desenho (o último fica por cima).'),
    h('div', { class: 'layers' }, sc.layers.map((ly, i) => layerEditor(ly, i)))));
}

let vfxGroup = 'Cor';
function vfxCard() {
  const sc = state.scene; if (!sc.fx) sc.fx = [];
  const tiles = h('div', { class: 'vfxgrid' }, Object.entries(VFX_TYPES).filter(([, d]) => d.group === vfxGroup).map(([type, d]) => {
    const has = sc.fx.find((x) => x.type === type);
    return h('button', { type: 'button', class: 'vfxtile' + (has?.on ? ' on' : ''), onclick: () => {
      if (has) has.on = !has.on; else sc.fx.push(newVfx(type));
      save(); renderVideo();
    } }, h('span', {}, d.icon), h('small', {}, d.name));
  }));
  const active = sc.fx.map((o, i) => {
    const d = VFX_TYPES[o.type];
    const ctrls = d.controls.map((c) => {
      if (c.type === 'color') return color(c.label, o[c.key], (v) => { o[c.key] = v; save(); });
      if (c.type === 'select') return select(c.label, c.options, o[c.key], (v) => { o[c.key] = v; save(); });
      const fmt = c.max > 3 ? (v) => String(v) : c.key === 'speed' ? (v) => v.toFixed(1) + '×' : undefined;
      return slider(c.label, o[c.key], c.min, c.max, c.step, (v) => { o[c.key] = v; save(); }, fmt);
    });
    const move = (dd) => { const j = i + dd; if (j < 0 || j >= sc.fx.length) return; [sc.fx[i], sc.fx[j]] = [sc.fx[j], sc.fx[i]]; save(); renderVideo(); };
    return h('div', { class: 'layer' + (o.on ? '' : ' off') },
      h('div', { class: 'lhead' },
        toggle(d.icon + ' ' + d.name, o.on, (v) => { o.on = v; save(); renderVideo(); }),
        h('div', { class: 'lbtns' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Subir', onclick: () => move(-1) }, '↑'),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Descer', onclick: () => move(1) }, '↓'),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Remover', onclick: () => { sc.fx.splice(i, 1); save(); renderVideo(); } }, '✕'))),
      h('div', { class: 'grid2' }, ctrls));
  });
  return card('Efeitos de vídeo',
    h('p', { class: 'hint' }, 'Filtros, luz, movimento de câmera e estilos retrô aplicados ao vídeo inteiro. Toque para ligar e ajuste abaixo. Tudo continua fechando o loop.'),
    chips(VFX_GROUPS.map((g) => ({ v: g, t: g })), vfxGroup, (v) => { vfxGroup = v; renderVideo(); }, 'small'),
    tiles,
    sc.fx.length ? h('div', { class: 'layers' }, active) : null,
    sc.fx.length ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { sc.fx = []; save(); renderVideo(); } }, 'Remover todos os efeitos') : null);
}

function themeName(v) { return { chuva: 'Chuva', calmo: 'Calmo', lofi: 'Lo-fi', classico: 'Clássico', meditacao: 'Meditação', fogo: 'Fogo', noite: 'Noite', romantico: 'Romântico', moksha: 'Moksha (dourado)' }[v] || v; }

function layerEditor(ly, i) {
  const sc = state.scene;
  const def = LAYER_TYPES[ly.type];
  const ch = () => save();
  const ctrls = [...COMMON_CONTROLS, ...def.extra].map((c) => {
    if (c.type === 'color') return color(c.label, ly[c.key], (v) => { ly[c.key] = v; ch(); });
    if (c.type === 'check') return toggle(c.label, !!ly[c.key], (v) => { ly[c.key] = v; ch(); });
    if (c.type === 'select') return select(c.label, c.options, ly[c.key], (v) => { ly[c.key] = v; ch(); });
    if (c.type === 'text') return h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, c.label), h('textarea', { rows: 2, value: ly[c.key] || '', oninput: (e) => { ly[c.key] = e.target.value; ch(); } }));
    const fmt = c.max > 2 ? (v) => String(v) : undefined;
    return slider(c.label, ly[c.key], c.min, c.max, c.step, (v) => { ly[c.key] = v; ch(); }, fmt);
  });
  const move = (d) => { const j = i + d; if (j < 0 || j >= sc.layers.length) return; [sc.layers[i], sc.layers[j]] = [sc.layers[j], sc.layers[i]]; save(); renderVideo(); };
  return h('div', { class: 'layer' + (ly.on ? '' : ' off') },
    h('div', { class: 'lhead' },
      toggle(def.name, ly.on, (v) => { ly.on = v; ch(); renderVideo(); }),
      h('div', { class: 'lbtns' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Subir', onclick: () => move(-1) }, '↑'),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Descer', onclick: () => move(1) }, '↓'),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Remover', onclick: () => { sc.layers.splice(i, 1); save(); renderVideo(); } }, '✕'))),
    h('details', {}, h('summary', {}, 'Ajustar'), h('div', { class: 'grid2' }, ctrls)));
}

function setPreviewAspect() {
  if (!previewCanvas) return;
  const [w, hgt] = { '16:9': [640, 360], '9:16': [360, 640], '1:1': [480, 480] }[state.aspect || '16:9'];
  previewCanvas.width = w * 1.5; previewCanvas.height = hgt * 1.5;
  previewCanvas.dataset.aspect = state.aspect;
}

const EMPTY_FD = { f: 0, bands: new Float32Array(64), peaks: new Float32Array(64), wave: new Float32Array(256), level: 0, bass: 0 };
function drawPreview() {
  requestAnimationFrame(drawPreview);
  if (currentTab !== 'video' || !previewCanvas || document.hidden) return;
  const L = previewAn?.L || engine.n / SR;
  const t = engine.playing ? engine.position() : ((performance.now() - previewStart) / 1000) % L;
  const fd = previewAn && Math.abs(previewAn.L - engine.loopSamples(state) / SR) < 0.01 ? frameAt(previewAn, t) : EMPTY_FD;
  drawScene(previewCtx, previewCanvas.width, previewCanvas.height, t, L, fd, state.scene, background.previewLayers(t, L));
}

async function loadBg() {
  const id = state.scene.bg.mediaId;
  if (!id) { background.dispose(); return; }
  try {
    const it = await db.get('media', id);
    if (!it) { state.scene.bg.mediaId = null; background.dispose(); return; }
    const f = it.blob instanceof File ? it.blob : new File([it.blob], it.name, { type: it.type });
    await background.load(f);
  } catch (e) { console.error(e); toast('Não consegui abrir a mídia: ' + e.message); background.dispose(); }
}

// ------------------------------------------------------------------ EDITOR (linha do tempo)
const timeline = new Timeline(engine);
let selClipId = null, selTrackId = null, playhead = 0;

function tlState() {
  if (!state.timeline) state.timeline = emptyTimeline();
  const tl = state.timeline;
  if (tl.key === undefined) tl.key = 0;
  if (!tl.bpm) tl.bpm = 70;
  return tl;
}

function setBusy(on) { $('#busy').classList.toggle('show', on || engine.busy > 0); }

async function tlPlay(from = playhead) {
  const tl = tlState();
  if (!tl.clips.length) { toast('Adicione sons ou músicas na linha do tempo primeiro.'); return; }
  if (engine.playing) engine.stop(0.3);
  const btn = $('#tlPlay'); btn?.classList.add('loading');
  setBusy(true);
  try {
    await timeline.play(tl, Math.min(from, Math.max(0, totalLen(tl) - 0.1)), () => {
      if (tl.loopAll && currentTab === 'editor') tlPlay(0); else { playhead = 0; updateTlButtons(); }
    });
  } catch (e) { console.error(e); toast('Erro ao tocar: ' + e.message); }
  setBusy(false); btn?.classList.remove('loading');
  updateTlButtons();
}
function tlStop() { if (timeline.playing) playhead = timeline.position() ?? playhead; timeline.stop(); updateTlButtons(); }
function updateTlButtons() {
  const b = $('#tlPlay'); if (!b) return;
  b.textContent = timeline.playing ? '⏸ Pausar' : '▶ Tocar';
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
  const listY = $('.blist', root)?.scrollTop || 0;
  root.innerHTML = '';
  if (!selTrackId || !tl.tracks.find((t) => t.id === selTrackId)) selTrackId = tl.tracks[0]?.id;
  const top = h('div', { class: 'sttop' }, transportCard(tl), timelineCard(tl, scrollX));
  const insp = h('div', { class: 'stinsp' });
  if (!tl.clips.length) insp.append(startCard(tl));
  const c = tl.clips.find((x) => x.id === selClipId);
  if (c) insp.append(inspector(c));
  else if (selTrackId) insp.append(trackCard(tl));
  root.append(h('div', { class: 'studio' }, top, browserPanel(tl), insp));
  requestAnimationFrame(() => { const l = $('.blist', root); if (l) l.scrollTop = listY; });
  updateTlButtons();
}

function transportCard(tl) {
  const T = totalLen(tl);
  const instClips = tl.clips.filter((c) => c.kind === 'inst');
  const mismatch = instClips.some((c) => c.inst.key !== tl.key || c.inst.bpm !== tl.bpm);
  return card(null,
    h('div', { class: 'row tlbar' },
      h('button', { id: 'tlPlay', class: 'btn primary small', type: 'button', onclick: () => (timeline.playing ? tlStop() : tlPlay()) }, '▶ Tocar'),
      h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Voltar ao início', onclick: () => { const was = timeline.playing; tlStop(); playhead = 0; if (was) tlPlay(0); else renderEditor(); } }, '⏮'),
      h('span', { id: 'tlTime', class: 'tltime' }, `${fmtTime(playhead)} / ${fmtTime(T)}`),
      toggle('Repetir tudo', tl.loopAll, (v) => { tl.loopAll = v; save(); }),
      h('span', { class: 'grow' }),
      h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'Tom'),
        h('select', { 'aria-label': 'Tom do projeto', onchange: (e) => { tl.key = +e.target.value; tlChanged(); } }, KEYS.map((k, i) => h('option', { value: i, selected: i === tl.key }, k)))),
      h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'BPM'),
        h('input', { type: 'number', min: 40, max: 160, step: 1, value: tl.bpm, 'aria-label': 'Andamento do projeto', onchange: (e) => { tl.bpm = Math.max(40, Math.min(160, Math.round(+e.target.value || 70))); tlChanged(); } }))),
    h('div', { class: 'row' },
      h('label', { class: 'ctl zoom' }, h('span', { class: 'lbl' }, 'Zoom'), h('input', { type: 'range', min: 1, max: 40, step: 0.5, value: tl.zoom, oninput: (e) => { tl.zoom = +e.target.value; save(); renderEditor(); } })),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { fitZoom(tl); tlChanged(); } }, '↔ Ajustar'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { tl.tracks.push({ id: newId(), name: 'Faixa ' + (tl.tracks.length + 1), vol: 1, mute: false }); tlChanged(); } }, '＋ Faixa')),
    h('div', { class: 'row' },
      toggle('Automação', !!ed.auto, (v) => { ed.auto = v ? ed.auto || 'vol' : null; renderEditor(); }),
      ed.auto ? chips(Object.entries(AUTO_PARAMS).map(([v, p]) => ({ v, t: p.name })), ed.auto, (v) => { ed.auto = v; renderEditor(); }, 'small') : null,
      ed.auto ? h('span', { class: 'hint' }, `Faixa: ${tl.tracks.find((t) => t.id === selTrackId)?.name}. Toque na curva para criar um ponto, arraste para mover, toque num ponto sem arrastar para apagar.`) : null),
    mismatch ? h('div', { class: 'row' }, h('span', { class: 'hint' }, 'Alguns instrumentos estão em outro tom ou andamento.'),
      h('button', { class: 'chip', type: 'button', onclick: () => { for (const c of instClips) { c.inst.key = tl.key; c.inst.bpm = tl.bpm; } tlChanged(); toast('Todos os instrumentos agora estão em ' + KEYS[tl.key] + ', ' + tl.bpm + ' BPM'); } }, 'Afinar todos com o projeto')) : null,
    h('p', { class: 'hint' }, 'Arraste sons do painel para uma faixa. Arraste um bloco para mover; puxe a borda ⟩ para repetir mais vezes. Toque na régua para tocar dali.'));
}

function timelineCard(tl, scrollX) {
  const T = totalLen(tl);
  const Z = tl.zoom, RH = rowH();
  const width = Math.max((T + 90) * Z, 900);
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300].find((s) => s * Z >= 60) || 600;
  const ruler = h('div', { class: 'ruler', style: `width:${width}px`, onclick: (e) => {
    const x = e.clientX - ruler.getBoundingClientRect().left;
    playhead = Math.max(0, x / Z);
    if (timeline.playing) tlPlay(playhead); else renderEditor();
  } });
  for (let s = 0; s * Z < width; s += step) ruler.append(h('span', { style: `left:${s * Z}px` }, fmtTime(s)));
  const barPx = (240 / tl.bpm) * Z;
  const lanes = h('div', { class: 'lanes', style: `width:${width}px;--bar:${barPx}px` });
  tl.tracks.forEach((tr, ti) => {
    const lane = h('div', { class: 'lane' + (tr.id === selTrackId ? ' sel' : '') + (tr.mute ? ' muted' : ''), style: `height:${RH}px`, 'data-track': tr.id,
      onclick: (e) => { if (e.target === lane) { selTrackId = tr.id; selClipId = null; renderEditor(); } } });
    lane.append(h('div', { class: 'thead' },
      h('button', { type: 'button', class: 'tname', onclick: () => { selTrackId = tr.id; selClipId = null; renderEditor(); } }, tr.name),
      h('button', { type: 'button', class: 'icon-btn mini', 'aria-label': tr.mute ? 'Ativar faixa' : 'Silenciar faixa', onclick: () => { tr.mute = !tr.mute; tlChanged(); } }, tr.mute ? '🔇' : '🔈')));
    for (const c of tl.clips.filter((x) => x.track === tr.id)) lane.append(clipEl(c, ti));
    lanes.append(lane);
    if (ed.auto && tr.id === selTrackId) lanes.append(autoLane(tl, tr, width));
  });
  lanes.append(h('div', { class: 'lane newlane', style: `height:${Math.round(RH * 0.75)}px`, 'data-track': 'new' }, h('span', {}, 'Solte aqui para criar uma faixa nova')));
  const head = h('div', { id: 'tlHead', class: 'tlhead', style: `left:${playhead * Z}px` });
  const scroll = h('div', { class: 'tlscroll' }, h('div', { class: 'tlinner', style: `width:${width}px` }, ruler, lanes, head));
  requestAnimationFrame(() => { scroll.scrollLeft = scrollX; });
  return h('section', { class: 'card tlcard' }, scroll);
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
  const label = (v) => key === 'vol' ? Math.round(v * 100) + '%' : key === 'lp' ? (lpFreq(v) >= 1000 ? (lpFreq(v) / 1000).toFixed(1) + ' kHz' : Math.round(lpFreq(v)) + ' Hz') : Math.round(v * 100) + '%';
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
  return h('div', { class: 'lane autolane', style: `height:${H}px` },
    h('div', { class: 'thead' }, h('span', { class: 'tname' }, '〰 ' + P.name), h('button', { type: 'button', class: 'icon-btn mini', 'aria-label': 'Apagar automação', title: 'Apagar automação', onclick: () => { tr.auto[key] = []; tlChanged(); } }, '✕'), tip),
    svg);
}

function startCard(tl) {
  return card('Comece por aqui',
    h('p', { class: 'hint' }, 'Arraste ambientes, efeitos e instrumentos do painel para as faixas, ou carregue um exemplo para ver como funciona.'),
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

function trackCard(tl) {
  const tr = tl.tracks.find((t) => t.id === selTrackId);
  return card(tr.name,
    h('input', { type: 'text', value: tr.name, maxlength: 24, onchange: (e) => { tr.name = e.target.value || tr.name; tlChanged(); } }),
    slider('Volume da faixa', tr.vol, 0, 1.5, 0.01, (v) => { tr.vol = v; save(); }),
    tl.tracks.length > 1 ? h('button', { class: 'btn ghost', type: 'button', onclick: () => {
      if (!confirmInline(tr.name)) return;
      tl.clips = tl.clips.filter((x) => x.track !== tr.id); tl.tracks = tl.tracks.filter((x) => x !== tr); selTrackId = null; tlChanged();
    } }, '✕ Remover faixa') : null);
}

// ---------- painel de sons (navegador estilo estúdio)
const ed = { auto: null, cat: 'amb', group: 'Água', theme: 'meditacao', fxGroup: 'Meditação', q: '', options: [], optQ: '', optBusy: null, optSrc: '' };
const libSeeds = new Map();
const rowH = () => (innerWidth >= 1000 ? 84 : 66);

function libSeed(key) { if (!libSeeds.has(key)) libSeeds.set(key, Math.floor(Math.random() * 1e9)); return libSeeds.get(key); }

function browserPanel(tl) {
  const cats = [['amb', '🌿', 'Ambientes'], ['fx', '✨', 'Efeitos'], ['inst', '🎻', 'Instrumentos'], ['mus', '🎹', 'Músicas'], ['mundo', '🌍', 'Sons do mundo'], ['meus', '🎙️', 'Meus áudios'], ['ai', '🤖', 'Assistente']];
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
      sub.append(chips([...new Set(SOUNDS.map((s) => s.group))].map((g) => ({ v: g, t: g })), ed.group, (v) => { ed.group = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, 'Loops longos e contínuos: chuva, mar, vento, ruídos… Ficam ótimos repetidos por horas.'));
      for (const it of ambItems(ed.group)) list.append(libItem(it));
    } else if (ed.cat === 'fx') {
      sub.append(chips([...new Set(EFFECTS.map((s) => s.group))].map((g) => ({ v: g, t: g })), ed.fxGroup, (v) => { ed.fxGroup = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, 'Sons pontuais que aparecem poucas vezes: um gongo a cada minuto, um trovão distante, uma transição.'));
      for (const it of fxItems(ed.fxGroup)) list.append(libItem(it));
    } else if (ed.cat === 'inst') {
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
    } else {
      list.append(optionsPanel(tl), aiCard());
    }
  }
  fillList();
  return h('aside', { class: 'browser card' }, h('h3', {}, 'Sons'), search, tabs, sub, list);
}

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function ambItems(group) {
  return SOUNDS.filter((s) => !group || s.group === group).map((s) => ({ key: 'amb:' + s.id, icon: s.icon, name: s.name, sub: s.group + ' · loop', tags: 'ambiente natureza',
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
function musItems() {
  const out = Object.entries(STYLES).map(([id, st]) => ({ key: 'mus:' + id, icon: '🎹', name: st.name, sub: st.uso, tags: 'música completa', reroll: true,
    make: (t, s) => newMusicClip(defaultMusic(id, libSeed('mus:' + id)), t, s) }));
  out.unshift({ key: 'mus:aba', icon: '🎼', name: 'Música da aba Música', sub: STYLES[state.music.style].name, make: (t, s) => newMusicClip(state.music, t, s) },
    { key: 'mus:mix', icon: '🎚️', name: 'Mistura atual da aba Sons', sub: state.presetName || 'Minha mistura', make: (t, s) => newMixClip(state, t, s) });
  return out;
}
function allLibItems(tl) {
  return [...ambItems(), ...fxItems(), ...Object.keys(LIBRARY).flatMap((th) => instItems(tl, th)), ...musItems()];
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
    it.onDelete ? h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Apagar ' + it.name, title: 'Apagar', onclick: (e) => { e.stopPropagation(); it.onDelete(); } }, '✕') : null,
    h('button', { class: 'icon-btn lbtn', type: 'button', 'aria-label': 'Adicionar ' + it.name, title: 'Adicionar à faixa selecionada',
      onclick: (e) => { e.stopPropagation(); addFromLib(it.make); } }, '＋'));
  libDraggable(row, it);
  return row;
}

async function audition(btn, clip) {
  if (auditionBtn === btn) { timeline.stopAudition(); btn.textContent = '▶'; auditionBtn = null; return; }
  if (auditionBtn) auditionBtn.textContent = '▶';
  auditionBtn = btn; btn.textContent = '…'; setBusy(true);
  try {
    const p = timeline.audition(clip);
    // espera a geração começar a tocar
    await new Promise((r) => setTimeout(r, 30));
    const done = p.then(() => { if (auditionBtn === btn) { btn.textContent = '▶'; auditionBtn = null; } });
    timeline.data(clip).then(() => { setBusy(false); if (auditionBtn === btn) btn.textContent = '■'; });
    await done;
  } catch (e) { console.error(e); toast('Não consegui gerar a prévia: ' + e.message); btn.textContent = '▶'; auditionBtn = null; }
  setBusy(false);
}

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
    if (worldAudio && worldAudio.dataset.t === it.title && !worldAudio.paused) { worldAudio.pause(); play.textContent = '▶'; return; }
    if (worldAudio) worldAudio.pause();
    worldAudio = new Audio(it.mp3 || it.url); worldAudio.dataset.t = it.title;
    worldAudio.onended = () => { play.textContent = '▶'; };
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
    ed.cat = 'meus'; ed.q = '';
    renderEditor(); if (currentTab !== 'editor') showTab('editor');
  } catch (e) { toast('Não consegui ler este áudio: ' + e.message, 6000); }
  finally { setBusy(false); }
}

async function toggleRec() {
  if (rec) { rec.mr.stop(); return; }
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
        await db.set('audio', id, { name: nm.value.trim() || p.name, type: p.type, blob: p.blob, duration: p.duration, license: lic.v, source: src.value.trim(), author: au.value.trim(), added: Date.now() });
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
        onDelete: async () => {
          if (tlState().clips.some((c) => c.ref === id)) { toast('Este áudio está na linha do tempo. Apague os blocos primeiro.'); return; }
          if (!confirmInline(it.name)) return;
          await db.del('audio', id); renderEditor();
        } }));
    }
    if (!items.length) list.append(h('p', { class: 'hint' }, 'Nenhum áudio ainda.'));
  });
  return wrap;
}

/** O projeto usa gravações reais (CC0) da pasta samples/? */
function usesRealSamples() {
  const js = JSON.stringify({ tl: state.timeline, m: state.music });
  const realKits = Object.entries(KITS).filter(([, k]) => /^r[A-Z]/.test(Object.keys(k.p[0])[0])).map(([id]) => id);
  return /"inst":"r[A-Z]|"ref":"s[A-Z]/.test(js) || realKits.some((k) => js.includes(`"kit":"${k}"`)) || /"style":"(mantra|jazzReal|bluesReal|reggae|classica)"/.test(js);
}
const SAMPLES_NOTE = 'Gravações de instrumentos 🎙️: bibliotecas CC0 (domínio público) VCSL e VSCO 2 CE (Versilian Studios) e FreePats — uso livre, inclusive comercial, sem atribuição obrigatória.';

async function licenseText() {
  const items = await db.all('audio');
  const lines = ['REGISTRO DE LICENÇAS — ' + (state.presetName || 'Projeto Brisa Lab'), '',
    'Música, instrumentos, sons de natureza e efeitos: gerados por síntese no Brisa Lab Studio (código original).', ''];
  if (usesRealSamples()) lines.push(SAMPLES_NOTE, '');
  if (items.length) lines.push('Áudios gravados ou importados:');
  for (const [, it] of items) lines.push(`- "${it.name}" (${fmtTime(it.duration)}) — ${LICENSES[it.license] || it.license}; origem: ${it.source || '—'}; autor: ${it.author || '—'}; adicionado em ${new Date(it.added).toLocaleDateString('pt-BR')}`);
  const media = await db.all('media');
  if (media.length) { lines.push('', 'Imagens e clipes de fundo (confirme que são seus ou CC0):'); for (const [, m] of media) lines.push(`- ${m.name}`); }
  return lines.join('\n');
}

// ---------- piano roll e sequenciador de bateria
let rollLen = 2;
function openRoll(c) {
  const k = c.inst;
  if (!Array.isArray(k.notes)) k.notes = notesFromAuto(k);
  const isKit = k.inst === 'kit';
  const steps = k.bars * 16;
  const base = 48 + (k.key || 0) + 12 * (k.oct || 0);
  const sc = SCALES[k.scale] || SCALES.major;
  const rows = isKit
    ? [...new Set([...Object.keys(KITS[k.kit]?.p[0] || {}), ...k.notes.filter((n) => n.drum).map((n) => n.drum), 'kick', 'snare', 'hat'])].map((d) => ({ drum: d, label: DRUM_NAMES[d] || d }))
    : Array.from({ length: 37 }, (_, i) => { const n = base + 36 - i; const pc = ((n - base) % 12 + 12) % 12; return { n, label: KEYS[n % 12] + (Math.floor(n / 12) - 1), inScale: sc.includes(pc), root: pc === 0 }; });
  const CW = 24, RH = isKit ? 30 : 18;
  const grid = h('div', { class: 'rollgrid', style: `width:${steps * CW}px;height:${rows.length * RH}px;--cw:${CW}px;--rh:${RH}px;--bar:${16 * CW}px;--beat:${4 * CW}px` });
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
        h('button', { class: 'btn', type: 'button', onclick: () => timeline.audition(c) }, '▶ Ouvir'),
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

// ajusta o zoom para a linha do tempo inteira caber na tela
function fitZoom(tl) {
  const w = Math.max(240, (document.querySelector('#tab-editor')?.clientWidth || innerWidth) - 40);
  tl.zoom = Math.max(1, Math.min(40, Math.floor((w / Math.max(10, totalLen(tl))) * 2) / 2));
}

function trackEnd(trackId) {
  const tl = tlState();
  return tl.clips.filter((c) => c.track === trackId).reduce((m, c) => Math.max(m, clipEnd(c)), 0);
}

function addClip(c) {
  const tl = tlState();
  tl.clips.push(c); selClipId = c.id; selTrackId = c.track;
  tlChanged();
  toast('Adicionado: ' + clipName(c) + ' (' + c.reps + '× ' + fmtTime(unitLen(c)) + ')');
}

function clipEl(c, trackIdx) {
  const tl = tlState(), Z = tl.zoom;
  const u = unitLen(c);
  const el = h('div', { class: 'clip k-' + c.kind + (c.id === selClipId ? ' sel' : ''), 'data-id': c.id,
    style: `left:${c.start * Z}px;width:${Math.max(8, u * c.reps * Z)}px;--u:${u * Z}px` },
  h('span', { class: 'cname' }, clipName(c)), h('span', { class: 'creps' }, '×' + c.reps),
  h('div', { class: 'grip', 'aria-label': 'Puxe para mudar as repetições' }, '⟩'));
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, start: c.start, reps: c.reps, ti: trackIdx, mode: e.target.classList.contains('grip') ? 'reps' : 'move', moved: false };
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / Z, dy = e.clientY - drag.y;
    if (Math.abs(e.clientX - drag.x) + Math.abs(dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    if (drag.mode === 'reps') {
      c.reps = Math.max(1, Math.round(drag.reps + dx / u));
      el.style.width = Math.max(8, u * c.reps * Z) + 'px';
      el.querySelector('.creps').textContent = '×' + c.reps;
    } else {
      let s = Math.max(0, Math.round((drag.start + dx) * 4) / 4);
      // ímã nas bordas de outros blocos
      for (const o of tl.clips) {
        if (o === c) continue;
        for (const edge of [o.start, clipEnd(o)]) if (Math.abs(edge - s) * Z < 10) s = edge;
        if (Math.abs(clipEnd(o) - (s + u * c.reps)) * Z < 10) s = clipEnd(o) - u * c.reps;
      }
      c.start = Math.max(0, s);
      el.style.left = c.start * Z + 'px';
      const ti = Math.max(0, Math.min(tl.tracks.length - 1, drag.ti + Math.round(dy / rowH())));
      el.style.transform = `translateY(${(ti - drag.ti) * rowH()}px)`;
      drag.newTi = ti;
    }
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved && d.mode === 'move' && d.newTi !== undefined) c.track = tl.tracks[d.newTi].id;
    selClipId = c.id; selTrackId = c.track;
    tlChanged();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return el;
}

function inspector(c) {
  const tl = tlState();
  const ch = (re = false) => { save(); if (re) renderEditor(); else updateClipView(c); };
  const reps = h('span', { class: 'repn' }, String(c.reps));
  const u = unitLen(c);
  const els = [
    h('div', { class: 'row' },
      h('span', { class: 'lbl' }, 'Repetições'),
      h('button', { class: 'icon-btn', type: 'button', onclick: () => { c.reps = Math.max(1, c.reps - 1); reps.textContent = c.reps; ch(true); } }, '−'),
      reps,
      h('button', { class: 'icon-btn', type: 'button', onclick: () => { c.reps++; reps.textContent = c.reps; ch(true); } }, '+'),
      h('span', { class: 'hint' }, `× ${fmtTime(u)} = ${fmtTime(u * c.reps)}`)),
    h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Começa em (segundos)'), h('input', { type: 'number', min: 0, step: 0.5, value: Math.round(c.start * 100) / 100, onchange: (e) => { c.start = Math.max(0, +e.target.value || 0); ch(true); } })),
    slider('Volume', c.vol, 0, 1.5, 0.01, (v) => { c.vol = v; ch(); }),
    slider('Entrada suave (fade in)', c.fadeIn, 0, 20, 0.5, (v) => { c.fadeIn = v; ch(); }, (v) => v + ' s'),
    slider('Saída suave (fade out)', c.fadeOut, 0, 20, 0.5, (v) => { c.fadeOut = v; ch(); }, (v) => v + ' s'),
  ];
  if (c.kind === 'som') {
    els.push(select('Duração de cada repetição', [10, 15, 20, 30, 45, 60, 90, 120].map((v) => ({ v, t: fmtTime(v) })), c.loopSec, (v) => { c.loopSec = +v; ch(true); }));
    els.push(h('details', { open: true }, h('summary', {}, 'Editar o som (altura, timbre, posição…)'), ...soundControls(c.ref, c.params, () => ch())));
  } else if (c.kind === 'inst') {
    const k = c.inst;
    const isKit = k.inst === 'kit';
    els.push(
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => { k.seed = Math.floor(Math.random() * 1e9); ch(); toast('Nova variação deste instrumento'); } }, '🎲 Nova variação'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { timeline.audition(c); } }, '▶ Ouvir só este'),
        h('button', { class: 'btn', type: 'button', onclick: () => openRoll(c) }, isKit ? '🥁 Editar batidas' : '🎹 Editar notas')),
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
      slider('Andamento (BPM)', k.bpm, 40, 160, 1, (v) => { k.bpm = v; ch(); }, (v) => v + ' BPM'),
      isKit ? null : slider('Altura (oitava)', k.oct, -2, 2, 1, (v) => { k.oct = v; ch(); }, (v) => (v > 0 ? '+' : '') + v),
      slider('Quantidade de notas', k.dens, 0.1, 0.95, 0.05, (v) => { k.dens = v; ch(); }),
      slider('Espaço (reverb)', k.space, 0, 1, 0.05, (v) => { k.space = v; ch(); }),
      slider('Brilho (timbre)', k.bright, 0, 1, 0.05, (v) => { k.bright = v; ch(); }),
      slider('Lo-fi (fita e vinil)', k.lofi, 0, 1, 0.05, (v) => { k.lofi = v; ch(); }),
      h('p', { class: 'hint' }, 'Mudanças são aplicadas quando você toca de novo.'));
  } else if (c.kind === 'audio') {
    els.push(slider('Intervalo entre as repetições', Math.max(c.every || 0, c.len), Math.ceil(c.len), Math.max(300, Math.ceil(c.len) + 60), 1, (v) => { c.every = v; ch(); }, (v) => fmtTime(v)),
      h('p', { class: 'hint' }, 'Com intervalo maior que a duração, o áudio toca, fica em silêncio e volta (bom para mantras e frases).'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => timeline.audition(c) }, '▶ Ouvir só este'));
  } else if (c.kind === 'efeito') {
    const minE = Math.ceil(effectLen(c.ref, c.params));
    els.push(
      slider('Intervalo entre as vezes', Math.max(c.every, minE), minE, 300, 1, (v) => { c.every = v; ch(); }, (v) => fmtTime(v)),
      h('p', { class: 'hint' }, `O efeito toca ${c.reps}× (uma vez a cada ${fmtTime(unitLen(c))}). Use "Repetições" para mudar quantas vezes.`),
      ...FX_CONTROLS.map((k) => slider(k.label, c.params[k.key] ?? k.def, k.min, k.max, k.step, (v) => { c.params[k.key] = v; ch(); }, FMT[k.fmt])),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => { c.seed = Math.floor(Math.random() * 1e6); ch(); timeline.audition(c); } }, '🎲 Variação'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => timeline.audition(c) }, '▶ Ouvir só este')));
  } else if (c.kind === 'musica') {
    const m = c.music;
    els.push(select('Estilo', Object.entries(STYLES).map(([v, st]) => ({ v, t: st.name })), m.style, (v) => { c.music = { ...defaultMusic(v), vol: m.vol }; ch(true); }),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { m.seed = Math.floor(Math.random() * 1e9); ch(); toast('Nova composição para este bloco'); } }, '🎲 Nova variação'),
      slider('Andamento (BPM)', m.bpm, 40, 140, 1, (v) => { m.bpm = v; ch(true); }, (v) => v + ' BPM'),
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
  els.push(h('div', { class: 'row' },
    h('button', { class: 'btn', type: 'button', onclick: () => { tlStop(); playhead = c.start; tlPlay(c.start); } }, '▶ Ouvir daqui'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => {
      const d = JSON.parse(JSON.stringify(c)); d.id = newId(); d.start = clipEnd(c); if (d.kind === 'som') d.seed = Math.floor(Math.random() * 1e6);
      tl.clips.push(d); selClipId = d.id; tlChanged(); } }, '⧉ Duplicar'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { tl.clips = tl.clips.filter((x) => x !== c); selClipId = null; tlChanged(); } }, '✕ Apagar')));
  return card(clipName(c), ...els);
}

function updateClipView(c) {
  // atualização leve sem redesenhar a tela inteira
  const T = totalLen(tlState());
  const t = $('#tlTime'); if (t) t.textContent = `${fmtTime(playhead)} / ${fmtTime(T)}`;
  const el = document.querySelector(`.clip[data-id="${c.id}"]`);
  if (el) {
    const Z = tlState().zoom, u = unitLen(c);
    el.style.width = Math.max(8, u * c.reps * Z) + 'px'; el.style.setProperty('--u', u * Z + 'px');
    el.querySelector('.cname').textContent = clipName(c);
  }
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
  if (p.visual && VISUAL_THEMES[p.visual]) { const th = VISUAL_THEMES[p.visual](); state.scene = { bg: { ...th.bg, mediaId: state.scene.bg.mediaId }, layers: th.layers, fx: th.fx || [] }; }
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
const exp = { durMin: 60, variations: 1, loud: -16, fadeIn: 0, fadeOut: 0, bits: 24, res: '1080p', fps: 30, direct: true };
let exporting = null;

function renderExport() {
  const root = $('#tab-exportar'); root.innerHTML = '';
  Object.assign(exp, state.exp || {});
  const fromTl = exp.source === 'timeline';
  const tlT = totalLen(tlState());
  const L = fromTl ? tlT : engine.loopSamples(state) / SR;
  const K = !fromTl && state.music.on ? exp.variations : 1;
  const block = L * K;
  const repeats = exp.durMin === 0 ? 1 : Math.max(1, Math.round((exp.durMin * 60) / block));
  const total = repeats * block;
  const ch = () => { state.exp = { ...exp }; save(); renderExport(); };
  const fmtSel = FORMATS[state.aspect || '16:9'];
  if (!fmtSel.sizes[exp.res]) exp.res = '1080p';

  root.append(card('O que exportar',
    chips([{ v: 'mixer', t: 'Mixer em loop (abas Sons + Música)' }, { v: 'timeline', t: 'Linha do tempo (aba Editor)' }], fromTl ? 'timeline' : 'mixer', (v) => { exp.source = v; ch(); }),
    fromTl && !tlT ? h('p', { class: 'warn' }, 'A linha do tempo está vazia. Monte seu som na aba Editor.') : null,
    fromTl && tlT > 1200 ? h('p', { class: 'warn' }, 'Linhas do tempo acima de 20 min usam muita memória; prefira repetir um trecho menor.') : null));
  root.append(card('Duração',
    select('Duração final', [{ v: 0, t: fromTl ? `A linha do tempo uma vez (${fmtTime(block)})` : `Só 1 loop (${fmtTime(block)})` }, ...[3, 10, 30, 60, 120, 180, 480, 600].map((v) => ({ v, t: v >= 60 ? v / 60 + ' hora' + (v > 60 ? 's' : '') : v + ' minutos' }))], exp.durMin, (v) => { exp.durMin = +v; ch(); }),
    !fromTl && state.music.on ? select('Variações da música', [1, 2, 3, 4, 6, 8].map((v) => ({ v, t: v === 1 ? '1 (repete o mesmo loop)' : `${v} variações (${fmtTime(L * v)} sem repetir)` })), exp.variations, (v) => { exp.variations = +v; ch(); }) : null,
    h('p', { class: 'hint' }, `Resultado: ${fmtTime(total)} — ${repeats}× um bloco de ${fmtTime(block)}. O fim emenda no começo sem corte.`),
    !fromTl && state.music.on && K === 1 && total > 600 ? h('p', { class: 'warn' }, 'Dica para o YouTube: em vídeos longos use 4 ou mais variações para o áudio não ficar repetitivo.') : null,
    select('Fade no início / fim', [{ v: '0/0', t: 'Sem fade (loop perfeito)' }, { v: '3/8', t: 'Entrada 3 s / saída 8 s' }, { v: '5/30', t: 'Entrada 5 s / saída 30 s' }], `${exp.fadeIn}/${exp.fadeOut}`, (v) => { const [a, b] = v.split('/').map(Number); exp.fadeIn = a; exp.fadeOut = b; ch(); })));

  const prog = h('div', { class: 'progress hidden' }, h('div', { class: 'pbar' }, h('i')), h('div', { class: 'ptext' }), h('button', { class: 'btn ghost', type: 'button', onclick: () => exporting?.abort() }, 'Cancelar'));
  root.append(card('Áudio WAV',
    select('Qualidade', [{ v: 24, t: '48 kHz · 24 bits (estúdio)' }, { v: 16, t: '48 kHz · 16 bits (menor)' }], exp.bits, (v) => { exp.bits = +v; ch(); }),
    h('p', { class: 'hint' }, `Tamanho aproximado: ${(total * SR * 2 * exp.bits / 8 / 1048576).toFixed(0)} MB`),
    h('button', { class: 'btn primary', type: 'button', onclick: () => doWav(repeats, K, prog) }, '⬇ Exportar WAV')));

  const sizes = Object.keys(fmtSel.sizes).map((v) => ({ v, t: `${v} (${fmtSel.sizes[v].join('×')})` }));
  root.append(card('Vídeo MP4',
    h('p', { class: 'hint' }, `Formato ${state.aspect} — mude na aba Vídeo.`),
    select('Resolução', sizes, exp.res, (v) => { exp.res = v; ch(); }),
    select('Quadros por segundo', [{ v: 30, t: '30 fps (recomendado)' }, { v: 60, t: '60 fps (mais suave, mais lento)' }, { v: 24, t: '24 fps (cinema)' }], exp.fps, (v) => { exp.fps = +v; ch(); }),
    'showSaveFilePicker' in window ? toggle('Salvar direto no disco (ideal para vídeos longos)', exp.direct, (v) => { exp.direct = v; ch(); }) : h('p', { class: 'hint' }, 'Neste navegador o vídeo fica na memória até baixar; para vídeos de horas use o Chrome/Edge no computador.'),
    h('input', { type: 'text', class: 'title', placeholder: 'Nome do arquivo', value: state.presetName || 'brisa-lab', id: 'vidName' }),
    h('button', { class: 'btn primary', type: 'button', onclick: () => doMp4(repeats, K, prog) }, '🎬 Exportar MP4'),
    h('p', { class: 'hint' }, `Desenha ${Math.round(block * exp.fps)} quadros uma vez e repete o bloco já codificado. Áudio AAC 48 kHz.`)));
  root.append(prog);
  root.append(card('Antes de publicar no YouTube', h('ul', { class: 'tips' },
    h('li', {}, 'Faça cada vídeo diferente: nova variação de música e de sons, outro fundo e outros efeitos.'),
    h('li', {}, 'Use 4+ variações em vídeos longos; evite subir o mesmo loop com títulos diferentes.'),
    h('li', {}, 'Use só imagens e clipes seus ou CC0, e guarde a origem (veja LICENCAS.md).'),
    h('li', {}, 'Título, descrição e capa feitos por você, explicando o propósito (dormir, estudar…).'),
    h('li', {}, 'Veja o LEIA-ME para o guia completo de monetização.'))));
  root.append(masterCard(), pubCard(), queueCard(), licensesCard(), backupCard());
}

async function buildBlocks(K, onPhase, signal) {
  let blocks;
  if (exp.source === 'timeline') {
    const tl = tlState();
    if (!tl.clips.length) throw new Error('A linha do tempo está vazia.');
    blocks = [await timeline.mixdown(tl, (k, n, c) => onPhase(`Gerando ${k}/${n}: ${clipName(c)}…`))];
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
  onPhase('Masterizando (compressor, limitador e volume final)…');
  await new Promise((r) => setTimeout(r, 0));
  lastMaster = masterBlocks(blocks, SR, { ...MASTER_DEFAULTS, ...(state.mastering || {}), target: exp.loud ?? -14 });
  onPhase(`Masterizado: ${lastMaster.after.toFixed(1)} LUFS, pico ${lastMaster.peak.toFixed(1)} dBTP`);
  return blocks;
}

function progUI(prog) {
  prog.classList.remove('hidden');
  const bar = prog.querySelector('.pbar i'), txt = prog.querySelector('.ptext');
  return ({ p, phase, eta }) => {
    if (p !== undefined) bar.style.width = (p * 100).toFixed(1) + '%';
    txt.textContent = phase + (eta ? ` · faltam ~${fmtTime(eta)}` : '');
  };
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function safeName(s) { return (s || 'brisa-lab').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-').toLowerCase() || 'brisa-lab'; }

async function doWav(repeats, K, prog, fname) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  try {
    const blocks = await buildBlocks(K, (phase) => ui({ phase, p: 0.3 }), exporting.signal);
    ui({ phase: 'Gerando WAV…', p: 0.8 });
    await new Promise((r) => setTimeout(r, 0));
    const blob = makeWav(blocks, SR, { repeats, bits: exp.bits, fadeIn: exp.fadeIn, fadeOut: exp.fadeOut });
    download(blob, safeName(fname || state.presetName) + '.wav');
    ui({ phase: 'WAV pronto ✓', p: 1 });
    exporting = null; return true;
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Erro: ' + e.message, 6000); } ui({ phase: e.name === 'AbortError' ? 'Cancelado' : 'Erro: ' + e.message }); }
  exporting = null; return false;
}

async function doMp4(repeats, K, prog, fname) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  const signal = exporting.signal;
  const name = safeName(fname || $('#vidName')?.value || state.presetName) + '.mp4';
  let writable = null;
  try {
    if (exp.direct && 'showSaveFilePicker' in window) {
      const handle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Vídeo MP4', accept: { 'video/mp4': ['.mp4'] } }] });
      writable = await handle.createWritable();
    }
    const { exportMp4 } = await import('./video/export.js');
    const blocks = await buildBlocks(K, (phase) => ui({ phase, p: 0 }), signal);
    const [W, H] = FORMATS[state.aspect || '16:9'].sizes[exp.res];
    const wasPlaying = engine.playing;
    const res = await exportMp4(blocks.map((audio) => ({ audio })), {
      width: W, height: H, fps: exp.fps, repeats, scene: state.scene, background, sr: SR,
      fadeIn: exp.fadeIn, fadeOut: exp.fadeOut, onProgress: ui, signal, writable, title: state.presetName,
    });
    if (res.blob) download(res.blob, name);
    ui({ phase: `Vídeo pronto ✓ (${res.codec.split('.')[0].toUpperCase()} + ${res.audio.toUpperCase()}, ${fmtTime(res.duration)})`, p: 1 });
    if (wasPlaying && !engine.playing) updatePlayer();
    exporting = null; return true;
  } catch (e) {
    if (e.name !== 'AbortError') { console.error(e); toast('Erro: ' + e.message, 8000); }
    ui({ phase: e.name === 'AbortError' ? 'Cancelado' : 'Erro: ' + e.message });
    try { await writable?.abort?.(); } catch {}
  }
  exporting = null; return false;
}


// ------------------------------------------------------------------ plano de exportação
function exportPlan() {
  const fromTl = exp.source === 'timeline';
  const L = fromTl ? totalLen(tlState()) : engine.loopSamples(state) / SR;
  const K = !fromTl && state.music.on ? exp.variations : 1;
  const block = L * K;
  const repeats = exp.durMin === 0 ? 1 : Math.max(1, Math.round((exp.durMin * 60) / Math.max(1, block)));
  return { fromTl, L, K, block, repeats, total: repeats * block };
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
    select('Volume alvo', TARGETS, exp.loud, (v) => { exp.loud = +v; state.exp = { ...exp }; ch(); }),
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
  if (p.fromTl) {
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
    usesRealSamples() ? '🎼 Música criada no Brisa Lab Studio com síntese original e gravações de instrumentos em domínio público (CC0).' : '🎼 Música e sons criados por síntese original (sem samples de terceiros) no Brisa Lab Studio.',
    '',
    tags.slice(0, 3).map((t) => '#' + t.replace(/\s+/g, '')).join(' '),
  ].filter((x) => x !== null).join('\n');
}

function thumbCanvas(pub) {
  const W = 1280, H = 720;
  const c = h('canvas', { width: W, height: H, class: 'thumb' });
  const ctx = c.getContext('2d');
  const L = previewAn?.L || engine.n / SR;
  const t = L * 0.37;
  const fd = previewAn ? frameAt(previewAn, t) : EMPTY_FD;
  drawScene(ctx, W, H, t, L, fd, state.scene, background.previewLayers(t, L));
  // faixa escura para o texto
  const pos = pub.pos || 'centro';
  const y0 = pos === 'topo' ? 0 : pos === 'baixo' ? H * 0.5 : H * 0.22;
  const g = ctx.createLinearGradient(0, y0, 0, y0 + H * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, H * 0.5);
  const text = (pub.thumb || (pub.title || state.presetName || '').split(/[|—–-]|\p{Extended_Pictographic}/u)[0]).trim().toUpperCase();
  ctx.textAlign = 'center'; ctx.fillStyle = pub.color || '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
  let size = 92; ctx.font = `700 ${size}px Georgia, serif`;
  const words = text.split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > W * 0.84 && cur) { lines.push(cur); cur = w; } else cur = tryL; }
  if (cur) lines.push(cur);
  while (lines.length > 3) { lines.pop(); }
  const cy = y0 + H * 0.25 - (lines.length - 1) * size * 0.55;
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, cy + i * size * 1.1));
  if (pub.sub) {
    ctx.font = `600 46px system-ui, sans-serif`;
    const tw = ctx.measureText(pub.sub).width + 50, by = cy + lines.length * size * 1.1 - 20;
    ctx.shadowBlur = 0; ctx.fillStyle = pub.accent || '#8fd3c7';
    ctx.beginPath(); ctx.roundRect?.(W / 2 - tw / 2, by - 6, tw, 64, 32); ctx.fill();
    ctx.fillStyle = '#0b1220'; ctx.fillText(pub.sub, W / 2, by + 42);
  }
  return c;
}

function pubCard() {
  const pub = (state.pub ||= {});
  const ch = () => save();
  const copy = (txt) => navigator.clipboard?.writeText(txt).then(() => toast('Copiado!')).catch(() => toast('Não consegui copiar'));
  const thumbWrap = h('div', { class: 'thumbwrap' });
  const redrawThumb = () => { thumbWrap.innerHTML = ''; thumbWrap.append(thumbCanvas(pub)); };
  const desc = h('textarea', { rows: 10, value: descriptionText() });
  const input = (label, key, ph, after) => h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label),
    h('input', { type: 'text', value: pub[key] || '', placeholder: ph, oninput: (e) => { pub[key] = e.target.value; ch(); after?.(); } }));
  let tT;
  const later = () => { clearTimeout(tT); tT = setTimeout(() => { redrawThumb(); desc.value = descriptionText(); }, 500); };
  setTimeout(redrawThumb, 50);
  return card('Kit de publicação (YouTube)',
    h('p', { class: 'hint' }, 'Título, capa, capítulos, descrição e tags prontos para copiar. Revise e personalize antes de publicar.'),
    input('Título do vídeo', 'title', 'Ex.: Chuva para Dormir — 8 Horas', later),
    h('p', { class: 'hint' }, `${(pub.title || '').length}/100 caracteres`),
    input('Para que serve (vai na descrição)', 'purpose', 'Ex.: chuva suave para adormecer rápido…', later),
    h('div', { class: 'grid2' },
      input('Texto da capa', 'thumb', 'Se vazio, usa o título', later),
      input('Selo da capa', 'sub', 'Ex.: 8 HORAS', later),
      select('Posição do texto', [{ v: 'centro', t: 'Centro' }, { v: 'topo', t: 'Topo' }, { v: 'baixo', t: 'Embaixo' }], pub.pos || 'centro', (v) => { pub.pos = v; ch(); later(); }),
      h('div', { class: 'row' }, color('Cor do texto', pub.color || '#ffffff', (v) => { pub.color = v; ch(); later(); }), color('Cor do selo', pub.accent || '#8fd3c7', (v) => { pub.accent = v; ch(); later(); }))),
    thumbWrap,
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: redrawThumb }, '↻ Atualizar capa'),
      h('button', { class: 'btn', type: 'button', onclick: () => { const cv = thumbWrap.querySelector('canvas'); cv.toBlob((b) => download(b, safeName(pub.title || state.presetName) + '-capa.jpg'), 'image/jpeg', 0.9); } }, '⬇ Baixar capa (1280×720)')),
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
    queue.push({ id: newId(), kind, name, state: JSON.parse(JSON.stringify(state)), exp: { ...exp, direct: false }, status: 'na fila' });
    saveQueue(); toast('Adicionado à fila: ' + name); renderExport();
  };
  return card('Fila de exportação',
    h('p', { class: 'hint' }, 'Guarde vários projetos como estão agora e exporte todos em sequência (deixe o computador ligado). Cada item baixa sozinho ao terminar.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: () => add('mp4') }, '＋ MP4 na fila'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => add('wav') }, '＋ WAV na fila')),
    queue.length ? list : h('p', { class: 'hint' }, 'A fila está vazia.'),
    queue.length ? h('button', { class: 'btn primary', type: 'button', disabled: queueRunning, onclick: runQueue }, queueRunning ? 'Exportando a fila…' : `▶ Exportar ${queue.length} ${queue.length > 1 ? 'itens' : 'item'}`) : null);
}

async function runQueue() {
  if (queueRunning || exporting) return;
  queueRunning = true;
  const orig = state, origExp = { ...exp };
  const prog = $('#tab-exportar .progress');
  try {
    for (const it of queue.filter((x) => x.status !== 'pronto ✓')) {
      it.status = 'exportando…'; saveQueue(); renderExportList();
      state = migrate(it.state); Object.assign(exp, it.exp, { direct: false });
      await loadBg();
      const p = exportPlan();
      const ok = it.kind === 'mp4' ? await doMp4(p.repeats, p.K, prog, it.name) : await doWav(p.repeats, p.K, prog, it.name);
      it.status = ok ? 'pronto ✓' : 'erro'; saveQueue(); renderExportList();
    }
  } finally {
    state = orig; Object.assign(exp, origExp); await loadBg();
    queueRunning = false; renderExport();
  }
}
function renderExportList() { const q = $('#tab-exportar .qlist'); if (!q) return; q.querySelectorAll('.qrow small').forEach((el, i) => { el.textContent = queue[i]?.status || ''; }); }

// ------------------------------------------------------------------ backup
function toB64(blob) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); }); }
async function fromB64(url) { return (await fetch(url)).blob(); }

function backupCard() {
  let withMedia = true;
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'brisa-lab-studio') throw new Error('Este arquivo não é um backup do Brisa Lab.');
      for (const [k, v] of data.presets || []) await db.set('presets', k, v);
      for (const m of data.media || []) await db.set('media', m.id, { ...m.meta, blob: await fromB64(m.data) });
      for (const a of data.audio || []) await db.set('audio', a.id, { ...a.meta, blob: await fromB64(a.data) });
      if (Array.isArray(data.queue)) { queue = data.queue; saveQueue(); }
      if (data.state) { state = migrate(data.state); await loadBg(); }
      afterLoad(); toast('Backup restaurado.');
    } catch (err) { toast('Não consegui restaurar: ' + err.message, 7000); }
  } });
  return card('Backup e restauração',
    h('p', { class: 'hint' }, 'Salve tudo num arquivo (projeto atual, seus presets, fila e, se quiser, imagens e áudios) para levar a outro aparelho ou guardar.'),
    toggle('Incluir imagens, clipes e áudios (arquivo maior)', withMedia, (v) => { withMedia = v; }),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: async () => {
        setBusy(true);
        try {
          const data = { app: 'brisa-lab-studio', v: 1, date: new Date().toISOString(), state, presets: await db.all('presets'), queue };
          if (withMedia) {
            data.media = await Promise.all((await db.all('media')).map(async ([id, m]) => ({ id, meta: { ...m, blob: undefined }, data: await toB64(m.blob) })));
            data.audio = await Promise.all((await db.all('audio')).map(async ([id, a]) => ({ id, meta: { ...a, blob: undefined }, data: await toB64(a.blob) })));
          }
          download(new Blob([JSON.stringify(data)], { type: 'application/json' }), 'brisa-backup-' + new Date().toISOString().slice(0, 10) + '.json');
        } catch (err) { toast('Erro no backup: ' + err.message); }
        setBusy(false);
      } }, '⬇ Baixar backup'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => file.click() }, '⬆ Restaurar backup'), file));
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
  const snap = JSON.stringify(state);
  if (snap === hist.last) return;
  if (hist.last) { hist.past.push(hist.last); if (hist.past.length > 80) hist.past.shift(); }
  hist.last = snap; hist.future = [];
  updUndo();
}
function restoreSnap(snap) {
  state = migrate(JSON.parse(snap)); hist.last = snap;
  db.set('kv', 'state', state).catch(console.warn);
  renderAll(); if (engine.playing) audioChanged(100);
  updUndo();
}
function undo() { if (!hist.past.length) { toast('Nada para desfazer'); return; } hist.future.push(hist.last); restoreSnap(hist.past.pop()); toast('Desfeito'); }
function redo() { if (!hist.future.length) { toast('Nada para refazer'); return; } hist.past.push(hist.last); restoreSnap(hist.future.pop()); toast('Refeito'); }
function updUndo() { const u = $('#undo'), r = $('#redo'); if (u) u.disabled = !hist.past.length; if (r) r.disabled = !hist.future.length; }

// ------------------------------------------------------------------ atalhos de teclado
const SHORTCUTS = [
  ['Espaço', 'Tocar / pausar (no Editor, a linha do tempo)'], ['Ctrl+Z', 'Desfazer'], ['Ctrl+Shift+Z ou Ctrl+Y', 'Refazer'],
  ['1 a 5', 'Trocar de aba'], ['Delete', 'Apagar o bloco selecionado'], ['Ctrl+D', 'Duplicar o bloco selecionado'],
  ['+ / −', 'Zoom da linha do tempo'], ['Home', 'Voltar ao início'], ['Esc', 'Fechar janelas / tirar seleção'], ['?', 'Mostrar esta ajuda'],
];
function onKey(e) {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
  if (typing || document.querySelector('.modal')) return;
  const tl = tlState();
  const sel = tl.clips.find((x) => x.id === selClipId);
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (currentTab === 'editor') (timeline.playing ? tlStop() : tlPlay()); else togglePlay(); return; }
  if (!mod && /^[1-5]$/.test(e.key)) { showTab(['mixer', 'musica', 'editor', 'video', 'exportar'][+e.key - 1]); return; }
  if (e.key === '?') { showHelp(); return; }
  if (currentTab !== 'editor') return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); tl.clips = tl.clips.filter((x) => x !== sel); selClipId = null; tlChanged(); toast('Bloco apagado (Ctrl+Z desfaz)'); }
  else if (mod && e.key.toLowerCase() === 'd' && sel) { e.preventDefault(); const d = JSON.parse(JSON.stringify(sel)); d.id = newId(); d.start = clipEnd(sel); tl.clips.push(d); selClipId = d.id; tlChanged(); }
  else if (e.key === '+' || e.key === '=') { tl.zoom = Math.min(40, tl.zoom * 1.25); tlChanged(); }
  else if (e.key === '-') { tl.zoom = Math.max(1, tl.zoom / 1.25); tlChanged(); }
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

// ------------------------------------------------------------------ tutorial inicial
const TOUR = [
  { tab: 'mixer', t: 'Bem-vindo ao Brisa Lab Studio 🌿', d: 'Aqui você cria som e vídeo em loop para dormir, estudar e meditar. Comece por um "Modelo pronto para o YouTube" ou ligue os sons que quiser.' },
  { tab: 'musica', t: 'Música composta por código', d: 'Escolha um estilo (lo-fi, raga, orquestra, gótico…), o tom, a afinação (440 ou 432 Hz) e os instrumentos. Toda variação é original.' },
  { tab: 'editor', t: 'Editor de estúdio', d: 'Arraste ambientes, efeitos, instrumentos e seus próprios áudios para as faixas. Use Automação para o som "respirar" e 🎹 Editar notas para mudar a melodia.' },
  { tab: 'video', t: 'Vídeo com efeitos', d: 'Escolha um fundo (imagem, GIF ou clipe), um tema visual e efeitos como luz, filtros e câmera. Tudo reage ao som e fecha o loop.' },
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
  currentTab = id;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + id));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
  if (id === 'video') { renderVideo(); schedulePreviewAnalysis(50); }
  if (id === 'exportar') renderExport();
  if (id === 'editor') renderEditor();
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderMixer(); renderMusic();
  if (currentTab === 'video') renderVideo();
  if (currentTab === 'exportar') renderExport();
  if (currentTab === 'editor') renderEditor();
  updatePlayer();
}

function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s };
  out.stems = { ...d.stems };
  for (const [k, v] of Object.entries(s.stems || {})) if (out.stems[k]) out.stems[k] = { ...out.stems[k], ...v, params: { ...out.stems[k].params, ...(v.params || {}) } };
  out.music = { ...d.music, ...(s.music || {}) };
  out.mastering = { ...MASTER_DEFAULTS, ...(s.mastering || {}) };
  out.pub = s.pub || {};
  out.timeline = s.timeline && Array.isArray(s.timeline.tracks) && s.timeline.tracks.length ? s.timeline : emptyTimeline();
  out.scene = { bg: { ...BG_DEFAULTS, ...(s.scene?.bg || {}) }, layers: (s.scene?.layers || d.scene.layers).filter((l) => LAYER_TYPES[l.type]).map((l) => ({ ...LAYER_TYPES[l.type].def, ...l })),
    fx: (s.scene?.fx || d.scene.fx || []).filter((x) => VFX_TYPES[x.type]).map((x) => ({ ...VFX_TYPES[x.type].def, ...x })) };
  return out;
}

async function init() {
  state = migrate(await db.get('kv', 'state').catch(() => null));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#play').addEventListener('click', togglePlay);
  $('#master').value = state.master;
  $('#master').addEventListener('input', (e) => { state.master = parseFloat(e.target.value); if (engine.master) engine.master.gain.setTargetAtTime(state.master, engine.ctx.currentTime, 0.05); save(); });
  document.addEventListener('keydown', onKey);
  $('#undo').addEventListener('click', undo); $('#redo').addEventListener('click', redo); $('#help').addEventListener('click', showHelp);
  hist.last = JSON.stringify(state); updUndo();
  renderAll();
  await loadBg();
  requestAnimationFrame(tickProgress);
  requestAnimationFrame(drawPreview);
  requestAnimationFrame(tickTimeline);
  persist();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => { if (!engine.playing) togglePlay(); });
    navigator.mediaSession.setActionHandler('pause', () => { if (engine.playing) togglePlay(); });
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
  }
  if (!globalThis.Tone) toast('Tone.js não carregou — a música não vai funcionar.');
  // prepara os sons do projeto em segundo plano: quando você tocar ▶ já está pronto
  const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 800));
  idle(() => engine.warm(state), { timeout: 2500 });
  if (!(await db.get('kv', 'tourDone').catch(() => true)) && !navigator.webdriver) setTimeout(() => startTour(0), 600);
}

init().catch((e) => { console.error(e); document.body.prepend(h('p', { class: 'warn' }, 'Erro ao iniciar: ' + e.message)); });

// para testes automatizados
globalThis.__brisa = { engine, timeline, get state() { return state; }, background, buildBlocks, exp, undo, redo, get queue() { return queue; }, runQueue, get lastMaster() { return lastMaster; }, startTour };
