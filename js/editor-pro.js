// Brisa Lab Studio — ferramentas profissionais do Editor (v2.1): metrônomo, compasso, trecho em repetição, marcadores,
// gravação por cima da música, velocidade/tom do áudio, cortar nas batidas, juntar faixa num áudio e faixas separadas em ZIP.
// app.js entrega o que é dele em X (estado, avisos, componentes); aqui não há estado de projeto escondido: tudo fica em tl.
import { sigOf, barBeats, barSec, clickBeats, SIGS, decodeStored, clipDur, clipEnd, unitLen, setClipDur, newId, newAudioClip, clipName, trackAudible, totalLen } from './audio/timeline.js';
import { WARP_MODES, warpOn } from './audio/warp.js';
import { TUNE_SCALES } from './audio/voice.js';
import { makeWav } from './audio/wav.js';

const SR = 48000;
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('brisa-pro-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('brisa-pro-' + k, JSON.stringify(v)); } catch {} } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const br = (n, d = 1) => n.toFixed(d).replace('.', ',').replace(/,0+$/, '');
export const MARK_NAMES = ['Introdução', 'Verso', 'Pré-refrão', 'Refrão', 'Ponte', 'Solo', 'Pausa', 'Drop', 'Final'];
const MARK_COLORS = { Introdução: '#8fd3c7', Verso: '#7fb8ff', 'Pré-refrão': '#b7a6ff', Refrão: '#f5b6d0', Ponte: '#ffe08a', Solo: '#ffb38a', Drop: '#ff8fa3', Final: '#9be38f' };

/** ZIP sem compressão (os áudios já são comprimidos ou não encolhem): files = [{ name, blob }]. */
export async function zipStore(files) {
  const T = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; }
  const te = new TextEncoder(), parts = [], cen = []; let off = 0;
  const now = new Date(), dt = ((now.getFullYear() - 1980) << 25 | (now.getMonth() + 1) << 21 | now.getDate() << 16 | now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1) >>> 0;
  for (const f of files) {
    let c = 0xFFFFFFFF; const size = f.blob.size;
    for (let p = 0; p < size; p += 4 << 20) { const b = new Uint8Array(await f.blob.slice(p, p + (4 << 20)).arrayBuffer()); for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); }
    c = (c ^ 0xFFFFFFFF) >>> 0;
    const nm = te.encode(f.name), core = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true); v.setUint32(o + 6, dt, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, size, true); v.setUint32(o + 18, size, true); v.setUint16(o + 22, nm.length, true); };
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); core(lh, 4);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); core(ch, 6); ch.setUint32(42, off, true);
    parts.push(lh.buffer, nm, f.blob); cen.push(ch.buffer, nm); off += 30 + nm.length + size;
  }
  const cs = cen.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e.buffer], { type: 'application/zip' });
}

