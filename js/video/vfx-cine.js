// Brisa Lab Studio — v1.77: correção de cor, cinema, desfoque/nitidez e luz.
// Cada efeito é AVULSO (uma peça só, com os próprios controles), para a pessoa montar
// o próprio visual. Nada aqui junta vários efeitos num pacote.
// - Efeitos só de cor (pixel a pixel) entram em COLOR_ONLY: a placa de vídeo aplica
//   todos de uma vez por uma tabela de cores (gl-grade.js). Sem WebGL2, há um caminho
//   pelo processador com tabela 64³ guardada em cache.
// - Desfoque, halação, flare e luz usam os filtros do canvas (acelerados pela GPU no Chrome).
// - Nitidez usa um passo WebGL2 (gl-fx.js); sem ele, um filtro 3×3 pelo processador.
// Tudo depende só do tempo dentro do loop (ciclos inteiros): o vídeo continua fechando o loop.
import { sharpenGL } from './gl-fx.js';

const TAU = Math.PI * 2;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const hex3 = (hex) => { const hh = String(hex || '#000000').replace('#', ''); const n = parseInt(hh.length === 3 ? hh.split('').map((c) => c + c).join('') : hh, 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const rgba = (hex, a) => { const [r, g, b] = hex3(hex); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`; };
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const qL = (f, L) => Math.max(1, Math.round(f * L)) / L;

// ---------------------------------------------------------------- cor pixel a pixel
function rgb2hsl(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh / 6, s, l];
}
function hue2(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
function hsl2rgb(hh, s, l, out) {
  if (s <= 0) { out[0] = out[1] = out[2] = l; return; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  out[0] = hue2(p, q, hh + 1 / 3); out[1] = hue2(p, q, hh); out[2] = hue2(p, q, hh - 1 / 3);
}

/** Cada efeito de cor devolve uma função (r,g,b,out) em 0..1, já com os controles lidos. */
const COLOR_FNS = {
  exposicao(o) {
    const k = Math.pow(2, o.exp || 0), hi = (o.realces || 0) * 0.35, sh = (o.sombras || 0) * 0.35, wh = (o.brancos || 0) * 0.3, bl = (o.pretos || 0) * 0.15, ct = o.contraste || 0;
    return (r, g, b, out) => {
      r *= k; g *= k; b *= k;
      const Y = luma(r, g, b);
      if (hi || sh) {
        const d = hi * smooth(0.45, 1, Y) + sh * (1 - smooth(0, 0.55, Y));
        const Y2 = Math.max(0, Y + d * (d > 0 ? 1 - Y : Y + 0.05)), f = Y > 1e-4 ? Y2 / Y : 1;
        r = Y > 1e-4 ? r * f : Y2; g = Y > 1e-4 ? g * f : Y2; b = Y > 1e-4 ? b * f : Y2;
      }
      const lv = (c) => { c = clamp01(c); if (wh) c += wh * c * c * c * (wh > 0 ? 1 - c * 0.5 : 1); if (bl) c += bl * Math.pow(1 - c, 3); if (ct) c = 0.5 + (c - 0.5) * (1 + ct * 0.6); return c; };
      out[0] = lv(r); out[1] = lv(g); out[2] = lv(b);
    };
  },
  balanco(o) {
    const t = o.temp || 0, ti = o.tint || 0;
    const mr = 1 + 0.22 * t + 0.08 * ti, mg = 1 - 0.18 * ti, mb = 1 - 0.22 * t + 0.08 * ti;
    return (r, g, b, out) => {
      const Y0 = luma(r, g, b); let R = r * mr, G = g * mg, B = b * mb; const Y1 = luma(R, G, B);
      if (Y1 > 1e-4) { const f = Y0 / Y1; R *= f; G *= f; B *= f; }
      out[0] = R; out[1] = G; out[2] = B;
    };
  },
  vibracao(o) {
    const v = o.vib ?? 0.5, s0 = o.sat || 0;
    return (r, g, b, out) => {
      const Y = luma(r, g, b), mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx - mn;
      // vibração: cores fracas sobem mais que as fortes (pele e céu não estouram)
      const f = Math.max(0, 1 + s0 + v * (1 - s) * 1.3 * (v > 0 ? 1 : 0.8));
      out[0] = Y + (r - Y) * f; out[1] = Y + (g - Y) * f; out[2] = Y + (b - Y) * f;
    };
  },
  rodas(o) {
    const tv = (hex) => { const c = hex3(hex), y = luma(...c); return [c[0] - y, c[1] - y, c[2] - y]; };
    const ls = tv(o.corSombra), lm = tv(o.corMeio), lh = tv(o.corLuz);
    const fs = (o.forcaSombra || 0) * 0.5, fm = (o.forcaMeio || 0) * 1.2, fh = (o.forcaLuz || 0) * 0.6;
    const bs = (o.lumSombra || 0) * 0.15, bm = (o.lumMeio || 0) * 0.5, bh = (o.lumLuz || 0) * 0.3;
    return (r, g, b, out) => {
      const c = [r, g, b];
      for (let i = 0; i < 3; i++) {
        let x = c[i];
        x = x + (bs + fs * ls[i]) * (1 - x);                         // sombras (lift)
        x = Math.pow(clamp01(x), Math.max(0.2, 1 - bm - fm * lm[i]));  // meios-tons (gamma)
        x = x * (1 + bh + fh * lh[i]);                                 // luzes (gain)
        out[i] = x;
      }
    };
  },
  hsl(o) {
    const [th] = rgb2hsl(...hex3(o.alvo)), w = 0.04 + (o.faixa ?? 0.25) * 0.22, dh = (o.matiz || 0) / 360, ds = o.sat || 0, dl = (o.luz || 0) * 0.5;
    const tmp = [0, 0, 0];
    return (r, g, b, out) => {
      const [hh, s, l] = rgb2hsl(r, g, b);
      let d = Math.abs(hh - th); if (d > 0.5) d = 1 - d;
      const k = (1 - smooth(w * 0.5, w, d)) * smooth(0.04, 0.2, s);
      if (k <= 0.001) { out[0] = r; out[1] = g; out[2] = b; return; }
      hsl2rgb((hh + dh * k + 1) % 1, clamp01(s * (1 + ds * k)), clamp01(l + dl * k * (dl > 0 ? 1 - l : l)), tmp);
      out[0] = tmp[0]; out[1] = tmp[1]; out[2] = tmp[2];
    };
  },
  bleach(o) {
    const keep = o.cor ?? 0.4;
    return (r, g, b, out) => {
      const Y = luma(r, g, b);
      const ov = (c) => (Y < 0.5 ? 2 * c * Y : 1 - 2 * (1 - c) * (1 - Y));
      const dr = Y + (r - Y) * keep, dg = Y + (g - Y) * keep, db = Y + (b - Y) * keep;
      out[0] = ov(dr); out[1] = ov(dg); out[2] = ov(db);
    };
  },
  splitTone(o) {
    const cs = hex3(o.corSombra), ch = hex3(o.corLuz), ys = luma(...cs), yh = luma(...ch), fs = (o.forcaSombra ?? 0.5) * 0.6, fh = (o.forcaLuz ?? 0.5) * 0.6, bal = (o.equilibrio || 0) * 0.35;
    return (r, g, b, out) => {
      const Y = luma(r, g, b), ws = (1 - smooth(0, 0.5 + bal, Y)) * fs, wh = smooth(0.5 + bal, 1, Y) * fh;
      out[0] = r + ws * (cs[0] - ys) + wh * (ch[0] - yh); out[1] = g + ws * (cs[1] - ys) + wh * (ch[1] - yh); out[2] = b + ws * (cs[2] - ys) + wh * (ch[2] - yh);
    };
  },
};

// aplica uma função de cor no quadro. Pequeno (a "foto" de cores da GPU tem 512²): exato, pixel a pixel.
// Grande (só sem WebGL2): tabela 64³ em cache, porque calcular cada pixel do Full HD a cada quadro seria lento.
const lutCache = new Map();
function colorPx(ctx, W, H, o) {
  const A = clamp01(o.amount ?? 1); if (A <= 0) return;
  let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
  const px = d.data, B = 1 - A, out = [0, 0, 0];
  if (W * H <= 300000) {
    const fn = COLOR_FNS[o.type](o);
    for (let i = 0; i < px.length; i += 4) {
      fn(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, out);
      px[i] = px[i] * B + clamp01(out[0]) * 255 * A; px[i + 1] = px[i + 1] * B + clamp01(out[1]) * 255 * A; px[i + 2] = px[i + 2] * B + clamp01(out[2]) * 255 * A;
    }
  } else {
    const key = JSON.stringify(o, (k, v) => (k === 'on' || k === 't0' || k === 't1' || k === 'id' || k === 'amount' ? undefined : v));
    let T = lutCache.get(key);
    if (!T) {
      const fn = COLOR_FNS[o.type](o), G = 64; T = new Uint8Array(G * G * G * 3);
      for (let bi = 0; bi < G; bi++) for (let gi = 0; gi < G; gi++) for (let ri = 0; ri < G; ri++) {
        fn((ri * 4 + 2) / 255, (gi * 4 + 2) / 255, (bi * 4 + 2) / 255, out);
        const k = (((bi << 12) | (gi << 6) | ri)) * 3; T[k] = clamp01(out[0]) * 255; T[k + 1] = clamp01(out[1]) * 255; T[k + 2] = clamp01(out[2]) * 255;
      }
      if (lutCache.size > 8) lutCache.delete(lutCache.keys().next().value);
      lutCache.set(key, T);
    }
    for (let i = 0; i < px.length; i += 4) {
      const k = (((px[i + 2] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i] >> 2)) * 3;
      px[i] = px[i] * B + T[k] * A; px[i + 1] = px[i + 1] * B + T[k + 1] * A; px[i + 2] = px[i + 2] * B + T[k + 2] * A;
    }
  }
  ctx.putImageData(d, 0, 0);
}

// ---------------------------------------------------------------- canvas auxiliares
const scratch = new Map();
function cv(name, W, H) {
  let c = scratch.get(name);
  if (!c) { c = document.createElement('canvas'); scratch.set(name, c); }
  W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}
let filterOK = null;
function canFilter(ctx) {
  if (filterOK === null) { try { ctx.filter = 'blur(1px)'; filterOK = ctx.filter === 'blur(1px)'; ctx.filter = 'none'; } catch { filterOK = false; } }
  return filterOK;
}
function snap(ctx, W, H, name = 'cs') {
  const c = cv(name, W, H), g = c.getContext('2d');
  g.save(); g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.filter = 'none'; g.drawImage(ctx.canvas, 0, 0); g.restore();
  return c;
}
/** Cópia desfocada do quadro (raio em px). Sem filtro no canvas: reduz e amplia (fica parecido). */
function blurred(ctx, W, H, rad, name = 'cb') {
  const src = snap(ctx, W, H);
  if (rad < 0.5) return src;
  if (canFilter(ctx)) {
    // desenha numa versão menor (rápido) e com margem espelhada para as bordas não escurecerem
    const k = rad > 3 ? Math.min(4, rad / 3) : 1, w = W / k, h = H / k, r = rad / k, m = Math.ceil(r * 2);
    const c = cv(name, w + 2 * m, h + 2 * m), g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.filter = 'none'; g.imageSmoothingEnabled = true;
    g.drawImage(src, m, m, w, h);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(src, 0, 0, 2, H, 0, m, m, h); g.drawImage(src, W - 2, 0, 2, H, w + m, m, m, h);
    g.drawImage(src, 0, 0, W, 2, m, 0, w, m); g.drawImage(src, 0, H - 2, W, 2, m, h + m, w, m);
    g.restore();
    const o = cv(name + 'o', w + 2 * m, h + 2 * m), go = o.getContext('2d');
    go.save(); go.globalCompositeOperation = 'copy'; go.filter = `blur(${r.toFixed(2)}px)`; go.drawImage(c, 0, 0); go.restore();
    const out = cv(name + 'f', W, H), gf = out.getContext('2d');
    gf.save(); gf.globalCompositeOperation = 'copy'; gf.imageSmoothingEnabled = true; gf.drawImage(o, m, m, w, h, 0, 0, W, H); gf.restore();
    return out;
  }
  const f = Math.max(2, rad / 2), c = cv(name, W / f, H / f), g = c.getContext('2d');
  g.save(); g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, c.width, c.height); g.restore();
  const out = cv(name + 'f', W, H), gf = out.getContext('2d');
  gf.save(); gf.globalCompositeOperation = 'copy'; gf.imageSmoothingEnabled = true; gf.imageSmoothingQuality = 'high'; gf.drawImage(c, 0, 0, W, H); gf.restore();
  return out;
}
/** Só as partes claras do quadro (acima do limite), num canvas menor. */
function highlights(ctx, W, H, th, div, name = 'ch') {
  const c = cv(name, W / div, H / div), g = c.getContext('2d');
  g.save(); g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true;
  th = Math.min(0.95, Math.max(0.05, th));
  // brightness(b) contrast(k) leva o limite para 0 e o branco para 1 (o resto é cortado em 0)
  const b = 1 / (1 + th), k = (1 + th) / (1 - th);
  if (canFilter(g)) { g.filter = `grayscale(1) brightness(${b.toFixed(4)}) contrast(${k.toFixed(4)})`; g.drawImage(ctx.canvas, 0, 0, c.width, c.height); }
  else {
    g.drawImage(ctx.canvas, 0, 0, c.width, c.height);
    let d; try { d = g.getImageData(0, 0, c.width, c.height); } catch { g.restore(); return c; }
    const px = d.data; for (let i = 0; i < px.length; i += 4) { const y = luma(px[i], px[i + 1], px[i + 2]) / 255, v = clamp01((y - th) / (1 - th)) * 255; px[i] = px[i + 1] = px[i + 2] = v; }
    g.putImageData(d, 0, 0);
  }
  g.restore();
  return c;
}

// ---------------------------------------------------------------- efeitos que não são só de cor
const FXN = {
  desfoque(ctx, W, H, t, L, fd, o, S) {
    const rad = (o.size ?? 0.4) * 40 * S; if (rad < 0.3) return;
    const b = blurred(ctx, W, H, rad);
    ctx.save(); ctx.globalAlpha = clamp01(o.amount); ctx.drawImage(b, 0, 0, W, H); ctx.restore();
  },
  desfoqueFoco(ctx, W, H, t, L, fd, o, S) {
    const rad = (o.blur ?? 0.5) * 40 * S; if (rad < 0.3) return;
    const b = blurred(ctx, W, H, rad), M = Math.max(W, H);
    const m = cv('cfm', W, H), g = m.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'destination-out';
    const cx = (o.x ?? 0.5) * W, cy = (o.y ?? 0.5) * H, r0 = (o.size ?? 0.3) * M * 0.5, r1 = r0 + Math.max(2, (o.soft ?? 0.5) * M * 0.4);
    if (o.forma === 'faixa') {
      const gr = g.createLinearGradient(0, cy - r1, 0, cy + r1), a = (r1 - r0) / (2 * r1);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(a, '#000'); gr.addColorStop(1 - a, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, cy - r1, W, 2 * r1);
    } else {
      const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r1, 0, TAU); g.fill();
    }
    g.restore();
    ctx.save(); ctx.globalAlpha = clamp01(o.amount); ctx.drawImage(m, 0, 0); ctx.restore();
  },
  nitidez(ctx, W, H, t, L, fd, o, S) {
    const k = (o.amount ?? 0.5) * 2.2, rad = 0.6 + (o.size ?? 0.3) * 2.4 * Math.max(0.5, S);
    if (sharpenGL(ctx, W, H, k, rad)) return;
    // sem WebGL2: filtro 3×3 pelo processador
    let d; try { d = ctx.getImageData(0, 0, W, H); } catch { return; }
    const s = d.data, src = new Uint8ClampedArray(s), w4 = W * 4;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * w4 + x * 4;
      for (let c = 0; c < 3; c++) { const v = src[i + c], n = (src[i + c - 4] + src[i + c + 4] + src[i + c - w4] + src[i + c + w4]) * 0.25; s[i + c] = v + (v - n) * k; }
    }
    ctx.putImageData(d, 0, 0);
  },
  halacao(ctx, W, H, t, L, fd, o, S) {
    const hl = highlights(ctx, W, H, o.limite ?? 0.7, 4);
    const rad = (2 + (o.size ?? 0.5) * 18) * S;
    const g2 = cv('chb', hl.width, hl.height), g = g2.getContext('2d');
    // fundo preto antes do desfoque: sem isso as bordas ficam transparentes e a cor "vaza" como moldura
    g.save(); g.globalCompositeOperation = 'copy'; g.fillStyle = '#000'; g.fillRect(0, 0, g2.width, g2.height); g.globalCompositeOperation = 'lighter';
    if (canFilter(g)) g.filter = `blur(${rad.toFixed(2)}px)`; g.drawImage(hl, 0, 0); g.drawImage(hl, 0, 0); g.filter = 'none';
    g.globalCompositeOperation = 'multiply'; g.fillStyle = o.color || '#ff4a1f'; g.fillRect(0, 0, g2.width, g2.height); g.restore();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = clamp01((o.amount ?? 0.6) * 1.6); ctx.imageSmoothingEnabled = true; ctx.drawImage(g2, 0, 0, W, H); ctx.restore();
  },
  brilhoLuzes(ctx, W, H, t, L, fd, o, S) {
    const hl = highlights(ctx, W, H, o.limite ?? 0.6, 4);
    const rad = (3 + (o.size ?? 0.5) * 30) * S;
    const g2 = cv('cbl', hl.width, hl.height), g = g2.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.fillStyle = '#000'; g.fillRect(0, 0, g2.width, g2.height); g.globalCompositeOperation = 'source-over';
    if (canFilter(g)) g.filter = `blur(${rad.toFixed(2)}px)`; g.drawImage(hl, 0, 0); g.filter = 'none';
    if (o.color && o.color !== '#ffffff') { g.globalCompositeOperation = 'multiply'; g.fillStyle = o.color; g.fillRect(0, 0, g2.width, g2.height); }
    g.restore();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = clamp01(o.amount ?? 0.6); ctx.drawImage(g2, 0, 0, W, H); ctx.globalAlpha = clamp01((o.amount ?? 0.6) - 0.5); if (ctx.globalAlpha > 0) ctx.drawImage(g2, 0, 0, W, H); ctx.restore();
  },
  anamorfico(ctx, W, H, t, L, fd, o, S) {
    const hl = highlights(ctx, W, H, o.limite ?? 0.75, 4);
    // risco horizontal: num canvas bem estreito, um desfoque pequeno vira um risco longo ao ampliar de volta
    const len = o.size ?? 0.6, nw = Math.max(6, Math.round(28 - len * 20)), nh = hl.height;
    const sm = cv('cana', nw, nh), g = sm.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.fillStyle = '#000'; g.fillRect(0, 0, nw, nh); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
    if (canFilter(g)) g.filter = `blur(${(0.8 + len * 1.6).toFixed(2)}px)`;
    for (let k = 0; k < 4; k++) g.drawImage(hl, 0, 0, nw, nh);
    g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = o.color || '#4f8bff'; g.fillRect(0, 0, nw, nh); g.restore();
    const react = 1 + (o.react || 0) * (fd?.bass || 0) * 1.2, a = clamp01(o.amount ?? 0.6);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = clamp01(a * 1.4 * react); ctx.drawImage(sm, 0, 0, W, H); ctx.globalAlpha = clamp01(a * 0.9 * react); ctx.drawImage(sm, 0, 0, W, H);
    ctx.restore();
  },
  luzLateral(ctx, W, H, t, L, fd, o) {
    const a = (o.angle ?? -0.25) * Math.PI, cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
    const dx = Math.cos(a) * R, dy = Math.sin(a) * R;
    const wob = o.speed ? 0.06 * Math.sin(TAU * qL(0.05 * o.speed, L) * t) : 0;
    const soft = 0.2 + (o.soft ?? 0.5) * 0.8, pos = (o.pos ?? 0.5) + wob;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    g.addColorStop(0, rgba(o.color || '#ffd9a0', 0.9 * clamp01(o.amount)));
    g.addColorStop(clamp01(pos * soft), rgba(o.color || '#ffd9a0', 0.35 * clamp01(o.amount)));
    g.addColorStop(clamp01(Math.min(0.999, pos * soft + soft * 0.6)), rgba(o.color || '#ffd9a0', 0));
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (o.sombra > 0) {
      const s = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      s.addColorStop(clamp01(pos * soft), 'rgba(0,0,0,0)'); s.addColorStop(1, `rgba(0,0,0,${0.8 * o.sombra * clamp01(o.amount + 0.3)})`);
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = s; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  },
  sombraFolhas(ctx, W, H, t, L, fd, o, S) {
    const pat = leafPattern(o.size ?? 0.5, o.forma || 'folhas');
    const f = qL(0.06 * (o.speed ?? 1), L), ph = TAU * f * t;
    const sx = Math.sin(ph) * 0.03, sy = Math.cos(ph * 1) * 0.015, rot = Math.sin(ph) * 0.02 + (o.angle || 0) * 0.6;
    const blur = (6 + (o.soft ?? 0.5) * 34) * S;
    const k = cv('cfol', W / 3, H / 3), g = k.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height);
    g.globalCompositeOperation = 'source-over'; if (canFilter(g)) g.filter = `blur(${(blur / 3).toFixed(2)}px)`;
    g.translate(k.width / 2, k.height / 2); g.rotate(rot); const M = Math.max(k.width, k.height) * 1.5;
    g.drawImage(pat, -M / 2 + sx * M, -M / 2 + sy * M, M, M); g.restore();
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = clamp01(o.amount ?? 0.6); ctx.imageSmoothingEnabled = true; ctx.drawImage(k, 0, 0, W, H);
    if (o.color) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = clamp01((o.amount ?? 0.6) * 0.5); ctx.fillStyle = o.color; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  },
};

// molde de sombras (folhas ou janela), desenhado uma vez e guardado
const leafCache = new Map();
function leafPattern(size, forma) {
  const key = forma + '|' + Math.round(size * 20);
  if (leafCache.has(key)) return leafCache.get(key);
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, N, N);
  let s = 12345; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = 'rgba(20,24,30,0.85)';
  if (forma === 'janela') {
    const cols = 2 + Math.round(size * 3), bar = N * 0.035;
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'destination-out';
    const w = (N - bar * (cols + 1)) / cols;
    for (let i = 0; i < cols; i++) for (let j = 0; j < cols; j++) g.fillRect(bar + i * (w + bar), bar + j * (w + bar), w, w);
    g.globalCompositeOperation = 'source-over';
  } else if (forma === 'persiana') {
    const n = 8 + Math.round(size * 14), hh = N / n;
    for (let i = 0; i < n; i++) g.fillRect(0, i * hh, N, hh * 0.45);
  } else {
    const n = Math.round(60 + (1 - size) * 140), sc = 0.4 + size * 1.4;
    for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N, len = (14 + r() * 30) * sc, wd = len * (0.35 + r() * 0.2);
      g.save(); g.translate(x, y); g.rotate(r() * TAU); g.beginPath(); g.ellipse(0, 0, len, wd, 0, 0, TAU); g.fill(); g.restore();
      if (r() < 0.3) { g.save(); g.strokeStyle = 'rgba(20,24,30,0.8)'; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 120 * sc, y + (r() - 0.5) * 120 * sc); g.stroke(); g.restore(); }
    }
  }
  leafCache.set(key, c);
  return c;
}

// ---------------------------------------------------------------- definições (controles)
const A = { key: 'amount', label: 'Intensidade', min: 0, max: 1, step: 0.01 };
const R = (key, label, min = -1, max = 1, step = 0.01) => ({ key, label, min, max, step });
const COL = (key, label) => ({ key, label, type: 'color' });
const SEL = (key, label, opts) => ({ key, label, type: 'select', options: opts.map(([v, t]) => ({ v, t })) });

export const CINE_TYPES = {
  // ---- Correção de cor (cada uma é uma peça separada)
  exposicao: { name: 'Exposição e tons', icon: '☀️', group: 'Cor', def: { amount: 1, exp: 0, contraste: 0, realces: 0, sombras: 0, brancos: 0, pretos: 0 },
    controls: [R('exp', 'Exposição (pontos de luz)', -2, 2, 0.05), R('contraste', 'Contraste'), R('realces', 'Realces (partes claras)'), R('sombras', 'Sombras (partes escuras)'), R('brancos', 'Brancos'), R('pretos', 'Pretos')] },
  balanco: { name: 'Balanço de branco', icon: '🌡️', group: 'Cor', def: { amount: 1, temp: 0, tint: 0 },
    controls: [R('temp', 'Temperatura (frio ↔ quente)'), R('tint', 'Tom (verde ↔ magenta)')] },
  vibracao: { name: 'Vibração e saturação', icon: '🌈', group: 'Cor', def: { amount: 1, vib: 0.4, sat: 0 },
    controls: [R('vib', 'Vibração (cores fracas)'), R('sat', 'Saturação (todas)')] },
  rodas: { name: 'Rodas de cor (sombras, meios, luzes)', icon: '🎡', group: 'Cor', def: { amount: 1, corSombra: '#2f6bd6', forcaSombra: 0.3, lumSombra: 0, corMeio: '#ffffff', forcaMeio: 0, lumMeio: 0, corLuz: '#ffb36b', forcaLuz: 0.3, lumLuz: 0 },
    controls: [COL('corSombra', 'Cor das sombras'), R('forcaSombra', 'Força nas sombras', 0, 1), R('lumSombra', 'Luz das sombras'),
      COL('corMeio', 'Cor dos meios-tons'), R('forcaMeio', 'Força nos meios-tons', 0, 1), R('lumMeio', 'Luz dos meios-tons'),
      COL('corLuz', 'Cor das luzes'), R('forcaLuz', 'Força nas luzes', 0, 1), R('lumLuz', 'Luz das luzes')] },
  hsl: { name: 'Ajustar uma cor (matiz, saturação, luz)', icon: '🎯', group: 'Cor', def: { amount: 1, alvo: '#3f8f3a', faixa: 0.3, matiz: 0, sat: 0, luz: 0 },
    controls: [COL('alvo', 'Cor que vai mudar'), R('faixa', 'Quanto da cor pega (faixa)', 0, 1), R('matiz', 'Matiz (graus)', -180, 180, 1), R('sat', 'Saturação'), R('luz', 'Luz')] },
  splitTone: { name: 'Tonalização dividida', icon: '🌓', group: 'Cor', def: { amount: 1, corSombra: '#1f5f8a', forcaSombra: 0.4, corLuz: '#ffb062', forcaLuz: 0.4, equilibrio: 0 },
    controls: [COL('corSombra', 'Cor das sombras'), R('forcaSombra', 'Força nas sombras', 0, 1), COL('corLuz', 'Cor das luzes'), R('forcaLuz', 'Força nas luzes', 0, 1), R('equilibrio', 'Equilíbrio (sombras ↔ luzes)')] },
  // ---- Cinema (peças de filme, cada uma separada)
  bleach: { name: 'Bleach bypass (prata, contraste)', icon: '🥈', group: 'Cinema', def: { amount: 0.6, cor: 0.4 },
    controls: [A, R('cor', 'Cor que fica', 0, 1)] },
  halacao: { name: 'Halação (brilho vermelho do filme)', icon: '🔴', group: 'Cinema', def: { amount: 0.5, limite: 0.72, size: 0.5, color: '#ff4a1f' },
    controls: [A, R('limite', 'A partir de que claridade', 0.3, 0.95), R('size', 'Tamanho do brilho', 0, 1), COL('color', 'Cor')] },
  anamorfico: { name: 'Flare anamórfico (risco de luz)', icon: '➖', group: 'Cinema', def: { amount: 0.5, limite: 0.78, size: 0.6, color: '#4f8bff', react: 0 },
    controls: [A, R('limite', 'A partir de que claridade', 0.3, 0.95), R('size', 'Comprimento', 0, 1), COL('color', 'Cor'), R('react', 'Reage aos graves', 0, 1)] },
  // ---- Desfoque e nitidez
  desfoque: { name: 'Desfoque', icon: '💧', group: 'Desfoque', def: { amount: 1, size: 0.3 },
    controls: [A, R('size', 'Quanto desfoca', 0, 1)] },
  desfoqueFoco: { name: 'Foco num ponto (desfoca o resto)', icon: '🎯', group: 'Desfoque', def: { amount: 1, blur: 0.4, x: 0.5, y: 0.5, size: 0.35, soft: 0.5, forma: 'circulo' },
    controls: [A, R('blur', 'Quanto desfoca', 0, 1), SEL('forma', 'Forma da área nítida', [['circulo', 'Círculo'], ['faixa', 'Faixa (horizontal)']]), R('x', 'Posição (esquerda ↔ direita)', 0, 1), R('y', 'Posição (cima ↔ baixo)', 0, 1), R('size', 'Tamanho da área nítida', 0, 1), R('soft', 'Suavidade da borda', 0, 1)] },
  nitidez: { name: 'Nitidez', icon: '🔍', group: 'Desfoque', def: { amount: 0.4, size: 0.2 },
    controls: [A, R('size', 'Raio (detalhes finos ↔ grossos)', 0, 1)] },
  // ---- Iluminação
  brilhoLuzes: { name: 'Brilho nas luzes (bloom)', icon: '🌟', group: 'Luz', def: { amount: 0.5, limite: 0.6, size: 0.5, color: '#ffffff' },
    controls: [A, R('limite', 'A partir de que claridade', 0.2, 0.95), R('size', 'Tamanho do brilho', 0, 1), COL('color', 'Cor')] },
  luzLateral: { name: 'Luz direcional (de um lado)', icon: '🔦', group: 'Luz', def: { amount: 0.4, color: '#ffd9a0', angle: -0.25, pos: 0.5, soft: 0.5, sombra: 0.3, speed: 0 },
    controls: [A, COL('color', 'Cor da luz'), R('angle', 'De onde vem a luz (direção)'), R('pos', 'Até onde chega', 0, 1), R('soft', 'Suavidade', 0, 1), R('sombra', 'Escurecer o outro lado', 0, 1), R('speed', 'Movimento leve (0 = parada)', 0, 3, 0.1)] },
  sombraFolhas: { name: 'Sombra de folhas / janela', icon: '🍃', group: 'Luz', def: { amount: 0.4, forma: 'folhas', size: 0.5, soft: 0.5, speed: 1, angle: 0, color: '#ffcf8a' },
    controls: [A, SEL('forma', 'Sombra de', [['folhas', 'Folhas balançando'], ['janela', 'Janela'], ['persiana', 'Persiana']]), R('size', 'Tamanho', 0, 1), R('soft', 'Suavidade', 0, 1), R('speed', 'Balanço (0 = parada)', 0, 3, 0.1), R('angle', 'Inclinação'), COL('color', 'Cor da luz')] },
};

export const CINE_COLOR_ONLY = ['exposicao', 'balanco', 'vibracao', 'rodas', 'hsl', 'splitTone', 'bleach'];
export const CINE_WORDS = { exposicao: 'luz exposicao realces sombras brancos pretos correcao contraste', balanco: 'branco temperatura tom quente frio correcao', vibracao: 'saturacao vibrance cores vivas correcao',
  rodas: 'grading lift gamma gain color wheels correcao cinema', hsl: 'hsl matiz uma cor seletiva verde ceu pele correcao', splitTone: 'split toning sombras luzes cinema', bleach: 'prata cinema filme dessaturado',
  halacao: 'halation filme cinema brilho vermelho', anamorfico: 'flare lente cinema risco azul', desfoque: 'blur desfocar', desfoqueFoco: 'blur foco profundidade tilt', nitidez: 'sharpen nitido detalhe foco',
  brilhoLuzes: 'bloom glow brilho', luzLateral: 'luz direcional lateral iluminacao', sombraFolhas: 'gobo folhas janela persiana sombra luz' };

// presets novos para o "Filtro de cor" (continua sendo UM filtro, com uma intensidade)
export const CINE_FILTERS = {
  noir: ['grayscale(1) contrast(1.45) brightness(0.92)', [['#0a0c12', 'multiply', 0.12]]],
  nordico: ['saturate(0.6) contrast(1.05) brightness(1.04)', [['#8fb3c9', 'soft-light', 0.35]]],
  deserto: ['sepia(0.3) saturate(1.2) contrast(1.1)', [['#e0a060', 'soft-light', 0.4], ['#5a3a20', 'multiply', 0.08]]],
  verdeDigital: ['saturate(0.85) contrast(1.15)', [['#2fa060', 'soft-light', 0.38], ['#0c2a1a', 'multiply', 0.12]]],
  ambarNoite: ['brightness(0.85) contrast(1.15) saturate(1.05)', [['#ff9a3a', 'soft-light', 0.35], ['#132a4a', 'soft-light', 0.35]]],
  anos70: ['sepia(0.25) saturate(1.15) contrast(0.92) brightness(1.04)', [['#d9a85a', 'soft-light', 0.3], ['#3a2a40', 'screen', 0.08]]],
  cromo: ['contrast(1.25) saturate(1.3) brightness(1.02)', [['#ffffff', 'soft-light', 0.12]]],
  pratas: ['saturate(0.45) contrast(1.3)', [['#c0c8d0', 'soft-light', 0.2]]],
};
export const CINE_FILTER_OPTS = [['noir', 'Noir (P&B dramático)'], ['nordico', 'Nórdico (frio e lavado)'], ['deserto', 'Deserto (quente e seco)'], ['verdeDigital', 'Verde digital'],
  ['ambarNoite', 'Âmbar na noite (rua)'], ['anos70', 'Anos 70'], ['cromo', 'Cromo (cores fortes)'], ['pratas', 'Prata (pouca cor)']];

/** Coloca os efeitos novos no catálogo de vfx.js (chamado por vfx.js; sem import circular). */
export function installCine({ VFX_TYPES, FX, COLOR_ONLY, VFX_GROUPS, VFX_GROUP_ICONS, PRESET_FILTERS }) {
  for (const [k, d] of Object.entries(CINE_TYPES)) {
    VFX_TYPES[k] = d;
    FX[k] = COLOR_FNS[k] ? (ctx, W, H, t, L, fd, o) => colorPx(ctx, W, H, o) : FXN[k];
  }
  for (const k of CINE_COLOR_ONLY) COLOR_ONLY.add(k);
  for (const g of ['Desfoque', 'Cinema']) if (!VFX_GROUPS.includes(g)) VFX_GROUPS.splice(1, 0, g);
  Object.assign(VFX_GROUP_ICONS, { Cinema: '🎬', Desfoque: '💧' });
  // desfoques que já existiam ficam juntos no grupo novo; o grão de filme vai para Cinema
  for (const k of ['tiltShift', 'bordas', 'zoomBlur', 'desfoqueMov', 'foco']) if (VFX_TYPES[k]) VFX_TYPES[k].group = 'Desfoque';
  if (VFX_TYPES.granulado) VFX_TYPES.granulado.group = 'Cinema';
  Object.assign(PRESET_FILTERS, CINE_FILTERS);
  const sel = VFX_TYPES.filtro.controls.find((c) => c.key === 'preset');
  for (const [v, t] of CINE_FILTER_OPTS) if (!sel.options.some((x) => x.v === v)) sel.options.push({ v, t });
  // granulado: grão colorido, só nas partes escuras/claras e grão parado (o arquivo fica bem menor)
  const gr = VFX_TYPES.granulado;
  if (gr && !gr.controls.some((c) => c.key === 'mov')) {
    Object.assign(gr.def, { mov: 'vivo', cor: 0 });
    gr.controls.push(SEL('mov', 'Movimento do grão', [['vivo', 'Muda a cada quadro (filme)'], ['lento', 'Muda devagar (arquivo menor)'], ['parado', 'Parado (arquivo bem menor)']]), R('cor', 'Grão colorido', 0, 1));
  }
}
export { COLOR_FNS, colorPx };
