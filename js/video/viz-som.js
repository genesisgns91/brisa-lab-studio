// Brisa Lab Studio — visualizadores avulsos da v1.76: linha que desenha com o som, superfície de água
// e chão de terra que levanta poeira. Cada um é um item separado com ajustes próprios (nada de pacote).
// Tudo depende só do tempo dentro do loop e da tabela de análise do som, então o vídeo fecha o loop
// e a prévia mostra o mesmo que o MP4.
import { rng } from '../audio/dsp.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cycA = (t, L, f) => TAU * Math.max(1, Math.round(Math.abs(f) * L)) * Math.sign(f || 1) * t / L;
const cycU = (t, L, f, ph = 0) => ((ph + Math.max(1, Math.round(f * L)) * t / L) % 1 + 1) % 1;

function hexN(hex) {
  const h = String(hex || '#ffffff').replace('#', '');
  return parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0;
}
function mix(a, b, k, al) {
  const pa = hexN(a), pb = hexN(b), m = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgba(${m(16)},${m(8)},${m(0)},${al})`;
}
const rgba = (hex, a) => mix(hex, hex, 0, a);
function pal(o, k, a, t, L) {
  if (o.palette === 'arco') return `hsla(${Math.round((k * 300 + 360 * (t / L) * Math.max(1, Math.round(L / 20))) % 360)},90%,64%,${a})`;
  return mix(o.color, o.color2, clamp(k, 0, 1), a);
}
const cvs = new Map();
function cv(name, W, H) {
  W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
  let c = cvs.get(name);
  if (!c) { c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); cvs.set(name, c); }
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  return c;
}
function reset(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; }
/** Cópia do que já foi desenhado na tela. */
function grab(ctx, name) {
  const W = ctx.canvas.width, H = ctx.canvas.height, c = cv(name, W, H), g = c.getContext('2d');
  reset(g); g.globalCompositeOperation = 'copy'; g.drawImage(ctx.canvas, 0, 0); g.globalCompositeOperation = 'source-over';
  return c;
}
const randCache = new Map();
function rands(key, n, seed) {
  const k = key + n + ':' + seed;
  if (!randCache.has(k)) { const r = rng(seed); randCache.set(k, Array.from({ length: n }, () => [r(), r(), r(), r(), r(), r()])); }
  return randCache.get(k);
}
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let filterOK = null;
function canFilter(ctx) {
  if (filterOK === null) { try { const f0 = ctx.filter; ctx.filter = 'blur(1px)'; filterOK = ctx.filter === 'blur(1px)'; ctx.filter = f0; } catch { filterOK = false; } }
  return filterOK;
}

// ---------------------------------------------------------------- som em qualquer instante do loop
// fd.an é a tabela de análise inteira (o rastro precisa do som de instantes passados).
const bandCache = new WeakMap();
function midHi(an) {
  let c = bandCache.get(an); if (c) return c;
  const n = an.frames, B = an.BANDS, mid = new Float32Array(n), hi = new Float32Array(n);
  const m0 = Math.round(B * 0.12), m1 = Math.round(B * 0.4), h0 = Math.round(B * 0.45);
  for (let f = 0; f < n; f++) {
    let a = 0, b = 0;
    for (let k = m0; k < m1; k++) a += an.bands[f * B + k];
    for (let k = h0; k < B; k++) b += an.bands[f * B + k];
    mid[f] = Math.min(1, (a / (m1 - m0)) * 1.4); hi[f] = Math.min(1, (b / (B - h0)) * 2.2);
  }
  c = { mid, hi }; bandCache.set(an, c); return c;
}
function avg(arr, a, b) { let s = 0; for (let k = a; k < b; k++) s += arr[k] || 0; return s / Math.max(1, b - a); }
/** Nível, graves, médios e agudos (0..1) no instante tau (segundos, qualquer valor: volta para dentro do loop). */
function audioAt(fd, tau, L) {
  const g = fd.g || 1, an = fd.an;
  if (an && an.frames && Math.abs(an.L - L) < 0.05) {
    const f = ((Math.floor((tau / an.L) * an.frames) % an.frames) + an.frames) % an.frames, mh = midHi(an);
    return { lev: Math.min(1, an.level[f] * g), bass: Math.min(1, an.bass[f] * g), mid: Math.min(1, mh.mid[f] * g), hi: Math.min(1, mh.hi[f] * g) };
  }
  const B = fd.bands?.length || 64;
  return { lev: fd.level || 0, bass: fd.bass || 0, mid: Math.min(1, avg(fd.bands || [], Math.round(B * 0.12), Math.round(B * 0.4)) * 1.4), hi: Math.min(1, avg(fd.bands || [], Math.round(B * 0.45), B) * 2.2) };
}

// ================================================================= 1) LINHA QUE DESENHA COM O SOM
const LINE_SHAPES = [['livre', 'Desenho livre (muda com o som)'], ['flor', 'Flor'], ['infinito', 'Infinito ∞'], ['espiral', 'Espiral'], ['estrela', 'Estrela'],
  ['coracao', 'Coração'], ['circulo', 'Círculo que pulsa'], ['onda', 'Vai e vem (onda)']];
/** Posição da ponta da linha (coordenadas -1..1) para o ângulo a, com o som A já multiplicado pela reação. */
function shapePoint(shape, a, a2, A, ph) {
  const { lev: e, bass: b, mid: m, hi: h } = A;
  let x, y;
  switch (shape) {
    case 'flor': { const r = (0.22 + 0.78 * Math.abs(Math.cos(2.5 * a + ph))) * (0.6 + 0.55 * b) + 0.07 * h * Math.sin(24 * a); x = Math.cos(a) * r; y = Math.sin(a) * r; break; }
    case 'infinito': { const d = 1 + Math.sin(a + ph) ** 2, k = 1.15 * (0.62 + 0.5 * b); x = Math.cos(a + ph) / d * k; y = Math.sin(a + ph) * Math.cos(a + ph) / d * k * (1 + 0.6 * m); break; }
    case 'espiral': { const r = (0.1 + 0.9 * (0.5 - 0.5 * Math.cos(a2))) * (0.72 + 0.4 * b); x = Math.cos(3 * a + ph) * r; y = Math.sin(3 * a + ph) * r; break; }
    case 'estrela': { const k = 0.72 + 0.45 * b; x = (0.62 * Math.cos(2 * a + ph) + 0.38 * Math.cos(-3 * a + ph)) * k; y = (0.62 * Math.sin(2 * a + ph) + 0.38 * Math.sin(-3 * a + ph)) * k; break; }
    case 'coracao': { const s = Math.sin(a + ph), c = Math.cos(a + ph), k = (0.66 + 0.42 * b) / 17; x = 16 * s * s * s * k; y = -(13 * c - 5 * Math.cos(2 * (a + ph)) - 2 * Math.cos(3 * (a + ph)) - Math.cos(4 * (a + ph))) * k; break; }
    case 'circulo': { const r = 0.7 * (0.72 + 0.5 * b) + 0.07 * h * Math.sin(30 * a); x = Math.cos(a + ph) * r; y = Math.sin(a + ph) * r; break; }
    case 'onda': { x = Math.sin(a) * 1.05; y = 0.26 * Math.sin(6 * a + ph) * (0.35 + 1.3 * m) + 0.12 * Math.sin(13 * a) * h + 0.1 * b * Math.sin(3 * a); break; }
    default: // livre: harmonógrafo cujas voltas crescem e encolhem com os graves, médios e agudos
      x = 0.62 * Math.sin(3 * a + ph) * (0.5 + 0.65 * m) + 0.3 * Math.sin(7 * a + 2 * ph) * (0.2 + 0.95 * h);
      y = 0.62 * Math.sin(2 * a + 1.3 * ph) * (0.5 + 0.65 * b) + 0.3 * Math.cos(5 * a + ph) * (0.2 + 0.95 * e);
  }
  if (shape !== 'onda') { x += 0.05 * h * Math.sin(19 * a); y += 0.05 * h * Math.cos(23 * a); }
  return [x, y];
}
function arrangeLine(p, i, n, mode, gap) {
  let [x, y] = p;
  if (n <= 1) return p;
  if (mode === 'paralelas') return [x, y + (i - (n - 1) / 2) * gap];
  let ang;
  if (mode === 'espelho') { const half = Math.ceil(n / 2); ang = TAU * Math.floor(i / 2) / half; if (i % 2) x = -x; }
  else if (mode === 'soltas') ang = i * 0.9;
  else ang = TAU * i / n; // giro: simetria em volta do centro
  const c = Math.cos(ang), s = Math.sin(ang);
  return [x * c - y * s, x * s + y * c];
}

function linhaSom(ctx, W, H, t, L, fd, o, S) {
  const n = clamp(o.lines | 0 || 1, 1, 12), len = Math.max(0, o.len ?? 1.2), tr = Math.max(0, o.trail ?? 0), span = len + tr;
  const sp = Math.max(0.05, o.speed ?? 1), N = Math.max(1, Math.round(L * 0.2 * sp)), N2 = Math.max(1, Math.round(L * 0.07 * sp));
  const react = o.intensity ?? 0.8, shape = o.shape || 'livre', arr = o.arrange || 'giro';
  const R = Math.min(W, H) * 0.45 * (o.size ?? 0.7), Rx = shape === 'onda' ? W * 0.45 * (o.size ?? 0.7) : R, cx = W * (o.x ?? 0.5), cy = H * (o.y ?? 0.5);
  const wpx = (1 + (o.width ?? 0.3) * 30) * S, op = o.opacity ?? 1;
  const per = span > 0.001 ? Math.max(24, Math.min(Math.ceil(span * 60), Math.floor(1400 / n))) : 0, dt = per ? span / per : 0;
  // som e ângulo de cada amostra (iguais para todas as linhas)
  const sam = [];
  for (let k = 0; k <= per; k++) {
    const tau = t - span + k * dt, A0 = audioAt(fd, tau, L);
    const A = { lev: A0.lev * react, bass: A0.bass * react, mid: A0.mid * react, hi: A0.hi * react };
    sam.push({ tau, age: span - k * dt, a: TAU * N * tau / L, a2: TAU * N2 * tau / L, A, lev: A0.lev });
  }
  const gap = 0.05 + (o.width ?? 0.3) * 0.1;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const ph = arr === 'soltas' ? i * TAU / n * 0.5 + i * 0.7 : 0;
    lines.push(sam.map((s) => { const p = arrangeLine(shapePoint(shape, s.a, s.a2, s.A, ph), i, n, arr, gap); return [cx + p[0] * Rx, cy + p[1] * R, s.age, s.lev, s.tau]; }));
  }
  const alphaAt = (age) => {
    if (age <= len) return tr > 0 || len <= 0 ? 1 : (age > 0.7 * len ? 1 - ((age - 0.7 * len) / (0.3 * len)) * 0.9 : 1);
    return 0.85 * Math.pow(Math.max(0, 1 - (age - len) / Math.max(0.001, tr)), 1.4);
  };
  const look = o.look || 'liso';
  const widthAt = (age, lev) => {
    if (look !== 'pincel') return wpx;
    const u = span > 0 ? age / span : 0, taper = Math.min(1, Math.sin(Math.min(1, u) * Math.PI) * 1.6 + (u < 0.5 ? 0.35 : 0));
    return wpx * (0.45 + 0.95 * lev * react) * Math.max(0.15, taper);
  };
  // desenha todas as linhas uma vez (glow, corpo ou centro)
  const pass = (g, wMul, aMul, colFn, comp) => {
    if (!per) return;
    g.save(); if (comp) g.globalCompositeOperation = comp;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const pts of lines) {
      if (look === 'pontilhado') {
        const sp2 = Math.max(2, wpx * 2.1 * Math.max(1, wMul * 0.6));
        let acc = sp2;
        for (let k = pts.length - 1; k > 0; k--) {
          const [x0, y0, age] = pts[k], [x1, y1] = pts[k - 1], d = Math.hypot(x1 - x0, y1 - y0);
          acc += d;
          while (acc >= sp2) {
            acc -= sp2; const f = d > 0 ? 1 - acc / d : 0, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
            const al = alphaAt(age) * aMul * op; if (al <= 0.004) continue;
            g.fillStyle = colFn(span > 0 ? age / span : 0, al); g.beginPath(); g.arc(x, y, Math.max(0.6, wpx * 0.55 * wMul), 0, TAU); g.fill();
          }
        }
        continue;
      }
      const CH = 4; let dist = 0;
      if (look === 'tracejado') g.setLineDash([wpx * 2.6 * Math.max(1, wMul * 0.5), wpx * 2.2 * Math.max(1, wMul * 0.5)]);
      for (let k = 0; k < pts.length - 1; k += CH) {
        const end = Math.min(pts.length - 1, k + CH), mid = pts[Math.min(pts.length - 1, k + (CH >> 1))];
        const al = alphaAt(mid[2]) * aMul * op;
        let segLen = 0; for (let j = k; j < end; j++) segLen += Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]);
        if (al > 0.004) {
          const w = widthAt(mid[2], mid[3]) * wMul;
          g.strokeStyle = colFn(span > 0 ? mid[2] / span : 0, al); g.lineWidth = Math.max(0.5, w);
          if (look === 'tracejado') g.lineDashOffset = dist;
          g.beginPath(); g.moveTo(pts[k][0], pts[k][1]); for (let j = k + 1; j <= end; j++) g.lineTo(pts[j][0], pts[j][1]); g.stroke();
          if (look === 'pincel' && wMul <= 1.01) {
            // cerdas do pincel: fios finos ao lado do traço, com falhas que acompanham o tempo (não piscam)
            for (const [off, wf, af] of [[-0.42, 0.22, 0.55], [0.38, 0.2, 0.5], [0.12, 0.14, 0.35]]) {
              const gap2 = hash(Math.round(mid[4] * 12) + off * 10); if (gap2 < 0.18) continue;
              g.strokeStyle = colFn(span > 0 ? mid[2] / span : 0, al * af * (0.6 + 0.4 * gap2)); g.lineWidth = Math.max(0.5, w * wf);
              g.beginPath();
              for (let j = k; j <= end; j++) {
                const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
                const px = pts[j][0] - dy / dl * w * off, py = pts[j][1] + dx / dl * w * off;
                if (j === k) g.moveTo(px, py); else g.lineTo(px, py);
              }
              g.stroke();
            }
          }
        }
        dist += segLen;
      }
      if (look === 'tracejado') g.setLineDash([]);
    }
    g.restore();
  };
  const head = (g, aMul) => {
    if (!(o.head || per === 0)) return;
    const A = audioAt(fd, t, L), hr = Math.max(wpx * 0.6, (2 + (o.headSize ?? 0.4) * 26) * S * (1 + A.bass * react * 0.8));
    g.save();
    for (const pts of lines.length ? lines : []) {
      const p = pts[pts.length - 1];
      if (o.glow > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = pal(o, 0, 0.16 * o.glow * op * aMul, t, L); g.beginPath(); g.arc(p[0], p[1], hr * 3, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = pal(o, 0, op * aMul, t, L); g.beginPath(); g.arc(p[0], p[1], hr, 0, TAU); g.fill();
    }
    g.restore();
  };
  const colMain = (k, a) => pal(o, k, a, t, L);
  const blur = o.blur ?? 0, sharp = o.sharp ?? 0.5, glow = o.glow ?? 0;
  const body = (g) => {
    if (glow > 0.01) { pass(g, 3.2, 0.2 * glow, colMain, 'lighter'); pass(g, 6.5, 0.09 * glow, colMain, 'lighter'); }
    pass(g, 1, 1, colMain); head(g, 1);
  };
  if (blur > 0.01) {
    const Wc = ctx.canvas.width, Hc = ctx.canvas.height, q = 0.5, off = cv('linhaBlur', Wc * q, Hc * q), g = off.getContext('2d');
    reset(g); g.clearRect(0, 0, off.width, off.height);
    const m = ctx.getTransform(); g.setTransform(m.a * q, m.b * q, m.c * q, m.d * q, m.e * q, m.f * q);
    body(g);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bpx = (1 + blur * 24) * S;
    if (canFilter(ctx)) { const f0 = ctx.filter; ctx.filter = (f0 && f0 !== 'none' ? f0 + ' ' : '') + `blur(${bpx.toFixed(1)}px)`; ctx.drawImage(off, 0, 0, Wc, Hc); }
    else { // sem filtro (Safari antigo): reduz mais e amplia, o que também espalha a linha
      const k = 1 / (1 + blur * 5), s2 = cv('linhaBlur2', off.width * k, off.height * k), g2 = s2.getContext('2d');
      reset(g2); g2.clearRect(0, 0, s2.width, s2.height); g2.imageSmoothingEnabled = true; g2.drawImage(off, 0, 0, s2.width, s2.height);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(s2, 0, 0, Wc, Hc);
    }
    ctx.restore();
    if (sharp > 0.01) { pass(ctx, 1, sharp * 0.9, colMain); head(ctx, sharp); }
  } else body(ctx);
  // nitidez alta: um fio claro no centro deixa a linha bem definida
  if (sharp > 0.6) pass(ctx, 0.32, (sharp - 0.6) / 0.4 * 0.85, (k, a) => mix(o.palette === 'arco' ? '#ffffff' : o.color, '#ffffff', 0.7, a));
}

// ================================================================= 2) SUPERFÍCIE DE ÁGUA
let causticTiles = new Map();
function causticTile(color) {
  if (causticTiles.has(color)) return causticTiles.get(color);
  const P = 256, c = cv('caus' + color, P, P), g = c.getContext('2d'), d = g.createImageData(P, P), n = hexN(color);
  const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
    const u = x / P, v = y / P;
    const f1 = Math.sin(TAU * (3 * u + 0.45 * Math.sin(TAU * (2 * v + u)))), f2 = Math.sin(TAU * (3 * v + 0.45 * Math.sin(TAU * (2 * u - v)))), f3 = Math.sin(TAU * (2 * (u + v) + 0.35 * Math.sin(TAU * 3 * u)));
    const f = Math.min(Math.abs(f1 + f2 * 0.8), Math.abs(f2 - f3 * 0.7), Math.abs(f1 - f3));
    const a = Math.pow(Math.max(0, 1 - f * 1.6), 3.2), i = (y * P + x) * 4;
    d.data[i] = r; d.data[i + 1] = gg; d.data[i + 2] = b; d.data[i + 3] = Math.round(a * 255);
  }
  g.putImageData(d, 0, 0); causticTiles.set(color, c); if (causticTiles.size > 6) causticTiles = new Map([[color, c]]);
  return c;
}
function aguaSuperficie(ctx, W0, H0, t, L, fd, o, S) {
  const src = grab(ctx, 'aguaSrc'), Wc = src.width, Hc = src.height, sp = Math.max(0.05, o.speed ?? 1);
  const b = Math.min(1, (fd.bass || 0) * (o.intensity ?? 0.6)), op = o.opacity ?? 0.9;
  const amp = (0.002 + (o.waves ?? 0.5) * 0.022) * Wc * (1 + b * 1.6), ph = cycA(t, L, 0.35 * sp), ph2 = cycA(t, L, -0.22 * sp);
  const kf = 0.6 + (1 - Math.min(1.5, o.size ?? 0.6)) * 2.2, hs = Math.max(1, Math.round(2 * S));
  const P = rands('aguaBr', 220, 91), shine = o.shine ?? 0.5;
  const glints = (g, y0, hh, persp) => {
    if (shine <= 0.01) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const n = Math.round(30 + shine * 190);
    for (let i = 0; i < n; i++) {
      const [a, c, d, e] = P[i], depth = persp ? Math.pow(c, 1.7) : c;
      const fl = Math.max(0, Math.sin(cycA(t, L, (0.4 + d * 0.9) * sp) + e * TAU)); const al = shine * Math.pow(fl, 4) * (0.35 + 0.65 * b + 0.2) * op;
      if (al < 0.01) continue;
      const len = (5 + 34 * (persp ? depth : 0.6)) * S * (0.5 + e), th = Math.max(1, (0.8 + 2.2 * (persp ? depth : 0.6)) * S);
      const x = ((a + Math.sin(cycA(t, L, 0.05 * sp) + i) * 0.01) % 1) * Wc, y = y0 + depth * hh;
      g.fillStyle = rgba(o.color2 || '#ffffff', Math.min(1, al)); g.fillRect(x - len / 2, y - th / 2, len, th);
    }
    g.restore();
  };
  if ((o.mode || 'lago') === 'lago') {
    const hz = Math.round(Hc * clamp(o.y ?? 0.62, 0.05, 0.98)), wh = Hc - hz; if (wh < 2) return;
    const out = cv('agua', Wc, wh), g = out.getContext('2d'); reset(g);
    const gr = g.createLinearGradient(0, 0, 0, wh); gr.addColorStop(0, mix(o.color, o.color2, 0.3, 1)); gr.addColorStop(1, mix(o.color, '#000000', 0.45, 1));
    g.fillStyle = gr; g.fillRect(0, 0, Wc, wh);
    const persp = o.persp !== false;
    g.globalAlpha = clamp(o.refl ?? 0.85, 0, 1); g.imageSmoothingEnabled = true;
    for (let y = 0; y < wh; y += hs) {
      const d = y / wh, k = persp ? 0.12 + 0.88 * d : 1, u = persp ? 3 / (d + 0.08) : d * 14;
      const dx = amp * k * (Math.sin(u * kf + ph) * 0.7 + Math.sin(u * kf * 2.7 + ph2) * 0.3);
      const dy = amp * 0.35 * k * Math.sin(u * kf * 1.7 + ph2);
      const sy = clamp(hz - y - hs + dy, 0, Hc - hs), pad = Math.abs(dx) + 2;
      g.drawImage(src, 0, sy, Wc, hs, dx - pad, y, Wc + pad * 2, hs);
    }
    g.globalAlpha = 1;
    const tint = o.tint ?? 0.35;
    if (tint > 0.01) { const t2 = g.createLinearGradient(0, 0, 0, wh); t2.addColorStop(0, rgba(o.color, tint * 0.35)); t2.addColorStop(1, rgba(o.color, Math.min(1, tint * 0.95))); g.fillStyle = t2; g.fillRect(0, 0, Wc, wh); }
    glints(g, 0, wh, persp);
    if (shine > 0.01) { g.fillStyle = rgba(o.color2 || '#ffffff', 0.22 * shine); g.fillRect(0, 0, Wc, Math.max(1, 1.5 * S)); }
    // borda da água suave (sem linha dura no horizonte)
    g.globalCompositeOperation = 'destination-out'; const e = g.createLinearGradient(0, 0, 0, Math.max(2, 5 * S)); e.addColorStop(0, 'rgba(0,0,0,0.65)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, Wc, Math.max(2, 5 * S));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = op; ctx.drawImage(out, 0, hz); ctx.restore();
    return;
  }
  // vista de cima: a imagem toda ondula como no fundo de uma piscina, com a luz dançando (cáusticas)
  const a1 = cv('agua', Wc, Hc), g = a1.getContext('2d'); reset(g); g.clearRect(0, 0, Wc, Hc);
  const ws = Math.max(2, Math.round(3 * S)), kk = kf * 6 / Math.max(Wc, Hc);
  for (let y = 0; y < Hc; y += ws) { const dx = amp * (Math.sin(y * kk * 3 + ph) * 0.65 + Math.sin(y * kk * 7.3 + ph2) * 0.35); g.drawImage(src, 0, y, Wc, ws, dx - Math.abs(dx) - 2, y, Wc + Math.abs(dx) * 2 + 4, ws); }
  const a2 = cv('agua2', Wc, Hc), g2 = a2.getContext('2d'); reset(g2); g2.clearRect(0, 0, Wc, Hc);
  for (let x = 0; x < Wc; x += ws) { const dy = amp * (Math.sin(x * kk * 3 + ph2) * 0.65 + Math.sin(x * kk * 6.1 + ph) * 0.35); g2.drawImage(a1, x, 0, ws, Hc, x, dy - Math.abs(dy) - 2, ws, Hc + Math.abs(dy) * 2 + 4); }
  const tint = o.tint ?? 0.35;
  if (tint > 0.01) { g2.fillStyle = rgba(o.color, tint * 0.55); g2.fillRect(0, 0, Wc, Hc); }
  const caust = o.caust ?? 0.5;
  if (caust > 0.01) {
    const tile = causticTile(o.color2 || '#ffffff'), sc = (1 + (o.size ?? 0.6) * 2.4) * Math.max(Wc, Hc) / 1080;
    g2.save(); g2.globalCompositeOperation = 'lighter';
    for (const [fx, fy, al] of [[0.06, 0.04, 1], [-0.05, 0.07, 0.75]]) {
      const pat = g2.createPattern(tile, 'repeat'); if (!pat) break;
      const ox = cycU(t, L, fx * sp) * 256 * Math.sign(fx), oy = cycU(t, L, fy * sp) * 256;
      g2.save(); g2.globalAlpha = Math.min(1, caust * 0.55 * al * (0.7 + 0.6 * b)); g2.scale(sc, sc); g2.translate(ox, oy); g2.fillStyle = pat; g2.fillRect(-ox - 256, -oy - 256, Wc / sc + 512, Hc / sc + 512); g2.restore();
    }
    g2.restore();
  }
  glints(g2, 0, Hc, false);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = op; ctx.drawImage(a2, 0, 0); ctx.restore();
}

// ================================================================= 3) CHÃO DE TERRA QUE LEVANTA POEIRA
let groundCache = { key: '', c: null }, dirtTile = { key: '', c: null };
function makeDirtTile(color, texture) {
  const key = color + '|' + texture; if (dirtTile.key === key) return dirtTile.c;
  const P = 256, c = cv('terraTile', P, P), g = c.getContext('2d'), r = rng(4242);
  reset(g); g.fillStyle = color; g.fillRect(0, 0, P, P);
  const wrap = (x, y, rad, fn) => { for (const dx of [-P, 0, P]) for (const dy of [-P, 0, P]) if (x + dx > -rad && x + dx < P + rad && y + dy > -rad && y + dy < P + rad) fn(x + dx, y + dy); };
  // manchas de terra mais clara e mais escura
  for (let i = 0; i < 140; i++) {
    const x = r() * P, y = r() * P, rad = 6 + r() * 38, dark = r() < 0.55;
    wrap(x, y, rad, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, dark ? `rgba(0,0,0,${0.12 + r() * 0.12})` : `rgba(255,236,200,${0.06 + r() * 0.08})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - rad, py - rad, rad * 2, rad * 2); });
  }
  // pedrinhas com luz em cima e sombra embaixo
  const nPeb = Math.round(texture * 260);
  for (let i = 0; i < nPeb; i++) {
    const x = r() * P, y = r() * P, rw = 0.8 + r() * r() * 5, rh = rw * (0.5 + r() * 0.4), tone = 0.35 + r() * 0.5;
    wrap(x, y, rw + 2, (px, py) => {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(px + 0.6, py + rh * 0.45, rw, rh, 0, 0, TAU); g.fill();
      g.fillStyle = mix(color, '#e8dccb', tone, 1); g.beginPath(); g.ellipse(px, py, rw, rh, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(px - rw * 0.25, py - rh * 0.3, rw * 0.45, rh * 0.35, 0, 0, TAU); g.fill();
    });
  }
  // rachaduras finas
  g.strokeStyle = `rgba(0,0,0,${0.18 * texture})`; g.lineWidth = 0.8;
  for (let i = 0; i < Math.round(texture * 10); i++) {
    let x = r() * P, y = r() * P; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 14; g.lineTo(x, y); }
    g.stroke();
  }
  // grão fino
  const d = g.getImageData(0, 0, P, P), amt = 6 + texture * 22;
  for (let i = 0; i < d.data.length; i += 4) { const v = (r() - 0.5) * amt; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v * 0.9; }
  g.putImageData(d, 0, 0);
  dirtTile = { key, c }; return c;
}
function groundImage(Wc, Hc, hz, o) {
  const tex = o.texture ?? 0.6, persp = o.persp !== false, key = [Wc, Hc, hz, o.color, o.color2, tex, persp].join('|');
  if (groundCache.key === key) return groundCache.c;
  const gh = Hc - hz, tile = makeDirtTile(o.color || '#6b4a2f', tex), tg = tile.getContext('2d');
  const td = tg.getImageData(0, 0, 256, 256).data;
  const c = cv('terraChao', Wc, gh), g = c.getContext('2d'); reset(g);
  const out = g.createImageData(Wc, gh), od = out.data, sc = 256 / (Math.min(Wc, Hc) * 0.5);
  for (let y = 0; y < gh; y++) {
    const d = (y + 0.5) / gh, z = persp ? 1 / (d * 0.9 + 0.1) : 1.5, v = (((y * (persp ? 0 : sc)) + (persp ? z * 60 : 0)) % 256 + 256) % 256 | 0;
    for (let x = 0; x < Wc; x++) {
      const u = ((((x - Wc / 2) * sc * z * 0.45) % 256) + 256) % 256 | 0, si = (v * 256 + u) * 4, oi = (y * Wc + x) * 4;
      od[oi] = td[si]; od[oi + 1] = td[si + 1]; od[oi + 2] = td[si + 2]; od[oi + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  // névoa no horizonte e sombra perto de quem olha
  const gr = g.createLinearGradient(0, 0, 0, gh); gr.addColorStop(0, rgba(o.color2 || '#d9b48a', 0.55)); gr.addColorStop(0.35, rgba(o.color2 || '#d9b48a', 0.12)); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = gr; g.fillRect(0, 0, Wc, gh);
  g.globalCompositeOperation = 'destination-out'; const e = g.createLinearGradient(0, 0, 0, gh * 0.06); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, Wc, gh * 0.06);
  groundCache = { key, c }; return c;
}
let puffSprite = { key: '', c: null };
function puff(color) {
  if (puffSprite.key === color) return puffSprite.c;
  const c = cv('puff', 96, 96), g = c.getContext('2d'); reset(g); g.clearRect(0, 0, 96, 96);
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48); gr.addColorStop(0, rgba(color, 0.9)); gr.addColorStop(0.45, rgba(color, 0.45)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96); puffSprite = { key: color, c }; return c;
}
function chaoTerra(ctx, W0, H0, t, L, fd, o, S) {
  const Wc = ctx.canvas.width, Hc = ctx.canvas.height, Sc = Math.min(Wc, Hc) / 1080, hz = Math.round(Hc * clamp(o.y ?? 0.72, 0.05, 0.97)), gh = Hc - hz;
  const op = o.opacity ?? 1, react = o.intensity ?? 0.8, sp = Math.max(0.05, o.speed ?? 1);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (o.ground !== false && gh > 2) { ctx.globalAlpha = op; ctx.drawImage(groundImage(Wc, Hc, hz, o), 0, hz); }
  // poeira: cada ponto do chão solta nuvens em instantes fixos; a força vem do som daquele instante
  const nE = Math.round(4 + (o.dust ?? 0.6) * 36), P = rands('poeiraChao', nE, 73), mode = o.mode || 'graves';
  const slots = Math.max(1, Math.round(L / (0.22 / sp))), T = L / slots, life = 1.3 + (o.rise ?? 0.5) * 2.4, spr = puff(o.color2 || '#d9b48a');
  const wind = o.wind ?? 0.2;
  for (let e = 0; e < nE; e++) {
    const [ex, ed, eo, ew] = P[e], dep = o.persp !== false ? 0.35 + 0.65 * ed : 1, yg = hz + Math.max(1, gh) * (0.1 + 0.85 * Math.pow(ed, 1.2)), off = eo * T;
    const k0 = Math.floor((t - life - off) / T) + 1, k1 = Math.floor((t - off) / T);
    for (let k = k0; k <= k1; k++) {
      const ts = k * T + off, age = t - ts; if (age < 0 || age > life) continue;
      const km = ((k % slots) + slots) % slots, hh = hash(e * 131 + km * 7.13);
      const A = audioAt(fd, ts, L);
      const beat = Math.max(0, A.bass * react * 1.6 - 0.25), calm = hh < 0.4 ? 0.3 + 0.4 * hh + A.lev * react * 0.3 : 0;
      const str = mode === 'graves' ? beat : mode === 'sempre' ? calm : Math.max(beat, calm);
      if (str < 0.03) continue;
      const rise = (o.rise ?? 0.5) * Hc * 0.3 * dep * (1 - Math.exp(-age * 1.3)) + age * Hc * 0.008;
      const x = ex * Wc + wind * age * Wc * 0.07 + Math.sin(age * 2.2 + hh * 6) * Wc * 0.012 * dep, y = yg - rise;
      const rad = (30 + 110 * (o.size ?? 0.6)) * Sc * dep * (0.45 + age * 0.9) * (0.6 + Math.min(1, str) * 0.6);
      const fade = (age < 0.12 ? age / 0.12 : 1) * Math.pow(1 - age / life, 1.3), al = Math.min(1, str * 1.4) * op * 0.8 * fade;
      if (al < 0.01) continue;
      ctx.globalAlpha = al; ctx.drawImage(spr, x - rad, y - rad, rad * 2, rad * 2);
      ctx.globalAlpha = al * 0.7; ctx.drawImage(spr, x - rad * 0.4 + (hh - 0.5) * rad, y - rad * 0.35, rad * 1.3, rad * 1.3);
      // grãos que pulam nas batidas fortes
      if (o.grains !== false && beat > 0.35 && age < 0.9) {
        ctx.fillStyle = mix(o.color || '#6b4a2f', '#000000', 0.25, 1);
        for (let j = 0; j < 5; j++) {
          const hj = hash(e * 17 + km * 3.7 + j), vx = (hj - 0.5) * Wc * 0.12 * dep, v0 = (0.25 + hash(j * 9 + e) * 0.5) * Hc * 0.5 * dep * beat;
          const gx = ex * Wc + vx * age, gy = yg - (v0 * age - 0.5 * Hc * 1.6 * dep * age * age); if (gy > yg) continue;
          const s = Math.max(1, (1 + hj * 2.5) * Sc * dep);
          ctx.globalAlpha = op * Math.min(1, beat) * (1 - age / 0.9); ctx.fillRect(gx, gy, s, s);
        }
      }
    }
  }
  ctx.restore();
}

// ================================================================= tipos (lidos pelo painel e pelo assistente)
const R = (key, label, min, max, step, unit) => ({ key, label, type: 'range', min, max, step, ...(unit ? { unit } : {}) });
const SEL = (key, label, opts) => ({ key, label, type: 'select', options: opts.map(([v, t]) => ({ v, t })) });
const base = (o) => ({ on: true, color: '#ffffff', color2: '#9fd8ff', x: 0.5, y: 0.5, size: 0.6, opacity: 0.85, intensity: 0.7, speed: 1, ...o });
const PALC = SEL('palette', 'Cores', [['duas', 'Cor → Cor 2 (da ponta ao fim)'], ['arco', 'Arco-íris girando']]);
const SPDC = R('speed', 'Velocidade', 0, 3, 0.1);

export const SOM_TYPES = {
  linhaSom: { name: 'Linha que desenha com o som', icon: '✏️',
    def: base({ color: '#7cf7ff', color2: '#ff7ad9', size: 0.75, opacity: 0.95, intensity: 0.8, shape: 'livre', lines: 1, arrange: 'giro', len: 1.2, trail: 0, width: 0.25, blur: 0, sharp: 0.5, glow: 0.4, look: 'liso', head: true, headSize: 0.35, palette: 'duas' }),
    extra: [SEL('shape', 'Formato do desenho', LINE_SHAPES), R('len', 'Comprimento da linha (0 = só um ponto)', 0, 6, 0.1, 's'), R('trail', 'Rastro que vai sumindo (0 = sem rastro)', 0, 20, 0.5, 's'),
      R('lines', 'Quantidade de linhas', 1, 12, 1), SEL('arrange', 'Como ficam as várias linhas', [['giro', 'Girando em volta do centro'], ['espelho', 'Espelhadas'], ['soltas', 'Cada uma no seu caminho'], ['paralelas', 'Lado a lado (fita)']]),
      R('width', 'Grossura', 0, 1, 0.01), R('blur', 'Desfoque', 0, 1, 0.01), R('sharp', 'Nitidez (linha definida por cima)', 0, 1, 0.01), R('glow', 'Brilho', 0, 1, 0.01),
      SEL('look', 'Aparência do traço', [['liso', 'Linha lisa'], ['pincel', 'Pincel'], ['pontilhado', 'Pontilhada'], ['tracejado', 'Tracejada']]),
      { key: 'head', label: 'Ponto na ponta', type: 'check' }, R('headSize', 'Tamanho do ponto', 0, 1, 0.01), PALC, SPDC] },
  aguaSuperficie: { name: 'Superfície de água', icon: '🌊',
    def: base({ color: '#1f5f7a', color2: '#dff6ff', y: 0.62, size: 0.6, opacity: 0.95, intensity: 0.6, mode: 'lago', waves: 0.5, refl: 0.85, tint: 0.35, shine: 0.5, caust: 0.5, persp: true }),
    extra: [SEL('mode', 'Tipo', [['lago', 'Lago com reflexo (água embaixo)'], ['cima', 'Vista de cima (fundo de piscina)']]), R('y', 'Altura da água (lago)', 0.05, 0.98, 0.01),
      R('waves', 'Ondulação', 0, 1, 0.01), R('refl', 'Reflexo (lago)', 0, 1, 0.01), R('tint', 'Cor da água', 0, 1, 0.01), R('shine', 'Brilhos na água', 0, 1, 0.01),
      R('caust', 'Luz dançando no fundo (vista de cima)', 0, 1, 0.01), { key: 'persp', label: 'Perspectiva (ondas maiores perto)', type: 'check' }, SPDC] },
  chaoTerra: { name: 'Chão de terra com poeira', icon: '🏜️',
    def: base({ color: '#6b4a2f', color2: '#d9b48a', y: 0.72, size: 0.6, opacity: 1, intensity: 0.8, ground: true, texture: 0.6, dust: 0.6, rise: 0.5, wind: 0.2, mode: 'graves', grains: true, persp: true }),
    extra: [{ key: 'ground', label: 'Mostrar o chão de terra', type: 'check' }, R('y', 'Altura do chão', 0.05, 0.97, 0.01), R('texture', 'Pedrinhas e textura', 0, 1, 0.01),
      SEL('mode', 'Quando a poeira levanta', [['graves', 'Nas batidas (graves)'], ['sempre', 'O tempo todo (vento)'], ['ambos', 'Os dois']]),
      R('dust', 'Quantidade de poeira', 0, 1, 0.01), R('rise', 'Altura que a poeira sobe', 0, 1, 0.01), R('wind', 'Vento (← →)', -1, 1, 0.01),
      { key: 'grains', label: 'Grãos pulando nas batidas', type: 'check' }, { key: 'persp', label: 'Perspectiva', type: 'check' }, SPDC] },
};
export const SOM_DRAW = { linhaSom, aguaSuperficie, chaoTerra };
