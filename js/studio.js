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
const LENS = [[1, 'Curta'], [2, 'Média'], [4, 'Longa'], [8, 'Bem longa'], [16, 'Contínua']];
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
  const ui = { sel: null, page: 0, len: 2, vel: 0.7, scaleOnly: true, idea: 'melodia', reps: 'min3', where: 'inicio', picker: null, assistOpen: null, advOpen: false };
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
  const updPlay = () => { if (playBtn) { playBtn.innerHTML = live.playing ? '<span>⏹</span> Parar' : '<span>▶</span> Tocar'; playBtn.classList.toggle('on', live.playing); } };
  function showHead(st) {
    box.querySelectorAll('.st-cell.now').forEach((e) => e.classList.remove('now'));
    const head = box.querySelector('.st-rollhead');
    if (st < 0) { if (head) head.style.display = 'none'; return; }
    if (Math.floor(st / 16) === ui.page) box.querySelectorAll(`.st-cell[data-i="${st % 16}"]`).forEach((e) => e.classList.add('now'));
    if (head) { head.style.display = 'block'; head.style.transform = `translateX(${st * 22}px)`; }
  }
  const close = () => { stop(); modal.remove(); document.removeEventListener('keydown', onKey, true); api.onClose?.(); };
  const onKey = (e) => {
    if (e.target.matches?.('input, textarea, select')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (ui.picker) { ui.picker = null; render(); } else close(); }
    else if (e.key === ' ') { e.preventDefault(); play(); }
  };
  document.addEventListener('keydown', onKey, true);

  const field = (label, ctl, hint) => h('label', { class: 'st-field' }, h('span', { class: 'st-flbl' }, label), ctl, hint ? h('small', { class: 'st-fhint' }, hint) : null);
  const selEl = (label, opts, value, onChange) => h('select', { 'aria-label': label, onchange: (e) => onChange(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));
  const seg = (opts, value, onPick, label) => h('div', { class: 'st-seg', role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', class: v === value ? 'on' : '', 'aria-pressed': v === value ? 'true' : 'false', onclick: () => onPick(v) }, t)));
  const confirmDel = (what) => window.confirm(`Apagar ${what}?`);
  const speedWord = (b) => (b < 62 ? 'bem lento' : b < 76 ? 'lento' : b < 96 ? 'médio' : b < 120 ? 'animado' : 'rápido');

  function setBars(nb) {
    const p = P(); const old = p.bars; p.bars = nb;
    if (nb > old) for (const ch of p.ch) { const add = []; for (let b = old; b < nb; b++) for (const nt of ch.notes) if (nt.s < old * 16 && Math.floor(nt.s / 16) === b % old) add.push({ ...nt, s: b * 16 + (nt.s % 16) }); ch.notes.push(...add); }
    else for (const ch of p.ch) ch.notes = ch.notes.filter((nt) => nt.s < nb * 16);
    ui.page = Math.min(ui.page, nb - 1);
    resetPlayers(); changed(); render();
  }

  // ---------- cabeçalho fixo
  function header() {
    const p = P();
    playBtn = h('button', { class: 'st-playbtn', type: 'button', onclick: play, title: 'Tocar / parar (barra de espaço)' });
    updPlay();
    return h('header', { class: 'st-header' },
      h('div', { class: 'st-title' }, h('img', { class: 'st-logo', src: 'icons/logo.svg', width: 38, height: 38, alt: '' }), h('div', {}, h('b', {}, 'Estúdio'), h('small', {}, 'crie seus próprios sons'))),
      h('label', { class: 'st-patsel' }, h('span', { class: 'sr' }, 'Padrão'),
        h('select', { 'aria-label': 'Padrão', onchange: (e) => { const v = e.target.value; stop(); if (v === '+') { S.patterns.push(newPattern(S.patterns.length + 1, { bpm: p.bpm, key: p.key })); S.cur = S.patterns.length - 1; }
          else if (v === 'dup') { const c = JSON.parse(JSON.stringify(p)); c.id = nid(); c.name = p.name + ' (cópia)'; c.ch.forEach((x) => { x.id = nid(); }); S.patterns.push(c); S.cur = S.patterns.length - 1; }
          else if (v === 'del') { if (S.patterns.length > 1 && confirmDel('o padrão "' + p.name + '"')) { S.patterns.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); } }
          else S.cur = +v;
          ui.sel = null; ui.page = 0; changed(); render(); } },
          ...S.patterns.map((q, i) => h('option', { value: i, selected: i === S.cur }, q.name)),
          h('option', { value: '+' }, '＋ Novo padrão vazio'), h('option', { value: 'dup' }, '⧉ Duplicar este padrão'),
          S.patterns.length > 1 ? h('option', { value: 'del' }, '🗑 Apagar este padrão') : null)),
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
      const np = ASSIST.assistPattern(A.goal, A.style, { seed: Math.floor(Math.random() * 2 ** 31), makeInst: newInstChannel, makeKit: newKitChannel });
      const pat = { id: nid(), ...np };
      delete pat.resumo;
      if (empty) { pat.id = p.id; S.patterns[S.cur] = pat; } else { S.patterns.push(pat); S.cur = S.patterns.length - 1; }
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
      h('div', { class: 'st-assist-go' },
        h('button', { type: 'button', class: 'st-cta', onclick: make }, '✨ Criar a música para mim'),
        h('small', { class: 'st-fhint' }, 'Eu escolho os instrumentos, as notas, o ritmo e a velocidade. Depois você pode mudar tudo. Toque de novo para outra versão.')));
    return h('section', { class: 'st-card st-assist' + (open ? ' open' : '') },
      h('button', { type: 'button', class: 'st-cardhead', 'aria-expanded': open ? 'true' : 'false', onclick: () => { ui.assistOpen = !open; render(); } },
        h('span', { class: 'st-cardico' }, '✨'), h('span', { class: 'st-cardt' }, h('b', {}, 'Assistente de criação'), h('small', {}, open ? 'escolha duas coisas e pronto' : `${G[A.goal]?.icon || ''} ${G[A.goal]?.name || ''} · ${St[A.style]?.icon || ''} ${St[A.style]?.name || ''} — toque para mudar`)),
        h('span', { class: 'st-chev' }, open ? '▴' : '▾')),
      open ? body : null,
      ui.resumo ? h('p', { class: 'st-resumo' }, '🎼 ' + ui.resumo) : null);
  }

  // ---------- ajustes da música
  function settingsCard() {
    const p = P();
    const bpmIn = h('input', { type: 'number', min: 40, max: 180, step: 1, value: p.bpm, 'aria-label': 'Velocidade em BPM', onchange: (e) => { p.bpm = Math.max(40, Math.min(180, Math.round(+e.target.value || 72))); resetPlayers(); changed(); render(); } });
    const bump = (d) => { p.bpm = Math.max(40, Math.min(180, p.bpm + d)); resetPlayers(); changed(); render(); };
    return h('section', { class: 'st-card st-settings' },
      h('div', { class: 'st-setgrid' },
        field('Velocidade', h('div', { class: 'st-stepper' },
          h('button', { type: 'button', 'aria-label': 'Mais lento', onclick: () => bump(-2) }, '−'), bpmIn, h('span', { class: 'st-unit' }, 'BPM'),
          h('button', { type: 'button', 'aria-label': 'Mais rápido', onclick: () => bump(2) }, '＋')), speedWord(p.bpm)),
        field('Tamanho do trecho', seg([[1, '1'], [2, '2'], [4, '4'], [8, '8']], p.bars, (v) => setBars(v), 'Compassos'), `${p.bars} ${p.bars > 1 ? 'partes' : 'parte'} · ${(p.bars * 4 * 60 / p.bpm).toFixed(1)} s, repete em loop`),
        field('Ambiente', seg([[0.1, 'Seco'], [0.35, 'Sala'], [0.6, 'Salão'], [0.85, 'Templo']], p.space, (v) => { p.space = v; changed(); render(); }, 'Ambiência'), 'quanto eco a música tem')),
      h('details', { class: 'st-adv', open: !!ui.advOpen, ontoggle: (e) => { ui.advOpen = e.target.open; } },
        h('summary', {}, 'Ajustes musicais (opcional)'),
        h('div', { class: 'st-setgrid' },
          field('Tom', selEl('Tom', NOTAS.map((n, i) => [i, n]), p.key, (v) => { const d = +v - p.key; p.key = +v; for (const ch of p.ch) if (ch.kind === 'inst') { ch.base += d; ch.notes.forEach((nt) => { nt.n += d; }); } changed(); render(); }), 'muda a altura de tudo'),
          field('Escala', selEl('Escala', Object.keys(SCALE_PT).filter((k) => SCALES[k]).map((k) => [k, SCALE_PT[k]]), p.scale, (v) => { p.scale = v; changed(); render(); }), 'as notas que combinam'),
          field('Balanço', selEl('Swing', [[0, 'Reto'], [0.25, 'Leve'], [0.5, 'Médio'], [0.75, 'Forte']], p.swing, (v) => { p.swing = +v; changed(); }), 'swing'),
          field('Afinação', selEl('Afinação', [[440, 'Lá 440 Hz (padrão)'], [432, 'Lá 432 Hz']], p.tune || 440, (v) => { p.tune = +v; changed(); }), null))));
  }

  // ---------- canais
  function stepsRow(label, onLabel, isOn, onTap, labelTitle) {
    const cells = Array.from({ length: 16 }, (_, i) => h('button', { type: 'button', class: 'st-cell' + (isOn(i) ? ' on' : ''), 'data-i': i, 'aria-label': `Casa ${i + 1}`, 'aria-pressed': isOn(i) ? 'true' : 'false',
      onclick: (e) => { onTap(i); const on = isOn(i); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); changed(); } }));
    return h('div', { class: 'st-row' }, h('button', { type: 'button', class: 'st-lbl', onclick: onLabel, title: labelTitle || label }, label),
      h('div', { class: 'st-steps' }, [0, 1, 2, 3].map((g) => h('div', { class: 'st-beat' }, cells.slice(g * 4, g * 4 + 4)))));
  }

  function channelBlock(ch) {
    const p = P();
    const off = ui.page * 16;
    const pl = () => live.players.get(ch.id);
    const role = ch.role || (ch.kind === 'kit' ? 'Ritmo' : 'Instrumento');
    const head = h('div', { class: 'st-chhead' },
      h('button', { type: 'button', class: 'st-chname', title: 'Trocar o instrumento', onclick: () => { ui.picker = { chId: ch.id, kit: ch.kind === 'kit', type: ch.kind === 'kit' ? 'kits' : typeOf(ch.inst)?.id }; render(); } },
        h('span', { class: 'st-chico' }, ch.icon), h('span', { class: 'st-chtxt' }, h('b', {}, ch.name), h('small', {}, role + ' · trocar'))),
      h('div', { class: 'st-chctl' },
        h('button', { type: 'button', class: 'st-tg' + (ch.mute ? ' on warn' : ''), title: ch.mute ? 'Ligar o som deste canal' : 'Silenciar este canal', 'aria-pressed': ch.mute ? 'true' : 'false', onclick: () => { ch.mute = !ch.mute; changed(); render(); } }, ch.mute ? '🔇' : '🔊'),
        h('button', { type: 'button', class: 'st-tg' + (ch.solo ? ' on' : ''), title: 'Ouvir só este canal', 'aria-pressed': ch.solo ? 'true' : 'false', onclick: () => { ch.solo = !ch.solo; changed(); render(); } }, 'Solo'),
        h('input', { type: 'range', min: 0, max: 1.2, step: 0.01, value: ch.vol, class: 'st-vol', 'aria-label': 'Volume de ' + ch.name, title: 'Volume', oninput: (e) => { ch.vol = +e.target.value; if (pl()) pl().g.gain.value = ch.vol; changed(); } }),
        h('details', { class: 'st-more' }, h('summary', { 'aria-label': 'Mais opções', title: 'Mais opções' }, '⋯'),
          h('div', { class: 'st-menu' },
            h('button', { type: 'button', onclick: () => { const c = JSON.parse(JSON.stringify(ch)); c.id = nid(); c.name += ' 2'; p.ch.splice(p.ch.indexOf(ch) + 1, 0, c); changed(); render(); } }, '⧉ Duplicar canal'),
            h('button', { type: 'button', onclick: () => { ch.notes = ch.notes.filter((nt) => Math.floor(nt.s / 16) !== ui.page); changed(); render(); } }, '⌫ Limpar esta parte'),
            h('button', { type: 'button', class: 'danger', onclick: () => { p.ch.splice(p.ch.indexOf(ch), 1); if (pl()) { try { pl().g.disconnect(); } catch {} live.players.delete(ch.id); } if (ui.sel === ch.id) ui.sel = null; changed(); render(); } }, '🗑 Apagar canal')))));
    const rows = [];
    if (ch.kind === 'kit') {
      for (const d of ch.pieces) rows.push(stepsRow(clean(DRUM_NAMES[d] || d).replace(/ \(real\)$/, ''), () => preview(ch, d, 0, 0.85),
        (i) => ch.notes.some((nt) => nt.drum === d && nt.s === off + i),
        (i) => { const k = ch.notes.findIndex((nt) => nt.drum === d && nt.s === off + i); if (k >= 0) ch.notes.splice(k, 1); else { ch.notes.push({ s: off + i, drum: d, v: 0.8 }); preview(ch, d, 0, 0.8); } }, 'Ouvir ' + (DRUM_NAMES[d] || d)));
      rows.push(h('div', { class: 'st-chfoot' },
        h('select', { 'aria-label': 'Ritmo pronto', onchange: (e) => { const k = e.target.value; if (!k) return; const nc = newKitChannel(k, p.bars); ch.pieces = nc.pieces; ch.notes = nc.notes; ch.kit = k; ch.name = nc.name; resetPlayers(); changed(); render(); } },
          h('option', { value: '' }, '🥁 Trocar por um ritmo pronto…'), ...Object.entries(KITS).map(([k, K]) => h('option', { value: k }, K.name))),
        h('select', { 'aria-label': 'Adicionar peça', onchange: (e) => { const v = e.target.value; if (v && !ch.pieces.includes(v)) { ch.pieces.push(v); resetPlayers(); changed(); render(); } } },
          h('option', { value: '' }, '＋ Adicionar peça…'), ...DRUM_ALL.filter((d) => !ch.pieces.includes(d)).map((d) => h('option', { value: d }, DRUM_NAMES[d])))));
    } else {
      rows.push(stepsRow(noteName(ch.base), () => preview(ch, ch.base),
        (i) => ch.notes.some((nt) => nt.s === off + i),
        (i) => { if (ch.notes.some((nt) => nt.s === off + i)) ch.notes = ch.notes.filter((nt) => nt.s !== off + i); else { ch.notes.push({ s: off + i, n: ch.base, d: Math.min(ui.len, p.bars * 16 - off - i), v: ui.vel }); preview(ch, ch.base, ui.len * 60 / p.bpm / 4, ui.vel); } if (ui.sel === ch.id) drawRoll(); }, 'Ouvir a nota ' + noteName(ch.base)));
      rows.push(h('div', { class: 'st-chfoot' },
        h('button', { type: 'button', class: 'st-notesbtn' + (ui.sel === ch.id ? ' on' : ''), onclick: () => { ui.sel = ui.sel === ch.id ? null : ch.id; render(); if (ui.sel) setTimeout(() => box.querySelector('.st-roll')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); } },
          ui.sel === ch.id ? '🎹 Fechar notas' : `🎹 Editar notas (${ch.notes.length})`),
        h('small', { class: 'st-fhint' }, 'as casas tocam a nota ' + noteName(ch.base))));
    }
    return h('div', { class: 'st-ch' + (ch.mute ? ' muted' : '') + (ui.sel === ch.id ? ' sel' : ''), 'data-role': role }, head, ...rows);
  }

  // ---------- piano roll do canal selecionado
  let rollGrid = null, rollCh = null;
  function rollRows(ch) {
    const p = P(); const sc = SCALES[p.scale] || SCALES.major;
    const rows = [];
    for (let n = ch.base + 24; n >= ch.base - 12; n--) { const pc = ((n - p.key) % 12 + 12) % 12; const inScale = sc.includes(pc); if (ui.scaleOnly && !inScale) continue; rows.push({ n, inScale, root: pc === 0 }); }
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
      const oct = Math.round((ch.base - p.key - 60) / 12);
      const notes = notesFromAuto({ inst: ch.inst, pat: ui.idea, key: p.key, scale: p.scale, bpm: p.bpm, bars: p.bars, oct, dens: 0.45, theme: p.theme || Object.entries(THEMES).find(([, th]) => th.scale === p.scale)?.[0] || 'meditacao', seed: Math.floor(Math.random() * 1e9) });
      ch.notes = notes.map((nt) => ({ s: nt.s, n: nt.n, d: Math.min(nt.d, steps - nt.s), v: nt.v }));
      changed(); render();
    };
    const shift = (d) => { ch.notes.forEach((nt) => { nt.n += d; }); changed(); render(); };
    const scroll = h('div', { class: 'rollscroll' }, rollGrid);
    const wrap = h('div', { class: 'rollwrap' }, labels, scroll);
    queueMicrotask(() => { drawRoll(); const avg = ch.notes.length ? Math.round(ch.notes.reduce((a, nt) => a + nt.n, 0) / ch.notes.length) : ch.base; const mid = rows.findIndex((r) => r.n <= avg); if (mid > 0) wrap.scrollTop = Math.max(0, mid * RH - 100); });
    return h('section', { class: 'st-card st-roll' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, ch.icon), h('span', { class: 'st-chtxt' }, h('b', {}, 'Notas de ' + ch.name), h('small', {}, 'toque numa casa para criar uma nota; toque na nota para apagar')),
        h('button', { type: 'button', class: 'st-close', 'aria-label': 'Fechar notas', onclick: () => { ui.sel = null; render(); } }, '✕')),
      h('div', { class: 'st-rolltools' },
        field('Nova nota dura', seg(LENS, ui.len, (v) => { ui.len = v; render(); }, 'Duração')),
        field('Força', seg(VELS, ui.vel, (v) => { ui.vel = v; render(); }, 'Intensidade')),
        field('Criar ideia automática', h('div', { class: 'st-inline' }, selEl('Ideia', IDEAS.filter((k) => PATTERNS[k]).map((k) => [k, PATTERNS[k]]), ui.idea, (v) => { ui.idea = v; }), h('button', { type: 'button', class: 'st-btn', onclick: idea }, '✨ Criar')))),
      h('div', { class: 'st-rollbar' },
        h('button', { type: 'button', class: 'st-btn ghost', onclick: () => { ch.base = Math.max(24, ch.base - 12); changed(); render(); } }, '↓ Mais grave'),
        h('button', { type: 'button', class: 'st-btn ghost', onclick: () => { ch.base = Math.min(96, ch.base + 12); changed(); render(); } }, '↑ Mais agudo'),
        h('button', { type: 'button', class: 'st-btn ghost' + (ui.scaleOnly ? ' on' : ''), title: 'Esconde as notas que não combinam com a escala', onclick: () => { ui.scaleOnly = !ui.scaleOnly; render(); } }, ui.scaleOnly ? '✓ Só notas que combinam' : 'Só notas que combinam'),
        h('button', { type: 'button', class: 'st-btn ghost', title: 'Subir todas as notas meio tom', onclick: () => shift(1) }, '♯ Subir'),
        h('button', { type: 'button', class: 'st-btn ghost', title: 'Descer todas as notas meio tom', onclick: () => shift(-1) }, '♭ Descer'),
        h('button', { type: 'button', class: 'st-btn ghost danger', onclick: () => { ch.notes = []; changed(); render(); } }, 'Limpar notas')),
      wrap);
  }

  function refreshRack() { const rack = box.querySelector('.st-rack'); if (rack) rack.replaceChildren(...P().ch.map(channelBlock)); }

  // ---------- escolher instrumento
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
      ui.picker = null; resetPlayers(); changed(); render();
    };
    const pickKit = (k) => {
      if (target && target.kind === 'kit') { const nc = newKitChannel(k, p.bars); Object.assign(target, { kit: k, name: nc.name, pieces: nc.pieces, notes: nc.notes }); }
      else p.ch.push(newKitChannel(k, p.bars, true));
      ui.picker = null; resetPlayers(); changed(); render();
    };
    const tryInst = (id) => { const tmp = { id: 'prev:' + id, kind: 'inst', inst: id, vol: 0.8 }; const b = defaultBase(id, p.key); [0, 4, 7, 12].forEach((iv, k) => setTimeout(() => preview(tmp, b + iv, 0.5, 0.7), k * 220)); };
    const tryKit = (k) => { const nc = newKitChannel(k, 1); const tmp = { ...nc, id: 'prevkit:' + k }; const s16 = 60 / p.bpm / 4; nc.notes.forEach((nt) => setTimeout(() => preview(tmp, nt.drum, 0, 0.8), nt.s * s16 * 1000)); };
    const showKits = pk.type === 'kits';
    const curType = showKits ? 'kits' : (pk.type || types[0].id);
    const item = (name, sub, onTry, onUse) => h('div', { class: 'st-pick' },
      h('button', { type: 'button', class: 'st-pickplay', 'aria-label': 'Ouvir ' + name, onclick: onTry }, '▶'),
      h('button', { type: 'button', class: 'st-pickname', onclick: onUse }, h('b', {}, clean(name)), sub ? h('small', {}, sub) : null),
      h('button', { type: 'button', class: 'st-btn', onclick: onUse }, 'Usar'));
    const list = showKits
      ? Object.entries(KITS).map(([k, K]) => item(K.name, /real/.test(K.name) ? 'gravação real' : 'sintetizado', () => tryKit(k), () => pickKit(k)))
      : (types.find((x) => x.id === curType) || types[0]).insts.map((id) => item(INSTRUMENTS[id] || id, /^🎙️/.test(INSTRUMENTS[id] || '') ? 'gravação real' : 'sintetizado', () => tryInst(id), () => pickInst(id)));
    return h('section', { class: 'st-card st-picker' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🎼'), h('span', { class: 'st-chtxt' }, h('b', {}, target ? 'Trocar ' + target.name : 'Escolher instrumento'), h('small', {}, 'toque ▶ para ouvir antes de usar')),
        h('button', { type: 'button', class: 'st-close', 'aria-label': 'Voltar', onclick: () => { ui.picker = null; render(); } }, '✕')),
      h('div', { class: 'st-pills' },
        ...types.map((t) => h('button', { type: 'button', class: 'st-pill' + (curType === t.id ? ' on' : ''), onclick: () => { ui.picker = { chId: target?.kind === 'inst' ? pk.chId : null, type: t.id }; render(); } }, t.icon + ' ' + t.name)),
        h('button', { type: 'button', class: 'st-pill' + (showKits ? ' on' : ''), onclick: () => { ui.picker = { chId: target?.kind === 'kit' ? pk.chId : null, type: 'kits' }; render(); } }, '🥁 Bateria e percussão')),
      h('div', { class: 'st-picklist' }, list));
  }

  // ---------- enviar para a linha do tempo
  function sendCard() {
    const p = P();
    const L = p.bars * 4 * 60 / p.bpm;
    const send = () => {
      const tl = api.tlState();
      const chs = p.ch.filter((c) => c.notes.length && audible(p, c));
      if (!chs.length) { toast('Crie algumas notas ou batidas antes de enviar (ou use o assistente).'); return; }
      const reps = ui.reps.startsWith('x') ? +ui.reps.slice(1) : Math.max(1, Math.ceil((+ui.reps.slice(3) * 60) / L));
      const start = ui.where === 'fim' ? api.totalLen(tl) : 0;
      if (!tl.clips.some((c) => c.kind === 'inst' || c.kind === 'musica')) { tl.bpm = p.bpm; tl.key = p.key; }
      for (const ch of chs) {
        const tr = { id: api.newId(), name: `${ch.icon} ${ch.name}`, vol: 1, mute: false };
        tl.tracks.push(tr);
        const cfg = { name: `${ch.name} · ${p.name}`, studio: true, icon: ch.icon, theme: p.theme || 'meditacao', inst: ch.kind === 'kit' ? 'kit' : ch.inst, kit: ch.kind === 'kit' ? ch.kit : null, pat: 'melodia',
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
    return h('section', { class: 'st-card st-send' },
      h('div', { class: 'st-rolltop' }, h('span', { class: 'st-chico' }, '🎬'), h('span', { class: 'st-chtxt' }, h('b', {}, 'Usar na linha do tempo'), h('small', {}, 'cada instrumento vira uma faixa, pronta para misturar com a natureza e exportar'))),
      h('div', { class: 'st-setgrid' },
        field('Duração', selEl('Repetir', [['x4', '4 repetições'], ['x8', '8 repetições'], ['min1', '1 minuto'], ['min3', '3 minutos'], ['min10', '10 minutos'], ['min30', '30 minutos'], ['min60', '1 hora']], ui.reps, (v) => { ui.reps = v; })),
        field('Onde', selEl('Onde', [['inicio', 'No começo'], ['fim', 'Depois do último som']], ui.where, (v) => { ui.where = v; }))),
      h('button', { type: 'button', class: 'st-cta', onclick: send }, '➜ Enviar para a linha do tempo'));
  }

  function render() {
    const p = P();
    const keepY = box.scrollTop;
    rollGrid = null; rollCh = null;
    if (ui.picker) { box.replaceChildren(header(), h('div', { class: 'st-body' }, pickerPanel())); box.scrollTop = 0; return; }
    const selCh = p.ch.find((c) => c.id === ui.sel && c.kind === 'inst');
    box.replaceChildren(header(), h('div', { class: 'st-body' },
      assistCard(),
      settingsCard(),
      h('section', { class: 'st-card st-chans' },
        h('div', { class: 'st-sechead' }, h('b', {}, 'Instrumentos'), h('small', {}, 'cada casa é um toque; as mais claras marcam o início de cada tempo')),
        p.bars > 1 ? h('div', { class: 'st-parts' }, h('span', { class: 'st-flbl' }, 'Parte'),
          seg(Array.from({ length: p.bars }, (_, i) => [i, String(i + 1)]), ui.page, (v) => { ui.page = v; render(); }, 'Parte'),
          h('button', { type: 'button', class: 'st-btn ghost', title: 'Copia esta parte para todas as outras', onclick: () => {
            for (const ch of p.ch) { const src = ch.notes.filter((nt) => Math.floor(nt.s / 16) === ui.page); ch.notes = []; for (let b = 0; b < p.bars; b++) for (const nt of src) ch.notes.push({ ...nt, s: b * 16 + (nt.s % 16) }); }
            changed(); render(); toast('Parte copiada para todas.'); } }, '⧉ Repetir esta parte em todas')) : null,
        h('div', { class: 'st-rack' }, p.ch.map(channelBlock)),
        h('div', { class: 'st-addrow' },
          h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.picker = { chId: null, type: availableTypes()[0].id }; render(); } }, '＋ Instrumento'),
          h('button', { type: 'button', class: 'st-btn', onclick: () => { ui.picker = { chId: null, type: 'kits' }; render(); } }, '＋ Bateria / percussão'))),
      selCh ? rollPanel(selCh) : null,
      sendCard()));
    box.scrollTop = keepY;
    if (live.playing) showHead(live.shown);
  }

  let ASSIST = null;
  import('./studio-assist.js').then((m) => { ASSIST = m; if (!ui.picker) render(); }).catch((e) => console.warn(e));
  document.body.append(modal);
  render();
  return { close };
}
