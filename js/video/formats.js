// Formatos de vídeo (separado do exportador para o app abrir sem carregar o Mediabunny).
// v1.77: 480p (teste rápido / arquivo pequeno) e Shorts/quadrado em 1440p e 4K.
export const FORMATS = {
  '16:9': { name: '16:9 (YouTube)', sizes: { '480p': [854, 480], '720p': [1280, 720], '1080p': [1920, 1080], '1440p': [2560, 1440], '4K': [3840, 2160] } },
  '9:16': { name: '9:16 (Shorts / Reels)', sizes: { '480p': [480, 854], '720p': [720, 1280], '1080p': [1080, 1920], '1440p': [1440, 2560], '4K': [2160, 3840] } },
  '1:1': { name: '1:1 (quadrado)', sizes: { '480p': [480, 480], '720p': [720, 720], '1080p': [1080, 1080], '1440p': [1440, 1440], '4K': [2160, 2160] } },
};
