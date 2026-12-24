# Licenças e origem dos arquivos

Regra do projeto: só entram sons e mídias **gerados por código**, **de autoria própria** ou **CC0**. Todo arquivo novo precisa ser registrado aqui.

## Sons e música

| Item | Origem | Licença |
|---|---|---|
| Todos os 46 sons de natureza, ruídos, cidade e meditação (chuva, garoa, cachoeira, baleias, sapos, corujas, trem, gongo, tanpura, didgeridoo, chuva no telhado, trovões, ondas, riacho, gotas, vento, vento nas árvores, lareira, pássaros, grilos, batimento, ruído branco/rosa/marrom, ventilador, biblioteca, relógio, tigelas tibetanas, mantra OM, binaural, isocrônico, frequência pura) | Sintetizados em tempo de execução por `js/audio/nature.js` e `js/audio/dsp.js` (ruído filtrado, eventos e osciladores). **Nenhum arquivo de áudio gravado.** | Código próprio do projeto (Brisa Lab Studio) |
| Música (13 estilos, incluindo Raga indiano) | Composta por algoritmo em `js/audio/music.js` (acordes, melodias, baixo e bateria gerados a partir de uma semente) e tocada por sintetizadores do Tone.js. **Nenhum sample.** | Código próprio do projeto |
| Instrumentos e ritmos dos pacotes Pop, Baile e Pista (v2.1) | Sintetizados ou derivados por código das gravações CC0 já listadas aqui (`js/audio/popular.js`) | Código próprio do projeto |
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
| `vendor/mediabunny-mp3-encoder.min.mjs` | @mediabunny/mp3-encoder 1.66.5 (codificador MP3, v1.87) | MPL-2.0 (`vendor/MEDIABUNNY-MP3-LICENSE.txt`); o LAME embutido em WASM é LGPL (`vendor/LAME-LICENSE/`) | pacote npm `@mediabunny/mp3-encoder` (mesmo autor do Mediabunny) |
| `vendor/mediapipe/vision_bundle.mjs`, `vendor/mediapipe/wasm/*` | MediaPipe Tasks Vision 1.3.0 | Apache-2.0 (`vendor/mediapipe/LICENSE`) | pacote npm `@mediapipe/tasks-vision` |
| `vendor/mediapipe/selfie_segmenter.tflite` | Selfie Segmenter (float16) | Apache-2.0 | storage.googleapis.com/mediapipe-models (modelo oficial do MediaPipe) |
| `vendor/transformers/transformers.min.js` | Transformers.js 4.3.2 | Apache-2.0 (`vendor/transformers/LICENSE-transformers`) | pacote npm `@huggingface/transformers` |
| `vendor/transformers/ort-wasm-simd-threaded.asyncify.*`, `vendor/transformers/ort.webgpu.min.mjs` | ONNX Runtime Web 1.31.0-dev.20260914-8d85527a0 | MIT (`vendor/transformers/LICENSE-onnxruntime`) | pacote npm `onnxruntime-web` |
| `vendor/demucs-web/*.js` | demucs-web 1.0.2 (preparo do áudio e FFT do HT-Demucs) | MIT (`vendor/demucs-web/LICENSE`) | pacote npm `demucs-web` (github.com/timcsy/demucs-web) |

A IA de separar partes (v1.58) é o **HT-Demucs** da Meta (Défossez et al.), licença **MIT** (repositório `facebookresearch/demucs`), convertido para ONNX em `timcsy/demucs-web-onnx` no Hugging Face (arquivo `htdemucs_embedded.onnx`, revisão fixa `92e33df`, ~180 MB). Não fica no repositório: o navegador baixa na primeira vez e guarda no cache `brisa-ai-v1`. MIT permite uso comercial. As partes separadas herdam a licença do áudio de origem (só obra própria ou CC0 são aceitas no app); separar a música de outra pessoa não muda os direitos dela.

Os modelos de voz Whisper (`Xenova/whisper-tiny` e `Xenova/whisper-base`, licença MIT, OpenAI) não ficam no repositório: o navegador de quem usa as legendas automáticas baixa do Hugging Face na primeira vez (grátis, sem conta) e guarda no cache. As legendas geradas são texto da própria fala da pessoa.

O MPL-2.0 permite usar o Mediabunny em projetos de qualquer licença; se o arquivo `mediabunny.min.mjs` for modificado, o código modificado desse arquivo deve continuar disponível. Nós não o modificamos. No `mediabunny-mp3-encoder.min.mjs` a única mudança é o caminho do import (`"mediabunny"` → `"./mediabunny.min.mjs"`), para funcionar sem empacotador. O LAME (LGPL) fica num arquivo separado, carregado só ao salvar MP3, e pode ser trocado por outra versão.

## Fontes incluídas (v1.84, sem CDN)

| Arquivo | Fonte | Licença | Origem |
|---|---|---|---|
| `fonts/im-fell-english-italic.woff2` | IM FELL English Italic (Igino Marini) | SIL Open Font License 1.1 (`fonts/OFL-IM-Fell.txt`) | github.com/google/fonts (`ofl/imfellenglish`), convertida para WOFF2 só com os caracteres latinos |
| `fonts/karla.woff2` | Karla (Jonathan Pinhorn) | SIL Open Font License 1.1 (`fonts/OFL-karla.txt`) | github.com/google/fonts (`ofl/karla`), idem |
| `fonts/eb-garamond.woff2`, `fonts/eb-garamond-italic.woff2` | EB Garamond (Georg Duffner, Octavio Pardo) | SIL Open Font License 1.1 (`fonts/OFL-ebgaramond.txt`) | github.com/google/fonts (`ofl/ebgaramond`), idem |
| `fonts/sacramento.woff2` (v1.93) | Sacramento (Astigmatic) | SIL Open Font License 1.1 (`fonts/OFL-sacramento.txt`) | github.com/google/fonts (`ofl/sacramento`), idem |
| `fonts/dancing-script.woff2` (v1.93) | Dancing Script (Impallari Type) | SIL Open Font License 1.1 (`fonts/OFL-dancing-script.txt`) | github.com/google/fonts (`ofl/dancingscript`), idem |
| `fonts/great-vibes.woff2` (v1.93) | Great Vibes (TypeSETit) | SIL Open Font License 1.1 (`fonts/OFL-great-vibes.txt`) | github.com/google/fonts (`ofl/greatvibes`), idem |
| `fonts/abril-fatface.woff2` (v2.0) | Abril Fatface (TypeTogether) | SIL Open Font License 1.1 (`fonts/OFL-abril-fatface.txt`) | fonts.google.com, arquivos do pacote npm `@fontsource/abril-fatface` |
| `fonts/anton.woff2` (v2.0) | Anton | SIL Open Font License 1.1 (`fonts/OFL-anton.txt`) | https://github.com/googlefonts/AntonFont.git, arquivos do pacote npm `@fontsource/anton` |
| `fonts/bangers.woff2` (v2.0) | Bangers | SIL Open Font License 1.1 (`fonts/OFL-bangers.txt`) | https://github.com/googlefonts/bangers, arquivos do pacote npm `@fontsource/bangers` |
| `fonts/bebas-neue.woff2` (v2.0) | Bebas Neue | SIL Open Font License 1.1 (`fonts/OFL-bebas-neue.txt`) | https://github.com/dharmatype/Bebas-Neue, arquivos do pacote npm `@fontsource/bebas-neue` |
| `fonts/caveat.woff2` e `fonts/caveat-bold.woff2` (v2.0) | Caveat | SIL Open Font License 1.1 (`fonts/OFL-caveat.txt`) | https://github.com/googlefonts/caveat, arquivos do pacote npm `@fontsource/caveat` |
| `fonts/cinzel.woff2` e `fonts/cinzel-bold.woff2` (v2.0) | Cinzel | SIL Open Font License 1.1 (`fonts/OFL-cinzel.txt`) | https://github.com/NDISCOVER/Cinzel, arquivos do pacote npm `@fontsource/cinzel` |
| `fonts/lobster.woff2` (v2.0) | Lobster | SIL Open Font License 1.1 (`fonts/OFL-lobster.txt`) | https://github.com/impallari/The-Lobster-Font, arquivos do pacote npm `@fontsource/lobster` |
| `fonts/montserrat.woff2` e `fonts/montserrat-bold.woff2` (v2.0) | Montserrat | SIL Open Font License 1.1 (`fonts/OFL-montserrat.txt`) | https://github.com/JulietaUla/Montserrat, arquivos do pacote npm `@fontsource/montserrat` |
| `fonts/orbitron.woff2` e `fonts/orbitron-bold.woff2` (v2.0) | Orbitron | SIL Open Font License 1.1 (`fonts/OFL-orbitron.txt`) | https://github.com/theleagueof/orbitron, arquivos do pacote npm `@fontsource/orbitron` |
| `fonts/oswald.woff2` e `fonts/oswald-bold.woff2` (v2.0) | Oswald | SIL Open Font License 1.1 (`fonts/OFL-oswald.txt`) | https://github.com/googlefonts/OswaldFont, arquivos do pacote npm `@fontsource/oswald` |
| `fonts/pacifico.woff2` (v2.0) | Pacifico | SIL Open Font License 1.1 (`fonts/OFL-pacifico.txt`) | https://github.com/googlefonts/Pacifico, arquivos do pacote npm `@fontsource/pacifico` |
| `fonts/playfair-display.woff2` e `fonts/playfair-display-bold.woff2` (v2.0) | Playfair Display | SIL Open Font License 1.1 (`fonts/OFL-playfair-display.txt`) | https://github.com/clauseggers/Playfair-Display, arquivos do pacote npm `@fontsource/playfair-display` |
| `fonts/poppins.woff2` e `fonts/poppins-bold.woff2` (v2.0) | Poppins | SIL Open Font License 1.1 (`fonts/OFL-poppins.txt`) | https://github.com/itfoundry/Poppins, arquivos do pacote npm `@fontsource/poppins` |
| `fonts/press-start-2p.woff2` (v2.0) | Press Start 2P | SIL Open Font License 1.1 (`fonts/OFL-press-start-2p.txt`) | fonts.google.com, arquivos do pacote npm `@fontsource/press-start-2p` |
| `fonts/righteous.woff2` (v2.0) | Righteous (Astigmatic) | SIL Open Font License 1.1 (`fonts/OFL-righteous.txt`) | fonts.google.com, arquivos do pacote npm `@fontsource/righteous` |
| `fonts/permanent-marker.woff2` (v2.0) | Permanent Marker (Font Diner) | Apache License 2.0 (`fonts/APACHE-permanent-marker.txt`) | arquivos do pacote npm `@fontsource/permanent-marker` |

A OFL permite usar as fontes em vídeos, capas e materiais comerciais, sem custo. Os efeitos "Lanternas e chamas piscando" e "Papel de aquarela" (`js/video/vfx-canal.js`) são desenhados por código próprio.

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

## Versão 1.5 — gravações reais de instrumentos (CC0 / domínio público)

Todos os arquivos da pasta `samples/` (356 arquivos MP3 mono, ~11 MB) foram recortados e convertidos (corte de silêncio, fade final, normalização de volume, MP3 mono) a partir de bibliotecas publicadas sob **CC0 1.0 Universal** (dedicação ao domínio público). Pode usar, modificar, monetizar e redistribuir sem pagar e sem precisar dar crédito. Nenhuma conta foi criada e nada foi comprado: tudo foi baixado de repositórios públicos do GitHub.

