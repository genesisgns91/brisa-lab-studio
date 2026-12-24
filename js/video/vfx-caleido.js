// Brisa Lab Studio — v1.76: efeitos avulsos que transformam a imagem inteira (ou só o fundo, com
// "Onde este efeito vale"): caleidoscópio com mais ajustes, caleidoscópio de espelhos em tela cheia,
// imagem virando mandala e inverter/virar a imagem. Tudo fecha o loop (ciclos inteiros por loop).
const TAU = Math.PI * 2;
const R = (key, label, min, max, step) => ({ key, label, min, max, step });
const AMT = R('amount', 'Intensidade', 0, 1, 0.01);
const SEL = (key, label, opts) => ({ key, label, type: 'select', options: opts.map(([v, t]) => ({ v, t })) });

export const CALEIDO_TYPES = {
  caleidoTela: { name: 'Caleidoscópio em tela cheia (espelhos)', icon: '💠', group: 'Estilo', def: { amount: 1, size: 0.3, spin: 0.2, drift: 0.4, zoom: 1, react: 0.3 },
    controls: [AMT, R('size', 'Tamanho das peças', 0.08, 1, 0.01), R('zoom', 'Zoom da imagem dentro das peças', 0.4, 3, 0.05), R('spin', 'Giro da tela', 0, 1, 0.01),
      R('drift', 'Movimento da imagem nos espelhos', 0, 1, 0.01), R('react', 'Pulsa com os graves', 0, 1, 0.01)] },
  mandalaFoto: { name: 'Imagem vira mandala', icon: '🪷', group: 'Estilo', def: { amount: 1, count: 8, mirror: true, twist: 0, spin: 0.25, zoom: 1, react: 0.3, center: 'cima', hole: 0 },
    controls: [AMT, R('count', 'Pétalas (repetições)', 2, 24, 1), { key: 'mirror', label: 'Espelhar cada pétala (sem emendas)', type: 'check' },
      SEL('center', 'O que fica no centro', [['cima', 'A parte de cima da imagem'], ['baixo', 'A parte de baixo da imagem']]),
      R('zoom', 'Zoom', 0.3, 3, 0.05), R('twist', 'Torção em espiral', -1, 1, 0.01), R('hole', 'Abertura no centro', 0, 0.8, 0.01),
      R('spin', 'Giro', 0, 1, 0.01), R('react', 'Pulsa com os graves', 0, 1, 0.01)] },
  inverter: { name: 'Inverter / virar a imagem', icon: '🔃', group: 'Estilo', def: { amount: 1, mode: 'h' },
    controls: [AMT, SEL('mode', 'Como virar', [['h', 'Espelhar (esquerda ↔ direita)'], ['v', 'De cabeça para baixo'], ['hv', 'Girar 180°'], ['cor', 'Inverter as cores (negativo)']])] },
};
// mais ajustes no caleidoscópio antigo (projetos antigos continuam iguais: os valores novos têm padrão)
export const CALEIDO_EXTRA = {
  def: { slices: 8, zoom: 1, cx: 0.5, cy: 0.5, drift: 0, react: 0 },
  controls: [R('slices', 'Espelhos', 4, 24, 2), R('zoom', 'Zoom', 0.4, 3, 0.05), R('cx', 'Centro (esquerda ↔ direita)', 0, 1, 0.01), R('cy', 'Centro (cima ↔ baixo)', 0, 1, 0.01),
    R('drift', 'Movimento da imagem nos espelhos', 0, 1, 0.01), R('react', 'Pulsa com os graves', 0, 1, 0.01)],
};

