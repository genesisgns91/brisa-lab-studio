# Brisa Lab Studio — Etapa 1

PWA para criar **música lo-fi, sons de meditação e ambientes da natureza** e transformá-los em **WAV e vídeos MP4 com loop imperceptível**, prontos para o YouTube. Funciona **offline**, no celular e no computador, sem login e sem servidor. Tudo é 100% gratuito.

## Como abrir

- **Pelo link do GitHub Pages** (depois de publicado): abra no Chrome/Edge/Safari. No celular, use "Adicionar à tela inicial" para instalar. Depois da primeira visita, funciona sem internet.
- **No computador, sem internet:** a pasta precisa ser servida por HTTP (o navegador bloqueia módulos JS em `file://`). Com Python instalado: `python3 -m http.server 8080` dentro da pasta e abra `http://localhost:8080`.

Navegadores recomendados: **Chrome ou Edge (computador/Android)** para exportar vídeos longos. Safari 17+ funciona para tocar e exportar vídeos curtos.

## O que dá para fazer

### 1.1 Sons (aba "Sons")
- **23 sons gerados por código**, em grupos: Água (chuva, chuva no telhado, trovões, ondas, riacho, gotas na caverna), Ar (vento, vento nas árvores), Fogo (lareira), Vida (pássaros, grilos, batimento cardíaco), Ruídos (branco, rosa, marrom, ventilador), Foco (biblioteca silenciosa, relógio), Meditação (tigelas tibetanas, mantra OM sintetizado) e Frequências (batida binaural, tom isocrônico, frequências puras 174–963 Hz e 432/528 Hz).
- Toque no ícone para ligar/desligar, deslize para o volume, e em **Ajustes** mude intensidade, nota ou onda cerebral.
- **21 presets prontos** por nicho (dormir, estudar, meditar, transe, a dois…) e **Meus presets** salvos no aparelho.
- **Timer para dormir** (15 min a 8 h) com volume diminuindo suavemente.
- **Nova variação dos sons**: gera outra versão (gotas, ondas e pássaros em outros momentos).

### 1.2 Música (aba "Música")
- **12 estilos**: Lo-fi hip hop, Jazz suave, Blues, Piano instrumental, Ambiente, Dormir, Meditação, Transe hipnótico, Violão dedilhado, Rock acústico, Beat rap (boom bap) e Romântico/sensual (R&B).
- Cada **variação** (🎲) compõe novos acordes, melodia, baixo e bateria a partir de uma semente: a música é **original a cada clique**.
- Instrumentos por parte (bateria, baixo, acordes, melodia, pad, brilhos/arpejo): piano, piano elétrico, violão, guitarra limpa, pad, sinos, flauta e órgão.
- Efeitos: **Lo-fi** (vinil, fita, chiado, saturação), **Meditação** (espaço amplo), **Sonho** e **Limpo**, com controles finos.

### 1.3 Loop perfeito e WAV
- O áudio é gerado de forma **circular**: o fim continua exatamente no começo (reverb e notas que passam do fim "voltam" para o início).
- Exporte **1 loop** ou durações de 3 min a 10 h, em **WAV 48 kHz 24 bits**, com volume final ajustado (≈ −14 LUFS padrão YouTube, ou mais suave para dormir).
- **Variações da música** (até 8) com transição suave entre elas, para vídeos longos menos repetitivos.

### 1.4 e 1.5 Vídeo (abas "Vídeo" e "Exportar")
- Fundo: **imagem, GIF animado ou clipe de vídeo** (guardados no aparelho) ou degradê animado.
- Formatos **16:9** (720p a 4K), **9:16** (Shorts/Reels) e **1:1**; 24, 30 ou 60 fps.
- **10 efeitos que reagem ao som**, combináveis e com cor, posição, tamanho, transparência e intensidade: barras de espectro, clássico de media player (LED com picos), linha de onda, círculo radial (barras/onda/pontos), pulso nos graves, montanhas de som, formas abstratas, partículas/vaga-lumes/poeira/neve, chuva visual e texto/título.
- Fundo com zoom lento, pulso com os graves, vibração suave, desfoque, tom de cor, vinheta e grão de filme.
- O vídeo fecha o loop: GIFs e clipes são ajustados para caber um número inteiro de ciclos, e clipes recebem uma transição suave no ponto de emenda.
- MP4 com **H.264 (ou VP9/AV1 se necessário) + AAC 48 kHz**, bitrate próximo das recomendações do YouTube. O bloco do loop é desenhado e codificado **uma vez** e depois repetido, então vídeos de horas ficam prontos rápido. No Chrome/Edge do computador, "Salvar direto no disco" permite arquivos de vários GB.

