# Licenças e origem dos arquivos

Regra do projeto: só entram sons e mídias **gerados por código**, **de autoria própria** ou **CC0**. Todo arquivo novo precisa ser registrado aqui.

## Sons e música

| Item | Origem | Licença |
|---|---|---|
| Todos os 46 sons de natureza, ruídos, cidade e meditação (chuva, garoa, cachoeira, baleias, sapos, corujas, trem, gongo, tanpura, didgeridoo, chuva no telhado, trovões, ondas, riacho, gotas, vento, vento nas árvores, lareira, pássaros, grilos, batimento, ruído branco/rosa/marrom, ventilador, biblioteca, relógio, tigelas tibetanas, mantra OM, binaural, isocrônico, frequência pura) | Sintetizados em tempo de execução por `js/audio/nature.js` e `js/audio/dsp.js` (ruído filtrado, eventos e osciladores). **Nenhum arquivo de áudio gravado.** | Código próprio do projeto (Brisa Lab Studio) |
| Música (13 estilos, incluindo Raga indiano) | Composta por algoritmo em `js/audio/music.js` (acordes, melodias, baixo e bateria gerados a partir de uma semente) e tocada por sintetizadores do Tone.js. **Nenhum sample.** | Código próprio do projeto |
| Efeitos lo-fi (vinil, fita, chiado) | Gerados por código em `js/audio/music.js` | Código próprio do projeto |

O "Mantra OM" é uma voz **sintetizada** (formantes), não uma gravação de pessoa. Bansuri, sitar, tanpura e tabla também são **sintetizados** (não são samples).

## Assistente de IA

O assistente (opcional) usa Workers do Cloudflare da própria usuária com modelos da Groq. Ele devolve apenas **parâmetros** (estilo, tom, sons, arranjo) e sugestões de texto; **nenhum áudio ou imagem vem da IA**. Os textos sugeridos devem ser revisados antes de publicar.

## Visual

| Item | Origem | Licença |
|---|---|---|
| Efeitos visuais, degradês, partículas, chuva visual, grão de filme | Desenhados por código em `js/video/visuals.js` | Código próprio do projeto |
| Ícones `icons/icon.svg`, `icon-192.png`, `icon-512.png` | Desenhados para o projeto (SVG próprio, PNG gerado a partir dele) | Próprio do projeto |
| Imagens, GIFs e clipes de fundo | **Escolhidos pelo usuário** e guardados só no aparelho (IndexedDB). Não fazem parte do repositório. | Responsabilidade do usuário: use apenas material seu ou CC0 e anote abaixo |

## Bibliotecas incluídas (sem CDN)

| Arquivo | Versão | Licença | Origem |
|---|---|---|---|
| `vendor/tone.js` | Tone.js 15.1.22 | MIT (`vendor/TONE-LICENSE.md`, `vendor/Tone.js.LICENSE.txt`) | pacote npm `tone` |
| `vendor/mediabunny.min.mjs` | Mediabunny 1.66.5 | MPL-2.0 (`vendor/MEDIABUNNY-LICENSE.txt`) | pacote npm `mediabunny` |

O MPL-2.0 permite usar o Mediabunny em projetos de qualquer licença; se o arquivo `mediabunny.min.mjs` for modificado, o código modificado desse arquivo deve continuar disponível. Nós não o modificamos.

## Registro de mídias usadas nos vídeos publicados

Use esta tabela para anotar cada fundo usado em vídeos do canal (o YouTube pode pedir comprovação):

| Data | Arquivo | Autor / fonte (link) | Licença |
|---|---|---|---|
| | | | |

## Versão 1.3
- `js/audio/inst-defs.js`, `js/audio/instruments.js`, `js/audio/effects.js`, `js/video/vfx.js`: código próprio do projeto. Todos os instrumentos, frases, efeitos sonoros e efeitos de vídeo são gerados por síntese/código em tempo real. Nenhum sample, imagem ou áudio de terceiros foi adicionado.

## Versão 1.4
- `js/audio/master.js`: código próprio (medição de loudness baseada na recomendação pública ITU-R BS.1770).
- Áudios gravados ou importados pelo usuário ficam só no aparelho; o app aceita apenas obra própria ou CC0 e registra origem/autor de cada um (aba Exportar → Licenças do projeto).