| Biblioteca | Autor | Licença | Link |
|---|---|---|---|
| VCSL — Versilian Community Sample Library | Versilian Studios (Sam Gossner) e colaboradores | CC0 1.0 | https://github.com/sgossner/VCSL |
| VSCO 2 Community Edition | Versilian Studios (Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VSCO-2-CE |
| FreePats — FSBS Electric Guitar Clean #2 (Jazz) | FreePats project | CC0 1.0 | https://github.com/freepats/electric-guitar-FSBS-jazz |
| FreePats — Finger Bass YR | Andrea Biasior (FreePats) | CC0 1.0 | https://github.com/freepats/electric-bass-YR |

O script que fez a seleção e a conversão está em `tools/build_samples.py` (código próprio). Lista completa, arquivo por arquivo:

<details><summary><code>samples/rTacas/</code> — 4 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rTacas/75.mp3` | `vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass1_D#4_Slow_1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rTacas/78.mp3` | `vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass2_F#4_Slow_1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rTacas/82.mp3` | `vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass3_A#4_Slow_1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rTacas/86.mp3` | `vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass4_D5_Slow_2_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rSinosMao/</code> — 18 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rSinosMao/60.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_C3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/62.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_D3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/64.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_E3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/66.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_F#3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/68.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_G#3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/70.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_A#3_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/72.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_C4_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/74.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_D4_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/76.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_E4_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/78.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_F#4_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/80.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_G#4_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/84.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_C5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/86.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_D5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/88.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_E5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/90.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_F#5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/92.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_G#5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/94.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_A#5_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosMao/96.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Chimes/sus_C6_r01_main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rSinosTub/</code> — 9 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rSinosTub/60.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_C3_f_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/62.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_D3_pp_rr3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/64.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_E3_pp_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/66.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_F#3_p_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/68.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_G#3_p_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/70.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_A#3_pp_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/72.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_C4_p_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/74.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_D4_p_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSinosTub/76.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_E4_pp_rr3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rVibArco/</code> — 6 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rVibArco/57.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_A2_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibArco/64.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_E3_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibArco/67.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_G3_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibArco/74.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_D4_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibArco/81.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_A4_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibArco/88.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_E5_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rSalterio/</code> — 6 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rSalterio/70.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_A#3_Main_LongBow_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSalterio/74.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_D4_Main_LongBow_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSalterio/78.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_F#4_Main_LongBow_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSalterio/82.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_A#4_Main_LongBow_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSalterio/86.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_D5_Main_LongBow_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSalterio/90.mp3` | `vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_F#5_Main_LongBow_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rKalimba/</code> — 11 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rKalimba/59.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_B2_k8_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/61.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_C#3_k7_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/63.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_D#3_k6_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/66.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_F#3_k10_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/68.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_G#3_k11_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/71.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_B3_k12_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/73.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_C#4_k2_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/75.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_D#4_k13_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/78.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_F#4_k14_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/81.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_A4_k1_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rKalimba/83.mp3` | `vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_B4_k15_vl3_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rHarpa/</code> — 17 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rHarpa/38.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_D2_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/41.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_F2_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/45.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_A2_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/48.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_C3_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/52.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_E3_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/55.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_G3_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/59.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_B3_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/62.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_D4_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/65.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_F4_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/69.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_A4_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/72.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_C5_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/76.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_E5_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/79.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_G5_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/83.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_B5_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/86.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_D6_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/89.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_F6_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rHarpa/93.mp3` | `vsco-2-ce/Strings/Harp/KSHarp_A6_mf.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rOcarina/</code> — 6 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rOcarina/69.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_A3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rOcarina/72.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_C4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rOcarina/75.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_D#4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rOcarina/78.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_F#4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rOcarina/81.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_A4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rOcarina/84.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_C5.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rFlauta/</code> — 10 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rFlauta/60.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_C3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/64.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_E3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/69.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_A3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/72.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_C4_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/76.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_E4_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/81.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_A4_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/84.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_C5_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/88.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_E5_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/93.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_A5_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rFlauta/96.mp3` | `vsco-2-ce/Woodwinds/Flute/susvib/LDFlute_susvib_C6_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rPiano/</code> — 19 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rPiano/28.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E1_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/32.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#1_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/36.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C2_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/40.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E2_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/44.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#2_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/48.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C3_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/52.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E3_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/56.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#3_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/60.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C4_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/64.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E4_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/68.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#4_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/72.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C5_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/76.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E5_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/80.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#5_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/84.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C6_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/88.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E6_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/92.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_G#6_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/96.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_C7_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rPiano/100.mp3` | `vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_E7_vl3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rVibra/</code> — 11 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rVibra/53.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_F2_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/57.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_A2_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/60.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_C3_v1_rr2_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/64.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_E3_v1_rr2_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/67.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_G3_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/71.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_B3_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/74.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_D4_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/77.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_F4_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/81.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_A4_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/84.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_C5_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rVibra/88.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_E5_v1_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rSax/</code> — 18 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rSax/46.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_A#1_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/48.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_C2_var4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/50.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_D2_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/52.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_E2_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/54.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_F#2_var3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/58.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_A#2_var4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/60.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_C3_var1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/62.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_D3_var1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/64.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_E3_var3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/66.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_F#3_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/70.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_A#3_var3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/72.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_C4_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/74.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_D4_var1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/76.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_E4_var4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/79.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_G4_var3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/82.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_A#4_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/84.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_C5_var2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rSax/86.mp3` | `vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_D5_var3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rTrompeteSurdina/</code> — 6 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rTrompeteSurdina/58.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_A#2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompeteSurdina/63.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_D#3_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompeteSurdina/68.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_G#3_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompeteSurdina/74.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_D4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompeteSurdina/77.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_F4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompeteSurdina/81.mp3` | `vsco-2-ce/Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_A4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rGuitarraJazz/</code> — 13 arquivo(s) — FreePats — FSBS Electric Guitar Clean #2 (Jazz)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rGuitarraJazz/36.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/C2_s1_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/41.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/F2_s1_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/45.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/A2_s2_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/48.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/C3_s2_02.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/52.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/E3_s3_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/55.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/G3_s4_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/59.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/B3_s5_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/64.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/E4_s6_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/67.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/G4_s6_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/71.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/B4_s6_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/74.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/D5_s6_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/80.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/G#5_s6_03.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |
| `samples/rGuitarraJazz/85.mp3` | `dl/gtr/EGuitarFSBS-jazz bridge small SFZ+FLAC-20260807/samples/bridge/small/C#6_s6_01.flac` | CC0 1.0 (https://github.com/freepats/electric-guitar-FSBS-jazz) |

</details>

<details><summary><code>samples/rBaixo/</code> — 4 arquivo(s) — FreePats — Finger Bass YR (Andrea Biasior)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rBaixo/28.mp3` | `dl/bass/FingerBassYR SFZ+FLAC-20190930/samples/finger/E.flac` | CC0 1.0 (https://github.com/freepats/electric-bass-YR) |
| `samples/rBaixo/31.mp3` | `dl/bass/FingerBassYR SFZ+FLAC-20190930/samples/finger/G.flac` | CC0 1.0 (https://github.com/freepats/electric-bass-YR) |
| `samples/rBaixo/34.mp3` | `dl/bass/FingerBassYR SFZ+FLAC-20190930/samples/finger/A#.flac` | CC0 1.0 (https://github.com/freepats/electric-bass-YR) |
| `samples/rBaixo/37.mp3` | `dl/bass/FingerBassYR SFZ+FLAC-20190930/samples/finger/C#.flac` | CC0 1.0 (https://github.com/freepats/electric-bass-YR) |

</details>

<details><summary><code>samples/rContrabaixo/</code> — 10 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rContrabaixo/28.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_E0_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/31.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_G0_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/34.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_A#0_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/38.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_D1_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/42.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_F#1_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/45.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_A1_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/49.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_C#2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/52.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_E2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/56.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_G#2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rContrabaixo/59.mp3` | `vsco-2-ce/Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_B2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rGaita/</code> — 10 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rGaita/60.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/64.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_E3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/67.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib/Hohner-Special20_Vib_G3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/72.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/76.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_E4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/79.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_G4.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/84.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C5.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/88.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_E5.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/91.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_G5.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGaita/96.mp3` | `vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C6.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rTrombone/</code> — 8 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rTrombone/34.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_A#0_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/37.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_C#1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/41.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_F1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/46.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_A#1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/50.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_D2_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/53.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_F2_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/60.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_C3_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrombone/63.mp3` | `vsco-2-ce/Brass/Tenor Trombone/sus/tenortbn_sus_D#3_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rViolino/</code> — 15 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rViolino/55.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_G3_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/57.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_A3_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/60.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_C4_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/64.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_E4_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/67.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_G4_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/69.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_A4_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/72.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_C5_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/76.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_E5_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/79.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_G5_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/81.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_A5_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/84.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_C6_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/88.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_E6_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/91.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_G6_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/93.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_A6_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rViolino/96.mp3` | `vsco-2-ce/Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_C7_p.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rCordas/</code> — 11 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rCordas/55.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_G2_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/57.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_A2_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/59.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_B2_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/62.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_D3_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/66.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_F#3_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/69.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_A3_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/72.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_C4_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/76.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_E4_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/79.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_G4_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/83.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_B4_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCordas/86.mp3` | `vsco-2-ce/Strings/Violin Section/susVib/VlnEns_susVib_D5_v1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rCello/</code> — 13 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rCello/36.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_C1_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/40.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_E1_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/43.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_G1_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/47.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_B1_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/50.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_D2_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/53.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_F2_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/57.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_A2_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/60.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_C3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/64.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_E3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/67.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_G3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/71.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_B3_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/74.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_D4_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rCello/77.mp3` | `vsco-2-ce/Strings/Cello Section/susvib/susvib_F4_v1_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rPizz/</code> — 11 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rPizz/55.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_G2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/57.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_A2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/59.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_B2_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/62.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_D3_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/66.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_F#3_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/69.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_A3_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/72.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_C4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/76.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_E4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/79.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_G4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/83.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_B4_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rPizz/86.mp3` | `vsco-2-ce/Strings/Violin Section/Pizz/VlnEns_Pizz_D5_v1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rClarinete/</code> — 11 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rClarinete/50.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_D2_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/53.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_F2_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/58.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_A#2_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/62.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_D3_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/65.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_F3_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/70.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_A#3_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/74.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_D4_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/77.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_F4_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/82.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_A#4_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/86.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_D5_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rClarinete/90.mp3` | `vsco-2-ce/Woodwinds/Clarinet/susLong/DCClar_susLong_F#5_v2_rr1_sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rOboe/</code> — 9 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rOboe/58.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_A#2_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/62.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_D3_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/65.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_F3_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/70.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_A#3_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/74.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_D4_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/77.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_F4_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/82.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_A#4_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/86.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_D5_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rOboe/89.mp3` | `vsco-2-ce/Woodwinds/Oboe/Vib/Oboe_Vib_F5_v1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rTrompa/</code> — 8 arquivo(s) — VSCO 2 Community Edition (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rTrompa/36.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_C1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/39.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_D#1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/43.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_G1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/46.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_A#1_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/50.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_D2_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/53.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_F2_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/57.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_A2_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/rTrompa/60.mp3` | `vsco-2-ce/Brass/F Horn/sus/MOHorn_sus_C3_v2_1.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |

</details>

<details><summary><code>samples/rMarimba/</code> — 10 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rMarimba/41.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_F1_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/48.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_C2_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/55.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_G2_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/59.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_B2_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/65.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_F3_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/72.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_C4_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/79.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_G4_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/83.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_B4_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/89.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_F5_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rMarimba/96.mp3` | `vcsl/Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_C6_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rGlock/</code> — 6 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rGlock/79.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_G4_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGlock/84.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_C5_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGlock/91.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_G5_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGlock/96.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_C6_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGlock/104.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_G#6_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rGlock/108.mp3` | `vcsl/Idiophones/Struck Idiophones/Glockenspiel/glock_loud_C7_01.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/rCravo/</code> — 14 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/rCravo/36.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_C1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/40.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_E1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/44.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_G#1_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/48.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Normal/ZuckermannKitHarpsi_Normal_Sus_C2_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/52.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_E2_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/56.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_G#2_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/60.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_C3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/64.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_E3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/68.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_G#3_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/72.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_C4_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/76.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_E4_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/80.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_G#4_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/84.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_C5_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/rCravo/88.mp3` | `vcsl/Chordophones/Zithers/Harpsichord, English/Sustains/Lute/ZuckermannKitHarpsi_Lute_Sus_E5_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/fx/</code> — 21 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/fx/sGongo.mp3` | `vcsl/Idiophones/Struck Idiophones/Gong 1/gong_mf.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sGongoSuave.mp3` | `vcsl/Idiophones/Struck Idiophones/Gong 1/gong_p.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sGongoRolo.mp3` | `vsco-2-ce/VSCO 1 Percussion/varMetal/Gong/gong_roll_long_f.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/fx/sSinoNepal1.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sSinoNepal2.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sSinoNepal3.mp3` | `vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_3.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sSinosNepalLongo.mp3` | `vsco-2-ce/Miscellania Raw/Misc 2/NepaleseBells/fx_long_1_main.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/fx/sTingsha.mp3` | `vcsl/Idiophones/Struck Idiophones/Finger Cymbals/Fing_Cymb.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sSinoTubular.mp3` | `vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_C3_f_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sTaca.mp3` | `vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass1_D#4_Slow_1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sVibArco.mp3` | `vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_D4_rr1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sDidgDrone.mp3` | `vcsl/Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Sus2_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sDidgFrase.mp3` | `vcsl/Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Phrase1_Main.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sCarrilhao.mp3` | `vcsl/Idiophones/Struck Idiophones/Mark Trees/Legacy/windchimes_slowAsc1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sBellTree.mp3` | `vcsl/Idiophones/Struck Idiophones/Bell Tree/Stroke/BellTree_Stroke_1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sGlockGliss.mp3` | `vsco-2-ce/Miscellania Raw/Misc 2/glock_glisses/glock_fx_up_pentatonic_med_01.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/fx/sPratoSwell.mp3` | `vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_4s.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sPratoArco.mp3` | `vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_bow_13.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sTimpRolo.mp3` | `vsco-2-ce/Percussion/Timpani/Rolls/Timpani1_Roll_v3_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VSCO-2-CE) |
| `samples/fx/sBumboRolo.mp3` | `vcsl/Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_cresc_med.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/fx/sOceanDrum.mp3` | `vcsl/Membranophones/Other Membranophones/Ocean Drum/OceanDrum_Sus_1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>

<details><summary><code>samples/kit/</code> — 41 arquivo(s) — VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rKick_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rKick_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr2_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rSnare_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_v5_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rSnare_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_v5_rr2_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rRim_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_stick_v1_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rRim_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_stick_v1_rr2_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rHat_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rHat_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr2_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rHatO_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitO_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rRide_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_stick_mp1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rConga_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Conga/Conga_HitN_v2_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rConga_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Conga/Conga_HitN_v2_rr2_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCongaG_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Conga/Tumba_HitN_v2_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCongaG_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Conga/Tumba_HitN_v2_rr2_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rBongo_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Bongos/BongoH_Hit1_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rBongo_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Bongos/BongoH_Hit1_v2_rr2_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rBongoG_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Bongos/BongoL_Hit1_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rBongoG_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Bongos/BongoL_Hit1_v2_rr2_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rDarbDum_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rDarbDum_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rDarbTek_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl2_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rDarbTek_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl2_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rFrame_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v3_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rFrame_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v3_rr2_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rFrameM_0.mp3` | `vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumS_HitMuted_v2_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rFrameM_1.mp3` | `vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumS_HitMuted_v2_rr2_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCajon_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit1_f_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCajon_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit1_f_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCajonS_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit3_f_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCajonS_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit3_f_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rShaker_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerDouble_Down_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rShaker_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerDouble_Up_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rTamb_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rTamb_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rTriang_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Triangles/Legacy/3/triangle3_hit_mp.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rClaves_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Claves/Claves1_Hit_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rCowbell_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Cowbells/Cowbell1_Normal_v2_rr1_Mid.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rWood_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rWood_1.mp3` | `vcsl/Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr2.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rLog_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Slit Drum/LogDrumLo_MedM_v2_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |
| `samples/kit/rLogH_0.mp3` | `vcsl/Idiophones/Struck Idiophones/Slit Drum/LogDrumHi_MedM_v2_rr1_Sum.wav` | CC0 1.0 (https://github.com/sgossner/VCSL) |

</details>


## Versão 1.6 — mais instrumentos do mundo

- **Gravações reais (CC0)** do Discord SFZ GM Bank (projeto sfzinstruments, https://github.com/sfzinstruments/Discord-SFZ-GM-Bank). Cada instrumento traz no próprio arquivo .sfz a linha de licença CC0:
  - Sitar e Shehnai: gravados e doados por Dr. Narayan Bhagawan Raikar.
  - Violão de aço (Martin): Jeff Learman.
  - Conversão: `tools/build_extra.py` (código próprio).
- **Síntese própria** (código do projeto, sem arquivos de terceiros):
  - Instrumentos: tigela do Himalaia, tigela de cristal, dungchen, gyaling, sarangi, sarod, rudra veena, quena, siku/antara, flauta de bambu, steel tongue drum, hang drum, caixinha de música, monocórdio e harpa drone.
  - Ritmos: manjira, damaru e mridangam.
  - Efeitos: tigela friccionada, drilbu, damaru, dungchen e pau de chuva.

<details><summary>Arquivos da v1.6 (50)</summary>

| Arquivo no app | Arquivo original | Autor / licença |
|---|---|---|
| `samples/rSitar/36.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str01.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/38.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str02.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/40.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str03.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/43.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str05.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/45.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str06.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/47.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str07.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/50.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str09.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/52.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str10.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/55.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str12.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/57.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str13.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/59.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str14.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/62.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str16.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/64.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str17.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/67.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str19.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/69.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str20.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/71.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str21.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/74.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str23.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/76.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str24.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rSitar/79.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar/Str26.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/48.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn01.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/50.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn02.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/52.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn03.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/55.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn05.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/57.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn06.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/59.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn07.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/62.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn09.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/64.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn10.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/67.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn12.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/69.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn13.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/71.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn14.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/74.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn16.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/76.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn17.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/79.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn19.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/81.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn20.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rShehnai/83.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai/Shn21.flac` | Discord SFZ GM Bank (sfzinstruments) — Dr. Narayan Bhagawan Raikar — CC0 1.0 |
| `samples/rViolao/40.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_040__E2_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/43.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_043__G2_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/46.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_046_Bb2_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/49.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_049_Db3_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/52.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_052__E3_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/55.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_055__G3_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/58.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_058_Bb3_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/61.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_061_Db4_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/64.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_064__E4_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/68.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_068_Ab4_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/71.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_071__B4_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/74.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_074__D5_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/77.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_077__F5_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/80.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_080_Ab5_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |
| `samples/rViolao/83.mp3` | `Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/MartinGM2_083__B5_1.wav` | Discord SFZ GM Bank (sfzinstruments) — Jeff Learman — CC0 1.0 |

</details>


## Versão 1.6.1 — Sons do mundo (Wikimedia Commons)
- `js/commons.js`: código próprio. Consulta a API pública do Wikimedia Commons e aceita **somente** arquivos cuja licença informada pelo Commons seja CC0 ou domínio público.
- Os áudios baixados por essa busca ficam só no aparelho do usuário (não fazem parte do repositório). Cada um é registrado com autor, licença e link da página original em "Licenças do projeto". Antes de publicar, vale abrir o link e conferir a licença na página do arquivo.

## Versão 1.13 — gravações reais de natureza (CC0 / domínio público)

Arquivos em `samples/nat/` (MP3 estéreo 80 kbps, trecho da gravação original; o app monta loops com crossfade e ajusta o nível). Todas as gravações são **CC0** ou **domínio público**, conforme indicado pelos projetos de onde foram copiadas e pela página original.

| Arquivo | Gravação original | Autor | Licença | Copiado de |
|---|---|---|---|---|
| `chuvaTelha.mp3` | [Soft rain on a tile roof](https://freesound.org/s/466241/) | richwise | CC0 | github.com/funcoder/omarchy-ambient (`sounds/rain.ogg`, CREDITS.md) |
| `chuvaJanela.mp3` | [Rain from Half Open Window 2](https://freesound.org/s/158689/) | RutgerMuller | CC0 | omarchy-ambient (`sounds/window.ogg`) |
| `tempestade.mp3` | [Rain and Thunder Ambience Tübingen](https://freesound.org/s/369547/) | Sheyvan | CC0 | omarchy-ambient (`sounds/storm.ogg`) |
| `ventoArbustos.mp3` | [Wind on bushes with muffled gust of wind…](https://freesound.org/s/711106/) | felix.blume | CC0 | omarchy-ambient (`sounds/wind.ogg`) |
| `passarosFloresta.mp3` | [Forest quiet atmosphere with some birds](https://freesound.org/s/414098/) | felix.blume | CC0 | omarchy-ambient (`sounds/birds.ogg`) |
| `ondasPacifico.mp3` | [Crashing Waves - Pacific Ocean](https://freesound.org/s/817075/) | SecureSubset | CC0 | omarchy-ambient (`sounds/waves.ogg`) |
| `rio.mp3` | [Relaxing River Sound](https://freesound.org/s/722875/) | IceVFX | CC0 | omarchy-ambient (`sounds/stream.ogg`) |
| `grilosPerto.mp3` | [Crickets (close recording)](https://freesound.org/s/476672/) | felix.blume | CC0 | omarchy-ambient (`sounds/crickets.ogg`) |
| `passarosManha.mp3` | [Birds](https://freesound.org/people/kvgarlic/sounds/156826/) | kvgarlic | CC0 | github.com/rafaelmardojai/blanket (`SOUNDS_LICENSING.md`) |
| `riachoGluckose.mp3` | [Stream](https://freesound.org/people/gluckose/sounds/333987/) | gluckose | CC0 | blanket |
| `noiteVerao.mp3` | [Crickets Chirping At Night](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) | Lisa Redfern | Domínio público | blanket |
| `lareiraInchadney.mp3` | [Fireplace](http://www.freesound.org/people/inchadney/sounds/132534/) | inchadney | CC0 | github.com/Muges/ambientsounds (readme) |
| `ventoFelix.mp3` | [Wind](http://www.freesound.org/people/felix.blume/sounds/139337/) | felix.blume | CC0 | Muges/ambientsounds |
| `floresta.mp3` | [Forest](https://freesound.org/s/202989/) | sinewave1kHz | CC0 | github.com/codybrom/Blankie (`Resources/sounds.json`) |
| `ra.mp3` | [frog Croaks.wav](https://freesound.org/people/D.jones/sounds/527846/) | D.jones | CC0 | arquivo de github.com/remvze/moodist; origem CC0 confirmada em github.com/Giuig/auraninja (ATTRIBUTIONS.md) |
| `aguaFio.mp3` | [water trickling](https://freesound.org/s/381202/) | kaydinhamby | CC0 | github.com/EternityForest/Free-SFX (`Freesound/Nature`) |

Sons sintéticos que não soaram naturais (gotas, poça, marolas, bolhas, bambuzal, sinos de bambu, sabiá, bem-te-vi, pardais, rolinha, patos, fonte de jardim) saíram das listas; os que tinham equivalente real (chuva leve, riacho, riacho calmo, fonte suave, vento nas folhas, vento no capim, chuva na janela) agora tocam a gravação real.

## Versão 1.14 — mais gravações reais (archive.org / radio aporee e Wikimedia Commons)

Arquivos em `samples/nat/`, recortados e convertidos para MP3 80 kbps (ffmpeg; filtro passa-altas leve em alguns).
As gravações do radio aporee foram publicadas pelos próprios autores com a marca **Domínio Público (Public Domain Mark 1.0)**, sem nenhuma restrição de uso.

| Arquivo | Gravação original | Autor | Licença | Origem |
|---|---|---|---|---|
| `bambuzal.mp3` | Wind on bambou leaves [Landrellec] | Yponomeutaneko | Domínio público (PDM 1.0) | https://archive.org/details/aporee_44996_51126 |
| `bambuRangendo.mp3` | Bamboo canes in a light wind (contact mic) | Peter Cusack | Domínio público (PDM 1.0) | https://archive.org/details/aporee_38840_44366 |
| `ventoCapim.mp3` | Wind blowing in the countryside, Tall Grass Prairie | Felix Blume | Domínio público (PDM 1.0) | https://archive.org/details/aporee_38613_44126 |
| `amanhecerMinas.mp3` | Birds in the countryside at dawn, Rio Acima (MG) | Felix Blume | Domínio público (PDM 1.0) | https://archive.org/details/aporee_37000_42398 |
| `patosLago.mp3` | Ducks and swans @ garden, Almada | Carlos Santos | Domínio público (PDM 1.0) | https://archive.org/details/aporee_39108_44674 |
| `sinosKoshi.mp3` | Windglockenspiel.Koshi.ogg | Membeth | CC0 | https://commons.wikimedia.org/wiki/File:Windglockenspiel.Koshi.ogg |

## Versão 1.15 — mantras, templos e mais natureza (archive.org / radio aporee)

Todas publicadas pelos próprios autores no radio aporee com a marca **Domínio Público (Public Domain Mark 1.0)**. Recortadas e convertidas para MP3 80 kbps (ffmpeg, passa-altas leve).

| Arquivo | Gravação original | Autor | Origem |
|---|---|---|---|
| `kirtan.mp3` | Evening kirtan Hare Krishna, Vaishnava temple, Moscou | Pasha Lens | https://archive.org/details/aporee_71361_83254 |
| `sinosRishikesh.mp3` | Rishikesh - Trayambakeshwar, Om Shiv Pooja | jfcavro | https://archive.org/details/aporee_56013_64038 |
| `sinosDelhi.mp3` | Prakrti — evening prayer bells, Nova Délhi | Piotrek Zyla | https://archive.org/details/aporee_51432_58687 |
| `cantoNepal.mp3` | Chant de femmes, Pashupatinath (Katmandu) | joaquim.cauqueraumont | https://archive.org/details/aporee_30483_35077 |
| `mongesJapao.mp3` | Buddhist monks chanting, Higashi Honganji (Tóquio) | maciej janasik | https://archive.org/details/aporee_41767_47618 |
| `cantoShitennoji.mp3` | Shitennoji Temple area - chanting + bell (Osaka) | maciej janasik | https://archive.org/details/aporee_17364_20210 |
| `mongesMongolia.mp3` | Monks chanting at old temple, Erdene Zuu | gerrit.kalsbeek | https://archive.org/details/aporee_48940_55729 |
| `dungchen.mp3` | Paul — Dung Chen tocado como didgeridoo (Barcelona) | Jean-François Cavro | https://archive.org/details/aporee_72304_84435 |
| `tamborMao.mp3` | Hand drum, Michaelkirchplatz (Berlim) | Peter Stets | https://archive.org/details/aporee_66470_76856 |
| `orgaoIgreja.mp3` | Organ playing at beginning of mass, Châteauroux | Dominic H | https://archive.org/details/aporee_63756_73448 |
| `fogueira.mp3` | Campfire at dusk, Rolley Lake | speltier | https://archive.org/details/aporee_51228_58465 |
| `fonteJardim.mp3` | Garden Fountain, Villa Borghese (Roma) | Carlos Santos | https://archive.org/details/aporee_73872_86384 |
| `pardais.mp3` | Sparrows - Moineaux, jardim em Bruxelas | Flavien Gillié | https://archive.org/details/aporee_66054_77440 |

Observação: são gravações de campo de cerimônias reais. O uso é livre, mas nos títulos e descrições evite dizer que é uma gravação "oficial" do templo ou do grupo.

## Versão 1.16.2 — sabiá (Wikimedia Commons)

| Arquivo | Gravação original | Autor | Licença | Origem |
|---|---|---|---|---|
| `sabia.mp3` | Turdus rufiventris brasilian.ogg (sabiá-laranjeira, Curitiba) | Icoeng | CC0 | https://commons.wikimedia.org/wiki/File:Turdus_rufiventris_brasilian.ogg |

## v1.18 — instrumentos do mundo (CC0)

Todos os arquivos abaixo vêm de bibliotecas publicadas sob **CC0 1.0** (domínio público). O harmônio vem da gravação CC0 de donyaquick no Freesound (330410), mapeada pelo projeto euterpea-harmonium (CC0). Gerados por `tools/build_world.py`.

| Pasta | Fonte | Licença | Link |
|---|---|---|---|
| `samples/rHang/` (9 arquivos) | FreePats — Hang em ré menor (Mar, gravação de Gonzalo e Roberto) | CC0 1.0 | https://github.com/freepats/hang-D-minor |
| `samples/rBansuri/` (5 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rDizi/` (7 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rXiao/` (8 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rTaisho/` (10 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rKhim/` (11 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rFlautaPa/` (9 arquivos) | pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts | CC0 1.0 | https://github.com/NeoSoundFonts/pattingthestar-instruments |
| `samples/rFlautaBambu/` (12 arquivos) | Simone Piervergili — SP Bamboo Flute (NeoSoundFonts) | CC0 1.0 | https://github.com/NeoSoundFonts/SP-Bamboo-Flute |
| `samples/rCoroVoz/` (4 arquivos) | Simone Piervergili — Voice Oohs (NeoSoundFonts) | CC0 1.0 | https://github.com/NeoSoundFonts/SimonePiervergili-VoiceOohs |
| `samples/rErhu/` (10 arquivos) | sfzinstruments — Aliexpress Erhu | CC0 1.0 | https://github.com/sfzinstruments/aliexpress-erhu |
| `samples/rLira/` (10 arquivos) | sfzinstruments — Cithara Barbarica | CC0 1.0 | https://github.com/sfzinstruments/cithara-barbarica |
| `samples/rHarmonio/` (18 arquivos) | donyaquick (Freesound 330410, CC0) — Euterpea Harmonium | CC0 1.0 | https://github.com/evanyerburgh/euterpea-harmonium |
| `samples/rGaitaFoles/` (13 arquivos) | FreePats — Bagpipe in G (Gilles Sadowski) | CC0 1.0 | https://github.com/freepats/bagpipe |
| `samples/rSanfona/` (17 arquivos) | FreePats — Button Accordion HN (Jeff Stauffer) | CC0 1.0 | https://github.com/freepats/button-accordion-HN |
| `samples/rUkulele/` (13 arquivos) | FreePats — Ukulele (Mateusz Dąbrowski) | CC0 1.0 | https://github.com/freepats/ukulele1 |
| `samples/rViolaoNylon/` (26 arquivos) | FreePats — Spanish Classical Guitar | CC0 1.0 | https://github.com/freepats/spanish-classical-guitar |
| `samples/rRhodes/` (15 arquivos) | Discord SFZ GM Bank — jRhodes GM (Jeff Learman) | CC0 1.0 | https://github.com/sfzinstruments/Discord-SFZ-GM-Bank |
| `samples/rPadNewAge/` (16 arquivos) | FreePats — New Age | CC0 1.0 | https://github.com/freepats/new-age |
| `samples/rPadArco/` (16 arquivos) | FreePats — Synth Pad Bowed | CC0 1.0 | https://github.com/freepats/synth-pad-bowed |
| `samples/rPadCoral/` (12 arquivos) | FreePats — Synth Pad Choir | CC0 1.0 | https://github.com/freepats/synth-pad-choir |
| `samples/rDanTranh/` (16 arquivos) | VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VCSL |
| `samples/rBalafon/` (6 arquivos) | VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VCSL |
| `samples/rHarpaCelta/` (29 arquivos) | VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VCSL |
| `samples/rFlautaDoce/` (13 arquivos) | VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VCSL |
| `samples/rOrgaoTubos/` (21 arquivos) | VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner) | CC0 1.0 | https://github.com/sgossner/VCSL |
| `samples/kit/` (8 arquivos) | NasreddinHodja — pandeiro de couro | CC0 1.0 | https://github.com/NasreddinHodja/musescore-pandeiro-kit |
| `samples/rKora/` (4 arquivos) | Simone Piervergili — SP Kora (NeoSoundFonts) | CC0 1.0 | https://github.com/NeoSoundFonts/SP-Kora |

<details><summary>Arquivo por arquivo (v1.18)</summary>

| Arquivo | Original |
|---|---|
| `samples/rHang/57.mp3` | `world/freepats_hang-D-minor/samples/A3_03.flac` |
| `samples/rHang/62.mp3` | `world/freepats_hang-D-minor/samples/D4_03.flac` |
| `samples/rHang/64.mp3` | `world/freepats_hang-D-minor/samples/E4_03.flac` |
| `samples/rHang/65.mp3` | `world/freepats_hang-D-minor/samples/F4_03.flac` |
| `samples/rHang/67.mp3` | `world/freepats_hang-D-minor/samples/G4_03.flac` |
| `samples/rHang/69.mp3` | `world/freepats_hang-D-minor/samples/A4_03.flac` |
| `samples/rHang/70.mp3` | `world/freepats_hang-D-minor/samples/Bb4_03.flac` |
| `samples/rHang/72.mp3` | `world/freepats_hang-D-minor/samples/C5_03.flac` |
| `samples/rHang/74.mp3` | `world/freepats_hang-D-minor/samples/D5_03.flac` |
| `samples/rBansuri/68.mp3` | `world/sf2x/BansuriRaw/006_p068_Bansuri_G#4L.wav` |
| `samples/rBansuri/70.mp3` | `world/sf2x/BansuriRaw/000_p070_Bansuri_A#4L.wav` |
| `samples/rBansuri/72.mp3` | `world/sf2x/BansuriRaw/004_p072_Bansuri_C5L.wav` |
| `samples/rBansuri/74.mp3` | `world/sf2x/BansuriRaw/002_p074_Bansuri_C#5L.wav` |
| `samples/rBansuri/79.mp3` | `world/sf2x/BansuriRaw/008_p079_Bansuri_G5L.wav` |
| `samples/rDizi/69.mp3` | `world/sf2x/QudiRaw/000_p069_Qudi_A4L.wav` |
| `samples/rDizi/71.mp3` | `world/sf2x/QudiRaw/002_p071_Qudi_B4L.wav` |
| `samples/rDizi/73.mp3` | `world/sf2x/QudiRaw/004_p073_Qudi_C#5L.wav` |
| `samples/rDizi/74.mp3` | `world/sf2x/QudiRaw/006_p074_Qudi_D5L.wav` |
| `samples/rDizi/76.mp3` | `world/sf2x/QudiRaw/008_p076_Qudi_E5L.wav` |
| `samples/rDizi/78.mp3` | `world/sf2x/QudiRaw/010_p078_Qudi_F#5L.wav` |
| `samples/rDizi/79.mp3` | `world/sf2x/QudiRaw/012_p079_Qudi_G#5L.wav` |
| `samples/rXiao/60.mp3` | `world/sf2x/Beixiao-Raw/012_p060_Beixiao_C4L.wav` |
| `samples/rXiao/62.mp3` | `world/sf2x/Beixiao-Raw/000_p062_Beixiao_D4L.wav` |
| `samples/rXiao/67.mp3` | `world/sf2x/Beixiao-Raw/002_p067_Beixiao_G4L.wav` |
| `samples/rXiao/69.mp3` | `world/sf2x/Beixiao-Raw/004_p069_Beixiao_A4L.wav` |
| `samples/rXiao/71.mp3` | `world/sf2x/Beixiao-Raw/008_p071_Beixiao_B4L.wav` |
| `samples/rXiao/73.mp3` | `world/sf2x/Beixiao-Raw/010_p073_Beixiao_C#5L.wav` |
| `samples/rXiao/74.mp3` | `world/sf2x/Beixiao-Raw/014_p074_Beixiao_D#5L.wav` |
| `samples/rXiao/81.mp3` | `world/sf2x/Beixiao-Raw/006_p081_Beixiao_A5L.wav` |
| `samples/rTaisho/55.mp3` | `world/sf2x/TaishoKoto/004_p055_Taishogoto_G3L.wav` |
| `samples/rTaisho/58.mp3` | `world/sf2x/TaishoKoto/018_p058_Taishogoto_A#3L.wav` |
| `samples/rTaisho/61.mp3` | `world/sf2x/TaishoKoto/013_p061_Taishogoto_C#4L.wav` |
| `samples/rTaisho/64.mp3` | `world/sf2x/TaishoKoto/009_p064_Taishogoto_E4L.wav` |
| `samples/rTaisho/67.mp3` | `world/sf2x/TaishoKoto/002_p067_Taishogoto_G4L.wav` |
| `samples/rTaisho/70.mp3` | `world/sf2x/TaishoKoto/017_p070_Taishogoto_A#4L.wav` |
| `samples/rTaisho/73.mp3` | `world/sf2x/TaishoKoto/011_p073_Taishogoto_C#5L.wav` |
| `samples/rTaisho/76.mp3` | `world/sf2x/TaishoKoto/008_p076_Taishogoto_E5L.wav` |
| `samples/rTaisho/79.mp3` | `world/sf2x/TaishoKoto/000_p079_Taishogoto_G5L.wav` |
| `samples/rTaisho/82.mp3` | `world/sf2x/TaishoKoto/015_p082_Taishogoto_A#5L.wav` |
| `samples/rKhim/57.mp3` | `world/sf2x/Khim/012_p057_Khim_A3L.wav` |
| `samples/rKhim/60.mp3` | `world/sf2x/Khim/010_p060_Khim_C4L.wav` |
| `samples/rKhim/63.mp3` | `world/sf2x/Khim/016_p063_Khim_D#4L.wav` |
| `samples/rKhim/66.mp3` | `world/sf2x/Khim/020_p066_Khim_F#4L.wav` |
| `samples/rKhim/69.mp3` | `world/sf2x/Khim/014_p069_Khim_A4L.wav` |
| `samples/rKhim/72.mp3` | `world/sf2x/Khim/000_p072_Khim_C5L.wav` |
| `samples/rKhim/75.mp3` | `world/sf2x/Khim/018_p075_Khim_D#5L.wav` |
| `samples/rKhim/78.mp3` | `world/sf2x/Khim/002_p078_Khim_F#5L.wav` |
| `samples/rKhim/81.mp3` | `world/sf2x/Khim/004_p081_Khim_A5L.wav` |
| `samples/rKhim/84.mp3` | `world/sf2x/Khim/006_p084_Khim_C6L.wav` |
| `samples/rKhim/87.mp3` | `world/sf2x/Khim/008_p087_Khim_D#6L.wav` |
| `samples/rFlautaPa/55.mp3` | `world/sf2x/PanFlute/012_p055_Pan_Flute_G3L.wav` |
| `samples/rFlautaPa/62.mp3` | `world/sf2x/PanFlute/004_p062_Pan_Flute_D4L.wav` |
| `samples/rFlautaPa/64.mp3` | `world/sf2x/PanFlute/008_p064_Pan_Flute_E4L.wav` |
| `samples/rFlautaPa/67.mp3` | `world/sf2x/PanFlute/014_p067_Pan_Flute_G4L.wav` |
| `samples/rFlautaPa/71.mp3` | `world/sf2x/PanFlute/000_p071_Pan_Flute_B4L.wav` |
| `samples/rFlautaPa/74.mp3` | `world/sf2x/PanFlute/006_p074_Pan_Flute_D5L.wav` |
| `samples/rFlautaPa/76.mp3` | `world/sf2x/PanFlute/010_p076_Pan_Flute_E5L.wav` |
| `samples/rFlautaPa/79.mp3` | `world/sf2x/PanFlute/016_p079_Pan_Flute_G5L.wav` |
| `samples/rFlautaPa/83.mp3` | `world/sf2x/PanFlute/002_p083_Pan_Flute_B5L.wav` |
| `samples/rFlautaBambu/72.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 072L.wav` |
| `samples/rFlautaBambu/74.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 074L.wav` |
| `samples/rFlautaBambu/76.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 076L.wav` |
| `samples/rFlautaBambu/77.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 077L.wav` |
| `samples/rFlautaBambu/79.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 079L.wav` |
| `samples/rFlautaBambu/81.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 081L.wav` |
| `samples/rFlautaBambu/82.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 082L.wav` |
| `samples/rFlautaBambu/84.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 084L.wav` |
| `samples/rFlautaBambu/86.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 086L.wav` |
| `samples/rFlautaBambu/87.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 087L.wav` |
| `samples/rFlautaBambu/89.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 089L.wav` |
| `samples/rFlautaBambu/90.mp3` | `world/NeoSoundFonts_SP-Bamboo-Flute/samples/BambooFlute 090L.wav` |
| `samples/rCoroVoz/47.mp3` | `world/NeoSoundFonts_SimonePiervergili-VoiceOohs/samples/Voice Oohs b2 rr1.wav` |
| `samples/rCoroVoz/55.mp3` | `world/NeoSoundFonts_SimonePiervergili-VoiceOohs/samples/Voice Oohs g3 rr1.wav` |
| `samples/rCoroVoz/62.mp3` | `world/NeoSoundFonts_SimonePiervergili-VoiceOohs/samples/Voice Oohs d4 rr1.wav` |
| `samples/rCoroVoz/69.mp3` | `world/NeoSoundFonts_SimonePiervergili-VoiceOohs/samples/Voice Oohs a4 rr1.wav` |
| `samples/rErhu/62.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_d5_sus_rr1.wav` |
| `samples/rErhu/64.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_e5_sus_rr1.wav` |
| `samples/rErhu/66.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_gb5_sus_rr1.wav` |
| `samples/rErhu/68.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_ab5_sus_rr1.wav` |
| `samples/rErhu/70.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_bb5_sus_rr1.wav` |
| `samples/rErhu/72.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_c6_sus_rr1.wav` |
| `samples/rErhu/74.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_d6_sus_rr1.wav` |
| `samples/rErhu/76.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_e6_sus_rr1.wav` |
| `samples/rErhu/78.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_gb6_sus_rr1.wav` |
| `samples/rErhu/80.mp3` | `world/sfzinstruments_aliexpress-erhu/Samples/sus/erhu_ab6_sus_rr1.wav` |
| `samples/rLira/64.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_e4_finger_rr1.wav` |
| `samples/rLira/66.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_gb4_finger_rr1.wav` |
| `samples/rLira/68.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_ab4_finger_rr1.wav` |
| `samples/rLira/71.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_b4_finger_rr1.wav` |
| `samples/rLira/73.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_db5_finger_rr1.wav` |
| `samples/rLira/75.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_eb5_finger_rr1.wav` |
| `samples/rLira/76.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_e5_finger_rr1.wav` |
| `samples/rLira/78.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_gb5_finger_rr1.wav` |
| `samples/rLira/80.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_ab5_finger_rr1.wav` |
| `samples/rLira/83.mp3` | `world/sfzinstruments_cithara-barbarica/Samples/finger/cithara_b5_finger_rr1.wav` |
| `samples/rHarmonio/36.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_C1.wav` |
| `samples/rHarmonio/38.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_D1.wav` |
| `samples/rHarmonio/40.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_E1.wav` |
| `samples/rHarmonio/42.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_F#1.wav` |
| `samples/rHarmonio/45.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_A1.wav` |
| `samples/rHarmonio/47.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_B1.wav` |
| `samples/rHarmonio/49.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_C#2.wav` |
| `samples/rHarmonio/51.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_D#2.wav` |
| `samples/rHarmonio/53.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_F2.wav` |
| `samples/rHarmonio/56.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_Drone_G#2.wav` |
| `samples/rHarmonio/58.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_A#2.wav` |
| `samples/rHarmonio/60.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_C3.wav` |
| `samples/rHarmonio/62.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_D3.wav` |
| `samples/rHarmonio/64.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_E3.wav` |
| `samples/rHarmonio/66.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_F#3.wav` |
| `samples/rHarmonio/69.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_A3.wav` |
| `samples/rHarmonio/71.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_B3.wav` |
| `samples/rHarmonio/73.mp3` | `world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples/Harmonium_C#4.wav` |
| `samples/rGaitaFoles/65.mp3` | `world/freepats_bagpipe/samples/F4_31.flac` |
| `samples/rGaitaFoles/67.mp3` | `world/freepats_bagpipe/samples/G4_31.flac` |
| `samples/rGaitaFoles/69.mp3` | `world/freepats_bagpipe/samples/A4_31.flac` |
| `samples/rGaitaFoles/70.mp3` | `world/freepats_bagpipe/samples/A#4_31.flac` |
| `samples/rGaitaFoles/71.mp3` | `world/freepats_bagpipe/samples/B4_31.flac` |
| `samples/rGaitaFoles/72.mp3` | `world/freepats_bagpipe/samples/C5_31.flac` |
| `samples/rGaitaFoles/73.mp3` | `world/freepats_bagpipe/samples/C#5_31.flac` |
| `samples/rGaitaFoles/74.mp3` | `world/freepats_bagpipe/samples/D5_31.flac` |
| `samples/rGaitaFoles/75.mp3` | `world/freepats_bagpipe/samples/D#5_31.flac` |
| `samples/rGaitaFoles/76.mp3` | `world/freepats_bagpipe/samples/E5_31.flac` |
| `samples/rGaitaFoles/77.mp3` | `world/freepats_bagpipe/samples/F5_31.flac` |
| `samples/rGaitaFoles/78.mp3` | `world/freepats_bagpipe/samples/F#5_31.flac` |
| `samples/rGaitaFoles/79.mp3` | `world/freepats_bagpipe/samples/G5_31.flac` |
| `samples/rSanfona/47.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN B3.flac` |
| `samples/rSanfona/50.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN D4.flac` |
| `samples/rSanfona/54.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN F#4.flac` |
| `samples/rSanfona/55.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN G4.flac` |
| `samples/rSanfona/57.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN A4.flac` |
| `samples/rSanfona/59.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN B4.flac` |
| `samples/rSanfona/60.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN C5.flac` |
| `samples/rSanfona/62.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN D5.flac` |
| `samples/rSanfona/64.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN E5.flac` |
| `samples/rSanfona/66.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN F#5.flac` |
| `samples/rSanfona/67.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN G5.flac` |
| `samples/rSanfona/69.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN A5.flac` |
| `samples/rSanfona/71.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN B5.flac` |
| `samples/rSanfona/72.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN C6.flac` |
| `samples/rSanfona/74.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN D6.flac` |
| `samples/rSanfona/76.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN E6.flac` |
| `samples/rSanfona/79.mp3` | `world/freepats_button-accordion-HN/Button Accordion HN G6.flac` |
| `samples/rUkulele/60.mp3` | `world/freepats_ukulele1/samples/C4.flac` |
| `samples/rUkulele/62.mp3` | `world/freepats_ukulele1/samples/D4.flac` |
| `samples/rUkulele/64.mp3` | `world/freepats_ukulele1/samples/E4.flac` |
| `samples/rUkulele/66.mp3` | `world/freepats_ukulele1/samples/F#4.flac` |
| `samples/rUkulele/67.mp3` | `world/freepats_ukulele1/samples/G4.flac` |
| `samples/rUkulele/69.mp3` | `world/freepats_ukulele1/samples/A4.flac` |
| `samples/rUkulele/71.mp3` | `world/freepats_ukulele1/samples/B4.flac` |
| `samples/rUkulele/73.mp3` | `world/freepats_ukulele1/samples/C#5.flac` |
| `samples/rUkulele/75.mp3` | `world/freepats_ukulele1/samples/D#5.flac` |
| `samples/rUkulele/77.mp3` | `world/freepats_ukulele1/samples/F5.flac` |
| `samples/rUkulele/79.mp3` | `world/freepats_ukulele1/samples/G5.flac` |
| `samples/rUkulele/81.mp3` | `world/freepats_ukulele1/samples/A5.flac` |
| `samples/rUkulele/84.mp3` | `world/freepats_ukulele1/samples/C6.flac` |
| `samples/rViolaoNylon/31.mp3` | `world/freepats_spanish-classical-guitar/samples/G1.flac` |
| `samples/rViolaoNylon/33.mp3` | `world/freepats_spanish-classical-guitar/samples/A1.flac` |
| `samples/rViolaoNylon/35.mp3` | `world/freepats_spanish-classical-guitar/samples/B1.flac` |
| `samples/rViolaoNylon/37.mp3` | `world/freepats_spanish-classical-guitar/samples/C#2.flac` |
| `samples/rViolaoNylon/39.mp3` | `world/freepats_spanish-classical-guitar/samples/D#2.flac` |
| `samples/rViolaoNylon/41.mp3` | `world/freepats_spanish-classical-guitar/samples/F2.flac` |
| `samples/rViolaoNylon/43.mp3` | `world/freepats_spanish-classical-guitar/samples/G2.flac` |
| `samples/rViolaoNylon/45.mp3` | `world/freepats_spanish-classical-guitar/samples/A2.flac` |
| `samples/rViolaoNylon/47.mp3` | `world/freepats_spanish-classical-guitar/samples/B2.flac` |
| `samples/rViolaoNylon/50.mp3` | `world/freepats_spanish-classical-guitar/samples/D3.flac` |
| `samples/rViolaoNylon/52.mp3` | `world/freepats_spanish-classical-guitar/samples/E3.flac` |
| `samples/rViolaoNylon/54.mp3` | `world/freepats_spanish-classical-guitar/samples/F#3.flac` |
| `samples/rViolaoNylon/56.mp3` | `world/freepats_spanish-classical-guitar/samples/G#3.flac` |
| `samples/rViolaoNylon/58.mp3` | `world/freepats_spanish-classical-guitar/samples/A#3.flac` |
| `samples/rViolaoNylon/60.mp3` | `world/freepats_spanish-classical-guitar/samples/C4.flac` |
| `samples/rViolaoNylon/62.mp3` | `world/freepats_spanish-classical-guitar/samples/D4.flac` |
| `samples/rViolaoNylon/64.mp3` | `world/freepats_spanish-classical-guitar/samples/E4.flac` |
| `samples/rViolaoNylon/66.mp3` | `world/freepats_spanish-classical-guitar/samples/F#4.flac` |
| `samples/rViolaoNylon/69.mp3` | `world/freepats_spanish-classical-guitar/samples/A4.flac` |
| `samples/rViolaoNylon/71.mp3` | `world/freepats_spanish-classical-guitar/samples/B4.flac` |
| `samples/rViolaoNylon/73.mp3` | `world/freepats_spanish-classical-guitar/samples/C#5.flac` |
| `samples/rViolaoNylon/75.mp3` | `world/freepats_spanish-classical-guitar/samples/D#5.flac` |
| `samples/rViolaoNylon/77.mp3` | `world/freepats_spanish-classical-guitar/samples/F5.flac` |
| `samples/rViolaoNylon/79.mp3` | `world/freepats_spanish-classical-guitar/samples/G5.flac` |
| `samples/rViolaoNylon/81.mp3` | `world/freepats_spanish-classical-guitar/samples/A5.flac` |
| `samples/rViolaoNylon/83.mp3` | `world/freepats_spanish-classical-guitar/samples/B5.flac` |
| `samples/rRhodes/29.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_029__F1_3.wav` |
| `samples/rRhodes/35.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_035__B1_3.wav` |
| `samples/rRhodes/40.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_040__E2_3.wav` |
| `samples/rRhodes/45.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_045__A2_3.wav` |
| `samples/rRhodes/50.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_050__D3_3.wav` |
| `samples/rRhodes/55.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_055__G3_3.wav` |
| `samples/rRhodes/59.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_059__B3_3.wav` |
| `samples/rRhodes/62.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_062__D4_3.wav` |
| `samples/rRhodes/65.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_065__F4_3.wav` |
| `samples/rRhodes/71.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_071__B4_4.wav` |
| `samples/rRhodes/76.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_076__E5_4.wav` |
| `samples/rRhodes/81.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_081__A5_4.wav` |
| `samples/rRhodes/86.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_086__D6_4.wav` |
| `samples/rRhodes/91.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_091__G6_4.wav` |
| `samples/rRhodes/96.mp3` | `gmb/Discord GM/Melodic/005-Electric Piano 1/A_096__C7_4.wav` |
| `samples/rPadNewAge/36.mp3` | `world/freepats_new-age/samples/C2.flac` |
| `samples/rPadNewAge/40.mp3` | `world/freepats_new-age/samples/E2.flac` |
| `samples/rPadNewAge/44.mp3` | `world/freepats_new-age/samples/G#2.flac` |
| `samples/rPadNewAge/48.mp3` | `world/freepats_new-age/samples/C3.flac` |
| `samples/rPadNewAge/52.mp3` | `world/freepats_new-age/samples/E3.flac` |
| `samples/rPadNewAge/56.mp3` | `world/freepats_new-age/samples/G#3.flac` |
| `samples/rPadNewAge/60.mp3` | `world/freepats_new-age/samples/C4.flac` |
| `samples/rPadNewAge/64.mp3` | `world/freepats_new-age/samples/E4.flac` |
| `samples/rPadNewAge/68.mp3` | `world/freepats_new-age/samples/G#4.flac` |
| `samples/rPadNewAge/72.mp3` | `world/freepats_new-age/samples/C5.flac` |
| `samples/rPadNewAge/76.mp3` | `world/freepats_new-age/samples/E5.flac` |
| `samples/rPadNewAge/80.mp3` | `world/freepats_new-age/samples/G#5.flac` |
| `samples/rPadNewAge/84.mp3` | `world/freepats_new-age/samples/C6.flac` |
| `samples/rPadNewAge/88.mp3` | `world/freepats_new-age/samples/E6.flac` |
| `samples/rPadNewAge/92.mp3` | `world/freepats_new-age/samples/G#6.flac` |
| `samples/rPadNewAge/96.mp3` | `world/freepats_new-age/samples/C7.flac` |
| `samples/rPadArco/36.mp3` | `world/freepats_synth-pad-bowed/samples/C2L.flac` |
| `samples/rPadArco/40.mp3` | `world/freepats_synth-pad-bowed/samples/E2L.flac` |
| `samples/rPadArco/44.mp3` | `world/freepats_synth-pad-bowed/samples/Ab2L.flac` |
| `samples/rPadArco/48.mp3` | `world/freepats_synth-pad-bowed/samples/C3L.flac` |
| `samples/rPadArco/52.mp3` | `world/freepats_synth-pad-bowed/samples/E3L.flac` |
| `samples/rPadArco/56.mp3` | `world/freepats_synth-pad-bowed/samples/Ab3L.flac` |
| `samples/rPadArco/60.mp3` | `world/freepats_synth-pad-bowed/samples/C4L.flac` |
| `samples/rPadArco/64.mp3` | `world/freepats_synth-pad-bowed/samples/E4L.flac` |
| `samples/rPadArco/68.mp3` | `world/freepats_synth-pad-bowed/samples/Ab4L.flac` |
| `samples/rPadArco/72.mp3` | `world/freepats_synth-pad-bowed/samples/C5L.flac` |
| `samples/rPadArco/76.mp3` | `world/freepats_synth-pad-bowed/samples/E5L.flac` |
| `samples/rPadArco/80.mp3` | `world/freepats_synth-pad-bowed/samples/Ab5L.flac` |
| `samples/rPadArco/84.mp3` | `world/freepats_synth-pad-bowed/samples/C6L.flac` |
| `samples/rPadArco/88.mp3` | `world/freepats_synth-pad-bowed/samples/E6L.flac` |
| `samples/rPadArco/92.mp3` | `world/freepats_synth-pad-bowed/samples/Ab6L.flac` |
| `samples/rPadArco/96.mp3` | `world/freepats_synth-pad-bowed/samples/C7L.flac` |
| `samples/rPadCoral/36.mp3` | `world/freepats_synth-pad-choir/samples/C2.flac` |
| `samples/rPadCoral/42.mp3` | `world/freepats_synth-pad-choir/samples/F#2.flac` |
| `samples/rPadCoral/48.mp3` | `world/freepats_synth-pad-choir/samples/C3.flac` |
| `samples/rPadCoral/54.mp3` | `world/freepats_synth-pad-choir/samples/F#3.flac` |
| `samples/rPadCoral/60.mp3` | `world/freepats_synth-pad-choir/samples/C4.flac` |
| `samples/rPadCoral/66.mp3` | `world/freepats_synth-pad-choir/samples/F#4.flac` |
| `samples/rPadCoral/72.mp3` | `world/freepats_synth-pad-choir/samples/C5.flac` |
| `samples/rPadCoral/78.mp3` | `world/freepats_synth-pad-choir/samples/F#5.flac` |
| `samples/rPadCoral/84.mp3` | `world/freepats_synth-pad-choir/samples/C6.flac` |
| `samples/rPadCoral/90.mp3` | `world/freepats_synth-pad-choir/samples/F#6.flac` |
| `samples/rPadCoral/96.mp3` | `world/freepats_synth-pad-choir/samples/C7.flac` |
| `samples/rPadCoral/102.mp3` | `world/freepats_synth-pad-choir/samples/F#7.flac` |
| `samples/rDanTranh/47.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/B1_mf_1.wav` |
| `samples/rDanTranh/49.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/C#2_mf_1.wav` |
| `samples/rDanTranh/51.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/D#2_mf_1.wav` |
| `samples/rDanTranh/54.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/F#2_mf_1.wav` |
| `samples/rDanTranh/56.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/G#2_mf_1.wav` |
| `samples/rDanTranh/59.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/b2_mf_1.wav` |
| `samples/rDanTranh/61.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/C#3_mf_1.wav` |
| `samples/rDanTranh/63.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/D#3_mf_1.wav` |
| `samples/rDanTranh/66.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/F#3_mf_1.wav` |
| `samples/rDanTranh/68.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/G#3_mf_1.wav` |
| `samples/rDanTranh/71.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/B3_mf_1.wav` |
| `samples/rDanTranh/73.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/C#4_mf_1.wav` |
| `samples/rDanTranh/75.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/D#4_mf_1.wav` |
| `samples/rDanTranh/78.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/F#4_mf_1.wav` |
| `samples/rDanTranh/80.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/G#4_mf_1.wav` |
| `samples/rDanTranh/83.mp3` | `vcsl/Chordophones/Zithers/Dan Tranh/Normal/B4_mf_1.wav` |
| `samples/rBalafon/61.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_C#3_vl2_rr1_Mid.wav` |
| `samples/rBalafon/65.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_F3_vl2_rr1_Mid.wav` |
| `samples/rBalafon/72.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_C4_vl2_rr1_Mid.wav` |
| `samples/rBalafon/77.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_F4_vl2_rr1_Mid.wav` |
| `samples/rBalafon/84.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_C5_vl2_rr1_Mid.wav` |
| `samples/rBalafon/89.mp3` | `vcsl/Idiophones/Struck Idiophones/Balafon/Traditional Mallet/EthnicXylo_tradM_F5_vl2_rr1_Mid.wav` |
| `samples/rHarpaCelta/36.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_C1_v2_RR1.wav` |
| `samples/rHarpaCelta/38.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D1_v2_RR1.wav` |
| `samples/rHarpaCelta/40.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_E1_v2_RR1.wav` |
| `samples/rHarpaCelta/42.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#1_v2_RR1.wav` |
| `samples/rHarpaCelta/44.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#1_v2_RR1.wav` |
| `samples/rHarpaCelta/46.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#1_v2_RR1.wav` |
| `samples/rHarpaCelta/48.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_C2_v2_RR1.wav` |
| `samples/rHarpaCelta/50.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D2_v2_RR1.wav` |
| `samples/rHarpaCelta/52.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_E2_v2_RR1.wav` |
| `samples/rHarpaCelta/54.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#2_v2_RR1.wav` |
| `samples/rHarpaCelta/56.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#2_v2_RR1.wav` |
| `samples/rHarpaCelta/58.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#2_v2_RR1.wav` |
| `samples/rHarpaCelta/60.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_C3_v2_RR1.wav` |
| `samples/rHarpaCelta/62.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D3_v2_RR1.wav` |
| `samples/rHarpaCelta/64.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_E3_v2_RR1.wav` |
| `samples/rHarpaCelta/66.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#3_v2_RR1.wav` |
| `samples/rHarpaCelta/68.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#3_v2_RR1.wav` |
| `samples/rHarpaCelta/70.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#3_v2_RR1.wav` |
| `samples/rHarpaCelta/72.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_C4_v2_RR1.wav` |
| `samples/rHarpaCelta/74.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D4_v2_RR1.wav` |
| `samples/rHarpaCelta/76.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_E4_v2_RR1.wav` |
| `samples/rHarpaCelta/78.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#4_v2_RR1.wav` |
| `samples/rHarpaCelta/80.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#4_v2_RR1.wav` |
| `samples/rHarpaCelta/82.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_A#4_v2_RR1.wav` |
| `samples/rHarpaCelta/84.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_C5_v2_RR1.wav` |
| `samples/rHarpaCelta/86.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_D5_v2_RR1.wav` |
| `samples/rHarpaCelta/88.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_E5_v2_RR1.wav` |
| `samples/rHarpaCelta/90.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_F#5_v2_RR1.wav` |
| `samples/rHarpaCelta/92.mp3` | `vcsl/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_G#5_v2_RR1.wav` |
| `samples/rFlautaDoce/72.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_C4_rr1_Main.wav` |
| `samples/rFlautaDoce/74.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_D4_rr1_Main.wav` |
| `samples/rFlautaDoce/76.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_E4_rr1_Main.wav` |
| `samples/rFlautaDoce/78.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_F#4_rr1_Main.wav` |
| `samples/rFlautaDoce/80.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_G#4_rr1_Main.wav` |
| `samples/rFlautaDoce/82.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_A#4_rr1_Main.wav` |
| `samples/rFlautaDoce/84.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_C5_rr1_Main.wav` |
| `samples/rFlautaDoce/86.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_D5_rr1_Main.wav` |
| `samples/rFlautaDoce/88.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_E5_rr1_Main.wav` |
| `samples/rFlautaDoce/90.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_F#5_rr1_Main.wav` |
| `samples/rFlautaDoce/91.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_G5_rr1_Main.wav` |
| `samples/rFlautaDoce/94.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_A#5_rr1_Main.wav` |
| `samples/rFlautaDoce/96.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_C6_rr1_Main.wav` |
| `samples/rOrgaoTubos/36.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C1_rr1.wav` |
| `samples/rOrgaoTubos/39.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_D#1_rr1.wav` |
| `samples/rOrgaoTubos/42.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_F#1_rr1.wav` |
| `samples/rOrgaoTubos/45.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_A1_rr1.wav` |
| `samples/rOrgaoTubos/48.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C2_rr1.wav` |
| `samples/rOrgaoTubos/51.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_D#2_rr1.wav` |
| `samples/rOrgaoTubos/54.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_F#2_rr1.wav` |
| `samples/rOrgaoTubos/57.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_A2_rr1.wav` |
| `samples/rOrgaoTubos/60.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C3_rr1.wav` |
| `samples/rOrgaoTubos/63.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_D#3_rr1.wav` |
| `samples/rOrgaoTubos/66.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_F#3_rr1.wav` |
| `samples/rOrgaoTubos/69.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_A3_rr1.wav` |
| `samples/rOrgaoTubos/72.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C4_rr1.wav` |
| `samples/rOrgaoTubos/75.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_D#4_rr1.wav` |
| `samples/rOrgaoTubos/78.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_F#4_rr1.wav` |
| `samples/rOrgaoTubos/81.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_A4_rr1.wav` |
| `samples/rOrgaoTubos/84.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C5_rr1.wav` |
| `samples/rOrgaoTubos/87.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_D#5_rr1.wav` |
| `samples/rOrgaoTubos/90.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_F#5_rr1.wav` |
| `samples/rOrgaoTubos/93.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_A5_rr1.wav` |
| `samples/rOrgaoTubos/96.mp3` | `vcsl/Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_C6_rr1.wav` |
| `samples/kit/rPandG_0.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_03.wav` |
| `samples/kit/rPandG_1.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_04.wav` |
| `samples/kit/rPandA_0.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_abafado_05.wav` |
| `samples/kit/rPandA_1.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_seco_05.wav` |
| `samples/kit/rPandP_0.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/platinela_03.wav` |
| `samples/kit/rPandP_1.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/platinela_04.wav` |
| `samples/kit/rPandT_0.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/tapa_03.wav` |
| `samples/kit/rPandT_1.mp3` | `world/NasreddinHodja_musescore-pandeiro-kit/hits/tapa_04.wav` |
| `samples/rKora/42.mp3` | `world/NeoSoundFonts_SP-Kora/samples/Kora F#2.wav` |
| `samples/rKora/43.mp3` | `world/NeoSoundFonts_SP-Kora/samples/Kora 2 043.wav` |
| `samples/rKora/48.mp3` | `world/NeoSoundFonts_SP-Kora/samples/Kora C3.wav` |
| `samples/rKora/49.mp3` | `world/NeoSoundFonts_SP-Kora/samples/Kora 2 049.wav` |

</details>

## v1.18 — ambientes internos (domínio público)

Gravações do projeto radio aporee no archive.org, marcadas com **Public Domain Mark 1.0**. Antes de entrar no app, cada trecho passou por uma checagem automática de música de fundo (linhas tonais contínuas no espectro); nenhum teve. Trechos de 150 s, passa-altas em 70 Hz e loudness em −26 LUFS.

| Arquivo | Original | Autor / local | Licença | Link |
|---|---|---|---|---|
| `samples/nat/cafeMovimentado.mp3` | TurkishCafeMalvern4719.mp3 (a partir de 3:20) | Cafe Voices, Great Malvern, UK | Public Domain Mark 1.0 | https://archive.org/details/aporee_53593_61252 |
| `samples/nat/cafeCalmo.mp3` | RSCCafe19423.mp3 (a partir de 6:40) | Theatre Cafe, Stratford-upon-Avon, UK | Public Domain Mark 1.0 | https://archive.org/details/aporee_59970_68874 |
| `samples/nat/cafeToquio.mp3` | toast20181108112631.mp3 (a partir de 1:00) | Café em Asakusa, Tóquio | Public Domain Mark 1.0 | https://archive.org/details/aporee_41777_47628 |
| `samples/nat/bibliotecaSilenciosa.mp3` | BrookesLibrarySilentSpace040219.mp3 (a partir de 3:20) | Oxford Brookes University Library | Public Domain Mark 1.0 | https://archive.org/details/aporee_43021_49044 |
| `samples/nat/bibliotecaLeitura.mp3` | prostoriTisineNUK17april201316051.wav (a partir de 1:40) | Biblioteca Nacional e Universitária, Liubliana | Public Domain Mark 1.0 | https://archive.org/details/aporee_17582_20460 |
| `samples/nat/salaMeditacao.mp3` | RBPRetreatCabin300118.mp3 (a partir de 2:00) | Reading Buddhist Priory, UK | Public Domain Mark 1.0 | https://archive.org/details/aporee_39144_44710 |

## v1.30 — Kits lo-fi, boom bap e jazzhop (gravações reais CC0)

<details><summary><code>samples/kit/</code> — 19 arquivo(s) — Virtuosity Drums (sfzinstruments, CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rLKick_0.mp3` | `virtuosity_drums/Samples/lofi/kick/lofi_kick_snoff_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLKick_1.mp3` | `virtuosity_drums/Samples/lofi/kick/lofi_kick_snoff_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLKickP_0.mp3` | `virtuosity_drums/Samples/kickmic/kick/kickmic_kick_snoff_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLKickP_1.mp3` | `virtuosity_drums/Samples/kickmic/kick/kickmic_kick_snoff_vl4_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLSnare_0.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_center_vl25.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLSnare_1.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_center_vl26.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLSnareM_0.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_muted_vl11.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLSnareM_1.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_muted_vl12.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLRim_0.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_crossstick_vl11.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLRim_1.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_crossstick_vl12.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLRimS_0.mp3` | `virtuosity_drums/Samples/lofi/snare/lofi_snare_rimshot_vl8.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLHat_0.mp3` | `virtuosity_drums/Samples/lofi/hh/lofi_hh_closed_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLHat_1.mp3` | `virtuosity_drums/Samples/lofi/hh/lofi_hh_closed_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLHatH_0.mp3` | `virtuosity_drums/Samples/lofi/hh/lofi_hh_half_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLHatO_0.mp3` | `virtuosity_drums/Samples/lofi/hh/lofi_hh_open_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLHatP_0.mp3` | `virtuosity_drums/Samples/lofi/hh/lofi_hh_pedal_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLRide_0.mp3` | `virtuosity_drums/Samples/lofi/ride/lofi_ride_ride_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLTom_0.mp3` | `virtuosity_drums/Samples/lofi/ltom/lofi_ltom_center_vl11.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rLTomH_0.mp3` | `virtuosity_drums/Samples/lofi/htom/lofi_htom_center_vl11.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |

</details>

<details><summary><code>samples/kit/</code> — 12 arquivo(s) — Karoryfer Samples — Big Rusty Drums (CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rBKick_0.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24/kick/kick/k_vl11_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBKick_1.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24/kick/kick/k_vl11_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBSnare_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/top/sn_center_vl8_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBSnare_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/top/sn_center_vl8_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBSide_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/sidestick/top/sn_ss_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBSide_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/sidestick/top/sn_ss_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBBrush_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/brush/top/sn_b_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBBrush_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/brush/top/sn_b_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBStir_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/bstir/top/sn_stir_dl3_rr1.wav` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBHat_0.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/cl/cl/ht_cl_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBHat_1.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/cl/cl/ht_cl_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBHatB_0.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/cl_brush/cl/ht_cl_b_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |

</details>

## v1.31 — Jazz de café e Bossa nova (bateria e percussão reais CC0)

<details><summary><code>samples/kit/</code> — 23 arquivo(s) — Virtuosity Drums (sfzinstruments, CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rJKick_0.mp3` | `virtuosity_drums/Samples/kickmic/kick/kickmic_kick_snoff_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJKick_1.mp3` | `virtuosity_drums/Samples/kickmic/kick/kickmic_kick_snoff_vl2_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJSnare_0.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_center_vl16.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJSnare_1.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_center_vl17.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJSide_0.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_crossstick_vl9.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJSide_1.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_crossstick_vl10.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJRide_0.mp3` | `virtuosity_drums/Samples/oh/ride/oh_ride_ride_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJRide_1.mp3` | `virtuosity_drums/Samples/oh/ride/oh_ride_ride_vl2_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJRideB_0.mp3` | `virtuosity_drums/Samples/oh/ride/oh_ride_bell_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJHatP_0.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_pedal_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJHatP_1.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_pedal_vl2_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJHat_0.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_closed_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rJHat_1.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_closed_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPCabasa_0.mp3` | `virtuosity_drums/Samples/perc/close/cabasa/Cabasa1_Rub_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPCabasa_1.mp3` | `virtuosity_drums/Samples/perc/close/cabasa/Cabasa1_Rub_v2_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPGuiro_0.mp3` | `virtuosity_drums/Samples/perc/close/guiro/Guiro_Fast_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPGuiro_1.mp3` | `virtuosity_drums/Samples/perc/close/guiro/Guiro_Fast_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPAgogoH_0.mp3` | `virtuosity_drums/Samples/perc/close/agogo/Agogo_High_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPAgogoL_0.mp3` | `virtuosity_drums/Samples/perc/close/agogo/Agogo_Low_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPTriM_0.mp3` | `virtuosity_drums/Samples/perc/close/triangle/Triangle1_HitM_v1_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPTriM_1.mp3` | `virtuosity_drums/Samples/perc/close/triangle/Triangle1_HitM_v1_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPGanza_0.mp3` | `virtuosity_drums/Samples/perc/close/shaker/LShaker_Shake1D_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPGanza_1.mp3` | `virtuosity_drums/Samples/perc/close/shaker/LShaker_Shake1D_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |

</details>

<details><summary><code>samples/kit/</code> — 2 arquivo(s) — Karoryfer Samples — Big Rusty Drums (CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rBRideB_0.mp3` | `karoryfer.big-rusty-drums/Samples/ride_22/brush/cl/rd_b_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rBRideB_1.mp3` | `karoryfer.big-rusty-drums/Samples/ride_22/brush/cl/rd_b_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |

</details>

## v1.32 — Trap/R&B e Synthwave: bateria de sala anos 80 e percussão

<details><summary><code>samples/kit/</code> — 12 arquivo(s) — Virtuosity Drums (sfzinstruments, CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rSWKick_0.mp3` | `virtuosity_drums/Samples/room/kick/room_kick_snoff_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWKick_1.mp3` | `virtuosity_drums/Samples/room/kick/room_kick_snoff_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWSnare_0.mp3` | `virtuosity_drums/Samples/room/snare/room_snare_center_vl28.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWSnare_1.mp3` | `virtuosity_drums/Samples/room/snare/room_snare_center_vl29.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWTomH_0.mp3` | `virtuosity_drums/Samples/room/htom/room_htom_center_vl12.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWTomL_0.mp3` | `virtuosity_drums/Samples/room/ltom/room_ltom_center_vl12.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rSWCrash_0.mp3` | `virtuosity_drums/Samples/room/crash/room_crash_crash_vl2_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPTamb_0.mp3` | `virtuosity_drums/Samples/perc/close/tambourine/Tamb1_Shake_rr10_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPTamb_1.mp3` | `virtuosity_drums/Samples/perc/close/tambourine/Tamb1_Shake_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPCowbell_0.mp3` | `virtuosity_drums/Samples/perc/close/cowbell/Cowbell1_Normal_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPClaves_0.mp3` | `virtuosity_drums/Samples/perc/close/claves/Claves1_Hit_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rPClaves_1.mp3` | `virtuosity_drums/Samples/perc/close/claves/Claves1_Hit_v2_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |

</details>

## v1.33 — Ambiente e cinematográfico: tambores épicos, pratos e sinos

<details><summary><code>samples/kit/</code> — 13 arquivo(s) — Karoryfer Samples — Big Rusty Drums (CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rCBoom_0.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24_nodamp/kick/oh/k_nodamp_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCBoom_1.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24_nodamp/kick/oh/k_nodamp_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCTomG_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/mallet/oh/t22_m_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCTomG_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/mallet/oh/t22_m_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCTomM_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/mallet/oh/t18_m_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCTomM_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/mallet/oh/t18_m_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCSnare_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/oh/sn_center_vl7_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCSnare_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/oh/sn_center_vl7_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCSnareM_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/mallet/oh/sn_m_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCSnareM_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/mallet/oh/sn_m_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCCrash_0.mp3` | `karoryfer.big-rusty-drums/Samples/crash_17/mallet/oh/cr_m_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCSwell_0.mp3` | `karoryfer.big-rusty-drums/Samples/crash_17/mallet/oh/cr_m_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rCMetal_0.mp3` | `karoryfer.big-rusty-drums/Samples/stack_3_layer/ed/oh/st_ed_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |

</details>

<details><summary><code>samples/kit/</code> — 1 arquivo(s) — Virtuosity Drums (sfzinstruments, CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rPBellTree_0.mp3` | `virtuosity_drums/Samples/perc/close/belltree/BellTree_Stroke_rr10_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |

</details>

## v1.35 — Reggae e afrobeat: caixa rimshot, chimbal aberto, bongôs, tumbadora e vibraslap

<details><summary><code>samples/kit/</code> — 13 arquivo(s) — Virtuosity Drums (sfzinstruments, CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rRRim_0.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_rimshot_vl7.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRRim_1.mp3` | `virtuosity_drums/Samples/snaremic/snare/snaremic_snare_rimshot_vl8.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRHatH_0.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_half_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRHatH_1.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_half_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRHatO_0.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_open_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRHatO_1.mp3` | `virtuosity_drums/Samples/oh/hh/oh_hh_open_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRBongoH_0.mp3` | `virtuosity_drums/Samples/perc/close/bongoh/BongoH_Hit1_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRBongoH_1.mp3` | `virtuosity_drums/Samples/perc/close/bongoh/BongoH_Hit1_v2_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRBongoL_0.mp3` | `virtuosity_drums/Samples/perc/close/bongol/BongoL_Hit1_v2_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRBongoL_1.mp3` | `virtuosity_drums/Samples/perc/close/bongol/BongoL_Hit1_v2_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRTumba_0.mp3` | `virtuosity_drums/Samples/perc/close/tumba/Tumba_24_HitN_71_100_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRTumba_1.mp3` | `virtuosity_drums/Samples/perc/close/tumba/Tumba_24_HitN_71_100_rr2_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |
| `samples/kit/rRVibra_0.mp3` | `virtuosity_drums/Samples/perc/close/vibraslap/Vibraslap1_1_Hit_71_127_rr1_Close.wav` | CC0 1.0 (https://github.com/sfzinstruments/virtuosity_drums) |

</details>

## v1.36 — Samba, MPB e forró: surdo, repique e zabumba

<details><summary><code>samples/kit/</code> — 8 arquivo(s) — Karoryfer Samples — Big Rusty Drums (CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rSSurdo_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/center/oh/t22_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSSurdo_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/center/oh/t22_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSSurdoM_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/center/cl/t22_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSSurdoM_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/center/cl/t22_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSRepique_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/rc/oh/t18_rc_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSRepique_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/rc/oh/t18_rc_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSZabumba_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/mallet/cl/t22_m_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rSZabumba_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_22/mallet/cl/t22_m_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |

</details>

## Rock e indie

<details><summary><code>samples/kit/</code> — 25 arquivo(s) — Karoryfer Samples — Big Rusty Drums (CC0 1.0)</summary>

| Arquivo no app | Arquivo original | Licença |
|---|---|---|
| `samples/kit/rOKick_0.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24/kick/kick/k_vl12_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOKick_1.mp3` | `karoryfer.big-rusty-drums/Samples/kick_24/kick/kick/k_vl12_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOSnare_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/top/sn_center_vl8_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOSnare_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/center/top/sn_center_vl8_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rORim_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/rimshot/top/sn_rims_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rORim_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/rimshot/top/sn_rims_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOSide_0.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/sidestick/top/sn_ss_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOSide_1.mp3` | `karoryfer.big-rusty-drums/Samples/snare_14/sidestick/top/sn_ss_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHat_0.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/cl/cl/ht_cl_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHat_1.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/cl/cl/ht_cl_vl4_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHatH_0.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/ho/cl/ht_ho_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHatH_1.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/ho/cl/ht_ho_vl3_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHatO_0.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/open/oh/ht_open_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOHatO_1.mp3` | `karoryfer.big-rusty-drums/Samples/hihat_14/open/oh/ht_open_vl4_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomH_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_14/center/cl/t14_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomH_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_14/center/cl/t14_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomM_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_15/center/cl/t15_vl5_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomM_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_15/center/cl/t15_vl5_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomF_0.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/center/cl/t18_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOTomF_1.mp3` | `karoryfer.big-rusty-drums/Samples/tom_18/center/cl/t18_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOCrash_0.mp3` | `karoryfer.big-rusty-drums/Samples/crash_17/cr/oh/cr_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rORide_0.mp3` | `karoryfer.big-rusty-drums/Samples/ride_22/rd/oh/rd_vl6_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rORide_1.mp3` | `karoryfer.big-rusty-drums/Samples/ride_22/rd/oh/rd_vl6_rr2.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rORideB_0.mp3` | `karoryfer.big-rusty-drums/Samples/ride_22/bl/oh/rd_bl_vl3_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |
| `samples/kit/rOChina_0.mp3` | `karoryfer.big-rusty-drums/Samples/china_18/cn/oh/cn_vl4_rr1.flac` | CC0 1.0 (https://github.com/sfzinstruments/karoryfer.big-rusty-drums) |

</details>
