// Fundo do vídeo: imagem, GIF animado ou clipe de vídeo, sempre em loop circular.
// O tempo do fundo é ajustado para caber um número inteiro de ciclos no loop do áudio.

export class Background {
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
      const img = await createImageBitmap(file); this.img = img; this.w = img.width; this.h = img.height; this.kind = 'image'; return this;
    }
    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(this.name)) {
      await this.loadVideo(file); return this;
    }
    const img = await createImageBitmap(file);
    this.img = img; this.w = img.width; this.h = img.height;
    this.kind = 'image';
    return this;
  }

  async loadGif(file) {
    const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif' });
    await dec.tracks.ready;
    const count = Math.min(dec.tracks.selectedTrack.frameCount, 400);
    this.frames = []; this.times = [];
    let t = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      const d = Math.max(0.02, (image.duration || 100000) / 1e6);
      this.frames.push(await createImageBitmap(image));
      this.times.push(t); t += d;
      image.close();
    }
    dec.close();
    this.D = t;
    this.kind = this.frames.length > 1 ? 'gif' : 'image';
    if (this.kind === 'image') this.img = this.frames[0];
    this.w = this.frames[0].width; this.h = this.frames[0].height;
  }

  async loadVideo(file) {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('Não consegui abrir este vídeo.')); });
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
  get edited() { const o = this.opts || {}; return o.vloop === 'pingpong' || (o.vspeed && o.vspeed !== 1) || o.vstart > 0 || o.vend > 0; }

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
      const u = (((t / L) * k * Dc) % Dc + Dc) % Dc;
      return { a: u < Ds ? s0 + u * sp : s1 - (u - Ds) * sp, b: null, w: 1 };
    }
    const F = this.kind === 'video' ? Math.min(1.2, Ds * 0.2) : 0;
    const Dc = Ds - F, k = Math.max(1, Math.round(L / Dc));
    const u = (((t / L) * k * Dc) % Dc + Dc) % Dc;
    if (u < F) return { a: s0 + u * sp, b: s0 + (Dc + u) * sp, w: Math.sin((u / F) * Math.PI / 2) ** 2 };
    return { a: s0 + u * sp, b: null, w: 1 };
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
      const sc = Math.min(1, 480 / Math.max(this.w, this.h));
      const sink = new MB.CanvasSink(track, { width: Math.round(this.w * sc), height: Math.round(this.h * sc), fit: 'fill', poolSize: 0 });
      const fps = Math.max(4, Math.min(24, 360 / (s1 - s0)));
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
  previewLayers(t, L) {
    if (this.kind === 'image') return [{ img: this.img, a: 1 }];
    if (this.kind === 'gif') {
      const m = this.mapTime(t, L);
      return m.b != null ? [{ img: this.gifFrameAt(m.b), a: 1 }, { img: this.gifFrameAt(m.a), a: m.w }] : [{ img: this.gifFrameAt(m.a), a: 1 }];
    }
    if (this.kind === 'video') {
      if (this.edited) {
        const { s0, s1 } = this.vo;
        if (this.cache?.key !== s0.toFixed(2) + ':' + s1.toFixed(2)) this.buildCache();
        const m = this.mapTime(t, L);
        const a = this.cacheFrame(m.a);
        if (a) return m.b != null ? [{ img: this.cacheFrame(m.b), a: 1 }, { img: a, a: m.w }] : [{ img: a, a: 1 }];
      }
      if (this.video?.readyState >= 2) return [{ img: this.video, a: 1 }];
    }
    return [];
  }

  /** Prepara a leitura quadro a quadro para exportação (vídeo usa Mediabunny). */
  async exportReader(MB, L, frameTimes, size) {
    if (this.kind !== 'video') return { next: async (i) => this.previewLayers(frameTimes[i], L), close() {} };
    const input = new MB.Input({ source: new MB.BlobSource(this.file), formats: MB.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('O clipe não tem trilha de vídeo.');
    // mantém a proporção original (o enquadramento, giro e zoom são feitos no desenho)
    const sc = Math.min(1, (Math.max(size.w, size.h) * 1.25) / Math.min(this.w, this.h));
    const dim = { width: Math.round(this.w * sc / 2) * 2, height: Math.round(this.h * sc / 2) * 2, fit: 'fill', poolSize: 2 };
    const sinkA = new MB.CanvasSink(track, dim);
    const sinkB = new MB.CanvasSink(track, dim);
    const start = (await track.getFirstTimestamp?.()) || 0;
    const maps = frameTimes.map((t) => this.mapTime(t, L));
    const tsA = maps.map((m) => start + Math.min(m.a, this.D - 0.001));
    const tsB = maps.filter((m) => m.b != null).map((m) => start + Math.min(m.b, this.D - 0.001));
    const itA = sinkA.canvasesAtTimestamps(tsA);
    const itB = tsB.length ? sinkB.canvasesAtTimestamps(tsB) : null;
    let last = null;
    return {
      next: async (i) => {
        const m = maps[i];
        const a = (await itA.next()).value;
        const ca = a?.canvas || last;
        if (a) last = a.canvas;
        if (m.b != null && itB) {
          const b = (await itB.next()).value;
          return [b ? { img: b.canvas, a: 1 } : null, ca ? { img: ca, a: m.w } : null].filter(Boolean);
        }
        return ca ? [{ img: ca, a: 1 }] : [];
      },
      close() { itA.return?.(); itB?.return?.(); input.dispose?.(); },
    };
  }

  dispose() {
    if (this.video) { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); }
    if (this.url) URL.revokeObjectURL(this.url);
    this.frames?.forEach((f) => f.close?.());
    this.img?.close?.();
    Object.assign(this, { kind: 'none', video: null, url: null, frames: null, img: null, D: 0, cache: null, building: null, file: null });
  }
}