export function setupPro(X) {
  const { h, timeline, engine } = X, tlS = () => X.tl();
  const P = { MARK_NAMES };

  // ------------------------------------------------------------------ mesa
  let desk = null;
  P.openMixer = async (sel = null) => {
    try { const m = await import('./mesa.js'); desk?.close(); desk = m.openMesa({ ...X, tl: X.tl, newId, onClose: () => { desk = null; X.render(); } }, sel); } catch (e) { console.error(e); X.toast('Não consegui abrir a mesa: ' + e.message); }
  };
  P.refresh = () => desk?.refresh();
  timeline.onDeskFail = () => X.toast('Este navegador não toca a mesa de mixagem ao vivo, mas ela vale no arquivo exportado.', 7000);

  // ------------------------------------------------------------------ metrônomo
  let recOn = null, sched = -1;
  const click = (at, strong) => {
    const ctx = engine.ctx, o = ctx.createOscillator(), g = ctx.createGain(), t = Math.max(ctx.currentTime, at), v = LS.get('metroVol', 0.5);
    o.frequency.value = strong ? 1760 : 1175; g.gain.setValueAtTime(v * (strong ? 0.9 : 0.55), t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.06);
  };
  setInterval(() => {
    const tl = timeline.playing && engine.ctx ? X.tl() : null; if (!tl || !(tl.metro || recOn?.click)) { sched = -1; return; }
    const now = engine.ctx.currentTime, pos = timeline.position(); if (pos === null) return;
    const cb = clickBeats(tl) * 60 / tl.bpm, per = Math.round(barBeats(tl) / clickBeats(tl)), end = timeline.T;
    const put = (at, k) => { if (at <= sched + 0.02 || at < now - 0.06) return; sched = at; click(at, ((k % per) + per) % per === 0); };
    for (let k = Math.ceil((pos - 0.05) / cb); k * cb < pos + 0.16; k++) { if (k * cb >= end - 0.005) break; put(now + k * cb - pos, k); }
    if ((timeline.range || timeline.loopFn?.()) && pos + 0.16 > end) { const a = timeline.range?.a || 0; for (let k = Math.ceil((a - 0.001) / cb); k * cb - a < pos + 0.16 - end; k++) put(now + (end - pos) + k * cb - a, k); }
  }, 40);

  // ------------------------------------------------------------------ andamento e compasso
  let taps = [];
  P.setBpm = (v, tl = tlS()) => {
    tl.bpm = clamp(Math.round((+v || 70) * 10) / 10, 40, 220);
    let n = 0; for (const c of tl.clips) if (c.kind === 'audio' && c.warp?.fit && c.warp.bpm) { P.setWarp(c, { r: tl.bpm / c.warp.bpm }); n++; }
    return n;
  };
  P.tempoMenu = (x, y) => {
    const tl = tlS(), out = h('b', { class: 'tapn' }, br(tl.bpm) + ' BPM');
    taps = [];
    const tap = () => { const t = performance.now(); if (taps.length && t - taps.at(-1) > 2000) taps = []; taps.push(t); if (taps.length > 8) taps.shift(); if (taps.length < 3) { out.textContent = 'continue…'; return; } const b = Math.round(60000 * (taps.length - 1) / (taps.at(-1) - taps[0])); P.setBpm(b); out.textContent = br(tl.bpm) + ' BPM'; X.save(); const i = document.querySelector('#tab-editor .bpmin'); if (i) i.value = tl.bpm; };
    X.popMenu(x, y, [{ node: () => h('div', { class: 'propop' },
      h('b', {}, 'Ritmo'),
      X.toggle('Metrônomo', !!tl.metro, (v) => { tl.metro = v; X.changed(); }),
      X.slider('Volume do metrônomo', LS.get('metroVol', 0.5), 0.05, 1, 0.05, (v) => LS.set('metroVol', v)),
      X.select('Compasso', SIGS.map((s) => ({ v: s, t: s + ({ '4/4': ' (o mais comum)', '3/4': ' (valsa)', '6/8': ' (balanço em três)', '2/4': ' (marcha, samba)' }[s] || '') })), sigOf(tl).join('/'), (v) => { tl.sig = v.split('/').map(Number); if (v === '4/4') delete tl.sig; X.changed(); }),
      X.select('Régua', [{ v: 'tempo', t: 'Minutos e segundos' }, { v: 'bar', t: 'Compassos' }], tl.ruler || 'tempo', (v) => { tl.ruler = v; X.changed(); }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn tapb', onpointerdown: (e) => { e.preventDefault(); tap(); }, onkeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(); } } }, 'Bater no ritmo'), out),
      h('p', { class: 'hint' }, 'Toque o botão no ritmo da música para achar o BPM.')) }], 'pmtempo');
  };

  // ------------------------------------------------------------------ régua: compassos, trecho A–B e marcadores
  P.rulerTicks = (tl, Z, width, ruler) => {
    if (tl.ruler !== 'bar') return false;
    const bs = barSec(tl), step = [1, 2, 4, 8, 16, 32, 64, 128].find((s) => s * bs * Z >= 46) || 256;
    for (let b = 0; b * bs * Z < width; b += step) ruler.append(h('span', { style: `left:${b * bs * Z}px` }, String(b + 1)));
    ruler.classList.remove('secs', 'tenths'); ruler.classList.add('bars'); ruler.style.setProperty('--bar', bs * step * Z / Math.min(4, step === 1 ? barBeats(tl) : 4) + 'px');
    return true;
  };
  const snapBar = (tl, t) => { if (tl.snap === false) return Math.max(0, t); const g = 60 / tl.bpm, s = Math.round(t / g) * g; return Math.max(0, Math.abs(s - t) * tl.zoom < 12 ? s : t); };
  P.regionOn = (tl) => !!(tl.region?.on && tl.region.b > tl.region.a + 0.05);
  P.range = (tl) => (P.regionOn(tl) ? { a: tl.region.a, b: tl.region.b } : null);
  P.toggleRegion = () => {
    const tl = tlS();
    if (P.regionOn(tl)) { tl.region.on = false; X.changed(); X.replaySoon(30); return; }
    const sel = X.selClips();
    if (sel.length) tl.region = { a: Math.min(...sel.map((c) => c.start)), b: Math.max(...sel.map(clipEnd)), on: true };
    else if (tl.region) tl.region.on = true;
    else { const bs = barSec(tl), a = Math.floor(X.playhead() / bs) * bs; tl.region = { a, b: a + bs * 4, on: true }; }
    X.changed(); X.toast('Repetindo só o trecho marcado. Puxe as pontas na régua para mudar.');
    if (timeline.playing) X.play(tl.region.a); else X.setPlayhead(tl.region.a);
  };
  P.addMark = (name = null) => {
    const tl = tlS(), t = snapBar(tl, timeline.playing ? timeline.position() ?? X.playhead() : X.playhead());
    const m = { id: newId(), t: Math.round(t * 1000) / 1000, name: name || 'Marca ' + ((tl.marks?.length || 0) + 1), color: MARK_COLORS[name] || '#ffd6a5' };
    (tl.marks ||= []).push(m); tl.marks.sort((a, b) => a.t - b.t); X.changed(); return m;
  };
  P.markMenu = (x, y) => X.popMenu(x, y, [{ node: () => h('div', { class: 'pmlbl' }, 'Marcar esta parte como') }, ...MARK_NAMES.map((n) => ({ i: '⚑', t: n, fn: () => P.addMark(n) })), { sep: 1 }, { i: '✎', t: 'Outro nome…', fn: () => X.askName('Nome do marcador', '', (v) => { if (v) P.addMark(v.slice(0, 24)); }) }], 'pmmark');
  /** Trecho e marcadores desenhados sobre a régua. */
  P.decorateRuler = (tl, Z, ruler, lanes) => {
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    const R = tl.region;
    if (R && R.b > R.a) {
      const box = h('div', { class: 'abreg' + (R.on ? ' on' : ''), title: 'Trecho em repetição: arraste para mover, puxe as pontas para mudar' }, h('i', { class: 'abh l' }), h('i', { class: 'abh r' }));
      const shade = R.on ? h('div', { class: 'abshade' }) : null; if (shade) lanes.append(shade);
      const place = () => { for (const el of [box, shade]) if (el) { el.style.left = R.a * Z + 'px'; el.style.width = Math.max(4, (R.b - R.a) * Z) + 'px'; } };
      place(); let d = null;
      box.addEventListener('pointerdown', (e) => { stop(e); box.setPointerCapture(e.pointerId); d = { x: e.clientX, a: R.a, b: R.b, m: e.target.classList.contains('l') ? 'l' : e.target.classList.contains('r') ? 'r' : 'm', moved: false }; });
      box.addEventListener('pointermove', (e) => { if (!d) return; e.stopPropagation(); const dt = (e.clientX - d.x) / Z; if (Math.abs(e.clientX - d.x) > 3) d.moved = true; if (d.m === 'l') R.a = Math.min(R.b - 0.1, snapBar(tl, d.a + dt)); else if (d.m === 'r') R.b = Math.max(R.a + 0.1, snapBar(tl, d.b + dt)); else { const a = snapBar(tl, d.a + dt); R.b = a + d.b - d.a; R.a = a; } place(); });
      const up = (e) => { if (!d) return; e.stopPropagation(); if (!d.moved && d.m === 'm') R.on = !R.on; d = null; X.changed(); X.replaySoon(30); };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      ruler.append(box);
    }
    for (const m of tl.marks || []) {
      const f = h('button', { type: 'button', class: 'tlmark', style: `left:${m.t * Z}px;--mc:${m.color}`, title: m.name + ' (toque para ir; botão direito para opções)' }, m.name);
      let d = null; const menu = (x, y) => X.popMenu(x, y, [{ node: () => h('div', { class: 'pmlbl' }, m.name) }, { i: '✎', t: 'Renomear', fn: () => X.askName('Nome do marcador', m.name, (v) => { if (v) { m.name = v.slice(0, 24); X.changed(); } }) },
        { i: '🔁', t: 'Repetir esta parte', fn: () => { const n = tl.marks.find((q) => q.t > m.t + 0.05); tl.region = { a: m.t, b: n ? n.t : Math.max(totalLen(tl), m.t + barSec(tl)), on: true }; X.changed(); if (timeline.playing) X.play(m.t); else X.setPlayhead(m.t); } }, { i: '🗑', t: 'Apagar marcador', danger: true, fn: () => { tl.marks = tl.marks.filter((q) => q !== m); X.changed(); } }]);
      f.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.button) return; f.setPointerCapture(e.pointerId); d = { x: e.clientX, t: m.t, moved: false, lp: setTimeout(() => { if (d && !d.moved) { d = null; menu(e.clientX, e.clientY); } }, 520) }; });
      f.addEventListener('pointermove', (e) => { if (!d) return; if (Math.abs(e.clientX - d.x) > 4) { d.moved = true; clearTimeout(d.lp); m.t = snapBar(tl, d.t + (e.clientX - d.x) / Z); f.style.left = m.t * Z + 'px'; } });
      f.addEventListener('pointerup', () => { if (!d) return; clearTimeout(d.lp); const mv = d.moved; d = null; if (mv) { tl.marks.sort((a, b) => a.t - b.t); X.changed(); } else if (timeline.playing) X.play(m.t); else X.setPlayhead(m.t); });
      f.addEventListener('pointercancel', () => { clearTimeout(d?.lp); d = null; });
      f.addEventListener('contextmenu', (e) => { stop(e); clearTimeout(d?.lp); d = null; menu(e.clientX, e.clientY); });
      ruler.append(f);
      lanes.append(h('i', { class: 'tlmarkl', style: `left:${m.t * Z}px;--mc:${m.color}` }));
    }
  };

  // ------------------------------------------------------------------ áudio: velocidade, tom, andamento
  /** Muda a velocidade/tom do áudio mantendo o mesmo pedaço da gravação dentro do bloco. */
  P.setWarp = (c, o) => {
    const w0 = c.warp || {}, w = { r: 1, st: 0, m: 'musica', ...w0, ...o }, k = (w0.r || 1) / w.r, trim = c.dur > 0;
    w.r = clamp(w.r, 0.25, 4); if (Math.abs(w.r - 1) < 0.0005) w.r = 1;
    const d = c.dur * k; c.warp = w; if (w.r === 1 && !w.st && !w.fit && !w.bpm) delete c.warp;
    if (c.off > 0) c.off *= k;
    if (trim) { delete c.dur; setClipDur(c, d); if (c.off > 0) c.dur = d; }
    c.fadeIn = Math.min(c.fadeIn, clipDur(c) / 2); c.fadeOut = Math.min(c.fadeOut, clipDur(c) / 2);
  };
  const analyse = async (c, sens, hint) => { const [l, r] = await decodeStored(c.ref); return engine.pool.run({ onsets: { sens, bpm: hint }, sr: SR, l: l.slice(), r: r.slice() }); };
  P.detectBpm = async (c) => { const tl = tlS(), [, b] = await analyse(c, 0.5, tl.bpm); if (!b[0]) throw new Error('não achei uma batida clara neste áudio'); return b[0]; };
  P.fitTempo = async (c) => {
    X.busy(true);
    try { const b = c.warp?.bpm || await P.detectBpm(c); P.setWarp(c, { bpm: b, fit: true, r: tlS().bpm / b }); X.changed(); X.replaySoon(150); X.toast(`O áudio estava em ${br(b)} BPM e agora acompanha o projeto (${br(tlS().bpm)} BPM).`, 5000); }
    catch (e) { X.toast('Não deu para encaixar: ' + e.message + '. Digite o BPM do áudio à mão.', 6000); }
    X.busy(false);
  };
  /** Corta o áudio em cada batida; grid > 0 também encosta cada pedaço na divisão da batida (quantizar). */
  P.sliceHits = async (c, { sens = 0.5, grid = 0 } = {}) => {
    X.busy(true);
    try {
      const tl = tlS(), r = c.warp?.r || 1, [on] = await analyse(c, sens, tl.bpm), o0 = c.off || 0, dur = clipDur(c), u = unitLen(c), cuts = [0];
      for (let k = 0; k * u < o0 + dur; k++) for (const t of on) { const x = t / r + k * u - o0; if (x > 0.03 && x < dur - 0.03 && x - cuts.at(-1) > 0.06) cuts.push(x); }
      if (cuts.length < 2) { X.toast('Não achei batidas para cortar neste bloco.'); return 0; }
      if (cuts.length > 400) { X.toast(`São ${cuts.length} cortes, demais para a linha do tempo. Apare o bloco ou abaixe a sensibilidade.`, 6000); return 0; }
      const g = grid * 60 / tl.bpm, out = cuts.map((a, i) => {
        const len = (cuts[i + 1] ?? dur) - a, q = JSON.parse(JSON.stringify(c)); q.id = newId(); q.off = (o0 + a) % u; q.reps = 1; q.dur = len;
        q.start = Math.round((g ? Math.round((c.start + a) / g) * g : c.start + a) * 1e4) / 1e4; q.fadeIn = i ? 0.002 : c.fadeIn; q.fadeOut = i === cuts.length - 1 ? c.fadeOut : 0.004; delete q.grp; return q; });
      if (g) for (let i = 0; i < out.length - 1; i++) { const m = out[i + 1].start - out[i].start; if (m > 0.02 && out[i].dur > m) out[i].dur = m; }
      tl.clips.splice(tl.clips.indexOf(c), 1, ...out); X.pick(out.map((q) => q.id)); X.changed(); X.toast(`Cortado em ${out.length} pedaços${g ? ', encaixados na batida' : ''}. Ctrl+Z desfaz.`); return out.length;
    } catch (e) { X.toast('Não consegui cortar: ' + e.message, 6000); return 0; } finally { X.busy(false); }
  };
  P.normalize = async (list) => {
    X.busy(true);
    try { for (const c of list) { const d = await timeline.data(c), a = Math.round((c.off || 0) * SR), u = d[0].length, n = Math.min(u, Math.round(clipDur(c) * SR)); let pk = 0; for (let i = 0; i < n; i++) { const j = (a + i) % u; pk = Math.max(pk, Math.abs(d[0][j]), Math.abs(d[1][j])); } if (pk > 1e-4) { const g = 0.891 / pk; c.vol = Math.min(1.5, Math.round(g * 1000) / 1000); if (g > 1.5) c.fx = { ...(c.fx || {}), gain: clamp((c.fx?.gain || 0) + Math.round(20 * Math.log10(g / 1.5) * 2) / 2, -12, 12) }; } }
      X.changed(); X.replaySoon(100); X.toast('Volume no ponto máximo sem estourar.'); } catch (e) { X.toast('Não consegui: ' + e.message); }
    X.busy(false);
  };
  /** Painel de ferramentas do bloco de áudio (aba Som). */
  P.audioTools = (c, ch) => {
    const tl = tlS(), w = { r: 1, st: 0, m: 'musica', ...(c.warp || {}) }, fx = c.fx || {}, slow = X.debounce(() => { X.save(); X.view(c); X.replaySoon(500); }, 160);
    const setFx = (k, v) => { c.fx = X.cleanFx({ ...(c.fx || {}), [k]: v }) || null; ch(); };
    const S = (P.ui ||= { sens: 0.5, grid: 0 });
    return [
      h('details', { class: 'fxgroup', open: true }, h('summary', {}, '⏩ Velocidade e tom' + (warpOn(c.warp) ? ' •' : '')),
        h('p', { class: 'hint' }, 'A velocidade não muda a altura das notas, e o tom não muda a duração.'),
        h('div', { class: 'grid2' },
          X.slider('Velocidade', w.r, 0.5, 2, 0.005, (v) => { P.setWarp(c, { r: Math.abs(v - 1) < 0.01 ? 1 : v, fit: false }); slow(); }, (v) => (Math.abs(v - 1) < 0.01 ? 'normal' : br(v * 100, 0) + '%')),
          X.slider('Tom', w.st, -12, 12, 0.5, (v) => { P.setWarp(c, { st: v }); slow(); }, (v) => (v ? (v > 0 ? '+' : '−') + br(Math.abs(v)) + (Math.abs(v) === 1 ? ' semitom' : ' semitons') : 'original')),
          X.select('Tipo de som', WARP_MODES, w.m, (v) => { P.setWarp(c, { m: v }); ch(); })),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => P.fitTempo(c) }, '🧲 Encaixar no andamento do projeto'),
          warpOn(c.warp) || w.bpm ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { P.setWarp(c, { r: 1, st: 0, fit: false, bpm: 0 }); X.changed(); X.replaySoon(100); } }, 'Voltar ao original') : null),
        h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'BPM deste áudio'), h('span', { class: 'row' }, h('input', { type: 'number', min: 30, max: 300, step: 0.1, value: w.bpm || '', placeholder: 'automático', onchange: (e) => { const b = +e.target.value; if (b >= 30 && b <= 300) { P.setWarp(c, { bpm: b, fit: true, r: tl.bpm / b }); X.changed(); X.replaySoon(100); } } }),
          w.bpm ? h('button', { type: 'button', class: 'btn small', title: 'O app contou a metade das batidas', onclick: () => { P.setWarp(c, { bpm: w.bpm * 2, fit: true, r: tl.bpm / (w.bpm * 2) }); X.changed(); X.replaySoon(100); } }, '×2') : null,
          w.bpm ? h('button', { type: 'button', class: 'btn small', title: 'O app contou o dobro das batidas', onclick: () => { P.setWarp(c, { bpm: w.bpm / 2, fit: true, r: tl.bpm / (w.bpm / 2) }); X.changed(); X.replaySoon(100); } }, '÷2') : null)),
        w.bpm ? X.toggle('Acompanhar quando o andamento do projeto mudar', !!w.fit, (v) => { P.setWarp(c, { fit: v, r: v ? tl.bpm / w.bpm : w.r }); X.changed(); }) : null),
      h('details', { class: 'fxgroup', open: !!P.ui.cut, ontoggle: (e) => { P.ui.cut = e.target.open; } }, h('summary', {}, '✂ Cortar nas batidas'),
        h('p', { class: 'hint' }, 'Acha cada batida ou nota do áudio e corta ali. Depois dá para trocar a ordem, apagar ou repetir pedaços.'),
        X.slider('Sensibilidade', S.sens, 0, 1, 0.05, (v) => { S.sens = v; }, (v) => (v < 0.34 ? 'só as fortes' : v > 0.66 ? 'todas' : 'média')),
        X.select('Encostar na grade', [{ v: 0, t: 'Não, deixar no lugar' }, { v: 1, t: 'Na batida' }, { v: 0.5, t: 'Na meia batida' }, { v: 0.25, t: 'No ¼ de batida' }], S.grid, (v) => { S.grid = +v; }),
        h('button', { type: 'button', class: 'btn', onclick: () => P.sliceHits(c, S) }, '✂ Cortar agora')),
      h('details', { class: 'fxgroup', open: fx.clean > 0 || !!P.ui.clean, ontoggle: (e) => { P.ui.clean = e.target.open; } }, h('summary', {}, '🧹 Limpar e nivelar' + (fx.clean > 0 ? ' •' : '')),
        X.slider('Tirar ruído de fundo', fx.clean || 0, 0, 1, 0.05, (v) => setFx('clean', v), (v) => (v ? Math.round(v * 100) + '%' : 'desligado')),
        h('p', { class: 'hint' }, 'Para chiado, ventilador e ruído constante de gravação. Com muito, a voz fica metálica: comece com 50%.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => P.normalize([c]) }, '📈 Volume no máximo sem estourar'), h('button', { type: 'button', class: 'btn', onclick: () => { setFx('reverse', !c.fx?.reverse); X.changed(); } }, c.fx?.reverse ? '⏩ Tocar na ordem normal' : '⏪ Tocar ao contrário')),
        X.slider('Ponto de início dentro do áudio', c.off || 0, 0, Math.max(0.1, unitLen(c) - 0.05), 0.01, (v) => { const d = clipDur(c); c.off = v; c.dur = d; slow(); }, (v) => br(v, 2) + ' s')),
    ];
  };
  /** Afinação automática da voz (dentro do grupo Voz). */
  P.tuneBox = (c, ch) => {
    const tl = tlS(), fx = c.fx || {}, set = (o) => { c.fx = X.cleanFx({ ...(c.fx || {}), ...o }) || null; ch(); };
    return h('div', { class: 'tunebox' }, h('b', {}, '🎯 Afinar a voz'),
      h('p', { class: 'hint' }, 'Puxa cada nota cantada para a nota certa. "Rapidez" no máximo dá o efeito robótico do trap e do pop.'),
      h('div', { class: 'grid2' },
        X.slider('Quanto afinar', fx.vTune || 0, 0, 1, 0.05, (v) => set(v && !(c.fx?.vTune > 0) ? { vTune: v, vKey: c.fx?.vKey ?? tl.key ?? 0 } : { vTune: v }), (v) => (v ? Math.round(v * 100) + '%' : 'desligado')),
        X.slider('Rapidez', fx.vSpeed ?? 0.5, 0, 1, 0.05, (v) => set({ vSpeed: v }), (v) => (v > 0.9 ? 'robótica' : v < 0.35 ? 'natural' : 'média')),
        X.select('Tom', X.KEYS.map((k, i) => ({ v: i, t: k })), fx.vKey ?? tl.key ?? 0, (v) => set({ vKey: +v })),
        X.select('Escala', Object.entries(TUNE_SCALES).map(([v, s]) => ({ v, t: s.t || s.name || v })), fx.vScale || 'major', (v) => set({ vScale: v }))));
  };

  // ------------------------------------------------------------------ juntar faixa num áudio, faixas separadas
  const soloTl = (tl, tr) => ({ ...tl, master: { vol: 1 }, loopAll: false, tracks: tl.tracks.map((t) => ({ ...t, solo: t.id === tr.id, mute: t.id === tr.id ? false : t.mute })) });
  const clipPeak = (mix) => { let pk = 0; for (const c of mix) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pk) pk = v; } return pk; };
  P.saveAudio = async (mix, name, source) => {
    const id = 'a' + Date.now() + newId().slice(-3), blob = makeWav([mix], SR, { bits: 24 });
    const it = { name: name.slice(0, 60), type: 'audio/wav', blob, duration: mix[0].length / SR, license: 'proprio', source, author: 'Eu', added: Date.now() };
    await X.db.set('audio', id, it); return [id, it];
  };
  P.bounce = async (tr) => {
    const tl = tlS(), clips = tl.clips.filter((c) => c.track === tr.id && !c.mute); if (!clips.length) { X.toast('Esta faixa não tem blocos com som.'); return; }
    X.busy(true); X.toast('Juntando a faixa num áudio só…', 60000);
    try {
      const a = Math.min(...clips.map((c) => c.start)), tail = tr.strip && (tr.strip.sendR || tr.strip.sendD) ? 4 : 0, b = Math.max(...clips.map(clipEnd)) + tail;
      const src = tail ? { ...soloTl(tl, tr), clips: [...tl.clips, { ...clips[0], id: newId(), start: b - 0.1, vol: 0, dur: 0.1, reps: 1 }] } : soloTl(tl, tr);
      const m = await timeline.mixdown(src, null, b), s = Math.round(a * SR), mix = [m[0].slice(s), m[1].slice(s)], pk = clipPeak(mix), g = pk > 0.98 ? 0.98 / pk : 1;
      if (g < 1) for (const c of mix) for (let i = 0; i < c.length; i++) c[i] *= g;
      const [id, it] = await P.saveAudio(mix, tr.name + ' (áudio)', 'Gerado no Brisa Lab Studio a partir da faixa "' + tr.name + '"');
      const nt = { id: newId(), name: (tr.name + ' áudio').slice(0, 24), vol: 1, mute: false, ...(tr.color ? { color: tr.color } : {}) }, c = newAudioClip(it, id, nt.id, a);
      c.vol = Math.min(1.5, 1 / g); c.fadeIn = 0; c.fadeOut = 0; tl.tracks.splice(tl.tracks.indexOf(tr) + 1, 0, nt); tl.clips.push(c); tr.mute = true; tr.solo = false;
      X.pick([c.id]); X.changed(); X.replaySoon(100); X.toast('Pronto. A faixa original continua aqui, silenciada.', 5000);
    } catch (e) { console.error(e); X.toast('Não consegui juntar: ' + e.message, 6000); }
    X.busy(false);
  };
  let zipping = false;
  P.stems = async (fmt) => {
    if (zipping) return; const tl = tlS(), T = totalLen(tl), list = tl.tracks.filter((t) => trackAudible(tl, t) && tl.clips.some((c) => c.track === t.id && !c.mute));
    if (!list.length) { X.toast('Não há faixas com som.'); return; }
    if (T * list.length > 4 * 3600 && fmt === 'wav') { X.toast('A música é muito longa para WAV separado. Use MP3.', 6000); return; }
    zipping = true; const files = [];
    try {
      const { exportAudio } = fmt === 'wav' ? {} : await import('./video/export.js');
      for (const [i, tr] of list.entries()) {
        X.toast(`Preparando faixa ${i + 1} de ${list.length}: ${tr.name}`, 120000);
        const mix = await timeline.mixdown(soloTl(tl, tr)), pk = clipPeak(mix); if (pk > 0.999) for (const c of mix) for (let k = 0; k < c.length; k++) c[k] *= 0.999 / pk;
        const res = fmt === 'wav' ? { blob: makeWav([mix], SR, { bits: 24 }), ext: 'wav' } : await exportAudio([mix], { sr: SR, fmt, title: tr.name, onProgress: () => {} });
        files.push({ name: `${String(i + 1).padStart(2, '0')} ${tr.name.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'faixa'}.${res.ext}`, blob: res.blob });
      }
      X.toast('Juntando os arquivos…', 60000); const z = await zipStore(files); X.download(z, X.projName() + '-faixas.zip'); X.toast(`${files.length} faixas baixadas em um arquivo ZIP. Todas começam no 0:00, prontas para abrir em outro programa.`, 7000); return z;
    } catch (e) { console.error(e); X.toast('Não consegui preparar as faixas: ' + e.message, 7000); } finally { zipping = false; }
  };
  P.stemsMenu = (x, y) => X.popMenu(x, y, [{ node: () => h('div', { class: 'pmlbl' }, 'Baixar cada faixa separada (ZIP)') }, { i: '🎵', t: 'MP3 320 kbps (leve)', fn: () => P.stems('mp3') }, { i: '💽', t: 'WAV sem perda (grande)', fn: () => P.stems('wav') }]);

  // ------------------------------------------------------------------ gravar por cima da música
  P.recording = () => !!recOn;
  P.recPanel = async () => {
    if (recOn) { P.recStop(); return; }
    const o = { count: LS.get('recCount', 1), metro: LS.get('recMetro', true), lat: LS.get('recLat', 0), dev: LS.get('recDev', '') };
    const devs = h('div', {}), body = h('div', { class: 'recbody' },
      h('p', { class: 'hint' }, 'Grava sua voz ou instrumento enquanto a música toca. Use fone de ouvido, para o microfone não pegar a música.'), devs,
      X.select('Contagem antes de começar', [{ v: 0, t: 'Sem contagem' }, { v: 1, t: '1 compasso' }, { v: 2, t: '2 compassos' }], o.count, (v) => { o.count = +v; LS.set('recCount', o.count); }),
      X.toggle('Metrônomo durante a gravação', o.metro, (v) => { o.metro = v; LS.set('recMetro', v); }),
      X.slider('Ajuste fino do atraso', o.lat, -200, 200, 1, (v) => { o.lat = v; LS.set('recLat', v); }, (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' ms'),
      h('p', { class: 'hint' }, P.regionOn(tlS()) ? 'O trecho em repetição está ligado: cada volta vira uma tentativa, em faixas separadas. A última fica ligada.' : 'A gravação começa no cursor. Se ela soar atrasada, aumente o ajuste; se soar adiantada, diminua.'));
    navigator.mediaDevices?.enumerateDevices?.().then((l) => { const m = l.filter((d) => d.kind === 'audioinput' && d.label); if (m.length > 1) devs.append(X.select('Microfone', [{ v: '', t: 'Padrão do aparelho' }, ...m.map((d) => ({ v: d.deviceId, t: d.label }))], o.dev, (v) => { o.dev = v; LS.set('recDev', v); })); }).catch(() => {});
    X.modal('Gravar por cima da música', body, [{ t: 'Cancelar' }, { t: '● Gravar', primary: true, fn: () => { P.recStart(o); } }]);
  };
  P.recStart = async (o) => {
    let stream; const tl = tlS();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(o.dev ? { deviceId: { ideal: o.dev } } : {}) } }); }
    catch (e) { X.toast('Não consegui usar o microfone: ' + e.message, 6000); return; }
    try {
      const ctx = engine.ensureCtx(); await ctx.resume(); if (!await timeline.loadDesk(ctx)) throw new Error('este navegador não grava assim. Use "Gravar" em Meus áudios');
      const from = P.regionOn(tl) ? tl.region.a : X.playhead(), pre = o.count * barSec(tl), src = ctx.createMediaStreamSource(stream), node = new AudioWorkletNode(ctx, 'brisa-rec', { numberOfInputs: 1, numberOfOutputs: 1 });
      const mute = ctx.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(ctx.destination);
      const R = recOn = { stream, node, src, mute, chunks: [], click: o.metro || o.count > 0, from, pre, o, pk: 0, range: P.range(tl), ctx };
      node.port.onmessage = (e) => { if (e.data.end) R.done?.(); else { R.chunks.push(e.data); for (let i = 0; i < e.data.l.length; i += 4) R.pk = Math.max(R.pk, Math.abs(e.data.l[i])); } };
      P.recBar();
      if (tl.clips.some((c) => !c.mute && clipEnd(c) > from)) { await X.play(from - pre, { rec: true }); R.t0 = timeline.t0; }
      else { // nada para tocar: só o metrônomo
        const cb = clickBeats(tl) * 60 / tl.bpm, per = Math.round(barBeats(tl) / clickBeats(tl)), s = ctx.currentTime + 0.1; R.t0 = s + pre - from; let k = 0;
        R.iv = setInterval(() => { while (s + k * cb < ctx.currentTime + 0.2) { if (k * cb < pre - 0.001 || o.metro) click(s + k * cb, k % per === 0); k++; } }, 50);
      }
      R.iv2 = setInterval(() => { if (!o.metro && R.click && ctx.currentTime - R.t0 >= from - 0.02) R.click = false; }, 30);
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); recOn = null; P.recBar(); X.toast('Não consegui gravar: ' + e.message, 7000); }
  };
  P.recStop = async () => {
    const R = recOn; if (!R || R.ending) return; R.ending = true; clearInterval(R.iv); clearInterval(R.iv2);
    await new Promise((ok) => { R.done = ok; R.node.port.postMessage(0); setTimeout(ok, 600); });
    for (const n of [R.src, R.node, R.mute]) try { n.disconnect(); } catch {}
    R.stream.getTracks().forEach((t) => t.stop()); X.stop(); recOn = null; P.recBar();
    const ctx = R.ctx, sr = ctx.sampleRate, inLat = R.stream.getAudioTracks()[0]?.getSettings?.().latency || 0.01;
    const lat = (ctx.outputLatency || ctx.baseLatency || 0.01) + inLat + R.o.lat / 1000;
    if (!R.chunks.length || !Number.isFinite(R.t0)) { X.toast('Nada foi gravado.'); return; }
    // junta os pedaços e corta a contagem: a amostra 0 é o ponto onde a gravação deveria começar
    const st = R.chunks[0].t, n = R.chunks.reduce((s, c) => s + c.l.length, 0), all = new Float32Array(n); let q = 0; for (const c of R.chunks) { all.set(c.l, q); q += c.l.length; }
    const cut = Math.round((R.t0 + R.from + lat - st) * sr); if (n - cut < sr * 0.2) { X.toast('A gravação parou antes da contagem terminar.'); return; }
    let pcm = all.subarray(Math.max(0, cut));
    if (sr !== SR) { const oc = new OfflineAudioContext(1, Math.ceil(pcm.length * SR / sr), SR), b = oc.createBuffer(1, pcm.length, sr); b.copyToChannel(pcm, 0); const s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(); pcm = (await oc.startRendering()).getChannelData(0); }
    X.busy(true);
    try {
      const tl = tlS(), L = R.range ? Math.round((R.range.b - R.range.a) * SR) : pcm.length, takes = []; for (let i = 0; i < pcm.length; i += L) if (pcm.length - i > SR * 0.3) takes.push(pcm.slice(i, i + L));
      const base = 'Gravação ' + (tl.tracks.filter((t) => /^Gravação/.test(t.name)).length + 1), sel = tl.tracks.find((t) => t.id === X.selTrack()); let last;
      for (const [i, t] of takes.entries()) {
        const name = base + (takes.length > 1 ? ' tentativa ' + (i + 1) : ''), [id, it] = await P.saveAudio([t, t], name, 'Gravado no Brisa Lab Studio'), end = R.from + t.length / SR;
        const free = takes.length === 1 && sel && !tl.clips.some((c) => c.track === sel.id && c.start < end && clipEnd(c) > R.from);
        const tr = free ? sel : { id: newId(), name: name.slice(0, 24), vol: 1, mute: i < takes.length - 1 }; if (!free) tl.tracks.push(tr);
        last = newAudioClip(it, id, tr.id, R.from); last.fadeIn = 0.01; last.fadeOut = 0.02; last.vol = 1; tl.clips.push(last);
      }
      X.pick([last.id]); X.setPlayhead(R.from); X.changed(); X.toast(takes.length > 1 ? `${takes.length} tentativas gravadas. A última está ligada; use M para comparar.` : 'Gravação colocada na linha do tempo.', 5000);
    } catch (e) { console.error(e); X.toast('Não consegui guardar a gravação: ' + e.message, 7000); }
    X.busy(false);
  };
  P.recBar = () => {
    document.querySelector('.recbar')?.remove(); if (!recOn) { X.updButtons?.(); return; }
    const t = h('b', {}, 'Contagem…'), m = h('i', {}), bar = h('div', { class: 'recbar', role: 'status' }, h('span', { class: 'recdot' }), t, h('span', { class: 'reclev' }, m), h('button', { type: 'button', class: 'btn small', onclick: P.recStop }, '■ Parar e guardar'));
    document.body.append(bar);
    const up = () => { if (!bar.isConnected || !recOn) return; const R = recOn, s = Number.isFinite(R.t0) ? R.ctx.currentTime - R.t0 - R.from : -1; t.textContent = s < 0 ? 'Contagem…' : 'Gravando ' + X.fmtTime(s); m.style.width = clamp((20 * Math.log10(R.pk + 1e-5) + 50) * 2, 0, 100) + '%'; m.classList.toggle('hot', R.pk > 0.98); R.pk *= 0.8; requestAnimationFrame(up); };
    up();
  };
  return P;
}
