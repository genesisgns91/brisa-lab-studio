// Service Worker: guarda o app inteiro para funcionar offline.
const VERSION = 'brisa-v2.3.1';
// Amostras reais (samples/) ficam num cache próprio, que não é apagado a cada versão.
const SAMPLES = 'brisa-samples-v1';
// Bibliotecas de IA (MediaPipe, Transformers.js): grandes, ficam num cache próprio (trocar o nome ao atualizar a biblioteca).
const AI = 'brisa-ai-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/layout.css', 'css/pro.css',
  'icons/icon.svg', 'icons/logo.svg', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png',
  'vendor/tone.js', 'vendor/mediabunny.min.mjs', 'vendor/mediabunny-mp3-encoder.min.mjs',
  'js/app.js', 'js/canal.js', 'js/capa-editor.js', 'js/capa-ui.js', 'js/video/vfx-canal.js', 'fonts/im-fell-english-italic.woff2', 'fonts/karla.woff2', 'fonts/eb-garamond.woff2', 'fonts/eb-garamond-italic.woff2', 'fonts/sacramento.woff2', 'fonts/dancing-script.woff2', 'fonts/great-vibes.woff2', 'js/project-link.js', 'js/ux.js', 'js/shell.js', 'js/sync.js', 'js/studio.js', 'js/studio-pro.js', 'js/studio-tools.js', 'js/mesa.js', 'js/editor-pro.js', 'js/studio-assist.js', 'js/note-assist.js', 'js/commons.js', 'js/db.js', 'js/presets.js', 'js/ai.js',
  'js/audio/dsp.js', 'js/audio/strip.js', 'js/audio/strip-worklet.js', 'js/audio/warp.js', 'js/audio/popular.js', 'js/audio/nature.js', 'js/audio/nature-worker.js', 'js/audio/music.js', 'js/audio/engine.js', 'js/audio/wav.js', 'js/audio/timeline.js', 'js/audio/inst-defs.js', 'js/audio/instruments.js', 'js/audio/effects.js', 'js/video/vfx.js', 'js/audio/master.js', 'js/audio/rcache.js', 'js/audio/postfx.js', 'js/audio/pack.js', 'js/audio/offmain.js', 'js/audio/dsp-worker.js', 'js/audio/clipfx.js', 'js/audio/fxmore.js', 'js/audio/voice.js', 'js/audio/mixcheck.js', 'js/audio/nature2.js', 'js/audio/nature3.js', 'js/audio/inst-types.js', 'js/audio/custom-inst.js', 'js/composer.js', 'js/recipes.js', 'js/audio/samples.js', 'js/audio/sample-data.js', 'js/audio/artic.js', 'js/audio/noteplay.js', 'js/audio/lofi.js', 'js/audio/jazz.js', 'js/audio/packs.js', 'js/audio/urban.js', 'js/audio/cine.js', 'js/audio/afro.js', 'js/audio/brasil.js', 'js/audio/rock.js', 'js/audio/electro.js', 'js/audio/separate.js', 'js/audio/separate-worker.js',
  'js/imagem/ajustes.js', 'js/imagem/retoque.js', 'js/imagem/artes.js', 'js/imagem/ferramentas.js', 'js/imagem/paineis.js', 'js/imagem/arquivo.js', 'fonts/bebas-neue.woff2', 'fonts/anton.woff2', 'fonts/oswald.woff2', 'fonts/oswald-bold.woff2', 'fonts/montserrat.woff2', 'fonts/montserrat-bold.woff2', 'fonts/poppins.woff2', 'fonts/poppins-bold.woff2', 'fonts/playfair-display.woff2', 'fonts/playfair-display-bold.woff2', 'fonts/abril-fatface.woff2', 'fonts/cinzel.woff2', 'fonts/cinzel-bold.woff2', 'fonts/lobster.woff2', 'fonts/pacifico.woff2', 'fonts/caveat.woff2', 'fonts/caveat-bold.woff2', 'fonts/permanent-marker.woff2', 'fonts/bangers.woff2', 'fonts/righteous.woff2', 'fonts/orbitron.woff2', 'fonts/orbitron-bold.woff2', 'fonts/press-start-2p.woff2',
  'js/video/analysis.js', 'js/video/ai-tools.js', 'js/video/asr-worker.js', 'js/video/background.js', 'js/video/visuals.js', 'js/video/viz-som.js', 'js/video/vfx-caleido.js', 'js/video/elements.js', 'js/video/export.js', 'js/video/export-job.js', 'js/video/gl-grade.js', 'js/video/gl-fx.js', 'js/video/vfx-cine.js', 'js/video/library.js', 'js/video/formats.js', 'js/video/assist.js',
  'js/video/elements-mais.js', 'js/video/anima.js', 'js/video/montagem.js', 'js/video/mont-som.js', 'js/video/mont-analise.js', 'js/video/mont-ui.js', 'js/video/mont-modelos.js', 'js/video/extras-ui.js',
];

// cache: 'reload' = sempre do servidor: o cache comum do navegador (10 min no GitHub Pages) podia misturar arquivos da versão antiga com a nova.
// Primeira instalação: ativa na hora. Atualização: espera a pessoa tocar em "Atualizar" (mensagem 'skip'),
// assim a página aberta nunca mistura arquivos de duas versões.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== SAMPLES && k !== AI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const ai = /\/vendor\/(transformers|mediapipe|demucs-web)\//.test(url.pathname);
  if (ai || (url.pathname.includes('/samples/') && !url.pathname.endsWith('.json'))) {
    e.respondWith(caches.open(ai ? AI : SAMPLES).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch((err) => { if (req.mode === 'navigate') return caches.match('index.html'); throw err; })) // sem internet: a tela do app só no lugar de páginas, nunca no lugar de um arquivo
  );
});
