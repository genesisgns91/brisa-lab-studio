// Brisa Lab Studio — passos de efeito na placa de vídeo (WebGL2) que o canvas 2D não tem.
// Hoje: nitidez (máscara de nitidez / unsharp mask). Se o aparelho não tiver WebGL2 ou
// só tiver GPU "de mentira" (desenho por software), devolve false e o efeito usa o processador.

let gl = null, glCanvas = null, prog = null, tex = null, failed = false, uK = null, uPx = null;

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
// média de 12 vizinhos em dois anéis (parecido com um desfoque gaussiano pequeno) e realce da diferença
const FS = `#version 300 es
precision highp float;
uniform sampler2D src; uniform float k; uniform vec2 px; in vec2 uv; out vec4 o;
void main() {
  vec3 c = texture(src, uv).rgb, s = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0471976;
    vec2 d = vec2(cos(a), sin(a));
    s += texture(src, uv + d * px).rgb * 0.6 + texture(src, uv + d * px * 2.0).rgb * 0.4;
  }
  s /= 6.0;
  vec3 r = c + (c - s) * k;
  // evita halos claros/escuros fortes demais nas bordas
  o = vec4(clamp(r, min(c, s) - 0.25, max(c, s) + 0.25), 1.0);
}`;

function setup(W, H) {
  if (failed) return false;
  if (!gl) {
    try {
      glCanvas = document.createElement('canvas');
      gl = glCanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
      if (!gl) throw new Error('sem webgl2');
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rend = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rend) && !globalThis.__gradeForce) throw new Error('renderizador por software: ' + rend);
      const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
      gl.uniform1i(gl.getUniformLocation(prog, 'src'), 0);
      uK = gl.getUniformLocation(prog, 'k'); uPx = gl.getUniformLocation(prog, 'px');
      glCanvas.addEventListener('webglcontextlost', () => { failed = true; gl = null; });
    } catch (e) { console.warn('Nitidez pela placa de vídeo indisponível:', e.message); failed = true; gl = null; return false; }
  }
  if (glCanvas.width !== W || glCanvas.height !== H) { glCanvas.width = W; glCanvas.height = H; }
  return true;
}

/** Nitidez no quadro inteiro. k = força, rad = raio em pixels. */
export function sharpenGL(ctx, W, H, k, rad) {
  if (failed || !setup(W, H)) return false;
  try {
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
    gl.uniform1f(uK, k); gl.uniform2f(uPx, rad / W, rad / H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.isContextLost()) { failed = true; return false; }
    ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(glCanvas, 0, 0, W, H); ctx.restore();
    return true;
  } catch (e) { console.warn('Nitidez pela GPU falhou; usando o processador.', e); failed = true; return false; }
}
