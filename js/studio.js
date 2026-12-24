// Brisa Lab Studio — Estúdio de instrumentos (inspirado no fluxo de canais + piano roll de DAWs).
// Canais de instrumento (amostras CC0 e síntese) e de percussão; passos de 1/16; piano roll;
// toca ao vivo no Tone.js e envia cada canal como um bloco de instrumento para a linha do tempo.
import { INSTRUMENTS, SCALES, makeInstrument, drumsFor } from './audio/music.js';
import { KIT_COLORS } from './audio/lofi.js';
import { PACKS } from './audio/packs.js';
import { KITS, DRUM_NAMES, PATTERNS, THEMES, notesFromAuto, hitVel, hitRoll } from './audio/instruments.js';
import { availableTypes } from './audio/inst-types.js';
import { preloadSamples, isSampleInst } from './audio/samples.js';
import { TUNING } from './audio/inst-defs.js';
import { makeNotePlayer } from './audio/noteplay.js';
import { ARTS, FADES } from './audio/artic.js';
import { GRIDS, SIG_LIST, STAMPS, stepsOfSig, beatOf, chordAt, snapDown, snap, smpOf } from './studio-tools.js';
import { setupStudioPro, nameOf } from './studio-pro.js';

const Tone = globalThis.Tone;
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const noteName = (n) => NOTAS[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
const SCALE_PT = { major: 'Maior', minor: 'Menor', penta: 'Pentatônica maior', minorPenta: 'Pentatônica menor', dorian: 'Dórico', lydian: 'Lídio',
  mixolydian: 'Mixolídio', harmMinor: 'Menor harmônica', phrygian: 'Frígio', blues: 'Blues', japones: 'Japonesa (in)', hirajoshi: 'Hirajoshi',
  hijaz: 'Árabe (hijaz)', yaman: 'Raga yaman', bhairavi: 'Raga bhairavi', bhupali: 'Raga bhupali', malkauns: 'Raga malkauns' };
const IDEAS = ['melodia', 'lenta', 'gotas', 'arpejo', 'acordes', 'dedilhado', 'cascata', 'ostinato', 'baixo', 'walking', 'drone'];
const LENS = [[0.5, 'Mínima'], [1, 'Curta'], [2, 'Média'], [4, 'Longa'], [8, 'Bem longa'], [16, 'Contínua']];
const VELS = [[0.45, 'Suave'], [0.7, 'Média'], [0.95, 'Forte']];
const DRUM_ALL = Object.keys(DRUM_NAMES);
const clean = (s) => String(s || '').replace(/^🎙️\s*/, '');
let uid = 0;
const nid = () => Date.now().toString(36) + (uid++).toString(36);
// partes da música (v1.52): cada parte é um padrão; variações nascem de uma cópia da parte atual
const PART_NAMES = ['Intro', 'Parte A', 'Parte B', 'Parte C', 'Refrão', 'Ponte', 'Final'];
function nextPartName(list, prefer = []) {
  const used = new Set(list.map((q) => q.name));
  for (const n of prefer) if (!used.has(n)) return n;
  for (const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!used.has('Parte ' + L)) return 'Parte ' + L;
  return 'Parte ' + (list.length + 1);
}
const spbOf = (q) => q.spb || 16; // casas de 1/16 por compasso (3/4 = 12, 6/8 = 12…)
const partSecs = (q) => q.bars * spbOf(q) / 4 * 60 / q.bpm;
/** Leva notas entre compassos de tamanhos diferentes, compasso por compasso (o que não cabe sai). */
const rebar = (notes, from, to) => (from === to ? notes : notes.filter((nt) => nt.s % from < to).map((nt) => ({ ...nt, s: Math.floor(nt.s / from) * to + (nt.s % from), ...(nt.d ? { d: Math.min(nt.d, Math.max(to, 1)) } : {}) })));
// som de cada instrumento: brilho e vintage (lo-fi) iguais ao postFx da renderização; eco próprio ou o da música
const cutOf = (ch) => 2200 * Math.pow(9, ch.bright ?? 0.6) * (1 - (ch.lofi || 0) * 0.55);
const SOUND_KEYS = ['kind', 'inst', 'kit', 'name', 'icon', 'bright', 'lofi', 'space', 'color', 'pitch', 'human', 'vol', 'pieces'];

function kitOptions(h) {
  const grp = (label, list) => h('optgroup', { label }, list.map(([k, K]) => h('option', { value: k }, K.name)));
  const all = Object.entries(KITS);
  return [...Object.entries(PACKS).filter(([pk]) => all.some(([, K]) => K.style === pk)).map(([pk, P]) => grp(P.icon + ' ' + P.name, all.filter(([, K]) => K.style === pk))), grp('Outros ritmos', all.filter(([, K]) => !PACKS[K.style]))];
}
function typeOf(inst) { return availableTypes().find((t) => t.insts.includes(inst)); }
function defaultBase(inst, key = 0) { const t = typeOf(inst); return (t?.bass ? 36 : t?.drone ? 48 : 60) + key; }
function newInstChannel(inst, key) {
  const t = typeOf(inst);
  return { id: nid(), kind: 'inst', inst, name: nameOf(inst), icon: t?.icon || (smpOf(inst) ? '🎙️' : '🎵'), vol: 0.8, mute: false, solo: false, base: defaultBase(inst, key), len: t?.bass ? 2 : 2, notes: [] };
}
function newKitChannel(kit, bars, fill = true, spb = 16) {
  const K = KITS[kit] || KITS.lofi;
  const p = K.p[0];
  const notes = [];
  if (fill) for (let b = 0; b < bars; b++) { const pp = K.p[b % K.p.length]; for (const [d, str] of Object.entries(pp)) [...(spb > 16 ? str + str : str)].slice(0, spb).forEach((x, i) => { const v = hitVel(x); const rl = hitRoll(x); if (v) notes.push({ s: b * spb + i, drum: d, v, ...(rl ? { r: rl } : {}) }); }); }
  return { id: nid(), kind: 'kit', kit, name: K.name, icon: '🥁', vol: 0.8, mute: false, solo: false, pieces: [...new Set(K.p.flatMap((x) => Object.keys(x)))], notes, len: 1, base: 60, color: K.color || null, pitch: 0 };
}
function newPattern(name, tl) {
  const piano = INSTRUMENTS.rPiano ? 'rPiano' : 'piano';
  return { id: nid(), name: typeof name === 'string' ? name : 'Parte A', bpm: tl?.bpm || 72, bars: 2, key: tl?.key || 0, scale: 'major', swing: 0, space: 0.35, tune: 440,
    ch: [newInstChannel(piano, tl?.key || 0), newKitChannel('boombapReal', 2, false)] };
}

/** Monta um padrão temporário a partir de um bloco de instrumento da linha do tempo (e de quem toca junto). */
function clipEditSession(api) {
  const c = api.editClip, tl = api.tlState(), k = c.inst;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const key = (((k.key || 0) % 12) + 12) % 12;
  const p = { id: nid(), name: k.name || 'Bloco', bpm: k.bpm || tl.bpm || 72, bars: k.bars || 2, key, scale: SCALES[k.scale] ? k.scale : 'major',
    swing: k.swing || 0, space: k.space ?? 0.35, tune: k.tune || 440, theme: k.theme, ...(k.spb ? { spb: k.spb, sig: k.sig } : {}), ch: [] };
  const chOf = (cl) => {
    const q = cl.inst;
    const notes = clone(Array.isArray(q.notes) ? q.notes : notesFromAuto(q));
    let ch;
    if (q.inst === 'kit') {
      const nc = newKitChannel(q.kit || 'lofi', p.bars, false);
      ch = { ...nc, notes, color: q.color ?? nc.color, pitch: q.pitch || 0, human: q.human || 0 };
      ch.pieces = [...new Set([...ch.pieces, ...notes.map((nt) => nt.drum).filter(Boolean)])];
    } else ch = { ...newInstChannel(q.inst, key), notes };
    ch.vol = Math.min(1, Math.max(0.2, cl.vol ?? 0.8));
    ch.name = clean(q.name || ch.name) + (cl === c ? ' · este bloco' : '');
    ch.bright = q.bright ?? 0.6; ch.lofi = q.lofi || 0; ch.space = q.space == null || q.space === p.space ? null : q.space;
    ch.clipId = cl.id; ch.orig = JSON.stringify(notes); ch.v0 = ch.vol; ch.snd0 = JSON.stringify([ch.bright, ch.lofi, ch.space]);
    return ch;
  };
  const main = chOf(c);
  p.ch.push(main);
  // quem toca junto (mesmo andamento e tamanho) entra como referência para a harmonia
  const end = api.clipEnd(c);
  for (const o of tl.clips) {
    if (p.ch.length >= 6) break;
    if (o === c || o.kind !== 'inst' || o.mute || o.start >= end || api.clipEnd(o) <= c.start) continue;
    if ((o.inst.bpm || 0) !== p.bpm || (o.inst.bars || 0) !== p.bars || spbOf(o.inst) !== spbOf(p)) continue;
    try { p.ch.push(chOf(o)); } catch (e) { console.warn(e); }
  }
  const S = { patterns: [p], cur: 0, na: state0(api).na, assist: state0(api).assist };
  const apply = () => {
    const done = new Set(); let n = 0;
    for (const ch of p.ch) {
      if (!ch.clipId || done.has(ch.clipId)) continue;
      done.add(ch.clipId);
      const cl = tl.clips.find((x) => x.id === ch.clipId); if (!cl) continue;
      const q = cl.inst;
      const same = JSON.stringify(ch.notes) === ch.orig && q.bpm === p.bpm && q.bars === p.bars && (((q.key % 12) + 12) % 12) === p.key && q.scale === p.scale && spbOf(q) === spbOf(p)
        && (ch.kind === 'kit' ? q.kit === ch.kit : q.inst === ch.inst) && ch.vol === ch.v0 && JSON.stringify([ch.bright, ch.lofi, ch.space]) === ch.snd0;
      if (same) continue;
      if (!n) api.beforeApply?.();
      q.notes = clone(ch.notes); q.bpm = p.bpm; q.bars = p.bars; q.key = p.key; q.scale = p.scale; q.swing = p.swing; q.space = ch.space ?? p.space; q.tune = p.tune;
      if (p.spb) { q.spb = p.spb; q.sig = p.sig; } else { delete q.spb; delete q.sig; }
      q.bright = ch.bright ?? 0.6; q.lofi = ch.lofi || 0;
      if (ch.kind === 'kit') { q.inst = 'kit'; q.kit = ch.kit; q.color = ch.color || null; q.pitch = ch.pitch || 0; q.human = ch.human || 0; }
      else { if (q.inst !== ch.inst) q.name = nameOf(ch.inst); q.inst = ch.inst; }
      if (ch.vol !== ch.v0) cl.vol = ch.vol;
      n++;
    }
    api.afterApply?.(n);
  };
  return { S, selId: main.kind === 'inst' ? main.id : null, title: api.clipName ? api.clipName(c) : p.name, others: p.ch.length - 1, apply };
}
const state0 = (api) => api.state.studio || {};

export function openStudio(api) {
  const { h, state, engine, save, toast, stopPreviews } = api;
  if (!state.studio || !state.studio.patterns?.length) state.studio = { patterns: [newPattern('Parte A', api.tlState())], cur: 0 };
  // modo "editar notas de um bloco da linha do tempo" (v1.42): um padrão temporário feito do bloco
  const EDIT = api.editClip ? clipEditSession(api) : null;
  const S = EDIT ? EDIT.S : state.studio;
  const ui = { sel: EDIT ? EDIT.selId : null, page: 0, len: 2, vel: 0.7, scaleOnly: true, idea: 'melodia', reps: 'min3', where: 'inicio', picker: null, assistOpen: null, advOpen: false };
  const P = () => S.patterns[Math.min(S.cur, S.patterns.length - 1)];
  const spb = () => spbOf(P());
  // desfazer / refazer só do Estúdio (cada mudança vira um passo; mudanças seguidas em 300 ms viram um só)
  const hist = { past: [], future: [], last: JSON.stringify(S), t: 0 };
  const commitHist = () => { clearTimeout(hist.t); hist.t = 0; const j = JSON.stringify(S); if (j === hist.last) return; hist.past.push(hist.last); if (hist.past.length > 80) hist.past.shift(); hist.last = j; hist.future = []; updUndo(); };
  const changed = () => { save(); clearTimeout(hist.t); hist.t = setTimeout(commitHist, 300); };
  const restore = (j) => { const v = JSON.parse(j); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, v); hist.last = j; sel.clear(); ui.picker = null; if (!P().ch.some((c) => c.id === ui.sel)) ui.sel = null; resetPlayers(); save(); render(); updUndo(); };
  function undo() { if (hist.t) commitHist(); if (!hist.past.length) { toast('Nada para desfazer.'); return; } hist.future.push(hist.last); restore(hist.past.pop()); }
  function redo() { if (hist.t) commitHist(); if (!hist.future.length) { toast('Nada para refazer.'); return; } hist.past.push(hist.last); restore(hist.future.pop()); }
  let undoBtn = null, redoBtn = null;
  const updUndo = () => { if (undoBtn) undoBtn.disabled = !hist.past.length && !hist.t; if (redoBtn) redoBtn.disabled = !hist.future.length; };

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
    const key = ch.kind === 'kit' ? `kit|${ch.color || ''}|${ch.pitch || 0}` : ch.inst;
    const cur = live.players.get(ch.id);
    if (cur && cur.key === key) { cur.g.gain.value = ch.vol; tuneSound(ch, cur); return cur; }
    if (cur) { try { cur.g.disconnect(); cur.f?.disconnect(); } catch {} live.players.delete(ch.id); }
    const drums = ch.kind === 'kit' ? ch.pieces.filter((d) => /^r[A-Z]|^smp~/.test(d)) : [];
    const need = ch.kind === 'kit' ? drums : isSampleInst(ch.inst) ? [ch.inst] : [];
    const lk = key + '|' + need.join(',');
    if (need.length && !live.loading.has('ok:' + lk)) {
      if (!live.loading.has(lk)) {
        live.loading.add(lk);
        preloadSamples(ch.kind === 'kit' ? [] : need, drums).then(() => live.loading.add('ok:' + lk)).catch((e) => toast('Não consegui carregar as amostras: ' + e.message)).finally(() => live.loading.delete(lk));
      }
      return null;
    }
    const L = partSecs(p);
    const made = withLive(() => {
      const g = new Tone.Gain(ch.vol);
      const f = new Tone.Filter(cutOf(ch), 'lowpass');
      const send = new Tone.Gain(sendOf(ch));
      g.connect(f); f.connect(live.g.out); f.connect(send); send.connect(live.g.rev);
      if (ch.kind === 'kit') return { key, g, f, send, play: drumsFor(g, { color: ch.color, pitch: ch.pitch || 0, L, step: () => 15 / P().bpm }) };
      const np = makeNotePlayer(Tone, ch.inst, L, g, () => ch.notes, () => P().key, () => SCALES[P().scale] || null, true);
      return { key, g, f, send, np, play: (n, t, d, v, nt) => np.play(nt || { n }, t, d, v) };
    });
    live.players.set(ch.id, made);
    return made;
  }
  // eco próprio do instrumento: muda quanto do som vai para o eco da música
  function sendOf(ch) { const sp = P().space ?? 0.35; return ch.space == null ? 1 : Math.min(3, (0.1 + ch.space * 0.8) / (0.1 + sp * 0.8)); }
  function tuneSound(ch, pl = live.players.get(ch.id)) {
    if (!pl?.f) return;
    try { pl.f.frequency.value = Math.min(20000, cutOf(ch)); pl.send.gain.value = sendOf(ch); } catch (e) { console.warn(e); }
  }
  async function preview(ch, n, d = 0.6, v = 0.75, nt = null, roll = 0) {
    try {
      const ctx = await ensureGraph();
      let pl = player(ch);
      if (!pl) { for (let i = 0; i < 40 && !pl; i++) { await new Promise((r) => setTimeout(r, 100)); pl = player(ch); } }
      if (!pl) return;
      TUNING.a4 = P().tune || 440;
      withLive(() => (ch.kind === 'kit' ? pl.play(n, ctx.currentTime + 0.03, v, roll) : pl.play(n, ctx.currentTime + 0.03 + (pl.np?.lag || 0), d, v, nt)));
    } catch (e) { console.warn(e); }
  }
  const audible = (p, ch) => !ch.mute && (!p.ch.some((c) => c.solo) || ch.solo);
  function tick() {
    const ctx = engine.ctx; const p = P(); const steps = p.bars * spb();
    TUNING.a4 = p.tune || 440;
    withLive(() => {
      while (live.nextT < ctx.currentTime + 0.18) {
        const s16 = 60 / p.bpm / 4;
        if (live.step < 0) { click(live.nextT, -live.step % spb() === 0); if ((-live.step) % beatStep() === 0) live.marks.push([live.nextT, live.step]); live.nextT += s16; live.step++; continue; } // contagem antes de gravar
        const st = live.step % steps;
        if (ui.metro && st % beatStep() === 0) click(live.nextT, st % spb() === 0);
        const t = live.nextT + (st % 2 === 1 ? s16 * (p.swing || 0) * 0.5 : 0);
        for (const ch of p.ch) {
          if (!audible(p, ch)) continue;
          const pl = player(ch); if (!pl) continue;
          for (const nt of ch.notes) {
            if (Math.floor(nt.s) !== st) continue;
            const t0 = t, off = (nt.s - st) * s16;
            try { const t = t0 + off; if (ch.kind === 'kit') { const hr = ch.human ? Math.random() - 0.5 : 0; pl.play(nt.drum, t + Math.max(0, hr * 0.014 * ch.human), Math.max(0.05, (nt.v ?? 0.8) * (1 + hr * 0.3 * (ch.human || 0))), nt.r); } else pl.play(nt.n, t, Math.max(0.2, nt.d || 1) * s16, nt.v ?? 0.7, nt); } catch (e) { console.warn(e); }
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
  const beatStep = () => (beatOf(P().sig) === 6 ? 6 : /\/8$/.test(P().sig || '') ? 2 : 4);
  /** Clique do metrônomo do Estúdio (só ouvido aqui, nunca vai para a música). */
  function click(t, strong) {
    const c = engine.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = strong ? 1568 : 1047;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(strong ? 0.4 : 0.25, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    o.connect(g); g.connect(engine.limiter); o.start(t); o.stop(t + 0.08);
  }
  async function play(o = {}) {
    if (live.playing) { stop(); return; }
    stopPreviews?.();
    api.tlStop?.();
    const ctx = await ensureGraph();
    for (const ch of P().ch) player(ch);
    live.playing = true; live.step = o.count === true ? -spb() : 0; live.marks = []; live.nextT = ctx.currentTime + 0.12; live.shown = -1;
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
    showHead(-1); updPlay(); pro.onStop();
  }
  function resetPlayers() { for (const pl of live.players.values()) { try { pl.g.disconnect(); pl.f?.disconnect(); } catch {} } live.players.clear(); }

  // ------------------------------------------------------------ interface
  const modal = h('div', { class: 'modal studio', role: 'dialog', 'aria-label': 'Estúdio de instrumentos' });
  const box = h('div', { class: 'modalbox studiobox' });
  modal.append(box);
  let playBtn;
  const updPlay = () => { if (playBtn) { playBtn.innerHTML = live.playing ? '<span>⏹</span> Parar' : '<span>▶</span> Tocar'; playBtn.classList.toggle('on', live.playing); } };
  function showHead(st) {
    box.querySelectorAll('.st-cell.now').forEach((e) => e.classList.remove('now'));
    const head = box.querySelector('.st-rollhead');
    if (st < 0) { if (head) head.style.display = 'none'; return; }
    if (Math.floor(st / spb()) === ui.page) box.querySelectorAll(`.st-cell[data-i="${st % spb()}"]`).forEach((e) => e.classList.add('now'));
    if (head) { head.style.display = 'block'; head.style.transform = `translateX(${st * CW}px)`; }
  }
  const close = () => {
    stop(); pro.dispose(); modal.remove(); document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKeyUp, true);
    if (EDIT) { if (S.na) state.studio.na = S.na; EDIT.apply(); }
    api.onClose?.();
  };
  const onKeyUp = (e) => { if (pro.key(e, false)) { e.preventDefault(); e.stopImmediatePropagation(); } };
  const onKey = (e) => {
    if (e.target.matches?.('input, textarea, select')) return;
    if (pro.key(e, true)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (ui.picker) { ui.picker = null; render(); } else if (sel.size) { sel.clear(); drawRoll(); } else close(); }
    else if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); play(); }
    else if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); e.stopImmediatePropagation(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); e.stopImmediatePropagation(); redo(); }
    else if (rollCh && mod && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); e.stopImmediatePropagation(); rollCh.notes.forEach((x) => sel.add(x)); drawRoll(); }
    else if (rollCh && sel.size && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); rollCh.notes = rollCh.notes.filter((x) => !sel.has(x)); sel.clear(); changed(); drawRoll(); refreshRack(); }
    else if (rollCh && sel.size && e.key.startsWith('Arrow')) {
      e.preventDefault(); e.stopImmediatePropagation();
      const steps = P().bars * spb(), g = ui.grid || 1;
      for (const nt of sel) {
        if (e.key === 'ArrowLeft') nt.s = r2(Math.max(0, nt.s - g));
        else if (e.key === 'ArrowRight') nt.s = r2(Math.min(steps - nt.d, nt.s + g));
        else { const ri = rowOf(nt.n); const nr = rollRowsCache[ri + (e.key === 'ArrowUp' ? -1 : 1)]; if (ri >= 0 && nr) nt.n = nr.n; }
      }
      changed(); drawRoll(); refreshRack();
    }
  };
  document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKeyUp, true);

  const r2 = (x) => Math.round(x * 10000) / 10000;
  const field = (label, ctl, hint) => h('label', { class: 'st-field' }, h('span', { class: 'st-flbl' }, label), ctl, hint ? h('small', { class: 'st-fhint' }, hint) : null);
  const selEl = (label, opts, value, onChange) => h('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));
  const seg = (opts, value, onPick, label) => h('div', { class: 'st-seg', role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', class: v === value ? 'on' : '', 'aria-pressed': v === value ? 'true' : 'false', onclick: () => onPick(v) }, t)));
  const confirmDel = (what) => window.confirm(`Apagar ${what}?`);
  const speedWord = (b) => (b < 62 ? 'bem lento' : b < 76 ? 'lento' : b < 96 ? 'médio' : b < 120 ? 'animado' : 'rápido');

  function setBars(nb) {
    const p = P(); const old = p.bars; p.bars = nb;
    const B = spb();
    if (nb > old) for (const ch of p.ch) { const add = []; for (let b = old; b < nb; b++) for (const nt of ch.notes) if (nt.s < old * B && Math.floor(nt.s / B) === b % old) add.push({ ...nt, s: b * B + (nt.s % B) }); ch.notes.push(...add); }
    else for (const ch of p.ch) ch.notes = ch.notes.filter((nt) => nt.s < nb * B);
    ui.page = Math.min(ui.page, nb - 1);
    resetPlayers(); changed(); render();
  }

  /** Troca o compasso (4/4, 3/4, 6/8…) da música toda; cada compasso guarda as notas que couberem. */
  function setSig(sig) {
    const to = stepsOfSig(sig); stop(); let lost = 0;
    for (const q of allParts()) { const from = spbOf(q); for (const ch of q.ch) { const n = ch.notes.length; ch.notes = rebar(ch.notes, from, to); lost += n - ch.notes.length; } if (sig === '4/4') { delete q.sig; delete q.spb; } else { q.sig = sig; q.spb = to; } }
    ui.page = 0; sel.clear(); resetPlayers(); changed(); render();
    if (lost) toast(`Compasso ${sig}. ${lost} ${lost > 1 ? 'notas não couberam e saíram' : 'nota não coube e saiu'}. ↶ Desfazer volta como estava.`, 6000);
  }
  // o assistente de notas pensa em compassos de 16 casas: ida e volta para os outros compassos
  const as16 = (q) => (spbOf(q) === 16 ? q : { ...q, spb: undefined, sig: undefined, ch: q.ch.map((x) => ({ ...x, notes: rebar(x.notes, spbOf(q), 16) })) });

  // ---------- partes da música (v1.52): Intro, Parte A, Refrão... cada uma com notas e som próprios
  const lineOf = (ch) => ch.line || ch.id;
  function goPart(i) {
    stop(); S.cur = i; ui.sel = null; ui.page = 0; ui.partPanel = null; ui.soundOpen = null; sel.clear();
    resetPlayers(); changed(); render(); box.scrollTop = 0;
  }
  function partsStrip() {
    return h('div', { class: 'st-patsel st-parts-strip', role: 'group', 'aria-label': 'Partes da música' },
      S.patterns.map((q, i) => h('button', { type: 'button', class: 'st-part' + (i === S.cur ? ' on' : ''), 'aria-pressed': i === S.cur ? 'true' : 'false',
        title: i === S.cur ? 'Opções desta parte (nome, ordem, apagar)' : 'Abrir ' + q.name,
        onclick: () => { if (i === S.cur) { ui.partPanel = ui.partPanel === 'edit' ? null : 'edit'; render(); box.scrollTop = 0; } else goPart(i); } },
        h('b', {}, q.name), h('small', {}, api.fmtTime ? api.fmtTime(partSecs(q)) : partSecs(q).toFixed(1) + ' s'),
        i === S.cur ? h('span', { class: 'st-partdots', 'aria-hidden': 'true' }, '⋯') : null)),
      h('button', { type: 'button', class: 'st-part add' + (ui.partPanel === 'new' ? ' on' : ''), title: 'Criar outra parte da mesma música a partir desta',
        onclick: () => { ui.partPanel = ui.partPanel === 'new' ? null : 'new'; render(); box.scrollTop = 0; } }, h('b', {}, '＋ Variação')));
  }
  const VARS = [
    ['igual', '⧉', 'Cópia igual', 'os mesmos instrumentos e notas; mude o que quiser'],
    ['melodia', '🎵', 'Outra melodia', 'mantém acordes, grave e batida; cria uma melodia nova'],
    ['calma', '🌙', 'Mais calma', 'sem batida e mais suave; boa para o início ou o final'],
    ['base', '🎹', 'Só a base', 'tira a melodia; boa para uma ponte'],
    ['cheia', '🔥', 'Mais cheia', 'mais forte e com a batida tocando; boa para o refrão'],
    ['vazia', '▫️', 'Vazia', 'os mesmos instrumentos e o mesmo som, sem notas'],
  ];
  const isMelody = (ch) => ch.kind === 'inst' && (NA ? NA.autoRole(ch) === 'melodia' : ch.role === 'Melodia');
  function makeVariation(kind) {
    if ((kind === 'melodia' || kind === 'base') && !NA) { toast('Carregando o assistente de notas… tente de novo em um instante.'); return; }
    stop();
    const src = P();
    src.ch.forEach((x) => { x.line ||= x.id; });
    const c = JSON.parse(JSON.stringify(src));
    c.id = nid();
    c.ch.forEach((x) => { x.id = nid(); x.solo = false; });
    let note = '';
    if (kind === 'melodia') {
      const m = c.ch.find((x) => x.notes.length && isMelody(x)) || c.ch.find((x) => x.kind === 'inst' && x.notes.length);
      if (m) {
        const A = S.na || {};
        m.notes = rebar(NA.generate(as16(c), m, { styleId: A.style || S.assist?.style || 'moderno', role: 'melodia', amount: A.amount || 'medio', seed: Math.floor(Math.random() * 2 ** 31) }).notes, 16, spbOf(c));
        note = `Nova melodia em ${m.name}.`;
      } else note = 'Não achei uma melodia para trocar: ficou uma cópia igual.';
    } else if (kind === 'calma') {
      for (const x of c.ch) { if (x.kind === 'kit') x.mute = true; else x.notes.forEach((nt) => { nt.v = +Math.max(0.2, (nt.v ?? 0.7) * 0.75).toFixed(2); }); }
      c.space = Math.min(0.85, (c.space ?? 0.35) + 0.2);
      note = 'A batida ficou desligada (🔇) e o resto mais suave.';
    } else if (kind === 'base') {
      const ms = c.ch.filter((x) => isMelody(x) && x.notes.length);
      const keep = c.ch.filter((x) => x.kind === 'inst' && x.notes.length && !ms.includes(x));
      (keep.length ? ms : ms.slice(0, 1)).forEach((x) => { x.mute = true; });
      note = ms.length ? 'A melodia ficou desligada (🔇); toque 🔊 para trazer de volta.' : 'Não achei melodia para tirar: ficou uma cópia igual.';
    } else if (kind === 'cheia') {
      for (const x of c.ch) {
        x.mute = false;
        x.notes.forEach((nt) => { nt.v = +Math.min(1, (nt.v ?? 0.7) * 1.15).toFixed(2); });
        if (x.kind === 'kit' && !x.notes.length) x.notes = newKitChannel(x.kit, c.bars, true, spbOf(c)).notes;
      }
      note = 'Tudo ligado e mais forte.';
    } else if (kind === 'vazia') {
      c.ch.forEach((x) => { x.notes = []; x.mute = false; });
      note = 'Mesmos instrumentos, sem notas: toque nas casas ou use 🎹 Editar notas.';
    }
    c.name = nextPartName(S.patterns, kind === 'calma' ? ['Intro', 'Final'] : kind === 'base' ? ['Ponte'] : kind === 'cheia' ? ['Refrão'] : []);
    S.patterns.splice(S.cur + 1, 0, c);
    S.cur += 1; ui.partPanel = null; ui.sel = null; ui.page = 0; sel.clear();
    resetPlayers(); changed(); render(); box.scrollTop = 0;
    toast(`“${c.name}” criada a partir de “${src.name}”. ${note}`);
  }
  function partsPanel() {
    const p = P();
    if (ui.partPanel === 'new') {
      return h('section', { class: 'st-card st-partpanel' },
        h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🎼'),
          h('span', { class: 'st-chtxt' }, h('b', {}, `Nova parte a partir de “${p.name}”`), h('small', {}, 'Começa com os mesmos instrumentos e o mesmo som. Depois mude notas e sons só nela.')),
          h('button', { type: 'button', class: 'st-close', 'aria-label': 'Fechar', onclick: () => { ui.partPanel = null; render(); } }, '✕')),
        h('div', { class: 'st-cards st-varcards' }, VARS.map(([k, ic, n, d]) => h('button', { type: 'button', class: 'st-opt', 'data-var': k, onclick: () => makeVariation(k) },
          h('span', { class: 'st-opti' }, ic), h('span', {}, h('b', {}, n), h('small', {}, d))))),
        h('small', { class: 'st-fhint' }, 'No envio para o Editor, escolha “A música toda” e as partes entram uma depois da outra, cada instrumento na sua faixa.'));
    }
    const i = S.cur, n = S.patterns.length;
    const setName = (v) => { v = String(v || '').trim().slice(0, 40); if (!v || v === p.name) return; p.name = v; changed(); render(); };
    const move = (d) => { const j = i + d; if (j < 0 || j >= n) return; S.patterns.splice(i, 1); S.patterns.splice(j, 0, p); S.cur = j; changed(); render(); };
    return h('section', { class: 'st-card st-partpanel' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🏷️'),
        h('span', { class: 'st-chtxt' }, h('b', {}, `Parte ${i + 1} de ${n}`), h('small', {}, 'o nome aparece nos blocos do Editor; a ordem é a ordem da música')),
        h('button', { type: 'button', class: 'st-close', 'aria-label': 'Fechar', onclick: () => { ui.partPanel = null; render(); } }, '✕')),
      h('label', { class: 'st-field' }, h('span', { class: 'st-flbl' }, 'Nome'),
        h('input', { type: 'text', class: 'st-partname', value: p.name, maxlength: 40, 'aria-label': 'Nome da parte', onchange: (e) => setName(e.target.value), onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } })),
      h('div', { class: 'st-pills' }, PART_NAMES.map((nm) => h('button', { type: 'button', class: 'st-pill' + (p.name === nm ? ' on' : ''), onclick: () => setName(nm) }, nm))),
      h('div', { class: 'st-addrow' },
        h('button', { type: 'button', class: 'st-btn', disabled: i === 0, onclick: () => move(-1) }, '◀ Mover para antes'),
        h('button', { type: 'button', class: 'st-btn', disabled: i === n - 1, onclick: () => move(1) }, 'Mover para depois ▶'),
        h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.partPanel = 'new'; render(); } }, '＋ Variação desta'),
        n > 1 ? h('button', { type: 'button', class: 'st-btn danger', onclick: () => { if (!confirmDel('a parte "' + p.name + '"')) return; stop(); S.patterns.splice(i, 1); S.cur = Math.max(0, i - 1); ui.partPanel = null; ui.sel = null; resetPlayers(); changed(); render(); } }, '🗑 Apagar parte') : null));
  }
  // mudanças de andamento/tom/escala valem para a música toda (todas as partes)
  const allParts = () => (EDIT ? [P()] : S.patterns);

  // ---------- som de um instrumento (brilho, vintage, eco, altura)
  function soundPanel(ch) {
    const p = P();
    const upd = () => { tuneSound(ch); changed(); render(); };
    const others = EDIT ? [] : S.patterns.filter((q) => q !== p).flatMap((q) => q.ch.filter((x) => lineOf(x) === lineOf(ch)));
    const shift = (d) => {
      const ns = ch.notes.map((nt) => nt.n);
      if (ch.base + d < 24 || ch.base + d > 96 || ns.some((x) => x + d < 21 || x + d > 108)) { toast('Não dá para ir mais ' + (d > 0 ? 'agudo.' : 'grave.')); return; }
      ch.base += d; ch.notes.forEach((nt) => { nt.n += d; }); changed(); render(); preview(ch, ch.base);
    };
    return h('div', { class: 'st-sound' },
      h('div', { class: 'st-setgrid' },
        field('Brilho', seg([[0.25, 'Escuro'], [0.45, 'Macio'], [0.6, 'Normal'], [0.8, 'Claro'], [1, 'Vivo']], ch.bright ?? 0.6, (v) => { ch.bright = v; upd(); }, 'Brilho'), 'escuro abafa os agudos; claro deixa mais nítido'),
        field('Vintage', seg([[0, 'Limpo'], [0.25, 'Leve'], [0.5, 'Médio'], [0.75, 'Forte']], ch.lofi || 0, (v) => { ch.lofi = v; upd(); }, 'Vintage'), 'som de fita antiga (lo-fi)'),
        field('Eco deste instrumento', seg([['m', 'Igual'], [0.1, 'Seco'], [0.35, 'Sala'], [0.6, 'Salão'], [0.85, 'Templo']], ch.space == null ? 'm' : ch.space, (v) => { ch.space = v === 'm' ? null : v; upd(); }, 'Eco'), '“Igual” segue o ambiente da música'),
        ch.kind === 'inst' ? field('Altura', h('div', { class: 'st-addrow' },
          h('button', { type: 'button', class: 'st-btn', onclick: () => shift(-12) }, '↓ Mais grave'),
          h('button', { type: 'button', class: 'st-btn', onclick: () => shift(12) }, '↑ Mais agudo')), 'sobe ou desce tudo uma oitava') : null),
      others.length ? h('button', { type: 'button', class: 'st-btn', onclick: () => {
        const src = JSON.parse(JSON.stringify(Object.fromEntries(SOUND_KEYS.filter((k) => k in ch).map((k) => [k, ch[k]]))));
        for (const x of others) {
          if (ch.kind === 'inst' && x.kind === 'inst') { const d = ch.base - x.base; if (d && d % 12 === 0) { x.notes.forEach((nt) => { nt.n += d; }); x.base = ch.base; } }
          for (const k of SOUND_KEYS) { if (k === 'pieces') continue; if (k in src) x[k] = JSON.parse(JSON.stringify(src[k])); else delete x[k]; } if (ch.kind === 'kit') x.pieces = [...new Set([...(x.pieces || []), ...ch.pieces])]; }
        changed(); toast(`Som copiado para ${others.length} ${others.length > 1 ? 'outras partes' : 'outra parte'} (as notas de cada parte continuam as mesmas).`);
      } }, `⧉ Usar este som nas outras partes (${others.length})`) : null);
  }

  // ---------- cabeçalho fixo
  function header() {
    const p = P();
    playBtn = h('button', { class: 'st-playbtn', type: 'button', onclick: play, title: 'Tocar / parar (barra de espaço)' });
    updPlay(); queueMicrotask(updUndo);
    return h('header', { class: 'st-header' },
      h('div', { class: 'st-title' }, h('img', { class: 'st-logo', src: 'icons/logo.svg', width: 38, height: 38, alt: '' }), h('div', {}, h('b', {}, EDIT ? '🎹 Editar notas' : 'Estúdio'), h('small', {}, EDIT ? EDIT.title : 'crie seus próprios sons'))),
      EDIT ? null : partsStrip(),
      h('div', { class: 'st-undo' },
        (undoBtn = h('button', { type: 'button', class: 'st-ubtn', 'aria-label': 'Desfazer', title: 'Desfazer (Ctrl+Z)', onclick: undo }, h('span', { 'aria-hidden': 'true' }, '↶'), h('small', {}, 'Desfazer'))),
        (redoBtn = h('button', { type: 'button', class: 'st-ubtn', 'aria-label': 'Refazer', title: 'Refazer (Ctrl+Shift+Z)', onclick: redo }, h('span', { 'aria-hidden': 'true' }, '↷'), h('small', {}, 'Refazer')))),
      playBtn,
      h('button', { class: 'st-close', type: 'button', 'aria-label': 'Fechar', title: 'Fechar (Esc)', onclick: close }, '✕'));
  }

  // ---------- assistente
  function assistCard() {
    const A = (S.assist ||= { goal: 'relaxar', style: 'moderno' });
    const make = () => {
      if (!ASSIST) { toast('Carregando o assistente…'); return; }
      stop();
      const p = P();
      const empty = !p.ch.some((c) => c.notes.length);
      const np = ASSIST.assistPattern(A.goal, A.style, { seed: Math.floor(Math.random() * 2 ** 31), makeInst: newInstChannel, makeKit: newKitChannel,
        insts: A.insts || [], count: A.count || null, drums: A.drums || 'auto', speed: A.speed || 'auto' });
      const pat = { id: nid(), ...np };
      if (p.spb) { pat.ch.forEach((c) => { c.notes = rebar(c.notes, 16, p.spb); }); pat.spb = p.spb; pat.sig = p.sig; } // mesmo compasso das outras partes
      delete pat.resumo;
      if (empty) { pat.id = p.id; pat.name = p.name; S.patterns[S.cur] = pat; } else { pat.name = nextPartName(S.patterns); S.patterns.push(pat); S.cur = S.patterns.length - 1; }
      ui.sel = null; ui.page = 0; ui.resumo = np.resumo; ui.assistOpen = false;
      changed(); render();
      toast('Pronto! Toque ▶ Tocar para ouvir.');
    };
    const G = ASSIST?.GOALS || {}, St = ASSIST?.STYLES || {};
    const open = ui.assistOpen ?? !P().ch.some((c) => c.notes.length);
    const body = h('div', { class: 'st-assist-body' },
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '1'), h('b', {}, 'Para que é a música?')),
      h('div', { class: 'st-cards' }, Object.entries(G).map(([k, g]) => h('button', { type: 'button', class: 'st-opt' + (A.goal === k ? ' on' : ''), onclick: () => { A.goal = k; changed(); render(); } },
        h('span', { class: 'st-opti' }, g.icon), h('span', {}, h('b', {}, g.name), h('small', {}, g.dica))))),
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '2'), h('b', {}, 'Qual estilo?')),
      h('div', { class: 'st-pills' }, Object.entries(St).map(([k, s]) => h('button', { type: 'button', class: 'st-pill' + (A.style === k ? ' on' : ''), onclick: () => { A.style = k; changed(); render(); } }, s.icon + ' ' + s.name))),
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '3'), h('b', {}, 'Quais instrumentos?'), h('small', { class: 'st-qopt' }, 'opcional')),
      h('div', { class: 'st-chosen' },
        ...(A.insts || []).map((id) => h('span', { class: 'st-chip' }, (typeOf(id)?.icon || '🎵') + ' ' + clean(INSTRUMENTS[id] || id),
          h('button', { type: 'button', 'aria-label': 'Tirar ' + clean(INSTRUMENTS[id] || id), onclick: () => { A.insts = A.insts.filter((x) => x !== id); changed(); render(); } }, '✕'))),
        h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.picker = { assist: true, type: availableTypes()[0].id }; render(); } }, (A.insts || []).length ? '＋ Outro' : '＋ Escolher instrumentos'),
        !(A.insts || []).length ? h('small', { class: 'st-fhint' }, 'Deixe vazio e a IA escolhe os que combinam com o estilo.') : null),
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '4'), h('b', {}, 'Quantos instrumentos?'), h('small', { class: 'st-qopt' }, 'opcional')),
      seg([[0, 'A IA escolhe'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], A.count || 0, (v) => { A.count = v || null; changed(); render(); }, 'Quantidade de instrumentos'),
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '5'), h('b', {}, 'Com batida ou percussão?'), h('small', { class: 'st-qopt' }, 'opcional')),
      seg([['auto', 'A IA escolhe'], ['sim', '🥁 Com'], ['nao', '🔇 Sem']], A.drums || 'auto', (v) => { A.drums = v; changed(); render(); }, 'Percussão'),
      h('div', { class: 'st-q' }, h('span', { class: 'st-qn' }, '6'), h('b', {}, 'Velocidade'), h('small', { class: 'st-qopt' }, 'opcional')),
      seg(Object.entries(ASSIST?.SPEEDS || { auto: 'A IA escolhe' }), A.speed || 'auto', (v) => { A.speed = v; changed(); render(); }, 'Velocidade'),
      h('div', { class: 'st-assist-go' },
        h('button', { type: 'button', class: 'st-cta', onclick: make }, '✨ Criar a música para mim'),
        h('small', { class: 'st-fhint' }, 'O que você não escolher, eu escolho: instrumentos, notas, ritmo e velocidade. Depois dá para mudar tudo. Toque de novo para outra versão.')));
    return h('section', { class: 'st-card st-assist' + (open ? ' open' : '') },
      h('button', { type: 'button', class: 'st-cardhead', 'aria-expanded': open ? 'true' : 'false', onclick: () => { ui.assistOpen = !open; render(); } },
        h('span', { class: 'st-cardico' }, '✨'), h('span', { class: 'st-cardt' }, h('b', {}, 'Assistente de criação'), h('small', {}, open ? 'escolha o que quiser; o resto eu decido' : `${G[A.goal]?.icon || ''} ${G[A.goal]?.name || ''} · ${St[A.style]?.icon || ''} ${St[A.style]?.name || ''} — toque para mudar`)),
        h('span', { class: 'st-chev' }, open ? '▴' : '▾')),
      open ? body : null,
      ui.resumo ? h('p', { class: 'st-resumo' }, '🎼 ' + ui.resumo) : null);
  }

  // ---------- ajustes da música
  function settingsCard() {
    const p = P();
    const bpmIn = h('input', { type: 'number', min: 40, max: 220, step: 1, value: p.bpm, 'aria-label': 'Velocidade em BPM', onchange: (e) => { const v = Math.max(40, Math.min(220, Math.round(+e.target.value || 72))); allParts().forEach((q) => { q.bpm = v; }); resetPlayers(); changed(); render(); } });
    const bump = (d) => { const v = Math.max(40, Math.min(220, p.bpm + d)); allParts().forEach((q) => { q.bpm = v; }); resetPlayers(); changed(); render(); };
    const many = allParts().length > 1;
    return h('section', { class: 'st-card st-settings' },
      h('div', { class: 'st-setgrid' },
        field('Velocidade', h('div', { class: 'st-stepper' },
          h('button', { type: 'button', 'aria-label': 'Mais lento', onclick: () => bump(-2) }, '−'), bpmIn, h('span', { class: 'st-unit' }, 'BPM'),
          h('button', { type: 'button', 'aria-label': 'Mais rápido', onclick: () => bump(2) }, '＋')), speedWord(p.bpm) + (many ? ' · vale para todas as partes' : '')),
        field(many ? 'Tamanho desta parte' : 'Tamanho do trecho', seg([[1, '1'], [2, '2'], [4, '4'], [8, '8'], [16, '16']], p.bars, (v) => setBars(v), 'Compassos'), `${p.bars} ${p.bars > 1 ? 'compassos' : 'compasso'} · ${partSecs(p).toFixed(1)} s, repete em loop`),
        field('Ambiente', seg([[0.1, 'Seco'], [0.35, 'Sala'], [0.6, 'Salão'], [0.85, 'Templo']], p.space, (v) => { p.space = v; changed(); render(); }, 'Ambiência'), 'quanto eco a música tem')),
      h('details', { class: 'st-adv', open: !!ui.advOpen, ontoggle: (e) => { ui.advOpen = e.target.open; } },
        h('summary', {}, 'Ajustes musicais (opcional)'),
        h('div', { class: 'st-setgrid' },
          field('Tom', selEl('Tom', NOTAS.map((n, i) => [i, n]), p.key, (v) => { for (const q of allParts()) { const d = +v - q.key; q.key = +v; for (const ch of q.ch) if (ch.kind === 'inst') { ch.base += d; ch.notes.forEach((nt) => { nt.n += d; }); } } changed(); render(); }), many ? 'muda a altura de todas as partes' : 'muda a altura de tudo'),
          field('Escala', selEl('Escala', Object.keys(SCALE_PT).filter((k) => SCALES[k]).map((k) => [k, SCALE_PT[k]]), p.scale, (v) => { allParts().forEach((q) => { q.scale = v; }); changed(); render(); }), 'as notas que combinam'),
          field('Compasso', selEl('Compasso', SIG_LIST.map((x) => [x, x + ({ '4/4': ' (o mais comum)', '3/4': ' (valsa)', '6/8': ' (balançado)', '2/4': ' (marcha, baião)' }[x] || '')]), p.sig || '4/4', setSig), 'quantos tempos tem cada compasso'),
          field('Balanço', selEl('Swing', [[0, 'Reto'], [0.25, 'Leve'], [0.5, 'Médio'], [0.75, 'Forte']], p.swing, (v) => { allParts().forEach((q) => { q.swing = +v; }); changed(); }), 'swing'),
          field('Afinação', selEl('Afinação', [[440, 'Lá 440 Hz (padrão)'], [432, 'Lá 432 Hz']], p.tune || 440, (v) => { allParts().forEach((q) => { q.tune = +v; }); changed(); }), null))));
  }

  // ---------- canais
  function stepsRow(label, onLabel, isOn, onTap, labelTitle, velOf) {
    const vcls = (i) => { const nt = velOf?.(i); if (!nt) return ''; const v = nt.v ?? 0.8; return nt.r > 1 ? ' roll r' + nt.r : v < 0.5 ? ' ghost' : v > 0.9 ? ' acc' : ''; };
    const B = spb(), beat = beatOf(P().sig), groups = Array.from({ length: Math.ceil(B / beat) }, (_, g) => Math.min(beat, B - g * beat));
    const cells = Array.from({ length: B }, (_, i) => h('button', { type: 'button', class: 'st-cell' + (isOn(i) ? ' on' : '') + vcls(i), 'data-i': i, 'aria-label': `Casa ${i + 1}`, 'aria-pressed': isOn(i) ? 'true' : 'false',
      onclick: (e) => { onTap(i); const on = isOn(i); const el = e.currentTarget; el.classList.toggle('on', on); el.classList.remove('ghost', 'acc', 'roll', 'r2', 'r3', 'r4'); const c = vcls(i).trim(); if (c) el.classList.add(...c.split(' ')); el.setAttribute('aria-pressed', on ? 'true' : 'false'); changed(); } }));
    return h('div', { class: 'st-row' }, h('button', { type: 'button', class: 'st-lbl', onclick: onLabel, title: labelTitle || label }, label),
      B === 16 ? h('div', { class: 'st-steps' }, [0, 1, 2, 3].map((g) => h('div', { class: 'st-beat' }, cells.slice(g * 4, g * 4 + 4))))
        : h('div', { class: 'st-steps' + (B > 16 ? ' wide' : ''), style: `grid-template-columns:${groups.map((n) => `minmax(0,${n}fr)`).join(' ')}` }, groups.map((n, g) => h('div', { class: 'st-beat', style: `grid-template-columns:repeat(${n},minmax(0,1fr))` }, cells.slice(g * beat, g * beat + n)))));
  }

  function channelBlock(ch) {
    const p = P();
    const off = ui.page * spb();
    const pl = () => live.players.get(ch.id);
    const role = ch.role || (ch.kind === 'kit' ? 'Ritmo' : 'Instrumento');
    const head = h('div', { class: 'st-chhead' },
      h('button', { type: 'button', class: 'st-chname', title: 'Trocar o instrumento', onclick: () => { ui.picker = { chId: ch.id, kit: ch.kind === 'kit', type: ch.kind === 'kit' ? 'kits' : typeOf(ch.inst)?.id }; render(); } },
        h('span', { class: 'st-chico' }, ch.icon), h('span', { class: 'st-chtxt' }, h('b', {}, ch.name), h('small', {}, role + ' · trocar'))),
      h('div', { class: 'st-chctl' },
        h('button', { type: 'button', class: 'st-tg' + (ch.mute ? ' on warn' : ''), title: ch.mute ? 'Ligar o som deste canal' : 'Silenciar este canal', 'aria-pressed': ch.mute ? 'true' : 'false', onclick: () => { ch.mute = !ch.mute; changed(); render(); } }, ch.mute ? '🔇' : '🔊'),
        h('button', { type: 'button', class: 'st-tg' + (ch.solo ? ' on' : ''), title: 'Ouvir só este canal', 'aria-pressed': ch.solo ? 'true' : 'false', onclick: () => { ch.solo = !ch.solo; changed(); render(); } }, 'Solo'),
        h('button', { type: 'button', class: 'st-tg st-sndbtn' + (ui.soundOpen === ch.id ? ' on' : ''), title: 'Editar o som deste instrumento (brilho, vintage, eco, altura)', 'aria-pressed': ui.soundOpen === ch.id ? 'true' : 'false', onclick: () => { ui.soundOpen = ui.soundOpen === ch.id ? null : ch.id; render(); } }, '🎚 Som'),
        h('input', { type: 'range', min: 0, max: 1.2, step: 0.01, value: ch.vol, class: 'st-vol', 'aria-label': 'Volume de ' + ch.name, title: 'Volume', oninput: (e) => { ch.vol = +e.target.value; if (pl()) pl().g.gain.value = ch.vol; changed(); } }),
        h('details', { class: 'st-more' }, h('summary', { 'aria-label': 'Mais opções', title: 'Mais opções' }, '⋯'),
          h('div', { class: 'st-menu' },
            h('button', { type: 'button', onclick: () => { const c = JSON.parse(JSON.stringify(ch)); c.id = nid(); c.name += ' 2'; p.ch.splice(p.ch.indexOf(ch) + 1, 0, c); changed(); render(); } }, '⧉ Duplicar canal'),
            h('button', { type: 'button', onclick: () => { ch.notes = ch.notes.filter((nt) => Math.floor(nt.s / spb()) !== ui.page); changed(); render(); } }, '⌫ Limpar este compasso'),
            h('button', { type: 'button', class: 'danger', onclick: () => { p.ch.splice(p.ch.indexOf(ch), 1); if (pl()) { try { pl().g.disconnect(); pl().f?.disconnect(); } catch {} live.players.delete(ch.id); } if (ui.sel === ch.id) ui.sel = null; changed(); render(); } }, '🗑 Apagar canal')))));
    const rows = [];
    if (ui.soundOpen === ch.id) rows.push(soundPanel(ch));
    if (ch.kind === 'kit') {
      for (const d of ch.pieces) rows.push(stepsRow(nameOf(d), () => preview(ch, d, 0, 0.85),
        (i) => ch.notes.some((nt) => nt.drum === d && Math.floor(nt.s) === off + i),
        (i) => { const k = ch.notes.findIndex((nt) => nt.drum === d && Math.floor(nt.s) === off + i); if (k >= 0) ch.notes.splice(k, 1); else { const [kv, kr] = (ui.kitHit || '0.8').split('r'); const nt = { s: off + i, drum: d, v: +kv }; if (kr) nt.r = +kr; ch.notes.push(nt); preview(ch, d, 0, nt.v, null, nt.r); } }, 'Ouvir ' + nameOf(d),
        (i) => ch.notes.find((nt) => nt.drum === d && Math.floor(nt.s) === off + i)));
      rows.push(h('div', { class: 'st-chfoot' },
        h('select', { 'aria-label': 'Ritmo pronto', onchange: (e) => { const k = e.target.value; if (!k) return; const nc = newKitChannel(k, p.bars, true, spb()); Object.assign(ch, { pieces: nc.pieces, notes: nc.notes, kit: k, name: nc.name, color: nc.color }); resetPlayers(); changed(); render(); } },
          h('option', { value: '' }, '🥁 Trocar por um ritmo pronto…'), ...kitOptions(h)),
        h('select', { 'aria-label': 'Adicionar peça', onchange: (e) => { const v = e.target.value; if (v === 'smp') { ui.picker = { chId: ch.id, type: 'smp', piece: true }; render(); return; } if (v && !ch.pieces.includes(v)) { ch.pieces.push(v); resetPlayers(); changed(); render(); } } },
          h('option', { value: '' }, '＋ Adicionar peça…'), h('option', { value: 'smp' }, '🎙️ Um áudio meu…'), ...DRUM_ALL.filter((d) => !ch.pieces.includes(d)).map((d) => h('option', { value: d }, DRUM_NAMES[d])))),
        h('div', { class: 'st-kitopts' },
          h('label', {}, h('small', {}, 'Cor do som'), h('select', { onchange: (e) => { ch.color = e.target.value || null; resetPlayers(); changed(); } },
            ...Object.entries(KIT_COLORS).map(([k, c]) => h('option', { value: k === 'limpo' ? '' : k, selected: (ch.color || '') === (k === 'limpo' ? '' : k) }, c.name)))),
          h('label', {}, h('small', {}, 'Afinação'), h('select', { onchange: (e) => { ch.pitch = +e.target.value; resetPlayers(); changed(); } },
            ...[[-7, 'Bem grave (−7)'], [-5, 'Grave (−5)'], [-3, 'Um pouco grave (−3)'], [-1, 'Levemente grave (−1)'], [0, 'Original'], [2, 'Agudo (+2)'], [4, 'Bem agudo (+4)']].map(([v, t]) => h('option', { value: v, selected: (ch.pitch || 0) === v }, t)))),
          h('label', {}, h('small', {}, 'Jeito humano'), h('select', { onchange: (e) => { ch.human = +e.target.value; changed(); } },
            ...[[0, 'Robô (exato)'], [0.5, 'Leve'], [1, 'Humano'], [1.6, 'Bem solto']].map(([v, t]) => h('option', { value: v, selected: (ch.human || 0) === v }, t)))),
          h('label', {}, h('small', {}, 'Toque novo entra'), h('select', { onchange: (e) => { ui.kitHit = e.target.value; } },
            ...[['0.8', 'Normal'], ['1', 'Forte (acento)'], ['0.38', 'Fantasma (baixinho)'], ['0.7r2', 'Rolo de 2 (rápido)'], ['0.7r3', 'Rolo de 3 (trap)'], ['0.65r4', 'Rolo de 4 (bem rápido)']].map(([v, t]) => h('option', { value: v, selected: (ui.kitHit || '0.8') === v }, t))))));
    } else {
      rows.push(stepsRow(noteName(ch.base), () => preview(ch, ch.base),
        (i) => ch.notes.some((nt) => Math.floor(nt.s) === off + i),
        (i) => { if (ch.notes.some((nt) => Math.floor(nt.s) === off + i)) ch.notes = ch.notes.filter((nt) => Math.floor(nt.s) !== off + i); else { ch.notes.push({ s: off + i, n: ch.base, d: Math.min(ui.len, p.bars * spb() - off - i), v: ui.vel }); preview(ch, ch.base, ui.len * 60 / p.bpm / 4, ui.vel); } if (ui.sel === ch.id) drawRoll(); }, 'Ouvir a nota ' + noteName(ch.base)));
      rows.push(h('div', { class: 'st-chfoot' },
        h('button', { type: 'button', class: 'st-notesbtn' + (ui.sel === ch.id ? ' on' : ''), onclick: () => { ui.sel = ui.sel === ch.id ? null : ch.id; render(); if (ui.sel) setTimeout(() => box.querySelector('.st-roll')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); } },
          ui.sel === ch.id ? '🎹 Fechar notas' : `🎹 Editar notas (${ch.notes.length})`),
        h('small', { class: 'st-fhint' }, 'as casas tocam a nota ' + noteName(ch.base))));
    }
    return h('div', { class: 'st-ch' + (ch.mute ? ' muted' : '') + (ui.sel === ch.id ? ' sel' : ''), 'data-role': role }, head, ...rows);
  }

  // ---------- piano roll do canal selecionado (v1.24: selecionar, mover, esticar, efeitos por nota)
  const COARSE = matchMedia('(pointer: coarse)').matches;
  const RH = COARSE ? 26 : 20, CW0 = COARSE ? 30 : 24; let CW = CW0;
  const setZoom = (z) => { ui.zoom = Math.max(0.5, Math.min(4, z)); CW = Math.round(CW0 * ui.zoom); };
  const grid = () => ui.grid || 1, minD = () => Math.min(1, grid()), durOf = (x) => Math.max(0.25, x.d || 1);
  let rollGrid = null, rollCh = null, rollRowsCache = [];
  const sel = new Set(); // notas selecionadas (objetos de ch.notes)
  function rollRows(ch) {
    const p = P(); const sc = SCALES[p.scale] || SCALES.major;
    const rows = [];
    const keep = new Set(ch.notes.map((nt) => nt.n));
    const ns = ch.notes.map((nt) => nt.n);
    const hi = Math.max(ch.base + 24, ...ns), lo = Math.min(ch.base - 12, ...ns);
    for (let n = hi; n >= lo; n--) { const pc = ((n - p.key) % 12 + 12) % 12; const inScale = sc.includes(pc); if (ui.scaleOnly && !inScale && !keep.has(n)) continue; rows.push({ n, inScale, root: pc === 0 }); }
    return rows;
  }
  const rowOf = (n) => rollRowsCache.findIndex((r) => r.n === n);
  function noteEl(nt) {
    const ri = rowOf(nt.n);
    if (ri < 0) return null;
    const art = nt.a ? ARTS[nt.a] : null;
    const w = Math.max(5, durOf(nt) * CW - 2);
    const el = h('div', { class: 'rnote' + (sel.has(nt) ? ' sel' : '') + (nt.a ? ' art' : ''), title: noteName(nt.n) + (art ? ' · ' + art.name : ''),
      style: `left:${nt.s * CW}px;top:${ri * RH + 1}px;width:${w}px;height:${RH - 2}px;--o:${0.45 + (nt.v ?? 0.7) * 0.55}` },
      nt.fi ? h('i', { class: 'rfi', style: `width:${Math.round(nt.fi * w)}px` }) : null,
      nt.fo ? h('i', { class: 'rfo', style: `width:${Math.round(nt.fo * w)}px` }) : null,
      art && w > 20 ? h('span', { class: 'rart' }, art.icon) : null,
      h('span', { class: 'rh', title: 'Arraste para esticar ou encurtar' }));
    el._nt = nt;
    return el;
  }
  function drawRoll() {
    if (!rollGrid || !rollCh) return;
    rollGrid.querySelectorAll('.rnote, .rghost').forEach((e) => e.remove());
    if (ui.ghost !== false) for (const o of P().ch) if (o !== rollCh && o.kind === 'inst' && !o.mute) for (const nt of o.notes) { const ri = rowOf(nt.n); if (ri >= 0) rollGrid.append(h('i', { class: 'rghost', style: `left:${nt.s * CW}px;top:${ri * RH + 3}px;width:${durOf(nt) * CW - 2}px;height:${RH - 6}px` })); }
    for (const nt of rollCh.notes) { const e = noteEl(nt); if (e) rollGrid.append(e); }
    pro.drawVel?.(); const bar = box.querySelector('.st-selbar'); if (bar) bar.replaceWith(selBar(rollCh));
  }
  const s16 = () => 60 / P().bpm / 4;
  const hear = (ch, list) => { const t0 = Math.min(...list.map((x) => x.s)); for (const nt of list.slice(0, 12)) setTimeout(() => preview(ch, nt.n, durOf(nt) * s16(), nt.v ?? 0.7, nt), (nt.s - t0) * s16() * 1000); };
  function editSel(fn, rerender = false) { if (!rollCh || !sel.size) return; for (const nt of sel) fn(nt); changed(); if (rerender) render(); else { drawRoll(); refreshRack(); } }
  function selBar(ch) {
    const p = P(); const steps = p.bars * spb();
    if (!sel.size) return h('div', { class: 'st-selbar empty' }, h('small', { class: 'st-fhint' }, ui.tool === 'select' ? 'Arraste sobre as notas para marcar várias. Toque numa nota para marcar ou desmarcar.' : 'Toque numa casa vazia para criar uma nota. Toque numa nota para selecionar; arraste para mover e puxe a borda direita para esticar.'));
    const list = [...sel];
    const one = list.length === 1 ? list[0] : null;
    const same = (k, def = 0) => { const v = list[0][k] ?? def; return list.every((x) => (x[k] ?? def) === v) ? v : null; };
    const arts = [['', 'Nenhum', '✖️'], ...Object.entries(ARTS).map(([k, a]) => [k, a.name, a.icon])];
    const curA = same('a', '');
    const move = (ds, dn) => editSel((nt) => { nt.s = r2(Math.max(0, Math.min(steps - durOf(nt), nt.s + ds))); if (dn) { const ri = rowOf(nt.n); const nr = rollRowsCache[Math.max(0, Math.min(rollRowsCache.length - 1, (ri < 0 ? 0 : ri) - dn))]; if (nr) nt.n = nr.n; } });
    return h('div', { class: 'st-selbar' },
      h('div', { class: 'st-selhead' },
        h('b', {}, one ? `Nota ${noteName(one.n)}` : `${list.length} notas selecionadas`),
        h('button', { type: 'button', class: 'st-btn ghost', onclick: () => hear(ch, list) }, '▶ Ouvir'),
        h('button', { type: 'button', class: 'st-btn ghost', title: 'Fazer uma cópia logo depois', onclick: () => {
          const a0 = Math.min(...list.map((x) => x.s)), a1 = Math.max(...list.map((x) => x.s + durOf(x)));
          const span = a1 - a0; if (a1 + span > steps) { toast('Não cabe uma cópia depois destas notas. Aumente o tamanho do trecho.'); return; }
          const copies = list.map((x) => ({ ...x, s: x.s + span })); ch.notes.push(...copies); sel.clear(); copies.forEach((x) => sel.add(x)); changed(); drawRoll(); refreshRack(); } }, '⧉ Duplicar'),
        list.length > 1 ? h('button', { type: 'button', class: 'st-btn ghost', title: 'Junta as notas numa nota só, do começo da primeira ao fim da última', onclick: () => {
          const srt = list.sort((x, y) => x.s - y.s); const first = srt[0]; const end = Math.max(...srt.map((x) => x.s + durOf(x)));
          first.d = end - first.s; ch.notes = ch.notes.filter((x) => x === first || !sel.has(x)); sel.clear(); sel.add(first); changed(); drawRoll(); refreshRack(); toast('Notas mescladas numa só.'); } }, '⟷ Mesclar') : null,
        h('button', { type: 'button', class: 'st-btn ghost danger', onclick: () => { ch.notes = ch.notes.filter((x) => !sel.has(x)); sel.clear(); changed(); drawRoll(); refreshRack(); } }, '🗑 Apagar'),
        h('button', { type: 'button', class: 'st-btn ghost', 'aria-label': 'Desmarcar', title: 'Desmarcar', onclick: () => { sel.clear(); drawRoll(); } }, '✕')),
      h('div', { class: 'st-selrow' }, h('span', { class: 'st-flbl' }, 'Efeito'),
        h('div', { class: 'st-pills st-artpills' }, arts.map(([k, name, icon]) => h('button', { type: 'button', class: 'st-pill' + (curA === k ? ' on' : ''), title: k ? ARTS[k].dica : 'Sem efeito', onclick: () => { editSel((nt) => { if (k) nt.a = k; else delete nt.a; }); hear(ch, [...sel]); } }, icon + ' ' + name)))),
      curA && ARTS[curA] ? h('small', { class: 'st-fhint' }, ARTS[curA].icon + ' ' + ARTS[curA].name + ': ' + ARTS[curA].dica + '.') : null,
      h('div', { class: 'st-selgrid' },
        field('Entrada suave', seg(FADES, same('fi', 0), (v) => editSel((nt) => { if (v) nt.fi = v; else delete nt.fi; }, true), 'Entrada suave')),
        field('Saída suave', seg(FADES, same('fo', 0), (v) => editSel((nt) => { if (v) nt.fo = v; else delete nt.fo; }, true), 'Saída suave')),
        field('Força', seg(VELS, same('v', 0.7), (v) => editSel((nt) => { nt.v = v; }, true), 'Força')),
        field('Duração', h('div', { class: 'st-stepper dur' },
          h('button', { type: 'button', 'aria-label': 'Encurtar', onclick: () => editSel((nt) => { nt.d = r2(Math.max(minD(), nt.d - grid())); }) }, '−'),
          h('span', { class: 'st-unit st-durv' }, one ? `${String(Math.round(one.d * 100) / 100).replace('.', ',')} ${one.d > 1 ? 'casas' : 'casa'}` : 'várias'),
          h('button', { type: 'button', 'aria-label': 'Esticar', onclick: () => editSel((nt) => { nt.d = r2(Math.min(steps - nt.s, nt.d + grid())); }) }, '＋'))),
        field('Mover', h('div', { class: 'st-arrows' },
          h('button', { type: 'button', 'aria-label': 'Para a esquerda', onclick: () => move(-grid(), 0) }, '←'),
          h('button', { type: 'button', 'aria-label': 'Para a direita', onclick: () => move(grid(), 0) }, '→'),
          h('button', { type: 'button', 'aria-label': 'Mais agudo', onclick: () => move(0, 1) }, '↑'),
          h('button', { type: 'button', 'aria-label': 'Mais grave', onclick: () => move(0, -1) }, '↓')))));
  }
  function rollPanel(ch) {
    const p = P(); const steps = p.bars * spb(); const rows = rollRows(ch); setZoom(ui.zoom || 1);
    if (rollCh !== ch) for (const nt of [...sel]) if (!ch.notes.includes(nt)) sel.delete(nt);
    rollCh = ch; rollRowsCache = rows;
    for (const nt of [...sel]) if (!ch.notes.includes(nt)) sel.delete(nt);
    rollGrid = h('div', { class: 'rollgrid' + (ui.tool === 'select' ? ' lasso' : ''), style: `width:${steps * CW}px;height:${rows.length * RH}px;--cw:${CW * Math.min(4, grid())}px;--rh:${RH}px;--bar:${spb() * CW}px;--beat:${beatOf(p.sig) * CW}px` });
    rows.forEach((r, i) => { if (r.inScale) rollGrid.append(h('div', { class: 'rollrow' + (r.root ? ' root' : ''), style: `top:${i * RH}px;height:${RH}px` })); });
    rollGrid.append(h('div', { class: 'st-rollhead', style: `display:none;width:${CW}px` }));
    // ---- toque / mouse na grade
    let drag = null;
    const cellAt = (e) => { const r = rollGrid.getBoundingClientRect(); return { s: snapDown((e.clientX - r.left) / CW, grid()), ri: Math.floor((e.clientY - r.top) / RH), x: e.clientX - r.left, y: e.clientY - r.top }; };
    rollGrid.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const el = e.target.closest('.rnote');
      const c = cellAt(e);
      if (el) {
        const nt = el._nt;
        const add = e.shiftKey || e.ctrlKey || e.metaKey || ui.tool === 'select';
        if (add) { if (sel.has(nt) && !e.target.classList.contains('rh')) { drag = { kind: 'toggleoff', nt, x0: e.clientX, y0: e.clientY }; } else sel.add(nt); }
        else if (!sel.has(nt)) { sel.clear(); sel.add(nt); }
        const items = [...sel].map((x) => ({ nt: x, s: x.s, n: x.n, d: x.d, ri: rowOf(x.n) }));
        drag = { kind: e.target.classList.contains('rh') ? 'resize' : drag?.kind || 'move', nt, x0: e.clientX, y0: e.clientY, items, moved: false };
        rollGrid.setPointerCapture(e.pointerId);
        drawRoll();
        e.preventDefault();
      } else {
        if (ui.tool === 'select') {
          drag = { kind: 'lasso', x0: c.x, y0: c.y, box: h('div', { class: 'rlasso' }), add: e.shiftKey };
          rollGrid.append(drag.box); rollGrid.setPointerCapture(e.pointerId); e.preventDefault();
        } else drag = { kind: 'tap', x0: e.clientX, y0: e.clientY, c };
      }
    });
    rollGrid.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (drag.kind === 'tap') { if (Math.hypot(dx, dy) > 8) drag = null; return; }
      if (drag.kind === 'lasso') {
        const c = cellAt(e); const x = Math.min(c.x, drag.x0), y = Math.min(c.y, drag.y0), w = Math.abs(c.x - drag.x0), hh = Math.abs(c.y - drag.y0);
        Object.assign(drag.box.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' }); drag.rect = { x, y, w, h: hh }; return;
      }
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      if (drag.kind === 'toggleoff') drag.kind = 'move';
      const ds = snap(dx / CW, grid()), dr = Math.round(dy / RH);
      for (const it of drag.items) {
        if (drag.kind === 'resize') it.nt.d = r2(Math.max(minD(), Math.min(steps - it.nt.s, it.d + ds)));
        else {
          it.nt.s = r2(Math.max(0, Math.min(steps - durOf(it.nt), it.s + ds)));
          if (it.ri >= 0) { const nr = rows[Math.max(0, Math.min(rows.length - 1, it.ri + dr))]; if (nr) it.nt.n = nr.n; }
        }
      }
      drawRoll();
    });
    const end = (e) => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.kind === 'tap') {
        const { s, ri } = d.c;
        if (s < 0 || s >= steps || ri < 0 || ri >= rows.length) return;
        if (sel.size && !e.shiftKey) { sel.clear(); drawRoll(); return; } // primeiro toque fora só desmarca
        const n = rows[ri].n;
        const len = [0.5, 4 / 3, 2 / 3].includes(grid()) ? r2(grid()) : ui.len; // grade fina: a nota nasce do tamanho da casa
        const made = chordAt(ui.stamp || '', n, p.key, SCALES[p.scale] || SCALES.major).map((iv) => ({ s, n: n + iv, d: Math.min(len, steps - s), v: ui.vel }));
        ch.notes.push(...made); sel.clear(); made.forEach((x) => sel.add(x));
        if (made.some((x) => rowOf(x.n) < 0)) render(); else drawRoll();
        changed(); refreshRack();
        made.forEach((x) => preview(ch, x.n, len * s16(), ui.vel));
      } else if (d.kind === 'lasso') {
        d.box.remove();
        if (!d.add) sel.clear();
        if (d.rect && d.rect.w + d.rect.h > 6) {
          const r = d.rect;
          for (const nt of ch.notes) { const ri = rowOf(nt.n); if (ri < 0) continue; const x0 = nt.s * CW, x1 = x0 + durOf(nt) * CW, y0 = ri * RH, y1 = y0 + RH; if (x1 > r.x && x0 < r.x + r.w && y1 > r.y && y0 < r.y + r.h) sel.add(nt); }
        }
        drawRoll();
      } else if (d.kind === 'toggleoff') { sel.delete(d.nt); drawRoll(); }
      else if (d.moved) { changed(); refreshRack(); drawRoll(); if (d.kind === 'move' && d.items.length === 1) preview(ch, d.nt.n, durOf(d.nt) * s16(), d.nt.v ?? 0.7); }
      else if (d.kind === 'move' && d.items.length === 1) preview(ch, d.nt.n, durOf(d.nt) * s16(), d.nt.v ?? 0.7, d.nt);
    };
    rollGrid.addEventListener('pointerup', end);
    rollGrid.addEventListener('click', () => {}); // conta como "tocável": o celular não desvia o dedo para os nomes das notas ao lado
    rollGrid.addEventListener('pointercancel', () => { if (drag?.box) drag.box.remove(); drag = null; });
    const labels = h('div', { class: 'rolllabels', style: `height:${rows.length * RH}px` }, rows.map((r) => h('div', { class: 'rlabel' + (r.root ? ' root' : '') + (r.inScale ? '' : ' off'), style: `height:${RH}px`, onclick: () => preview(ch, r.n) }, noteName(r.n))));
    const idea = () => {
      const oct = Math.round((ch.base - p.key - 60) / 12);
      const notes = notesFromAuto({ inst: ch.inst, pat: ui.idea, key: p.key, scale: p.scale, bpm: p.bpm, bars: p.bars, oct, dens: 0.45, theme: p.theme || Object.entries(THEMES).find(([, th]) => th.scale === p.scale)?.[0] || 'meditacao', seed: Math.floor(Math.random() * 1e9) });
      ch.notes = rebar(notes, 16, spb()).map((nt) => ({ s: nt.s, n: nt.n, d: Math.min(nt.d, steps - nt.s), v: nt.v }));
      sel.clear(); changed(); render();
    };
    const shift = (d) => { ch.notes.forEach((nt) => { nt.n += d; }); changed(); render(); };
    const scroll = h('div', { class: 'rollscroll' }, rollGrid);
    const wrap = h('div', { class: 'rollwrap' }, labels, scroll);
    queueMicrotask(() => { drawRoll(); const avg = ch.notes.length ? Math.round(ch.notes.reduce((a, nt) => a + nt.n, 0) / ch.notes.length) : ch.base; const mid = rows.findIndex((r) => r.n <= avg); if (mid > 0 && ui.rollY == null) wrap.scrollTop = Math.max(0, mid * RH - 100); else if (ui.rollY != null) { wrap.scrollTop = ui.rollY; scroll.scrollLeft = ui.rollX || 0; } });
    wrap.addEventListener('scroll', () => { ui.rollY = wrap.scrollTop; }, { passive: true });
    scroll.addEventListener('scroll', () => { ui.rollX = scroll.scrollLeft; }, { passive: true });
    return h('section', { class: 'st-card st-roll' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, ch.icon), h('span', { class: 'st-chtxt' }, h('b', {}, 'Notas de ' + ch.name), h('small', {}, 'crie, selecione, arraste e dê efeitos às notas')),
        h('button', { type: 'button', class: 'st-close', 'aria-label': 'Fechar notas', onclick: () => { ui.sel = null; sel.clear(); render(); } }, '✕')),
      h('div', { class: 'st-rollmode' },
        seg([['draw', '✏️ Criar notas'], ['select', '👆 Selecionar várias']], ui.tool || 'draw', (v) => { ui.tool = v; render(); }, 'Ferramenta'),
        h('button', { type: 'button', class: 'st-btn ghost', onclick: () => { ch.notes.forEach((x) => sel.add(x)); drawRoll(); } }, 'Selecionar todas')),
      h('div', { class: 'st-gridrow' },
        field('Tamanho da casa', selEl('Tamanho da casa', GRIDS.map(([v, t]) => [v, t]), GRIDS.find(([v]) => Math.abs(v - grid()) < 0.01)?.[0] ?? 1, (v) => { ui.grid = +v; render(); })),
        field('Cada toque cria', selEl('Cada toque cria', STAMPS, ui.stamp || '', (v) => { ui.stamp = v; })),
        h('div', { class: 'st-inline' },
          h('div', { class: 'st-stepper' }, h('button', { type: 'button', 'aria-label': 'Diminuir as casas', onclick: () => { setZoom((ui.zoom || 1) / 1.4); render(); } }, '−'), h('span', { class: 'st-unit' }, '🔍'), h('button', { type: 'button', 'aria-label': 'Aumentar as casas', onclick: () => { setZoom((ui.zoom || 1) * 1.4); render(); } }, '＋')),
          h('button', { type: 'button', class: 'st-btn ghost' + (ui.ghost !== false ? ' on' : ''), title: 'Mostra ao fundo, bem claras, as notas dos outros instrumentos', onclick: () => { ui.ghost = ui.ghost === false; render(); } }, '👻 Ver os outros'))),
      noteAssistBox(ch),
      wrap,
      pro.velLane(ch, steps * CW, scroll),
      selBar(ch),
      pro.toolsBox(ch),
      h('details', { class: 'st-adv', open: !!ui.rollAdv, ontoggle: (e) => { ui.rollAdv = e.target.open; } },
        h('summary', {}, 'Mais ferramentas'),
        h('div', { class: 'st-rolltools' },
          field('Nova nota dura', seg(LENS, ui.len, (v) => { ui.len = v; render(); }, 'Duração')),
          field('Força da nova nota', seg(VELS, ui.vel, (v) => { ui.vel = v; render(); }, 'Intensidade')),
          field('Criar ideia automática', h('div', { class: 'st-inline' }, selEl('Ideia', IDEAS.filter((k) => PATTERNS[k]).map((k) => [k, PATTERNS[k]]), ui.idea, (v) => { ui.idea = v; }), h('button', { type: 'button', class: 'st-btn', onclick: idea }, '✨ Criar')))),
        h('div', { class: 'st-rollbar' },
          h('button', { type: 'button', class: 'st-btn ghost', onclick: () => { ch.base = Math.max(24, ch.base - 12); changed(); render(); } }, '↓ Mais grave'),
          h('button', { type: 'button', class: 'st-btn ghost', onclick: () => { ch.base = Math.min(96, ch.base + 12); changed(); render(); } }, '↑ Mais agudo'),
          h('button', { type: 'button', class: 'st-btn ghost' + (ui.scaleOnly ? ' on' : ''), title: 'Esconde as notas que não combinam com a escala', onclick: () => { ui.scaleOnly = !ui.scaleOnly; render(); } }, ui.scaleOnly ? '✓ Só notas que combinam' : 'Só notas que combinam'),
          h('button', { type: 'button', class: 'st-btn ghost', title: 'Subir todas as notas meio tom', onclick: () => shift(1) }, '♯ Subir tudo'),
          h('button', { type: 'button', class: 'st-btn ghost', title: 'Descer todas as notas meio tom', onclick: () => shift(-1) }, '♭ Descer tudo'),
          h('button', { type: 'button', class: 'st-btn ghost danger', onclick: () => { ch.notes = []; sel.clear(); changed(); render(); } }, 'Limpar notas'))));
  }

  // ---------- assistente de notas do instrumento (v1.40): criar no tema escolhido / revisar o que já existe
  function noteAssistBox(ch) {
    const p = P();
    const A = (S.na ||= { style: S.assist?.style || 'moderno', role: 'auto', amount: 'medio', where: 'tudo', online: true, mode: 'ritmo', force: 'leve', tab: 'criar' });
    const open = ui.naOpen ?? !ch.notes.length;
    const head = h('button', { type: 'button', class: 'st-cardhead st-nahead', 'aria-expanded': open ? 'true' : 'false', onclick: () => { ui.naOpen = !open; render(); } },
      h('span', { class: 'st-cardico' }, '🤖'), h('span', { class: 'st-cardt' }, h('b', {}, 'Assistente de notas'),
        h('small', {}, open ? 'cria notas para este instrumento ou revisa as suas' : 'criar notas no tema que você escolher · revisar o ritmo do que já fez')),
      h('span', { class: 'st-chev' }, open ? '▴' : '▾'));
    if (!open) return h('div', { class: 'st-na' }, head);
    if (!NA) return h('div', { class: 'st-na' }, head, h('small', { class: 'st-fhint' }, 'Carregando o assistente…'));
    const H = NA.harmony(as16(p), ch.id, { useSelf: A.tab === 'revisar' });
    const auto = NA.autoRole(ch);
    const role = A.role === 'auto' ? auto : A.role;
    const styles = NA.styleList();
    const styleSel = h('select', { 'aria-label': 'Tema e ritmo', onchange: (e) => { A.style = e.target.value; changed(); } },
      h('optgroup', { label: 'Pacotes de estilo' }, styles.filter((x) => x[2]).map(([v, t]) => h('option', { value: v, selected: v === A.style }, t))),
      h('optgroup', { label: 'Outros temas' }, styles.filter((x) => !x[2]).map(([v, t]) => h('option', { value: v, selected: v === A.style }, t))));
    const ctx = h('p', { class: 'st-nactx' }, `🎼 Combina com: tom ${NOTAS[p.key]} ${(SCALE_PT[p.scale] || p.scale).toLowerCase()} · acordes ${H.texto}` + (H.fromTracks ? ' (tirados dos outros instrumentos)' : ' (sequência do tema)'));
    const undoBtn2 = ui.naUndo && ui.naUndo.chId === ch.id ? h('button', { type: 'button', class: 'st-btn ghost', onclick: () => {
      ch.notes = JSON.parse(ui.naUndo.json); ui.naUndo = null; ui.naOpen = true; ui.naMsg = null; sel.clear(); changed(); render(); toast('Voltei as notas como estavam.'); } }, '↶ Desfazer') : null;
    const msg = ui.naMsg && ui.naMsg.chId === ch.id ? h('p', { class: 'st-resumo' }, ui.naMsg.text) : null;
    const tabs = seg([['criar', '✨ Criar notas'], ['revisar', '🎯 Revisar as minhas']], A.tab, (v) => { A.tab = v; ui.naMsg = null; render(); }, 'O que o assistente faz');
    const keepUndo = () => { ui.naUndo = { chId: ch.id, json: JSON.stringify(ch.notes) }; };
    let body;
    if (A.tab === 'criar') {
      const apply = (notes, how) => {
        notes = rebar(notes, 16, spb());
        keepUndo(); ui.naOpen = true;
        if (A.where === 'vazios' && ch.notes.length) {
          const full = new Set(ch.notes.map((nt) => Math.floor(nt.s / spb())));
          const add = notes.filter((nt) => !full.has(Math.floor(nt.s / spb())));
          if (!add.length) { toast('Todas as partes já têm notas. Escolha "Substituir tudo" para trocar.'); ui.naUndo = null; return; }
          ch.notes.push(...add);
        } else ch.notes = notes;
        sel.clear(); changed();
        ui.naMsg = { chId: ch.id, text: `${how} ${notes.length} notas de ${NA.ROLES[role].name.toLowerCase()} no ritmo ${NA.grooveOf(A.style).name}, no tom do padrão. Toque ▶ Tocar para ouvir; toque de novo para outra versão.` };
        render();
        hear(ch, ch.notes.slice().sort((x, y) => x.s - y.s));
      };
      const create = async () => {
        if (ui.naBusy) { ui.naBusy.abort(); return; }
        stop();
        const opts = { styleId: A.style, role: A.role === 'auto' ? null : A.role, amount: A.amount, seed: Math.floor(Math.random() * 2 ** 31) };
        const local = NA.generate(as16(p), ch, opts);
        if (!A.online || !navigator.onLine) { apply(local.notes, A.online ? 'Sem internet: criei no aparelho' : 'Criei'); return; }
        const ctl = new AbortController(); ui.naBusy = ctl; render();
        try {
          const AI = await import('./ai.js');
          const txt = await AI.ask(NA.buildPrompt(as16(p), ch, opts, local.H, local.G, local.role), { signal: ctl.signal, timeout: 25000 });
          const notes = NA.parseAiNotes(txt, as16(p), ch, local.role);
          // garante que combina: passa pela revisão (tom + encaixe no ritmo) antes de mostrar
          const tmp = { ...ch, notes };
          NA.review(as16(p), tmp, { styleId: A.style, role: local.role, mode: 'tudo', force: 'leve' });
          ui.naBusy = null;
          apply(tmp.notes, 'A IA online criou');
        } catch (e) {
          ui.naBusy = null;
          if (e?.name === 'AbortError') { render(); return; }
          console.warn(e);
          apply(local.notes, 'A IA online não respondeu, então criei no aparelho');
        }
      };
      body = h('div', { class: 'st-nabody' },
        field('Tema / ritmo', styleSel, 'o jeito de tocar: balanço, onde caem as notas'),
        h('div', { class: 'st-field' }, h('span', { class: 'st-flbl' }, 'O que este instrumento faz'),
          h('div', { class: 'st-pills' }, [['auto', `🪄 Automático (${NA.ROLES[auto].name})`], ...Object.entries(NA.ROLES).map(([k, r]) => [k, r.icon + ' ' + r.name])].map(([k, t]) =>
            h('button', { type: 'button', class: 'st-pill' + (A.role === k ? ' on' : ''), title: NA.ROLES[k]?.dica || 'eu escolho pelo tipo de instrumento', onclick: () => { A.role = k; changed(); render(); } }, t)))),
        h('div', { class: 'st-setgrid' },
          field('Quantidade de notas', seg(Object.entries(NA.AMOUNTS).map(([k, [t]]) => [k, t]), A.amount, (v) => { A.amount = v; changed(); render(); }, 'Quantidade de notas')),
          ch.notes.length ? field('Suas notas atuais', seg([['tudo', 'Substituir tudo'], ['vazios', 'Só nas partes vazias']], A.where, (v) => { A.where = v; changed(); render(); }, 'Onde criar')) : null),
        h('label', { class: 'st-check' }, h('input', { type: 'checkbox', checked: !!A.online, onchange: (e) => { A.online = e.target.checked; changed(); } }),
          h('span', {}, 'Usar a IA online (mais criativa). Sem internet, eu crio no aparelho com teoria musical.')),
        h('div', { class: 'st-assist-go' }, h('div', { class: 'st-inline' },
          h('button', { type: 'button', class: 'st-cta', onclick: create }, ui.naBusy ? '⏳ A IA está compondo… (toque para cancelar)' : ch.notes.length && ui.naMsg ? '🔁 Outra versão' : '✨ Criar notas para ' + ch.name),
          undoBtn2)));
    } else {
      const revise = () => {
        if (!ch.notes.length) { toast('Ainda não há notas para revisar. Crie algumas primeiro.'); return; }
        if (spb() !== 16) { toast(`A revisão funciona em 4/4 e esta música está em ${p.sig}. Use “Transformar notas › Encaixar no tempo”.`, 6000); return; }
        stop(); keepUndo(); ui.naOpen = true;
        const only = A.onlySel && sel.size ? new Set(sel) : null;
        const r = NA.review(p, ch, { styleId: A.style, role: A.role === 'auto' ? null : A.role, mode: A.mode, force: A.force, only });
        sel.clear(); changed();
        const parts = [];
        if (r.tempo) parts.push(`${r.tempo} ${r.tempo > 1 ? 'notas encaixadas' : 'nota encaixada'} no tempo`);
        if (r.dur) parts.push(`${r.dur} ${r.dur > 1 ? 'durações ajustadas' : 'duração ajustada'}`);
        if (r.tom) parts.push(`${r.tom} ${r.tom > 1 ? 'notas levadas' : 'nota levada'} para o tom`);
        if (r.juntas) parts.push(`${r.juntas} ${r.juntas > 1 ? 'notas repetidas juntadas' : 'nota repetida juntada'}`);
        ui.naMsg = { chId: ch.id, text: parts.length ? `Revisei no ritmo ${NA.grooveOf(A.style).name}: ${parts.join(', ')}. A força das notas também acompanha os tempos fortes. Sua ideia foi mantida; nada foi apagado.` : 'Suas notas já estão no tempo e no tom deste tema. Só deixei a força das notas acompanhando os tempos fortes.' };
        render();
        hear(ch, ch.notes.slice().sort((x, y) => x.s - y.s));
      };
      body = h('div', { class: 'st-nabody' },
        field('Tema / ritmo', styleSel, 'as notas vão se encaixar no balanço deste tema'),
        h('div', { class: 'st-setgrid' },
          field('O que ajustar', seg([['ritmo', 'Só o ritmo'], ['tudo', 'Ritmo + notas fora do tom']], A.mode, (v) => { A.mode = v; changed(); render(); }, 'O que ajustar'),
            A.mode === 'ritmo' ? 'mexe só em quando cada nota toca e quanto dura' : 'também troca notas que destoam pela vizinha que combina'),
          field('Intensidade', seg([['leve', 'Leve'], ['firme', 'Firme']], A.force, (v) => { A.force = v; changed(); render(); }, 'Intensidade'),
            A.force === 'leve' ? 'só corrige o que está fora do lugar' : 'puxa tudo para o groove do tema'),
          sel.size ? field('Revisar', seg([[false, 'Todas as notas'], [true, `Só as ${sel.size} marcadas`]], !!A.onlySel, (v) => { A.onlySel = v; render(); }, 'Quais notas')) : null),
        h('div', { class: 'st-assist-go' }, h('div', { class: 'st-inline' },
          h('button', { type: 'button', class: 'st-cta', onclick: revise }, '🎯 Revisar minhas notas'), undoBtn2),
          h('small', { class: 'st-fhint' }, 'Funciona sem internet. Nada é apagado e dá para desfazer.')));
    }
    return h('div', { class: 'st-na open' }, head, tabs, ctx, body, msg);
  }

  function refreshRack() { const rack = box.querySelector('.st-rack'); if (rack) rack.replaceChildren(...P().ch.map(channelBlock)); }

  // ---------- escolher instrumento
  function pickerPanel() {
    const pk = ui.picker; const p = P();
    const types = availableTypes();
    const target = pk.chId ? p.ch.find((c) => c.id === pk.chId) : null;
    const pickInst = (id) => {
      if (pk.piece && target) { target.pieces.push(id); ui.picker = null; resetPlayers(); changed(); render(); toast(nameOf(id) + ' entrou na bateria. Toque nas casas para usar.'); return; }
      if (pk.assist) {
        const A = (S.assist ||= { goal: 'relaxar', style: 'moderno' });
        A.insts = [...new Set([...(A.insts || []), id])];
        ui.picker = null; ui.assistOpen = true; changed(); render(); toast(nameOf(id) + ' vai entrar na música.');
        return;
      }
      if (target && target.kind === 'inst') {
        const t = typeOf(id); target.inst = id; target.name = nameOf(id); target.icon = t?.icon || (smpOf(id) ? '🎙️' : '🎵');
        const nb = defaultBase(id, p.key); const d = nb - target.base;
        if (Math.abs(d) >= 12) { target.notes.forEach((nt) => { nt.n += d; }); target.base = nb; }
      } else { const c = newInstChannel(id, p.key); p.ch.push(c); ui.sel = c.id; }
      ui.picker = null; resetPlayers(); changed(); render();
    };
    const pickKit = (k) => {
      if (target && target.kind === 'kit') { const nc = newKitChannel(k, p.bars, true, spb()); Object.assign(target, { kit: k, name: nc.name, pieces: nc.pieces, notes: nc.notes, color: nc.color }); }
      else p.ch.push(newKitChannel(k, p.bars, true, spb()));
      ui.picker = null; resetPlayers(); changed(); render();
    };
    const tryInst = (id) => { const tmp = { id: 'prev:' + id, kind: 'inst', inst: id, vol: 0.8 }; const b = defaultBase(id, p.key); [0, 4, 7, 12].forEach((iv, k) => setTimeout(() => preview(tmp, b + iv, 0.5, 0.7), k * 220)); };
    const tryKit = (k) => { const nc = newKitChannel(k, 1); const tmp = { ...nc, id: 'prevkit:' + k }; const s16 = 60 / p.bpm / 4; nc.notes.forEach((nt) => setTimeout(() => preview(tmp, nt.drum, 0, 0.8), nt.s * s16 * 1000)); };
    const showKits = pk.type === 'kits', mine = pk.type === 'smp';
    const curType = mine ? 'smp' : showKits ? 'kits' : (pk.type || types[0].id);
    const item = (name, sub, onTry, onUse) => h('div', { class: 'st-pick' },
      h('button', { type: 'button', class: 'st-pickplay', 'aria-label': 'Ouvir ' + name, onclick: onTry }, '▶'),
      h('button', { type: 'button', class: 'st-pickname', onclick: onUse }, h('b', {}, clean(name)), sub ? h('small', {}, sub) : null),
      h('button', { type: 'button', class: 'st-btn', onclick: onUse }, 'Usar'));
    const list = mine ? pro.audioList(!!pk.piece, item) : showKits
      ? [...Object.entries(KITS)].sort((a, b) => !!PACKS[b[1].style] - !!PACKS[a[1].style]).map(([k, K]) => item((PACKS[K.style] ? PACKS[K.style].icon + ' ' : '') + K.name, PACKS[K.style] ? 'pacote ' + PACKS[K.style].name.toLowerCase() : /real/.test(K.name) ? 'gravação real' : 'sintetizado', () => tryKit(k), () => pickKit(k)))
      : (types.find((x) => x.id === curType) || types[0]).insts.map((id) => item(INSTRUMENTS[id] || id, /^🎙️/.test(INSTRUMENTS[id] || '') ? 'gravação real' : 'sintetizado', () => tryInst(id), () => pickInst(id)));
    return h('section', { class: 'st-card st-picker' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🎼'), h('span', { class: 'st-chtxt' }, h('b', {}, pk.piece ? 'Peça nova em ' + target.name : target ? 'Trocar ' + target.name : 'Escolher instrumento'), h('small', {}, 'toque ▶ para ouvir antes de usar')),
        h('button', { type: 'button', class: 'st-close', 'aria-label': 'Voltar', onclick: () => { ui.picker = null; render(); } }, '✕')),
      pk.piece ? null : h('div', { class: 'st-pills' },
        pk.assist || pk.smp ? null : h('button', { type: 'button', class: 'st-pill' + (mine ? ' on' : ''), onclick: () => { ui.picker = { chId: target?.kind === 'inst' ? pk.chId : null, type: 'smp' }; render(); } }, '🎙️ Meus áudios'),
        ...types.map((t) => h('button', { type: 'button', class: 'st-pill' + (curType === t.id ? ' on' : ''), onclick: () => { ui.picker = { chId: target?.kind === 'inst' ? pk.chId : null, type: t.id, assist: pk.assist }; render(); } }, t.icon + ' ' + t.name)),
        pk.assist ? null : h('button', { type: 'button', class: 'st-pill' + (showKits ? ' on' : ''), onclick: () => { ui.picker = { chId: target?.kind === 'kit' ? pk.chId : null, type: 'kits' }; render(); } }, '🥁 Bateria e percussão')),
      api.openSoundMaker && !showKits && !mine ? h('button', { type: 'button', class: 'st-btn st-sndai', onclick: () => api.openSoundMaker({ label: pk.assist ? 'Pôr na música' : target ? 'Trocar por este' : 'Usar no Estúdio', onUse: (d) => pickInst(d.id) }) },
        '✨ Criar som com IA', h('small', {}, 'descreva o instrumento e a IA cria')) : null,
      pk.smp ? pro.smpPanel(pickInst) : h('div', { class: 'st-picklist' }, list));
  }

  // ---------- modo editar bloco: aviso no topo e botão de concluir
  function editInfoCard() {
    return h('section', { class: 'st-card st-editinfo' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '✏️'), h('span', { class: 'st-chtxt' }, h('b', {}, 'Editando o bloco da linha do tempo'),
        h('small', {}, EDIT.others ? `${EDIT.others > 1 ? `Os outros ${EDIT.others} instrumentos que tocam junto também aparecem` : 'O outro instrumento que toca junto também aparece'} aqui: assim a IA combina as notas. Ao concluir, tudo volta para os blocos.` : 'Mude as notas, peça ajuda ao assistente e toque ✓ Concluir. O bloco na linha do tempo é atualizado.'))));
  }
  function editDoneCard() {
    return h('section', { class: 'st-card st-send' },
      h('button', { type: 'button', class: 'st-cta', onclick: close }, '✓ Concluir e voltar ao Editor'),
      h('small', { class: 'st-fhint' }, 'As mudanças entram no bloco. Se não gostar, use ↶ Desfazer no Editor.'));
  }

  // ---------- enviar para a linha do tempo
  const REPS_ONE = [['x1', '1 vez'], ['x2', '2 repetições'], ['x4', '4 repetições'], ['x8', '8 repetições'], ['min1', '1 minuto'], ['min3', '3 minutos'], ['min10', '10 minutos'], ['min30', '30 minutos'], ['min60', '1 hora']];
  const REPS_PART = [['x1', '1 vez'], ['x2', '2 vezes'], ['x4', '4 vezes'], ['x8', '8 vezes'], ['s30', '~30 segundos'], ['min1', '~1 minuto'], ['min2', '~2 minutos']];
  const repsFor = (code, L) => (code.startsWith('x') ? +code.slice(1) : Math.max(1, Math.ceil((code.startsWith('s') ? +code.slice(1) : +code.slice(3) * 60) / L)));
  function sendCard() {
    const p = P();
    const multi = S.patterns.length > 1;
    const whole = multi && (ui.sendAll ?? true);
    const send = async () => {
      const parts = (whole ? S.patterns : [p]).map((q) => ({ q, chs: q.ch.filter((c) => c.notes.length && audible(q, c)) })).filter((x) => x.chs.length);
      if (!parts.length) { toast('Crie algumas notas ou batidas antes de enviar (ou use o assistente).'); return; }
      const dest = api.askEditorDest ? await api.askEditorDest() : 'add';
      if (!dest) return;
      let fresh = null;
      if (dest === 'new') { stop(); fresh = await api.startFreshProject(whole ? 'Minha música' : p.name || 'Novo projeto'); }
      const tl = api.tlState();
      let t = ui.where === 'fim' && !fresh ? api.totalLen(tl) : 0;
      if (!tl.clips.some((c) => c.kind === 'inst' || c.kind === 'musica')) { tl.bpm = parts[0].q.bpm; tl.key = parts[0].q.key; }
      // uma faixa por instrumento: as partes do mesmo instrumento ficam na mesma faixa, uma depois da outra
      const lanes = new Map();
      const laneFor = (ch, usedNow) => {
        const k = lineOf(ch);
        const list = lanes.get(k) || []; lanes.set(k, list);
        let tr = list.find((x) => !usedNow.has(x));
        if (!tr) { tr = { id: api.newId(), name: `${ch.icon} ${ch.name}`, vol: 1, mute: false }; tl.tracks.push(tr); list.push(tr); }
        usedNow.add(tr);
        return tr;
      };
      const cycles = whole ? ui.cycles || 1 : 1;
      let nClips = 0, oneLen = 0;
      for (let cy = 0; cy < cycles; cy++) {
        for (const { q, chs } of parts) {
          const L = partSecs(q);
          const reps = whole ? repsFor(ui.partReps || 'x4', L) : repsFor(ui.reps, L);
          const used = new Set();
          for (const ch of chs) {
            const tr = laneFor(ch, used);
            const cfg = { name: `${ch.name} · ${q.name}`, studio: true, icon: ch.icon, theme: q.theme || 'meditacao', inst: ch.kind === 'kit' ? 'kit' : ch.inst, kit: ch.kind === 'kit' ? ch.kit : null, pat: 'melodia',
              key: q.key, bpm: q.bpm, bars: q.bars, scale: q.scale, oct: 0, dens: 0.5, space: ch.space ?? q.space, bright: ch.bright ?? 0.6, lofi: ch.lofi || 0, swing: q.swing || 0, tune: q.tune || 440, seed: 1, ...(q.spb ? { spb: q.spb, sig: q.sig } : {}),
              notes: JSON.parse(JSON.stringify(ch.notes)), color: ch.kind === 'kit' ? ch.color || null : null, pitch: ch.pitch || 0, human: ch.human || 0 };
            const c = api.newInstClip(cfg, tr.id, t);
            c.reps = reps; c.vol = Math.min(1, ch.vol * 0.85); c.fadeIn = 0.05; c.fadeOut = Math.min(2, L / 2);
            tl.clips.push(c); nClips++;
          }
          t += reps * L; oneLen += cy ? 0 : reps * L;
        }
      }
      stop(); save();
      const msg = whole
        ? `A música toda foi para o Editor: ${parts.length} partes em sequência${cycles > 1 ? `, ${cycles} vezes` : ''} (${api.fmtTime(oneLen * cycles)}), ${lanes.size} ${lanes.size > 1 ? 'faixas' : 'faixa'}.`
        : `${nClips} ${nClips > 1 ? 'canais enviados' : 'canal enviado'} para a linha do tempo (${api.fmtTime(oneLen)} cada).`;
      if (fresh) api.freshToast(fresh, msg); else toast(msg);
      close(); api.showTab?.('editor');
    };
    const order = S.patterns.map((q) => q.name).join(' → ');
    return h('section', { class: 'st-card st-send' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🎬'), h('span', { class: 'st-chtxt' }, h('b', {}, 'Usar na linha do tempo'), h('small', {}, 'cada instrumento vira uma faixa, pronta para misturar com a natureza e exportar'))),
      multi ? field('O que enviar', seg([['all', '🎼 A música toda'], ['one', '“' + p.name + '”']], whole ? 'all' : 'one', (v) => { ui.sendAll = v === 'all'; render(); }, 'O que enviar'),
        whole ? 'na ordem: ' + order : 'só a parte aberta agora') : null,
      h('div', { class: 'st-setgrid' },
        whole
          ? field('Cada parte toca', selEl('Cada parte toca', REPS_PART, ui.partReps || 'x4', (v) => { ui.partReps = v; render(); }))
          : field('Duração', selEl('Repetir', REPS_ONE, ui.reps, (v) => { ui.reps = v; })),
        whole ? field('Repetir a música', selEl('Repetir a música', [[1, '1 vez'], [2, '2 vezes'], [3, '3 vezes'], [4, '4 vezes']], ui.cycles || 1, (v) => { ui.cycles = +v; render(); }),
          '≈ ' + api.fmtTime(S.patterns.reduce((a, q) => a + repsFor(ui.partReps || 'x4', partSecs(q)) * partSecs(q), 0) * (ui.cycles || 1))) : null,
        field('Onde', selEl('Onde', [['inicio', 'No começo'], ['fim', 'Depois do último som']], ui.where, (v) => { ui.where = v; }))),
      h('button', { type: 'button', class: 'st-cta', onclick: send }, whole ? '➜ Enviar a música toda' : '➜ Enviar para a linha do tempo'));
  }

  function render() {
    const p = P();
    const keepY = box.scrollTop;
    rollGrid = null; rollCh = null;
    if (ui.picker) { box.replaceChildren(header(), h('div', { class: 'st-body' }, pickerPanel())); box.scrollTop = 0; return; }
    const selCh = p.ch.find((c) => c.id === ui.sel && c.kind === 'inst');
    box.replaceChildren(header(), h('div', { class: 'st-body' },
      !EDIT && ui.partPanel ? partsPanel() : null,
      EDIT ? editInfoCard() : assistCard(),
      settingsCard(),
      h('section', { class: 'st-card st-chans' },
        h('div', { class: 'st-sechead' }, h('b', {}, 'Instrumentos'), h('small', {}, 'cada casa é um toque; as mais claras marcam o início de cada tempo')),
        p.bars > 1 ? h('div', { class: 'st-parts' }, h('span', { class: 'st-flbl' }, 'Compasso'),
          p.bars > 8 ? selEl('Compasso', Array.from({ length: p.bars }, (_, i) => [i, `${i + 1} de ${p.bars}`]), ui.page, (v) => { ui.page = +v; render(); }) : seg(Array.from({ length: p.bars }, (_, i) => [i, String(i + 1)]), ui.page, (v) => { ui.page = v; render(); }, 'Compasso'),
          h('button', { type: 'button', class: 'st-btn ghost', title: 'Copia este compasso para todos os outros desta parte', onclick: () => {
            for (const ch of p.ch) { const src = ch.notes.filter((nt) => Math.floor(nt.s / spb()) === ui.page); ch.notes = []; for (let b = 0; b < p.bars; b++) for (const nt of src) ch.notes.push({ ...nt, s: b * spb() + (nt.s % spb()) }); }
            changed(); render(); toast('Compasso copiado para todos.'); } }, '⧉ Repetir este compasso em todos')) : null,
        h('div', { class: 'st-rack' }, p.ch.map(channelBlock)),
        EDIT ? null : h('div', { class: 'st-addrow' },
          h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.picker = { chId: null, type: availableTypes()[0].id }; render(); } }, '＋ Instrumento'),
          h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.picker = { chId: null, type: 'kits' }; render(); } }, '＋ Bateria / percussão'))),
      selCh ? rollPanel(selCh) : null,
      pro.keysCard(),
      EDIT ? null : pro.filesCard(),
      EDIT ? editDoneCard() : sendCard()));
    box.scrollTop = keepY;
    if (live.playing) showHead(live.shown);
  }

  // recursos da v2.1: tocar ao vivo, força das notas, transformar, .mid e áudios próprios (studio-pro.js)
  let softT = 0;
  const soft = () => { clearTimeout(softT); softT = setTimeout(() => { if (ui.picker) return; const c = P().ch.find((x) => x.id === ui.sel); if (c && rollCh === c) { if (c.notes.some((nt) => rowOf(nt.n) < 0)) { render(); return; } drawRoll(); } refreshRack(); if (live.playing) showHead(live.shown); }, 60); };
  const pro = setupStudioPro({ h, api, ui, P, S, sel, engine, live, box, field, selEl, changed, render, soft, play, stop, preview, hear, drawRoll, goPart, noteName, nid, spb, CW: () => CW,
    scale: () => SCALES[P().scale] || SCALES.major, newInst: newInstChannel, newKit: newKitChannel });
  let ASSIST = null, NA = null;
  import('./note-assist.js').then((m) => { NA = m; if (ui.sel && !ui.picker) render(); }).catch((e) => console.warn(e));
  import('./studio-assist.js').then((m) => { ASSIST = m; if (!ui.picker) render(); }).catch((e) => console.warn(e));
  document.body.append(modal);
  render();
  // editar bloco: já mostra o piano roll das notas dele
  if (EDIT && ui.sel) requestAnimationFrame(() => box.querySelector('.st-roll')?.scrollIntoView({ block: 'start' }));
  /** Abre já no lugar pedido pela busca (Ctrl+K): 'keys' | 'midi' | 'mine' | 'notes'. */
  const show = (w) => {
    if (w === 'mine') ui.picker = { chId: null, type: 'smp' };
    if (w === 'keys') ui.keysOpen = true;
    if (w === 'notes') { ui.sel = (P().ch.find((c) => c.kind === 'inst') || {}).id; ui.toolOpen = true; }
    if (w === 'sig') ui.advOpen = true;
    render();
    const q = { keys: '.st-keys', midi: '.st-midi', notes: '.st-roll', sig: '.st-settings' }[w];
    if (q) requestAnimationFrame(() => box.querySelector(q)?.scrollIntoView({ block: 'start' }));
  };
  return { close, show };
}
