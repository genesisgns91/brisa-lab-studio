// Fundo do vídeo: imagem, GIF animado ou clipe de vídeo, sempre em loop circular.
// O tempo do fundo é ajustado para caber um número inteiro de ciclos no loop do áudio.
const TAU = Math.PI * 2;

/**
 * v2.3.1: lê quadros de um vídeo nos tempos pedidos (na ordem dos índices), também de trás para a frente.
 * Para voltar um quadro, o decodificador precisa recomeçar do quadro-chave anterior: pedir um por um no
 * "vai e volta" relia dezenas de quadros a cada imagem (15 a 50× mais lento). Aqui os trechos que voltam são
 * lidos em blocos para a frente e entregues ao contrário. `chunk` diz de quantos em quantos quadros isso acontece.
 */
export function canvasReader(MB, track, dim, ts, soft = false) {
  const runs = []; // trechos: { a, z, rev }
  for (let i = 0; i < ts.length;) {
    let z = i + 1; while (z < ts.length && ts[z] >= ts[z - 1]) z++;
    let r = i + 1; while (r < ts.length && ts[r] <= ts[r - 1]) r++;
    const rev = r - i > 2 && r > z; if (rev) z = r;
    const last = runs[runs.length - 1];
    // o decodificador já trata sozinho uma volta ao começo: trechos para a frente seguidos ficam juntos
    if (!rev && last && !last.rev) last.z = z; else runs.push({ a: i, z, rev });
    i = z;
  }
  const back = runs.some((r) => r.rev);
  // quantos quadros guardar por bloco: até ~400 MB de imagem
  const CH = back ? Math.max(8, Math.min(90, Math.floor(400e6 / (dim.width * dim.height * 4)))) : 0;
  const sink = new MB.CanvasSink(track, { ...dim, poolSize: back ? CH + 2 : 2, ...(soft ? { decoderOptions: { hardwareAcceleration: 'prefer-software' } } : {}) });
  let ri = 0, it = null, last = null, buf = null, b0 = -1, b1 = -1;
  return {
    chunk: CH,
    /** Precisa ser chamado com i = 0, 1, 2… */
    next: async (i) => {
      while (ri < runs.length && i >= runs[ri].z) { await it?.return?.(); it = null; buf = null; b1 = -1; ri++; }
      const r = runs[ri]; if (!r) return last;
      if (!r.rev) {
        it ||= sink.canvasesAtTimestamps(ts.slice(r.a, r.z));
        const x = (await it.next()).value; if (x) last = x.canvas; return last;
      }
      if (i >= b1) {
        b0 = i; b1 = Math.min(r.z, i + CH); buf = [];
        for await (const x of sink.canvasesAtTimestamps(ts.slice(b0, b1).reverse())) buf.push(x?.canvas || buf[buf.length - 1] || null);
        buf.reverse();
      }
      last = buf[i - b0] || last; return last;
    },
    close() { it?.return?.(); buf = null; },
  };
}

export class Background {
  static live = false; // a prévia está tocando? (a tela do Vídeo liga e desliga)
  static all = new Set();
  constructor() { this.kind = 'none'; this.name = ''; }

