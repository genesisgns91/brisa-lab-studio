// Brisa Lab Studio — interface principal.
import { AudioEngine, applyGain, crossfadeInto } from './audio/engine.js';
import { SOUNDS } from './audio/nature.js';
import { STYLES, INSTRUMENTS, FX_PRESETS, PART_NAMES, KEYS, SR, defaultMusic, loopSeconds } from './audio/music.js';
import { makeWav } from './audio/wav.js';
import { analyze, frameAt } from './video/analysis.js';
import { LAYER_TYPES, COMMON_CONTROLS, BG_DEFAULTS, newLayer, drawScene } from './video/visuals.js';
import { Background } from './video/background.js';
import { FORMATS } from './video/export.js';
import { PRESETS, presetState, defaultState, VISUAL_THEMES } from './presets.js';
import { db, persist } from './db.js';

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
  const extra = snd.controls.map((c) => c.type === 'select'
    ? select(c.label, c.options, s.params[c.key], (v) => { s.params[c.key] = parseFloat(v); audioChanged(); })
    : slider(c.label, s.params[c.key], 0, 1, 0.05, (v) => { s.params[c.key] = v; audioChanged(800); }));
  tile.append(btn, vol, ...(extra.length ? [h('details', {}, h('summary', {}, 'Ajustes'), ...extra)] : []));
  return tile;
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
    const th = VISUAL_THEMES[v](); state.scene = { bg: { ...th.bg, mediaId: sc.bg.mediaId }, layers: th.layers }; save(); renderVideo();
  })));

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

function themeName(v) { return { chuva: 'Chuva', calmo: 'Calmo', lofi: 'Lo-fi', classico: 'Clássico', meditacao: 'Meditação', fogo: 'Fogo', noite: 'Noite', romantico: 'Romântico' }[v] || v; }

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

// ------------------------------------------------------------------ EXPORTAR
const exp = { durMin: 60, variations: 1, loud: -16, fadeIn: 0, fadeOut: 0, bits: 24, res: '1080p', fps: 30, direct: true };
let exporting = null;

function renderExport() {
  const root = $('#tab-exportar'); root.innerHTML = '';
  Object.assign(exp, state.exp || {});
  const L = engine.loopSamples(state) / SR;
  const K = state.music.on ? exp.variations : 1;
  const block = L * K;
  const repeats = exp.durMin === 0 ? 1 : Math.max(1, Math.round((exp.durMin * 60) / block));
  const total = repeats * block;
  const ch = () => { state.exp = { ...exp }; save(); renderExport(); };
  const fmtSel = FORMATS[state.aspect || '16:9'];
  if (!fmtSel.sizes[exp.res]) exp.res = '1080p';

  root.append(card('Duração',
    select('Duração final', [{ v: 0, t: `Só 1 loop (${fmtTime(block)})` }, ...[3, 10, 30, 60, 120, 180, 480, 600].map((v) => ({ v, t: v >= 60 ? v / 60 + ' hora' + (v > 60 ? 's' : '') : v + ' minutos' }))], exp.durMin, (v) => { exp.durMin = +v; ch(); }),
    state.music.on ? select('Variações da música', [1, 2, 3, 4, 6, 8].map((v) => ({ v, t: v === 1 ? '1 (repete o mesmo loop)' : `${v} variações (${fmtTime(L * v)} sem repetir)` })), exp.variations, (v) => { exp.variations = +v; ch(); }) : null,
    h('p', { class: 'hint' }, `Resultado: ${fmtTime(total)} — ${repeats}× um bloco de ${fmtTime(block)}. O fim emenda no começo sem corte.`),
    state.music.on && K === 1 && total > 600 ? h('p', { class: 'warn' }, 'Dica para o YouTube: em vídeos longos use 4 ou mais variações para o áudio não ficar repetitivo.') : null,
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
  if (!state.music.on || K <= 1) {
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
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderMixer(); renderMusic();
  if (currentTab === 'video') renderVideo();
  if (currentTab === 'exportar') renderExport();
  updatePlayer();
}

function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s };
  out.stems = { ...d.stems };
  for (const [k, v] of Object.entries(s.stems || {})) if (out.stems[k]) out.stems[k] = { ...out.stems[k], ...v, params: { ...out.stems[k].params, ...(v.params || {}) } };
  out.music = { ...d.music, ...(s.music || {}) };
  out.scene = { bg: { ...BG_DEFAULTS, ...(s.scene?.bg || {}) }, layers: (s.scene?.layers || d.scene.layers).filter((l) => LAYER_TYPES[l.type]).map((l) => ({ ...LAYER_TYPES[l.type].def, ...l })) };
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
globalThis.__brisa = { engine, get state() { return state; }, background, buildBlocks, exp };
