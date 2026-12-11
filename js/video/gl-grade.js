// Brisa Lab Studio — atalho rápido para os efeitos de COR (filtro, ajustes, curvas,
// LUT, duas cores). Esses efeitos mudam cada pixel sozinho, sem olhar os vizinhos,
// então dá para "fotografar" o resultado deles numa tabela de cores (LUT 3D 64³):
// rodamos o próprio efeito UMA vez numa imagem com todas as cores, e depois cada
// quadro só consulta a tabela na placa de vídeo (WebGL2). O resultado é o mesmo
// (diferença menor que 1 tom em 255), mas muito mais rápido do que copiar e filtrar
// o quadro inteiro várias vezes. Se o aparelho não tiver WebGL2, volta ao jeito antigo.

const N = 64; // pontos por canal (64³ cores)
const TILE = 8; // 8×8 blocos de 64×64 = imagem 512×512
const SZ = N * TILE;

let gl = null, glCanvas = null, prog = null, srcTex = null, lutTex = null, failed = false, curLut = null;
const cache = new Map(); // chave -> Uint8Array(N³*4) (RGBA)
let bakeCanvas = null;

function identityImage(ctx) {
  const im = ctx.createImageData(SZ, SZ);
  const d = im.data;
  for (let b = 0; b < N; b++) {
    const tx = (b % TILE) * N, ty = Math.floor(b / TILE) * N;
    for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
      const i = ((ty + g) * SZ + tx + r) * 4;
      d[i] = Math.round(r * 255 / (N - 1)); d[i + 1] = Math.round(g * 255 / (N - 1)); d[i + 2] = Math.round(b * 255 / (N - 1)); d[i + 3] = 255;
    }
  }
  return im;
}

/** Roda os efeitos de cor numa imagem com todas as cores e devolve a tabela (layout 3D). */
function bake(list, run) {
  if (!bakeCanvas) { bakeCanvas = document.createElement('canvas'); bakeCanvas.width = SZ; bakeCanvas.height = SZ; }
  const ctx = bakeCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
  ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.putImageData(identityImage(ctx), 0, 0); ctx.restore();
  for (const o of list) { ctx.save(); try { run(ctx, SZ, SZ, o); } finally { ctx.restore(); } }
  const d = ctx.getImageData(0, 0, SZ, SZ).data;
  // reordena para textura 3D: x = r, y = g, z = b
  const out = new Uint8Array(N * N * N * 4);
  for (let b = 0; b < N; b++) {
    const tx = (b % TILE) * N, ty = Math.floor(b / TILE) * N;
    for (let g = 0; g < N; g++) {
      const src = ((ty + g) * SZ + tx) * 4, dst = (b * N * N + g * N) * 4;
      out.set(d.subarray(src, src + N * 4), dst);
    }
  }
  return out;
}

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler2D src; uniform sampler3D lut; in vec2 uv; out vec4 o;
void main() {
  vec3 c = texture(src, uv).rgb;
  vec3 q = c * ${((N - 1) / N).toFixed(8)} + ${(0.5 / N).toFixed(8)};
  o = vec4(texture(lut, q).rgb, 1.0);
}`;

function setup(W, H) {
  if (failed) return false;
  if (!gl) {
    try {
      glCanvas = document.createElement('canvas');
      gl = glCanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
      if (!gl) throw new Error('sem webgl2');
      // placa de vídeo "de mentira" (desenho por software) seria mais lenta que o jeito normal
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rend = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rend) && !globalThis.__gradeForce) throw new Error('renderizador por software: ' + rend);
      const sh = (type, srcCode) => { const s = gl.createShader(type); gl.shaderSource(s, srcCode); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      srcTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      lutTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, lutTex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
      gl.uniform1i(gl.getUniformLocation(prog, 'src'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'lut'), 1);
      glCanvas.addEventListener('webglcontextlost', () => { failed = true; gl = null; });
    } catch (e) { console.warn('Atalho de cor por WebGL indisponível:', e.message); failed = true; gl = null; return false; }
  }
  if (glCanvas.width !== W || glCanvas.height !== H) { glCanvas.width = W; glCanvas.height = H; }
  return true;
}

/**
 * Aplica uma sequência de efeitos de cor de uma vez. `run(ctx, W, H, o)` desenha um
 * efeito do jeito antigo (usado só para montar a tabela). Retorna false se não deu.
 */
export function gradeFast(ctx, W, H, list, keyOf, run) {
  if (failed || !setup(W, H)) return false;
  try {
    const key = list.map(keyOf).join('|');
    let lut = cache.get(key);
    if (!lut) {
      lut = bake(list, run);
      cache.set(key, lut);
      if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, lutTex);
    if (curLut !== lut) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut); curLut = lut; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.isContextLost()) { failed = true; return false; }
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(glCanvas, 0, 0, W, H); ctx.restore();
    return true;
  } catch (e) { console.warn('Atalho de cor falhou; usando o jeito normal.', e); failed = true; return false; }
}

/** Para testes: desliga/religa o atalho. */
export function setGradeFast(on) { failed = !on; }
