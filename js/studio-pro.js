// Brisa Lab Studio — recursos profissionais do Estúdio (v2.1): tocar ao vivo (tela, teclado do computador e
// teclado MIDI) e gravar o que foi tocado, faixa de força das notas, ferramentas de notas, arquivos .mid
// e áudios da pessoa como instrumento ou peça de bateria. O studio.js chama setupStudioPro(X) uma vez.
import { INSTRUMENTS, drumsFor, makeInstrument } from './audio/music.js';
import { DRUM_NAMES } from './audio/instruments.js';
import { preloadSamples, isSampleInst } from './audio/samples.js';
import { packBase } from './audio/packs.js';
import { TUNING } from './audio/inst-defs.js';
import { decodeStored } from './audio/timeline.js';
import { TOOLS, arpeggiate, snap, midiDrum, drumMidi, parseMidi, writeMidi, instForProg, progForInst, smpId, smpOf, stepsOfSig } from './studio-tools.js';

const Tone = globalThis.Tone;
const LOW = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period'];
const HIGH = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];
const PADKEYS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO'];
const BLACK = new Set([1, 3, 6, 8, 10]);
const letter = (c) => ({ Comma: ',', Period: '.' })[c] || c.replace(/^Key|^Digit/, '');
const clean = (s) => String(s || '').replace(/^🎙️\s*/, '').replace(/ \(real\)$/, '');
export const nameOf = (id) => clean(INSTRUMENTS[id] || DRUM_NAMES[id] || smpOf(id)?.name || id);

/** Nota principal de um som (Hz), ouvindo vários trechos curtos; null se não tiver altura clara (batida, ruído). */
export function pitchOf(m, from = 0, sr = 48000) {
  const D = 3, N = 1200, got = [], sr2 = sr / D, lo = Math.floor(sr2 / 1600), hi = Math.min(N - 100, Math.ceil(sr2 / 38));
  for (let k = 0; k < 14; k++) {
    const p = from + 2400 + k * 4800; if (p + N * 2 * D > m.length) break;
    const x = new Float32Array(N * 2); let e = 0; for (let i = 0; i < x.length; i++) { const q = p + i * D; x[i] = (m[q] + m[q + 1] + m[q + 2]) / 3; e += x[i] * x[i]; }
    if (e / x.length < 1e-6) continue;
    const c = new Float32Array(hi + 2); for (let t = 0; t < c.length; t++) { let ab = 0, aa = 0; for (let i = 0; i < N; i++) { ab += x[i] * x[i + t]; aa += x[i] * x[i] + x[i + t] * x[i + t]; } c[t] = aa ? 2 * ab / aa : 0; }
    let t = 1; while (t < hi && c[t] > 0) t++; // passa o pico do zero
    const pk = []; for (t = Math.max(t, lo); t <= hi; t++) if (c[t] > 0.5 && c[t] >= c[t - 1] && c[t] > c[t + 1]) pk.push(t);
    if (!pk.length) continue; const mx = Math.max(...pk.map((q) => c[q])); if (mx < 0.7) continue;
    const b = pk.find((q) => c[q] >= mx * 0.93), d = (c[b - 1] - c[b + 1]) / (2 * (c[b - 1] - 2 * c[b] + c[b + 1]) || 1); got.push(sr2 / (b + d));
  }
  if (got.length < 2) return null; got.sort((p, q) => p - q); return got[got.length >> 1];
}

