// Brisa Lab Studio — mesa de mixagem (v2.1): cada faixa do Editor vira um canal com volume, lado, equalizador,
// compressor, noise gate, "abaixar quando outra faixa toca", reverb e eco; grupos de faixas; e o canal geral (master).
// O som é feito por audio/strip.js (igual ao vivo e no arquivo exportado). Aqui é só a tela.
import { biquadCoefs } from './audio/dsp.js';
import { EQ_DEF, STRIP_DEF, fullStrip, fullAux, stripTags } from './audio/strip.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hz = (f) => (f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 0 : 1).replace('.', ',') + ' kHz' : Math.round(f) + ' Hz');
const db = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',') + ' dB';
const gdb = (g) => (g <= 0.0005 ? '−∞' : (20 * Math.log10(g)).toFixed(1).replace('-', '−').replace('.', ','));
const pct = (v) => Math.round(v * 100) + '%';
const ms = (v) => (v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' s' : Math.round(v) + ' ms');
const side = (v) => (Math.abs(v) < 0.02 ? 'centro' : (v < 0 ? 'E ' : 'D ') + Math.round(Math.abs(v) * 100));
// curso do fader: mais fino perto do volume normal
const toPos = (g) => Math.sqrt(clamp(g, 0, 1.5) / 1.5), toGain = (p) => { const g = 1.5 * p * p; return Math.abs(g - 1) < 0.02 ? 1 : g; };
// frequência em escala musical (20 Hz a 20 kHz)
const F0 = 20, FN = 1000, fPos = (f) => Math.log(clamp(f, F0, F0 * FN) / F0) / Math.log(FN), fVal = (p) => F0 * Math.pow(FN, clamp(p, 0, 1));
const BANDS = [['Graves', '#ffb38a'], ['Médios graves', '#ffe08a'], ['Médios agudos', '#8fd3c7'], ['Agudos', '#b7a6ff']];
const BEATS = [{ v: 0.25, t: '¼ de batida' }, { v: 1 / 3, t: '⅓ de batida' }, { v: 0.5, t: '½ batida' }, { v: 0.75, t: '¾ de batida' }, { v: 1, t: '1 batida' }, { v: 1.5, t: '1½ batida' }, { v: 2, t: '2 batidas' }];
/** Pontos de partida por tipo de som: preenchem os controles, que continuam todos abertos para regular. */
export const STARTS = [
  { id: 'voz', t: '🎤 Voz', s: { hp: 90, eq: [{}, { g: -2.5, f: 300 }, { g: 2.5, f: 3200 }, { g: 2, f: 11000 }], comp: { on: true, thr: -22, ratio: 3, att: 6, rel: 120, mk: 4 }, deess: { on: true, f: 6500, amt: 0.5 }, sendR: 0.12 } },
  { id: 'bateria', t: '🥁 Bateria', s: { eq: [{ g: 2.5, f: 70 }, { g: -3, f: 380 }, { g: 1.5, f: 4000 }, { g: 1.5, f: 10000 }], comp: { on: true, thr: -16, ratio: 4, att: 20, rel: 90, mk: 3 }, sat: 0.12 } },
  { id: 'baixo', t: '🎸 Baixo', s: { hp: 32, eq: [{ g: 1.5, f: 80 }, { g: -2.5, f: 260 }, { g: 1.5, f: 900 }, {}], comp: { on: true, thr: -20, ratio: 4, att: 15, rel: 140, mk: 4 }, sat: 0.18, width: 0.3 } },
  { id: 'violao', t: '🪕 Violão e guitarra', s: { hp: 80, eq: [{}, { g: -2, f: 250 }, { g: 1.5, f: 3000 }, { g: 1.5, f: 9000 }], comp: { on: true, thr: -20, ratio: 2.5, att: 12, rel: 160, mk: 2 }, sendR: 0.12 } },
  { id: 'piano', t: '🎹 Piano e teclas', s: { hp: 45, eq: [{}, { g: -1.5, f: 320 }, { g: 1, f: 2600 }, { g: 1, f: 10000 }], comp: { on: true, thr: -18, ratio: 2, att: 20, rel: 200, mk: 1.5 }, sendR: 0.15 } },
  { id: 'fundo', t: '🌫 Fundo e cordas', s: { hp: 130, eq: [{}, { g: -2, f: 400 }, {}, { g: 1, f: 9000 }], width: 1.3, sendR: 0.25 } },
];
const STARTS_MASTER = [
  { id: 'leve', t: '🌙 Suave', s: { comp: { on: true, thr: -16, ratio: 1.6, att: 30, rel: 300, mk: 1 }, limit: true } },
  { id: 'cola', t: '🧲 Tudo junto', s: { eq: [{ g: 0.8, f: 90 }, { g: -0.8, f: 350 }, {}, { g: 1, f: 11000 }], comp: { on: true, thr: -18, ratio: 2, att: 25, rel: 180, mk: 2 }, sat: 0.06, limit: true } },
  { id: 'forte', t: '🔊 Alto e forte', s: { eq: [{ g: 1.2, f: 70 }, { g: -1, f: 320 }, { g: 0.8, f: 3500 }, { g: 1.5, f: 11000 }], comp: { on: true, thr: -20, ratio: 3, att: 12, rel: 120, mk: 5 }, sat: 0.15, limit: true } },
];

