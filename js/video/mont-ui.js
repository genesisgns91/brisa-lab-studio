// Brisa Lab Studio — v2.0: tela da montagem por cenas (edição de vídeo completa).
// Recebe do app.js as peças de interface que já existem (deslizadores, grades, toque e arraste da linha do
// tempo) e só acrescenta o que é da montagem. As contas ficam em montagem.js e o som em mont-som.js.
import { MIN, r3, uid, total, spans, at, maxDur, splitClip, trim, setSpeed, freezeAt, follow, snapCuts, probe } from './montagem.js';
import { peaks, PPS, loudParts, findCuts, findBeats, thumb } from './mont-analise.js';
import { animated, setPoint, dropPoint, EASES } from './anima.js';
import { TEMPLATES } from './mont-modelos.js';

const LOOK = ['darken', 'blur', 'tint', 'tintAmt', 'vignette', 'grain'];
const SCENE_AK = [
  ['scale', 'Zoom da cena', 0.05, 5, 0.01, 'pct'], ['posX', 'Mover na horizontal', -1, 1, 0.01, 'sig'], ['posY', 'Mover na vertical', -1, 1, 0.01, 'sig'],
  ['bright', 'Brilho', 0.1, 2, 0.01, 'pct'], ['contrast', 'Contraste', 0.3, 2, 0.01, 'pct'], ['sat', 'Saturação (cor viva)', 0, 2, 0.01, 'pct'], ['hue', 'Matiz', -180, 180, 1, 'deg'], ['blur', 'Desfoque', 0, 1, 0.01, 'pct'],
];
const FMT = { pct: (v) => Math.round(v * 100) + '%', sig: (v) => (v > 0 ? '+' : '') + Math.round(v * 100) + '%', deg: (v) => Math.round(v) + '°', s: (v) => v.toFixed(1).replace('.', ',') + ' s', x: (v) => v.toFixed(2).replace('.', ',') + '×' };