## Monetização no YouTube: o que ajuda

O YouTube não proíbe vídeos de chuva, lo-fi ou meditação, mas desde julho de 2025 a regra de **"conteúdo inautêntico"** (antes "repetitivo") tira a monetização de canais com vídeos **produzidos em massa, quase idênticos ou com pouca variação**, e a de **conteúdo reutilizado** pega material de terceiros sem contribuição sua. Em 2026 o YouTube reforçou isso contra vídeos de baixo esforço feitos em série. Para ficar no padrão mais alto:

1. **Cada vídeo deve ser único.** Use nova variação de música e de sons, outro fundo, outros efeitos e outra paleta. Não suba o mesmo loop com títulos diferentes.
2. **Em vídeos longos, use 4 ou mais variações da música.** Um loop de 1 minuto repetido por 10 horas é o caso típico de conteúdo repetitivo.
3. **Mostre a sua curadoria.** Título, descrição e capa feitos por você, explicando o propósito (dormir, estudar, meditar) e o que há no vídeo. Capítulos ajudam.
4. **Use só material próprio ou CC0** nos fundos e registre a origem em `LICENCAS.md`. Todo o áudio deste app é gerado por código, então é original.
5. **Qualidade técnica:** 1080p ou 4K, 30 fps, volume ≈ −14 LUFS (ou mais baixo para dormir, avisando na descrição), sem cortes no loop.
6. **Frequências e binaurais:** não prometa curas ou efeitos médicos no título/descrição (isso fere a política de informações médicas enganosas). Diga "para relaxar", "use fones".
7. **Conteúdo "para casais":** mantenha visual e título adequados para todos (sem conteúdo sexual), para não perder anúncios.
8. **Requisitos do Programa de Parcerias:** veja os números atuais (inscritos e horas de exibição) na página oficial do YouTube antes de planejar metas.

Fontes: [Políticas de monetização do YouTube](https://support.google.com/youtube/answer/1311392), [Configurações de codificação recomendadas](https://support.google.com/youtube/answer/1722171), [TechCrunch, jul/2026](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/), [Tubefilter, jul/2026](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/).

## Estrutura

```
index.html, manifest.webmanifest, sw.js   PWA e cache offline
css/app.css                                interface
js/app.js                                  telas e exportação
js/presets.js, js/db.js                    presets e IndexedDB (estado, presets, mídias)
js/audio/dsp.js, nature.js, nature-worker.js  síntese dos sons (em worker)
js/audio/music.js                          compositor + instrumentos (Tone.js)
js/audio/engine.js, wav.js                 mixer, timer, mixagem e WAV
js/video/analysis.js, visuals.js           análise do som e efeitos visuais
js/video/background.js, export.js          fundo (imagem/GIF/clipe) e MP4 (Mediabunny)
vendor/                                    Tone.js e Mediabunny (sem CDN)
```

## Para desenvolver

- Valide o JavaScript após cada edição: `for f in $(find js -name '*.js') sw.js; do node --check "$f"; done`
- Ao mudar arquivos, aumente `VERSION` em `sw.js` para os aparelhos baixarem a versão nova.
- Etapas futuras (não implementadas): Firebase (login e banco), Cloudflare Workers + Groq (assistente de IA), Cloudinary (biblioteca de mídia).

## Limites conhecidos

- A geração da música leva alguns segundos (mais em celulares simples). Ela fica em cache enquanto você ajusta outros controles.
- Vídeos 4K e 60 fps dependem do aparelho; se a codificação falhar, use 1080p/30.
- No Safari e em celulares, vídeos longos ficam na memória até o download; para horas de vídeo prefira Chrome/Edge no computador.
- Os GIFs animados precisam de navegador com `ImageDecoder` (Chrome, Edge, Safari recentes); nos demais, usa-se o primeiro quadro.
