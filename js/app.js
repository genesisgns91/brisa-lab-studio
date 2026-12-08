// Brisa Lab Studio — interface principal.
import { AudioEngine, applyGain, crossfadeInto } from './audio/engine.js';
import { SOUNDS, controlsFor, defaultParams } from './audio/nature.js';
import { STYLES, INSTRUMENTS, FX_PRESETS, PART_NAMES, KEYS, SR, SCALES, defaultMusic, loopSeconds } from './audio/music.js';
import { makeWav } from './audio/wav.js';
import { analyze, frameAt } from './video/analysis.js';
import { LAYER_TYPES, COMMON_CONTROLS, BG_DEFAULTS, newLayer, drawScene } from './video/visuals.js';
import { VFX_TYPES, VFX_GROUPS, newVfx } from './video/vfx.js';
import { Background } from './video/background.js';
import { FORMATS } from './video/export.js';
import { PRESETS, presetState, defaultState, VISUAL_THEMES } from './presets.js';
import { db, persist } from './db.js';
import { Timeline, emptyTimeline, newSoundClip, newMusicClip, newMixClip, newInstClip, newFxClip, clipName, unitLen, clipEnd, totalLen, newId } from './audio/timeline.js';
import { THEMES, LIBRARY, KITS, PATTERNS, instFromPreset, instName, localOptions } from './audio/instruments.js';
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
function save() { clearTimeout(saveT); saveT = setTimeout(() => db.set('kv', 'state', state).catch(console.warn), 400); }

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
    h('p', { class: 'hint' }, 'A música é composta por código a cada variação (original, sem samples de terceiros) e renderizada em loop perfeito.')));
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
  });
  lanes.append(h('div', { class: 'lane newlane', style: `height:${Math.round(RH * 0.75)}px`, 'data-track': 'new' }, h('span', {}, 'Solte aqui para criar uma faixa nova')));
  const head = h('div', { id: 'tlHead', class: 'tlhead', style: `left:${playhead * Z}px` });
  const scroll = h('div', { class: 'tlscroll' }, h('div', { class: 'tlinner', style: `width:${width}px` }, ruler, lanes, head));
  requestAnimationFrame(() => { scroll.scrollLeft = scrollX; });
  return h('section', { class: 'card tlcard' }, scroll);
}

function startCard(tl) {
  return card('Comece por aqui',
    h('p', { class: 'hint' }, 'Arraste ambientes, efeitos e instrumentos do painel para as faixas, ou carregue um exemplo para ver como funciona.'),
    h('button', { class: 'btn', type: 'button', onclick: () => {
      const [t1, t2, t3, t4] = tl.tracks.map((t) => t.id);
      tl.key = 2; tl.bpm = 64;
      const rain = newSoundClip('chuva', t1, 0); rain.reps = 6; rain.fadeIn = 5; rain.fadeOut = 8;
      const pad = newInstClip(instFromPreset({ ...LIBRARY.meditacao[5], theme: 'meditacao' }, tl, 11), t2, 0); pad.reps = 8; pad.fadeIn = 6;
      const fl = newInstClip(instFromPreset({ ...LIBRARY.indiano[0], theme: 'indiano' }, tl, 7), t3, 30); fl.reps = 4; fl.fadeIn = 3;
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
const ed = { cat: 'amb', group: 'Água', theme: 'meditacao', fxGroup: 'Meditação', q: '', options: [], optQ: '', optBusy: null, optSrc: '' };
const libSeeds = new Map();
const rowH = () => (innerWidth >= 1000 ? 84 : 66);

function libSeed(key) { if (!libSeeds.has(key)) libSeeds.set(key, Math.floor(Math.random() * 1e9)); return libSeeds.get(key); }

function browserPanel(tl) {
  const cats = [['amb', '🌿', 'Ambientes'], ['fx', '✨', 'Efeitos'], ['inst', '🎻', 'Instrumentos'], ['mus', '🎹', 'Músicas'], ['ai', '🤖', 'Assistente']];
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
      sub.append(chips(Object.entries(THEMES).map(([v, t]) => ({ v, t: t.icon + ' ' + t.name })), ed.theme, (v) => { ed.theme = v; fillList(); }, 'small'));
      list.append(h('p', { class: 'hint' }, `Frases em loop no tom ${KEYS[tl.key]} e ${tl.bpm} BPM do projeto, para tudo combinar. Use 🎲 para ouvir outra variação.`));
      for (const it of instItems(tl, ed.theme)) list.append(libItem(it));
    } else if (ed.cat === 'mus') {
      list.append(h('p', { class: 'hint' }, 'Músicas completas (vários instrumentos juntos), compostas por código.'));
      for (const it of musItems()) list.append(libItem(it));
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
function instItems(tl, theme) {
  return LIBRARY[theme].map((p) => {
    const key = 'inst:' + p.id;
    return { key, icon: THEMES[theme].icon, name: p.name, sub: instName(p) + ' · ' + PATTERNS[p.pat], tags: THEMES[theme].name + ' instrumento', reroll: true,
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
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { timeline.audition(c); } }, '▶ Ouvir só este')),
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
  } else if (c.kind === 'efeito') {
    const minE = Math.ceil(effectLen(c.ref, c.params));
    els.push(
      slider('Intervalo entre as vezes', Math.max(c.every, minE), minE, 300, 1, (v) => { c.every = v; ch(true); }, (v) => fmtTime(v)),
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
    select('Volume final', [{ v: -14, t: 'Padrão YouTube (≈ −14 LUFS)' }, { v: -16, t: 'Equilibrado (≈ −16)' }, { v: -20, t: 'Suave para dormir (≈ −20)' }, { v: -24, t: 'Bem baixo (≈ −24)' }], exp.loud, (v) => { exp.loud = +v; ch(); }),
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
  onPhase('Ajustando o volume final…');
  await new Promise((r) => setTimeout(r, 0));
  const g = AudioEngine.loudnessGain(blocks, exp.loud);
  blocks.forEach((b) => applyGain(b, g));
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

async function doWav(repeats, K, prog) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  try {
    const blocks = await buildBlocks(K, (phase) => ui({ phase, p: 0.3 }), exporting.signal);
    ui({ phase: 'Gerando WAV…', p: 0.8 });
    await new Promise((r) => setTimeout(r, 0));
    const blob = makeWav(blocks, SR, { repeats, bits: exp.bits, fadeIn: exp.fadeIn, fadeOut: exp.fadeOut });
    download(blob, safeName(state.presetName) + '.wav');
    ui({ phase: 'WAV pronto ✓', p: 1 });
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Erro: ' + e.message, 6000); } ui({ phase: e.name === 'AbortError' ? 'Cancelado' : 'Erro: ' + e.message }); }
  exporting = null;
}

async function doMp4(repeats, K, prog) {
  if (exporting) return;
  const ui = progUI(prog);
  exporting = new AbortController();
  const signal = exporting.signal;
  const name = safeName($('#vidName')?.value || state.presetName) + '.mp4';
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
  } catch (e) {
    if (e.name !== 'AbortError') { console.error(e); toast('Erro: ' + e.message, 8000); }
    ui({ phase: e.name === 'AbortError' ? 'Cancelado' : 'Erro: ' + e.message });
    try { await writable?.abort?.(); } catch {}
  }
  exporting = null;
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
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); togglePlay(); } });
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
}

init().catch((e) => { console.error(e); document.body.prepend(h('p', { class: 'warn' }, 'Erro ao iniciar: ' + e.message)); });

// para testes automatizados
globalThis.__brisa = { engine, timeline, get state() { return state; }, background, buildBlocks, exp };
