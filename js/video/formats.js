// Formatos de vídeo (separado do exportador para o app abrir sem carregar o Mediabunny).
export const FORMATS = {
  '16:9': { name: '16:9 (YouTube)', sizes: { '720p': [1280, 720], '1080p': [1920, 1080], '1440p': [2560, 1440], '4K': [3840, 2160] } },
  '9:16': { name: '9:16 (Shorts / Reels)', sizes: { '720p': [720, 1280], '1080p': [1080, 1920] } },
  '1:1': { name: '1:1 (quadrado)', sizes: { '720p': [720, 720], '1080p': [1080, 1080], '1440p': [1440, 1440] } },
};