  async load(file) {
    this.dispose();
    this.cache = null;
    this.file = file;
    this.name = file.name || 'mídia';
    const type = file.type || '';
    if (type === 'image/gif' || /\.gif$/i.test(this.name)) {
      if ('ImageDecoder' in globalThis) {
        try { await this.loadGif(file); return this; } catch (e) { console.warn('GIF como imagem fixa', e); }
      }
      const img = await createImageBitmap(file);
      if (this.file !== file) { img.close?.(); return this; }
      this.img = img; this.w = img.width; this.h = img.height; this.kind = 'image'; return this;
    }
    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(this.name)) {
      await this.loadVideo(file); return this;
    }
    const img = await createImageBitmap(file);
    if (this.file !== file) { img.close?.(); return this; } // trocaram de mídia enquanto esta abria
    this.img = img; this.w = img.width; this.h = img.height;
    this.kind = 'image';
    return this;
  }

  async loadGif(file) {
    const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif' });
    await dec.tracks.ready;
    const count = Math.min(dec.tracks.selectedTrack.frameCount, 400);
    const frames = [], times = [];
    let t = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      const d = Math.max(0.02, (image.duration || 100000) / 1e6);
      frames.push(await createImageBitmap(image));
      times.push(t); t += d;
      image.close();
      if (this.file !== file) { frames.forEach((f) => f.close?.()); dec.close(); return; } // trocaram de mídia
    }
    dec.close();
    this.frames = frames; this.times = times;
    this.D = t;
    this.kind = this.frames.length > 1 ? 'gif' : 'image';
    if (this.kind === 'image') this.img = this.frames[0];
    this.w = this.frames[0].width; this.h = this.frames[0].height;
  }

  async loadVideo(file) {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('Não consegui abrir este vídeo.')); }).catch((e) => { URL.revokeObjectURL(url); throw e; });
    // gravações do navegador (WebM) vêm sem duração: ir até o fim faz o navegador descobrir
    if (!Number.isFinite(v.duration)) {
      await new Promise((res) => { const fin = () => { clearTimeout(tm); v.ondurationchange = null; res(); }; const tm = setTimeout(fin, 4000); v.ondurationchange = () => { if (Number.isFinite(v.duration)) fin(); }; v.currentTime = 1e9; });
      if (!Number.isFinite(v.duration)) { URL.revokeObjectURL(url); throw new Error('Não consegui descobrir a duração deste vídeo.'); }
      v.currentTime = 0;
    }
    if (this.file !== file) { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); return; } // trocaram de mídia enquanto esta abria
    this.video = v; this.url = url; this.kind = 'video';
    this.D = v.duration; this.w = v.videoWidth; this.h = v.videoHeight;
    v.play().catch(() => {});
  }

  /** Ajustes de vídeo/GIF vindos do fundo (loop, velocidade, corte). */
  get vo() {
    const o = this.opts || {};
    const D = this.D || 0;
    const s0 = Math.max(0, Math.min(D - 0.2, o.vstart || 0));
    const s1 = o.vend > s0 + 0.2 ? Math.min(D, o.vend) : D;
    return { s0, s1, sp: Math.max(0.1, o.vspeed || 1), pp: o.vloop === 'pingpong' };
  }
  get edited() { const o = this.opts || {}; return this.forceCache || (o.vramp && o.vramp !== 'nenhuma') || o.vloop === 'pingpong' || (o.vspeed && o.vspeed !== 1) || o.vstart > 0 || o.vend > 0; }

  /**
   * Mapeia o tempo do loop t para o tempo da mídia (ciclos inteiros, o vídeo fecha o loop).
   * Devolve { a, b, w }: a = tempo principal; b (opcional) = tempo do fim do ciclo anterior,
   * desenhado por baixo enquanto a entra com opacidade w (emenda suave no modo normal).
   */
  mapTime(t, L) {
    if (!this.D) return { a: 0, b: null, w: 1 };
    const { s0, s1, sp, pp } = this.vo;
    const Ds = (s1 - s0) / sp;
    if (pp) {
      const Dc = 2 * Ds, k = Math.max(1, Math.round(L / Dc));
      const u = this.warp((((t / L) * k * Dc) % Dc + Dc) % Dc, Dc);
      return { a: u < Ds ? s0 + u * sp : s1 - (u - Ds) * sp, b: null, w: 1 };
    }
    const xf = this.opts?.xf ?? 1.2;
    const F = this.kind === 'video' || this.kind === 'gif' ? Math.min(xf, Ds * 0.4) : 0;
    const Dc = Ds - F, k = Math.max(1, Math.round(L / Dc));
    const x0 = (((t / L) * k * Dc) % Dc + Dc) % Dc;
    const u = this.warp(x0, Dc);
    // r = velocidade da mídia neste instante (segundos da mídia por segundo do loop), para tocar o vídeo original na prévia
    const r = sp * (k * Dc / L) * this.warpRate(x0 / Dc);
    if (u < F) return { a: s0 + u * sp, b: s0 + (Dc + u) * sp, w: Math.sin((u / F) * Math.PI / 2) ** 2, r };
    return { a: s0 + u * sp, b: null, w: 1, r };
  }

  /** Derivada da rampa de velocidade (1 = velocidade constante). */
  warpRate(x) {
    const kind = this.opts?.vramp; if (!kind || kind === 'nenhuma') return 1;
    const a = Math.max(0, Math.min(0.92, this.opts.vrampAmt ?? 0.6));
    if (kind === 'lentoMeio') return 1 + a * Math.cos(TAU * x);
    if (kind === 'rapidoMeio') return 1 - a * Math.cos(TAU * x);
    if (kind === 'acelerar') return (1 - a) + 2 * a * x;
    if (kind === 'desacelerar') return (1 + a) - 2 * a * x;
    if (kind === 'pulsos') return 1 + a * Math.cos(2 * TAU * x);
    return 1;
  }

  /**
   * v1.73: a prévia usa o próprio vídeo (qualidade original) em vez de quadros pequenos.
   * Parado: vai até o quadro exato do cursor. Tocando: toca na velocidade certa e só corrige se escorregar.
   */
  syncEl(v, target, playing, rate) {
    if (!v) return;
    if (!v.__brisaSeek) { v.__brisaSeek = true; v.addEventListener('seeked', () => Background.onFrame?.()); }
    if (v.loop) v.loop = false; // o loop é feito aqui (corte, velocidade e ciclos inteiros)
    if (playing) {
      const r = Math.max(0.0625, Math.min(16, rate || 1));
      if (Math.abs(v.playbackRate - r) > 0.01) v.playbackRate = r;
      if (v.paused) v.play().catch(() => {});
      if (!v.seeking && Math.abs(v.currentTime - target) > 0.3 * Math.max(1, r)) v.currentTime = target;
    } else {
      if (!v.paused) v.pause();
      if (!v.seeking && Math.abs(v.currentTime - target) > 0.015) v.currentTime = target;
    }
  }
  /**
   * v1.75: dois tocadores do mesmo vídeo, para o loop não piscar. No fim de cada volta, um continua até o
   * fim (some aos poucos) enquanto o outro, já esperando no começo, entra por cima. Ninguém precisa
   * "pular" de volta para o começo (o pulo é que fazia a imagem travar/piscar ao reiniciar).
   */
  syncPair(m, playing) {
    Background.all.add(this);
    if (!this.video2 && this.url) {
      const v = document.createElement('video');
      v.src = this.url; v.muted = true; v.playsInline = true; v.preload = 'auto';
      this.video2 = v;
    }
    const vs = [this.video, this.video2].filter(Boolean);
    let ia = 0;
    if (vs.length > 1 && Math.abs(vs[1].currentTime - m.a) < Math.abs(vs[0].currentTime - m.a)) ia = 1;
    const ea = vs[ia], eb = vs[1 - ia] || null;
    this.syncEl(ea, m.a, playing, m.r);
    if (eb) {
      if (m.b != null) this.syncEl(eb, m.b, playing, m.r);
      else this.syncEl(eb, this.vo.s0, false); // espera parado no começo da próxima volta
    }
    return { ea, eb: m.b != null ? eb : null };
  }
  /** Pausa o vídeo (quando ele não aparece na prévia), para não gastar bateria à toa. */
  rest() { for (const v of [this.video, this.video2]) if (v && !v.paused) v.pause(); }
  static pauseAll() { for (const b of Background.all) b.rest(); }

  /** Rampa de velocidade: deforma o tempo dentro do ciclo (começa e termina no mesmo ponto, o loop continua fechando). */
  warp(u, Dc) {
    const kind = this.opts?.vramp; if (!kind || kind === 'nenhuma' || !Dc) return u;
    const a = Math.max(0, Math.min(0.92, this.opts.vrampAmt ?? 0.6)), x = u / Dc;
    let w = x;
    if (kind === 'lentoMeio') w = x + (a * Math.sin(TAU * x)) / TAU;
    else if (kind === 'rapidoMeio') w = x - (a * Math.sin(TAU * x)) / TAU;
    else if (kind === 'acelerar') w = (1 - a) * x + a * x * x;
    else if (kind === 'desacelerar') w = (1 + a) * x - a * x * x;
    else if (kind === 'pulsos') w = x + (a * Math.sin(2 * TAU * x)) / (2 * TAU);
    return Math.max(0, Math.min(Dc - 1e-4, w * Dc));
  }

  /**
   * Estabilização: mede quanto a imagem anda entre quadros (busca do melhor encaixe em tons de cinza),
   * suaviza o caminho e guarda a correção. Só desloca e amplia um pouco a imagem (não deforma).
   */
  async analyzeStab() {
    if (this.kind !== 'video' || !this.file) return null;
    const key = this.file.name + ':' + this.file.size;
    if (this.stab?.key === key) return this.stab;
    if (this.stabBusy) return this.stabBusy;
    const file = this.file;
    this.stabBusy = (async () => {
      const MB = await import('../../vendor/mediabunny.min.mjs');
      const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
      const track = await input.getPrimaryVideoTrack();
      const SW = 160, SH = Math.max(40, Math.round(160 * this.h / this.w));
      const sink = new MB.CanvasSink(track, { width: SW, height: SH, fit: 'fill', poolSize: 1 });
      const fps = Math.max(4, Math.min(15, 900 / Math.max(1, this.D)));
      const first = (await track.getFirstTimestamp?.()) || 0;
      const ts = []; for (let x = 0; x < this.D; x += 1 / fps) ts.push(first + x);
      const g = document.createElement('canvas'); g.width = SW; g.height = SH;
      const gx = g.getContext('2d', { willReadFrequently: true });
      const R = 6, B = 8;
      let prev = null; const px = [0], py = [0];
      for await (const c of sink.canvasesAtTimestamps(ts)) {
        if (this.file !== file) { input.dispose?.(); return null; }
        if (!c) { if (prev) { px.push(px.at(-1)); py.push(py.at(-1)); } continue; }
        gx.drawImage(c.canvas, 0, 0, SW, SH);
        const d = gx.getImageData(0, 0, SW, SH).data, cur = new Uint8Array(SW * SH);
        for (let i = 0, j = 0; j < cur.length; i += 4, j++) cur[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
        if (prev) {
          let best = Infinity, bx = 0, by = 0;
          for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
            let sad = 0;
            for (let y = B; y < SH - B; y += 2) { const ro = y * SW, rc = (y + dy) * SW + dx; for (let x = B; x < SW - B; x += 2) sad += Math.abs(prev[ro + x] - cur[rc + x]); }
            if (sad < best) { best = sad; bx = dx; by = dy; }
          }
          px.push(px.at(-1) + bx); py.push(py.at(-1) + by);
        }
        prev = cur;
      }
      input.dispose?.();
      const n = px.length;
      const res = { key, fps, n, cx: new Float32Array(n), cy: new Float32Array(n), max: 0 };
      const win = Math.max(2, Math.round(fps * 1.5));
      for (let i = 0; i < n; i++) {
        let sx = 0, sy = 0, k = 0;
        for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) { sx += px[j]; sy += py[j]; k++; }
        res.cx[i] = (sx / k - px[i]) / SW; res.cy[i] = (sy / k - py[i]) / SH;
        res.max = Math.max(res.max, Math.abs(res.cx[i]), Math.abs(res.cy[i]));
      }
      res.max = Math.min(0.12, res.max);
      this.stab = res; return res;
    })().catch((e) => { console.warn('estabilizar', e); return null; }).finally(() => { this.stabBusy = null; });
    return this.stabBusy;
  }
  /** Correção da tremida no tempo src da mídia: { dx, dy, z } em fração da imagem. */
  stabAt(src) {
    const o = this.opts || {};
    if (!o.stab || this.kind !== 'video') return null;
    if (!this.stab) { this.analyzeStab(); return null; }
    const st = this.stab, f = Math.max(0, Math.min(st.n - 1, src * st.fps)), i = Math.floor(f), k = f - i, j = Math.min(st.n - 1, i + 1);
    const A = o.stabAmt ?? 0.8, lim = st.max;
    const cl = (v) => Math.max(-lim, Math.min(lim, v));
    return { dx: cl(st.cx[i] * (1 - k) + st.cx[j] * k) * A, dy: cl(st.cy[i] * (1 - k) + st.cy[j] * k) * A, z: 1 + 2 * lim * A };
  }

  /** Som do próprio vídeo, já no tempo do loop (mesmos ciclos, velocidade e emendas do vídeo). */
  async audioLoop(L, sr, vol = 1) {
    if (this.kind !== 'video' || !this.file) return null;
    let ab;
    try { ab = await new OfflineAudioContext(2, 1, sr).decodeAudioData(await this.file.arrayBuffer()); } catch { return null; }
    if (!ab || !ab.length) return null;
    const n = Math.round(L * sr), l = new Float32Array(n), r = new Float32Array(n);
    const c0 = ab.getChannelData(0), c1 = ab.numberOfChannels > 1 ? ab.getChannelData(1) : c0, N = c0.length, sr0 = ab.sampleRate;
    const at = (ch, s) => { const f = Math.max(0, Math.min(N - 1.001, s * sr0)), i = f | 0, k = f - i; return ch[i] * (1 - k) + ch[i + 1] * k; };
    for (let i = 0; i < n; i++) {
      const m = this.mapTime(i / sr, L);
      let a = at(c0, m.a), b = at(c1, m.a);
      if (m.b != null) { const w = m.w; a = a * w + at(c0, m.b) * (1 - w); b = b * w + at(c1, m.b) * (1 - w); }
      l[i] = a * vol; r[i] = b * vol;
    }
    return [l, r];
  }

  gifFrameAt(src) {
    let lo = 0, hi = this.times.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.times[mid] <= src) lo = mid; else hi = mid - 1; }
    return this.frames[lo];
  }
  gifFrame(t, L) { return this.gifFrameAt(this.mapTime(t, L).a); }

  /** Quadros pequenos do trecho escolhido, para a prévia tocar ida e volta, mais lento ou mais rápido. */
  async buildCache() {
    const { s0, s1 } = this.vo;
    const key = s0.toFixed(2) + ':' + s1.toFixed(2);
    if (this.cache?.key === key || this.building === key) return;
    this.building = key;
    const file = this.file;
    try {
      const MB = await import('../../vendor/mediabunny.min.mjs');
      const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
      const track = await input.getPrimaryVideoTrack();
      // v1.75: quadros do tamanho da prévia sempre que couber na memória (~190 MB; metade para vídeos por cima
      // e mídias da sequência). Antes eram 480 px fixos, e o "vai e volta" ficava borrado.
      const fps = Math.max(8, Math.min(30, 240 / (s1 - s0)));
      const n = Math.max(1, Math.ceil((s1 - s0) * fps)), budget = (this.forceCache ? 24e6 : 48e6) / n;
      const sc = Math.min(1, 960 / Math.max(this.w, this.h), Math.sqrt(budget / (this.w * this.h)));
      const sink = new MB.CanvasSink(track, { width: Math.max(2, Math.round(this.w * sc)), height: Math.max(2, Math.round(this.h * sc)), fit: 'fill', poolSize: 0 });
      const first = (await track.getFirstTimestamp?.()) || 0;
      const ts = []; for (let x = s0; x < s1; x += 1 / fps) ts.push(first + Math.min(x, this.D - 0.001));
      const frames = [];
      for await (const c of sink.canvasesAtTimestamps(ts)) { if (this.file !== file) return; frames.push(c?.canvas || frames[frames.length - 1]); }
      input.dispose?.();
      if (this.file === file && this.building === key) this.cache = { key, s0, fps, frames: frames.filter(Boolean) };
    } catch (e) { console.warn('prévia do vídeo editado', e); }
    if (this.building === key) this.building = null;
  }
  cacheFrame(src) {
    const c = this.cache; if (!c?.frames.length) return null;
    return c.frames[Math.max(0, Math.min(c.frames.length - 1, Math.round((src - c.s0) * c.fps)))];
  }

  /** Para a prévia: devolve [{img, a}] a desenhar. */
  previewLayers(t, L, q) {
    if (this.kind === 'image') return [{ img: this.img, a: 1 }];
    if (this.kind === 'gif') {
      const m = this.mapTime(t, L);
      return m.b != null ? [{ img: this.gifFrameAt(m.b), a: 1 }, { img: this.gifFrameAt(m.a), a: m.w }] : [{ img: this.gifFrameAt(m.a), a: 1 }];
    }
    if (this.kind === 'video') {
      const m = this.mapTime(t, L), live = Background.live && !q?.still;
      // só "ida e volta" tocando precisa dos quadros pequenos (o navegador não toca vídeo de trás para frente)
      if (live && this.vo.pp) {
        const { s0, s1 } = this.vo;
        if (this.cache?.key !== s0.toFixed(2) + ':' + s1.toFixed(2)) this.buildCache();
        const a = this.cacheFrame(m.a);
        if (a) { this.rest(); return [{ img: a, a: 1, st: this.stabAt(m.a) }]; }
      }
      if (!q?.still) {
        const { ea, eb } = this.syncPair(m, live);
        const A = ea?.readyState >= 2 ? ea : null, B = eb?.readyState >= 2 ? eb : null;
        if (A && B) return [{ img: B, a: 1, st: this.stabAt(m.b) }, { img: A, a: m.w, st: this.stabAt(m.a) }];
        if (A || B) return [{ img: A || B, a: 1, st: this.stabAt(m.a) }];
      }
      if (this.video?.readyState >= 2) return [{ img: this.video, a: 1, st: this.stabAt(this.video.currentTime) }];
      const c = this.cacheFrame(m.a); if (c) return [{ img: c, a: 1, st: this.stabAt(m.a) }];
    }
    return [];
  }

  /** Prepara a leitura quadro a quadro para exportação (vídeo usa Mediabunny). */
  async exportReader(MB, L, frameTimes, size) {
    if (this.kind !== 'video') return { next: async (i) => this.previewLayers(frameTimes[i], L), close() {} };
    if (this.opts?.stab) await this.analyzeStab();
    const input = new MB.Input({ source: new MB.BlobSource(this.file), formats: MB.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('O clipe não tem trilha de vídeo.');
    // mantém a proporção original (o enquadramento, giro e zoom são feitos no desenho)
    const sc = Math.min(1, (Math.max(size.w, size.h) * 1.25) / Math.min(this.w, this.h));
    const dim = { width: Math.round(this.w * sc / 2) * 2, height: Math.round(this.h * sc / 2) * 2, fit: 'fill' };
    const start = (await track.getFirstTimestamp?.()) || 0;
    const maps = frameTimes.map((t) => this.mapTime(t, L));
    const tsA = maps.map((m) => start + Math.min(m.a, this.D - 0.001));
    const tsB = maps.filter((m) => m.b != null).map((m) => start + Math.min(m.b, this.D - 0.001));
    const rA = canvasReader(MB, track, dim, tsA, size.soft), rB = tsB.length ? canvasReader(MB, track, dim, tsB, size.soft) : null;
    let kB = 0;
    return {
      chunk: rA.chunk,
      next: async (i) => {
        const m = maps[i], ca = await rA.next(i);
        if (m.b != null && rB) {
          const b = await rB.next(kB++);
          return [b ? { img: b, a: 1, st: this.stabAt(m.b) } : null, ca ? { img: ca, a: m.w, st: this.stabAt(m.a) } : null].filter(Boolean);
        }
        return ca ? [{ img: ca, a: 1, st: this.stabAt(m.a) }] : [];
      },
      close() { rA.close(); rB?.close(); input.dispose?.(); },
    };
  }

  /** v2.3.1: cópia só para exportar: fecha os tocadores da prévia (o arquivo é lido direto). */
  forExport() {
    for (const k of ['video', 'video2']) { const v = this[k]; if (v) { v.pause(); v.removeAttribute('src'); v.load(); } this[k] = null; }
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    Background.all.delete(this); return this;
  }

  dispose() {
    Background.all.delete(this);
    for (const v of [this.video, this.video2]) if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    if (this.url) URL.revokeObjectURL(this.url);
    this.frames?.forEach((f) => f.close?.());
    this.img?.close?.();
    Object.assign(this, { kind: 'none', video: null, video2: null, url: null, frames: null, img: null, D: 0, cache: null, building: null, file: null, stab: null });
  }
}

/**
 * Sequência de várias mídias no fundo. Cada mídia ocupa uma parte do loop (clip.f = fatia),
 * com transição suave entre elas e também do fim para o começo (o loop fecha sem emenda).
 */
export class BgSeq {
  constructor() { this.items = new Map(); this.clips = []; this.kind = 'seq'; this.name = 'Sequência'; }
  /** clips: [{id, mediaId, f, ...edição}]; getFile(mediaId) → File; base() → opções gerais do fundo. */
  async sync(clips, getFile, base) {
    this.clips = clips; this.base = base;
    const keep = new Set();
    for (const c of clips) {
      keep.add(c.id);
      let it = this.items.get(c.id);
      if (it && it.mediaId === c.mediaId && it.kind !== 'none') continue;
      it?.dispose();
      it = new Background(); it.mediaId = c.mediaId; it.forceCache = true;
      this.items.set(c.id, it);
      try { const f = await getFile(c.mediaId); if (f) await it.load(f); } catch (e) { console.warn('mídia da sequência', e); }
    }
    for (const [id, it] of this.items) if (!keep.has(id)) { it.dispose(); this.items.delete(id); }
    // a edição de cada mídia fica no próprio clip (o objeto pode ter sido trocado pelo desfazer)
    for (const c of clips) { const it = this.items.get(c.id); if (it) Object.defineProperty(it, 'opts', { configurable: true, get: () => ({ ...base(), ...c }) }); }
  }
  get kindOk() { return this.clips.length > 0; }
  segs(L) {
    const tot = this.clips.reduce((a, c) => a + Math.max(0.01, c.f || 1), 0) || 1;
    let s = 0;
    return this.clips.map((c) => { const len = (Math.max(0.01, c.f || 1) / tot) * L; const seg = { c, s, e: s + len, len }; s += len; return seg; });
  }
  xf(segs) { const x = this.base?.().xf ?? 1.2; return Math.max(0, Math.min(x, ...segs.map((g) => g.len * 0.8))); }
  /** Quais mídias aparecem no tempo t: [{seg, u (tempo dentro da mídia), a (opacidade), tr (transição)}], a de baixo primeiro. */
  plan(t, L) {
    const segs = this.segs(L), n = segs.length; if (!n) return [];
    const X = this.xf(segs);
    let i = segs.findIndex((g) => t >= g.s && t < g.e); if (i < 0) i = t < 0 ? 0 : n - 1;
    const g = segs[i];
    if (n > 1 && X > 0.01 && t - g.s < X / 2) {
      const j = (i - 1 + n) % n, p = segs[j];
      return this.trans(p, i === 0 ? t + L - p.s : t - p.s, g, t - g.s, (t - g.s + X / 2) / X);
    }
    if (n > 1 && X > 0.01 && g.e - t < X / 2) {
      const j = (i + 1) % n, q = segs[j];
      return this.trans(g, t - g.s, q, i === n - 1 ? t - L - q.s : t - q.s, (t - g.e + X / 2) / X);
    }
    return [{ seg: g, u: t - g.s, a: 1 }];
  }
  /** Transição entre a mídia que sai (A) e a que entra (B); p vai de 0 a 1. */
  trans(A, ua, B, ub, p) {
    p = Math.max(0, Math.min(1, p));
    const e = Math.sin(p * Math.PI / 2) ** 2, peak = 1 - Math.abs(2 * p - 1);
    const kind = B.c.tr && B.c.tr !== 'padrao' ? B.c.tr : this.base?.().tr || 'suave';
    const out = (a, tr) => ({ seg: A, u: ua, a, tr }), inn = (a, tr) => ({ seg: B, u: ub, a, tr });
    switch (kind) {
      case 'escurecer': case 'clarear': { const fl = { c: kind === 'clarear' ? '#ffffff' : '#000000', a: Math.sin(peak * Math.PI / 2) }; return [p < 0.5 ? out(1, { fl }) : inn(1, { fl })]; }
      case 'zoom': return [out(1, { sc: 1 + e * 0.6 }), inn(e, { sc: 1.35 - 0.35 * e })];
      case 'esquerda': return [out(1, { dx: -e }), inn(1, { dx: 1 - e })];
      case 'direita': return [out(1, { dx: e }), inn(1, { dx: e - 1 })];
      case 'cima': return [out(1, { dy: -e }), inn(1, { dy: 1 - e })];
      case 'baixo': return [out(1, { dy: e }), inn(1, { dy: e - 1 })];
      case 'desfoque': return [out(1, { blur: peak }), inn(e, { blur: peak })];
      case 'girar': return [out(1, { rot: e * 0.6, sc: 1 + e * 0.4 }), inn(e, { rot: -(1 - e) * 0.6, sc: 1.4 - 0.4 * e })];
      case 'cortina': return [out(1), inn(1, { wipe: e })];
      case 'circulo': return [out(1), inn(1, { iris: e })];
      case 'corte': return [p < 0.5 ? out(1) : inn(1)];
      case 'cortinaEsq': return [out(1), inn(1, { clip: { k: 'wipe', p: e, dir: 'l' } })];
      case 'cortinaCima': return [out(1), inn(1, { clip: { k: 'wipe', p: e, dir: 'u' } })];
      case 'cortinaBaixo': return [out(1), inn(1, { clip: { k: 'wipe', p: e, dir: 'd' } })];
      case 'diagonal': return [out(1), inn(1, { clip: { k: 'diag', p: e } })];
      case 'abrir': return [out(1), inn(1, { clip: { k: 'abrir', p: e } })];
      case 'quadrado': return [out(1), inn(1, { clip: { k: 'box', p: e } })];
      case 'losango': return [out(1), inn(1, { clip: { k: 'losango', p: e } })];
      case 'coracao': return [out(1), inn(1, { clip: { k: 'coracao', p: e } })];
      case 'estrela': return [out(1), inn(1, { clip: { k: 'estrela', p: e } })];
      case 'relogio': return [out(1), inn(1, { clip: { k: 'relogio', p: e } })];
      case 'persiana': return [out(1), inn(1, { clip: { k: 'persiana', p: e } })];
      case 'listras': return [out(1), inn(1, { clip: { k: 'listras', p: e } })];
      case 'xadrez': return [out(1), inn(1, { clip: { k: 'xadrez', p } })];
      case 'zoomOut': return [out(1, { sc: 1 - e * 0.35 }), inn(e, { sc: 0.6 + 0.4 * e })];
      case 'chicote': return [out(1, { dx: -e * 1.2, blur: peak * 1.4 }), inn(1, { dx: 1.2 * (1 - e), blur: peak * 1.4 })];
      case 'giro360': return [out(1, { rot: e * Math.PI, sc: 1 - e * 0.5 }), inn(e, { rot: -(1 - e) * Math.PI, sc: 0.5 + 0.5 * e })];
      case 'zoomDesfoque': return [out(1, { sc: 1 + e * 0.8, blur: peak * 1.5 }), inn(e, { sc: 1.5 - 0.5 * e, blur: peak * 1.5 })];
      case 'glitch': { const k = Math.floor(p * 14), j = Math.sin(k * 91.7) * 0.06 * peak; const fl = { c: k % 2 ? '#ff2a6d' : '#05d9e8', a: peak * 0.25 }; return [p < 0.5 ? out(1, { dx: j, fl }) : inn(1, { dx: -j, fl })]; }
      case 'flashCor': { const fl = { c: '#ff9ad5', a: Math.sin(peak * Math.PI / 2) }; return [p < 0.5 ? out(1, { fl }) : inn(1, { fl })]; }
      case 'queimar': { const fl = { c: '#ff8a2a', a: Math.sin(peak * Math.PI / 2) * 0.85 }; return [out(1, { fl, sc: 1 + e * 0.1 }), inn(e, { fl })]; }
      default: return [out(1), inn(e)];
    }
  }
  previewLayers(t, L, q) {
    const out = [], used = new Set();
    for (const p of this.plan(t, L)) {
      const it = this.items.get(p.seg.c.id); if (!it || it.kind === 'none') continue;
      used.add(it);
      const o = it.opts;
      for (const l of it.previewLayers(p.u, p.seg.len, q)) if (l?.img) out.push({ img: l.img, a: l.a * p.a, o, tr: p.tr, st: l.st });
    }
    // as mídias que não aparecem agora ficam paradas (menos trabalho para o aparelho)
    if (!q?.still) for (const it of this.items.values()) if (!used.has(it)) it.rest();
    return out;
  }
  async exportReader(MB, L, frameTimes, size) {
    const plans = frameTimes.map((t) => this.plan(t, L));
    const readers = new Map();
    for (const c of this.clips) {
      const it = this.items.get(c.id); if (!it || it.kind === 'none') continue;
      const local = []; let len = 0;
      for (const pl of plans) for (const p of pl) if (p.seg.c.id === c.id) { local.push(p.u); len = p.seg.len; }
      if (!local.length) continue;
      readers.set(c.id, { it, r: await it.exportReader(MB, len, local, size), k: 0 });
    }
    return {
      get chunk() { return Math.max(0, ...[...readers.values()].map((R) => R.r.chunk || 0)); },
      next: async (i) => {
        const out = [];
        for (const p of plans[i]) {
          const R = readers.get(p.seg.c.id); if (!R) continue;
          const ls = await R.r.next(R.k++), o = R.it.opts;
          for (const l of ls) if (l?.img) out.push({ img: l.img, a: l.a * p.a, o, tr: p.tr, st: l.st });
        }
        return out;
      },
      close() { for (const R of readers.values()) R.r.close(); },
    };
  }
  forExport() { for (const it of this.items.values()) it.forExport(); return this; }
  dispose() { for (const it of this.items.values()) it.dispose(); this.items.clear(); this.clips = []; }
}
