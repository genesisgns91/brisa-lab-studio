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
