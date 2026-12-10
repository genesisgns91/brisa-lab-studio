// Brisa Lab Studio — Estúdio de instrumentos (inspirado no fluxo de canais + piano roll de DAWs).
// Canais de instrumento (amostras CC0 e síntese) e de percussão; passos de 1/16; piano roll;
// toca ao vivo no Tone.js e envia cada canal como um bloco de instrumento para a linha do tempo.
import { INSTRUMENTS, SCALES, makeInstrument, drumsFor } from './audio/music.js';
import { KITS, DRUM_NAMES, PATTERNS, THEMES, notesFromAuto } from './audio/instruments.js';
import { availableTypes } from './audio/inst-types.js';
import { preloadSamples, isSampleInst } from './audio/samples.js';
import { TUNING } from './audio/inst-defs.js';

const Tone = globalThis.Tone;
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const noteName = (n) => NOTAS[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const SCALE_PT = { major: 'Maior', minor: 'Menor', penta: 'Pentatônica maior', minorPenta: 'Pentatônica menor', dorian: 'Dórico', lydian: 'Lídio',
  mixolydian: 'Mixolídio', harmMinor: 'Menor harmônica', phrygian: 'Frígio', blues: 'Blues', japones: 'Japonesa (in)', hirajoshi: 'Hirajoshi',
  hijaz: 'Árabe (hijaz)', yaman: 'Raga yaman', bhairavi: 'Raga bhairavi', bhupali: 'Raga bhupali', malkauns: 'Raga malkauns' };
const IDEAS = ['melodia', 'lenta', 'gotas', 'arpejo', 'acordes', 'dedilhado', 'cascata', 'ostinato', 'baixo', 'walking', 'drone'];
const LENS = [[1, '1/16'], [2, '1/8'], [4, '1/4'], [8, '1/2'], [16, '1 compasso']];
const VELS = [[0.45, 'Suave'], [0.7, 'Média'], [0.95, 'Forte']];
const DRUM_ALL = Object.keys(DRUM_NAMES);
const clean = (s) => String(s || '').replace(/^🎙️\s*/, '');
let uid = 0;
const nid = () => Date.now().toString(36) + (uid++).toString(36);

function typeOf(inst) { return availableTypes().find((t) => t.insts.includes(inst)); }
function defaultBase(inst, key = 0) { const t = typeOf(inst); return (t?.bass ? 36 : t?.drone ? 48 : 60) + key; }
function newInstChannel(inst, key) {
  const t = typeOf(inst);
  return { id: nid(), kind: 'inst', inst, name: clean(INSTRUMENTS[inst] || inst), icon: t?.icon || '🎵', vol: 0.8, mute: false, solo: false, base: defaultBase(inst, key), len: t?.bass ? 2 : 2, notes: [] };
}
function newKitChannel(kit, bars, fill = true) {
  const K = KITS[kit] || KITS.lofi;
  const p = K.p[0];
  const notes = [];
  if (fill) for (let b = 0; b < bars; b++) { const pp = K.p[b % K.p.length]; for (const [d, str] of Object.entries(pp)) [...str].forEach((x, i) => { if (x === 'x') notes.push({ s: b * 16 + i, drum: d, v: 0.8 }); }); }
  return { id: nid(), kind: 'kit', kit, name: K.name, icon: '🥁', vol: 0.8, mute: false, solo: false, pieces: [...new Set(K.p.flatMap((x) => Object.keys(x)))], notes, len: 1, base: 60 };
}
function newPattern(n, tl) {
  const piano = INSTRUMENTS.rPiano ? 'rPiano' : 'piano';
  return { id: nid(), name: 'Padrão ' + n, bpm: tl?.bpm || 72, bars: 2, key: tl?.key || 0, scale: 'major', swing: 0, space: 0.35, tune: 440,
    ch: [newInstChannel(piano, tl?.key || 0), newKitChannel('boombapReal', 2, false)] };
}

export function openStudio(api) {
  const { h, state, engine, save, toast, stopPreviews } = api;
  if (!state.studio || !state.studio.patterns?.length) state.studio = { patterns: [newPattern(1, api.tlState())], cur: 0 };
  const S = state.studio;
  const ui = { sel: null, page: 0, len: 2, vel: 0.7, scaleOnly: false, idea: 'melodia', reps: 'min1', where: 'inicio', picker: null };
  const P = () => S.patterns[Math.min(S.cur, S.patterns.length - 1)];
  const changed = () => save();

  // ------------------------------------------------------------ som ao vivo
  const live = { g: null, players: new Map(), loading: new Set(), timer: 0, raf: 0, playing: false, step: 0, nextT: 0, marks: [], shown: -1 };
  const withLive = (fn) => {
    const lc = engine.toneCtx; const prev = Tone.getContext();
    if (lc && prev !== lc) Tone.setContext(lc);
    try { return fn(); } finally { if (lc && prev !== lc) Tone.setContext(prev); }
  };
  async function ensureGraph() {
    const ctx = engine.ensureCtx();
    if (ctx.state !== 'running') await ctx.resume();
    const p = P();
    if (!live.g) {
      live.g = withLive(() => {
        const out = new Tone.Gain(0.55);
        out.connect(engine.limiter);
        const rev = new Tone.Reverb({ decay: 1.2 + p.space * 7, preDelay: 0.02, wet: 1 });
        const ret = new Tone.Gain(0.1 + p.space * 0.8);
        rev.connect(ret); ret.connect(out);
        return { out, rev, ret, space: p.space };
      });
      await live.g.rev.ready;
    }
    if (live.g.space !== p.space) { live.g.space = p.space; live.g.ret.gain.value = 0.1 + p.space * 0.8; }
    return ctx;
  }
  function player(ch) {
    if (!live.g) return null;
    const p = P();
    const key = ch.kind === 'kit' ? 'kit' : ch.inst;
    const cur = live.players.get(ch.id);
    if (cur && cur.key === key) { cur.g.gain.value = ch.vol; return cur; }
    if (cur) { try { cur.g.disconnect(); } catch {} live.players.delete(ch.id); }
    const drums = ch.kind === 'kit' ? ch.pieces.filter((d) => /^r[A-Z]/.test(d)) : [];
    const need = ch.kind === 'kit' ? drums : isSampleInst(ch.inst) ? [ch.inst] : [];
    const lk = key + '|' + need.join(',');
    if (need.length && !live.loading.has('ok:' + lk)) {
      if (!live.loading.has(lk)) {
        live.loading.add(lk);
        preloadSamples(ch.kind === 'kit' ? [] : need, drums).then(() => live.loading.add('ok:' + lk)).catch((e) => toast('Não consegui carregar as amostras: ' + e.message)).finally(() => live.loading.delete(lk));
      }
      return null;
    }
    const L = p.bars * 4 * 60 / p.bpm;
    const made = withLive(() => {
      const g = new Tone.Gain(ch.vol);
      g.connect(live.g.out); g.connect(live.g.rev);
      const play = ch.kind === 'kit' ? drumsFor(g) : makeInstrument(ch.inst, L, g);
      return { key, g, play };
    });
    live.players.set(ch.id, made);
    return made;
  }
  async function preview(ch, n, d = 0.6, v = 0.75) {
    try {
      const ctx = await ensureGraph();
      let pl = player(ch);
      if (!pl) { for (let i = 0; i < 40 && !pl; i++) { await new Promise((r) => setTimeout(r, 100)); pl = player(ch); } }
      if (!pl) return;
      TUNING.a4 = P().tune || 440;
      withLive(() => (ch.kind === 'kit' ? pl.play(n, ctx.currentTime + 0.03, v) : pl.play(n, ctx.currentTime + 0.03, d, v)));
    } catch (e) { console.warn(e); }
  }
  const audible = (p, ch) => !ch.mute && (!p.ch.some((c) => c.solo) || ch.solo);
  function tick() {
    const ctx = engine.ctx; const p = P(); const steps = p.bars * 16;
    TUNING.a4 = p.tune || 440;
    withLive(() => {
      while (live.nextT < ctx.currentTime + 0.18) {
        const s16 = 60 / p.bpm / 4;
        const st = live.step % steps;
        const t = live.nextT + (st % 2 === 1 ? s16 * (p.swing || 0) * 0.5 : 0);
        for (const ch of p.ch) {
          if (!audible(p, ch)) continue;
          const pl = player(ch); if (!pl) continue;
          for (const nt of ch.notes) {
            if (nt.s !== st) continue;
            try { if (ch.kind === 'kit') pl.play(nt.drum, t, nt.v ?? 0.8); else pl.play(nt.n, t, Math.max(1, nt.d || 1) * s16, nt.v ?? 0.7); } catch (e) { console.warn(e); }
          }
        }
        live.marks.push([live.nextT, st]);
        if (live.marks.length > 64) live.marks.splice(0, 32);
        live.nextT += s16; live.step = (st + 1) % steps;
      }
    });
  }
  function frame() {
    if (!live.playing) return;
    const now = engine.ctx.currentTime;
    let st = -1;
    for (const [t, s] of live.marks) if (t <= now) st = s;
    if (st !== live.shown) { live.shown = st; showHead(st); }
    live.raf = requestAnimationFrame(frame);
  }
  async function play() {
    if (live.playing) { stop(); return; }
    stopPreviews?.();
    api.tlStop?.();
    const ctx = await ensureGraph();
    for (const ch of P().ch) player(ch);
    live.playing = true; live.step = 0; live.marks = []; live.nextT = ctx.currentTime + 0.12; live.shown = -1;
    tick(); live.timer = setInterval(tick, 25); live.raf = requestAnimationFrame(frame);
    updPlay();
  }
  function stop() {
    live.playing = false; clearInterval(live.timer); cancelAnimationFrame(live.raf);
    if (live.g) {
      const g = live.g; live.g = null; live.players.clear();
      try { g.out.gain.rampTo(0, 0.08); } catch {}
      setTimeout(() => { try { g.out.disconnect(); g.rev.dispose(); } catch {} }, 200);
    }
    showHead(-1); updPlay();
  }
  function resetPlayers() { for (const pl of live.players.values()) { try { pl.g.disconnect(); } catch {} } live.players.clear(); }

  // ------------------------------------------------------------ interface
  const modal = h('div', { class: 'modal studio', role: 'dialog', 'aria-label': 'Estúdio de instrumentos' });
  const box = h('div', { class: 'modalbox studiobox' });
  modal.append(box);
  let playBtn;
  const updPlay = () => { if (playBtn) { playBtn.textContent = live.playing ? '⏹ Parar' : '▶ Tocar'; playBtn.classList.toggle('on', live.playing); } };
  function showHead(st) {
    box.querySelectorAll('.st-cell.now').forEach((e) => e.classList.remove('now'));
    const head = box.querySelector('.st-rollhead');
    if (st < 0) { if (head) head.style.display = 'none'; return; }
    const pg = Math.floor(st / 16);
    if (pg === ui.page) box.querySelectorAll(`.st-cell[data-i="${st % 16}"]`).forEach((e) => e.classList.add('now'));
    if (head) { head.style.display = 'block'; head.style.transform = `translateX(${st * 22}px)`; }
  }
  const close = () => { stop(); modal.remove(); document.removeEventListener('keydown', onKey, true); api.onClose?.(); };
  const onKey = (e) => {
    if (e.target.matches?.('input, textarea, select')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (ui.picker) { ui.picker = null; render(); } else close(); }
    else if (e.key === ' ') { e.preventDefault(); play(); }
  };
  document.addEventListener('keydown', onKey, true);

  const sel = (label, opts, value, onChange, cls = '') => h('label', { class: 'mini-ctl ' + cls }, h('span', { class: 'lbl' }, label),
    h('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t))));

  function setBars(nb) {
    const p = P(); const old = p.bars; p.bars = nb;
    if (nb > old) for (const ch of p.ch) { const add = []; for (let b = old; b < nb; b++) for (const nt of ch.notes) if (nt.s < old * 16) { const src = Math.floor(nt.s / 16) === (b % old); if (src) add.push({ ...nt, s: b * 16 + (nt.s % 16) }); } ch.notes.push(...add); }
    else for (const ch of p.ch) ch.notes = ch.notes.filter((nt) => nt.s < nb * 16);
    ui.page = Math.min(ui.page, nb - 1);
    resetPlayers(); changed(); render();
  }

  function topBar() {
    const p = P();
    playBtn = h('button', { class: 'btn st-play', type: 'button', onclick: play }, '▶ Tocar');
    updPlay();
    const bpmIn = h('input', { type: 'number', min: 40, max: 180, step: 1, value: p.bpm, 'aria-label': 'BPM', onchange: (e) => { p.bpm = Math.max(40, Math.min(180, Math.round(+e.target.value || 72))); resetPlayers(); changed(); } });
    return h('div', { class: 'st-top' },
      h('div', { class: 'row st-head' }, h('h3', {}, '🎛️ Estúdio'), h('span', { class: 'grow' }), playBtn,
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕')),
      h('div', { class: 'st-pats chips' },
        ...S.patterns.map((q, i) => h('button', { class: 'chip small' + (i === S.cur ? ' on' : ''), type: 'button', onclick: () => { if (i === S.cur) return; stop(); S.cur = i; ui.sel = null; ui.page = 0; changed(); render(); } }, q.name)),
        h('button', { class: 'chip small', type: 'button', title: 'Novo padrão', onclick: () => { stop(); S.patterns.push(newPattern(S.patterns.length + 1, { bpm: p.bpm, key: p.key })); S.cur = S.patterns.length - 1; ui.sel = null; ui.page = 0; changed(); render(); } }, '＋ Novo'),
        h('button', { class: 'chip small', type: 'button', title: 'Duplicar este padrão', onclick: () => { stop(); const c = JSON.parse(JSON.stringify(p)); c.id = nid(); c.name = 'Padrão ' + (S.patterns.length + 1); c.ch.forEach((x) => { x.id = nid(); }); S.patterns.push(c); S.cur = S.patterns.length - 1; ui.sel = null; changed(); render(); } }, '⧉ Duplicar'),
        S.patterns.length > 1 ? h('button', { class: 'chip small', type: 'button', title: 'Apagar este padrão', onclick: () => { if (!confirmDel('este padrão')) return; stop(); S.patterns.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); ui.sel = null; changed(); render(); } }, '🗑') : null),
      h('div', { class: 'st-ctl' },
        h('label', { class: 'mini-ctl' }, h('span', { class: 'lbl' }, 'BPM'), h('div', { class: 'st-bpm' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Menos BPM', onclick: () => { p.bpm = Math.max(40, p.bpm - 1); bpmIn.value = p.bpm; resetPlayers(); changed(); } }, '−'), bpmIn,
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Mais BPM', onclick: () => { p.bpm = Math.min(180, p.bpm + 1); bpmIn.value = p.bpm; resetPlayers(); changed(); } }, '＋'))),
        sel('Compassos', [1, 2, 4, 8].map((v) => [v, String(v)]), p.bars, (v) => setBars(+v)),
        sel('Tom', NOTAS.map((n, i) => [i, n]), p.key, (v) => { const d = +v - p.key; p.key = +v; for (const ch of p.ch) if (ch.kind === 'inst') ch.base += d; changed(); render(); }),
        sel('Escala', Object.keys(SCALE_PT).filter((k) => SCALES[k]).map((k) => [k, SCALE_PT[k]]), p.scale, (v) => { p.scale = v; changed(); render(); }),
        sel('Swing', [[0, 'Reto'], [0.25, 'Leve'], [0.5, 'Médio'], [0.75, 'Forte']], p.swing, (v) => { p.swing = +v; changed(); }),
        sel('Ambiência', [[0.1, 'Seca'], [0.35, 'Sala'], [0.6, 'Salão'], [0.85, 'Catedral']], p.space, (v) => { p.space = +v; changed(); }),
        sel('Afinação', [[440, '440 Hz'], [432, '432 Hz']], p.tune || 440, (v) => { p.tune = +v; changed(); })));
  }

  const confirmDel = (what) => window.confirm(`Apagar ${what}?`);

  function stepsRow(ch, cells, label, onLabel, isOn, onTap) {
    const grid = h('div', { class: 'st-steps' }, Array.from({ length: 16 }, (_, i) => {
      const on = isOn(i);
      return h('button', { type: 'button', class: 'st-cell' + (on ? ' on' : '') + (i % 4 === 0 ? ' beat' : ''), 'data-i': i, 'aria-label': `Passo ${i + 1}`, 'aria-pressed': on ? 'true' : 'false',
        onclick: (e) => { onTap(i); e.currentTarget.classList.toggle('on', isOn(i)); changed(); } });
    }));
    return h('div', { class: 'st-row' }, h('button', { type: 'button', class: 'st-lbl', onclick: onLabel, title: label }, label), grid);
  }

  function channelBlock(ch) {
    const p = P();
    const off = ui.page * 16;
    const head = h('div', { class: 'st-chhead' + (ui.sel === ch.id ? ' sel' : '') },
      h('button', { type: 'button', class: 'st-name', title: 'Trocar o instrumento', onclick: () => { ui.picker = { chId: ch.id, kit: ch.kind === 'kit', type: typeOf(ch.inst)?.id }; render(); } }, h('span', {}, ch.icon), h('b', {}, ch.name), h('small', {}, ' ▾')),
      h('button', { type: 'button', class: 'ms' + (ch.mute ? ' on' : ''), title: 'Silenciar', onclick: () => { ch.mute = !ch.mute; changed(); render(); } }, 'M'),
      h('button', { type: 'button', class: 'ms' + (ch.solo ? ' on' : ''), title: 'Solo', onclick: () => { ch.solo = !ch.solo; changed(); render(); } }, 'S'),
      h('input', { type: 'range', min: 0, max: 1.2, step: 0.01, value: ch.vol, 'aria-label': 'Volume de ' + ch.name, class: 'st-vol', oninput: (e) => { ch.vol = +e.target.value; const pl = live.players.get(ch.id); if (pl) pl.g.gain.value = ch.vol; changed(); } }),
      ch.kind === 'inst' ? h('button', { type: 'button', class: 'btn small st-rollbtn' + (ui.sel === ch.id ? ' on' : ''), onclick: () => { ui.sel = ui.sel === ch.id ? null : ch.id; render(); } }, '🎹 Notas') : null,
      h('button', { type: 'button', class: 'icon-btn', title: 'Duplicar canal', 'aria-label': 'Duplicar canal', onclick: () => { const c = JSON.parse(JSON.stringify(ch)); c.id = nid(); c.name += ' 2'; p.ch.splice(p.ch.indexOf(ch) + 1, 0, c); changed(); render(); } }, '⧉'),
      h('button', { type: 'button', class: 'icon-btn', title: 'Apagar canal', 'aria-label': 'Apagar canal', onclick: () => { p.ch.splice(p.ch.indexOf(ch), 1); const pl = live.players.get(ch.id); if (pl) { try { pl.g.disconnect(); } catch {} live.players.delete(ch.id); } if (ui.sel === ch.id) ui.sel = null; changed(); render(); } }, '🗑'));
    const rows = [];
    if (ch.kind === 'kit') {
      for (const d of ch.pieces) rows.push(stepsRow(ch, 16, DRUM_NAMES[d] || d, () => preview(ch, d, 0, 0.85),
        (i) => ch.notes.some((nt) => nt.drum === d && nt.s === off + i),
        (i) => { const k = ch.notes.findIndex((nt) => nt.drum === d && nt.s === off + i); if (k >= 0) ch.notes.splice(k, 1); else { ch.notes.push({ s: off + i, drum: d, v: ui.vel + 0.1 }); preview(ch, d, 0, ui.vel + 0.1); } }));
      rows.push(h('div', { class: 'st-addpiece' },
        h('select', { 'aria-label': 'Adicionar peça', onchange: (e) => { const v = e.target.value; if (v && !ch.pieces.includes(v)) { ch.pieces.push(v); changed(); render(); } } },
          h('option', { value: '' }, '＋ Adicionar peça…'), ...DRUM_ALL.filter((d) => !ch.pieces.includes(d)).map((d) => h('option', { value: d }, DRUM_NAMES[d]))),
        h('select', { 'aria-label': 'Ritmo pronto', onchange: (e) => { const k = e.target.value; if (!k) return; const nc = newKitChannel(k, p.bars); ch.pieces = nc.pieces; ch.notes = nc.notes; ch.kit = k; ch.name = nc.name; changed(); render(); } },
          h('option', { value: '' }, '🥁 Usar ritmo pronto…'), ...Object.entries(KITS).map(([k, K]) => h('option', { value: k }, K.name))),
        h('button', { type: 'button', class: 'chip small', onclick: () => { ch.notes = ch.notes.filter((nt) => Math.floor(nt.s / 16) !== ui.page); changed(); render(); } }, 'Limpar compasso')));
    } else {
      rows.push(stepsRow(ch, 16, noteName(ch.base), () => { ui.sel = ch.id; render(); },
        (i) => ch.notes.some((nt) => nt.s === off + i),
        (i) => { const had = ch.notes.filter((nt) => nt.s === off + i); if (had.length) ch.notes = ch.notes.filter((nt) => nt.s !== off + i); else { ch.notes.push({ s: off + i, n: ch.base, d: Math.min(ui.len, p.bars * 16 - off - i), v: ui.vel }); preview(ch, ch.base, ui.len * 60 / p.bpm / 4, ui.vel); } if (ui.sel === ch.id) drawRoll(); }));
    }
    return h('div', { class: 'st-ch' + (ch.mute ? ' muted' : '') }, head, ...rows);
  }

  // ------------------------------------------------------------ piano roll do canal selecionado
  let rollGrid = null, rollCh = null;
  function rollRows(ch) {
    const p = P(); const sc = SCALES[p.scale] || SCALES.major;
    const lo = ch.base - 12, hi = ch.base + 24;
    const rows = [];
    for (let n = hi; n >= lo; n--) { const pc = ((n - p.key) % 12 + 12) % 12; const inScale = sc.includes(pc); if (ui.scaleOnly && !inScale) continue; rows.push({ n, inScale, root: pc === 0 }); }
    return rows;
  }
  function drawRoll() {
    if (!rollGrid || !rollCh) return;
    const rows = rollRows(rollCh), RH = 18, CW = 22;
    rollGrid.querySelectorAll('.rnote').forEach((e) => e.remove());
    rollCh.notes.forEach((nt, idx) => {
      const ri = rows.findIndex((r) => r.n === nt.n);
      if (ri < 0) return;
      rollGrid.append(h('div', { class: 'rnote', 'data-i': idx, title: noteName(nt.n), style: `left:${nt.s * CW}px;top:${ri * RH + 1}px;width:${Math.max(1, nt.d) * CW - 2}px;height:${RH - 2}px;opacity:${0.45 + (nt.v ?? 0.7) * 0.55}` }));
    });
  }
  function rollPanel(ch) {
    const p = P(); const steps = p.bars * 16; const rows = rollRows(ch); const RH = 18, CW = 22;
    rollCh = ch;
    rollGrid = h('div', { class: 'rollgrid', style: `width:${steps * CW}px;height:${rows.length * RH}px;--cw:${CW}px;--rh:${RH}px;--bar:${16 * CW}px;--beat:${4 * CW}px` });
    rows.forEach((r, i) => { if (r.inScale) rollGrid.append(h('div', { class: 'rollrow' + (r.root ? ' root' : ''), style: `top:${i * RH}px;height:${RH}px` })); });
    rollGrid.append(h('div', { class: 'st-rollhead', style: 'display:none' }));
    rollGrid.addEventListener('click', (e) => {
      if (e.target.classList.contains('rnote')) { ch.notes.splice(+e.target.dataset.i, 1); drawRoll(); changed(); refreshRack(); return; }
      const r = rollGrid.getBoundingClientRect();
      const s = Math.floor((e.clientX - r.left) / CW), ri = Math.floor((e.clientY - r.top) / RH);
      if (s < 0 || s >= steps || ri < 0 || ri >= rows.length) return;
      const n = rows[ri].n;
      ch.notes.push({ s, n, d: Math.min(ui.len, steps - s), v: ui.vel });
      drawRoll(); changed(); refreshRack();
      preview(ch, n, ui.len * 60 / p.bpm / 4, ui.vel);
    });
    const labels = h('div', { class: 'rolllabels', style: `height:${rows.length * RH}px` }, rows.map((r) => h('div', { class: 'rlabel' + (r.root ? ' root' : '') + (r.inScale ? '' : ' off'), style: `height:${RH}px`, onclick: () => preview(ch, r.n) }, noteName(r.n))));
    const idea = () => {
      const pat = ui.idea;
      const t = typeOf(ch.inst);
      const theme = Object.entries(THEMES).find(([, th]) => th.scale === p.scale)?.[0] || 'meditacao';
      const oct = Math.round((ch.base - p.key - 60) / 12);
      const notes = notesFromAuto({ inst: ch.inst, pat, key: p.key, scale: p.scale, bpm: p.bpm, bars: p.bars, oct, dens: 0.5, theme, seed: Math.floor(Math.random() * 1e9) });
      ch.notes = notes.map((nt) => ({ s: nt.s, n: nt.n, d: Math.min(nt.d, steps - nt.s), v: nt.v }));
      if (t?.bass && ['melodia', 'gotas', 'cascata'].includes(pat)) toast('Dica: para baixo, "Linha de baixo" ou "Baixo caminhante" soam mais naturais.');
      changed(); render();
    };
    const shift = (d) => { ch.notes.forEach((nt) => { nt.n += d; }); changed(); render(); };
    const scroll = h('div', { class: 'rollscroll' }, rollGrid);
    const panel = h('div', { class: 'st-roll' },
      h('div', { class: 'row st-rolltop' }, h('b', {}, `🎹 Notas: ${ch.icon} ${ch.name}`), h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Fechar notas', onclick: () => { ui.sel = null; render(); } }, '✕')),
      h('p', { class: 'hint' }, 'Toque numa casa vazia para criar uma nota (você ouve na hora); toque na nota para apagar. Linhas claras são da escala; as mais fortes são a tônica. Toque no nome da nota para ouvir.'),
      h('div', { class: 'st-tools' },
        h('div', { class: 'chips' }, ...LENS.map(([v, t]) => h('button', { type: 'button', class: 'chip small' + (ui.len === v ? ' on' : ''), onclick: () => { ui.len = v; render(); } }, t))),
        h('div', { class: 'chips' }, ...VELS.map(([v, t]) => h('button', { type: 'button', class: 'chip small' + (ui.vel === v ? ' on' : ''), onclick: () => { ui.vel = v; render(); } }, t))),
        h('div', { class: 'chips' },
          h('button', { type: 'button', class: 'chip small', onclick: () => { ch.base = Math.max(24, ch.base - 12); changed(); render(); } }, 'Oitava ↓'),
          h('button', { type: 'button', class: 'chip small', onclick: () => { ch.base = Math.min(96, ch.base + 12); changed(); render(); } }, 'Oitava ↑'),
          h('button', { type: 'button', class: 'chip small' + (ui.scaleOnly ? ' on' : ''), onclick: () => { ui.scaleOnly = !ui.scaleOnly; render(); } }, 'Só notas da escala'),
          h('button', { type: 'button', class: 'chip small', title: 'Subir todas as notas 1 semitom', onclick: () => shift(1) }, '♯ +1'),
          h('button', { type: 'button', class: 'chip small', title: 'Descer todas as notas 1 semitom', onclick: () => shift(-1) }, '♭ −1'),
          h('button', { type: 'button', class: 'chip small', onclick: () => { ch.notes = []; changed(); render(); } }, 'Limpar')),
        h('div', { class: 'row st-idea' },
          sel('Ideia automática', IDEAS.filter((k) => PATTERNS[k]).map((k) => [k, PATTERNS[k]]), ui.idea, (v) => { ui.idea = v; }),
          h('button', { type: 'button', class: 'btn small', onclick: idea }, '✨ Criar ideia'))),
      h('div', { class: 'rollwrap' }, labels, scroll));
    queueMicrotask(() => { drawRoll(); const avg = ch.notes.length ? Math.round(ch.notes.reduce((a, nt) => a + nt.n, 0) / ch.notes.length) : ch.base; const mid = rows.findIndex((r) => r.n <= avg); if (mid > 0) scroll.parentElement.scrollTop = Math.max(0, mid * RH - 100); });
    return panel;
  }

  function refreshRack() {
    const rack = box.querySelector('.st-rack'); if (!rack) return;
    const p = P();
    rack.replaceChildren(...p.ch.map(channelBlock));
  }

  // ------------------------------------------------------------ escolher instrumento
  function pickerPanel() {
    const pk = ui.picker; const p = P();
    const types = availableTypes();
    const target = pk.chId ? p.ch.find((c) => c.id === pk.chId) : null;
    const pickInst = (id) => {
      if (target && target.kind === 'inst') {
        const t = typeOf(id); target.inst = id; target.name = clean(INSTRUMENTS[id] || id); target.icon = t?.icon || '🎵';
        const nb = defaultBase(id, p.key); const d = nb - target.base;
        if (Math.abs(d) >= 12) { target.notes.forEach((nt) => { nt.n += d; }); target.base = nb; }
      } else { const c = newInstChannel(id, p.key); p.ch.push(c); ui.sel = c.id; }
      ui.picker = null; changed(); render();
    };
    const pickKit = (k) => {
      if (target && target.kind === 'kit') { const nc = newKitChannel(k, p.bars); target.kit = k; target.name = nc.name; target.pieces = [...new Set([...nc.pieces, ...target.pieces])]; }
      else p.ch.push(newKitChannel(k, p.bars, true));
      ui.picker = null; changed(); render();
    };
    const tryInst = (id) => { const tmp = { id: 'prev:' + id, kind: 'inst', inst: id, vol: 0.8 }; const b = defaultBase(id, p.key); [0, 4, 7, 12].forEach((iv, k) => setTimeout(() => preview(tmp, b + iv, 0.5, 0.7), k * 220)); };
    const tryKit = (k) => { const nc = newKitChannel(k, 1); const tmp = { ...nc, id: 'prevkit' }; const s16 = 60 / p.bpm / 4; nc.notes.forEach((nt) => setTimeout(() => preview(tmp, nt.drum, 0, 0.8), nt.s * s16 * 1000)); };
    const showKits = pk.kit === true || pk.type === 'kits';
    const curType = showKits ? 'kits' : (pk.type || types[0].id);
    const tabs = h('div', { class: 'chips st-types' },
      ...types.map((t) => h('button', { type: 'button', class: 'chip small' + (curType === t.id ? ' on' : ''), onclick: () => { ui.picker = { ...pk, type: t.id, kit: target?.kind === 'kit' ? true : false }; if (target?.kind === 'kit') ui.picker.chId = null; render(); } }, t.icon + ' ' + t.name)),
      h('button', { type: 'button', class: 'chip small' + (showKits ? ' on' : ''), onclick: () => { ui.picker = { ...pk, type: 'kits', kit: true }; if (target?.kind === 'inst') ui.picker.chId = null; render(); } }, '🥁 Bateria e percussão'));
    let list;
    if (showKits) list = Object.entries(KITS).map(([k, K]) => h('div', { class: 'st-pick' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Ouvir ' + K.name, onclick: () => tryKit(k) }, '▶'), h('button', { type: 'button', class: 'st-pickname', onclick: () => pickKit(k) }, K.name), h('button', { type: 'button', class: 'chip small', onclick: () => pickKit(k) }, 'Usar')));
    else {
      const t = types.find((x) => x.id === curType) || types[0];
      list = t.insts.map((id) => h('div', { class: 'st-pick' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Ouvir ' + INSTRUMENTS[id], onclick: () => tryInst(id) }, '▶'), h('button', { type: 'button', class: 'st-pickname', onclick: () => pickInst(id) }, INSTRUMENTS[id] || id), h('button', { type: 'button', class: 'chip small', onclick: () => pickInst(id) }, 'Usar')));
    }
    return h('div', { class: 'st-picker' },
      h('div', { class: 'row' }, h('b', {}, target ? 'Trocar instrumento de ' + target.name : 'Adicionar instrumento'), h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Voltar', onclick: () => { ui.picker = null; render(); } }, '✕')),
      h('p', { class: 'hint' }, '🎙️ = gravação real (CC0). Os outros são sintetizados no aparelho. Toque ▶ para ouvir.'),
      tabs, h('div', { class: 'st-picklist' }, list));
  }

  // ------------------------------------------------------------ enviar para a linha do tempo
  function sendPanel() {
    const p = P();
    const L = p.bars * 4 * 60 / p.bpm;
    const opts = [['x4', '4 vezes'], ['x8', '8 vezes'], ['min1', '1 minuto'], ['min3', '3 minutos'], ['min10', '10 minutos'], ['min30', '30 minutos']];
    const send = () => {
      const tl = api.tlState();
      const chs = p.ch.filter((c) => c.notes.length && audible(p, c));
      if (!chs.length) { toast('Crie algumas notas ou batidas antes de enviar.'); return; }
      const reps = ui.reps.startsWith('x') ? +ui.reps.slice(1) : Math.max(1, Math.ceil((+ui.reps.slice(3) * 60) / L));
      const start = ui.where === 'fim' ? api.totalLen(tl) : 0;
      if (!tl.clips.some((c) => c.kind === 'inst' || c.kind === 'musica')) { tl.bpm = p.bpm; tl.key = p.key; }
      for (const ch of chs) {
        const tr = { id: api.newId(), name: `${ch.icon} ${ch.name}`, vol: 1, mute: false };
        tl.tracks.push(tr);
        const cfg = { name: `${ch.name} · ${p.name}`, studio: true, icon: ch.icon, theme: 'meditacao', inst: ch.kind === 'kit' ? 'kit' : ch.inst, kit: ch.kind === 'kit' ? ch.kit : null, pat: 'melodia',
          key: p.key, bpm: p.bpm, bars: p.bars, scale: p.scale, oct: 0, dens: 0.5, space: p.space, bright: 0.6, lofi: 0, swing: p.swing || 0, tune: p.tune || 440, seed: 1,
          notes: JSON.parse(JSON.stringify(ch.notes)) };
        const c = api.newInstClip(cfg, tr.id, start);
        c.reps = reps; c.vol = Math.min(1, ch.vol * 0.85); c.fadeIn = 0.05; c.fadeOut = Math.min(2, L / 2);
        tl.clips.push(c);
      }
      stop(); save();
      toast(`${chs.length} ${chs.length > 1 ? 'canais enviados' : 'canal enviado'} para a linha do tempo (${api.fmtTime(reps * L)} cada).`);
      close(); api.showTab?.('editor');
    };
    return h('div', { class: 'st-send' },
      sel('Repetir', opts, ui.reps, (v) => { ui.reps = v; }),
      sel('Onde', [['inicio', 'No começo'], ['fim', 'Depois do último som']], ui.where, (v) => { ui.where = v; }),
      h('button', { type: 'button', class: 'btn primary', onclick: send }, '➜ Enviar para a linha do tempo'),
      h('p', { class: 'hint' }, 'Cada canal vira uma faixa na linha do tempo, pronta para misturar com a natureza, pôr efeitos e exportar em WAV ou MP4.'));
  }

  function render() {
    const p = P();
    const keepY = box.scrollTop;
    rollGrid = null; rollCh = null;
    if (ui.picker) { box.replaceChildren(topBar(), pickerPanel()); box.scrollTop = 0; return; }
    const selCh = p.ch.find((c) => c.id === ui.sel && c.kind === 'inst');
    box.replaceChildren(
      topBar(),
      p.bars > 1 ? h('div', { class: 'row st-pages' }, h('span', { class: 'hint' }, 'Compasso:'),
        h('div', { class: 'chips' }, ...Array.from({ length: p.bars }, (_, i) => h('button', { type: 'button', class: 'chip small' + (ui.page === i ? ' on' : ''), onclick: () => { ui.page = i; render(); } }, String(i + 1)))),
        h('button', { type: 'button', class: 'chip small', title: 'Copia o compasso que está na tela para todos os outros', onclick: () => {
          for (const ch of p.ch) { const src = ch.notes.filter((nt) => Math.floor(nt.s / 16) === ui.page); ch.notes = []; for (let b = 0; b < p.bars; b++) for (const nt of src) ch.notes.push({ ...nt, s: b * 16 + (nt.s % 16) }); }
          changed(); render(); toast('Compasso copiado para todos.'); } }, '⧉ Repetir este compasso')) : null,
      h('div', { class: 'st-rack' }, p.ch.map(channelBlock)),
      h('div', { class: 'row st-add' },
        h('button', { type: 'button', class: 'btn small', onclick: () => { ui.picker = { chId: null, type: availableTypes()[0].id }; render(); } }, '＋ Instrumento'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { ui.picker = { chId: null, kit: true, type: 'kits' }; render(); } }, '＋ Bateria / percussão')),
      selCh ? rollPanel(selCh) : null,
      sendPanel());
    box.scrollTop = keepY;
    if (live.playing) showHead(live.shown);
  }

  document.body.append(modal);
  render();
  return { close };
}
