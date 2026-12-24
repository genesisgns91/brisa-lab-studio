// Formatos de vídeo (separado do exportador para o app abrir sem carregar o Mediabunny).
// v1.77: 480p (teste rápido / arquivo pequeno) e Shorts/quadrado em 1440p e 4K.
export const FORMATS = {
  '16:9': { ar: [16, 9], ic: '▭', use: 'YouTube', name: '16:9 (YouTube)', sizes: { '480p': [854, 480], '720p': [1280, 720], '1080p': [1920, 1080], '1440p': [2560, 1440], '4K': [3840, 2160] } },
  '9:16': { ar: [9, 16], ic: '▯', use: 'Shorts', name: '9:16 (Shorts / Reels)', sizes: { '480p': [480, 854], '720p': [720, 1280], '1080p': [1080, 1920], '1440p': [1440, 2560], '4K': [2160, 3840] } },
  '1:1': { ar: [1, 1], ic: '◻', use: '', name: '1:1 (quadrado)', sizes: { '480p': [480, 480], '720p': [720, 720], '1080p': [1080, 1080], '1440p': [1440, 1440], '4K': [2160, 2160] } },
  // v2.0: feed do Instagram/Facebook, cinema e tela clássica
  '4:5': { ar: [4, 5], ic: '▯', use: 'Feed', name: '4:5 (feed do Instagram)', sizes: { '480p': [480, 600], '720p': [720, 900], '1080p': [1080, 1350], '1440p': [1440, 1800], '4K': [2160, 2700] } },
  '21:9': { ar: [64, 27], ic: '▬', use: 'Cinema', name: '21:9 (cinema)', sizes: { '480p': [1024, 432], '720p': [1706, 720], '1080p': [2560, 1080], '1440p': [3414, 1440], '4K': [3840, 1620] } },
  '4:3': { ar: [4, 3], ic: '▭', use: 'Clássico', name: '4:3 (tela clássica)', sizes: { '480p': [640, 480], '720p': [960, 720], '1080p': [1440, 1080], '1440p': [1920, 1440], '4K': [2880, 2160] } },
};