export function setupStudioPro(X) {
  const { h, api, ui, P, S, sel, engine } = X, toast = api.toast;
  const pro = {};

  // ================================================================ tocar ao vivo
  // O som das teclas sai por um caminho próprio e rápido (o do app guarda uma folga maior para nunca engasgar).
  const K = { ctx: null, raw: null, out: null, set: new Map(), held: new Map(), midi: null, midiNames: [], pedal: false, sus: new Set() };
  const within = (fn) => { const prev = Tone.getContext(); Tone.setContext(K.ctx); try { return fn(); } finally { Tone.setContext(prev); } };
  function ensureKeys() {
    if (!K.ctx) {
      K.raw = new AudioContext({ latencyHint: 'interactive' }); K.ctx = new Tone.Context({ context: K.raw, lookAhead: 0 });
      const lim = K.raw.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = 0.002; lim.connect(K.raw.destination);
      K.out = within(() => { const g = new Tone.Gain(0.6); Tone.connect(g, lim); return g; });
    }
    if (K.raw.state !== 'running') K.raw.resume();
  }
  const target = () => { const p = P(); return p.ch.find((c) => c.id === ui.keysCh) || p.ch.find((c) => c.id === ui.sel) || p.ch.find((c) => c.kind === 'inst') || p.ch[0]; };
  const cutOf = (ch) => Math.min(20000, 2200 * Math.pow(9, ch.bright ?? 0.6) * (1 - (ch.lofi || 0) * 0.55));
  async function ready(ch) {
    ensureKeys();
    const key = ch.kind === 'kit' ? ['kit', ch.color, ch.pitch, ...ch.pieces].join('|') : ch.inst, cur = K.set.get(ch.id);
    if (cur?.key === key) { cur.g.gain.value = ch.vol; cur.f.frequency.value = cutOf(ch); return cur; }
    if (ch.kind === 'kit') await preloadSamples([], ch.pieces); else { const b = packBase(ch.inst); await preloadSamples([...new Set([ch.inst, b])].filter(isSampleInst)); }
    if (K.set.get(ch.id)?.key === key) return K.set.get(ch.id);
    try { cur?.g.disconnect(); cur?.f.disconnect(); } catch { /* já solto */ }
    const made = within(() => {
      const f = new Tone.Filter(cutOf(ch), 'lowpass'), g = new Tone.Gain(ch.vol); g.connect(f); f.connect(K.out);
      if (ch.kind === 'kit') return { key, g, f, play: drumsFor(g, { color: ch.color, pitch: ch.pitch || 0, L: 60, step: () => 15 / P().bpm }) };
      const play = makeInstrument(ch.inst, 60, g); return { key, g, f, play, hold: play.hold };
    });
    K.set.set(ch.id, made); return made;
  }
  /** Onde a música está agora para quem ouve (em casas de 1/16), ou null se parada. */
  function heard() {
    const L = X.live; if (!L.playing || !L.marks.length) return null;
    const c = engine.ctx, t = c.currentTime - (c.outputLatency || c.baseLatency || 0), s16 = 15 / P().bpm; let m = null;
    for (const x of L.marks) if (x[0] <= t) m = x;
    return m ? m[1] + Math.min(1, (t - m[0]) / s16) : null;
  }
  const paint = (id, on) => X.box.querySelector(`.pk[data-n="${CSS.escape(String(id))}"]`)?.classList.toggle('down', on);
  async function noteOn(n, v = 0.8, src = 'tela') {
    const ch = target(); if (!ch) return;
    const k = src + n; if (K.held.has(k)) return;
    const rec = { n, v, ch, at: heard(), t0: performance.now() }; K.held.set(k, rec); paint(n, true);
    try {
      const s = await ready(ch), t = K.raw.currentTime + 0.002;
      TUNING.a4 = P().tune || 440; if (!K.held.has(k) && ch.kind !== 'kit') return; // soltou antes de carregar
      within(() => (ch.kind === 'kit' ? s.play(n, t, v) : s.hold ? s.hold.on(n, t, v) : s.play(n, t, 1.5, v)));
      rec.s = s;
    } catch (e) { console.warn(e); toast('Este som não carregou: ' + e.message); }
  }
  function noteOff(n, src = 'tela') {
    const k = src + n, r = K.held.get(k); if (!r) return; K.held.delete(k); paint(n, false);
    if (r.s?.hold) { if (K.pedal && src === 'midi') K.sus.add(r); else within(() => r.s.hold.off(n, K.raw.currentTime)); }
    if (ui.rec && r.at != null) keep(r);
  }
  function allOff() { for (const [k, r] of [...K.held]) { K.held.delete(k); try { within(() => r.s?.hold?.off(r.n, K.raw.currentTime)); } catch { /* parado */ } } }
  function keep(r) {
    const p = P(), steps = p.bars * X.spb(), g = ui.recQ ?? 1; if (!p.ch.includes(r.ch) || r.at < -0.5) return;
    let s = Math.max(0, r.at); if (g) s = snap(s, g); s = Math.round((s % steps) * 100) / 100;
    if (r.ch.kind === 'kit') { r.ch.notes = r.ch.notes.filter((x) => !(x.drum === r.n && Math.abs(x.s - s) < 0.01)); r.ch.notes.push({ s, drum: r.n, v: r.v }); }
    else { const d0 = (performance.now() - r.t0) / 1000 / (15 / p.bpm), d = Math.max(g || 0.25, g ? snap(d0, g) : Math.round(d0 * 100) / 100); r.ch.notes.push({ s, n: r.n, d: Math.min(d, steps - s), v: r.v }); }
    ui.recN = (ui.recN || 0) + 1; X.changed(); X.soft();
  }
  pro.onStop = () => {
    if (!ui.rec) return;
    for (const r of K.held.values()) if (r.at != null) { keep(r); r.at = null; } // tecla ainda apertada ao parar
    ui.rec = false; if (ui.recN) toast(`Gravado: ${ui.recN} ${ui.recN > 1 ? 'notas' : 'nota'}. ↶ Desfazer volta atrás.`); ui.recN = 0; X.render();
  };
  const record = async () => {
    if (ui.rec) { X.stop(); return; }
    const ch = target(); if (!ch) return; if (X.live.playing) X.stop();
    ui.rec = true; ui.recN = 0; await ready(ch).catch(() => {}); await X.play({ count: true }); X.render();
  };
  // ---- teclado do computador
  const keyMap = () => { const ch = target(), m = new Map(); if (!ch) return m; if (ch.kind === 'kit') ch.pieces.slice(0, 16).forEach((d, i) => m.set(PADKEYS[i], d)); else { const b = keyBase(ch); LOW.forEach((c, i) => m.set(c, b + i)); HIGH.forEach((c, i) => m.set(c, b + 12 + i)); } return m; };
  const keyBase = (ch) => Math.max(24, Math.min(84, Math.floor((ch.base || 60) / 12) * 12 + 12 * (ui.keysOct || 0)));
  pro.key = (e, down) => {
    if (!ui.keysOpen || ui.picker || e.ctrlKey || e.metaKey || e.altKey) return false;
    const n = keyMap().get(e.code); if (n == null) return false;
    if (down) { if (!e.repeat) noteOn(n, ui.keyVel || 0.8, 'pc'); } else noteOff(n, 'pc'); return true;
  };
  // ---- teclado MIDI (USB ou Bluetooth)
  async function midiOn() {
    if (!navigator.requestMIDIAccess) { toast('Este navegador não conversa com teclados MIDI. No computador, use o Chrome ou o Edge.', 6000); return; }
    try {
      const m = await navigator.requestMIDIAccess(); K.midi = m; const hook = () => { K.midiNames = []; for (const i of m.inputs.values()) { K.midiNames.push(i.name || 'Teclado'); i.onmidimessage = onMidi; } if (ui.keysOpen && !ui.picker) X.render(); };
      m.onstatechange = hook; hook(); toast(K.midiNames.length ? 'Teclado conectado: ' + K.midiNames.join(', ') : 'Pronto. Agora ligue o teclado no cabo USB que eu reconheço sozinho.', 6000);
    } catch (e) { console.warn(e); toast('O navegador não deixou usar o teclado MIDI. Permita o acesso no cadeado ao lado do endereço.', 7000); }
  }
  function onMidi(e) {
    const [st, a, b] = e.data, ty = st & 0xf0, ch = target(); if (!ch) return;
    if (ty === 0xb0 && a === 64) { K.pedal = b >= 64; if (!K.pedal) { for (const r of K.sus) within(() => r.s.hold.off(r.n, K.raw.currentTime)); K.sus.clear(); } return; }
    if (ty !== 0x90 && ty !== 0x80) return;
    const n = ch.kind === 'kit' ? (() => { const d = midiDrum(a, (x) => ch.pieces.includes(x)); return d && ch.pieces.includes(d) ? d : ch.pieces[a % ch.pieces.length]; })() : a;
    if (ty === 0x90 && b) noteOn(n, Math.max(0.1, Math.round(b / 127 * 100) / 100), 'midi'); else noteOff(n, 'midi');
  }
  pro.dispose = () => { allOff(); if (K.midi) { K.midi.onstatechange = null; for (const i of K.midi.inputs.values()) i.onmidimessage = null; } K.raw?.close().catch(() => {}); };

  function keyboard(ch) {
    const small = innerWidth < 760, b = keyBase(ch), whites = small ? 10 : 17, keys = [], rev = new Map([...keyMap()].map(([c, n]) => [n, c]));
    for (let n = b, w = 0; w < whites; n++) { const bl = BLACK.has(n % 12); keys.push({ n, bl, w }); if (!bl) w++; }
    const sc = X.scale(), el = h('div', { class: 'pkeys', style: `--n:${whites}`, role: 'group', 'aria-label': 'Teclado' }, keys.map((k) => h('div', { class: 'pk' + (k.bl ? ' bl' : '') + (sc.includes((((k.n - P().key) % 12) + 12) % 12) ? ' ins' : ''), 'data-n': k.n, style: k.bl ? `left:${(k.w / whites * 100).toFixed(3)}%` : '' },
      h('small', {}, k.n % 12 === 0 ? X.noteName(k.n) : !small && rev.has(k.n) ? letter(rev.get(k.n)) : ''))));
    touch(el, (e) => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pk'); if (!t || !el.contains(t)) return null; const r = t.getBoundingClientRect(); return [+t.dataset.n, Math.round((0.45 + 0.55 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height * 1.2))) * 100) / 100]; });
    return el;
  }
  function pads(ch) {
    const rev = new Map([...keyMap()].map(([c, n]) => [n, c]));
    const el = h('div', { class: 'ppads', role: 'group', 'aria-label': 'Peças da bateria' }, ch.pieces.slice(0, 16).map((d) => h('div', { class: 'pk pad', 'data-n': d }, h('b', {}, nameOf(d)), innerWidth >= 760 && rev.has(d) ? h('small', {}, letter(rev.get(d))) : null)));
    touch(el, (e) => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pk'); return t && el.contains(t) ? [t.dataset.n, ui.keyVel || 0.85] : null; });
    return el;
  }
  /** Vários dedos ao mesmo tempo; arrastar passa de uma tecla para a outra. */
  function touch(el, hit) {
    const on = new Map();
    const go = (e) => { const x = hit(e), old = on.get(e.pointerId); if (x && old === x[0]) return; if (old != null) noteOff(old, 'd' + e.pointerId); if (x) { on.set(e.pointerId, x[0]); noteOn(x[0], x[1], 'd' + e.pointerId); } else on.set(e.pointerId, null); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* sem captura */ } go(e); });
    el.addEventListener('pointermove', (e) => { if (on.has(e.pointerId)) go(e); });
    const end = (e) => { if (!on.has(e.pointerId)) return; const o = on.get(e.pointerId); on.delete(e.pointerId); if (o != null) noteOff(o, 'd' + e.pointerId); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  pro.keysCard = () => {
    const p = P(), ch = target(), open = !!ui.keysOpen;
    const head = h('button', { type: 'button', class: 'st-cardhead', 'aria-expanded': String(open), onclick: () => { ui.keysOpen = !open; if (open) allOff(); X.render(); if (!open) requestAnimationFrame(() => X.box.querySelector('.st-keys')?.scrollIntoView({ block: 'nearest' })); } },
      h('span', { class: 'st-cardico' }, '🎹'), h('span', { class: 'st-cardt' }, h('b', {}, 'Tocar e gravar ao vivo'), h('small', {}, open ? 'toque nas teclas; ● grava o que você tocar' : 'teclado na tela, teclado do computador ou teclado MIDI')), h('span', { class: 'st-chev' }, open ? '▴' : '▾'));
    if (!open || !ch) return h('section', { class: 'st-card st-keys' }, head);
    ready(ch).catch((e) => console.warn(e));
    return h('section', { class: 'st-card st-keys open' }, head,
      h('div', { class: 'st-setgrid' },
        X.field('Tocar com', X.selEl('Instrumento', p.ch.map((c) => [c.id, c.icon + ' ' + c.name]), ch.id, (v) => { allOff(); ui.keysCh = v; X.render(); })),
        X.field('Ao gravar', X.selEl('Encaixar ao gravar', [[1, 'Encaixar em 1/16'], [2, 'Encaixar em 1/8'], [0.5, 'Encaixar em 1/32'], [4 / 3, 'Encaixar em tercinas'], [0, 'Deixar como toquei']], ui.recQ ?? 1, (v) => { ui.recQ = +v; }))),
      h('div', { class: 'st-addrow pkbar' },
        h('button', { type: 'button', class: 'st-btn pkrec' + (ui.rec ? ' on' : ''), 'aria-pressed': String(!!ui.rec), onclick: record }, ui.rec ? '■ Parar de gravar' : '● Gravar'),
        h('button', { type: 'button', class: 'st-btn' + (ui.metro ? ' on' : ''), 'aria-pressed': String(!!ui.metro), title: 'Clique no tempo enquanto toca', onclick: () => { ui.metro = !ui.metro; X.render(); } }, '⏱ Metrônomo'),
        ch.kind === 'inst' ? h('div', { class: 'st-stepper pkoct' }, h('button', { type: 'button', 'aria-label': 'Teclas mais graves', onclick: () => { allOff(); ui.keysOct = Math.max(-3, (ui.keysOct || 0) - 1); X.render(); } }, '−'), h('span', { class: 'st-unit' }, 'a partir de ' + X.noteName(keyBase(ch))), h('button', { type: 'button', 'aria-label': 'Teclas mais agudas', onclick: () => { allOff(); ui.keysOct = Math.min(3, (ui.keysOct || 0) + 1); X.render(); } }, '＋')) : null,
        h('button', { type: 'button', class: 'st-btn' + (K.midiNames.length ? ' on' : ''), onclick: midiOn }, K.midiNames.length ? '🔌 ' + K.midiNames[0].slice(0, 22) : '🔌 Ligar teclado MIDI')),
      ch.kind === 'kit' ? pads(ch) : keyboard(ch),
      h('small', { class: 'st-fhint' }, 'Gravar começa com um compasso de contagem e continua em loop: cada volta acrescenta notas. As teclas mais claras combinam com o tom' + (innerWidth >= 760 ? '; no teclado do computador, use as letras.' : '. Tocar mais perto da ponta da tecla soa mais forte.')));
  };

  // ================================================================ força das notas (faixa embaixo do piano roll)
  pro.velLane = (ch, W, scroll) => {
    const inner = h('div', { class: 'vlane', style: `width:${W}px` }), box = h('div', { class: 'vscroll' }, inner), HV = 64;
    const draw = () => { const CW = X.CW(); inner.replaceChildren(...ch.notes.map((n) => { const e = h('i', { class: sel.has(n) ? 'sel' : '', style: `left:${n.s * CW}px;height:${Math.round((n.v ?? 0.7) * HV)}px` }); return e; })); };
    let on = false, last = null;
    const at = (e) => {
      const r = inner.getBoundingClientRect(), CW = X.CW(), x = e.clientX - r.left, v = Math.round(Math.max(0.05, Math.min(1, 1 - (e.clientY - r.top - 4) / HV)) * 100) / 100, a = Math.min(x, last ?? x) - CW * 0.45, b = Math.max(x, last ?? x) + CW * 0.45;
      let hit = ch.notes.filter((n) => n.s * CW >= a && n.s * CW <= b); if (sel.size && hit.some((n) => sel.has(n))) hit = hit.filter((n) => sel.has(n)); for (const n of hit) n.v = v; last = x; if (hit.length) draw();
    };
    inner.addEventListener('pointerdown', (e) => { on = true; last = null; inner.setPointerCapture(e.pointerId); at(e); e.preventDefault(); });
    inner.addEventListener('pointermove', (e) => { if (on) at(e); });
    const end = () => { if (on) { on = false; X.changed(); X.drawRoll(); } }; inner.addEventListener('pointerup', end); inner.addEventListener('pointercancel', end);
    let lock = false; const link = (a, b) => a.addEventListener('scroll', () => { if (lock) { lock = false; return; } if (b.scrollLeft !== a.scrollLeft) { lock = true; b.scrollLeft = a.scrollLeft; } }, { passive: true }); link(scroll, box); link(box, scroll);
    queueMicrotask(() => { draw(); box.scrollLeft = scroll.scrollLeft; });
    pro.drawVel = draw;
    return h('div', { class: 'vwrap' }, h('div', { class: 'vlbl', title: 'Arraste para desenhar a força de cada nota' }, 'Força'), box);
  };

  // ================================================================ ferramentas de notas
  pro.toolsBox = (ch) => {
    const run = (fn, msg) => {
      for (const n of [...sel]) if (!ch.notes.includes(n)) sel.delete(n);
      const list = sel.size > 1 ? [...sel] : ch.notes; if (!list.length) { toast('Crie algumas notas primeiro.'); return; }
      fn(list); ch.notes.sort((a, b) => a.s - b.s); for (const n of [...sel]) if (!ch.notes.includes(n)) sel.delete(n);
      X.changed(); X.render(); if (msg) toast(msg); X.hear(ch, ch.notes.slice().sort((a, b) => a.s - b.s));
    };
    const sc = X.scale(), key = P().key, steps = P().bars * X.spb(), fit = (n) => { for (const d of [0, -1, 1, -2, 2]) if (sc.includes((((n + d - key) % 12) + 12) % 12)) return n + d; return n; };
    const one = (id) => run((l) => { const keepF = TOOLS[id].fn(l, { grid: ui.grid || 1, steps, fit }); for (const n of l) { n.s = Math.max(0, n.s); n.d = Math.max(0.25, Math.min(n.d, steps - n.s)); } if (keepF) ch.notes = ch.notes.filter((n) => !l.includes(n) || keepF(n)); }, TOOLS[id].t + ': ' + TOOLS[id].dica + '.');
    const arp = () => run((l) => { const set = new Set(l), out = arpeggiate(l, { dir: ui.arpDir || 'up', rate: ui.arpRate || 2, oct: ui.arpOct || 1 }); if (out.length === l.length) toast('Não achei acordes: o arpejo precisa de duas ou mais notas começando juntas.', 5000); ch.notes = [...ch.notes.filter((n) => !set.has(n)), ...out.filter((n) => n.s < steps)]; });
    return h('details', { class: 'st-adv', open: !!ui.toolOpen, ontoggle: (e) => { ui.toolOpen = e.target.open; } }, h('summary', {}, 'Transformar notas'),
      h('small', { class: 'st-fhint' }, sel.size > 1 ? `Vale para as ${sel.size} notas marcadas.` : 'Vale para todas as notas. Para mudar só algumas, marque-as antes.'),
      h('div', { class: 'st-pills nttools' }, Object.entries(TOOLS).map(([k, t]) => h('button', { type: 'button', class: 'st-pill', title: t.dica, 'data-tool': k, onclick: () => one(k) }, t.i + ' ' + t.t))),
      h('div', { class: 'st-rolltools' }, X.field('Transformar acordes em arpejo', h('div', { class: 'st-inline' },
        X.selEl('Direção', [['up', 'Subindo'], ['down', 'Descendo'], ['updown', 'Sobe e desce'], ['random', 'Sorteado']], ui.arpDir || 'up', (v) => { ui.arpDir = v; }),
        X.selEl('Velocidade do arpejo', [[4, '1/4'], [2, '1/8'], [4 / 3, 'Tercina'], [1, '1/16'], [0.5, '1/32']], ui.arpRate || 2, (v) => { ui.arpRate = +v; }),
        X.selEl('Oitavas', [[1, '1 oitava'], [2, '2 oitavas'], [3, '3 oitavas']], ui.arpOct || 1, (v) => { ui.arpOct = +v; }),
        h('button', { type: 'button', class: 'st-btn', onclick: arp }, '🎶 Arpejar')))));
  };

  // ================================================================ arquivos MIDI
  const pick = (accept, fn) => { const i = h('input', { type: 'file', accept, class: 'hidden', onchange: () => { const f = i.files[0]; i.remove(); if (f) fn(f); } }); X.box.append(i); i.click(); };
  pro.importMidi = async (f) => {
    try {
      const m = parseMidi(await f.arrayBuffer()), spb = stepsOfSig(m.sig), total = Math.max(1, Math.ceil((m.steps - 0.05) / spb)), size = total <= 16 ? total : 8, n = Math.min(64, Math.ceil(total / size));
      const has = (id) => !!INSTRUMENTS[id], hasD = (d) => !!DRUM_NAMES[d], tracks = m.tracks.slice(0, 16), key = guessKey(tracks);
      const lines = tracks.map((t) => {
        if (t.drum) { const c = X.newKit('lofi', 1, false); return { ...c, name: t.name || 'Bateria', color: null, pieces: [] }; }
        const id = instForProg(t.prog, has), c = X.newInst(id, key.key), avg = t.notes.reduce((a, x) => a + x.n, 0) / t.notes.length; c.base = Math.max(24, Math.min(96, Math.round((avg - 5 - key.key) / 12) * 12 + key.key)); if (t.name) c.name = t.name.slice(0, 30) + ' · ' + nameOf(id); return c;
      });
      const base = f.name.replace(/\.midi?$/i, '').slice(0, 24), parts = [];
      for (let k = 0; k < n; k++) {
        const a = k * size * spb, b = a + size * spb, bars = Math.min(size, total - k * size);
        const ch = tracks.map((t, i) => ({ ...JSON.parse(JSON.stringify(lines[i])), id: X.nid(), line: lines[i].id, notes: t.notes.filter((x) => x.s >= a - 0.01 && x.s < b - 0.01).map((x) => (t.drum ? { s: Math.max(0, Math.round((x.s - a) * 100) / 100), drum: midiDrum(x.n, hasD), v: x.v } : { s: Math.max(0, Math.round((x.s - a) * 100) / 100), n: x.n, d: Math.min(Math.round(x.d * 100) / 100, bars * spb - (x.s - a)), v: x.v })) }));
        tracks.forEach((t, i) => { if (t.drum) ch[i].pieces = [...new Set(tracks[i].notes.map((x) => midiDrum(x.n, hasD)))]; });
        parts.push({ id: X.nid(), name: n > 1 ? `${base} ${k + 1}` : base, bpm: Math.max(40, Math.min(220, Math.round(m.bpm))), bars, key: key.key, scale: key.scale, swing: 0, space: 0.35, tune: 440, ...(spb !== 16 ? { sig: m.sig, spb } : {}), ch });
      }
      X.stop(); const empty = S.patterns.length === 1 && !P().ch.some((c) => c.notes.length), at = empty ? 0 : S.patterns.length;
      if (empty) S.patterns.splice(0, 1, ...parts); else S.patterns.push(...parts);
      if (n > 1) ui.partReps = 'x1'; else ui.reps = 'x1';
      X.goPart(at); toast(`${tracks.length} ${tracks.length > 1 ? 'instrumentos' : 'instrumento'} e ${total} compassos abertos de “${f.name}”` + (n > 1 ? `, em ${n} partes de ${size} compassos` : '') + (m.tracks.length > 16 ? '. O arquivo tinha mais de 16 faixas; abri as 16 primeiras' : '') + (total > n * size ? `. A música é muito longa: abri os primeiros ${n * size} compassos` : '') + '. Troque os instrumentos à vontade.', 8000);
    } catch (e) { console.warn(e); toast('Não consegui abrir este MIDI: ' + e.message, 6000); }
  };
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  /** Tom provável das notas (perfis de Krumhansl). */
  function guessKey(tracks) {
    const w = new Array(12).fill(0); for (const t of tracks) if (!t.drum) for (const n of t.notes) w[n.n % 12] += Math.min(8, n.d);
    const mw = w.reduce((a, b) => a + b, 0) / 12; let best = { key: 0, scale: 'major', r: -9 };
    for (const [scale, pr] of [['major', MAJ], ['minor', MIN]]) { const mp = pr.reduce((a, b) => a + b, 0) / 12; for (let k = 0; k < 12; k++) { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < 12; i++) { const x = w[(i + k) % 12] - mw, y = pr[i] - mp; ab += x * y; aa += x * x; bb += y * y; } const r = ab / Math.sqrt(aa * bb || 1); if (r > best.r) best = { key: k, scale, r }; } }
    return best;
  }
  pro.exportMidi = (whole) => {
    const list = whole ? S.patterns : [P()], tr = new Map(); let off = 0;
    for (const q of list) {
      for (const c of q.ch) { if (c.mute || !c.notes.length) continue; const k = c.line || c.id; if (!tr.has(k)) tr.set(k, { name: c.name, drum: c.kind === 'kit', prog: c.kind === 'kit' ? 0 : progForInst(c.inst, packBase(c.inst)), notes: [] }); for (const n of c.notes) tr.get(k).notes.push({ s: off + n.s, n: c.kind === 'kit' ? drumMidi(n.drum) : n.n, d: c.kind === 'kit' ? 1 : n.d, v: n.v }); }
      off += q.bars * (q.spb || 16);
    }
    if (!tr.size) { toast('Crie algumas notas antes de baixar.'); return; }
    const p = P(); api.download(writeMidi({ bpm: p.bpm, sig: p.sig || '4/4', tracks: [...tr.values()] }), (whole ? 'musica' : p.name).replace(/[^\wÀ-ú -]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.mid');
    toast('Arquivo .mid baixado. Ele leva as notas (não o som) para outros programas de música.', 5000);
  };
  pro.filesCard = () => h('section', { class: 'st-card st-midi' },
    h('div', { class: 'st-sechead' }, h('b', {}, 'Arquivos MIDI'), h('small', {}, 'abra músicas em notas (.mid) ou leve as suas para outro programa')),
    h('div', { class: 'st-addrow' },
      h('button', { type: 'button', class: 'st-btn', onclick: () => pick('.mid,.midi,audio/midi', pro.importMidi) }, '📂 Abrir .mid'),
      h('button', { type: 'button', class: 'st-btn', onclick: () => pro.exportMidi(false) }, '⬇ Baixar esta parte'),
      S.patterns.length > 1 ? h('button', { type: 'button', class: 'st-btn', onclick: () => pro.exportMidi(true) }, '⬇ Baixar a música toda') : null));

  // ================================================================ meus áudios como instrumento
  let aud = null;
  const loadAud = () => { if (!aud) { aud = []; api.db.all('audio').then((l) => { aud = l.sort((a, b) => b[1].added - a[1].added); if (ui.picker) X.render(); }).catch((e) => console.warn(e)); } return aud; };
  pro.resetAud = () => { aud = null; };
  /** Lista de áudios (dentro da tela de escolher instrumento). */
  pro.audioList = (kit, item) => {
    const l = loadAud();
    return [h('div', { class: 'st-addrow' }, h('button', { type: 'button', class: 'st-btn', onclick: () => pick('audio/*', async (f) => {
      try { const ctx = new OfflineAudioContext(2, 1, 48000), b = await ctx.decodeAudioData(await f.arrayBuffer()); if (b.duration > 120) toast('Áudio longo: para instrumento, use trechos curtos. Ajuste o começo e o fim.', 5000); const [id, it] = await api.saveAudio([b.getChannelData(0), b.getChannelData(b.numberOfChannels > 1 ? 1 : 0)], f.name.replace(/\.[^.]+$/, ''), 'Enviado do aparelho'); aud = null; openSmp(id, it, kit); } catch (e) { console.warn(e); toast('Não consegui ler este áudio: ' + e.message); } }) }, '📂 Escolher um arquivo'),
    h('small', { class: 'st-fhint' }, 'Use só gravações suas ou livres (CC0). Para gravar sua voz: Editor, em “Seus áudios”.')),
    ...l.map(([id, it]) => item(it.name, api.fmtTime(it.duration), () => tryAud(id), () => openSmp(id, it, kit))),
    l.length ? null : h('p', { class: 'st-fhint' }, 'Nenhum áudio ainda. Escolha um arquivo acima.')].filter(Boolean);
  };
  const tmpCh = (id) => ({ id: 'smp', kind: 'inst', inst: id, vol: 0.8, base: 60, notes: [] });
  const tryAud = (id) => X.preview(tmpCh(smpId({ ref: id, b: 6, mode: 't' })), 60, 6, 0.9);
  function openSmp(ref, it, kit) {
    const o = { ref, name: it.name, root: 60, a: 0, b: Math.round(Math.min(it.duration, kit ? 3 : 20) * 1000) / 1000, mode: kit ? 't' : 'n', kit, dur: it.duration }; ui.picker = { ...ui.picker, smp: o }; X.render();
    decodeStored(ref).then(([l, r]) => {
      const m = new Float32Array(l.length); for (let i = 0; i < m.length; i++) m[i] = (l[i] + r[i]) / 2; o.pcm = m;
      let a = 0; while (a < m.length && Math.abs(m[a]) < 0.015) a++; if (a < m.length) o.a = Math.max(0, Math.round((a / 48000 - 0.004) * 1000) / 1000); // começa onde o som começa
      if (!kit) { const f = pitchOf(m, a); if (f) { o.root = Math.max(24, Math.min(96, Math.round(69 + 12 * Math.log2(f / 440)))); o.found = true; } }
      if (ui.picker?.smp === o) X.render();
    }).catch((e) => { console.warn(e); toast('Não consegui ler este áudio: ' + e.message); });
  }
  pro.smpPanel = (use) => {
    const o = ui.picker.smp, cv = h('canvas', { class: 'smpwave', width: 900, height: 150 }), id = () => smpId(o);
    const draw = () => { const g = cv.getContext('2d'); g.clearRect(0, 0, 900, 150); if (!o.pcm) return; const m = o.pcm, st = m.length / 900; for (let x = 0; x < 900; x++) { let p = 0; for (let i = Math.floor(x * st), e = Math.min(m.length, i + st); i < e; i += 4) p = Math.max(p, Math.abs(m[i])); const t = x / 900 * o.dur; g.fillStyle = t >= o.a && t <= o.b ? '#6ee7d2' : 'rgba(255,255,255,.18)'; g.fillRect(x, 75 - p * 72, 1, Math.max(1, p * 144)); } };
    queueMicrotask(draw);
    const lab = (t) => t.toFixed(2).replace('.', ',') + ' s', la = h('small', {}, lab(o.a)), lb = h('small', {}, lab(o.b));
    const rng = (k, el, title) => h('input', { type: 'range', min: 0, max: o.dur, step: 0.005, value: o[k], 'aria-label': title, oninput: (e) => { o[k] = +e.target.value; if (o.b - o.a < 0.03) { if (k === 'a') o.a = Math.max(0, o.b - 0.03); else o.b = Math.min(o.dur, o.a + 0.03); e.target.value = o[k]; } el.textContent = lab(o[k]); draw(); } });
    const hearIt = () => { if (o.kit) X.preview(tmpCh(id()), o.root, 2, 0.9); else [0, 4, 7, 12].forEach((iv, i) => setTimeout(() => X.preview(tmpCh(id()), o.root + iv, 0.45, 0.85), i * 480)); };
    return h('div', { class: 'smpbox' },
      h('label', { class: 'st-field' }, h('span', { class: 'st-flbl' }, 'Nome'), h('input', { type: 'text', value: o.name, maxlength: 40, onchange: (e) => { o.name = e.target.value.trim() || 'Meu áudio'; } })),
      cv,
      h('div', { class: 'st-setgrid' }, X.field('Começo', h('div', { class: 'smprow' }, rng('a', la, 'Começo do som'), la)), X.field('Fim', h('div', { class: 'smprow' }, rng('b', lb, 'Fim do som'), lb)),
        o.kit ? null : X.field('Nota original do som', X.selEl('Nota original', Array.from({ length: 73 }, (_, i) => [24 + i, X.noteName(24 + i)]), o.root, (v) => { o.root = +v; }), o.found ? 'descobri ouvindo o áudio; mude se soar desafinado' : 'se soar desafinado com os outros, mude aqui'),
        o.kit ? null : X.field('Quando a tecla é solta', X.selEl('Modo', [['n', 'O som para'], ['l', 'Repete enquanto segura (som contínuo)'], ['t', 'Toca até o fim']], o.mode, (v) => { o.mode = v; }))),
      h('div', { class: 'st-addrow' }, h('button', { type: 'button', class: 'st-btn', onclick: hearIt }, '▶ Ouvir'), h('button', { type: 'button', class: 'st-cta', disabled: !o.pcm, onclick: () => use(id()) }, o.pcm ? (o.kit ? '✓ Usar na bateria' : '✓ Usar como instrumento') : 'Lendo o áudio…')));
  };
  return pro;
}
