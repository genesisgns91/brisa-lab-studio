// Fundo do vídeo: imagem, GIF animado ou clipe de vídeo, sempre em loop circular.
// O tempo do fundo é ajustado para caber um número inteiro de ciclos no loop do áudio.

export class Background {
  constructor() { this.kind = 'none'; this.name = ''; }

  async load(file) {
    this.dispose();
    this.file = file;
    this.name = file.name || 'mídia';
    const type = file.type || '';
    if (type === 'image/gif' || /\.gif$/i.test(this.name)) {
      if ('ImageDecoder' in globalThis) {
        try { await this.loadGif(file); return this; } catch (e) { console.warn('GIF como imagem fixa', e); }
      }
      this.kind = 'image'; this.img = await createImageBitmap(file); return this;
    }
    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(this.name)) {
      await this.loadVideo(file); return this;
    }
    this.kind = 'image';
    this.img = await createImageBitmap(file);
    this.w = this.img.width; this.h = this.img.height;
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

  /** Mapeia o tempo do loop t para o tempo do fundo (ciclos inteiros). */
  mapTime(t, L) {
    if (!this.D) return 0;
    const F = this.kind === 'video' ? Math.min(1.2, this.D * 0.2) : 0;
    const Dc = this.D - F;
    const k = Math.max(1, Math.round(L / Dc));
    const u = (((t / L) * k * Dc) % Dc + Dc) % Dc;
    return { u, F, Dc };
  }

  gifFrame(t, L) {
    const { u } = this.mapTime(t, L);
    let lo = 0, hi = this.times.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.times[mid] <= u) lo = mid; else hi = mid - 1; }
    return this.frames[lo];
  }

  /** Para a prévia: devolve [{img, alpha}] a desenhar. */
  previewLayers(t, L) {
    if (this.kind === 'image') return [{ img: this.img, a: 1 }];
    if (this.kind === 'gif') return [{ img: this.gifFrame(t, L), a: 1 }];
    if (this.kind === 'video' && this.video?.readyState >= 2) return [{ img: this.video, a: 1 }];
    return [];
  }

  /** Prepara a leitura quadro a quadro para exportação (vídeo usa Mediabunny). */
  async exportReader(MB, L, frameTimes, size) {
    if (this.kind !== 'video') return { next: async (i) => this.previewLayers(frameTimes[i], L), close() {} };
    const input = new MB.Input({ source: new MB.BlobSource(this.file), formats: MB.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('O clipe não tem trilha de vídeo.');
    const sinkA = new MB.CanvasSink(track, { width: size.w, height: size.h, fit: 'cover', poolSize: 2 });
    const sinkB = new MB.CanvasSink(track, { width: size.w, height: size.h, fit: 'cover', poolSize: 2 });
    const start = (await track.getFirstTimestamp?.()) || 0;
    const maps = frameTimes.map((t) => this.mapTime(t, L));
    const tsA = maps.map((m) => start + Math.min(m.u, this.D - 0.001));
    const tsB = maps.filter((m) => m.u < m.F).map((m) => start + Math.min(m.Dc + m.u, this.D - 0.001));
    const itA = sinkA.canvasesAtTimestamps(tsA);
    const itB = tsB.length ? sinkB.canvasesAtTimestamps(tsB) : null;
    let last = null;
    return {
      next: async (i) => {
        const m = maps[i];
        const a = (await itA.next()).value;
        const ca = a?.canvas || last;
        if (a) last = a.canvas;
        if (m.u < m.F && itB) {
          const b = (await itB.next()).value;
          const w = m.u / m.F;
          const s = Math.sin(w * Math.PI / 2) ** 2;
          return [b ? { img: b.canvas, a: 1, fit: 'fill' } : null, ca ? { img: ca, a: s, fit: 'fill' } : null].filter(Boolean);
        }
        return ca ? [{ img: ca, a: 1, fit: 'fill' }] : [];
      },
      close() { itA.return?.(); itB?.return?.(); input.dispose?.(); },
    };
  }

  dispose() {
    if (this.video) { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); }
    if (this.url) URL.revokeObjectURL(this.url);
    this.frames?.forEach((f) => f.close?.());
    this.img?.close?.();
    Object.assign(this, { kind: 'none', video: null, url: null, frames: null, img: null, D: 0 });
  }
}