/** Instala os efeitos em vfx.js. h = ajudantes de vfx.js (snapshot, canvasFor, redraw, qL). */
export function installCaleido(TYPES, FX, h) {
  Object.assign(TYPES, CALEIDO_TYPES);
  Object.assign(TYPES.caleidoscopio.def, CALEIDO_EXTRA.def);
  TYPES.caleidoscopio.controls.push(...CALEIDO_EXTRA.controls);
  const bassOf = (fd) => (fd && fd.bass) || 0;

  FX.caleidoscopio = function (ctx, W, H, t, L, fd, o) {
    const src = h.snapshot(ctx, W, H), k = h.canvasFor('kal', W, H), g = k.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const N = Math.max(4, Math.round(o.slices ?? 8) & ~1), spin = o.spin ?? 0.3, f = h.qL(0.02 + spin * 0.08, L);
    const cx = W * (o.cx ?? 0.5), cy = H * (o.cy ?? 0.5), Rr = Math.hypot(W, H);
    const z = (o.zoom ?? 1) * (1 + bassOf(fd) * (o.react ?? 0) * 0.25), dr = o.drift ?? 0, da = TAU * h.qL(0.03, L) * t;
    g.save(); g.translate(cx, cy); g.rotate(TAU * f * t * (spin > 0 ? 1 : 0));
    for (let i = 0; i < N; i++) {
      g.save(); g.rotate((TAU / N) * i); if (i % 2) g.scale(1, -1);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Rr, -Math.PI / N - 0.01, Math.PI / N + 0.01); g.closePath(); g.clip();
      g.scale(z, z); g.drawImage(src, -W * 0.25 + Math.cos(da) * W * 0.15 * dr, -H / 2 + Math.sin(da) * H * 0.15 * dr, W, H);
      g.restore();
    }
    g.restore();
    h.redraw(ctx, k, W, H, o.amount);
  };

  // Caleidoscópio de três espelhos: um hexágono de 6 triângulos (alternando o espelho) repetido pela tela toda,
  // sem emendas. Tudo por drawImage (placa de vídeo), leve mesmo em vídeos longos.
  FX.caleidoTela = function (ctx, W, H, t, L, fd, o) {
    const src = h.snapshot(ctx, W, H), M = Math.min(W, H);
    const Rh = Math.max(12, Math.round(M * (0.08 + (o.size ?? 0.3) * 0.6)));
    const hx = h.canvasFor('kalHex', Rh * 2 + 4, Rh * 2 + 4), g = hx.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, hx.width, hx.height);
    const da = TAU * h.qL(0.025 * (0.3 + (o.drift ?? 0.4)), L) * t, dr = o.drift ?? 0.4;
    const z = (o.zoom ?? 1) * (1 + bassOf(fd) * (o.react ?? 0) * 0.3), sx = W * (0.5 + Math.cos(da) * 0.28 * dr), sy = H * (0.5 + Math.sin(da) * 0.28 * dr);
    const k = (Rh * 2.2 / M) * z; // quanto da imagem cabe num triângulo
    g.save(); g.translate(Rh + 2, Rh + 2);
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * TAU / 6); if (i % 2) g.scale(1, -1);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Rh * 1.02, -Math.PI / 6 - 0.012, Math.PI / 6 + 0.012); g.closePath(); g.clip();
      g.rotate(Math.sin(da) * 1.2 * dr); g.scale(k, k); g.drawImage(src, -sx, -sy, W, H);
      g.restore();
    }
    g.restore();
    // monta a tela com os hexágonos (pontudos em cima): colunas a √3·R, linhas a 1,5·R
    const out = h.canvasFor('kalTela', W, H), q = out.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H);
    const spin = o.spin ?? 0.2, rot = spin > 0 ? TAU * h.qL(0.01 + spin * 0.05, L) * t : 0, D = Math.hypot(W, H) / 2 + Rh * 2;
    const dx = Math.sqrt(3) * Rh, dy = 1.5 * Rh;
    q.save(); q.translate(W / 2, H / 2); q.rotate(rot);
    const rows = Math.ceil(D / dy) + 1, cols = Math.ceil(D / dx) + 1;
    for (let r = -rows; r <= rows; r++) for (let c = -cols; c <= cols; c++) {
      const x = c * dx + ((r & 1) ? dx / 2 : 0), y = r * dy;
      if (Math.abs(x) > D || Math.abs(y) > D) continue;
      q.drawImage(hx, x - Rh - 2, y - Rh - 2);
    }
    q.restore();
    h.redraw(ctx, out, W, H, o.amount);
  };

  // Imagem vira mandala: o ângulo em volta do centro lê a largura da imagem e a distância do centro lê a altura.
  // O mapa de cada pixel (ângulo e raio) fica guardado; por quadro só soma o giro e o pulso.
  const polar = { key: '', ang: null, rad: null };
  FX.mandalaFoto = function (ctx, W, H, t, L, fd, o) {
    const max = 720, kk = Math.min(1, max / Math.max(W, H)), w = Math.max(8, Math.round(W * kk)), hh = Math.max(8, Math.round(H * kk));
    const sm = h.canvasFor('mfSrc', w, hh), sg = sm.getContext('2d', { willReadFrequently: true });
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'copy'; sg.globalAlpha = 1; sg.drawImage(ctx.canvas, 0, 0, w, hh); sg.globalCompositeOperation = 'source-over';
    let src; try { src = sg.getImageData(0, 0, w, hh); } catch { return; }
    const key = w + 'x' + hh;
    if (polar.key !== key) {
      const n = w * hh, ang = new Float32Array(n), rad = new Float32Array(n), Rm = Math.hypot(w, hh) / 2;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const dx = x + 0.5 - w / 2, dy = y + 0.5 - hh / 2, i = y * w + x; ang[i] = Math.atan2(dy, dx) / TAU + 0.5; rad[i] = Math.hypot(dx, dy) / Rm; }
      polar.key = key; polar.ang = ang; polar.rad = rad;
    }
    const N = Math.max(2, Math.round(o.count ?? 8)), mir = o.mirror !== false, tw = o.twist ?? 0, hole = o.hole ?? 0;
    const spin = o.spin ?? 0.25, rot = spin > 0 ? h.qL(0.01 + spin * 0.05, L) * t : 0;
    const z = (o.zoom ?? 1) * (1 + bassOf(fd) * (o.react ?? 0) * 0.25), up = (o.center || 'cima') === 'cima';
    const s = src.data, out = sg.createImageData(w, hh), d = out.data, A = polar.ang, Rd = polar.rad;
    for (let i = 0; i < A.length; i++) {
      const r = Rd[i] / z;
      let u = (A[i] + rot + tw * r * 0.5) * N; u -= Math.floor(u);
      const seg = Math.floor((A[i] + rot + tw * r * 0.5) * N);
      if (mir && (seg & 1)) u = 1 - u;
      let v = hole + r * (1 - hole) * 1.15; if (v > 1) { v = 2 - v; if (v < 0) v = 0; }
      const sx = Math.min(w - 1, (u * w) | 0), sy = Math.min(hh - 1, ((up ? v : 1 - v) * (hh - 1)) | 0), j = (sy * w + sx) * 4, q = i * 4;
      d[q] = s[j]; d[q + 1] = s[j + 1]; d[q + 2] = s[j + 2]; d[q + 3] = 255;
    }
    sg.putImageData(out, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, o.amount); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sm, 0, 0, W, H); ctx.restore();
  };

  FX.inverter = function (ctx, W, H, t, L, fd, o) {
    if (o.mode === 'cor') {
      const A = Math.min(1, o.amount);
      if (h.canFilter(ctx)) { h.redraw(ctx, h.snapshot(ctx, W, H), W, H, A, 'invert(1)'); return; }
      let im; try { im = ctx.getImageData(0, 0, W, H); } catch { return; }
      const p = im.data; for (let i = 0; i < p.length; i += 4) { p[i] += (255 - 2 * p[i]) * A; p[i + 1] += (255 - 2 * p[i + 1]) * A; p[i + 2] += (255 - 2 * p[i + 2]) * A; }
      ctx.putImageData(im, 0, 0); return;
    }
    const src = h.snapshot(ctx, W, H), fx = o.mode === 'v' ? 1 : -1, fy = o.mode === 'h' ? 1 : -1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, o.amount);
    ctx.translate(fx < 0 ? W : 0, fy < 0 ? H : 0); ctx.scale(fx, fy); ctx.drawImage(src, 0, 0, W, H); ctx.restore();
  };
}
