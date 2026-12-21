// Brisa Lab Studio — v1.84: dois efeitos avulsos pensados para pinturas paradas que ganham vida
// (formato do canal The Rabbit Hole Radio), mas que servem para qualquer vídeo:
//  - Lanternas e chamas piscando: brilhos quentes que tremulam devagar em pontos da imagem.
//  - Papel de aquarela: grão e fibras de papel por cima (parado, não mexe no loop).
// Os dois fecham o loop sem emenda (ciclos inteiros por loop) e não reagem ao som, a menos que você queira.
import { rng } from '../audio/dsp.js';

const TAU = Math.PI * 2;
const R = (key, label, min, max, step) => ({ key, label, min, max, step });
const AMT = R('amount', 'Intensidade', 0, 1, 0.01);
const qL = (f, L) => Math.max(1, Math.round(f * L)) / L;
function rgba(hex, a) {
  const hh = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(hh.length === 3 ? hh.split('').map((c) => c + c).join('') : hh, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export const CANAL_VFX = {
  lanternas: { name: 'Lanternas e chamas piscando', icon: '🏮', group: 'Luz',
    def: { amount: 0.55, count: 5, size: 0.35, flicker: 0.45, speed: 0.8, color: '#ffd9a0', x: 0.5, y: 0.55, spreadX: 0.7, spreadY: 0.35, seed: 1, react: 0 },
    controls: [AMT, R('count', 'Quantidade de luzes', 1, 24, 1), R('size', 'Tamanho do brilho', 0.05, 1, 0.01), R('flicker', 'Quanto pisca', 0, 1, 0.01), R('speed', 'Velocidade', 0.2, 3, 0.1),
      { key: 'color', label: 'Cor da luz', type: 'color' }, R('x', 'Onde ficam (esquerda ↔ direita)', 0, 1, 0.01), R('y', 'Onde ficam (cima ↔ baixo)', 0, 1, 0.01),
      R('spreadX', 'Espalhar na largura', 0, 1, 0.01), R('spreadY', 'Espalhar na altura', 0, 1, 0.01), R('seed', 'Trocar posições', 1, 60, 1), R('react', 'Pulsa com o som', 0, 1, 0.01)] },
  papel: { name: 'Papel de aquarela (grão e fibras)', icon: '📜', group: 'Estilo',
    def: { amount: 0.35, scale: 1, color: '#e6d6bb', fibers: 0.5 },
    controls: [AMT, R('scale', 'Tamanho do grão', 0.5, 3, 0.05), R('fibers', 'Fibras do papel', 0, 1, 0.01), { key: 'color', label: 'Tom do papel', type: 'color' }] },
};

let paperTile = null, paperKey = '';
function paper(scale, fibers) {
  const key = scale.toFixed(2) + '|' + fibers.toFixed(2);
  if (paperTile && paperKey === key) return paperTile;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), r = rng(717);
  // grão: ruído em duas escalas (fino e manchas suaves), tudo em cinza claro para "multiplicar"
  const im = g.createImageData(N, N), d = im.data;
  const coarse = new Float32Array(33 * 33); for (let i = 0; i < coarse.length; i++) coarse[i] = r();
  const cs = N / 32 / Math.max(0.5, scale);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = (x / cs) % 32, gy = (y / cs) % 32, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const a = coarse[y0 * 33 + x0], b = coarse[y0 * 33 + ((x0 + 1) % 32)], cc = coarse[((y0 + 1) % 32) * 33 + x0], dd = coarse[((y0 + 1) % 32) * 33 + ((x0 + 1) % 32)];
    const v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + dd * fx) * fy;
    const k = 236 + v * 14 + (r() - 0.5) * 22;
    const i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, k)); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // fibras: traços finos e curtos, um pouco mais escuros
  g.lineCap = 'round';
  const nf = Math.round(900 * fibers);
  for (let i = 0; i < nf; i++) {
    const x = r() * N, y = r() * N, len = (6 + r() * 26) * scale, ang = r() * TAU;
    g.strokeStyle = `rgba(120,100,80,${0.05 + r() * 0.08})`; g.lineWidth = 0.6 + r() * 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang + 0.6) * len * 0.5, y + Math.sin(ang + 0.6) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
  }
  paperTile = c; paperKey = key;
  return c;
}

/** Instala os efeitos em vfx.js. */
export function installCanal(TYPES, FX) {
  Object.assign(TYPES, CANAL_VFX);
  FX.lanternas = function (ctx, W, H, t, L, fd, o, S) {
    const r = rng(1000 + (o.seed | 0) * 7), n = Math.max(1, o.count | 0), M = Math.min(W, H);
    const lv = (fd && fd.level) || 0;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const x = W * (o.x + (r() - 0.5) * o.spreadX), y = H * (o.y + (r() - 0.5) * o.spreadY);
      const f1 = qL((0.35 + r() * 0.5) * o.speed, L), f2 = qL((1.1 + r() * 1.4) * o.speed, L), f3 = qL((2.7 + r() * 2.2) * o.speed, L);
      const p1 = r(), p2 = r(), p3 = r(), sz = 0.6 + r() * 0.8;
      // tremulação de chama: três ondas com períodos inteiros no loop
      const fl = 0.5 * Math.sin(TAU * (f1 * t + p1)) + 0.32 * Math.sin(TAU * (f2 * t + p2)) + 0.18 * Math.sin(TAU * (f3 * t + p3));
      const k = Math.max(0, 1 + o.flicker * 0.55 * fl + (o.react || 0) * lv * 0.6);
      const rad = M * (0.02 + o.size * 0.16) * sz * (0.9 + 0.1 * k);
      const a = Math.min(1, o.amount * 0.75 * k);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.25, rgba(o.color, a * 0.45)); g.addColorStop(1, rgba(o.color, 0));
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  };
  FX.papel = function (ctx, W, H, t, L, fd, o) {
    const tile = paper(o.scale || 1, o.fibers ?? 0.5);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = Math.min(1, o.amount);
    const pat = ctx.createPattern(tile, 'repeat');
    const k = Math.max(1, Math.min(W, H) / 1080);
    pat.setTransform?.(new DOMMatrix().scale(k, k));
    ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, o.amount * 0.35); ctx.fillStyle = o.color || '#e6d6bb'; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };
}