export function createMontUI(A) {
  const { h, slider, select, toggle, color, card, toast, toastAct, modal, fmtTime, db, vid } = A;
  const bg = () => A.state.scene.bg, clips = () => bg().clips, mont = () => bg().mont;
  const now = () => A.previewTime();
  const btn = (t, fn, cls = '', x = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn, ...x }, t);
  const hint = (t) => h('p', { class: 'hint' }, t);
  const fold = (title, open, ...kids) => h('details', { class: 'pgroup pdet', open: open || null }, h('summary', {}, title), ...kids);
  const secs = (v) => v.toFixed(v < 10 ? 2 : 1).replace('.', ',') + ' s';
  const cur = () => clips().find((c) => c.id === vid.clip) || at(clips(), now())?.c || clips()[0];
  const curAud = () => (mont().aud || []).find((a) => a.id === vid.maud) || null;
  const spanOf = (c) => spans(clips()).find((g) => g.id === c.id);
  const saved = () => { A.vchanged(); };
  /** Muda as cenas levando junto textos, efeitos e áudios que estão sobre cada uma. */
  function edit(fn, { load = true, msg = null } = {}) {
    const before = spans(clips()), r = fn(clips()); if (r === null || r === false) return r;
    follow(before, A.state.scene); after(load); if (msg) toast(msg); return r;
  }
  function after(load = true) {
    const T = total(clips()); if (vid.scrub != null) vid.scrub = Math.min(vid.scrub, T - 0.01);
    saved(); if (load) A.loadBg().then(() => { if (!vid.trimming) paint(); }); A.montSound(); A.renderVideo();
  }

  // ---------------------------------------------------------------- ligar e desligar a montagem
  function scene(mediaId, m, o = {}) {
    const c = A.newClip(mediaId); Object.assign(c, { zoom: 0, pulse: 0, shake: 0, tr: 'corte', vol: 1, name: 'cena', dur: m.srcD || 4, fala: !!m.som }, m, o); delete c.f; return c;
  }
  const color0 = (o = {}) => scene(null, { kind: 'cor', srcD: 0, som: false }, { name: 'Cartela', dur: 3, corA: '#141b2d', corB: '#3b2f5c', ...o });
  function turnOn(list, { fresh = false } = {}) {
    const b = bg(), old = b.mont || {};
    b.mont = { aud: [], baseVol: 0.6, duck: 0.7, baseFi: 0, baseFo: 1.5, marks: [], ...old, on: true, loop: { mediaId: b.mediaId || null, clips: b.clips ? JSON.parse(JSON.stringify(b.clips)) : null, edit: Object.fromEntries([...A.CLIP_KEYS(), ...LOOK].map((k) => [k, b[k]])) } };
    // cada modo tem os seus textos, formas e efeitos: os do loop ficam guardados e voltam com ele
    const sc = A.state.scene, over = () => JSON.parse(JSON.stringify({ layers: sc.layers, fx: sc.fx, order: sc.order || null, bgMoved: !!sc.bgMoved })); b.mont.loop.over = over(); if (old.over || fresh) setOver(old.over || { layers: [], fx: [] }); delete b.mont.over;
    if (old.look) Object.assign(b, old.look); else if (fresh) Object.assign(b, { darken: 0, blur: 0, tintAmt: 0, vignette: 0, grain: 0 });
    b.clips = list; b.mediaId = null; delete b.mont.clips; vid.clip = list[0]?.id || null;
  }
  function setOver(o) { const sc = A.state.scene; sc.layers = o.layers || []; sc.fx = o.fx || []; if (o.order) sc.order = o.order; else delete sc.order; if (o.bgMoved) sc.bgMoved = true; else delete sc.bgMoved; vid.sel = null; }
  async function start() {
    const b = bg(), old = b.mont?.clips;
    A.previewPause();
    if (old?.length) turnOn(old);
    else {
      const src = b.clips?.length >= 2 ? b.clips : b.mediaId ? [{ ...b, mediaId: b.mediaId }] : [], out = [];
      for (const s of src) {
        const f = await A.mediaFile(s.mediaId); if (!f) continue; let m; try { m = await probe(f); } catch (e) { toast('Não consegui abrir ' + f.name + ': ' + e.message); continue; }
        const c = scene(s.mediaId, m, Object.fromEntries([...A.CLIP_KEYS()].filter((k) => s[k] !== undefined).map((k) => [k, s[k]])));
        c.name = f.name.replace(/\.[a-z0-9]+$/i, ''); if (m.srcD) c.dur = r3(Math.max(MIN, ((s.vend > 0 ? Math.min(s.vend, m.srcD) : m.srcD) - (s.vstart || 0)) / (s.vspeed || 1)));
        if (s.vaudio === false || b.vaudio === false) c.fala = !!m.som;
        out.push(c);
      }
      turnOn(out.length ? out : [color0({ name: 'Abertura' })], { fresh: !out.length });
    }
    vid.scrub = 0; vid.cat = 'cenas'; vid.panel = true; vid.sel = null; vid.tz = 1; saved(); await A.loadBg(); A.schedule(300); A.renderVideo();
    toast('Montagem por cenas ligada. O fundo em loop ficou guardado e pode voltar quando quiser.');
  }
  async function stop(silent) {
    A.previewPause(); const b = bg(), m = b.mont, L = m.loop || {};
    m.look = Object.fromEntries(LOOK.map((k) => [k, b[k]]));
    { const sc = A.state.scene; m.over = { layers: sc.layers, fx: sc.fx, order: sc.order || null, bgMoved: !!sc.bgMoved }; if (L.over) setOver(L.over); }
    m.clips = b.clips; m.on = false; if (L.edit) Object.assign(b, Object.fromEntries(Object.entries(L.edit).filter(([, v]) => v !== undefined)));
    if (L.clips) b.clips = L.clips; else delete b.clips; b.mediaId = L.mediaId || null; delete m.loop;
    vid.clip = null; vid.maud = null; vid.scrub = 0; vid.cat = silent ? vid.cat : 'cenas'; saved(); await A.loadBg(); A.schedule(300); A.renderVideo();
    if (!silent) toast('Voltou ao fundo em loop. As cenas ficaram guardadas aqui em Cenas.');
  }

  // ---------------------------------------------------------------- pôr mídias
  async function addMedia(ids, where = null) {
    const list = [];
    for (const id of ids) {
      const f = await A.mediaFile(id); if (!f) continue;
      try { const m = await probe(f); list.push(scene(id, m, { name: f.name.replace(/\.[a-z0-9]+$/i, ''), dur: m.srcD ? Math.max(MIN, r3(m.srcD)) : mont()?.photoSec || 4 })); } catch (e) { toast(`Não consegui abrir ${f.name}: ${e.message}`, 6000); }
    }
    if (!list.length) return;
    if (!A.isMont()) { A.previewPause(); turnOn(list, { fresh: true }); vid.scrub = 0; vid.cat = 'cenas'; after(); toast('Montagem começada. O loop de antes, com os textos e efeitos dele, ficou guardado em Cenas › Voltar ao fundo em loop.', 6000); return; }
    edit((cl) => { const i = where ?? cl.length; cl.splice(i, 0, ...list); vid.clip = list[0].id; });
    vid.scrub = spanOf(list[0]).s; A.renderVideo();
    toast(list.length === 1 ? 'Cena adicionada.' : list.length + ' cenas adicionadas. Arraste para mudar a ordem.');
  }
  async function saveFiles(files) {
    const ids = [];
    for (const [k, f] of files.entries()) {
      if (f.size > A.MEDIA_MB * 1048576) { toast(`${f.name}: muito grande (máximo ${A.MEDIA_MB / 1000} GB).`); continue; }
      const id = 'm' + Date.now() + '_' + k;
      try { await db.set('media', id, { name: f.name, type: f.type || (/\.(mp4|mov|m4v)$/i.test(f.name) ? 'video/mp4' : ''), blob: f, added: Date.now() + k }); ids.push(id); } catch (e) { toast('Não coube no espaço deste aparelho: ' + f.name, 7000); }
    }
    return ids;
  }
  function pickFiles(where = null, multiple = true, use = null) {
    const inp = h('input', { type: 'file', accept: 'image/*,video/*,.gif,.mkv,.mov', multiple, class: 'hidden', onchange: async (e) => {
      const files = [...e.target.files]; inp.remove(); if (!files.length) return; toast(files.length > 1 ? `Preparando ${files.length} arquivos…` : 'Preparando…');
      const ids = await saveFiles(files); if (use) await use(ids[0]); else await addMedia(ids, where); } });
    document.body.append(inp); inp.click();
  }
  /** Troca a mídia da cena e mantém tempo, efeitos, movimento e transição (é assim que se preenche um modelo). */
  async function swapMedia(c, id) {
    const f = id && (await A.mediaFile(id)); if (!f) return; let m; try { m = await probe(f); } catch (e) { toast('Não consegui abrir: ' + e.message); return; }
    edit(() => { Object.assign(c, m, { mediaId: id, name: f.name.replace(/\.[a-z0-9]+$/i, ''), vstart: 0, fz: null, rev: false, fala: !!m.som }); if (c.fz === null) delete c.fz; if (m.srcD && c.dur > maxDur(c)) c.rep = true; });
    toast('Mídia trocada. O tempo e os ajustes da cena continuam.');
  }
  function mediaGrid(on) {
    const lib = h('div', { class: 'medialib' });
    db.all('media').then((items) => {
      const l = items.filter(([, m]) => /^(image|video)\//.test(m.type || '') || /\.(mp4|mov|webm|mkv)$/i.test(m.name || '')).sort((a, b) => b[1].added - a[1].added);
      if (!l.length) lib.append(hint('Nada guardado ainda.'));
      for (const [id, m] of l) lib.append(h('button', { type: 'button', class: 'media', title: m.name, onclick: () => on(id) }, h('span', {}, A.mediaIcon(m)), h('small', {}, (m.name || '').slice(0, 18))));
    });
    return lib;
  }

  // ---------------------------------------------------------------- operações nas cenas
  function split() {
    const a = curAud(); if (a && vid.cat === 'msom') return splitAud(a);
    const t = now(), b = edit((cl) => splitClip(cl, t)); if (!b) { toast('Coloque o cursor (linha rosa) no meio de uma cena para cortar.'); return; }
    A.pick({ clip: b.id, cat: 'cenas' }); vid.scrub = t; A.renderVideo();
  }
  function removeScene(c) {
    if (clips().length === 1) { modal('Apagar a última cena?', h('p', {}, 'Sem nenhuma cena o vídeo volta para o fundo em loop. Você pode começar outra montagem quando quiser.'), [{ t: 'Cancelar' }, { t: 'Apagar', primary: true, fn: () => { stop(true).then(() => { delete bg().mont.clips; saved(); A.renderVideo(); }); } }]); return; }
    A.pushHistory(); const g = spanOf(c), sc = A.state.scene, inside = (o) => !o.solto && (o.t0 || 0) >= g.s - 0.05 && o.t1 != null && o.t1 <= g.e + 0.05 && ((o.t0 || 0) > 0 || g.s === 0);
    const lost = [...sc.layers, ...sc.fx].filter(inside).length;
    edit((cl) => { const i = cl.indexOf(c); cl.splice(i, 1); sc.layers = sc.layers.filter((o) => !inside(o)); sc.fx = sc.fx.filter((o) => !inside(o)); if (i === 0 && cl[0]) cl[0].tr = 'corte'; vid.clip = (cl[i] || cl[i - 1])?.id; });
    vid.scrub = Math.min(g.s, total(clips()) - 0.01); A.pushHistory(); A.renderVideo();
    toastAct('Cena apagada' + (lost ? ` com ${lost} ${lost === 1 ? 'item que estava' : 'itens que estavam'} em cima dela.` : '.'), 'Desfazer', () => A.undo());
  }
  function dupScene(c) { edit((cl) => { const n = { ...JSON.parse(JSON.stringify(c)), id: uid() }; cl.splice(cl.indexOf(c) + 1, 0, n); vid.clip = n.id; }, { msg: 'Cena duplicada.' }); }
  function move(c, to) { edit((cl) => { const i = cl.indexOf(c); if (to === i) return false; cl.splice(i, 1); cl.splice(to, 0, c); if (cl[0]) cl[0].tr = 'corte'; }); const g = spanOf(c); vid.scrub = g.s; A.renderVideo(); }
  function trimTo(side) { // [ e ]: joga fora o que está antes ou depois do cursor
    const a = at(clips(), now()); if (!a) return; const d = side === 'l' ? a.u : a.u - a.len; if (Math.abs(d) < 0.02 || (side === 'l' ? a.len - a.u : a.u) < MIN) return;
    edit(() => { trim(a.c, side, d); vid.clip = a.c.id; }); vid.scrub = side === 'l' ? a.s : a.s + a.u - 0.02; A.renderVideo();
  }
  function freeze() { const f = edit((cl) => freezeAt(cl, now(), 2)); if (!f) { toast('Pare o cursor em cima de uma cena de vídeo para congelar o quadro.'); return; } vid.clip = f.id; A.renderVideo(); toast('Quadro congelado por 2 segundos. Puxe a ponta para mudar o tempo.'); }

  // ---------------------------------------------------------------- áudios da montagem
  function addAud(ref, it, t = now(), o = {}) {
    const a = { id: uid(), ref, name: it.name || 'Áudio', t: r3(Math.max(0, t)), dur: r3(it.duration), src: r3(it.duration), off: 0, vol: 1, fi: 0, fo: 0, fala: true, ...o };
    (mont().aud ||= []).push(a); vid.maud = a.id; vid.sel = null; vid.cat = 'msom'; vid.panel = true; after(false); return a;
  }
  async function importAudio(blob, name, o) {
    const { Input, BlobSource, ALL_FORMATS } = await import('../../vendor/mediabunny.min.mjs'); let D = 0;
    try { const i = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS }); const tr = await i.getPrimaryAudioTrack(); if (!tr) throw new Error('sem som'); D = await tr.computeDuration(); i.dispose?.(); } catch { try { D = (await new OfflineAudioContext(1, 1, A.SR).decodeAudioData(await blob.arrayBuffer())).duration; } catch { toast('Não consegui ler o som de ' + name); return null; } }
    const id = 'a' + Date.now() + uid(), it = { name: name.slice(0, 60), type: blob.type, blob, duration: D, license: 'proprio', added: Date.now() };
    await db.set('audio', id, it); return addAud(id, it, now(), o);
  }
  function pickAudio() {
    const inp = h('input', { type: 'file', accept: 'audio/*,video/*', multiple: true, class: 'hidden', onchange: async (e) => { const fs = [...e.target.files]; inp.remove(); for (const f of fs) { const a = await importAudio(f, f.name.replace(/\.[^.]+$/, ''), { fala: false }); if (a) vid.scrub = a.t; } } });
    document.body.append(inp); inp.click();
  }
  function splitAud(a) {
    const t = now(), u = t - a.t; if (u < MIN || a.dur - u < MIN) { toast('Coloque o cursor no meio do áudio para cortar.'); return; }
    const b = { ...a, id: uid(), t: r3(t), off: r3((a.off || 0) + u), dur: r3(a.dur - u), fi: 0 }; a.dur = r3(u); a.fo = 0; mont().aud.push(b); vid.maud = b.id; after(false);
  }
  function dropAud(a) { A.pushHistory(); mont().aud = mont().aud.filter((x) => x !== a); vid.maud = null; after(false); A.pushHistory(); toastAct('Áudio tirado: ' + a.name, 'Desfazer', () => A.undo()); }
  /** Separa o som da cena num áudio próprio (para cortar imagem e som em pontos diferentes). */
  async function detach(c) {
    if (c.rev || c.fz != null || c.rep || (c.vspeed || 1) !== 1) { toast('Para separar o som, deixe a cena na velocidade normal, sem reverso nem repetição.'); return; }
    const m = await db.get('media', c.mediaId); if (!m) return; const g = spanOf(c), id = 'a' + c.mediaId;
    if (!(await db.get('audio', id))) await db.set('audio', id, { name: 'Som de ' + (m.name || 'vídeo'), type: m.type, blob: m.blob, duration: c.srcD, license: 'proprio', added: Date.now() });
    addAud(id, { name: '🔊 ' + c.name, duration: c.srcD }, g.s, { off: c.vstart || 0, dur: c.dur, src: c.srcD, vol: c.vol ?? 1, fi: c.fi || 0, fo: c.fo || 0, fala: !!c.fala }); c.mute = true; after(false); toast('O som virou um bloco separado, na faixa de áudio.');
  }

  // ---------------------------------------------------------------- gravar: voz, câmera e tela
  let rec = null;
  async function record(kind) {
    if (rec) { rec.stop(); return; }
    const md = navigator.mediaDevices; let st, extra = null;
    try {
      if (kind === 'voz') st = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      else if (kind === 'camera') st = await md.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true });
      else { if (!md.getDisplayMedia) { toast('Este aparelho não deixa gravar a tela pelo navegador. No computador funciona.', 6000); return; } st = await md.getDisplayMedia({ video: { frameRate: 30 }, audio: true }); if (!st.getAudioTracks().length) { try { extra = await md.getUserMedia({ audio: true }); st.addTrack(extra.getAudioTracks()[0]); } catch {} } }
    } catch (e) { toast(e.name === 'NotAllowedError' ? 'Sem permissão para gravar. Libere o microfone/câmera nas configurações do site.' : 'Não consegui gravar: ' + e.message, 6000); return; }
    const type = (kind === 'voz' ? ['audio/webm;codecs=opus', 'audio/mp4'] : ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']).find((x) => MediaRecorder.isTypeSupported(x));
    const mr = new MediaRecorder(st, { mimeType: type, ...(kind === 'voz' ? {} : { videoBitsPerSecond: 12e6 }) }), chunks = [], t0 = now(), T0 = Date.now(), onEnd = () => rec?.stop();
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const box = h('div', { class: 'recbox', role: 'dialog', 'aria-label': 'Gravando' }), clock = h('b', {}, '0:00');
    if (kind !== 'voz') { const v = h('video', { class: 'recview' }); v.muted = true; v.autoplay = true; v.playsInline = true; v.srcObject = st; box.append(v); }
    box.append(h('span', { class: 'recdot' }), clock, h('span', { class: 'grow' }, kind === 'voz' ? 'Gravando sua voz enquanto o vídeo passa. Use fones para a música não entrar no microfone.' : 'Gravando…'), btn('■ Parar e usar', () => rec?.stop(), 'primary small'), btn('Descartar', () => rec?.stop(true), 'ghost small')); document.body.append(box);
    const iv = setInterval(() => { clock.textContent = fmtTime((Date.now() - T0) / 1000); }, 300);
    mr.onstop = async () => {
      clearInterval(iv); box.remove(); st.getTracks().forEach((t) => t.stop()); extra?.getTracks().forEach((t) => t.stop()); const bad = rec?.bad; rec = null; if (kind === 'voz') A.previewPause(); if (bad || !chunks.length) { A.renderVideo(); return; }
      const blob = new Blob(chunks, { type: type.split(';')[0] }), nm = { voz: 'Narração ', camera: 'Câmera ', tela: 'Tela ' }[kind] + new Date().toLocaleTimeString('pt-BR').slice(0, 5);
      if (kind === 'voz') { vid.scrub = t0; const a = await importAudio(blob, nm, {}); if (a) { a.t = r3(t0); after(false); toast('Narração gravada. A música abaixa sozinha enquanto você fala.'); } return; }
      toast('Preparando a gravação…'); const f = await remux(blob, nm); const ids = await saveFiles([f]); await addMedia(ids);
    };
    rec = { stop: (bad) => { if (rec) rec.bad = bad; if (mr.state !== 'inactive') mr.stop(); } };
    st.getVideoTracks()[0]?.addEventListener('ended', onEnd); mr.start(1000);
    if (kind === 'voz' && t0 < A.previewLen() - 0.3) A.previewPlayFrom(t0);
  }
  /** A gravação do navegador sai sem índice (não dá para pular no tempo): grava de novo com índice, sem perder qualidade. */
  async function remux(blob, name) {
    try {
      const MB = await import('../../vendor/mediabunny.min.mjs'), mp4 = /mp4/.test(blob.type), input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS }), target = new MB.BufferTarget();
      const conv = await MB.Conversion.init({ input, output: new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat() : new MB.WebMOutputFormat(), target }) }); await conv.execute();
      return new File([target.buffer], name + (mp4 ? '.mp4' : '.webm'), { type: blob.type });
    } catch (e) { console.warn('índice da gravação', e); return new File([blob], name + '.webm', { type: blob.type }); }
  }

  // ---------------------------------------------------------------- controles animados (◆ em qualquer controle)
  /** list = [[chave, nome, min, max, passo, formato]]; t = tempo do item; go(t) leva o cursor até um ponto. */
  function akBlock(o, list, t, go, onCh) {
    const keys = list.filter(([k]) => o.ak?.[k]); vid.akKey = list.some(([k]) => k === vid.akKey) ? vid.akKey : keys[0]?.[0] || list[0]?.[0];
    const d = list.find(([k]) => k === vid.akKey); if (!d) return null; const [key, label, min, max, step, f] = d, pts = o.ak?.[key] || [], near = pts.find((p) => Math.abs(p.t - t) < 0.05);
    const re = () => { onCh(); A.renderVideo(); }, val = () => animated(o, t)[key] ?? min; let v = val();
    return h('div', { class: 'pgroup akbox' }, h('span', { class: 'wgroup' }, '◆ Animar um controle'),
      hint('Escolha o controle, pare num ponto do vídeo, ajuste o valor e marque ◆. Em outro ponto, ajuste e marque de novo: o valor muda sozinho entre os dois.'),
      select('Controle', list.map(([k, n]) => ({ v: k, t: (o.ak?.[k] ? '◆ ' : '') + n })), key, (x) => { vid.akKey = x; A.renderVideo(); }),
      typeof v === 'string' ? color(label, v, (x) => { v = x; if (pts.length) { setPoint(o, key, t, v); onCh(); } }) : slider(label, v, min, max, step, (x) => { v = x; if (pts.length) { setPoint(o, key, t, v); onCh(); } }, FMT[f] || ((x) => String(Math.round(x * 100) / 100))),
      h('div', { class: 'row' }, btn(near ? '◆ Marcado aqui' : `◆ Marcar em ${secs(t)}`, () => { setPoint(o, key, t, v); re(); }, 'primary small akmark'), pts.length ? btn('Apagar animação', () => { for (const p of [...pts]) dropPoint(o, key, p); re(); }, 'ghost small danger') : null),
      pts.length ? h('div', { class: 'aklist' }, pts.map((p, i) => h('div', { class: 'akrow' + (p === near ? ' on' : '') },
        h('button', { type: 'button', class: 'chip small', title: 'Ir para este ponto', onclick: () => go(p.t) }, '◆ ' + secs(p.t)), h('span', { class: 'akv' }, typeof p.v === 'string' ? h('i', { style: 'background:' + p.v }) : (FMT[f] || ((x) => String(Math.round(x * 100) / 100)))(p.v)),
        i < pts.length - 1 ? h('select', { 'aria-label': 'Como anda até o próximo ponto', title: 'Como anda até o próximo ponto', onchange: (e) => { p.e = e.target.value; onCh(); } }, EASES.map((x) => h('option', { value: x.v, selected: (p.e || 'suave') === x.v }, x.t))) : h('span', {}),
        h('button', { type: 'button', class: 'fxi', 'aria-label': 'Apagar este ponto', onclick: () => { dropPoint(o, key, p); re(); } }, '✕')))) : null);
  }

  // ---------------------------------------------------------------- painel: Montar cenas
  function introCard() {
    const old = bg().mont?.clips?.length, has = bg().mediaId || bg().clips?.length;
    return card('Montar o vídeo por cenas',
      hint('Junte vídeos, fotos e cartelas um depois do outro, corte, mude a ordem, a velocidade e o som de cada pedaço, grave narração e ponha música. Serve para vlog, aula, propaganda, convite, trailer, o que você quiser.'),
      h('div', { class: 'srcgrid' },
        old ? h('button', { type: 'button', class: 'srcopt on', onclick: start }, h('b', {}, '🎬 Continuar minha montagem'), h('small', {}, `${old} ${old === 1 ? 'cena guardada' : 'cenas guardadas'}`)) : null,
        h('button', { type: 'button', class: 'srcopt montnew' + (old ? '' : ' on'), onclick: () => pickFiles() }, h('b', {}, '＋ Escolher vídeos e fotos'), h('small', {}, 'Pode escolher vários de uma vez')),
        !old ? h('button', { type: 'button', class: 'srcopt montstart', onclick: start }, h('b', {}, has ? '✂️ Usar o fundo que já está aqui' : '🎨 Começar com uma cartela'), h('small', {}, has ? 'Cada mídia do fundo vira uma cena' : 'Uma cor de fundo para escrever em cima')) : null),
      templatesBox(), hint('O vídeo em loop que você já tem não se perde: dá para voltar a ele quando quiser.'));
  }
  function templatesBox(open = true) {
    return fold('🧩 Modelos prontos para começar', open, hint('Cada modelo já vem com cenas, textos e tempos. Troque as cartelas pelas suas mídias e mude o que quiser.'),
      h('div', { class: 'vfxgrid tplgrid' }, TEMPLATES.map((t) => h('button', { type: 'button', class: 'vfxtile', title: t.d, onclick: () => askTemplate(t) }, h('span', {}, t.ic), h('small', {}, t.n), h('small', { class: 'mut' }, `${t.aspect} · ${fmtTime(t.make().scenes.reduce((a, s) => a + s.dur, 0))}`)))));
  }
  function askTemplate(t) {
    const run = () => useTemplate(t);
    if (!A.isMont() && !A.state.scene.layers.length && !A.state.scene.fx.length) { run(); return; }
    modal(`Usar o modelo "${t.n}"?`, h('p', {}, 'Ele troca as cenas, os textos e os efeitos do vídeo atual. A música e os sons do projeto continuam. Dá para desfazer com ↶.'), [{ t: 'Cancelar' }, { t: 'Usar o modelo', primary: true, fn: run }]);
  }
  async function useTemplate(t) {
    A.previewPause(); A.pushHistory(); const m = t.make(), sc = A.state.scene, was = A.isMont();
    const list = m.scenes.map((s) => color0({ ...s, ph: s.name })); let s0 = 0; const st = list.map((c) => { const a = s0; s0 += c.dur; return a; });
    if (was) { const keep = { ...bg().mont, aud: [], marks: [] }; bg().clips = list; bg().mont = keep; } else { if (bg().mont) { delete bg().mont.over; delete bg().mont.look; } turnOn(list, { fresh: true }); }
    Object.assign(bg(), { darken: 0, blur: 0, tintAmt: 0, vignette: 0, grain: 0 }, m.look || {}); bg().mont.marks = [];
    sc.layers = m.layers.map((l) => { const n = { ...A.newLayer(l.type), ...l, id: uid() }; if (l.at != null) { n.t0 = r3(st[l.at] + (l.a || 0)); n.t1 = r3(l.b != null ? st[l.at] + l.b : st[l.at] + list[l.at].dur); } delete n.at; delete n.a; delete n.b; n.fx = (l.fx || []).map((f) => ({ ...A.newElFx(f.type), ...f, id: uid() })); return n; });
    sc.fx = (m.fx || []).map((f) => ({ ...A.newVfx(f.type), ...f, id: uid() })); delete sc.order; delete sc.bgMoved;
    if (A.state.aspect !== t.aspect) { A.state.aspect = t.aspect; A.setAspect(); }
    vid.clip = list[0].id; vid.sel = null; vid.maud = null; vid.scrub = Math.min(1.2, list[0].dur / 2); vid.cat = 'cenas'; vid.panel = true; vid.tz = 1; after(); A.pushHistory();
    toast('Modelo pronto. Toque numa cena e em "Pôr minha mídia" para preencher.');
  }
  const CTABS = [['corte', 'Corte'], ['imagem', 'Imagem'], ['animar', 'Animar'], ['som', 'Som'], ['entrada', 'Entrada']];
  function scenesPanel() {
    if (!A.isMont()) return introCard();
    const cl = clips(), c = cur(), i = cl.indexOf(c), g = spanOf(c), tab = CTABS.some((x) => x[0] === vid.ctab) ? vid.ctab : 'corte'; vid.clip = c.id;
    return h('div', { class: 'montpan' },
      h('section', { class: 'card scenecard' },
        h('div', { class: 'row schead' }, h('b', {}, `Cena ${i + 1} de ${cl.length}`), h('input', { type: 'text', class: 'scname', value: c.name || '', maxlength: 60, 'aria-label': 'Nome da cena', onchange: (e) => { c.name = e.target.value || 'cena'; saved(); A.renderVideo(); } })),
        !c.mediaId ? h('div', { class: 'row' }, btn('🖼️ Pôr minha mídia', () => pickFiles(null, false, (id) => swapMedia(c, id)), 'primary small phbtn'), c.ph ? h('small', { class: 'hint' }, 'Sugestão: ' + c.ph) : null) : null,
        h('div', { class: 'row tstyle scacts' }, ...[['✂️ Cortar aqui', 'Corta no cursor (S)', split], ['⧉', 'Duplicar (Ctrl+D)', () => dupScene(c)], ['◀', 'Mais cedo', () => move(c, Math.max(0, i - 1)), i === 0], ['▶', 'Mais tarde', () => move(c, Math.min(cl.length - 1, i + 1)), i === cl.length - 1], ['🗑', 'Apagar (Delete)', () => removeScene(c)]].map(([t, tip, fn, off], k) => h('button', { type: 'button', class: 'tbtn' + (k === 0 ? ' wide' : '') + (k === 4 ? ' danger' : ''), title: tip, 'aria-label': tip, disabled: off || null, onclick: fn }, t))),
        A.seg(CTABS.map(([v, t]) => ({ v, t })), tab, (v) => { vid.ctab = v; A.renderVideo(); }, { label: 'Ajustes da cena', cls: 'vsubs' }),
        ...{ corte: cutTab, imagem: imageTab, animar: animTab, som: soundTab, entrada: enterTab }[tab](c, g, i)),
      card('Pôr mais cenas', h('div', { class: 'row' }, btn('＋ Vídeos e fotos', () => pickFiles(), 'primary small'), btn('🎨 Cartela de cor', () => edit((l) => { const n = color0(); l.splice(i + 1, 0, n); vid.clip = n.id; }), 'small'), btn('🎥 Gravar câmera', () => record('camera'), 'small'), btn('🖥️ Gravar tela', () => record('tela'), 'small')),
        fold('Suas mídias guardadas (toque para pôr no fim)', false, mediaGrid((id) => addMedia([id])))),
      templatesBox(false),
      h('div', { class: 'row' }, btn('🔁 Voltar ao fundo em loop', () => stop(), 'ghost small')));
  }
  const nudge = () => { A.vchanged(); };
  function cutTab(c, g) {
    const mv = c.kind === 'video' || c.kind === 'gif', max = maxDur(c), lim = Math.min(isFinite(max) ? max : 60, 600), sp = c.vspeed || 1;
    const live = (fn) => { const b = spans(clips()); fn(); follow(b, A.state.scene); A.vchanged(); clearTimeout(live.t); live.t = setTimeout(() => { A.montSound(); A.renderVideo(); }, 350); };
    const num = (label, v, on, attrs = {}) => h('label', { class: 'ctl' }, h('span', { class: 'lbl' }, label), h('input', { type: 'number', step: 0.1, min: 0.1, value: Math.round(v * 100) / 100, onchange: (e) => { const x = parseFloat(e.target.value.replace(',', '.')); if (x > 0) on(x); }, ...attrs }));
    return [h('div', { class: 'grid2' },
      num('Duração (segundos)', c.dur, (x) => live(() => { c.dur = r3(Math.max(MIN, Math.min(max, x))); })),
      mv && c.fz == null ? slider('Começa em (da mídia)', c.vstart || 0, 0, Math.max(0.1, c.srcD - MIN), 0.05, (v) => { vid.scrub = g.s + 0.001; live(() => { c.vstart = r3(v); if (!c.rep) c.dur = Math.min(c.dur, maxDur(c)); }); }, FMT.s) : null),
      mv && c.fz == null ? h('div', {}, h('span', { class: 'wgroup' }, 'Velocidade'),
        h('div', { class: 'chips small' }, [0.25, 0.5, 1, 1.5, 2, 4].map((v) => h('button', { type: 'button', class: 'chip' + (Math.abs(sp - v) < 0.01 ? ' on' : ''), onclick: () => edit(() => { setSpeed(c, v); }) }, String(v).replace('.', ',') + '×'))),
        slider('Ajuste fino', sp, 0.1, 8, 0.05, (v) => live(() => setSpeed(c, v)), FMT.x),
        select('Mudança de velocidade dentro da cena', A.RAMPS, c.vramp || 'nenhuma', (v) => { c.vramp = v; after(false); }), c.vramp && c.vramp !== 'nenhuma' ? slider('Força da mudança', c.vrampAmt ?? 0.6, 0.1, 0.9, 0.01, (v) => { c.vrampAmt = v; nudge(); }) : null,
        h('div', { class: 'grid2' }, toggle('De trás para a frente', !!c.rev, (v) => { c.rev = v; after(false); }), toggle('Repetir até encher o tempo', !!c.rep, (v) => { edit(() => { c.rep = v; if (!v) c.dur = Math.min(c.dur, maxDur(c)); }, { load: false }); })),
        c.som && Math.abs(sp - 1) > 0.01 ? toggle('Manter o tom da voz', c.tom !== false, (v) => { c.tom = v; after(false); }) : null,
        h('div', { class: 'row' }, btn('🧊 Congelar o quadro do cursor', freeze, 'small'), btn('⟦ Tirar antes', () => trimTo('l'), 'ghost small', { title: 'Tira o que está antes do cursor ( [ )' }), btn('Tirar depois ⟧', () => trimTo('r'), 'ghost small', { title: 'Tira o que está depois do cursor ( ] )' })),
        hint(`Mídia de ${secs(c.srcD)}. Usando de ${secs(c.vstart || 0)} a ${secs(Math.min(c.srcD, (c.vstart || 0) + c.dur * sp))}. Também dá para puxar as pontas da cena na linha do tempo.`)) : c.kind === 'cor' ? null : hint(c.fz != null ? 'Quadro congelado: puxe a ponta na linha do tempo ou mude a duração.' : 'Foto: mude a duração ou puxe a ponta na linha do tempo.'),
      c.kind === 'cor' ? h('div', { class: 'grid2' }, color('Cor de cima', c.corA, (v) => { c.corA = v; nudge(); }), color('Cor de baixo', c.corB || c.corA, (v) => { c.corB = v; nudge(); })) : null,
      c.mediaId ? fold('🔄 Trocar a mídia desta cena', false, h('div', { class: 'row' }, btn('Escolher arquivo', () => pickFiles(null, false, (id) => swapMedia(c, id)), 'small')), mediaGrid((id) => swapMedia(c, id))) : null];
  }
  const S = (c, u, key, label, a, b, st, f) => slider((c.ak?.[key] ? '◆ ' : '') + label, animated(c, u)[key] ?? A.BG_DEFAULTS[key] ?? 0, a, b, st, (v) => { if (c.ak?.[key]) setPoint(c, key, at(clips(), now()).u, v); else c[key] = v; nudge(); }, FMT[f]);
  function imageTab(c) {
    const a = at(clips(), now()), u = a?.c === c ? a.u : 0, L = (l) => l.map((k) => { const d = SCENE_AK.find((x) => x[0] === k); return S(c, u, ...d); });
    const copyKeys = ['bright', 'contrast', 'sat', 'hue', 'blur', 'motion', 'mAmt', 'mSpeed', 'hand', 'fit', 'pulse', 'shake', 'zoom'], tk = (o) => Object.fromEntries(copyKeys.map((k) => [k, o[k]]));
    return [c.kind !== 'cor' ? select('Encaixe na tela', [{ v: 'cover', t: 'Preencher a tela' }, { v: 'contain', t: 'Mostrar inteiro' }, { v: 'contain-blur', t: 'Inteiro com fundo desfocado' }], c.fit, (v) => { c.fit = v; nudge(); }) : null,
      h('div', { class: 'grid2' }, L(['scale', 'posX', 'posY'])),
      h('div', { class: 'row wrap' }, h('span', { class: 'lbl' }, 'Girar'), h('div', { class: 'chips small' }, [0, 90, 180, 270].map((v) => h('button', { type: 'button', class: 'chip' + ((c.rot || 0) === v ? ' on' : ''), onclick: () => { c.rot = v; nudge(); A.renderVideo(); } }, v + '°'))), toggle('Espelhar ↔', c.flipH, (v) => { c.flipH = v; nudge(); }), toggle('Virar ↕', c.flipV, (v) => { c.flipV = v; nudge(); })),
      h('span', { class: 'wgroup' }, 'Cor desta cena'), h('div', { class: 'grid2' }, L(['bright', 'contrast', 'sat', 'hue', 'blur'])),
      c.kind === 'video' ? toggle('Estabilizar (tirar a tremida)', !!c.stab, (v) => { c.stab = v; nudge(); if (v) { toast('Analisando a tremida…'); A.bgSeq.items.get(c.id)?.analyzeStab?.()?.then(() => A.renderVideo()); } }) : null,
      h('div', { class: 'row' }, btn('✨ Pôr efeito só nesta cena', () => { A.pick({ cat: 'efeitos' }); vid.fxFor = null; vid.fxScene = c.id; vid.scrub = spanOf(c).s + Math.min(0.8, c.dur / 2); A.renderVideo(); toast('Escolha um efeito: ele vale só durante esta cena.'); }, 'small')),
      h('div', { class: 'row' }, btn('📋 Copiar ajustes', () => { vid.copied = tk(c); A.renderVideo(); toast('Ajustes copiados. Vá para outra cena e toque em Colar.'); }, 'ghost small'), vid.copied ? btn('Colar aqui', () => { Object.assign(c, vid.copied); after(false); }, 'ghost small') : null, btn('Usar em todas as cenas', () => { const k = tk(c); for (const x of clips()) Object.assign(x, k); after(false); toast('Cor e movimento iguais em todas as cenas.'); }, 'ghost small'))];
  }
  function animTab(c, g) {
    const a = at(clips(), now()), u = a?.c === c ? r3(a.u) : 0;
    return [h('span', { class: 'wgroup' }, 'Movimento de câmera'), h('div', { class: 'vfxgrid small' }, Object.entries(A.MOTIONS).map(([k, m]) => h('button', { type: 'button', class: 'vfxtile' + ((c.motion || 'nenhum') === k ? ' on' : ''), onclick: () => { c.motion = k; nudge(); vid.scrub = g.s; A.previewPlayFrom(g.s); A.renderVideo(); } }, h('span', {}, m.icon), h('small', {}, m.name)))),
      h('div', { class: 'grid2' }, c.motion && c.motion !== 'nenhum' ? slider('Intensidade', c.mAmt ?? 0.5, 0, 1, 0.01, (v) => { c.mAmt = v; nudge(); }) : null, slider('Câmera na mão', c.hand || 0, 0, 1, 0.01, (v) => { c.hand = v; nudge(); }), slider('Pulsar com os graves', c.pulse || 0, 0, 1, 0.01, (v) => { c.pulse = v; nudge(); }), slider('Vibrar com os graves', c.shake || 0, 0, 1, 0.01, (v) => { c.shake = v; nudge(); })),
      akBlock(c, SCENE_AK, u, (t) => { A.previewPause(); vid.scrub = g.s + Math.min(t, c.dur - 0.01); A.renderVideo(); }, nudge)];
  }
  function soundTab(c) {
    if (!c.som) return [hint(c.kind === 'video' ? 'Este vídeo não tem som.' : 'Fotos e cartelas não têm som. Em "Narração e áudios" você grava a voz ou põe um áudio.'), btn('🎙️ Narração e áudios', () => { A.pick({ cat: 'msom' }); A.renderVideo(); }, 'small')];
    return [toggle('Usar o som desta cena', !c.mute, (v) => { c.mute = !v; after(false); }),
      slider('Volume da cena', c.vol ?? 1, 0, 2, 0.01, (v) => { c.vol = v; nudge(); A.montSound(); }, FMT.pct),
      h('div', { class: 'grid2' }, slider('Entrada suave', c.fi || 0, 0, Math.min(5, c.dur / 2), 0.1, (v) => { c.fi = v; nudge(); A.montSound(); }, FMT.s), slider('Saída suave', c.fo || 0, 0, Math.min(5, c.dur / 2), 0.1, (v) => { c.fo = v; nudge(); A.montSound(); }, FMT.s)),
      toggle('Abaixar a música nesta cena (tem gente falando)', !!c.fala, (v) => { c.fala = v; after(false); }),
      h('div', { class: 'row' }, btn('🔗 Separar o som da imagem', () => detach(c), 'small'), btn('Mesmo volume em todas', () => { for (const x of clips()) x.vol = c.vol ?? 1; after(false); toast('Volume igual em todas as cenas.'); }, 'ghost small')),
      c.fz != null ? hint('Quadro congelado não tem som.') : null];
  }
  function enterTab(c, g, i) {
    if (i === 0) return [hint('A primeira cena começa direto. Para ela aparecer aos poucos, use um efeito ou uma cartela antes. Escolha outra cena para pôr transição.')];
    const show = () => { vid.scrub = Math.max(0, g.s - 0.8); A.previewPlayFrom(vid.scrub); };
    return [hint(`Como a cena ${i + 1} entra depois da ${i}.`),
      c.tr && c.tr !== 'corte' ? slider('Duração da transição', c.trd ?? 0.8, 0.1, 3, 0.05, (v) => { c.trd = v; nudge(); A.montSound(); }, FMT.s) : null,
      A.trGrid(c.tr || 'corte', (v) => { c.tr = v; after(false); show(); }),
      btn('Usar esta em todas as cenas', () => { clips().forEach((x, k) => { if (k) { x.tr = c.tr || 'corte'; x.trd = c.trd; } }); after(false); toast('Transição igual em todas as cenas.'); }, 'ghost small')];
  }
  function lookPanel() {
    const b = bg();
    return card('Aparência de todas as cenas', hint('Estes ajustes valem para o vídeo inteiro. Para mudar uma cena só, escolha ela em Cenas.'), btn('🎬 Editar as cenas', () => { A.pick({ cat: 'cenas' }); A.renderVideo(); }, 'small'),
      h('div', { class: 'grid2' }, slider('Escurecer', b.darken, 0, 1, 0.01, (v) => { b.darken = v; nudge(); }), slider('Bordas escuras (vinheta)', b.vignette, 0, 1, 0.01, (v) => { b.vignette = v; nudge(); }), slider('Grão', b.grain, 0, 1, 0.01, (v) => { b.grain = v; nudge(); }), slider('Intensidade do tom', b.tintAmt, 0, 1, 0.01, (v) => { b.tintAmt = v; nudge(); }), color('Tom de cor', b.tint, (v) => { b.tint = v; nudge(); })),
      A.ownFxBox('__bg'), A.bgLayerBox());
  }

  // ---------------------------------------------------------------- painel: narração e áudios
  function soundPanel() {
    if (!A.isMont()) return introCard();
    const m = mont(), a = curAud(), list = [...(m.aud || [])].sort((x, y) => x.t - y.t), ch = () => { nudge(); A.montSound(); };
    const lib = h('div', { class: 'ellist' }); db.all('audio').then((items) => { if (!items.length) lib.append(hint('Nenhum áudio guardado ainda.')); for (const [id, it] of items.sort((x, y) => y[1].added - x[1].added)) lib.append(h('button', { type: 'button', class: 'elrow', onclick: () => addAud(id, it, now(), { fala: /narra|voz|grava/i.test(it.name) }) }, h('span', {}, '🎵'), h('b', {}, it.name), h('small', {}, fmtTime(it.duration)))); });
    return h('div', { class: 'montpan' },
      a ? h('section', { class: 'card' }, h('h3', {}, '🎙️ ' + a.name),
        h('div', { class: 'row tstyle' }, h('button', { type: 'button', class: 'tbtn wide', title: 'Corta no cursor (S)', onclick: () => splitAud(a) }, '✂️ Cortar aqui'), h('button', { type: 'button', class: 'tbtn', title: 'Duplicar', 'aria-label': 'Duplicar', onclick: () => { const n = { ...a, id: uid(), t: r3(a.t + a.dur) }; m.aud.push(n); vid.maud = n.id; after(false); } }, '⧉'), h('button', { type: 'button', class: 'tbtn danger', title: 'Tirar (Delete)', 'aria-label': 'Tirar', onclick: () => dropAud(a) }, '🗑')),
        slider('Volume', a.vol ?? 1, 0, 2, 0.01, (v) => { a.vol = v; ch(); }, FMT.pct),
        h('div', { class: 'grid2' }, slider('Entrada suave', a.fi || 0, 0, Math.min(8, a.dur / 2), 0.1, (v) => { a.fi = v; ch(); }, FMT.s), slider('Saída suave', a.fo || 0, 0, Math.min(8, a.dur / 2), 0.1, (v) => { a.fo = v; ch(); }, FMT.s)),
        h('div', { class: 'grid2' }, toggle('Mudo', !!a.mute, (v) => { a.mute = v; after(false); }), toggle('Abaixar a música enquanto toca (voz)', !!a.fala, (v) => { a.fala = v; after(false); }), toggle('Não andar junto com as cenas', !!a.solto, (v) => { a.solto = v; nudge(); }))) : null,
      card('Narração e áudios', hint('Entram no ponto do cursor (linha rosa).'),
        h('div', { class: 'row' }, btn('🎙️ Gravar narração', () => record('voz'), 'primary small recvoz'), btn('📂 Importar áudio', pickAudio, 'small')), fold('Seus áudios guardados', false, lib),
        list.length ? h('div', { class: 'ellist' }, h('span', { class: 'wgroup' }, `Na montagem (${list.length})`), list.map((x) => h('button', { type: 'button', class: 'elrow' + (x === a ? ' on' : ''), onclick: () => { vid.maud = x.id; vid.sel = null; vid.scrub = x.t; A.renderVideo(); } }, h('span', {}, x.mute ? '🔇' : '🎵'), h('b', {}, x.name), h('small', {}, fmtTime(x.t) + ' · ' + secs(x.dur))))) : null),
      card('Música de fundo (Sons, Música ou Editor)', toggle('Tocar a música do projeto', m.baseOn !== false, (v) => { m.baseOn = v; after(false); }),
        select('De onde vem', [{ v: 'mixer', t: 'Loop dos Sons + Música' }, { v: 'timeline', t: 'Linha do tempo do Editor' }], A.videoSource(), (v) => { A.setSource(v); after(false); }),
        slider('Volume da música', m.baseVol ?? 0.6, 0, 1.5, 0.01, (v) => { m.baseVol = v; ch(); }, FMT.pct),
        slider('Abaixar enquanto alguém fala', m.duck ?? 0.7, 0, 1, 0.01, (v) => { m.duck = v; ch(); }, (v) => (v < 0.01 ? 'não' : Math.round(v * 100) + '%')),
        h('div', { class: 'grid2' }, slider('Entrada suave', m.baseFi || 0, 0, 10, 0.1, (v) => { m.baseFi = v; ch(); }, FMT.s), slider('Saída suave no fim', m.baseFo ?? 1.5, 0, 10, 0.1, (v) => { m.baseFo = v; ch(); }, FMT.s)),
        toggle('Repetir se acabar antes do vídeo', m.baseLoop !== false, (v) => { m.baseLoop = v; after(false); }),
        h('div', { class: 'row' }, btn('🎵 Compor música', () => A.showTab('musica'), 'ghost small'), btn('🎚️ Abrir o Editor', () => A.showTab('editor'), 'ghost small'))));
  }

  // ---------------------------------------------------------------- painel: automático
  const auto = { gap: 0.6, thr: 0.06, all: true, sens: 0.5, every: 1, busy: null, photo: 3 };
  async function work(name, fn) { if (auto.busy) return; auto.busy = name; A.renderVideo(); try { await fn((p) => { const e = document.querySelector('.autoprog'); if (e) e.textContent = `${name} ${Math.round(p * 100)}%`; }); } catch (e) { console.warn(e); toast('Não deu certo: ' + e.message, 6000); } finally { auto.busy = null; A.renderVideo(); } }
  const plainSound = (c) => c.kind === 'video' && c.som && !c.rev && c.fz == null && !c.rep && (!c.vramp || c.vramp === 'nenhuma');
  const cutSilence = () => work('Ouvindo…', async (pg) => {
    const alvo = (auto.all ? clips() : [cur()]).filter(plainSound), plan = new Map(); let gone = 0, k = 0;
    for (const c of alvo) { const pk = await peaks(c.mediaId, await A.mediaFile(c.mediaId)).p; pg(++k / alvo.length); if (!pk) continue; const sp = c.vspeed || 1, a = c.vstart || 0, b = a + c.dur * sp, l = loudParts(pk, a, b, { gap: auto.gap, thr: auto.thr }); if (l.length) { plan.set(c.id, l); gone += c.dur - l.reduce((s, [x, y]) => s + (y - x) / sp, 0); } }
    if (gone < 0.15) { toast('Não achei pausas para tirar. Aumente a força ou diminua a pausa mínima.'); return; }
    edit((cl) => { const out = []; for (const c of cl) { const l = plan.get(c.id); if (!l) { out.push(c); continue; } l.forEach(([x, y], i) => { const n = i ? { ...JSON.parse(JSON.stringify(c)), id: uid(), tr: 'corte' } : c; if (i) delete n.ak; n.vstart = r3(x); n.dur = r3(Math.max(MIN, (y - x) / (c.vspeed || 1))); if (i) n.fi = 0; if (i < l.length - 1) n.fo = 0; out.push(n); }); } cl.splice(0, cl.length, ...out); });
    toastAct(`Pausas tiradas: o vídeo ficou ${secs(gone)} mais curto.`, 'Desfazer', () => A.undo());
  });
  const cutScenes = () => work('Olhando o vídeo…', async (pg) => {
    const c = cur(); if (c.kind !== 'video' || c.rev || c.fz != null) { toast('Escolha uma cena de vídeo (sem reverso).'); return; }
    const sp = c.vspeed || 1, a = c.vstart || 0, cuts = await findCuts(await A.mediaFile(c.mediaId), a, a + c.dur * sp, { sens: auto.sens, onProgress: pg }), s = spanOf(c).s;
    if (!cuts.length) { toast('Não achei trocas de cena neste vídeo. Aumente a sensibilidade para tentar de novo.'); return; }
    edit((cl) => { for (const x of cuts) splitClip(cl, s + (x - a) / sp); }); toastAct(`${cuts.length + 1} cenas separadas.`, 'Desfazer', () => A.undo());
  });
  const beatCuts = (divide) => work('Achando a batida…', async () => {
    const [b] = await A.montBase(); let data = b?.data, off = 0; if (!data) { const a = curAud() || mont().aud?.find((x) => !x.fala); if (a) { const f = await A.montParts(); const p = f.find((x) => x.id === a.id); data = p?.data; off = a.t; } }
    if (!data) { toast('Ponha uma música primeiro (em Sons, Música, Editor ou importando um áudio).'); return; }
    const { bpm, beats } = findBeats(data, A.SR); if (beats.length < 4) { toast('Essa música não tem batida marcada para eu seguir.'); return; }
    const T = total(clips()), D = b ? data[0].length / A.SR : Infinity, all = []; for (let k = 0; k * D < T; k++) { for (const t of beats) if (t < D) all.push(off + k * D + t); if (!isFinite(D)) break; } const use = all.filter((t, i) => i % auto.every === 0 && t < T);
    let n = 0; edit((cl) => { if (divide) { const c = cl.find((x) => x.id === vid.clip) || cl[0], g = spans(cl).find((x) => x.id === c.id); for (const t of use) if (t > g.s + 0.2 && t < g.e - 0.2 && splitClip(cl, t)) n++; } else n = snapCuts(cl, use); return n ? true : false; });
    toastAct(n ? `${bpm} batidas por minuto. ${n} ${n === 1 ? 'corte' : 'cortes'} no ritmo.` : 'Os cortes já estão no ritmo.', 'Desfazer', () => A.undo());
  });
  function autoPanel() {
    if (!A.isMont()) return introCard(); const busy = !!auto.busy;
    return h('div', { class: 'montpan' }, busy ? h('p', { class: 'mixok autoprog' }, auto.busy) : null,
      card('Tirar as pausas da fala', hint('Corta os silêncios e deixa a fala seguida. Os textos e áudios acompanham.'), h('div', { class: 'grid2' }, slider('Pausa mínima', auto.gap, 0.2, 2, 0.05, (v) => { auto.gap = v; }, FMT.s), slider('Força (o que conta como silêncio)', auto.thr, 0.02, 0.3, 0.01, (v) => { auto.thr = v; }, FMT.pct)), toggle('Em todas as cenas (desligado: só na escolhida)', auto.all, (v) => { auto.all = v; }), btn('✂️ Tirar as pausas', cutSilence, 'primary small', { disabled: busy || null })),
      card('Separar um vídeo pronto em cenas', hint('Acha onde a imagem troca e corta ali. Vale para a cena escolhida.'), slider('Sensibilidade', auto.sens, 0, 1, 0.01, (v) => { auto.sens = v; }), btn('🎞️ Achar as trocas de cena', cutScenes, 'primary small', { disabled: busy || null })),
      card('Cortar no ritmo da música', hint('Encaixa os cortes na batida, ou pica a cena escolhida no ritmo.'), select('Cortar a cada', [1, 2, 4, 8].map((v) => ({ v, t: v === 1 ? 'batida' : v + ' batidas' })), auto.every, (v) => { auto.every = +v; }), h('div', { class: 'row' }, btn('🥁 Encaixar os cortes', () => beatCuts(false), 'primary small', { disabled: busy || null }), btn('Picar a cena no ritmo', () => beatCuts(true), 'small', { disabled: busy || null }))),
      card('Fotos', h('div', { class: 'grid2' }, slider('Tempo de cada foto', auto.photo, 0.3, 15, 0.1, (v) => { auto.photo = v; }, FMT.s)), h('div', { class: 'row' }, btn('⏱ Usar em todas as fotos', () => { mont().photoSec = auto.photo; edit((cl) => { for (const c of cl) if (c.kind === 'image') c.dur = auto.photo; }); }, 'small'), btn('🔍 Movimento leve em todas', () => { const M = ['zoomIn', 'zoomOut', 'panLR', 'panRL']; let k = 0; for (const c of clips()) if (c.kind === 'image') { c.motion = M[k++ % 4]; c.mAmt = 0.4; } after(false); toast(k ? 'As fotos ganharam movimento.' : 'Não há fotos na montagem.'); }, 'small'))));
  }

  // ---------------------------------------------------------------- linha do tempo
  const pctOf = (t, L) => (t / L) * 100 + '%';
  function sceneRow(L, wrap) {
    const track = h('div', { class: 'vttrack vtseq vtscenes' }), sp = spans(clips()), selId = !vid.sel && !vid.asel && vid.cat === 'cenas' ? vid.clip : null;
    sp.forEach((g, i) => {
      const c = g.c, el = h('div', { class: 'vtbar vtscene' + (c.id === selId ? ' on' : '') + (c.kind === 'cor' ? ' cor' : ''), 'data-id': c.id, style: `left:${pctOf(g.s, L)};width:${pctOf(g.len, L)}` + (c.kind === 'cor' ? `;background:linear-gradient(${c.corA},${c.corB || c.corA})` : ''), title: `${i + 1}. ${c.name} · ${secs(c.dur)} · arraste para mudar a ordem; puxe as pontas para aparar` },
        h('i', { class: 'vth l', 'data-h': 'l' }), h('span', { class: 'vtlbl' }, `${i + 1}. ${c.name || ''}`, h('em', {}, [secs(c.dur), (c.vspeed || 1) !== 1 ? c.vspeed + '×' : '', c.rev ? '⏪' : '', c.fz != null ? '🧊' : '', c.som && c.mute ? '🔇' : '', c.ak ? '◆' : ''].filter(Boolean).join(' '))), h('i', { class: 'vth r', 'data-h': 'r' }));
      const pick = () => { A.pick({ cat: 'cenas', clip: c.id, maud: null }); const t = now(); if (!A.previewPlaying() && (t < g.s || t >= g.e)) vid.scrub = g.s + 0.001; A.renderVideo(); };
      A.vtGrab(el, { tap: pick, now: (e) => c.id === selId && e.target.dataset?.h, start: (e) => {
        const mode = e.target.dataset?.h || 'm', w = track.getBoundingClientRect().width, x0 = e.clientX, o = JSON.parse(JSON.stringify(c)), before = spans(clips()), T = total(clips()); let moved = false, to = i;
        const edges = [now(), ...(mont().marks || []).map((m) => m.t), ...A.state.scene.layers.flatMap((l) => A.elSpan(l, T)), ...(mont().aud || []).flatMap((a) => [a.t, a.t + a.dur])], bars = [...track.querySelectorAll('.vtscene')], line = h('i', { class: 'vtins' });
        return {
          move: (ev) => {
            const dx = ev.clientX - x0; if (Math.abs(dx) > 3) moved = true; if (!moved) return; el.classList.add('drag');
            let d = (dx / w) * L;
            if (mode === 'm') { el.style.transform = `translateX(${dx}px)`; el.style.zIndex = 6; const mid = before[i].s + before[i].len / 2 + d; const rest = before.filter((q) => q.id !== c.id); to = rest.filter((q) => q.s + q.len / 2 < mid).length; const ref = rest[to]; if (!line.isConnected) track.append(line); line.style.left = pctOf(ref ? ref.s : T, L); return; }
            vid.trimming = true; const tol = (8 / w) * L, e0 = mode === 'r' ? g.e : g.s; for (const x of edges) if (Math.abs(e0 + d - x) < tol) { d = x - e0; break; }
            trim(c, mode, d, o); const nw = spans(clips()), sh = mode === 'l' ? o.dur - c.dur : 0;
            bars.forEach((b, k) => { b.style.left = pctOf(nw[k].s + (k <= i ? (k === i ? sh : 0) : sh), L); b.style.width = pctOf(nw[k].len, L); });
            vid.scrub = mode === 'l' ? nw[i].s + 0.001 : nw[i].e - 0.04; const tt = document.querySelector('#vtTime'); if (tt) tt.textContent = secs(c.dur);
          },
          end: () => {
            vid.trimming = false; line.remove(); el.style.transform = ''; el.style.zIndex = ''; el.classList.remove('drag'); if (!moved) { pick(); return; }
            A.pick({ cat: vid.wide ? 'cenas' : vid.cat, clip: c.id, maud: null, ...(vid.wide ? {} : { panel: vid.panel }) });
            if (mode === 'm') { if (to !== i) move(c, to); else A.renderVideo(); return; } follow(before, A.state.scene); after(false);
          },
        };
      } });
      track.append(el);
      if (i) track.append(h('button', { type: 'button', class: 'vttr' + (c.tr && c.tr !== 'corte' ? ' on' : ''), style: `left:${pctOf(g.s, L)}`, title: 'Transição: ' + (A.TRANSITIONS.find((x) => x.v === (c.tr || 'corte'))?.t || c.tr), 'aria-label': `Transição entre a cena ${i} e a ${i + 1}`, onpointerdown: (e) => e.stopPropagation(), onclick: (e) => { e.stopPropagation(); A.pick({ cat: 'cenas', clip: c.id }); vid.ctab = 'entrada'; A.renderVideo(); } }, c.tr && c.tr !== 'corte' ? '⧓' : '|'));
    });
    const r = wrap(h('span', { class: 'vricon' }, '🎬'), h('span', { class: 'vrname' }, `Cenas · ${sp.length}`), track); r.classList.add('scenerow'); return r;
  }
  function audioRows(L) {
    const m = mont(), lanes = [], out = []; for (const a of [...(m.aud || [])].sort((x, y) => x.t - y.t)) { let l = lanes.find((q) => q[q.length - 1].t + q[q.length - 1].dur <= a.t + 0.005); if (!l) lanes.push((l = [])); l.push(a); }
    const nm = (ic, t, on) => h('div', { class: 'vtname', onclick: on }, h('span', { class: 'vricon' }, ic), h('span', { class: 'vrname' }, t)), open = () => { A.pick({ cat: 'msom', maud: null }); A.renderVideo(); };
    if (!lanes.length) out.push(h('div', { class: 'vtrow vtaudio' }, nm('🎙️', 'Narração e áudios', open), h('div', { class: 'vttrack' }, h('button', { type: 'button', class: 'vtadd', onclick: open }, '＋ Gravar narração ou pôr um áudio'))));
    lanes.forEach((l, k) => {
      const track = h('div', { class: 'vttrack' });
      for (const a of l) {
        const el = h('div', { class: 'vtbar abar k-audio vtaud' + (a.id === vid.maud && !vid.sel ? ' on' : '') + (a.mute ? ' cmuted' : ''), 'data-id': a.id, style: `left:${pctOf(a.t, L)};width:${pctOf(a.dur, L)}`, title: a.name + ' · arraste para mudar o lugar; puxe as pontas para aparar' }, h('i', { class: 'vth l', 'data-h': 'l' }), h('span', { class: 'vtlbl' }, a.name), h('i', { class: 'vth r', 'data-h': 'r' }));
        const pick = () => { A.pick({ cat: 'msom', maud: a.id }); A.renderVideo(); };
        A.vtGrab(el, { tap: pick, now: (e) => a.id === vid.maud && e.target.dataset?.h, start: (e) => {
          const mode = e.target.dataset?.h || 'm', w = track.getBoundingClientRect().width, x0 = e.clientX, o = { ...a }; let moved = false; const edges = [0, now(), ...spans(clips()).flatMap((g) => [g.s, g.e]), ...(m.marks || []).map((x) => x.t)];
          return { move: (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) moved = true; if (!moved) return; let d = ((ev.clientX - x0) / w) * L; const tol = (8 / w) * L, pts = mode === 'm' ? [o.t, o.t + o.dur] : mode === 'l' ? [o.t] : [o.t + o.dur]; for (const x of edges) for (const p of pts) if (Math.abs(p + d - x) < tol) d = x - p;
            if (mode === 'm') a.t = r3(Math.max(0, o.t + d)); else if (mode === 'l') { d = Math.max(-(o.off || 0), -o.t, Math.min(o.dur - MIN, d)); a.t = r3(o.t + d); a.off = r3((o.off || 0) + d); a.dur = r3(o.dur - d); } else a.dur = r3(Math.max(MIN, Math.min((o.src || o.dur) - (o.off || 0), o.dur + d)));
            el.style.left = pctOf(a.t, L); el.style.width = pctOf(a.dur, L); el.classList.add('drag'); const tt = document.querySelector('#vtTime'); if (tt) tt.textContent = secs(a.t);
          }, end: () => { if (!moved) { pick(); return; } A.pick({ cat: vid.wide ? 'msom' : vid.cat, maud: a.id, ...(vid.wide ? {} : { panel: vid.panel }) }); after(false); } };
        } }); track.append(el);
      }
      out.push(h('div', { class: 'vtrow vtaudio' }, nm('🎙️', k ? `Áudios ${k + 1}` : 'Narração e áudios', open), track));
    });
    out.push(h('div', { class: 'vtrow vtaudio' + (m.baseOn === false ? ' off' : '') }, nm('🎵', 'Música do projeto', open), h('div', { class: 'vttrack' }, h('button', { type: 'button', class: 'vtbar abar k-mix vtbase', style: 'left:0;width:100%', onclick: open }, h('span', { class: 'vtlbl' }, m.baseOn === false ? 'Música desligada · toque para ligar' : `🎵 ${A.videoSource() === 'timeline' ? 'Linha do tempo do Editor' : 'Sons + Música'} · volume ${Math.round((m.baseVol ?? 0.6) * 100)}%${(m.duck ?? 0.7) > 0.01 ? ' · abaixa na fala' : ''}`)))));
    return out;
  }
  /** Miniaturas e ondas: desenha só o pedaço visível, para servir em vídeos longos com muito zoom. */
  let paint = () => {};
  function strips(scroll, grid) {
    let q = 0; const files = new Map(), file = (id) => { if (!files.has(id)) files.set(id, A.mediaFile(id)); return files.get(id); };
    const draw = () => {
      q = 0; if (!grid.isConnected) return; const vw = scroll.getBoundingClientRect();
      for (const el of grid.querySelectorAll('.vtscene, .vtaud')) {
        const r = el.getBoundingClientRect(), x0 = Math.max(0, vw.left - 200 - r.left), x1 = Math.min(r.width, vw.right + 200 - r.left); let cv = el.querySelector('canvas'); if (x1 - x0 < 2) { cv?.remove(); continue; }
        if (!cv) { cv = document.createElement('canvas'); el.prepend(cv); } const W = Math.round(x1 - x0), H = Math.round(r.height), dpr = Math.min(2, devicePixelRatio || 1);
        cv.style.cssText = `left:${x0}px;width:${W}px;height:${H}px`; if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        const scn = el.classList.contains('vtscene'), c = (scn ? clips() : mont().aud || []).find((x) => x.id === el.dataset.id); if (!c) continue; const pps = r.width / c.dur, sp = scn ? c.vspeed || 1 : 1, base = scn ? c.vstart || 0 : c.off || 0;
        const src = (u) => (c.fz != null ? c.fz : c.rev ? base + (c.dur - u) * sp : c.rep && c.srcD ? base + ((u * sp) % Math.max(0.1, c.srcD - base)) : base + u * sp);
        if (scn && c.mediaId) { const tw = Math.max(20, H * Math.max(0.4, Math.min(2.4, (c.sw || 16) / (c.sh || 9)))); for (let k = Math.floor(x0 / tw); k * tw < x1; k++) { const im = thumb(c.mediaId, () => file(c.mediaId), c.kind, src(Math.min(c.dur, ((k + 0.5) * tw) / pps)), again); if (im) g.drawImage(im, k * tw - x0, 0, tw, H); } }
        const ref = scn ? c.som && !c.mute && c.fz == null && c.mediaId : c.ref; if (!ref) continue; if (scn) { g.fillStyle = 'rgba(8,12,24,.55)'; g.fillRect(0, H * 0.62, W, H * 0.38); }
        const pk = peakOf(ref, scn, file); if (!pk) continue; const h0 = scn ? H * 0.36 : H * 0.8, y = scn ? H : H * 0.9; g.fillStyle = scn ? 'rgba(110,231,210,.9)' : 'rgba(255,255,255,.6)';
        for (let x = 0; x < W; x += 2) { const i0 = Math.floor(src((x + x0) / pps) * PPS), i1 = Math.max(i0 + 1, Math.floor(src((x + 2 + x0) / pps) * PPS)); let v = 0; for (let i = Math.min(i0, i1); i < Math.max(i0, i1) && i < pk.length; i++) if (pk[i] > v) v = pk[i]; const hh = Math.min(1, Math.sqrt(v) * (c.vol ?? 1)) * h0; g.fillRect(x, y - hh, 1.4, hh); }
      }
    };
    const again = () => { if (!q) q = requestAnimationFrame(draw); }; paint = again; vid.repaint = again; again(); scroll.addEventListener('scroll', again, { passive: true });
  }
  const pkGot = new Map();
  function peakOf(ref, scn, file) { const k = (scn ? 'm' : 'a') + ref; if (pkGot.has(k)) return pkGot.get(k); pkGot.set(k, null); (scn ? file(ref) : A.audioFile(ref)).then(async (f) => { if (!f) return; pkGot.set(k, await peaks(k === 'm' + ref ? ref : k, f).p); paint(); }).catch(() => {}); return null; }
  function marks(L) { return (mont().marks || []).map((m) => h('button', { type: 'button', class: 'vtmark', style: `left:${pctOf(m.t, L)};--mc:${m.c || '#ffcf3f'}`, title: (m.n || 'Marcador') + ' · ' + fmtTime(m.t) + ' (toque para mudar)', 'aria-label': 'Marcador ' + (m.n || ''), onpointerdown: (e) => e.stopPropagation(), onclick: () => editMark(m) }, h('span', {}, m.n || ''))); }
  function editMark(m) { const inp = h('input', { type: 'text', class: 'title', value: m.n || '', maxlength: 40, placeholder: 'Nome (vira capítulo no YouTube)' }); modal('Marcador em ' + fmtTime(m.t), h('div', {}, inp, color('Cor', m.c || '#ffcf3f', (v) => { m.c = v; })), [{ t: 'Apagar', fn: () => { mont().marks = mont().marks.filter((x) => x !== m); saved(); A.renderVideo(); } }, { t: 'Guardar', primary: true, fn: () => { m.n = inp.value.trim(); saved(); A.renderVideo(); } }]); setTimeout(() => inp.focus(), 50); }
  function mark() { const t = r3(now()), l = (mont().marks ||= []), old = l.find((m) => Math.abs(m.t - t) < 0.1); if (old) { editMark(old); return; } l.push({ t, n: '', c: '#ffcf3f' }); l.sort((a, b) => a.t - b.t); saved(); A.renderVideo(); toast('Marcador em ' + fmtTime(t) + '. Toque nele para dar nome.'); }
  function headButtons(it) {
    const b = (t, tx, tip, fn, x = '') => h('button', { type: 'button', class: 'chip small ' + x, title: tip, 'aria-label': tip, onclick: fn }, t, h('span', { class: 'bbtxt' }, ' ' + tx));
    return [it ? null : b('✂️', 'Cortar', 'Corta no cursor (S)', split, 'cutbtn'), it ? null : b('🗑', 'Apagar', 'Apaga a cena ou o áudio escolhido (Delete)', () => delCur()), b('🚩', 'Marcar', 'Põe um marcador no cursor (M)', mark)].filter(Boolean);
  }
  function delCur() { const a = curAud(); if (a && vid.cat === 'msom') { dropAud(a); return true; } if (vid.cat !== 'cenas' || !clips().some((c) => c.id === vid.clip)) { toast('Toque numa cena para escolher qual apagar.'); return false; } removeScene(cur()); return true; }
  function onKey(e, mod) {
    const k = e.key.toLowerCase(), free = !vid.sel && !vid.asel;
    if (!mod && k === 'm') { mark(); return true; } if (!mod && k === 'k') { A.previewPause(); return true; } if (!mod && k === 'l') { if (!A.previewPlaying()) A.previewPlayFrom(now()); else A.seekTo(now() + 2); return true; } if (!mod && k === 'j') { A.seekTo(now() - 2); return true; }
    if (!mod && (k === '[' || k === ']')) { trimTo(k === '[' ? 'l' : 'r'); return true; } if (!free) return false;
    if (!mod && k === 's') { split(); return true; } if (k === 'delete' || k === 'backspace') { delCur(); return true; } if (mod && k === 'd') { if (vid.cat === 'cenas') dupScene(cur()); return true; }
    return false;
  }
  return { addMedia, swapMedia, dropScene: (c) => { if (clips().length === 1) stop(true).then(() => { delete bg().mont.clips; saved(); }); else { const b = spans(clips()); clips().splice(clips().indexOf(c), 1); follow(b, A.state.scene); } }, edges: () => spans(clips()).flatMap((g) => [g.s, g.e]).concat((mont().marks || []).map((m) => m.t)),
    audioRows, sceneRow, marks, strips, headButtons, scenesPanel, soundPanel, autoPanel, lookPanel, onKey, akBlock, start, stop, split, pickFiles, record, useTemplate, TEMPLATES, mark, cur };
}