/** Resposta do equalizador (dB) numa frequência. */
function respDb(coefs, f, sr = 48000) {
  const w = 2 * Math.PI * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w); let d = 0;
  for (const [b0, b1, b2, a1, a2] of coefs) d += 10 * Math.log10(Math.max(1e-12, ((b0 + b1 * c1 + b2 * c2) ** 2 + (b1 * s1 + b2 * s2) ** 2) / ((1 + a1 * c1 + a2 * c2) ** 2 + (a1 * s1 + a2 * s2) ** 2)));
  return d;
}

/**
 * api: { h, seg, slider, select, toggle, tl(), timeline, save, commit(), replaySoon, play, stop, toast, popMenu, newId, trackColor, fmtTime, playhead(), onClose, askName }
 * sel: id da faixa que já abre escolhida.
 */
export function openMesa(api, sel = null) {
  const { h, seg, slider, select, toggle, timeline } = api;
  const S = { sel: sel || api.tl().tracks[0]?.id || 'master', tab: 'eq', band: 1, open: !!sel, meters: new Map(), peaks: new Map(), raf: 0 };
  const phone = () => innerWidth < 900;
  timeline.wantDesk = true;

  // ---------- quem é o canal
  const chan = (id = S.sel) => {
    const tl = api.tl();
    if (id === 'master') { const m = (tl.master ||= { vol: 1 }); return { id, kind: 'master', name: 'Geral', o: m, color: '#6ee7d2' }; }
    const t = tl.tracks.find((x) => x.id === id); if (t) return { id, kind: 'track', name: t.name, o: t, color: api.trackColor(tl, t) };
    const b = (tl.buses || []).find((x) => x.id === id); if (b) return { id, kind: 'bus', name: b.name, o: b, color: b.color || '#ffd6a5' };
    return null;
  };
  /** Muda uma parte do canal guardando só o que difere do padrão. */
  const put = (c, fn) => { const f = fullStrip(c.o.strip); fn(f); c.o.strip = slim(f, c.o.strip?.off); };
  function slim(f, off) {
    const o = {}; if (off) o.off = true;
    for (const [k, d] of Object.entries(STRIP_DEF)) {
      if (k === 'eq') { if (f.eq.some((b, i) => JSON.stringify(b) !== JSON.stringify(EQ_DEF[i]))) o.eq = f.eq; continue; }
      if (JSON.stringify(f[k]) !== JSON.stringify(d)) o[k] = f[k];
    }
    return Object.keys(o).length ? o : undefined;
  }
  let liveT;
  /** Som na hora; se a ligação entre os canais mudou, recomeça do mesmo ponto. */
  const ch = (redraw) => {
    api.save(); clearTimeout(liveT);
    liveT = setTimeout(() => { if (timeline.playing && !timeline.deskUpdate(api.tl())) api.replaySoon(60); }, 25);
    if (redraw === 'all') draw(); else if (redraw === 'det') drawDet(); else tagsOf(S.sel);
  };

  // ---------- estrutura
  const strips = h('div', { class: 'mstrips' }), det = h('div', { class: 'mdet' });
  const playB = h('button', { type: 'button', class: 'btn small primary mplay', onclick: () => (timeline.playing ? api.stop() : api.play()) }, '▶ Tocar');
  const time = h('span', { class: 'mtime' }, '');
  const cmp = h('button', { type: 'button', class: 'btn small', title: 'Ouvir sem nada da mesa, para comparar', onclick: () => { const tl = api.tl(); if (tl.deskOff) delete tl.deskOff; else tl.deskOff = true; api.save(); api.replaySoon(30); head(); } });
  const root = h('div', { class: 'modal mesa', role: 'dialog', 'aria-label': 'Mesa de mixagem' },
    h('div', { class: 'mesabox' },
      h('div', { class: 'mhead' }, h('h3', {}, 'Mesa de mixagem'), playB, time, h('span', { class: 'grow' }), cmp,
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Fechar a mesa', title: 'Fechar (Esc)', onclick: close }, '✕')),
      h('div', { class: 'mbody' }, strips, det)));
  const key = (e) => {
    if (document.querySelector('.popmenu') || [...document.querySelectorAll('.modal')].pop() !== root) return;
    if (e.key === 'Escape') { e.preventDefault(); if (phone() && S.open) { S.open = false; draw(); } else close(); return; }
    if (e.code === 'Space' && !/^(BUTTON|SELECT|SUMMARY)$/.test(e.target.tagName) && !(e.target.tagName === 'INPUT' && e.target.type === 'text')) { e.preventDefault(); playB.click(); }
  };
  document.addEventListener('keydown', key);
  function close() { cancelAnimationFrame(S.raf); document.removeEventListener('keydown', key); root.remove(); timeline.wantDesk = false; api.onClose?.(); }

  function head() {
    const off = !!api.tl().deskOff;
    cmp.textContent = off ? '◐ Ligar a mesa' : '◐ Ouvir sem a mesa'; cmp.classList.toggle('on', off); root.classList.toggle('deskoff', off);
  }

  // ---------- canais
  function fader(c, vert) {
    const lab = h('button', { type: 'button', class: 'mdb', title: 'Voltar ao volume normal (0 dB)', onclick: () => { c.o.vol = 1; ch('all'); } }, gdb(c.o.vol ?? 1));
    const inp = h('input', { type: 'range', class: vert ? 'mfader' : 'mfaderh', min: 0, max: 1, step: 0.002, value: toPos(c.o.vol ?? 1), 'aria-label': 'Volume de ' + c.name,
      oninput: (e) => { const g = toGain(+e.target.value); c.o.vol = Math.round(g * 1000) / 1000; lab.textContent = gdb(g); ch(); } });
    return [inp, lab];
  }
  function strip(c) {
    const tl = api.tl(), vert = !phone(), [inp, lab] = fader(c, vert);
    const cv = h('canvas', { class: 'mmeter', width: vert ? 10 : 200, height: vert ? 150 : 6 }); S.meters.set(c.id, cv);
    const mute = c.kind !== 'master' && h('button', { type: 'button', class: 'ms' + (c.o.mute ? ' on m' : ''), title: 'Silenciar', 'aria-label': 'Silenciar ' + c.name, 'aria-pressed': String(!!c.o.mute), onclick: (e) => { e.stopPropagation(); c.o.mute = !c.o.mute; ch('all'); } }, 'M');
    const solo = c.kind === 'track' && h('button', { type: 'button', class: 'ms' + (c.o.solo ? ' on s' : ''), title: 'Ouvir só esta', 'aria-label': 'Ouvir só ' + c.name, 'aria-pressed': String(!!c.o.solo), onclick: (e) => { e.stopPropagation(); c.o.solo = !c.o.solo; ch('all'); } }, 'S');
    const pan = c.kind !== 'master' && h('input', { type: 'range', class: 'mpan', min: -1, max: 1, step: 0.02, value: c.o.pan || 0, 'aria-label': 'Lado de ' + c.name, title: 'Lado: ' + side(c.o.pan || 0),
      oninput: (e) => { const v = +e.target.value; c.o.pan = Math.abs(v) < 0.04 ? 0 : v; e.target.title = 'Lado: ' + side(c.o.pan); ch(); }, ondblclick: (e) => { c.o.pan = 0; e.target.value = 0; ch(); } });
    const anySolo = tl.tracks.some((t) => t.solo), quiet = c.o.mute || (c.kind === 'track' && anySolo && !c.o.solo);
    const out = c.kind === 'track' ? (tl.buses || []).find((b) => b.id === c.o.strip?.out)?.name : null;
    const pick = () => { S.sel = c.id; S.open = true; draw(); };
    const nameB = h('button', { type: 'button', class: 'mname', title: 'Regular ' + c.name, onclick: pick }, c.name);
    const tags = h('div', { class: 'mtags', onclick: pick });
    const el = h('div', { class: `mstrip k-${c.kind}` + (S.sel === c.id ? ' sel' : '') + (quiet ? ' quiet' : ''), 'data-ch': c.id, style: `--tc:${c.color}` },
      vert ? [nameB, tags, h('div', { class: 'mpanbox' }, pan || h('span', { class: 'mtime' }, 'saída')), h('div', { class: 'mfbox' }, inp, cv), lab, h('div', { class: 'mbtns' }, mute, solo), h('small', { class: 'mout' }, c.kind === 'master' ? '' : out ? '→ ' + out : '→ Geral')]
        : [h('div', { class: 'mrow' }, nameB, lab, mute, solo, h('button', { type: 'button', class: 'ms mgo', 'aria-label': 'Regular ' + c.name, onclick: pick }, '›')), inp, cv, tags]);
    return el;
  }
  function tagsOf(id) {
    const el = strips.querySelector(`[data-ch="${id}"] .mtags`), c = chan(id); if (!el || !c) return;
    const t = stripTags(c.o.strip), f = fullStrip(c.o.strip); if (f.sendR > 0) t.push('Reverb'); if (f.sendD > 0) t.push('Eco');
    el.replaceChildren(...(t.length ? t.map((x) => h('i', {}, x)) : [h('i', { class: 'none' }, c.o.strip?.off ? 'desligado' : 'sem efeito')]));
  }

  function draw() {
    const tl = api.tl(); if (!chan()) S.sel = tl.tracks[0]?.id || 'master';
    head(); S.meters.clear();
    const x = strips.scrollLeft, y = strips.scrollTop;
    const mk = (id) => strip(chan(id));
    strips.replaceChildren(...tl.tracks.map((t) => mk(t.id)), ...(tl.buses || []).map((b) => mk(b.id)),
      h('button', { type: 'button', class: 'mstrip madd', title: 'Juntar várias faixas num volume e efeito só (ex.: toda a bateria)', onclick: addBus }, h('b', {}, '＋'), h('span', {}, 'Grupo')),
      mk('master'));
    for (const id of S.meters.keys()) tagsOf(id);
    strips.scrollLeft = x; strips.scrollTop = y;
    root.classList.toggle('detopen', S.open);
    drawDet();
  }
  function addBus() {
    const tl = api.tl(), n = (tl.buses ||= []).length + 1, b = { id: 'g' + api.newId(), name: 'Grupo ' + n, vol: 1, pan: 0, color: ['#ffd6a5', '#a0c4ff', '#c3e88d', '#ff8fa3'][(n - 1) % 4] };
    tl.buses.push(b); S.sel = b.id; S.open = true; S.tab = 'rota'; ch('all'); api.toast('Grupo criado. Escolha quais faixas passam por ele.');
  }

  // ---------- painel do canal
  function drawDet() {
    const c = chan(); if (!c) return;
    const y = det.scrollTop, on = !c.o.strip?.off, tabs = [{ v: 'eq', t: 'Equalizar' }, { v: 'din', t: 'Dinâmica' }, { v: 'cor', t: c.kind === 'master' ? 'Cor' : 'Cor e espaço' }, c.kind === 'master' ? { v: 'aux', t: 'Reverb e eco' } : { v: 'rota', t: c.kind === 'bus' ? 'Faixas' : 'Destino' }];
    if (!tabs.some((t) => t.v === S.tab)) S.tab = 'eq';
    det.style.setProperty('--tc', c.color);
    const starts = c.kind === 'master' ? STARTS_MASTER : STARTS;
    det.replaceChildren(
      h('div', { class: 'mdhead' }, h('button', { type: 'button', class: 'icon-btn mback', 'aria-label': 'Voltar aos canais', onclick: () => { S.open = false; draw(); } }, '‹'),
        h('i', { class: 'dot' }), h('b', {}, c.name), h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'btn small', title: 'Preenche os controles com um bom começo para esse tipo de som. Depois é só regular.', onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); api.popMenu(r.left, r.bottom + 4, [
          { node: () => h('div', { class: 'pmlbl' }, 'Ponto de partida') }, ...starts.map((p) => ({ i: '', t: p.t, fn: () => { start(c, p); } })), { sep: 1 }, { i: '↺', t: 'Zerar este canal', fn: () => { const { out, duck } = fullStrip(c.o.strip); delete c.o.strip; if (out || duck.src) put(c, (f) => { f.out = out; f.duck = duck; }); ch('all'); } },
          { i: '⧉', t: 'Copiar para outro canal…', fn: () => copyTo(c, r) }]); } }, 'Começar de…'),
        toggle('Ligado', on, (v) => { if (v) { delete c.o.strip?.off; if (c.o.strip && !Object.keys(c.o.strip).length) delete c.o.strip; } else c.o.strip = { ...(c.o.strip || {}), off: true }; ch('all'); })),
      phone() ? h('div', { class: 'mphf' }, ...(() => { const [inp, lab] = fader(c, false); return [h('span', { class: 'lbl' }, 'Volume'), inp, lab]; })()) : '',
      seg(tabs, S.tab, (v) => { S.tab = v; drawDet(); }, { label: 'Partes do canal' }),
      h('div', { class: 'mdbody' + (on ? '' : ' off') }, ...({ eq: eqTab, din: dinTab, cor: corTab, rota: rotaTab, aux: auxTab }[S.tab])(c)));
    det.scrollTop = y;
  }
  function start(c, p) {
    put(c, (f) => { const s = p.s, { out, duck } = f; Object.assign(f, fullStrip(s)); f.out = out; f.duck = duck; });
    ch('all'); api.toast('Canal preparado: ' + p.t.replace(/^\S+\s/, '') + '. Regule como quiser.');
  }
  function copyTo(c, r) {
    const tl = api.tl(), list = [...tl.tracks, ...(tl.buses || [])].filter((t) => t !== c.o);
    api.popMenu(r.left, r.bottom + 4, [{ node: () => h('div', { class: 'pmlbl' }, 'Copiar as regulagens para') }, ...list.map((t) => ({ i: '', t: t.name, fn: () => {
      const keep = fullStrip(t.strip), s = JSON.parse(JSON.stringify(fullStrip(c.o.strip))); s.out = keep.out; s.duck = keep.duck; t.strip = slim(s); ch('all'); api.toast('Copiado para ' + t.name); } }))]);
  }
  const sl = (c, label, get, set, a, b, st, fmt) => slider(label, get(fullStrip(c.o.strip)), a, b, st, (v) => { put(c, (f) => set(f, v)); ch(); S.eqDraw?.(); }, fmt);

  // equalizador: curva com 4 pontos que se arrastam + números
  function eqTab(c) {
    const cv = h('canvas', { class: 'meq', 'aria-label': 'Curva do equalizador: arraste os pontos' }), H = 190, R = 18; let W = 400;
    const X = (f) => fPos(f) * W, Y = (g) => H / 2 - g / R * (H / 2 - 8);
    const coefs = () => { const f = fullStrip(c.o.strip), o = f.eq.filter((b) => b.g).map((b) => biquadCoefs(b.t, b.f, b.q, 48000, b.g)); if (f.hp > 0) o.push(biquadCoefs('hp', f.hp, 0.707, 48000)); if (f.lp > 0) o.push(biquadCoefs('lp', f.lp, 0.707, 48000)); return o; };
    S.eqDraw = () => {
      const g = cv.getContext('2d'), k = devicePixelRatio || 1; W = cv.clientWidth || 400;
      if (cv.width !== Math.round(W * k)) { cv.width = W * k; cv.height = H * k; }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      g.font = '10px system-ui'; g.textAlign = 'center';
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X(f), 0, 1, H); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText(f >= 1000 ? f / 1000 + 'k' : f, X(f), H - 4); }
      for (const d of [-12, 0, 12]) { g.fillStyle = d ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.16)'; g.fillRect(0, Y(d), W, 1); }
      // som tocando agora, atrás da curva
      const an = timeline.playing && timeline.meters?.get(c.id);
      if (an) {
        if (an.fftSize < 4096) an.fftSize = 4096;
        const b = (S.fb = S.fb?.length === an.frequencyBinCount ? S.fb : new Float32Array(an.frequencyBinCount)); an.getFloatFrequencyData(b);
        g.beginPath(); g.moveTo(0, H); const df = an.context.sampleRate / an.fftSize;
        for (let x = 0; x <= W; x += 3) { const a = Math.max(1, Math.floor(fVal(x / W) / df)), z = Math.max(a + 1, Math.ceil(fVal((x + 3) / W) / df)); let m = -140; for (let i = a; i < z && i < b.length; i++) m = Math.max(m, b[i]); m += 3.5 * Math.log2(fVal(x / W) / 1000); g.lineTo(x, H - clamp((m + 95) / 80, 0, 1) * H); }
        g.lineTo(W, H); g.fillStyle = 'rgba(127,184,255,.16)'; g.fill();
      }
      const cf = coefs(); g.beginPath();
      for (let x = 0; x <= W; x += 2) { const y = Y(clamp(respDb(cf, fVal(x / W)), -30, 30)); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = c.color; g.lineWidth = 2.2; g.stroke(); g.lineTo(W, Y(0)); g.lineTo(0, Y(0)); g.globalAlpha = 0.13; g.fillStyle = c.color; g.fill(); g.globalAlpha = 1;
      fullStrip(c.o.strip).eq.forEach((b, i) => { g.beginPath(); g.arc(X(b.f), Y(b.g), i === S.band ? 10 : 8, 0, 7); g.fillStyle = BANDS[i][1]; g.globalAlpha = b.g || i === S.band ? 1 : 0.55; g.fill(); g.globalAlpha = 1; if (i === S.band) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } g.fillStyle = '#0a0f1e'; g.font = '700 10px system-ui'; g.fillText(i + 1, X(b.f), Y(b.g) + 3.5); });
    };
    let drag = false;
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { const [x, y] = at(e); let best = 0, bd = 1e9; fullStrip(c.o.strip).eq.forEach((b, i) => { const d = Math.hypot(X(b.f) - x, Y(b.g) - y); if (d < bd) { bd = d; best = i; } }); if (bd > 34) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = true; S.band = best; S.eqDraw(); ctl(); });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = at(e), g = clamp((H / 2 - y) / (H / 2 - 8) * R, -R, R); put(c, (f) => { const b = f.eq[S.band]; b.f = Math.round(fVal(x / W)); b.g = Math.abs(g) < 0.4 ? 0 : Math.round(g * 10) / 10; }); S.eqDraw(); ctl(); ch(); });
    const up = () => { drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', () => { put(c, (f) => { f.eq[S.band].g = 0; }); S.eqDraw(); ctl(); ch(); });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); put(c, (f) => { const b = f.eq[S.band]; b.q = clamp(Math.round(b.q * Math.exp(-e.deltaY * 0.0015) * 100) / 100, 0.2, 12); }); S.eqDraw(); ctl(); ch(); }, { passive: false });
    const box = h('div', { class: 'mctl' });
    const ctl = () => {
      const i = S.band, b = fullStrip(c.o.strip).eq[i], set = (k) => (v) => { put(c, (f) => { f.eq[i][k] = k === 'f' ? Math.round(fVal(v)) : v; }); S.eqDraw(); ch(); };
      box.replaceChildren(
        h('div', { class: 'mbands', role: 'radiogroup', 'aria-label': 'Ponto do equalizador' }, BANDS.map(([t, col], k) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === i), class: 'mband' + (k === i ? ' on' : ''), style: `--bc:${col}`, onclick: () => { S.band = k; S.eqDraw(); ctl(); } }, h('b', {}, String(k + 1)), t))),
        slider('Mais ou menos', b.g, -R, R, 0.1, set('g'), db), slider('Frequência', fPos(b.f), 0, 1, 0.002, set('f'), (p) => hz(fVal(p))),
        slider('Largura do ajuste', -Math.log2(b.q), -3.5, 2.3, 0.05, (v) => set('q')(Math.round(Math.pow(2, -v) * 100) / 100), (v) => (v > 0.8 ? 'larga' : v < -1.5 ? 'bem estreita' : v < -0.4 ? 'estreita' : 'média')),
        select('Formato', [{ v: 'peak', t: 'Só em volta do ponto' }, { v: 'ls', t: 'Tudo abaixo do ponto' }, { v: 'hs', t: 'Tudo acima do ponto' }], b.t, set('t')));
    };
    ctl(); requestAnimationFrame(() => S.eqDraw?.());
    const cut = (label, k, top) => slider(label, (() => { const v = fullStrip(c.o.strip)[k]; return v > 0 ? fPos(v) : top ? 1 : 0; })(), 0, 1, 0.002, (p) => { const off = top ? p > 0.995 : p < 0.005; put(c, (f) => { f[k] = off ? 0 : Math.round(fVal(p)); }); S.eqDraw(); ch(); }, (p) => ((top ? p > 0.995 : p < 0.005) ? 'desligado' : hz(fVal(p))));
    return [cv, h('p', { class: 'hint' }, 'Arraste os pontos: para cima aumenta, para baixo diminui. O azul ao fundo é o som tocando.'), box,
      h('div', { class: 'msub' }, 'Cortes'), cut('Tirar graves abaixo de', 'hp', false), cut('Tirar agudos acima de', 'lp', true)];
  }

  // compressor, gate, de-esser, abaixar quando toca
  function block(c, title, on, onT, hint, kids, k) {
    return h('div', { class: 'mblock' + (on ? ' on' : '') }, h('div', { class: 'row' }, toggle(title, on, onT), k ? h('span', { class: 'mred', 'data-red': k }) : null), h('p', { class: 'hint' }, hint), on ? h('div', { class: 'mctl' }, ...kids) : null);
  }
  function dinTab(c) {
    S.eqDraw = null;
    const f = fullStrip(c.o.strip), tl = api.tl(), set = (k) => (v) => { put(c, (q) => { q[k].on = v; }); ch('det'); tagsOf(c.id); };
    const out = [
      block(c, 'Compressor', f.comp.on, set('comp'), 'Segura as partes altas e levanta as baixas: o som fica firme e presente.', [
        sl(c, 'Segurar a partir de', (q) => q.comp.thr, (q, v) => { q.comp.thr = v; }, -50, 0, 0.5, db), sl(c, 'Força', (q) => q.comp.ratio, (q, v) => { q.comp.ratio = v; }, 1, 20, 0.1, (v) => v.toFixed(1).replace('.', ',') + ' : 1'),
        sl(c, 'Tempo para agir', (q) => q.comp.att, (q, v) => { q.comp.att = v; }, 0.1, 100, 0.1, ms), sl(c, 'Tempo para soltar', (q) => q.comp.rel, (q, v) => { q.comp.rel = v; }, 20, 1000, 5, ms),
        sl(c, 'Volume depois', (q) => q.comp.mk, (q, v) => { q.comp.mk = v; }, 0, 24, 0.1, db), sl(c, 'Suavidade da entrada', (q) => q.comp.knee, (q, v) => { q.comp.knee = v; }, 0, 24, 0.5, db),
        sl(c, 'Misturar com o som original', (q) => 1 - q.comp.mix, (q, v) => { q.comp.mix = 1 - v; }, 0, 1, 0.01, pct)], 'comp')];
    if (c.kind === 'track') {
      const src = tl.tracks.filter((t) => t.id !== c.id);
      out.push(block(c, 'Abaixar quando outra faixa toca', !!f.duck.src, (v) => { const kick = src.find((t) => /bater|kick|bumbo|drum|beat|ritmo/i.test(t.name) || tl.clips.some((x) => x.track === t.id && x.inst?.inst === 'kit')) || src[0]; if (v && !kick) { api.toast('Crie outra faixa para comandar.'); drawDet(); return; } put(c, (q) => { q.duck.src = v ? kick.id : null; }); ch('det'); },
        'A cada batida do bumbo o som abre espaço e volta. É o "pulsar" da música eletrônica; também abaixa a música quando a voz fala.', [
          select('Quem comanda', src.map((t) => ({ v: t.id, t: t.name })), f.duck.src, (v) => { put(c, (q) => { q.duck.src = v; }); ch('det'); }),
          sl(c, 'Quanto abaixa', (q) => q.duck.amt, (q, v) => { q.duck.amt = v; }, 0, 1, 0.01, pct), sl(c, 'Tempo para abaixar', (q) => q.duck.att, (q, v) => { q.duck.att = v; }, 0.5, 60, 0.5, ms), sl(c, 'Tempo para voltar', (q) => q.duck.rel, (q, v) => { q.duck.rel = v; }, 30, 1000, 5, ms)], 'duck'));
    }
    if (c.kind !== 'master') out.push(
      block(c, 'Cortar o ruído nos silêncios (gate)', f.gate.on, set('gate'), 'Fecha o som quando fica mais baixo que o limite: some o chiado entre as frases.', [sl(c, 'Fechar abaixo de', (q) => q.gate.thr, (q, v) => { q.gate.thr = v; }, -80, -10, 0.5, db), sl(c, 'Tempo para fechar', (q) => q.gate.rel, (q, v) => { q.gate.rel = v; }, 10, 1000, 5, ms)]),
      block(c, 'Suavizar o "sss" da voz (de-esser)', f.deess.on, set('deess'), 'Abaixa só o "s" e o "ch" quando ficam agudos demais.', [sl(c, 'Força', (q) => q.deess.amt, (q, v) => { q.deess.amt = v; }, 0, 1, 0.01, pct), sl(c, 'A partir de', (q) => q.deess.f, (q, v) => { q.deess.f = v; }, 3000, 11000, 100, hz)]));
    else out.push(block(c, 'Limitador', f.limit, (v) => { put(c, (q) => { q.limit = v; }); ch('det'); }, 'Impede que o som passe do máximo e estoure, sem abaixar o resto.', []));
    return out;
  }
  function corTab(c) {
    S.eqDraw = null; const m = c.kind === 'master';
    return [h('div', { class: 'mctl' },
      sl(c, 'Volume de entrada', (q) => q.gain, (q, v) => { q.gain = Math.abs(v) < 0.2 ? 0 : v; }, -24, 24, 0.1, db),
      sl(c, 'Calor (saturação)', (q) => q.sat, (q, v) => { q.sat = v; }, 0, 1, 0.01, pct),
      sl(c, 'Abertura estéreo', (q) => q.width, (q, v) => { q.width = Math.abs(v - 1) < 0.03 ? 1 : v; }, 0, 2, 0.01, (v) => (v < 0.02 ? 'mono' : Math.abs(v - 1) < 0.03 ? 'normal' : pct(v))),
      m ? null : sl(c, 'Mandar para o reverb', (q) => q.sendR, (q, v) => { q.sendR = v; }, 0, 1, 0.01, pct),
      m ? null : sl(c, 'Mandar para o eco', (q) => q.sendD, (q, v) => { q.sendD = v; }, 0, 1, 0.01, pct),
      toggle('Inverter a fase', fullStrip(c.o.strip).inv, (v) => { put(c, (q) => { q.inv = v; }); ch(); })),
    m ? h('p', { class: 'hint' }, 'O reverb e o eco da mesa são regulados na aba ao lado.') : h('p', { class: 'hint' }, 'O reverb e o eco são um só para a música toda, então os sons parecem estar na mesma sala. ', h('button', { type: 'button', class: 'linkbtn', onclick: () => { S.sel = 'master'; S.tab = 'aux'; draw(); } }, 'Regular o reverb e o eco'))];
  }
  function rotaTab(c) {
    S.eqDraw = null; const tl = api.tl();
    if (c.kind === 'bus') return [
      h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, 'Nome'), h('input', { type: 'text', value: c.o.name, maxlength: 20, onchange: (e) => { c.o.name = e.target.value.trim() || c.o.name; ch('all'); } })),
      h('div', { class: 'msub' }, 'Faixas que passam por este grupo'),
      h('div', { class: 'mlist' }, tl.tracks.map((t) => toggle(t.name, t.strip?.out === c.id, (v) => { const q = fullStrip(t.strip); q.out = v ? c.id : null; t.strip = slim(q, t.strip?.off); ch('all'); }))),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => { for (const t of tl.tracks) if (t.strip?.out === c.id) { const q = fullStrip(t.strip); q.out = null; t.strip = slim(q, t.strip.off); } tl.buses = tl.buses.filter((b) => b !== c.o); S.sel = 'master'; S.open = false; ch('all'); api.toast('Grupo desfeito. As faixas voltaram para o Geral.'); } }, 'Desfazer este grupo')];
    return [select('O som desta faixa vai para', [{ v: '', t: 'Geral (direto)' }, ...(tl.buses || []).map((b) => ({ v: b.id, t: b.name }))], c.o.strip?.out || '', (v) => { put(c, (q) => { q.out = v || null; }); ch('all'); }),
      h('p', { class: 'hint' }, 'Um grupo junta faixas (por exemplo, toda a bateria) para regular volume, equalizador e compressor de uma vez.'),
      h('button', { type: 'button', class: 'btn', onclick: () => { addBus(); const b = api.tl().buses.at(-1); put(c, (q) => { q.out = b.id; }); ch('all'); } }, '＋ Criar um grupo com esta faixa')];
  }
  function auxTab() {
    S.eqDraw = null; const tl = api.tl(), a = fullAux(tl.aux);
    const s = (g, k, label, x, y, st, fmt) => slider(label, a[g][k], x, y, st, (v) => { tl.aux = { ...(tl.aux || {}), [g]: { ...(tl.aux?.[g] || {}), [k]: v } }; ch(); }, fmt);
    const used = (k) => [...tl.tracks, ...(tl.buses || [])].filter((t) => t.strip?.[k] > 0).map((t) => t.name);
    const who = (k) => { const u = used(k); return u.length ? 'Usado por: ' + u.join(', ') : 'Nenhuma faixa manda som para cá ainda. Abra uma faixa, aba "Cor e espaço".'; };
    return [h('div', { class: 'msub' }, 'Reverb (sala)'), h('p', { class: 'hint' }, who('sendR')),
      h('div', { class: 'mctl' }, s('rev', 'size', 'Tamanho da sala', 0, 1, 0.01, pct), s('rev', 'damp', 'Abafar os agudos', 0, 1, 0.01, pct), s('rev', 'pre', 'Atraso antes do reverb', 0, 200, 1, ms), s('rev', 'lo', 'Tirar graves abaixo de', 20, 800, 5, hz), s('rev', 'vol', 'Volume do reverb', 0, 2, 0.01, pct)),
      h('div', { class: 'msub' }, 'Eco'), h('p', { class: 'hint' }, who('sendD')),
      h('div', { class: 'mctl' }, select('Repete a cada', BEATS, BEATS.reduce((p, b) => (Math.abs(b.v - a.dly.beats) < Math.abs(p.v - a.dly.beats) ? b : p)).v, (v) => { tl.aux = { ...(tl.aux || {}), dly: { ...(tl.aux?.dly || {}), beats: +v } }; ch(); }),
        s('dly', 'fb', 'Quantas repetições', 0, 0.92, 0.01, pct), s('dly', 'tone', 'Brilho das repetições', 400, 16000, 100, hz), s('dly', 'vol', 'Volume do eco', 0, 2, 0.01, pct),
        toggle('Lado a lado (esquerda e direita)', a.dly.ping, (v) => { tl.aux = { ...(tl.aux || {}), dly: { ...(tl.aux?.dly || {}), ping: v } }; ch(); }))];
  }

  // ---------- medidores (uns 30 por segundo)
  let last = 0;
  function tick(now) {
    S.raf = requestAnimationFrame(tick); if (now - last < 30) return; last = now;
    const pl = timeline.playing; playB.textContent = pl ? '⏸ Pausar' : '▶ Tocar';
    const L = pl && timeline.lufsNow > -70 && timeline.desk ? ` · ${timeline.lufsNow.toFixed(1).replace('-', '−').replace('.', ',')} LUFS` : '';
    time.textContent = api.fmtTime(pl ? timeline.position() ?? 0 : api.playhead()) + L; time.title = L ? 'Volume percebido nos últimos 3 segundos (YouTube usa −14 LUFS)' : '';
    for (const [id, cv] of S.meters) {
      const v = timeline.level(id), g = cv.getContext('2d'), w = cv.width, hh = cv.height, vert = hh > w;
      const y = (x) => clamp((20 * Math.log10(x + 1e-6) + 54) / 60, 0, 1);
      let pk = S.peaks.get(id) || { v: 0, t: 0 }; if (v.pk >= pk.v) pk = { v: v.pk, t: now }; else if (now - pk.t > 900) pk.v *= 0.93; S.peaks.set(id, pk);
      g.clearRect(0, 0, w, hh); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, w, hh);
      const n = y(v.pk), gr = vert ? g.createLinearGradient(0, hh, 0, 0) : g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#5fd6c2'); gr.addColorStop(0.7, '#9be38f'); gr.addColorStop(0.86, '#ffe08a'); gr.addColorStop(1, '#ff7d8f'); g.fillStyle = gr;
      if (vert) g.fillRect(0, hh * (1 - n), w, hh * n); else g.fillRect(0, 0, w * n, hh);
      const p = y(pk.v); if (p > 0.02) { g.fillStyle = pk.v > 0.999 ? '#ff4d67' : '#fff'; if (vert) g.fillRect(0, hh * (1 - p), w, 2); else g.fillRect(w * p - 2, 0, 2, hh); }
    }
    if (S.eqDraw && pl && S.tab === 'eq') S.eqDraw();
    const r = det.querySelector('[data-red="comp"]'), k = det.querySelector('[data-red="duck"]');
    if (r || k) { const v = timeline.level(S.sel); if (r) r.textContent = v.red > 0.1 ? 'segurando ' + v.red.toFixed(1).replace('.', ',') + ' dB' : ''; if (k) k.textContent = v.duck < 0.97 ? 'abaixou ' + Math.round((1 - v.duck) * 100) + '%' : ''; }
  }
  let wasPhone = phone();
  const onSize = () => { if (!root.isConnected) { removeEventListener('resize', onSize); return; } if (phone() !== wasPhone) { wasPhone = phone(); draw(); } else S.eqDraw?.(); };
  addEventListener('resize', onSize);
  document.body.append(root); draw(); S.raf = requestAnimationFrame(tick);
  if (timeline.playing && !timeline.desk) api.replaySoon(50);
  return { close, refresh: draw, el: root, S };
}
