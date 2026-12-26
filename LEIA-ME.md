# Brisa Lab Studio — Etapa 1

PWA para criar **música lo-fi, sons de meditação e ambientes da natureza** e transformá-los em **música (M4A ou WAV) e vídeos MP4 com loop imperceptível**, prontos para o YouTube. Funciona **offline**, no celular e no computador, sem login e sem servidor. Tudo é 100% gratuito.

## Como abrir

- **Pelo link do GitHub Pages** (depois de publicado): abra no Chrome/Edge/Safari. No celular, use "Adicionar à tela inicial" para instalar. Depois da primeira visita, funciona sem internet.
- **No computador, sem internet:** a pasta precisa ser servida por HTTP (o navegador bloqueia módulos JS em `file://`). Com Python instalado: `python3 -m http.server 8080` dentro da pasta e abra `http://localhost:8080`.

Navegadores recomendados: **Chrome ou Edge (computador/Android)** para exportar vídeos longos. Safari 17+ funciona para tocar e exportar vídeos curtos.

## O que dá para fazer

### 1.1 Sons (aba "Sons")
- **46 sons gerados por código**, em grupos: Água (chuva, garoa, chuva no telhado, chuva na floresta, trovões, ondas, riacho, cachoeira, gotas na caverna, canto de baleias, pau de chuva), Ar (vento, vento nas árvores, nevasca), Fogo (lareira), Vida (pássaros, grilos, sapos, corujas, cigarras, gaivotas, batimento cardíaco), Ruídos (branco, rosa, marrom, azul, violeta, cinza, verde, ventilador), Viagem e cidade (trem, cabine de avião, cidade ao longe), Foco (biblioteca, relógio, teclado), Meditação (tigelas tibetanas, mantra OM, sinos de vento, gongo, tanpura, tambor xamânico, didgeridoo) e Frequências (binaural, isocrônico, 174–963 Hz, 432/528 Hz).
- Toque no ícone para ligar/desligar e deslize para o volume. Em **Ajustes**, cada som tem seus controles próprios (intensidade, nota, onda cerebral…) e também **altura** (±12 semitons), **graves**, **agudos**, **posição esquerda/direita**, **abertura estéreo** e **🎲 Variação** (outra versão do mesmo som).
- **21 presets prontos** por nicho (dormir, estudar, meditar, transe, a dois…) e **Meus presets** salvos no aparelho.
- **Timer para dormir** (15 min a 8 h) com volume diminuindo suavemente.
- **Nova variação dos sons**: gera outra versão (gotas, ondas e pássaros em outros momentos).

### 1.2 Música (aba "Música")
- **13 estilos**: Lo-fi hip hop, Jazz suave, Blues, Piano instrumental, Ambiente, Dormir, Meditação, Transe hipnótico, Violão dedilhado, Rock acústico, Beat rap (boom bap), Romântico/sensual (R&B) e **Raga indiano** (bansuri, sitar, tanpura e tabla em ragas Bhupali, Yaman, Bhairavi, Kafi e Malkauns).
- Cada **variação** (🎲) compõe novos acordes, melodia, baixo e bateria a partir de uma semente: a música é **original a cada clique**.
- Instrumentos por parte (bateria, baixo, acordes, melodia, pad, brilhos/arpejo): piano, piano elétrico, violão, guitarra limpa, pad, sinos, flauta, órgão, bansuri, sitar e tanpura.
- Efeitos: **Lo-fi** (vinil, fita, chiado, saturação), **Meditação** (espaço amplo), **Sonho** e **Limpo**, com controles finos.

### Editor com linha do tempo (aba "Editor")
- Faixas com **blocos** de sons, músicas ou da mistura do mixer. Adicione pela lista "Adicionar" (o bloco entra no fim da faixa selecionada; toque no nome da faixa para escolher).
- **Arraste** o bloco para mudar a posição ou a faixa (ele "gruda" nas bordas dos outros blocos). **Puxe a borda direita (⟩)** para escolher quantas vezes ele repete; as divisões dentro do bloco mostram cada repetição.
- Toque num bloco para editar: repetições, início, volume, fade de entrada/saída, duração de cada repetição, e todos os ajustes do som (altura, timbre etc.) ou da música (estilo, variação, andamento, tom, instrumentos). Também dá para duplicar, apagar e ouvir a partir dali.
- Régua para escolher de onde tocar, zoom, silenciar faixas, volume por faixa e "Repetir tudo".
- Na aba **Exportar**, escolha **Linha do tempo** para gerar WAV ou MP4 do arranjo (e repetir o arranjo inteiro para vídeos longos).

### Assistente de composição (opcional, online)
- No topo do Editor: descreva o que quer ("raga suave com chuva para dormir") e o assistente escolhe estilo, tom, instrumentos, sons e arranjo, e sugere **título, descrição e tags** para o YouTube.
- Usa os seus Workers do Cloudflare com Groq (tenta um após o outro se algum falhar). A IA só devolve **parâmetros**; o áudio é sempre gerado por código no aparelho. Sem internet, o resto do app funciona normalmente.
- Revise e personalize título e descrição antes de publicar.

### 1.3 Loop perfeito e WAV
- O áudio é gerado de forma **circular**: o fim continua exatamente no começo (reverb e notas que passam do fim "voltam" para o início).
- Exporte **1 loop** ou durações de 3 min a 10 h, em **WAV 48 kHz 24 bits**, com volume final ajustado (≈ −14 LUFS padrão YouTube, ou mais suave para dormir).
- **Variações da música** (até 8) com transição suave entre elas, para vídeos longos menos repetitivos.

### 1.4 e 1.5 Vídeo (abas "Vídeo" e "Exportar")
- Fundo: **imagem, GIF animado ou clipe de vídeo** (guardados no aparelho) ou degradê animado.
- Formatos **16:9** (720p a 4K), **9:16** (Shorts/Reels) e **1:1**; 24, 30 ou 60 fps.
- **11 efeitos que reagem ao som** (inclui **mandala**) e tema visual **Moksha (dourado)**, combináveis e com cor, posição, tamanho, transparência e intensidade: barras de espectro, clássico de media player (LED com picos), linha de onda, círculo radial (barras/onda/pontos), pulso nos graves, montanhas de som, formas abstratas, partículas/vaga-lumes/poeira/neve, chuva visual e texto/título.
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
js/audio/timeline.js                       linha do tempo (blocos, repetições, fades)
js/ai.js                                   assistente de composição (Workers Groq, opcional)
js/video/analysis.js, visuals.js           análise do som e efeitos visuais
js/video/background.js, export.js          fundo (imagem/GIF/clipe) e MP4 (Mediabunny)
vendor/                                    Tone.js e Mediabunny (sem CDN)
js/audio/samples.js, sample-data.js        sampler dos instrumentos reais (v1.5)
samples/                                   gravações CC0 (instrumentos, percussão, efeitos)
tools/build_samples.py                     script que preparou as gravações
```

## Para desenvolver

- Valide o JavaScript após cada edição: `for f in $(find js -name '*.js') sw.js; do node --check "$f"; done`
- Ao mudar arquivos, aumente `VERSION` em `sw.js` para os aparelhos baixarem a versão nova.
- Etapas futuras (não implementadas): Firebase (login e banco), Cloudinary (biblioteca de mídia). O assistente com Cloudflare Workers + Groq já foi antecipado (opcional).

## Limites conhecidos

- A geração da música leva alguns segundos (mais em celulares simples). Ela fica em cache enquanto você ajusta outros controles.
- Vídeos 4K e 60 fps dependem do aparelho; se a codificação falhar, use 1080p/30.
- No Safari e em celulares, vídeos longos ficam na memória até o download; para horas de vídeo prefira Chrome/Edge no computador.
- Os GIFs animados precisam de navegador com `ImageDecoder` (Chrome, Edge, Safari recentes); nos demais, usa-se o primeiro quadro.

## Novidades da versão 1.3 (estúdio)

- **Editor estilo estúdio:** painel de sons à esquerda (no celular, abaixo da linha do tempo) com busca e 5 categorias: Ambientes (loops longos), Efeitos (sons pontuais), Instrumentos, Músicas e Assistente. Arraste um item para qualquer faixa (no celular, segure a alça ⠿) ou toque em ＋. ▶ ouve antes, 🎲 gera outra variação.
- **Tom e andamento do projeto:** os instrumentos entram no tom/BPM do projeto para tudo combinar; o botão "Afinar todos com o projeto" corrige blocos antigos.
- **Instrumentos por tema:** Meditação, Indiano, Indígena/xamânico, Oriental, Jazz, Hip hop/lo-fi, Blues, Gótico, Orquestra, Ambiente e Acústico (70 frases prontas, 46 instrumentos sintetizados e 12 kits de percussão). Cada bloco pode trocar instrumento, padrão, escala, oitava, densidade, reverb, brilho e lo-fi.
- **Efeitos pontuais:** 20 sons (tigela, gongo, Om, trovão, pássaro, coruja, whoosh, riser, impacto…). Escolha quantas vezes tocam e o intervalo entre elas.
- **Assistente de instrumentos:** escreva "quero um som de flauta tranquilo" e receba opções para ouvir e arrastar; "Gerar outras" pede novas. Sem internet, as opções vêm da biblioteca do aparelho.
- **Novos estilos de música completa:** Indígena, Oriental, Gótico, Orquestra e Trap.
- **Efeitos de vídeo:** filtros de cor, ajustes, brilho suave, vazamento de luz, flash e zoom na batida, tremor, câmera flutuando, caleidoscópio, espelho, pixelado, separação RGB, VHS, filme antigo, desfoque nas bordas e barras de cinema. Todos fecham o loop.
- **Telas grandes:** abas no topo, editor em duas colunas, vídeo com prévia ao lado dos controles.

## Novidades da versão 1.4 (padrão YouTube)

- **Automação:** no Editor, ligue "Automação", escolha Volume, Filtro ou Reverb e desenhe a curva da faixa selecionada (toque cria ponto, arrastar move, toque sem arrastar apaga).
- **Masterização final** (Exportar): compressor, saturação, largura estéreo e limitador com medição real de LUFS (ITU-R BS.1770) e pico real. Alvos de −14 (YouTube) a −24 LUFS.
- **Meus áudios:** grave voz, mantras ou instrumentos pelo microfone, ou importe arquivos. Só são aceitos obra própria ou CC0 (com origem obrigatória). O registro fica em "Licenças do projeto".
- **Piano roll e sequenciador:** em qualquer bloco de instrumento, "🎹 Editar notas" (ou "🥁 Editar batidas" na percussão).
- **Kit de publicação:** capa 1280×720 gerada a partir do vídeo, título, descrição com capítulos automáticos e tags para copiar.
- **Modelos por nicho** (aba Sons): 8 h de chuva, lo-fi 2 h, meditação 432 Hz, raga 3 h, ruído marrom 10 h, floresta, jazz de café, ruído branco para bebê, ondas delta e dark ambient. Afinação 432 Hz disponível na aba Música.
- **Fila de exportação** e **backup/restauração** (com imagens e áudios) na aba Exportar.
- **Desfazer/refazer** (↶ ↷ ou Ctrl+Z / Ctrl+Shift+Z), atalhos (tecla ?) e tutorial na primeira abertura.

## Novidades da versão 1.5 (instrumentos reais, CC0)

- **Gravações de instrumentos de verdade dentro do app** (pasta `samples/`, ~11 MB), todas em domínio público (CC0): nada de conta, cadastro ou download manual. Cada som é baixado só quando é usado pela primeira vez e depois fica guardado para uso offline.
- **28 instrumentos reais:** taças de cristal, sinos de mão, sinos tubulares, vibrafone com arco, saltério com arco, kalimba, harpa, ocarina, flauta, piano de cauda, vibrafone, sax tenor, trompete com surdina, trombone, guitarra jazz, baixo elétrico, contrabaixo, gaita de blues, violino, naipe de violinos, violoncelos, pizzicato, clarinete, oboé, trompa, marimba, glockenspiel e cravo.
- **24 peças de percussão real** (bumbo, caixa, chimbal, prato, conga, bongô, darbuka, tambor de moldura, cajón, chocalho, pandeirola, triângulo, claves, tambor de fenda…) em 10 kits novos.
- **21 efeitos gravados:** gongos (toque, suave e rufo), sinos nepaleses, tingsha, sino tubular, taça friccionada, didgeridoo, carrilhão de vento, árvore de sinos, prato com arco e em crescendo, rufo de tímpano, ocean drum (ondas) e mais.
- No Editor → Instrumentos, o filtro **🎙️ Instrumentos reais** mostra só as gravações. Novos temas **Reggae** e **Clássica**.
- Na aba Música: estilos novos **Mantra (sinos e taças reais)**, **Jazz acústico**, **Blues**, **Reggae** e **Clássica**. Em qualquer estilo dá para trocar a parte por um instrumento 🎙️ real.
- Origem e licença de cada arquivo: `LICENCAS.md` (seção Versão 1.5).

## Novidades da versão 1.6 (instrumentos do mundo)

- Gravações reais CC0 novas: **sitar**, **shehnai** e **violão de aço**.
- Novo tema **Tibetano / budista**: tigela do Himalaia, tigela de cristal, dungchen, gyaling, canto grave e damaru.
- Indiano: sarangi, sarod, rudra veena, kirtan (manjira + tabla) e mridangam. Indígena/andino: quena, siku/antara, flauta de bambu e tambores cerimoniais. Meditação: steel tongue drum, hang drum, caixinha de música, monocórdio e harpa drone.
- Efeitos novos: tigela cantando (friccionada), drilbu, damaru, dungchen e pau de chuva.

## Novidades da versão 1.6.1 (Sons do mundo)

- Nova aba **🌍 Sons do mundo** no Editor: busca gravações reais no **Wikimedia Commons** direto do navegador, sem conta e sem download manual. Há atalhos para tigela tibetana, tingsha, damaru, dungchen, tabla, sitar, harmônio, santoor, sarangi, mridangam, flauta nativa, quena, siku, didgeridoo, handpan, steel tongue drum, sinos de vento, pau de chuva, ocean drum e outros.
- Só aparecem arquivos **CC0** ou de **domínio público**. Ao salvar (＋), o app grava junto o autor, a licença e o link da página do arquivo, e tudo entra em "Licenças do projeto" (aba Exportar). Depois de salvo, o som funciona offline e pode ser arrastado para a linha do tempo.

## Novidades da versão 1.7 (mais rápido)

- O app abre mais rápido: o exportador de vídeo e os processadores de efeitos só carregam quando são usados.
- A música e os sons prontos ficam guardados no aparelho (até 60 trechos / 400 MB, os mais antigos saem sozinhos). Do segundo play em diante, toca na hora (nos testes: de ~49 s para 0,1 s), mesmo depois de fechar o app.
- Na primeira vez, os sons de natureza começam imediatamente e a música entra suavemente assim que fica pronta.
- Ao abrir, o app prepara a música atual em segundo plano, quando o aparelho está ocioso.
- Tudo continua sendo processado no próprio navegador: processar "online" exigiria um servidor pago ou com conta.

## Novidades da versão 1.8 (editor de estúdio e de vídeo)

**Editor de áudio**
- Barra de ferramentas organizada por função: **Reproduzir** (início, tocar, repetir), **Editar** (dividir ✂, duplicar, silenciar, apagar), **Ver** (ímã, zoom, ajustar, automação) e **Projeto** (tom e BPM).
- Cada faixa tem um cabeçalho de mixer: **M** (mudo), **S** (solo), volume, e no painel da faixa: pan, cor e ordem.
- Os blocos mostram a **forma de onda** e o fade. Arraste o meio para mover, as **bordas para aparar** (corte livre) e as **bolinhas do topo para o fade**. O ímã gruda nas bordas, no cursor e nas batidas.
- Toque num bloco para abrir o painel com três abas: **Bloco** (volume em dB, pan, fades, início, duração, repetições), **Efeitos** (equalizador de graves/médios/agudos, abafar, cortar graves, reverb, eco, saturação, largura estéreo, reverso e 14 efeitos prontos como Catedral, Rádio antigo e Debaixo d'água) e **Som** (os ajustes do som em si).
- Arraste na régua para mover o cursor. Atalhos novos: **S** divide, **M** silencia, **Ctrl + roda do mouse** dá zoom.
- **🎬 Usar no vídeo** manda o som do Editor para a aba Vídeo com um toque.

**Editor de vídeo**
- Prévia grande com ▶ próprio e barra de categorias: Modelos, Fundo, Filtros (com miniaturas), Efeitos, Visualizador, Texto, Ajustes e Áudio.
- Lista de **camadas** com mostrar/esconder, ordem e remover. Toque numa camada para ajustar cor, força, reação ao som, posição e tamanho; **arraste na prévia** para posicionar.
- Efeitos novos: vibração, zoom lento, giro suave, ondulação, glitch na batida, pulso de cor, neblina, raios de luz, duotone (duas cores), cores girando e moldura. Ajustes ganharam temperatura e desbotado.
- Aba **Áudio**: escolha entre o som do Mixer ou da linha do tempo do Editor, e ajuste a sensibilidade ao som.

## Versão 1.67 (🎬 muito mais efeitos e recursos no editor de vídeo)
- **54 efeitos de vídeo novos** (agora são 89), em 9 grupos:
  - **Partículas**: pétalas, folhas de outono, bolhas, vaga-lumes, brasas de fogueira, corações, confete, estrelas cadentes, fumaça/incenso, notas musicais e borboletas.
  - **Clima**: relâmpago, nuvens passando, gotas no vidro e ar tremendo (calor).
  - **Luz**: reflexo de lente, holofote, luz de prisma (arco-íris) e sonho (brilho suave Orton).
  - **Cor**: só uma cor (cor seletiva), negativo, câmera térmica, infravermelho, pôster, mapa de 3 cores e troca de canais.
  - **Câmera**: câmera na mão, Ken Burns, zoom ritmado, desfoque de zoom, desfoque de movimento, miniatura (tilt-shift) e foco que respira.
  - **Distorção**: lente (olho de peixe / bolha / beliscar), redemoinho, tela dividida (2, 3, 4 ou 9), túnel infinito e eco de cores. O Espelho ganhou direita→esquerda, baixo→cima e 4 lados.
  - **Estilo**: contorno neon, desenho a lápis, pontilhado (retícula), aquarela e vidro fosco/canelado.
  - **Retrô**: granulado de filme, lomo, console antigo (4 tons), 8-bit e Super 8.
  - **Molduras**: visor de câmera (REC com contador), foto instantânea, tira de filme, moldura neon e janela redonda.
- **⚡ 16 looks prontos**: um toque põe vários efeitos combinando (Sonho lo-fi, Noite estrelada, Chuva melancólica, Templo dourado, Fita VHS, Super 8, Outono, Inverno, Romântico, Fogueira, Festa neon, Cinema épico, Floresta mágica…). "Desfazer" no aviso tira tudo de uma vez.
- **Biblioteca de efeitos nova**: **busca** por nome ou palavra (ex.: "chuva", "zoom", "retrô"), **miniaturas ao vivo** que mostram cada efeito no seu próprio vídeo, **usados há pouco** no topo e escolha de grupo numa lista compacta (sobra mais espaço para os efeitos no celular).
- **◐ Antes/depois**: segure o botão no canto da prévia para ver o vídeo sem nenhum efeito; solte para voltar.
- Nos ajustes de um efeito: **↺ Voltar ao padrão** e **◐ Intensidade** (25/50/75/100% num toque).
- **19 transições novas** entre as mídias do fundo (agora 33), numa grade com ícones: cortinas nas 4 direções, diagonal, abrir do meio, quadrado, losango, coração, estrela, relógio, persiana, listras, quadradinhos, afastar, zoom com desfoque, giro completo, chicote, glitch, flash rosa e queimar.
- **10 animações de entrada/saída novas** para textos, formas e imagens: encolher, elástico, virar (cartão), rodopio, diagonal, piscar (lâmpada), tremendo, desfoque com zoom, subir e descer de fora da tela.
- **7 efeitos novos por elemento**: orbitar, batimento (coração), gelatina, zigue-zague, holograma, muda de cor na batida e aparece na batida.
- **8 modelos de texto novos** (holograma, bate com a música, entrada de cinema, cartão virando, elástico, rodopio, batimento, sobe de fora da tela) e **8 formas novas** (balão de fala, nuvem, gota, raio, mais, flor, sol, folha).
- **6 movimentos de câmera novos** para o fundo: Ken Burns, mergulho, órbita, inclinar, zoom em pulsos e subir com zoom.
- Todos os efeitos novos fecham o loop sem emenda e saem iguais na exportação MP4.

## Versão 1.66 (☁️ áudios do PC tocando no celular)
- A sincronização agora leva áudios, imagens e vídeos importados de **até 100 MB** cada (antes eram 20 MB: arquivos WAV e partes separadas costumavam ficar só no aparelho onde foram importados).
- Ao abrir o app, ele confere todos os projetos uma vez: envia os arquivos que tinham ficado para trás e baixa os que faltam neste aparelho.
- Se um áudio do projeto ainda não chegou, o Editor busca na sua conta na hora de tocar. Se ainda não estiver lá, **toca o resto** e avisa qual áudio falta e o que fazer (antes o projeto inteiro parava com "foi apagado?"). A exportação de vídeo não segue sem ele, para não sair um vídeo sem parte do som.
- O fundo do vídeo não some mais de um projeto só porque a mídia ainda não chegou ao celular.

## Versão 1.65 (🗂 organizar faixas e IA de mixagem à vista)
- No topo do **Editor** (celular e PC) há agora um cartão grande **🎚 Revisar mixagem com IA**, sempre visível quando a linha do tempo tem 2 ou mais blocos.
- A revisão ganhou **🗂 Organizar as faixas**: junta os recortes do mesmo tipo numa faixa com nome e cor (Voz, Melodia, Acordes e fundo, Grave, Batida, Efeitos, Ambiente), na ordem voz → instrumentos → grave → batida → efeitos → ambiente. Recortes do mesmo tipo que tocam ao mesmo tempo vão para "Voz 2", "Melodia 2"… Nada muda de lugar no tempo e o volume de cada bloco é mantido. Faixas com curvas, pan, mudo/solo ou ligadas ao Sons ficam como estão.
- Reconhece **efeitos** também nos seus áudios (whoosh, impacto, subida…): pelo nome ou por serem curtos, com um golpe só e sem melodia.
- Atualização mais fácil: ao abrir o app, se já houver versão nova baixada, ela entra sozinha (antes era preciso tocar em "Atualizar").

## Versão 1.64 (🎚 revisar mixagem com IA)
- No **Editor**, botão **🎚 Mixar** (barra de cima) e **🎚 Revisar mixagem**: a IA ouve todos os blocos da linha do tempo (recortes de instrumentos, frases, cantos, sons) e entende o que é cada um: voz/canto, melodia, acordes/fundo, grave, batida, ambiente, efeito ou música pronta. Dá para corrigir em "O que é cada som".
- Sugere, com explicação simples: **volume** de cada bloco pelo papel dele (voz na frente, fundo atrás, pedaços do mesmo áudio iguais), **encaixe** (tira estalos nos cortes, cruza blocos que se encostam, fecha buracos curtos), **tempo** (blocos com ataques antes/depois da batida, andamento detectado), **tom e afinação** (pedaços fora do tom ou desafinados, corrigidos pelo 🗣 Tom) e **equalização** para carro, TV e celular (corta grave que embola, tira o abafado, dá presença à voz, faz o baixo aparecer em caixinhas pequenas, estéreo seguro para som mono). Mostra também trechos que ficam bem mais altos que o resto.
- Cada sugestão tem ☑ para escolher, **🎧 Antes / 🎧 Depois** para ouvir o bloco, e **Aplicar** muda tudo num passo só (↶ Desfazer volta).
- **Ouvir como**: 🎧 Fone, 🚗 Carro, 📺 TV e 📱 Celular simulam esses aparelhos enquanto toca, para conferir sem sair de casa.
- Tudo roda no aparelho, grátis e sem internet. Com internet, a IA online (opcional) ajuda a reconhecer as faixas pelo nome e dá dicas em linguagem simples.
- O volume final continua sendo ajustado na exportação (−14 LUFS, padrão do YouTube, com limitador), então fica igual em qualquer aparelho.

## Versão 1.63 (🗣️ mudar tom e timbre da voz)
- No **Editor**, todo bloco de **Meu áudio** (gravação, voz separada etc.) ganhou o botão **🗣 Voz** (também no menu do bloco e no topo de Efeitos).
- **Tom**: deixa a voz mais grave ou mais aguda (até 12 semitons) sem mudar a duração. **Timbre**: muda o "corpo" da voz (mais encorpada ↔ mais leve) sem mudar a altura. **Entonação**: deixa a fala mais monótona/calma ou mais expressiva.
- Prontos: um pouco mais grave/aguda, narrador grave, calma (meditação), mais masculina, mais feminina, mais jovem, mais madura, outra pessoa (mesmo tom) e mais expressiva.
- Funciona no aparelho, sem internet e sem IA: a técnica (PSOLA) recoloca cada ciclo da voz no novo tom, mantendo respiração, sotaque e as subidas e descidas da fala, por isso não fica com cara de robô nem de esquilo. Mudanças pequenas (até ±5 semitons) soam mais naturais. Feito para voz de uma pessoa só; em coro ou voz com música junto, separe a voz antes (✂ Separar).

## Versão 1.62 (botão "Inserir imagem" sempre à vista)
- Botão **＋🖼️ Inserir imagem** em destaque acima da prévia do Vídeo (PC e celular): abre direto a escolha de arquivos (PNG, JPG, GIF ou vídeo, vários de uma vez), separado do Fundo.
- Na barra lateral, **🖼️ Inserir imagem** (o Fundo agora usa 🌄 para não confundir).
- Ao inserir, a imagem já fica selecionada com **Tamanho** no topo do painel; Efeitos, Posição, Recorte e Animação ficam nas abas ao lado, só para ela.

## Versão 1.61 (imagens por cima: PNG, JPG, GIF ou vídeo, de bem pequena a tela cheia)
- **Imagens** é separado do Fundo e aceita PNG, JPG, WebP, **GIF animado** e **vídeo** (MP4, WebM, MOV), vários de uma vez. No painel do Fundo há um atalho "Inserir imagens por cima".
- Tamanho de cada imagem de **3% até 800%** (antes ia só até 200%, o que não cobria a tela 16:9). Atalhos: **Pequena, Média, Grande, Caber na tela e Tela cheia**.

## Versão 1.60.1
- **Fundo bem pequeno**: em Editar mídia, o controle **Tamanho (zoom)** agora vai de 5% a 300% (antes o mínimo era 50%). Use "Mover na horizontal/vertical" para posicionar o fundo pequeno.

## Versão 1.60 (várias imagens no vídeo, cada uma com seus efeitos)
- Botão **🏷️ Imagens** na barra de baixo do Vídeo (antes ficava em "Mais"). **＋ Adicionar imagens** aceita várias de uma vez; cada uma entra num lugar diferente, com o nome do arquivo na linha do tempo.
- Cada imagem é independente: arraste na prévia para mover, puxe os cantos para o tamanho, ↻ para girar. No celular, tocar no meio de uma imagem pequena agora move (antes às vezes pegava a alça de tamanho).
- **12 efeitos novos só para a imagem** (também valem para textos e formas), em grupos: Movimento (Zoom lento, Deslizar, Quicar na batida, Glitch), Cor (Preto e branco, Sépia, Cores vivas, Desbotado, Contraste forte, Negativo) e Luz (Luz pulsando, Tremeluzir). Dá para juntar vários.
- Conserto: desde a v1.54, um elemento novo podia entrar **atrás do fundo** (invisível) em projetos sem outros elementos. Agora o fundo volta para trás de tudo, a não ser que você o tenha movido de propósito.
- A ferramenta "Mídia" passou a se chamar **Fundo**.

## Versão 1.59 (criar sons e instrumentos novos por texto)
- No **Editor › 🤖 Assistente**, o novo quadro **✨ Criar um som novo**: escreva o timbre que imagina (ex.: "um pad etéreo com brilho de vidro", "um sino tibetano grave") e toque em **✨ Criar som**. Há exemplos prontos para tocar.
- O app cria **3 versões** do som do zero, com a síntese que ele já tem (sem gravações novas e sem serviço pago). Com internet, o assistente (Workers Groq) escolhe os parâmetros; sem internet, um montador por palavras faz isso no aparelho. O volume de cada versão é acertado sozinho para ficar no nível dos outros instrumentos.
- Cada versão: **▶** ouvir (no tom e BPM do projeto), **🎲** outra frase, **＋** pôr na linha do tempo (o som é salvo sozinho), **💾 Salvar** em Meus sons e **🎛 Ajustar**.
- **🎛 Ajustar** usa palavras simples: Brilho, Começo (ataque), Some em (duração), Sustentação, Metal (sinos), Vibrato, Pulsar, Largura, Calor, Sujeira, Fita antiga, Oitava e Volume, além do nome e do uso (melodia, fundo, sino, dedilhado, grave, drone). Ao salvar, os blocos que já usam o som tocam a versão nova.
- Os sons salvos aparecem em **✨ Meus sons**: no fim do quadro, em **Instrumentos › Por instrumento** (com variações prontas) e no **Estúdio** (para escrever notas no piano roll). Apagar tem **Desfazer**.
- Cada bloco guarda a receita do som dentro dele, então o projeto toca igual em outro aparelho, mesmo que o som não esteja salvo lá.
## Versão 1.58 (separar partes de um áudio: voz, bateria, baixo, outros)

- No Editor, toque num bloco de áudio seu (gravado ou importado) e em **✂ Separar** (ou botão direito → "Separar partes"). Também dá pelo ✂️ em "Seus áudios".
- Escolha as partes: **Voz**, **Bateria**, **Baixo** e **Outros instrumentos**. "Uma faixa para cada parte" cria uma faixa nova por parte, no mesmo ponto e corte do bloco (agrupadas), e silencia o original. "Juntar numa faixa só" soma as partes marcadas: desmarque Voz para ter o instrumental ("sem voz").
- A IA é o HT-Demucs (Meta, licença MIT) rodando no próprio aparelho (placa de vídeo quando o navegador tem WebGPU; senão o processador). Grátis e sem conta. Na 1ª vez baixa ~180 MB; depois funciona sem internet. "🗑 Apagar a IA" libera o espaço.
- Leva alguns minutos (no celular, mais). Pode fechar a janela: o andamento aparece num aviso no canto, e tocar nele reabre.
- As partes são salvas em WAV 16 bits 44,1 kHz, alinhadas amostra por amostra com o original, e herdam a licença dele. Áudios de até 10 minutos.
- Teste: `tests/t76-separar.mjs` (com um modelo falso de mesmo formato, `fake.onnx`).

## Versão 1.57 (mover blocos segundo a segundo no Editor)
- Novo botão **⏱ Passo** na barra do Editor (ao lado do Ímã): escolha de quanto em quanto o bloco anda ao arrastar e aparar: **Auto** (batidas, como antes, só que mais fino com zoom), **Compasso**, **Batida**, **1 segundo**, **½ segundo**, **0,1 segundo** ou **Livre** (centésimos).
- Com o bloco selecionado, a barra mostra o **começo exato** (ex.: 0:11.0) com os botões **‹ ›** para recuar ou avançar um passo por toque (no Auto, 1 s).
- No PC, as setas **← →** movem o bloco selecionado (ou os marcados) pelo passo; **Shift + seta** anda 0,1 s.
- A régua ganhou marquinhas de segundo (e de décimo de segundo com bastante zoom), e com passo em segundos as faixas mostram linhas de segundo.
- Em "Mover juntos" (vários blocos) há também os botões de 0,1 s.
- Com passos finos, o ímã gruda mais de leve nas bordas dos outros blocos, para não pular a posição que você quer.

## Versão 1.56 (grupos de blocos e faixas com alça, cor e menu no Editor)
- **Agrupar:** marque 2 ou mais blocos e toque em **▣ Agrupar** (no PC: **Ctrl+G**). Eles viram um conjunto com borda tracejada e o sinal ▣. Tocar ou clicar em qualquer bloco do grupo marca o conjunto inteiro; arrastar move todos juntos; **Duplicar** copia o conjunto (a cópia vira um grupo novo); **Apagar** apaga o conjunto. Para mexer em um bloco só, toque nele de novo depois que o grupo estiver marcado. **⊟ Separar** (Ctrl+Shift+G) desfaz o grupo.
- **Blocos transparentes:** os blocos agora têm um tom transparente, então dá para ver quando um bloco fica por cima de outro.
- **Faixas (coluna da esquerda):**
  - **⠿ alça:** segure e arraste para subir ou descer a faixa.
  - **Bolinha de cor:** toque para escolher a cor da faixa (16 cores ou "Outra cor"). Os blocos da faixa passam a usar essa cor; "↺ Automática" volta ao normal.
  - **Opções:** botão direito no nome da faixa (no celular, toque e segure o nome; no PC também há o botão ⋯): renomear, mudar a cor, marcar todos os blocos, subir, descer, nova faixa abaixo, duplicar faixa, silenciar, solo e **excluir faixa**.
- **Botão direito num bloco (PC):** efeitos, ouvir, dividir, duplicar, tirar do grupo, silenciar e apagar. Com vários marcados: agrupar, desagrupar, duplicar, faixa, lado, volume, silenciar e apagar.
- Tudo pode ser desfeito com ↶.

## Versão 1.55 (cursor do vídeo como no Editor e efeitos mais rápidos)
- **Cursor (linha rosa)** do Vídeo funciona como no Editor: toque ou arraste na régua de tempo (agora com uma alça rosa); no PC também dá para arrastar num espaço vazio de uma faixa. Se estava tocando, continua tocando do ponto novo.
- **▶ toca a partir do cursor** e **⏸ deixa o cursor onde parou** (antes sempre recomeçava do 0:00).
- **Arraste um efeito** do painel Efeitos até a linha do tempo (no celular: segure e arraste). Ele entra no momento onde você soltou, por 5 s, e na altura da lista onde soltou (frente/trás). Depois é só puxar as pontas.
- Em Efeitos, escolha **"Ao tocar, o efeito novo vale: No vídeo todo / Do cursor (5 s)"**.

## Versão 1.54 (fundo como camada e todos os efeitos à vista)
- O **Fundo** agora entra na lista de frente/trás como qualquer camada: segure (celular) ou arraste (PC) a linha do Fundo para cima ou para baixo, ou use **⇅ Fundo como camada** no painel do fundo (Frente de tudo, Subir, Descer, Atrás de tudo).
- **Visibilidade do fundo** (0–100%) e **Mostrar o fundo** (👁). Com o fundo na frente, o que fica atrás dele só aparece se você baixar a visibilidade ou diminuir o fundo em Editar mídia.
- Para efeitos, o botão **🖼️ Só no fundo** põe o efeito logo acima do fundo, onde quer que ele esteja.
- **Efeitos → Todos**: todos os 36 efeitos aparecem de uma vez, separados por grupo (Caleidoscópio, Espelho, Duas cores, Neve, Aurora…). Antes eles ficavam escondidos atrás das abas de grupo.

## Versão 1.53 (vídeo: o que fica na frente e atrás)
- Na **linha do tempo do Vídeo**, elementos (textos, formas, imagens, visualizadores) e **efeitos** ficam numa lista só, **da frente para trás**: o que está mais acima aparece na frente. O **Fundo** fica sempre embaixo.
- Um **efeito ✨ muda só o que está abaixo dele**. Ex.: ponha o "Preto e branco" abaixo do texto e o texto continua colorido; ponha acima e tudo fica P&B. Efeitos aparecem com a borda tracejada.
- Para mudar a ordem: no PC, **arraste o nome** da linha para cima ou para baixo (ou Ctrl+↑ / Ctrl+↓; com Shift vai até o fim). No celular, **segure o ícone** da linha e arraste.
- **Toque** num efeito ou elemento (na linha do tempo, na prévia ou na lista) para abrir os detalhes dele. A nova aba **⇅ Ordem** mostra tudo numerado (1 = frente), diz quais efeitos atingem o item e tem os botões Frente de tudo, Subir, Descer e Atrás de tudo (para efeitos: **Só no fundo**).
- Projetos antigos continuam iguais: os efeitos começam na frente de tudo, como antes.

## Versão 1.52 (partes da música no Estúdio)
- No topo do **Estúdio** aparecem as **partes da música** (Parte A, Intro, Refrão, Ponte…). Toque numa parte para abri-la; toque de novo na parte aberta para mudar o nome, mudar a ordem ou apagar.
- **＋ Variação** cria outra parte a partir da que está aberta, com os mesmos instrumentos e o mesmo som: **Cópia igual**, **Outra melodia** (mantém acordes, grave e batida), **Mais calma** (sem batida, boa para Intro/Final), **Só a base** (sem melodia, boa para Ponte), **Mais cheia** (boa para o Refrão) ou **Vazia**. Depois as notas e os sons de cada parte mudam só nela.
- Velocidade, tom, escala, balanço e afinação valem para **todas as partes** (são a mesma música). O tamanho e o ambiente podem ser diferentes em cada parte.
- Botão **🎚 Som** em cada instrumento: **brilho** (escuro a vivo), **vintage** (lo-fi), **eco** próprio e **altura** (uma oitava acima ou abaixo). Com várias partes, **⧉ Usar este som nas outras partes** copia o instrumento e o som sem mexer nas notas.
- Em **Usar na linha do tempo**, escolha **🎼 A música toda**: as partes entram no Editor uma depois da outra, na ordem, cada instrumento na sua faixa; dá para escolher quantas vezes cada parte toca e repetir a música toda até 4 vezes. Ou envie só a parte aberta.
- Os blocos do Editor levam o nome da parte (ex.: "Piano · Refrão"); ao editar as notas de um bloco pelo Editor, o som (brilho, vintage, eco) também aparece e volta para o bloco.
## Versão 1.51 (Compor em volta da sua faixa)

- No **✨ Compor com IA**, a opção **🎯 Compor em volta** agora mantém as faixas que você já tem no Editor (notas, volume e efeitos ficam como estão) e a IA cria o resto em volta delas, no mesmo tom e andamento do projeto:
  - **⭐ A minha é a principal**: a IA cria só o acompanhamento (fundo, sons da natureza, toques e ritmo), mais baixo que a sua faixa e sem outra melodia competindo.
  - **🎻 A minha é uma parte**: a IA cria a música completa, com melodia própria, e a sua faixa entra como mais um elemento, no mesmo volume.
- "Compor de novo" troca só o que a IA criou; suas faixas continuam. Também dá para escolher "🆕 Composição nova com um instrumento" (o modo anterior).

## Versão 1.49 (Compor com IA: variar, combinar ou criar do zero)

- No **✨ Compor com IA** do Editor, a primeira pergunta agora é **"O que você quer fazer?"**:
  - **🔁 Variar o som atual**: usa os mesmos instrumentos e sons que já estão na linha do tempo. "🎲 Só trocar notas e variações" mantém blocos, volumes, cortes e efeitos, e dá notas novas a cada instrumento e uma variação nova a cada som (notas editadas à mão ficam como estão). "🧩 Refazer o arranjo" recompõe a linha do tempo inteira com os mesmos instrumentos, sons e tom.
  - **🎯 Combinar com um instrumento**: escolha um instrumento da lista (os dos blocos marcados na linha do tempo aparecem primeiro e já vêm escolhidos). Ele vira a voz principal em todas as seções e o resto, montado pelo questionário ou pelo texto, é escolhido para combinar com ele. Também dá para escolher uma batida.
  - **✨ Criar do zero**: como antes, pelo questionário ou pelo texto livre.
- Tudo pode ser desfeito com ↶ Desfazer.

## Versão 1.47 (vários blocos de uma vez no Editor)
- Agora dá para **marcar vários blocos** da linha do tempo e mexer em todos juntos.
- **No celular:** toque num bloco e depois em **☑ Vários** (ou em "☑ Selecionar vários" quando nada está marcado). A partir daí, cada toque marca ou desmarca um bloco, e tocar no **nome de uma faixa** marca todos os blocos dela. Para mover o grupo, **toque e segure** um bloco marcado e arraste. Toque em **✓ Pronto** para sair.
- **No computador:** **Ctrl** ou **Shift + clique** marca blocos; **arrastar no espaço vazio** da linha do tempo desenha um retângulo que marca tudo o que ele toca; Ctrl/Shift + clique no nome da faixa marca a faixa inteira; **Ctrl+A** marca tudo. Arraste qualquer bloco marcado para mover o grupo; as setas ← → movem pelo passo escolhido (Shift: 0,1 s) e ↑ ↓ trocam de faixa. Delete apaga, Ctrl+D duplica, M silencia, Esc sai.
- Barra de ações com os blocos marcados: **Faixa** (mudar de faixa/canal, inclusive para uma faixa nova), **Lado** (esquerda, centro, direita, ou "espalhar pelos lados"), **Volume** (mais alto/mais baixo, todos iguais, entrada e saída suaves), **Mover** (por compasso, por segundo, para outra faixa, para o cursor ou para o início), **Efeitos** (o mesmo efeito em todos, ou tirar), **Duplicar**, **Silenciar** e **Apagar**. Tudo pode ser desfeito com ↶.
- No computador, o painel da direita mostra todos esses ajustes juntos enquanto há blocos marcados.

## Versão 1.46.1 (vídeos de 1 hora sem erro)
- Corrigido: exportar um vídeo ou uma música de **1 hora** a partir da linha do tempo dava erro na etapa **"Masterizando"**. A masterização fazia várias cópias do som inteiro (num vídeo de 1 hora, uns 5 GB de memória), o que estourava a memória do celular e às vezes também a do computador. Agora ela trabalha direto no som, sem cópias: nos testes o pico caiu de 5 GB para 1,8 GB, e o resultado é o mesmo (a diferença fica abaixo de −85 dB, inaudível).
- A mixagem da linha do tempo também não cria mais uma cópia por faixa quando a faixa tem pan.
- O WAV longo é montado em pedaços de 30 s, sem precisar de um bloco único de 1 GB na memória.
- Antes de começar, o app confere se há espaço livre para o arquivo temporário. Se faltar, avisa logo no começo (em vez de errar no fim) e sugere "Leve" ou uma duração menor.

## Versão 1.46 (som do projeto como uma faixa só no Vídeo)
- Na linha do tempo do **Vídeo**, todo o som que você criou (Sons, Música e o que montou no Editor) aparece como **uma faixa só**, "🎵 Som do projeto", com miniaturas dos blocos de cada faixa dentro dela.
- Tocar nela mostra o resumo (quais faixas tem, de quando a quando) e o botão **🎚️ Editar os sons no Editor**; tocar numa faixa da lista abre o Editor já nela. No celular, a barra de baixo tem "Editar sons".
- Para mudar sons, volumes ou a ordem, use o Editor: o Vídeo só mostra o resultado.
- Outros projetos juntados com **📁 ＋ Projeto** continuam numa linha própria, que dá para arrastar no Vídeo.

## Versão 1.45 (exportação menor e mais rápida)
- **Vídeo MP4 com "Tamanho do arquivo"**: **Equilibrada** (padrão, metade da taxa de antes), **Leve** (cerca de 1/4) ou **Máxima** (a taxa recomendada pelo YouTube, igual às versões anteriores). Cada opção mostra quanto o arquivo vai ter, no máximo. Exemplo em 1080p 30 fps: 1 hora saía com ~4,4 GB; agora ~2,2 GB na Equilibrada e ~1,3 GB na Leve. Em cenas calmas o codificador gasta ainda menos. O YouTube recomprime todo vídeo enviado, então nas cenas de loop a diferença não aparece; arquivo menor também sobe muito mais rápido.
- O que mais aumentava o arquivo era o **granulado** (um ruído novo a cada quadro). Se quiser o menor arquivo possível, baixe o granulado em Vídeo › Ajustes.
- **Vídeo não enche mais a memória do celular**: sem "Salvar direto no disco", o vídeo vai sendo gravado num arquivo temporário do próprio app e só no fim vira o download. Antes, um vídeo de 1 hora ficava inteiro na memória do celular, o que deixava tudo lento ou travava. Os temporários antigos são apagados sozinhos.
- Fundo em vídeo: o próximo quadro já é preparado enquanto o atual é desenhado.
- **Música em M4A** (AAC 256 kbps): cerca de **10× menor que o WAV** (1 hora: ~110 MB em vez de ~1 GB) e com qualidade de streaming. Fica sendo o formato padrão; **WAV 24 e 16 bits** continuam em "Formato" para quem for editar em outro programa. No navegador sem AAC (ex.: Linux), sai em Opus (.ogg).
- Ao terminar, a mensagem mostra **quanto tempo levou e o tamanho do arquivo**.

## Versão 1.44 (Vídeo no celular como app de edição)
- **Tela de Vídeo redesenhada para o celular (e tablet)**: a prévia fica em cima, a **linha do tempo grande** no meio e as ferramentas numa **barra fixa embaixo**, sem nada para rolar de lado.
- **Barra de ferramentas**: Mídia, Texto, Efeitos, Filtros, Áudio e **Mais** (todas as 13 ferramentas em grade). Tocar numa ferramenta abre um **painel que sobe de baixo**; tocar de novo (ou ✕) fecha. O botão ⌃ aumenta o painel e ⌄ volta a mostrar a linha do tempo.
- **Item escolhido**: tocar num bloco da linha do tempo (ou na prévia) abre os ajustes dele no painel, com **abas lado a lado** (Texto, Estilo, Efeitos, Animação, Posição…). A barra de baixo vira as ações do item: Voltar, Ajustar/Ocultar, Duplicar, Dividir, ◆ Marcar e Excluir. "Ocultar" fecha o painel e mantém o item escolhido, para mexer com a linha do tempo inteira à vista.
- **Linha do tempo mais legível**: faixas mais altas para o dedo, ícone de cada faixa à esquerda e o nome dentro do bloco (com zoom, o nome acompanha a rolagem). A faixa do item escolhido aparece sozinha na tela.
- **Zoom**: pinça com dois dedos ou os botões − / ＋, com o nível (ex.: 2.6×); tocar no nível volta a ver o vídeo inteiro. O zoom pelos botões mantém o cursor no meio, e tocando com zoom a linha do tempo acompanha o vídeo.
- Mesmos gestos do Editor: **toque e segure** para mover um bloco; deslizar rola. Tocar numa parte vazia de uma faixa leva o cursor para lá.
- No PC (tela larga) o editor continua com a barra lateral, biblioteca, prévia e painel lado a lado.

## Versão 1.43 (um projeto só: Sons, Música, Editor e Vídeo ligados)

- **Tudo é do mesmo projeto.** No topo de Sons, Música, Editor e Exportar aparece a faixa do **projeto aberto** (📁 nome, "tudo ligado") com um resumo de cada parte: quantos sons, qual música, quantos blocos no Editor e de onde vem o som do vídeo. Toque no nome para trocar de projeto; **＋ Novo** começa outro (o atual fica salvo). Projeto novo começa vazio em todas as telas.
- **Sons e Música ⇄ Editor**: cada som ligado na aba Sons e a música da aba Música já são **faixas 🔗 no Editor**. Ligou um som, ele aparece no Editor; mudou o volume ou os ajustes, muda lá também. O caminho contrário também vale: mudar o volume, os ajustes ou o estilo de um bloco 🔗 no Editor muda em Sons/Música, e **apagar** o bloco desliga o som (↶ desfaz). Posição, duração, cortes e efeitos do bloco continuam sendo só do Editor.
- O cartão "Continuar no Editor" virou **🔗 Ligado ao Editor e ao Vídeo · Ver no Editor**, porque não precisa mais levar nada.
- **Som do vídeo automático**: enquanto o Editor só tem os sons e a música ligados, o vídeo usa o **loop perfeito** (com variações da música na exportação). Quando você coloca algo a mais no Editor (instrumentos, efeitos, seus áudios ou outros projetos), o vídeo passa a usar a **linha do tempo do projeto**. Dá para escolher na mão em Vídeo › Áudio ou em Exportar.
- **Vídeo com várias faixas e vários projetos**: a linha do tempo do vídeo mostra, abaixo dos textos e efeitos, as **faixas de som do projeto** (as mesmas do Editor). O botão **📁 ＋ Projeto** junta **outro projeto seu**: o som inteiro dele (a linha do tempo, ou os Sons + Música em loop) entra como um bloco na faixa **📁 Projetos**, depois do último ou no cursor. Junte quantos quiser para montar um vídeo com várias faixas; se você mudar um desses projetos depois, o bloco acompanha. Os projetos também estão no Editor, na nova aba **📁 Projetos** do painel de sons.
- Toque num bloco de som no vídeo para ajustar volume, entrada/saída suave, início, duração, faixa, ou abrir no Editor. No celular: **toque e segure** para mover os blocos (deslizar rola a linha do tempo) e **pinça** para zoom, como no Editor.
- **Projetos antigos não mudam sozinhos.** Os que já tinham algo no Editor abrem como estavam, com o aviso **🔗 Ligar tudo**: os blocos que você já tinha levado para o Editor são reaproveitados (nada é duplicado nem apagado). Projetos com o Editor vazio já abrem ligados.
- Corrigido: no celular, tocar num bloco do Editor não faz mais a página pular para o topo.

## Versão 1.42.1 (painel de sons do Editor sem cortes)

- O painel **Sons** do Editor não corta mais as opções. No PC, o painel inteiro (busca, categorias, tipos de instrumento e lista de sons) rola junto, então dá para chegar até o último som de qualquer categoria. No celular, a lista cresce com a página, sem um quadro de altura fixa dentro da tela.
- Nomes de tipos de instrumento mais longos (ex.: "Trap e R&B: graves (808)") aparecem inteiros no celular.

## Versão 1.42 (Editor no celular como aplicativo + editar notas de um bloco)

- **Rolar não arrasta mais**: no celular, deslizar o dedo por cima dos blocos rola a linha do tempo (para os lados e para cima/baixo). Para **mover** um bloco, **toque e segure** um instante: ele "levanta" (vibra de leve) e aí é só arrastar para outro lugar ou outra faixa. Toque curto só seleciona.
- No bloco selecionado aparecem **alças maiores**: puxe as bordas para aparar/repetir e as bolinhas para o fade. Bloco não selecionado não tem alças, então não dá para aparar sem querer.
- **Zoom**: pinça com dois dedos na linha do tempo, ou os botões grandes **− Afastar / ＋ Aproximar / ⤢ Tudo** na barra do Editor. No PC continua a barra deslizante e Ctrl + roda.
- **Barra do bloco embaixo**: ao selecionar um bloco no celular, as ações ficam numa barra fixa acima das abas, com botões grandes: 🎹 Notas, 🎛 Efeitos, 🎧 Ouvir, ⧉ Duplicar, 🔇 Silenciar, 🗑 Apagar e ✕ Fechar.
- **🎹 Editar notas de um bloco**: em qualquer bloco de instrumento (pela barra do bloco, pela aba "Som" do bloco ou pelo cartão da faixa selecionada), o botão abre o **Estúdio** só com aquele bloco, já com o piano roll e o 🤖 Assistente de notas (criar ou revisar notas, IA online opcional). Os outros instrumentos que tocam no mesmo trecho (mesmo andamento) aparecem junto, para a IA combinar as notas e para você ouvir tudo. Toque **✓ Concluir** e as notas voltam para os blocos; **↶ Desfazer** no Editor volta como estava. Os padrões do Estúdio não são alterados. Para blocos de bateria, o botão é **🥁 Batidas**.

## Versão 1.41 (começar um projeto novo ao levar para o Editor)

- Ao mandar algo para o Editor (**➜ Enviar para a linha do tempo** no Estúdio, ou **✏️ Continuar no Editor** nas abas Sons e Música) quando o projeto aberto **já tem blocos**, o app pergunta:
  - **➕ Adicionar a este projeto**: como antes, entra junto com o que já existe.
  - **✨ Começar um projeto novo**: o projeto atual é salvo do jeito que está (em 📁 Meus projetos, e sincronizado se o Google estiver ligado) e abre um projeto novo só com o que você mandou. Sons, música e Estúdio continuam como estavam; a linha do tempo e o vídeo começam vazios.
- Se o Editor estiver vazio, não pergunta nada.
- O aviso que aparece embaixo tem **Desfazer**: volta ao projeto anterior e apaga o novo.
- No Editor, ao lado de "Compor com IA", há o botão **＋ Novo projeto** para começar do zero (o atual fica salvo). Renomeie quando quiser em 📁 Meus projetos.

## Versão 1.40 (assistente de notas no Estúdio)

- No **Estúdio**, ao abrir as notas de um instrumento (🎹 Editar notas), aparece o cartão **🤖 Assistente de notas**.
- **✨ Criar notas**: escolha o **tema/ritmo** (os mesmos estilos do Assistente de criação: lo-fi, jazz, bossa, trap, reggae, samba, forró, louvor, rock, clássico, house…), o que o instrumento faz (melodia, acordes, grave, dedilhado, enfeites ou nota de fundo; "Automático" decide pelo instrumento) e a quantidade de notas. As notas seguem o tom do padrão, os **acordes tirados dos outros instrumentos** e, no grave, o **bumbo da bateria**. Dá para substituir tudo ou preencher só as partes vazias.
- **IA online (opcional)**: com internet, usa os assistentes Groq da Gênesis; o resultado passa por uma revisão automática para ficar no tom. Sem internet (ou se a IA não responder), as notas são criadas no aparelho com teoria musical.
- **🎯 Revisar as minhas**: ajusta o que você já criou sem apagar nada. "Só o ritmo" encaixa o início e a duração das notas no balanço do tema e nos toques da bateria; "Ritmo + notas fora do tom" também troca notas que destoam pela vizinha que combina. Intensidade **Leve** (só o que está fora do lugar) ou **Firme** (puxa tudo para o groove). Pode revisar só as notas marcadas.
- Tudo tem **↶ Desfazer** (e o desfazer geral do Estúdio também funciona).

## Versão 1.39.1 (levar Sons e Música para o Editor)

- Novo cartão **"✏️ Continuar no Editor"** no topo da aba Sons e logo abaixo de "Música ligada" na aba Música. Ele leva o que está tocando para a linha do tempo: cada som ligado vira uma faixa própria (com volume e ajustes) e a música vira outra faixa (com o estilo, instrumentos e ajustes), com cerca de 2 minutos para esticar, cortar e misturar.
- Se o Editor já tiver blocos, nada é apagado: o novo material entra depois do que já existe. "Desfazer" volta atrás.
- Na aba Sons também há "Levar só os sons (sem a música)".

## Versão 1.84 (🐇 vídeos no formato do canal The Rabbit Hole Radio)
- Novo cartão **🐇 Canal · The Rabbit Hole Radio** na aba **Exportar** (acima do Kit de publicação, que continua igual), seguindo o guia de identidade do canal:
  1. **Categoria do áudio** (Sono profundo, Meditação, Mantras, Relaxamento, Lo-fi, Estudo, Paisagens sonoras, Sonhos e fantasia) com o modo da cena, as famílias de cor do manual e o título de exemplo.
  2. **Capítulo e título**: número do capítulo (o próximo projeto já sugere o número seguinte), "Echoes of …" + função + frequência, título em português só para a descrição, avisos (inglês, até 6 palavras, nada genérico, até 100 caracteres) e **→ Usar no Kit de publicação**.
  3. **Prompt da pintura** montado na ordem do guia (STYLE + WORLD + MODO + LIGHT + RABBIT + END), com campos para o lugar, os detalhes (maximalista) ou cor dominante/horizonte/marco (minimalista), a luz, a posição e a vista do coelho; mostra o que ainda está entre [colchetes]. Botões para copiar o prompt e o prompt negativo. O app não envia o prompt para lugar nenhum.
  4. **Conto do narrador**: o prompt do narrador do guia (para copiar) e **✍️ Escrever o conto com o assistente** (o mesmo assistente já aprovado do app). Avisos se o conto sair do tamanho (60–120 palavras), usar "I/você" ou nomear o coelho.
  5. **Descrição bilíngue** no modelo do guia (capítulo, conto EN · · · PT, categoria/frequência/duração nas duas línguas, fones, capítulo anterior/próximo, hashtags com #therabbitholeradio). A duração vem da exportação.
  6. **Capa 1280×720**: a própria pintura do vídeo (escolha o momento), título em IM Fell English itálico (56–68 px) e linha de função em Karla 24 px na cor Nanquim/Sépia (ou Papel sobre fundo escuro), margem de 64 px, etiqueta Papel 94% no modo maximalista, nada no canto inferior direito. Guias na tela (não vão no arquivo).
  7. **Checklist antes de postar** (os 7 itens do guia, salvos no projeto) e uma **conferência automática** do vídeo (formato, resolução, visualizadores, efeitos de glitch/neon/flash, câmera mexendo, textos, vermelho fora do moletom).
- Na aba **Vídeo**, nova ferramenta **🐇 Canal** (em Adicionar):
  - **Abertura** opcional: o título do capítulo no alto à esquerda, em IM Fell English itálico, Nanquim #4A3C31 ou Papel #F3EBDD, com fade de entrada e saída (4 a 10 s).
  - **Final**: fade lento para a cor Papel #F3EBDD, outra cor, ou ficar na própria cena (só o som some, pela saída suave de Exportar).
  - A abertura e o final **só aparecem no começo e no fim do arquivo exportado**, não a cada repetição do loop (antes, um texto no começo do loop voltava a cada repetição). Os blocos repetidos continuam sendo copiados sem redesenhar; só os segundos da abertura e do final são desenhados à parte. Vale para a exportação direta, a exportação em pedaços (que continua depois de recarregar) e a imagem em loop.
  - **Movimento sutil em loop**, cada um separado e com padrão calmo, sem reagir à música: névoa, nuvens lentas, água tremulando, neve, chuva, **lanternas e chamas piscando** (novo), estrelas cintilando, fumaça, poeira, ar tremendo, luz respirando, **papel de aquarela** (novo) e zoom bem lento vai e volta. Toque de novo para tirar; "Ajustar" abre os controles.
  - Botão para usar o formato do canal (16:9 em 1080p) e a mesma conferência pelo guia.
- Efeitos novos também na biblioteca geral de Efeitos: **Lanternas e chamas piscando** (Luz) e **Papel de aquarela** (Estilo).
- Fontes **IM Fell English** (itálico), **Karla** e **EB Garamond** incluídas no app (sem CDN, funcionam offline) e na lista de fontes dos textos. As 8 fontes antigas continuam.
- Código: `js/canal.js` (dados do guia, prompts, título, descrição, capa, abertura/final, conferência), `js/video/vfx-canal.js`, `canalCard`/`canalPanel` em `js/app.js`, `opts.bookends` em `js/video/export.js` e `js/video/export-job.js`, fontes em `fonts/`. Testes `tests/t93-canal-export.mjs` (abertura só no começo e final só no fim, direto/pedaços/imagem em loop) e `tests/t93-canal-ui.mjs` (W=390 e 1280).

## Versão 1.83 (🔁 a revisão da mixagem não repete o que já foi feito)
- Antes, cada **Revisar de novo** podia trazer de volta as mesmas sugestões: o volume era recalculado em relação aos outros blocos (que também tinham mudado), o pedido escrito com as suas palavras somava −3/+3 dB toda vez, e o que você deixava desmarcado voltava sempre. Os ajustes **eram** aplicados, mas a lista parecia não mudar.
- Agora o projeto guarda o que você **aplicou** ou **deixou desmarcado** em cada bloco. Enquanto você não mexer naquele bloco, essas sugestões não voltam; a revisão mostra só o que é novo e avisa quantas ficaram de fora ("✓ 3 sugestões que você já aplicou… não aparecem de novo"). **Ver todas de novo** mostra tudo outra vez. Se você mover, cortar ou mudar um bloco, ele é revisto do zero.
- Código: `seenKeys`/`seenKey`/`remember` em `js/audio/mixcheck.js` (memória em `tl.mixDone`, presa ao estado de cada bloco), `review(..., { showAll })`. Teste `tests/mix/t82-rev.mjs` (revisões seguidas: 20 → 3 → 1 → 0; bloco mexido volta a ser revisto).

## Versão 1.8.1 (celular)
- Nada mais vaza para o lado no celular (testado de 320 a 430 px de largura): o aviso "gerando…" não empurra mais a tela, e listas de modelos, presets, fundos, categorias de vídeo e ferramentas do Editor viram grade em vez de rolar para o lado. Só a linha do tempo rola para o lado, como em qualquer editor.

## Versão 1.9 (sons e zoom)
- 60 sons naturais novos gerados por código (js/audio/nature2.js): chuvas leves e espaçadas, vento suave nas folhas, fontes, sinos dos ventos suaves, variações de fogo e água, pássaros solo sem ambiente de fundo, várias rãs, sapos, grilos e insetos, e frequências (Hz livre de 20 a 1500 Hz, Schumann, tigela, pulsos).
- Sons organizados em grupos (Chuva, Água, Vento, Fogo, Pássaros, Sapos e rãs, Insetos, Sinos, Frequências…) no Mixer e no Editor.
- Instrumentos por tipo (js/audio/inst-types.js): flautas, ocarina, acordeon e foles, sax, metais, baixo, harpa, piano, violão, cordas, sinos, drones, mundo e vozes, cada um com várias variações. Novos sintetizados: acordeon, bandoneon, melódica, ocarina, flauta doce e sax soprano.
- Zoom da linha do tempo: barra com − / controle deslizante / ＋ / "Tudo"; pinça com dois dedos no celular; Ctrl + roda (ou roda sobre a régua) no PC; teclas + e −.
- "Sons do mundo" ganhou o grupo "Natureza (gravações reais)" para buscar gravações CC0 no Wikimedia Commons.

## Versão 1.10 (editor mais prático)
- A barra de baixo segue a tela: no Editor (e no Vídeo quando o som vem do Editor) ela toca e mostra o tempo da linha do tempo; nas abas Sons/Música continua tocando a mistura.
- Painel de edição colado na linha do tempo: tocar, início, repetir, desfazer/refazer, dividir, ímã, curvas e zoom, sem precisar rolar a tela.
- Ao tocar num som da linha do tempo aparece logo acima das faixas a barra do bloco (Efeitos, Ouvir, Duplicar, Silenciar, Apagar, Fechar) e um botão 🎛 no próprio bloco.
- Janela de efeitos do som com "Só neste bloco" ou "Em todas as cópias" (blocos do mesmo som); no celular abre como painel de baixo.
- Tom/BPM e "Usar no vídeo" ficam numa barra logo abaixo da linha do tempo.

## Versão 1.11 (compor com IA)
- Botão "✨ Compor com IA" no Editor: você descreve a composição (duração, clima, sons, instrumentos, Hz, efeitos) e o app monta a linha do tempo inteira.
- js/composer.js: lê o pedido em português (duração, objetivo, Hz, afinação 432, natureza, instrumentos, reverb/eco, "distante"), opcionalmente pede à IA (Workers Groq) para escolher do catálogo, e monta o arranjo de forma determinística: seções de 3–4 min com variação nova, drone na tônica/quinta da faixa de Hz pedida, camadas de Hz revezando, natureza contínua + camadas que entram e saem, melodias que revezam instrumentos e registros, segunda voz, tigelas, textura e toques de transição, tudo no mesmo tom e afinação, com crossfades exatos.
- Depois de gerar, mede o áudio real: cada bloco vai ao volume do seu papel (dB RMS), nenhum bloco passa de ~-6 dBFS e as seções são niveladas entre si (volume uniforme).
- Sem internet (ou se a IA falhar) monta só pela leitura do texto. Tudo continua sendo gerado por código no aparelho.
- Zoom mínimo menor (peças longas cabem na tela com "Tudo"); a prévia do vídeo analisa só os primeiros 10 min.

## Versão 1.12 (vários projetos)
- Botão "📁 nome do projeto" no topo abre "Meus projetos": novo projeto, salvar como (cópia com outro nome), abrir, renomear, duplicar, baixar como arquivo (.brisa.json), abrir arquivo e apagar.
- O projeto aberto é salvo sozinho a cada mudança (IndexedDB, chaves kv 'proj:<id>', índice em 'projIndex', aberto em 'curProj'). Trocar de projeto guarda o atual do jeito que está.
- O backup completo (aba Exportar) agora leva todos os projetos.
- Uma composição feita com "Compor com IA" dá o seu título a um projeto que ainda se chama "Novo projeto"/"Meu projeto".

## Versão 1.13 (mais leve e sons reais)
- Tocar a linha do tempo não espera mais gerar tudo: começa quando os blocos dos primeiros segundos ficam prontos e gera o resto enquanto toca, na ordem em que vai entrar (blocos que ficarem prontos atrasados entram com fade).
- Geração em paralelo: sons de natureza nos workers ao mesmo tempo que os instrumentos (Tone.js em fila única); texturas iguais são geradas uma vez só.
- 16 gravações reais CC0/domínio público em samples/nat (js/audio/nature3.js): o app monta loops circulares com trechos de pontos diferentes da gravação e crossfades longos. Sons sintéticos ruins foram escondidos (continuam tocando em projetos antigos) ou trocados pela gravação equivalente. Cache de renderização mudou para 'r2|'.
- O Compositor agora usa as gravações reais.

## Versão 1.14 (parar prévias e mais gravações reais)
- Botão flutuante **⏹ Parar prévia** aparece sempre que um som está sendo ouvido (biblioteca, bloco selecionado, efeitos, Sons do mundo), inclusive enquanto ainda está gerando. A tecla **Esc** também para (o primeiro Esc para o som; o segundo fecha a janela aberta). O botão 🎧 Ouvir do bloco funciona como liga/desliga, e tocar a mistura ou a linha do tempo para a prévia.
- 6 gravações reais novas (archive.org / radio aporee em domínio público e Wikimedia Commons CC0): bambuzal ao vento, bambus rangendo, vento no capim, amanhecer na roça em Minas Gerais, patos e cisnes no lago, sinos de vento Koshi. "Bambuzal", "Patos no lago" e "Vento no capim" antigos agora tocam essas gravações. O Compositor reconhece bambu, capim, patos, roça/bem-te-vi e sinos de vento.
- Rede do ambiente: commons.wikimedia.org, upload.wikimedia.org e alguns servidores do archive.org liberados em 09/12/2026. O archive.org entrega cada item por um servidor próprio (campo `server` em archive.org/metadata/<id>); baixar direto de https://<server><dir>/<arquivo>.

## Versão 1.15 (mantras e templos)
- Novo grupo de sons **Mantras e templos** com 10 gravações reais em domínio público: kirtan Hare Krishna, sinos de templo (Rishikesh e Délhi), canto de mulheres no Nepal, monges budistas (Japão e Mongólia), canto em uníssono com sino, trompa tibetana, tambor de mão meditativo e órgão de igreja. Também entraram fogueira ao ar livre, fonte de jardim e pardais (os antigos "Fonte de jardim" e "Pardais" tocam essas gravações).
- Modelos prontos: no Compositor, exemplos 🕉️ Mantra hindu, 📿 Canto budista, ✨ Gnóstico, 🥁 Xamânico e ⛩️ Templo zen; no Mixer, presets da etiqueta "Mantras"; e 4 modelos por nicho com textos de publicação.
- Compositor: a ordem em que você cita os sons define a camada principal; cantos, sinos, órgão e gongo entram e saem (não ficam como fundo contínuo).
- Fontes de som: só CC0 ou domínio público (decisão de 09/12/2026; Free Music Archive e ccMixter ficam de fora por serem quase todos CC BY/NC).

## Versão 1.16 (editor de vídeo: editar mídia e movimento)
- Nova categoria **✂️ Editar mídia**: zoom/recorte, mover na horizontal e vertical, girar 90°, espelhar, virar, brilho, contraste, saturação, matiz, desfoque e escurecer — só na imagem/vídeo do fundo. Para vídeo e GIF: **loop normal ou ida e volta**, velocidade (0,25× a 2×) e corte (começar/terminar em). A prévia de vídeo editado usa quadros pequenos gerados com o Mediabunny (até ~360 quadros); a exportação lê os quadros reais na ordem pedida.
- Nova categoria **🎥 Movimento**: parado, zoom in, zoom out, zoom vai e volta, mover →/←, subir/descer, vai e volta, flutuar em círculo, balançar, respirar, tremer e terremoto, com intensidade e velocidade. O movimento repete um número inteiro de vezes por loop; os de um sentido só fazem uma emenda suave no fim do ciclo. "Câmera na mão", Ken Burns, pulso e vibração com os graves continuam e somam.
- Prévia maior no PC (coluna da direita mais estreita), botão **⛶ Tela grande** (Esc fecha), formato num seletor compacto e lista de Camadas recolhível no topo da coluna de ajustes (fechada por padrão no celular).
- Corrigido: imagem de fundo podia ser desenhada antes de terminar de carregar.
- v1.16.2: sabiá-laranjeira real (Wikimedia CC0); o antigo 'Sabiá' sintético toca a gravação. Rolinha ficou de fora (gravação disponível com ruído forte demais).

## Versão 1.17 (questionário da música)
- **✨ Compor com IA** agora abre no **📋 Questionário** (o texto livre continua na aba ✍️). Perguntas: para que é a música (13 objetivos: sono, relaxamento, estresse, meditação, mantra, yoga, spa, foco, estudo, leitura, criatividade, café/lounge, contemplação), estilo (10), cultura ou tema (13), sons de fundo (só gravações reais), batida, cantos, duração e afinação. Tudo pode ficar em 🎲 "a IA escolhe".
- Cada objetivo tem regras próprias em `js/recipes.js`: faixa de BPM, densidade de notas, tamanho das seções, final, se aceita batida, instrumentos e sons a evitar. O que fica em 🎲 é sorteado dentro dessas regras, e as últimas 40 combinações usadas ficam guardadas no aparelho para não repetir.
- **10 receitas prontas**: Sono profundo, Aconchego, Meditação tibetana, Meditação com mantra, Foco profundo, Estudo lo-fi, Jazz lounge, Natureza ambiente, Paisagem japonesa e Espaço cinematográfico.
- O Compositor ganhou **batida e baixo** (kits do app, inclusive os reais) no BPM do objetivo, e a **história da música**: introdução sem batida, desenvolvimento, variação a cada seção, uma pausa mais leve perto de 60% (sem batida e com menos notas), retorno e encerramento suave.
- Instrumentos que não existem no catálogo (shamisen, guzheng, erhu, oud, ney, kora, balafon, charango, gaita de foles…) usam o substituto mais próximo, e a tela avisa qual.
- No questionário a IA online só dá nome, título e descrição do YouTube; os sons seguem as regras. Frequências são tratadas só como estética, sem promessa de efeito terapêutico.

## Versão 1.18 (instrumentos do mundo)
- **26 instrumentos reais novos** (bibliotecas CC0): handpan/hang, bansuri, harmônio, erhu, dizi, xiao, taishōgoto (cítara japonesa), đàn tranh (no lugar do guzheng), khim (saltério tailandês), kora, balafon, gaita de foles, sanfona, ukulele (no lugar de charango e cavaquinho), violão nylon, harpa celta, flauta doce/tin whistle, lira medieval, órgão de tubos, coro "ooh" com voz real, piano Rhodes, flauta de bambu, flauta de pã e 3 pads amostrados. Mais o **pandeiro real** como batida.
- **5 climas novos** na biblioteca de instrumentos e no questionário: Chinês, Celta, Africano, Brasileiro (bossa) e Árabe (escala hijaz).
- **Ambientes internos reais** (domínio público, conferidos sem música de fundo): café movimentado, café calmo, cafezinho em Tóquio, biblioteca silenciosa, sala de leitura e cabana de retiro budista. No questionário aparecem como "Café" e "Biblioteca".
- As culturas do questionário agora usam esses instrumentos reais; os substitutos que ainda existem (koto, shamisen, oud, mbira, charango) aparecem no aviso.
- Ferramenta: `tools/build_world.py` (e `sf2x.py` para extrair SoundFonts).

## Versão 1.19 (criador por IA mais preciso)
- Cada objetivo define quantos elementos entram: sono e estresse usam o nível **mínimo** (1 melodia que aparece e some, 1 som de natureza, sem segunda voz nem tigelas, volume final -24 LUFS).
- Novos controles no passo 5: **Elementos** (mínimo, pouco, médio, rico), **BPM** (40–140) e **Volume final** (LUFS da exportação).
- Passo 6, **Frequências**: tom puro, binaural (fones), isocrônico ou ambos; ondas delta, theta, alfa, beta, gama, Hz livre ou jornadas (alfa → delta, theta → beta); portadora no tom da música, em Hz ou por nota (Dó2 a Si4, em 440 ou 432 Hz).
- Passo 7, **Detalhes em texto**: entende "minimalista", "sem batida", "sem canto", "sem pássaros", "55 bpm", "drone em 136,1 Hz", nomes de instrumentos, ondas etc.
- Estilo "Só frequências e sons" (sem instrumentos).
- As frequências são uso estético; o app não promete efeito terapêutico.

## Versão 1.20 (estúdio de instrumentos)
- Novo **🎛️ Estúdio** (aba Música ou barra do Editor), com fluxo de canais + passos + piano roll, como nas DAWs.
- Canais de instrumento: escolha por tipo (flautas, ocarina, harpa, piano, baixo, violão, cordas, sinos, sitar e outros); 🎙️ = gravação real CC0. Toque ▶ para ouvir antes.
- Canais de bateria/percussão: uma linha por peça, ritmos prontos (kits reais e sintetizados) e qualquer peça avulsa.
- BPM (40–180), compassos (1, 2, 4, 8), tom, escala, swing, ambiência (reverb) e afinação 440/432 Hz.
- Piano roll por canal: duração e intensidade da nota, oitavas, "só notas da escala", transpor e **ideia automática** (melodia, arpejo, acordes, baixo…).
- Várias partes da música (v1.52: Intro, Parte A, Refrão…), mudo/solo e volume por canal; toca ao vivo no aparelho.
- **Enviar para a linha do tempo**: cada canal vira uma faixa (repetida 4×, 8× ou por 1 a 30 minutos), pronta para efeitos e exportação.

## Versão 1.21 (estúdio redesenhado + assistente)
- Visual novo do Estúdio: cabeçalho fixo com ▶ Tocar, cartões alinhados, casas agrupadas por tempo, menu ⋯ por canal.
- **Assistente de criação** dentro do Estúdio: escolha *para que é* (dormir, meditar, relaxar, transe/xamânico, romântico/sensual, estudar, yoga) e o *estilo* (moderno, oriental, chinês, hindu, tibetano, andino, indígena, egípcio/árabe, celta, africano, brasileiro, sacro, cósmico). Ele escolhe instrumentos, notas, ritmo e velocidade (js/studio-assist.js). Tocar de novo gera outra versão.
- Termos simples: Velocidade, Tamanho do trecho, Ambiente; tom, escala, balanço e afinação ficam em "Ajustes musicais (opcional)".
- Piano roll: "Mais grave / Mais agudo", "Só notas que combinam" (ligado por padrão), duração da nota em palavras.

## Versão 1.22 (identidade visual)
- Ícone novo (sol ao entardecer cortado por ondas de brisa + estrela), feito em SVG pelo próprio projeto: icons/icon.svg, logo.svg, icon-maskable.svg; PNGs 192/512/180/32 gerados a partir dele.
- Paleta "aurora": fundo azul-noite, menta (#6ee7d2), lavanda (#9d8cff) e rosa/âmbar do sol; gradiente nos botões principais.
- Ícones de traço em SVG nas abas, no cabeçalho e na barra do editor (sem emoji, sem fonte de ícones).
- Botões, chips, campos, seletores, controles deslizantes e interruptores redesenhados; foco visível para teclado; animações leves e respeito a "reduzir movimento".
- Sem fontes ou bibliotecas externas: tudo em CSS (camada de tema no fim de css/app.css). O PNG 512 não entra no cache inicial.

## Versão 1.23 (sincronizar aparelhos + melhorias de uso)
- **Sincronizar celular e computador** (aba Exportar → "☁️ Sincronizar celular e computador", ou no menu Meus projetos): entre com a mesma conta Google nos dois aparelhos e os projetos vão sozinhos de um para o outro. Usa o **Firebase** (plano grátis Spark): login Google + Firestore. Tudo continua salvo primeiro no aparelho e funciona sem internet; sincroniza ao abrir o app, ao voltar para ele e a cada 45 s. Imagens e áudios importados (até 20 MB cada) vão junto, em pedaços. Projeto apagado num aparelho some no outro. Se os dois aparelhos editarem o mesmo projeto, vale a versão mais nova e a outra fica em "Cópias automáticas".
  - SDK vendorizado em `vendor/firebase.mjs` (Firebase JS SDK 13.5.0, Apache-2.0, só app + auth + firestore/lite, gerado com esbuild) e carregado só quando a sincronização está ligada. Regras de segurança em `firestore.rules`.
- **Aviso de nova versão**: quando o app novo termina de baixar aparece "Nova versão pronta · Atualizar"; o service worker só troca de versão com o toque (antes salva o projeto).
- **Ajuda "?"** ao lado de termos técnicos (BPM, LUFS, fade, loop, preset, masterização, compressão, limitador, estéreo, reverb, binaural, swing, tonalidade, M/S…), com explicação em palavras simples (`js/ux.js`, GLOSSARY).
- **Toque mais fácil**: área de toque invisível maior em M/S, ✕/↑/↓ das camadas, cores, zoom e chips (sem mudar o visual).
- **Player compacto no celular**: ao rolar a página o player vira uma linha fina; toque para abrir.
- **Proteção dos projetos**: lembrete semanal "Baixe uma cópia" (se a sincronização estiver desligada) e **cópia automática** antes de cada exportação (as 5 últimas ficam no cartão Backup, "Abrir" cria um projeto novo).
- **Usar sem internet**: botão "Baixar todos os sons" (≈72 MB, 786 gravações; lista em `samples/list.json`, gerada por `tools/list_samples.py`).

## Versão 1.24 (Estúdio: desfazer, assistente com escolhas, efeitos por nota)
- **Desfazer / Refazer** no topo do Estúdio (e Ctrl+Z / Ctrl+Shift+Z), com histórico próprio do Estúdio.
- **Assistente**: além de "para que" e "estilo", dá para escolher **quais instrumentos**, **quantos**, **com ou sem percussão** e **velocidade**. O que ficar em branco a IA decide (`assistPattern(..., { insts, count, drums, speed })` em `js/studio-assist.js`).
- **Efeitos por nota** em todos os instrumentos: **vibrato, bend (entra deslizando), trinado, glissando (desliza até a próxima nota) e cair**, mais **entrada/saída suave** por nota (`js/audio/artic.js`, `js/audio/noteplay.js`). Instrumentos com gravação real mudam a afinação da própria amostra; os sintetizados usam linha de atraso modulada (vibrato/bend/cair) e notas rápidas (trinado/glissando). Vale ao tocar no Estúdio e na exportação.
- **Editor de notas** novo: tocar seleciona; arrastar move (tempo e altura); puxar a borda direita estica ou encurta; "Selecionar várias" desenha um laço; Shift/Ctrl soma à seleção; Duplicar, Mesclar, Apagar, Força, Duração e setas. No teclado: Delete, setas e Ctrl+A. Notas grandes para o dedo no celular.
- Teste: `tests/t40.mjs` (mob|pc largura), com arrasto por toque real no celular.

## Versão 1.25 (editor de vídeo mais profissional)
- **Linha do tempo do vídeo** abaixo da prévia: uma faixa para cada texto, forma, visualizador e efeito, mais o fundo. Arraste a barra para mudar quando aparece e puxe as pontas para mudar a duração (passos de 0,1 s). Tocar na régua move a prévia para aquele ponto.
- **Vários textos**, cada um com: 8 fontes, negrito, itálico, maiúsculas, alinhamento, inverter na horizontal/vertical, tamanho, cor e degradê, contorno, sombra (cor, desfoque, distância), fundo do texto com cantos, espaçamento, posição e giro.
- **15 formas** (quadrado, retângulo, círculo, elipse, triângulo, losango, pentágono, hexágono, octógono, estrela, coração, anel, linha, seta, lua) nos estilos cheia, só contorno, degradê e vidro.
- **Efeitos padronizados** para textos, formas e visualizadores (pulsar, flutuar, balançar, girar, respirar, piscar, tremer, brilho, cores girando, desfoque, sombra que se move e máquina de escrever), todos com Intensidade, Velocidade, Reage ao som e Cor. Animações de entrada e saída (aparecer, deslizar, crescer, desfocar…).
- Categoria **🧾 Efeitos usados**: lista todos os efeitos do vídeo e de cada elemento, com ligar/desligar, remover um por um, **Desligar todos** e **Remover todos** (com confirmação e desfazer).
- Tudo depende só do tempo dentro do loop, então o MP4 continua repetindo sem emenda.
- Código: `js/video/elements.js` (textos, formas, efeitos de elemento, tempo). Teste: `tests/t41.mjs`.

## Versão 1.25.1
- Ao tocar num item da linha do tempo aparece uma barra com **✏️ Editar**, **⧉ Duplicar** e **🗑 Excluir** (↶ desfaz).
- Trocar a imagem ou o vídeo do fundo não leva mais a edição da mídia anterior: a nova começa no padrão. Cada mídia guarda a própria edição (`bg.perMedia`), então voltar para a anterior recupera como estava.

## Versão 1.25.2
- Botão **↺ Recomeçar** na linha do tempo (e em Efeitos usados): limpa textos, formas, visualizadores, efeitos e a mídia do fundo, com confirmação e ↶ para desfazer. As mídias continuam guardadas na lista do Fundo.

## Versão 1.26 (mexer direto na prévia e várias mídias no fundo)
- **Direto na prévia**: toque num texto ou forma para escolher; arraste para mover (gruda no centro, com guia rosa); alças dos cantos mudam o tamanho; alças dos lados (formas) mudam só a largura ou só a altura, com o lado oposto parado; a bolinha ↻ gira (gruda em 0°/90°/180°). Tocar fora tira a seleção. No PC: setas movem, Shift+setas movem mais, Delete exclui, Ctrl+D duplica, Esc tira a seleção.
- Quadrado e círculo viram retângulo e elipse quando você muda só um lado.
- **Várias imagens e vídeos no fundo**: em Fundo, escolha "➕ Adicionar depois" para montar uma sequência. Na linha do tempo cada mídia vira um bloco; arraste a divisa branca para mudar onde troca; toque num bloco para cortar/editar (começo, fim, velocidade, enquadramento, cor e movimento de cada uma), mudar a ordem, duplicar ou excluir. Com uma mídia só, ela repete em loop até o fim.
- **Transição suave** (0 a 4 s): mistura o fim de uma mídia com o começo da próxima e a última com a primeira, então o loop fecha sem emenda. Com uma mídia só, vale para a volta do vídeo/GIF.
- Código: `BgSeq` em `js/video/background.js`, `elementBox` em `js/video/elements.js`, `previewDrag`/`drawPreviewOverlay` em `app.js`. Testes: `tests/t44.mjs` (mob|pc, toque real) e `tests/t45.mjs` (exporta MP4 com sequência).

## Versão 1.26.1 (frequências livres)
- **Batida binaural**: digite a frequência de cada ouvido (20 a 1500 Hz, com − / + e atalhos). O app mostra a diferença e o tipo de onda (Delta, Theta, Alfa, Beta, Gama). Os botões de onda ajustam o ouvido direito. Ex.: 432 Hz e 438 Hz = 6 Hz (Theta).
- **Tom isocrônico, frequência pura e OM**: agora aceitam qualquer frequência digitada, além dos atalhos.
- Para ter várias batidas ao mesmo tempo, use o Editor (cada bloco de som tem os próprios ajustes).

## Versão 1.39 (exportação mais rápida)

- **Áudio do MP4 em paralelo:** antes, cada repetição do loop tinha o áudio codificado de novo, uma depois da outra (num vídeo de 1 hora isso era a maior parte da espera). Agora o áudio inteiro é dividido em trechos e codificado por vários codificadores ao mesmo tempo, **enquanto** os quadros do vídeo são desenhados. Cada trecho começa e termina com uma sobra que é descartada, então as emendas não aparecem (conferido comparando o som decodificado nas emendas com o resto do vídeo).
- **Efeitos de cor pela placa de vídeo:** Filtro de cor, Ajustes, Curvas, LUT (.cube) e Duas cores viram uma única tabela de cores (LUT 3D 64³) montada uma vez rodando o próprio efeito, e cada quadro só consulta essa tabela no WebGL2. Diferença média menor que 1 tom em 255. Curvas e LUT, que liam o quadro inteiro pelo processador, ficaram cerca de 8× mais rápidos (114 → 13 ms por quadro no PC de teste). Sem WebGL2 (ou com placa de vídeo por software) o app usa o jeito antigo. Código: `js/video/gl-grade.js`.
- **Sem freio em segundo plano:** as esperas da exportação não usam mais `setTimeout` (que o navegador atrasa para 1×/s quando a janela fica atrás de outra); usam o aviso do próprio codificador.
- **Tela acesa no celular:** durante a exportação o app pede para a tela não apagar (Wake Lock). Mesmo assim, deixe o app aberto na frente: celulares pausam abas escondidas.
- **Variações da música adiantadas:** ao escolher 2 ou mais variações na aba Exportar, elas começam a ser compostas em segundo plano e ficam guardadas no aparelho.
## Versão 1.38 (pacote de estilo 8: Eletrônica e house)

- **Bateria eletrônica feita por código:** bumbo de house, chimbal eletrônico fechado e aberto, prato eletrônico, subida (efeito de tensão) e queda grave, além de palmas, caixas e chocalho real já existentes.
- **Ritmos:** house clássico, deep house, tech house, techno, future garage (2-step), drum & bass, downtempo e progressivo.
- **Instrumentos 🎛️:** baixo de house, baixo deep, baixo reese, stab de acorde, órgão de house, piano de house, Rhodes de deep house, pad de deep house, pad chill, pluck, lead supersaw, arpejo, sino FM e vozes cortadas.
- **Músicas prontas:** House clássico, Deep house, Tech house, Techno melódico, Eletrônica chill, Drum & bass liquid, Future garage e House progressivo. Linhas de baixo novas: baixo no contratempo (house) e grave rolando (tech/techno).
- **Assistente do Estúdio:** estilos House/deep house, Eletrônica chill e Drum & bass. Novo tema "Eletrônica e house".

## Versão 1.37 (pacote de estilo 7: Rock/indie e Piano solo/clássico)

- **Bateria acústica real (CC0, Big Rusty Drums):** bumbo, caixa, aro, rimshot, chimbal fechado/meio aberto/aberto, três tons, prato de ataque, ride, cúpula e china.
- **Ritmos de rock:** rock básico, rock pesado, indie, indie dançante, balada rock, tons tribais, pop punk, meio-tempo (post-rock) e rock com virada.
- **Instrumentos 🎸:** guitarras limpa, brilhante (jangle), crunch, distorcida, solo e com tremolo (o pedal de distorção e a caixa do amplificador são feitos por código sobre uma guitarra real), violão de aço, baixo, baixo com drive, órgão, piano de balada, sintetizador indie, cordas e glockenspiel.
- **Instrumentos 🎹:** piano de concerto, piano íntimo, piano brilhante, cravo barroco, harpa, violino, violoncelo, quarteto de cordas, pizzicato, flauta, oboé, clarinete, trompa, órgão barroco e celesta.
- **Músicas prontas:** Rock clássico, Rock pesado, Indie rock, Indie dançante, Balada rock, Post-rock, Piano solo, Noturno, Piano minimalista, Barroco, Quarteto de cordas e Piano romântico. Acompanhamentos novos: power chords, guitarra dedilhada indie, mão esquerda de noturno, baixo de Alberti e ostinato minimalista.
- **Assistente do Estúdio:** estilos Rock, Indie e Piano solo/clássico (este sem bateria). Novo tema "Rock e indie".

## Versão 1.36 (pacote de estilo 6: Samba, MPB, forró e Gospel/louvor)

- **Percussão brasileira real (CC0):** surdo de primeira e surdo abafado, repique/tantã e zabumba, além de tamborim e cuíca (sobe e desce) feitos por código. Usa também o pandeiro, triângulo, agogô e ganzá reais que já existiam.
- **Ritmos novos (Batida e Estúdio):** samba de roda, pagode, partido-alto, MPB leve, baião, xote, batucada com cuíca; e para louvor: bateria de louvor, adoração lenta, gospel animado (palmas) e louvor acústico.
- **Instrumentos 🪇:** cavaquinho, violão 7 cordas (baixarias), violão de MPB, sanfona de forró, flauta e clarinete de choro, trombone de gafieira, piano, Rhodes, baixo, cordas e vozes.
- **Instrumentos 🙏:** piano de louvor, piano de adoração, pad de adoração, pad brilhante, órgão gospel, órgão de igreja, coral gospel, coral etéreo, violão, guitarra ambiente, cordas, Rhodes e baixo.
- **Músicas prontas:** Samba de roda, Pagode, MPB acústica, Forró pé-de-serra, Xote, Louvor, Adoração, Gospel animado e Louvor acústico (cada uma com baixo e acompanhamento próprios: cavaquinho de samba, sanfona nos contratempos, baixo de baião).
- **Assistente do Estúdio:** estilos Samba/pagode, MPB, Forró/baião e Gospel/louvor. Novo tema "Gospel e louvor".

## Versão 1.35 (pacote de estilo 5: Reggae e afrobeat)

- **7 gravações reais novas (CC0)**: caixa rimshot seca de reggae, chimbal meio aberto e aberto, bongô agudo e grave, tumbadora e vibraslap. Origem em LICENCAS.md.
- **17 instrumentos 🌞**: órgão "bubble", guitarra skank, piano de reggae, melódica dub, baixo grave de reggae, sub baixo de dub, metais, sax e trompete de afrobeat, guitarra afro, violão highlife, kalimba, balafon, kora, baixo de afrobeat, pad quente e o log drum do amapiano. Volumes medidos e equilibrados.
- **8 ritmos**: One drop, Rockers, Steppers, Dub lento (com vibraslap), Afrobeat (shekere e congas), Afrobeats moderno (3-3-2), Amapiano e Highlife.
- **7 estilos na aba Música**: Reggae roots, Dub, Steppers, Afrobeat, Afrobeats moderno, Amapiano e Highlife, com baixo de afrobeat, log drum e guitarra afro em semicolcheias.
- **Estúdio e Editor**: o assistente ganhou "Reggae" e "Afrobeat / afro"; a biblioteca do Editor ganhou os presets 🌞 nos temas Reggae e Africano.

## Versão 1.34 (legendas automáticas e remover fundo sem tela verde)

- **Remover fundo de pessoas sem tela verde**: na imagem/vídeo por cima, aba "✂️ Recorte" → "🧍 Remover fundo sem tela verde". A IA (MediaPipe, grátis, roda no aparelho) reconhece a pessoa e apaga o resto, em fotos e vídeos, na prévia e no MP4. Na 1ª vez baixa ~15 MB do próprio app. Para objetos, continue usando o fundo verde.
- **Legendas automáticas**: aba "Texto" → "🎙️ Legendas automáticas da sua voz". Escolha um arquivo de áudio/vídeo com a fala (ou o vídeo de fundo), o idioma, a qualidade e o estilo (clássica, destaque grande para Reels/Shorts, suave). A IA Whisper escuta e cria um texto para cada trecho, no tempo certo; depois é só tocar numa legenda para corrigir. Roda no aparelho, grátis e sem conta; na 1ª vez baixa o modelo do Hugging Face (~40 MB "rápida" ou ~80 MB "mais precisa").
- Funciona no PC e no celular (Chrome, Edge, Safari e Firefox recentes). No celular a legenda leva mais tempo: use a qualidade "rápida".

## Versão 1.33 (pacote de estilo 4: Ambiente e cinematográfico)

- **9 gravações reais novas (CC0)**: bumbo gigante aberto, tambores grandes com baqueta de feltro (grave e médio), caixa de cinema, caixa marcial com feltro, prato com baqueta, prato invertido (a "subida" dos trailers), impacto metálico e árvore de sinos. Origem em LICENCAS.md.
- **19 instrumentos 🎬**: cordas de cinema, cordas distantes, violoncelos, trompas épicas, metais graves, piano de cinema, piano distante, harpa, glockenspiel mágico, coro, coro etéreo, pad de cordas com arco, vibrafone com arco, drone escuro, brilho celestial, pulso de tensão, sino longo e sub grave. Volumes medidos e equilibrados.
- **7 ritmos**: Épico, Trailer, Marcha (caixa com rolos), Tensão, Batida de coração, Mágico e Subida (prato invertido).
- **5 estilos na aba Música**: Épico, Emocionante (piano e cordas), Suspense/tensão, Ambiente espacial e Mágico/fantasia, com o novo efeito "Cinema (sala grande)".
- **Estúdio e Editor**: o assistente ganhou "Cinema / épico"; a biblioteca do Editor ganhou o tema 🎬 Cinema e ambiente.

## Versão 1.32 (pacote de estilo 3: Trap/R&B e Synthwave)

- **8 gravações reais novas (CC0)**: bumbo e caixa de sala grande com "gate" (o som de caixa gigante dos anos 80), tom agudo e grave, prato de ataque, pandeirola, cowbell e claves. Origem em LICENCAS.md.
- **10 peças sintetizadas novas**: bumbo, chimbal, chimbal aberto, palmas e caixa de trap, cowbell 808, bumbo, caixa e tons eletrônicos dos anos 80.
- **Rolos de chimbal**: nos ritmos, os números 2, 3 e 4 tocam 2, 3 ou 4 batidas rápidas dentro da mesma casa. No Estúdio, escolha "Toque novo entra → Rolo de 3 (trap)" e toque na casa.
- **26 instrumentos**: 💎 sinos de trap, pluck, piano sombrio, flauta, pizzicato, cordas, coro, pad escuro, 808 limpo, 808 distorcido, sub grave, Rhodes, guitarra, pad, lead e baixo de R&B; 🌆 lead de serra, pad anos 80, metais, arpejo, piano elétrico FM, sino de cristal, baixo de sintetizador, coro, cordas com chorus e piano vaporwave. Volumes medidos e equilibrados com o resto do app.
- **13 ritmos**: Trap sombrio, Trap tranquilo, Trap saltitante, Drill, R&B lento, Neo soul, R&B anos 2000, Synthwave, Dirigindo à noite, Bateria eletrônica anos 80, Synth-pop, Synthwave lento e Vaporwave. Duas cores novas de bateria: "Pesado (trap)" e "Neon anos 80".
- **8 estilos na aba Música**: Trap sombrio, Trap tranquilo, R&B lento, Neo soul, Synthwave, Noite neon, Synth-pop e Vaporwave, com baixo 808 de trap, baixo pulsante e arpejo de synthwave.
- **Estúdio e Editor**: o assistente ganhou "Trap", "R&B" e "Synthwave"; a biblioteca do Editor ganhou os temas 💎 Trap e R&B e 🌆 Synthwave.

## Versão 1.31 (pacote de estilo 2: Jazz de café e Bossa nova)

- **14 peças reais novas (CC0)**: bumbo, caixa, aro (cross-stick), ride, chimbal de pé e chimbal de jazz gravados com microfone de sala; percussão brasileira e latina (ganzá, cabaça, guiro, agogô agudo e grave, triângulo abafado). Origem em LICENCAS.md.
- **16 instrumentos do pacote** (prefixo 🎷 na lista, tipo "Jazz e bossa"): piano de jazz, piano suave, Rhodes com trêmolo, órgão, guitarra de jazz, violão de bossa nova (nylon), contrabaixo, baixo elétrico macio, sax, trompete com surdina, trombone, clarinete, flauta de bossa, vibrafone, cordas de arranjo e vozes "uuh".
- **7 ritmos novos**: Swing de jazz, Escovinha, Balada de jazz, Bossa nova (aro + chimbal + ganzá), Bossa leve (só percussão), Samba-canção (com agogô) e Latin jazz (congas).
- **6 estilos novos na aba Música** (grupo "🎷 Pacote Jazz de café e Bossa nova"): Jazz de café, Jazz da noite, Bossa nova, Bossa leve, Samba-canção e Latin jazz, com acordes de jazz (6/9, m6, 7#11, diminuto), baixo caminhando ou de bossa e acompanhamento de bossa/balada.
- **Estúdio**: ritmos agrupados por pacote; o assistente ganhou os estilos "Jazz de café" (com swing) e "Bossa nova" (sem swing, 68–92 BPM).

## Versão 1.30 (pacote de estilo 1: Lo-fi hip hop)

Primeira etapa da atualização por estilos.
- **Bateria real CC0 para lo-fi:** 20 peças novas gravadas (Virtuosity Drums com microfone "lofi" e Big Rusty Drums da Karoryfer): bumbos, caixas, caixa abafada, aros, chimbais (fechado, meio aberto, aberto, de pé), ride, tons, escovinhas. Mais 6 peças sintetizadas (bumbo macio, 808 longo, estalo de dedo, palmas abafadas, caixa abafada, clique de vinil).
- **12 ritmos prontos** (Lo-fi clássico, Preguiçoso, Boom bap anos 90, Boom bap pesado, Chillhop, Jazzhop de escovinha, Meio-tempo, Só aro e chimbal, Sintetizado, Estalo de dedo, 808 moderno, Batida com tons), com batidas fortes, normais e "fantasma".
- **Cor do som da bateria:** Poeira de vinil, Fita cassete, Abafado, Rádio antigo, Sampler anos 90 ou Limpo. Também **afinação** da bateria e **jeito humano** (variação de tempo e força).
- **21 instrumentos lo-fi** (📼), feitos das gravações reais com filtro, saturação e oscilação de fita: Rhodes, piano abafado, piano de feltro, guitarra jazz, violão nylon, vibrafone, kalimba, caixinha de música velha, harpa, sax, trompete com surdina, flauta, cordas, coro, pads, lead, contrabaixo, baixo elétrico e sub 808.
- **Aba Música:** 6 estilos novos (Boom bap lo-fi, Chillhop, Jazzhop, Lo-fi melancólico, Lo-fi para dormir, Lo-fi moderno com 808) e o Lo-fi hip hop renovado; cartão "Batida" para trocar ritmo, cor, afinação e swing.
- **Estúdio:** estilo "Lo-fi hip hop" no assistente, categoria 🎧 nos instrumentos e nos ritmos, opções da bateria em cada canal e escolha da força do toque (normal, forte, fantasma).

## Versão 1.29 (rampa de velocidade, estabilizar, LUT, som do vídeo)

- **Rampa de velocidade** (Editar mídia e vídeos por cima): câmera lenta no meio, rápido no meio, acelerando, desacelerando ou lento e rápido (2×), com força ajustável. O loop continua fechando certinho.
- **Estabilizar:** analisa a tremida do vídeo no próprio aparelho (compara os quadros em miniatura), suaviza o caminho da câmera e corrige deslocando e ampliando um pouco a imagem. No teste, a tremida caiu de 16,8 px para 2,1 px.
- **LUT (.cube):** em Filtros → "Importar LUT". O arquivo fica guardado no aparelho e vira um efeito de cor com intensidade.
- **Som do vídeo:** em Editar mídia, "Usar o som do próprio vídeo no MP4", com volume. O som segue o mesmo loop, corte, velocidade e rampa do vídeo e é misturado antes da masterização. (Só no fundo único, não na sequência; a prévia não toca esse som.)

## Versão 1.28 (editor de vídeo: recursos de editores profissionais)

Inspirado no jeito de editar do CapCut, Clipchamp, Canva, Movie Maker e DaVinci (sem copiar visual ou marca):

- **Vídeo por cima (picture-in-picture):** em "Imagem/vídeo" agora entram vídeos e GIFs, numa janelinha por cima do fundo, com corte (começo/fim), velocidade e repetição normal ou ida e volta. Exporta junto no MP4.
- **Recorte:** nova seção nas imagens/vídeos por cima com máscaras (círculo, oval, coração, estrela, hexágono, losango, triângulo), cortar bordas, brilho/contraste/saturação e **tirar fundo verde (chroma key)** com cor, quanto tirar e borda suave.
- **Transições entre mídias da sequência:** suave, escurecer, flash branco, zoom, desfoque, deslizar (4 direções), girar, cortina, círculo e corte seco. Uma para todas ou uma por mídia ("Transição ao entrar nesta mídia").
- **Várias mídias de uma vez:** escolha vários arquivos no Fundo e eles viram uma sequência (estilo álbum do Movie Maker).
- **Modelos de texto animados:** Título que sobe, Pop colorido, Impacto, Faixa inferior, Citação, Etiqueta que quica, Cai do céu, Calmo flutuando. Novas animações de entrada/saída: pop, quicar, cair, esticar, balançar.
- **Cor:** 10 filtros novos (Blockbuster, Melancólico, Pastel, Filme analógico, Desbotado, Cores vivas, Outono, Floresta, Lavanda, Contraste alto) e o efeito **Curvas e tons** (sombras, meios-tons, luzes e cor nas sombras/luzes, como a correção de cor dos editores profissionais).

Ainda não tem: legendas automáticas e remover fundo sem tela verde (precisam de biblioteca nova, aguardando aprovação).

## Versão 1.27 (editor de vídeo reformulado)
- **Tela fixa, sem rolar a página**: prévia, linha do tempo e painel ficam sempre visíveis; cada área rola por dentro.
  - Celular: prévia em cima, linha do tempo no meio, painel e barra de ferramentas embaixo. Ao escolher um item, a barra vira as ferramentas dele (Texto/Forma/Imagem, Estilo, Efeitos, Animação, Posição, Duplicar, Dividir, Excluir).
  - PC (1200 px ou mais): ferramentas à esquerda, biblioteca, prévia no centro, painel de propriedades à direita e linha do tempo larga embaixo.
- **Linha do tempo**: zoom (－/＋) com rolagem lateral, barras que grudam no cursor e nas pontas dos outros itens, ✂️ Dividir no cursor, 🔒 travar, ◆ quadros-chave visíveis.
- **Quadros-chave (◆)**: posição, tamanho, giro e transparência mudam sozinhos de um ponto ao outro, com opção de voltar ao primeiro no fim do loop (sem emenda). Mexer na prévia ou nos controles ajusta o ◆ do ponto atual.
- **Imagem/logo por cima do vídeo** (nova categoria), com cantos, borda, sombra, mistura, animação e efeitos.
- **Mistura com o fundo** (clarear, somar luz, multiplicar, sobrepor, luz suave, diferença…) em textos, formas, imagens e visualizadores.
- **Alinhar na tela** (bordas, centro), ordem das camadas (frente/trás de tudo), **guias** (terços e área segura) e botão ⏮.
- **Efeitos novos**: Luzes desfocadas (bokeh), Neve, Chuva na tela, Poeira dourada, Aurora boreal, TV antiga, Vinheta colorida e Luz respirando (grupo novo "Clima").
- Atalhos no PC (aba Vídeo): Delete exclui, Ctrl+D duplica, setas movem (Shift = mais), Esc tira a seleção.
- Testes: `tests/t47.mjs` (mob|pc largura), `tests/t48.mjs` (exporta com ◆, imagem e efeitos novos).

## Versão 1.68 (🎛️ muito mais efeitos e ferramentas na edição de música)
- **25 efeitos de som novos** por bloco no Editor, todos feitos no aparelho (sem internet, sem conta) e sem emenda no loop:
  - **Equalizar**: sub-graves, presença (voz à frente) e ar (brilho bem alto), além de graves/médios/agudos, e **📱 graves no centro** (som firme no celular, carro e TV). Uma **curva** mostra o que está sendo mudado.
  - **Espaço**: **✨ shimmer** (reverb brilhante, uma oitava acima, muito usado em meditação), **🌫️ reverb ao contrário** (o som cresce antes de cada nota) e **↔️ eco pingue-pongue**. O eco ganhou botões para **cair na batida** (1, ¾, ½, ¼ de batida).
  - **Movimento**: chorus, flanger, phaser, filtro que anda (wah) e vibrato, com velocidade ajustável.
  - **Ritmo** (segue o BPM do projeto): tremolo, vai e vem (esquerda ↔ direita) e corte rítmico, de ¼ de batida até ondas lentas de 4 compassos.
  - **Lo-fi e retrô**: disco de vinil (chiado e estalos), fita gasta (tom balançando), menos bits (videogame) e 3 tipos de saturação (fita, válvula, fuzz).
  - **Volume e força**: compressor, tirar ruído entre as frases e ganho.
  - **Cor**: brilho (exciter) e largura estéreo.
- **59 efeitos prontos** (eram 14) em 7 grupos: 🧘 Meditação e sono, ⛪ Espaços, 📼 Lo-fi e retrô, 🎙️ Voz, 🌀 Movimento e ritmo, 🎚️ Mixagem rápida e 🪄 Criativos, com **busca** por nome e **força do efeito** (20% a 150%).
- **Painel de efeitos novo**: em vez de uma lista comprida, partes com ícone (Prontos, Voz, Equalizar, Espaço, Movimento, Ritmo, Lo-fi, Volume, Cor); um pontinho mostra onde há algo ligado e a linha **Ligados** lista tudo o que está no bloco, com ✕ para desligar cada um.
- **🅰🅱 Comparar**: ouve o bloco sem os efeitos e volta, para saber se o efeito ajudou.
- **📋 Copiar / 📥 Colar efeitos** entre blocos (também no menu do bloco, em vários blocos marcados e com Ctrl+Shift+C / Ctrl+Shift+V).
- **⭐ Meus efeitos**: guarde uma combinação com nome para usar em outros blocos e projetos. **🎲 Surpreenda-me** sorteia uma combinação.
- Vários blocos marcados: a mesma grade de efeitos prontos, colar efeitos e "Efeitos…" no menu.

## Versão 1.69 (🖼️ imagens sem fundo continuam transparentes + igualar luz)
- **PNG sem fundo continua transparente no vídeo**: antes, com a sombra ligada (vem ligada em toda imagem nova), um retângulo preto era desenhado atrás da imagem. Agora a sombra e o brilho seguem o formato da própria imagem, também com cantos arredondados e máscaras.
- **☀️ Igualar luz de todas**: ajusta brilho, contraste e cor viva de cada imagem para todas ficarem com a mesma luz (média de todas). **🎯 Igualar à esta** usa a imagem escolhida como referência. Partes transparentes não contam na conta. Tem **Desfazer**. Fica na aba Imagem e em Recorte → Cor da imagem (aparece com 2 imagens ou mais).
- O controle de Brilho da imagem agora vai de 0,2 a 3.
- Teste: `tests/t83-transparencia.mjs` (W=390|1280; usa sem-fundo.png, escura.png, clara.png).

## Versão 1.70 (🎯 cursor do vídeo fácil de mexer + ferramentas sempre no mesmo lugar)
- **Cursor (linha rosa)**: com o vídeo parado, o cursor fica parado e a prévia mostra exatamente aquele ponto (antes a prévia seguia andando sozinha). A alça da régua mostra o tempo com décimos (ex.: 0:12.5) e a régua tem marquinhas menores.
- Dá para **arrastar a própria linha rosa** (no PC), além da régua.
- **‹ ›** andam 1 quadro (segure para andar mais rápido). No PC ficam ao lado do ▶; no celular, na barra da linha do tempo.
- **Toque no relógio** (0:12.5) e digite o tempo exato para ir direto a ele.
- Teclado (PC): **Espaço** toca/pausa o vídeo, **← →** andam 1 quadro (Shift = 1 s) quando nada está escolhido, **Home/End** vão ao começo/fim, **Ctrl + rodinha** aproxima a linha do tempo.
- **PC: cada coluna tem uma função só.** Esquerda = **＋ Adicionar ao vídeo** (Texto, Formas, Imagem, Efeitos, Filtros, Visualizador, Modelos). Direita = **o que você está ajustando**: o item escolhido ou um ajuste do vídeo inteiro (Fundo, Editar mídia, Movimento, Cor do vídeo, Áudio, Usados). A barra lateral mostra esses dois grupos separados.
- **Excluir sempre à vista**: Duplicar, Dividir e 🗑 Excluir ficam presos no topo do painel do item (não precisa rolar) e também na barra da linha do tempo. No celular continuam na barra de baixo. "Restaurar ao padrão" foi para o fim dos ajustes.
- Teste: `tests/t84-cursor-paineis.mjs` (W=390|1280).

## Versão 1.71 (🧪 testar efeitos com um toque + 22 visualizadores novos + textos com 3D, neon e imagem dentro)
- **Testar efeitos**: em Efeitos e no Visualizador, **um toque aplica** e a prévia **anda sozinha por ~5 s** (sem som, com o selo "▶ Prévia") para mostrar o efeito em movimento; depois volta ao ponto do cursor. **Tocar de novo tira** (com Desfazer). Para ajustar, toque em "Ajustar" no aviso ou no item na linha do tempo. No celular a lista continua aberta para testar vários seguidos.
- **Looks (pacotes de vários efeitos)** saíram da lista "Todos"; ficam no grupo ⚡ Looks e também ligam/desligam com toque.
- **Visualizador: 32 opções em grupos com miniatura** (22 novas): Chuva realista com profundidade (gotas perto/longe, vento, névoa, respingos, relâmpago nos graves), Gotas na tela (vidro molhado, embaçado, gotas escorrendo que limpam o vidro), Ondas na água; Mandala de lótus, Flor da vida, Geometria sagrada, Yantra, Mandala de pontos, Mandala do espectro, Mandala rendada (espirógrafo); Caleidoscópio do vídeo (espelha o que está atrás, até a tela toda), Caleidoscópio de cores, Espelho infinito, Túnel de luz; Orbe de energia, Galáxia espiral, Aurora que dança, Hiperespaço, Raios de sol, Linhas em perspectiva, Espiral de som, Grade retrô. Vários têm cores "arco-íris girando". Todos fecham o loop sem pulo.
- **Textos e formas (aba Estilo)**: 20 estilos rápidos com miniatura (toque testa, toque de novo volta ao que era): neon, neon de tubo, 3D, 3D inclinado, sombra longa, contorno duplo, só contorno, dourado, cromado, fogo, gelo, arco-íris, pôr do sol, retrô 80, reflexo na água, luz passando, vídeo dentro, imagem dentro.
- **Preenchimento**: Cor, Degradê (2 ou 3 cores, 5 direções, arco-íris, cores andando), **Imagem dentro** do texto ou da forma (zoom, posição, animação), **Vídeo dentro** (tela coberta, o vídeo aparece só pelas letras/forma) e Só contorno. Também: contorno duplo, brilho neon, reflexo de luz passando, sombra longa, profundidade 3D com direção e cor, inclinação 3D e reflexo embaixo.
- 11 modelos novos em Texto (Neon rosa, 3D clássico, Sombra longa, Contorno duplo, Dourado brilhante, Cromado, Fogo, Arco-íris andando, Vídeo dentro do texto, Reflexo na água, Retrô anos 80).
- Testes: `tests/t85-viz-texto.mjs` (W=390|1280) e `tests/t85-export.mjs` (MP4 com os novos).

## Versão 1.71.1 (texto: efeitos avulsos em vez de estilos prontos)
- A pedido da Gênesis, a aba **Estilo** de textos e formas não tem mais estilos prontos que juntam várias coisas. No lugar, **16 efeitos avulsos**, cada um faz uma coisa só: Contorno, Segundo contorno, Sombra, Sombra longa, Brilho (neon), Luz passando, 3D, Inclinar em 3D, Reflexo, Fundo atrás (texto), Degradê, Arco-íris, Cores andando, Imagem dentro, Vídeo dentro e Só contorno. Toque liga (com prévia), toque de novo desliga só aquele; dá para juntar quantos quiser e ajustar cada um logo abaixo. A cor do texto continua a sua.
- Saíram os 11 modelos combinados de texto que entraram na v1.71 e o botão que levava aos Looks de vídeo.

## Versão 1.72 (🧭 tela Vídeo com um painel só)
- **PC: um painel só**, ao lado da barra de ferramentas. A barra escolhe o que aparece nele (No vídeo, Texto, Efeitos, Fundo…). Quando você escolhe um item (na prévia, na linha do tempo ou na lista), **os controles dele aparecem nesse mesmo painel**, com o nome do item, o selo "EDITANDO" e **← Voltar** para a ferramenta que estava aberta. Acabou o "às vezes na direita, às vezes na esquerda".
- **📋 No vídeo** (primeiro botão da barra): lista de tudo que está no vídeo, da frente para trás. Cada linha tem 👁 (esconder), **Editar ›** (abre só aquele item) e **🗑** (exclui só aquele item).
- **Barrinha em cima do item escolhido na prévia** (PC): nome, ⧉ Duplicar, ✂️ Dividir, 🗑 Excluir e ✕.
- **Excluir tem Desfazer** no aviso que aparece (também pelo Delete do teclado).
- Efeitos e visualizadores: tocar **testa** e a lista **continua aberta** também no PC (para ajustar, toque no item ou em "Ajustar" no aviso). Os tipos de efeito viraram **botões à vista** (Cor, Luz, Clima…) em vez de uma lista que abria. **Sem pacotes (Looks)**: cada efeito é avulso.
- Teste: `tests/t84-cursor-paineis.mjs` atualizado (W=390|1280); `tests/t81-efeitos.mjs` ajustado (sem looks, grupos como botões).
- **Efeitos separados para cada imagem**: escolha a imagem → aba **✨ Efeitos** → **＋ Escolher efeitos só aqui**. A lista de efeitos abre com o aviso "🎯 Efeitos só em …"; tudo que você tocar vale **só para aquela imagem** (o fundo e as outras imagens não mudam). Cada imagem pode ter efeitos diferentes. Vale também para textos, formas e visualizadores, e para o **fundo** (Fundo → "Efeitos só no fundo"). Em qualquer efeito, "Onde este efeito vale" troca o alvo. Excluir a imagem leva junto os efeitos dela; duplicar copia. Sai igual no MP4.
- Teste: `tests/t86-efeito-por-imagem.mjs` (W=390|1280; usa red.png e blue.png).

## Versão 1.73 (⚡ app mais leve e som sempre na melhor qualidade)
- **Vídeo de fundo com velocidade, corte ou rampa aparece nítido na prévia.** Antes, ao mudar a velocidade (ex.: deixar mais lento), a prévia passava a tocar uma cópia pequena do vídeo (480 px, poucos quadros por segundo) e parecia borrada. Agora a prévia usa o próprio vídeo: parada, mostra o quadro exato do cursor na qualidade original; tocando, toca o vídeo na velocidade escolhida (a rampa muda a velocidade aos poucos). Só "ida e volta" tocando ainda usa a cópia pequena (o navegador não toca vídeo de trás para frente). Vale também para a sequência de mídias no fundo e para vídeos por cima. O MP4 sempre foi feito com o vídeo original.
- **Prévia parada não redesenha à toa.** Antes a cena inteira (com efeitos) era desenhada 60×/s mesmo com o vídeo parado, e isso deixava o app todo pesado. Agora ela só redesenha quando algo muda (toque, ajuste, cursor) e no máximo 2×/s fora isso. No celular simulado (processador 4× mais lento): de 5 para 37 quadros por segundo na tela Vídeo, e o tempo para responder a um toque caiu de até 5 s para 0,2 s.
- **Prévia tocando se adapta ao aparelho**: se o aparelho não consegue desenhar a tempo, a prévia desenha menor e amplia (75% ou 50%), e volta ao tamanho cheio quando sobra folga. Parada, sempre no tamanho cheio. O MP4 não muda.
- **Vídeos de fundo param fora da tela Vídeo** (antes continuavam tocando escondidos e disputavam o processador com a exportação).
- **Som sempre na melhor taxa**: o áudio do MP4 sai a 320 kbps (ou o máximo que o aparelho aceitar: 256 kbps no Linux, 192 kbps no Windows) em qualquer opção de tamanho; o M4A também. A opção de tamanho do arquivo só muda a imagem.
- Teste: `tests/t87-fluidez.mjs` (ROOT=pasta antiga compara com a versão anterior; NOEXP=1 pula o MP4; usa `__teste/big.mp4` servido pela pasta do app, gerado com ffmpeg testsrc2 1280×720).

## Versão 1.74 (🪄 assistente de IA na tela Vídeo)
- Novo botão **🪄 IA** na tela Vídeo (no celular fica na barra de baixo; no PC, logo abaixo de "No vídeo"). Ele faz três coisas, e **nada muda antes de você conferir a lista e tocar em Aplicar**. O aviso que aparece depois tem **Desfazer**, que volta tudo de uma vez.
- **Pedido em palavras**: por exemplo, "coloque o título 'Sons da floresta' em cima nos primeiros 10 s e deixe as cores mais quentes". Online, a IA (os Workers Groq de sempre) recebe o que há no vídeo e o catálogo de efeitos e devolve **mudanças**: texto, efeito avulso, filtro, visualizador, ajustar, tempo, frente/trás, ligar/desligar, tirar e formato. O app confere cada uma e joga fora o que não existe. Sem internet, ou se a IA falhar, o próprio aparelho entende pedidos simples: texto entre aspas, "mais quente", "mais frio", "preto e branco", efeitos pelo nome, "tirar os efeitos", "vertical", "deixar leve" e "organizar". Os efeitos entram um de cada vez, nunca em pacote.
- **⚡ Deixar leve**: mede **no seu aparelho** quanto tempo cada item (fundo, textos, visualizadores, efeitos, efeitos de cada imagem) leva para desenhar um quadro no tamanho do MP4. Mostra quanto leva cada quadro, se a prévia consegue tocar lisa, quanto tempo a exportação deve levar e o tamanho do arquivo. Depois sugere: tirar o que não aparece (força ou transparência zero), usar **metade da quantidade** de partículas, gotas e afins, desligar o que mais pesa (fica guardado para ligar de novo), desligar o "remover fundo" quando ele pesa, exportar em 30 quadros/s, 1080p ou na qualidade Equilibrada, e deixar o granulado mais suave. Depois de aplicar, **Medir de novo** mostra o antes e o depois.
- **🧹 Organizar**: tira efeitos que eram de um item já apagado, leva o fundo para trás quando ele esconde coisas, traz para dentro do vídeo o que começa depois do fim, traz os **textos para a frente** quando há imagem ou efeito por cima deles, **encaixa textos que saem da tela** e **separa textos que ficam um em cima do outro** ao mesmo tempo. Efeitos repetidos e itens desligados aparecem desmarcados, porque podem ser de propósito.
- **IA mais rápida e com menos erro em todo o app**: o pedido começa pelo Worker que respondeu bem por último, e quem falhou vai para o fim da fila por 10 minutos. Uma resposta fora do formato é pedida de novo a outro Worker, lembrando do formato, em vez de aparecer como erro. Há um prazo total de cerca de 1 minuto, em vez de até 6 minutos esperando Worker por Worker.
- Código: `js/video/assist.js` (lógica pura: describe, buildVideoPrompt/parseVideoAi, parseLocal, applyActions, organizePlan, measurable/without/lightPlan) e `vaiPanel`/`vaiAsk`/`vaiLight`/`vaiOrganize`/`vaiApply` em `js/app.js`.
- Teste: `tests/t88-ia-video.mjs` (W=320|390|1280; IA falsa via page.route, inclusive resposta fora do formato).

## Versão 1.75 (♾️ loop sem emenda nos vídeos)
- **O vídeo não "pisca" mais quando o loop reinicia.** No fim de cada volta, o final do vídeo vai sumindo aos poucos enquanto o começo entra por cima (dissolve), dando a impressão de movimento contínuo.
  - **Vídeos/GIFs por cima** (Inserir imagens): antes só um dos dois aparecia e a imagem pulava do fim para o começo, tanto na prévia quanto no MP4. Agora os dois são misturados. Nova opção **"Emenda suave do loop (segundos)"** na aba do vídeo (padrão 1 s; 0 = corte seco).
  - **Fundo de vídeo na prévia**: usa dois tocadores do mesmo vídeo; um termina a volta enquanto o outro já espera no começo, então nada precisa "pular" de volta. O MP4 do fundo já fazia a mistura. O controle do fundo chama "Emenda suave do loop".
  - Medido com um vídeo que vai do escuro ao claro: no MP4 com vídeo por cima, o maior salto entre quadros caiu de 241 para 11; na prévia do fundo, de 203 para 14.
- **"Vai e volta" mais nítido na prévia**: os quadros guardados agora têm o tamanho da prévia sempre que cabem na memória (ex.: clipe de 6 s: 690 px em vez de 480). Parado, mostra a qualidade original. O MP4 sempre usou o vídeo original.
- Teste: `tests/t88-loop.mjs` (usa `ramp.mp4`, escuro→claro, em `__teste/` na pasta do app; ROOT=pasta antiga compara).

## Versão 1.76 (✏️ linha que desenha com o som, água, terra com poeira, caleidoscópio e mandala)
Tudo avulso: cada item entra sozinho e tem os próprios ajustes (nada de pacote).
- **Visualizador → ✏️ Linha que desenha com o som**: uma ponta que segue o som e vai desenhando na tela. Ajustes separados: **formato** (desenho livre, flor, infinito, espiral, estrela, coração, círculo que pulsa, vai e vem), **comprimento** (0 = vira só um ponto), **rastro que vai sumindo** (0 = sem rastro, até 20 s), **quantidade de linhas** (1 a 12) e **como ficam** (girando em volta do centro, espelhadas, cada uma no seu caminho, lado a lado), **grossura**, **desfoque**, **nitidez**, **brilho**, **aparência** (lisa, pincel, pontilhada, tracejada), **ponto na ponta** e o tamanho dele, cores (cor → cor 2 ou arco-íris) e velocidade. Os graves, médios e agudos mudam o tamanho e as voltas do desenho; o rastro usa o som de cada instante passado, então a prévia e o MP4 são iguais.
- **Visualizador → 🌊 Superfície de água**: **lago com reflexo** (a imagem de cima reflete na água, com ondas em perspectiva) ou **vista de cima** (a imagem ondula como fundo de piscina, com luz dançando). Ajustes: altura da água, ondulação, reflexo, cor da água, brilhos, luz no fundo, perspectiva, velocidade; as ondas crescem com os graves.
- **Visualizador → 🏜️ Chão de terra com poeira**: chão de terra com pedrinhas em perspectiva (pode desligar o chão e deixar só a poeira em cima da sua imagem) e nuvens de poeira que levantam **nas batidas**, **o tempo todo (vento)** ou os dois. Ajustes: altura do chão, textura, quantidade de poeira, altura que sobe, vento ← →, grãos pulando.
- **Efeitos → Estilo**: **💠 Caleidoscópio em tela cheia (espelhos)** (peças triangulares sem emenda por toda a tela), **🪷 Imagem vira mandala** (pétalas, espelhar, torção, abertura no centro, giro), **🔃 Inverter / virar a imagem** (espelhar, de cabeça para baixo, 180°, negativo). O **🔮 Caleidoscópio** ganhou espelhos, zoom, centro, movimento e pulso nos graves. Para valer **só no fundo**: Fundo → "Efeitos só no fundo", ou "Onde este efeito vale".
- Código: `js/video/viz-som.js` (linha, água, terra) e `js/video/vfx-caleido.js` (caleidoscópios, mandala, inverter). `frameAt` agora leva a tabela inteira (`fd.an`) para o rastro.
- Testes: `tests/t89-efeitos-som.mjs` (W=390|1280: quadros, desempenho 1080p, loop sem pulo, painel) e `tests/t89-export.mjs` (MP4).

## Versão 1.92 (separar partes: placa de vídeo conferida e partes mudas)

- Na 1ª separação de cada aparelho, o app compara um trecho feito na placa de vídeo com o mesmo trecho feito no processador. Se a placa separar diferente (há placas que juntam o som todo numa parte e deixam as outras mudas), o app passa a usar só o processador nesse aparelho e avisa. Na janela aparece "Testar a placa de novo".
- Opção nova na janela: "⚡ Automático" (como antes) ou "🧠 Só o processador" (mais lento, não depende da placa de vídeo).
- O aviso final diz se usou a placa de vídeo ou o processador e quais partes saíram quase sem som. Se todas as partes pedidas saírem mudas, o bloco original continua tocando (não é silenciado).
- Testes: `tests/t77-sep-gpu.mjs` (placa de vídeo simulada boa e ruim, parte muda), `tests/t76-separar.mjs`, `tests/real2.mjs` (IA real pela tela, tocando as partes).

## Versão 1.91 (separar partes: conserto)

- A separação com IA (✂ Separar) agora confere cada trecho: os números têm de ser válidos e as 4 partes somadas têm de bater com o som original. A placa de vídeo de alguns PCs devolvia partes mudas ou com ruído sem dar erro, e o app aceitava.
- Se a placa de vídeo errar ou travar, o app refaz o trecho no processador sozinho (mais lento, mas certo). Se ainda assim falhar, aparece um aviso e a sua faixa fica como estava, com som.
- Ao terminar, o aviso explica que o bloco original foi silenciado e tem o botão "↶ Desfazer".
- Testado com a IA HT-Demucs real (uma música montada com bateria, baixo, piano e coro): as partes saem certas e somadas voltam ao original. Teste: `tests/t76-separar.mjs` (desfazer e separar de novo, IA com resultado inválido) e `tests/real.mjs`.

## Versão 1.90 (Compor com IA: batida pedida no texto agora vira batida)
- **Correção:** ao pedir uma batida no texto (no Texto livre ou no texto extra do Questionário), o app não criava batida nenhuma. Ficavam só os sons que ele escolhia sozinho, e a IA online podia acrescentar coisas que você não pediu (por exemplo, vento).
- Agora o pedido de **batida** escolhe um ritmo de verdade pelo que você escreveu:
  - nomes citados valem: tabla, damaru, xamã, cajón, darbuka, pandeiro, lo-fi…;
  - sem nome, vale o clima: meditação usa percussão de mão ou ritual, e "tensão" usa tambor de fenda e claves;
  - **lenta** baixa o andamento;
  - **sem grave forte** evita bumbo e tambores graves e ainda corta os graves da batida.
- Quando o pedido é **só a batida**, sem citar sons nem instrumentos, a composição traz só a batida. A IA e o Questionário não acrescentam sons de natureza nem instrumentos automáticos. Se você citar outras coisas, elas entram como antes.
- Em "Compor em volta" de um áudio gravado (sem notas), a linha do tempo fica no andamento da batida criada.

## Versão 1.89 (criar som com IA também na aba Música e no Estúdio)
- O **✨ Criar um som novo** (da v1.59) continua no mesmo lugar: **Editor › 🤖 Assistente**. Nada foi tirado.
- Agora ele também abre de outros dois lugares, com o botão **✨ Criar som com IA**:
  - **Aba Música › Instrumentos**: embaixo do instrumento de cada parte (acordes, melodia, pad…). Descreva o som, ouça as 3 versões e toque em **✅ Usar em …** para essa parte tocar o som novo.
  - **Estúdio**, na tela de escolher ou trocar instrumento: **✅ Usar no Estúdio** cria um canal com o som (ou troca o do canal).
- O som escolhido é salvo em ✨ Meus sons. A parte da música guarda a receita do som, então a música toca igual em outro aparelho. Ajustar um som (🎛) também atualiza as partes da música que usam ele.

## Versão 1.88 (🎛 regulagem manual sempre à vista)

- No Editor, o painel **Efeitos** do bloco volta a mostrar direto os **controles manuais**: graves, médios, agudos, curva do equalizador, largura estéreo, lado, saturação, reverb, eco e, em grupos que abrem com um toque, volume e força, movimento, ritmo e lo-fi. Nada foi tirado.
- Os **modelos prontos** continuam como um extra opcional no fim do painel: escolher um só move os controles, que seguem livres para regular à mão.
- **Faixa inteira:** toque no nome da faixa para ver os mesmos controles valendo para todos os blocos dela (também no botão direito ou, no celular, toque e segure no nome → **Regular graves, estéreo, efeitos…**).
- **Vários blocos marcados:** o painel Efeitos agora também tem a regulagem manual, não só modelos.

## Versão 1.87 (🎵 MP3 e arquivos leves)

- Ao baixar uma faixa, um bloco ou os blocos marcados (botão direito), o app agora pergunta o **formato**: **MP3 320 kbps** (leve, abre em tudo), **M4A/AAC** (leve, ótima qualidade) ou **WAV sem perda** (grande). Ele lembra a última escolha.
- **Exportar → Música (só o som)** também ganhou **MP3 320 kbps**.
- O MP3 é feito no próprio aparelho pelo codificador LAME (pacote oficial `@mediabunny/mp3-encoder`, grátis, sem conta), carregado só na hora de salvar.

## Versão 1.86 (⬇ baixar uma faixa ou um bloco)

- **Botão direito no nome da faixa → ⬇ Baixar esta faixa (WAV)**: sai só aquela faixa, do começo da música (fica alinhada com as outras se você montar em outro programa). Solo e mudo das outras faixas não interferem.
- **Botão direito num bloco → ⬇ Baixar este bloco (WAV)** (só o trecho dele) ou **Baixar a faixa inteira**. Com vários blocos marcados: **Baixar os marcados**.
- Você escolhe **Som original (sem masterizar)** ou **Masterizado (volume de publicação)**. No som original o app só baixa o volume se fosse estourar.
- No celular, o mesmo menu abre com toque e segure no nome da faixa (ou no botão ⋯).

## Versão 1.85 (⏱ exportar rápido com som sem perda)

- **Teste de velocidade antes de exportar:** ao tocar em Exportar vídeo, o app desenha uns 5 segundos da sua cena de verdade usando a **placa de vídeo (GPU)** e o **processador (CPU)** e mostra o tempo estimado de cada um. Você escolhe (o mais rápido vem marcado). Mostra também o que mais pesa (desenho da cena, vídeo de fundo ou codificador) e atalhos: repetir a imagem a cada 1 min, 1080p em vez de 4K, 30 fps em vez de 60.
- A estimativa melhora sozinha: depois de cada exportação o app compara o tempo real com o teste.
- **Som dentro do vídeo sem perda:** nova opção (padrão) "Sem perda · PCM 24 bits, arquivo .mov". O som vai exatamente como saiu do app (igual ao WAV 24 bits), sem o limite de 192 kbps do AAC do navegador no Windows. O YouTube aceita .mov. Ocupa ~1 GB por hora a mais e não deixa a exportação mais lenta. "Compactado · AAC, .mp4" continua para abrir em qualquer lugar.
- Tudo roda no próprio computador: o navegador usa a placa de vídeo e o processador da máquina direto (nada é enviado para servidor).

## Versão 1.82 (▶ tocar liso, sem travar)
- **Música e instrumentos novos não travam mais a tela**: o acabamento lo-fi (fita, saturação, brilho, vinil) e a compactação do cache agora rodam num worker, fora da tela. Antes, gerar uma música nova congelava a interface por até 1 s no PC (vários segundos no celular).
- **▶ começa logo**: o Editor não espera mais todos os blocos do começo ficarem prontos. Assim que algo no cursor está pronto, toca; um bloco novo que ainda está sendo gerado (música nova, por exemplo) entra suave no ponto certo, no tempo da música, e aparece um aviso. Medido no container: o primeiro play com música nova começava em ~25 s; agora em ~1,3 s.
- **Repetir tudo sem buraco**: a próxima volta é agendada antes do fim, na hora exata. Antes o som parava, esperava e recomeçava (um silêncio curto a cada volta, também na tela Vídeo).
- **Mexer tocando sem silêncio**: mudar volume, M/S, mover um bloco etc. troca o som com um cruzamento de 60 ms, sem cortar. Pausar some em 25 ms (sem estalo).
- O mesmo áudio vira AudioBuffer uma vez só (antes copiava tudo a cada play e a cada volta).
- Código: `js/audio/postfx.js` (acabamento, sem Tone.js), `js/audio/pack.js`, `js/audio/dsp-worker.js`, `js/audio/offmain.js` (worker, com plano B na própria tela); `Timeline.play` em `js/audio/timeline.js` (passes com saída própria, `planEnd`, `retire`). Teste: `tests/t92-tocar.mjs`.

## Versão 1.81 (✓ confirmação ao aplicar a mixagem com IA)
- Ao tocar **✓ Aplicar** na **🎚 Revisar mixagem com IA**, um quadro logo acima dos botões mostra o que está acontecendo: **⏳ Aplicando os ajustes…** com a barra e "bloco 2 de 8" enquanto o som de cada bloco é refeito com as mudanças; depois **✓ Deu certo! 20 ajustes aplicados em 8 blocos** (som pronto para ouvir) ou **⚠ Aplicado, mas com N problemas**, com o nome de cada bloco e o motivo (por exemplo, áudio que não está neste aparelho, ou bloco apagado depois da revisão). Se nada pôde ser mudado, aparece **✕ Não deu certo. Nada foi mudado.** O aviso embaixo da tela repete o resultado, com **Desfazer**.
- Pode fechar o painel enquanto aplica: continua sozinho e o aviso aparece no fim.
- Código: `mixApply`/`mixApplyBox` em `js/app.js`; `applyItems` em `js/audio/mixcheck.js` devolve os blocos mudados (`env.touched`) e os ajustes que não acharam o bloco (`env.skipped`). Testes: `tests/mix/t80-mix.mjs` (confirmação "Deu certo") e `t81-mono.mjs` ("Aplicando…" e erro em um bloco).

## Versão 1.80 (📺 mono/TV na mixagem com IA e pedido com as suas palavras)
- Na **🎚 Revisar mixagem com IA** há um campo **📌 Explique para a IA o que está ruim**: escreva do seu jeito (qual som, quando — começo, fim, 1:20 — e onde soa ruim: TV, carro, celular, mono). A revisão olha isso com mais atenção e mostra primeiro a seção **📌 O que você pediu**. Dá para escrever depois da revisão e tocar **Atender meu pedido** sem esperar ouvir tudo de novo. O pedido fica guardado no projeto. Com internet, a IA online também lê o pedido.
- Nova seção **📺 Mono, TV e celular**: a IA mede o estéreo de cada recorte trecho a trecho e acha voz/som **dobrado com atraso** entre esquerda e direita (fica "metálico" e fraco no mono), **fase invertida** (some no mono) e **graves abertos**. A correção vale **só no trecho com problema**, com passagens suaves: baixa o lado atrasado (no fone o som continua vindo dos dois lados), desinverte a fase ou aproxima do centro; os graves abaixo de 150 Hz vão para o centro. O resto do áudio fica idêntico.
- Para conferir: em **Ouvir como**, escolha **📺 TV** e toque **🎧 Antes / 🎧 Depois** no item.

## Versão 1.79 (⏳ andamento da exportação sempre visível)
- **Correção**: ao tocar em "🔔 Avisar quando terminar" (ou sair e voltar para Exportar) durante a exportação, a barra de progresso e o Cancelar sumiam. Agora a barra é sempre a mesma e continua lá.
- **Selo no topo da tela** com a porcentagem e o tempo que falta, em qualquer tela do app. Toque nele para abrir Exportar; ✕ cancela.
- **Onde a exportação gasta tempo**: durante e no fim, a barra mostra quantos milissegundos cada quadro leva e quanto disso é desenho da cena (camadas e efeitos), leitura do vídeo de fundo e codificador, além do tempo para preparar o som. Assim dá para ver o que deixa o vídeo lento.

## Versão 1.78 (⏳ exportar em segundo plano e continuar depois de recarregar)
- **Exportação que não se perde**: vídeos a partir de 1,5 min são desenhados em pedaços de ~1 min guardados no disco do app. Se a página recarregar, fechar, o navegador fechar a aba ou o PC reiniciar, ao abrir o app de novo ele **continua sozinho de onde parou** (perde no máximo o pedaço que estava sendo feito) e baixa o arquivo no fim. No fim os pedaços são juntados no MP4 sem recodificar: a qualidade é a mesma da exportação normal.
  - Com "Salvar direto no disco", o arquivo vai para o lugar escolhido; se a página recarregou e o navegador não deixar mais gravar lá, ele vai para a pasta Downloads (e o app avisa).
  - A música (M4A/WAV) também recomeça sozinha depois de recarregar (ela é rápida de refazer).
  - A fila de exportação continua do item interrompido.
  - Se a mesma exportação for interrompida 3 vezes, o app desiste e avisa (para não ficar preso num erro).
- **Aba no fundo**: a exportação segue com a aba trocada ou a janela minimizada. O progresso aparece no **título da aba** ("42% · Exportando") e, no fim, "✓ Vídeo pronto". Botão **🔔 Avisar quando terminar** liga a notificação do sistema.
- Duas abas do app abertas não exportam o mesmo trabalho ao mesmo tempo.
- **Salvar na hora**: ao trocar de aba, minimizar ou fechar, o projeto é gravado na hora (antes esperava ~1 s).
- **Editor mais leve no PC**: a forma de onda dos blocos que não mudaram é reaproveitada quando a tela do Editor é redesenhada (antes era recalculada para todos os blocos a cada mudança).

## Versão 1.77 (🎬 revisão do editor de vídeo)
Tudo novo é **avulso**: cada ajuste liga, desliga e se ajusta sozinho (nada de pacotes que juntam vários efeitos).
- **Cor e luz do vídeo** (antes "Cor do vídeo"): um painel com os ajustes na ordem de um colorista. Abra um, mexa, e ele liga sozinho.
  - Correção: **Exposição e tons** (exposição, contraste, realces, sombras, brancos, pretos), **Balanço de branco** (temperatura e tom verde↔magenta), **Vibração e saturação**, Ajustes de imagem.
  - Cor criativa: **Rodas de cor** (sombras, meios-tons e luzes), **Tonalização dividida**, **Ajustar uma cor** (escolhe uma cor e muda matiz, saturação e luz só dela), Curvas.
  - **Desfoque e nitidez**: Desfoque, **Foco num ponto** (círculo ou faixa nítida, o resto desfocado), **Nitidez** (pela placa de vídeo).
  - **Cinema e luz**: **Halação** (brilho avermelhado do filme), **Brilho nas luzes (bloom)**, **Flare anamórfico** (risco de luz horizontal), **Bleach bypass**, **Luz direcional**, **Sombra de folhas / janela / persiana**, Granulado.
  - **Granulado** ganhou grão colorido e "movimento do grão": parado ou lento deixam o MP4 bem menor (o grão que muda a cada quadro é o que mais gasta arquivo).
  - Filtro de cor ganhou 8 estilos de cinema (Noir, Nórdico, Deserto, Verde digital, Âmbar na noite, Anos 70, Cromo, Prata) — continua sendo um filtro só, com uma intensidade.
  - Na biblioteca de efeitos: grupos novos **Cinema** e **Desfoque** (os desfoques que já existiam foram juntados lá).
  - Efeitos só de cor passam pela placa de vídeo (tabela de cores), como os antigos; desfoques e brilhos usam os filtros acelerados do navegador.
- **Modelos e cenas** (antes "Modelos"): biblioteca sua, guardada no aparelho.
  - **Modelos**: "Salvar este vídeo como modelo" guarda o visual inteiro (com miniatura). "Usar" troca o visual; "Usar com meu fundo" mantém o fundo atual. Sempre com Desfazer.
  - **Cenas**: marque alguns elementos (textos, formas, imagens, visualizadores) e guarde. Depois "＋ Pôr em 0:10" põe a cena no cursor, com os tempos, animações e efeitos presos a eles.
  - **Animações**: guarde a entrada/saída, os quadros-chave (◆) e as animações de um item e aplique em outro. O caminho vira movimento: funciona em qualquer lugar da tela e no tempo do outro item. Também aparece em Animação → "Minhas animações".
  - "Levar a biblioteca para outro aparelho": salva/abre um arquivo .json.
- **Prévia**: desenha no tamanho em que aparece na tela (nítida no PC e na tela grande; menos pixels no celular). Escolha **👁 Automática / Alta / Leve**. Tocando, mostra quantos **qps** (quadros por segundo) a prévia consegue.
- **Exportação MP4**: 480p a 4K também em 9:16 e 1:1; **24, 25, 30, 50 ou 60 fps**; qualidade **Personalizada** (taxa em Mbps); **formato H.264, H.265 (HEVC) ou AV1** (se o aparelho não gravar o escolhido, sai em H.264 e avisa); **tempo estimado** pela última exportação do aparelho.
- **Vídeos longos**: com a linha do tempo do Editor longa, "Imagem do vídeo → Repetir a imagem a cada 30 s/1/2/5 min": o som toca inteiro e a imagem fecha o loop e se repete (1 h com imagem de 1 min desenha 1.800 quadros em vez de 108.000). Só aparece quando nada marcado no tempo seria cortado. A análise do som para os visualizadores usa bem menos memória (forma de onda em 8 bits).
- Teste: `tests/t90-fx.mjs`, `t90-ui.mjs` (W=390|1280), `t90-export.mjs`.

## Versão 1.93 (🖼 capas no padrão do canal na tela Exportar)

- Cartão novo **🖼 Capas no padrão do canal**, no alto da tela Exportar, com duas abas que seguem o manual da marca do The Rabbit Hole Radio:
  - **Capa do vídeo · 1280×720**: título "Echoes of …" em IM Fell English itálico (56 a 68 px), linha de função em Karla 24 px, margem de 64 px, etiqueta Papel 94% no modo maximalista, nada no canto inferior direito. Título no alto à esquerda ou centralizado (só quando o céu é todo vazio).
  - **Capa do canal · 2560×1440**: nome do canal em IM Fell English itálico e frase de apoio opcional em Karla, centrados na área segura de 1546×423 que aparece em todos os aparelhos. Guia na tela mostra o que só aparece na TV e no computador.
- **Estilo do texto**, nas duas abas: "Do manual" ou **"Manuscrita grande no centro"** (uma linha de letra cursiva grande, clara e semitransparente por cima da pintura). Ajustes separados: texto, letra (Sacramento, Dancing Script ou Great Vibes, que vêm junto com o app), transparência, largura, altura, espessura do traço, sombra suave e cor. As três letras também entram na lista de fontes do texto do Vídeo.
- A imagem pode ser um momento do vídeo (com os efeitos), a pintura do fundo sem efeitos ou outra imagem escolhida (com "Enquadrar").
- Salva em JPG dentro do limite do YouTube (2 MB a capa do vídeo, 6 MB a do canal) ou em PNG. As guias aparecem só na tela, não vão no arquivo.
- A capa que ficava no fim do cartão 🐇 Canal mudou para esse cartão (mesmas opções, nada foi tirado). O Kit de publicação continua com a capa dele.
- Teste: `tests/t94-capas.mjs` (W=390|1280).

## Versão 1.94 (🗂 tela Exportar organizada em abas)

- A tela Exportar agora tem **3 abas** no alto, que ficam à vista ao rolar: **🎬 Criar o arquivo**, **🐇 Canal e YouTube** e **🗂 Fila, backup e mais**. Nada foi tirado: todos os cartões continuam, cada um na aba do seu assunto.
- **Criar o arquivo**: à esquerda, os ajustes em ordem (1. o que exportar e por quanto tempo, 2. imagem e som do vídeo, masterização); à direita (no celular, no alto), o **Resumo e exportar** com o que vai sair (som, duração, vídeo, tamanho, tempo estimado), o nome do arquivo e o botão **🎬 Exportar vídeo**, sempre à vista no PC. "Só a música" fica no mesmo resumo.
- **Canal e YouTube**: Capas, Título/prompt/conto, Kit de publicação e Antes de publicar, um de cada vez. O cartão do canal mostra uma etapa por vez (1 a 7) com "Próxima →".
- A aba, o painel e a etapa escolhidos ficam guardados neste aparelho.
- Rolagem da tela: no PC caiu de ~6.300 px para ~1.900 px; no celular, de ~12.500 px para ~3.300 px na aba mais longa.
- Teste: `tests/t95-exportar-ui.mjs` (W=390|1280); `t93-canal-ui.mjs` e `t94-capas.mjs` atualizados.

## Versão 1.98 (🔎 revisão geral: correções)

Revisão do app inteiro. Nenhuma função foi tirada.

**Projetos e salvamento**
- A fila de exportação (e a exportação retomada) não troca mais o projeto aberto pelo que está sendo exportado. Trocar, criar ou restaurar projeto durante a exportação avisa para esperar.
- Falha ao ler o aparelho não abre mais um projeto vazio por cima dos seus; a lista de projetos perdida é montada de novo a partir do que está guardado. Se salvar falhar, o app avisa e tenta de novo.
- A abertura e o final do canal não somem mais ao recarregar, trocar de tema ou pedir um plano à IA.
- Carregar um preset seu mantém a linha do tempo do projeto.
- Backup: não precisa mais caber inteiro na memória, leva também Meus sons, biblioteca do Vídeo, LUTs e Meus efeitos, e lê os backups antigos.
- Sincronização: leva a imagem da capa e a imagem de dentro dos textos, não perde o que foi editado durante o envio e volta sozinha quando a internet volta.

**Editor e som**
- No celular, tocar num bloco perto da base da tela não empurra mais o bloco (o toque caía no botão ‹ › que aparecia embaixo do dedo).
- Dividir um bloco copia os efeitos; mudar volume ou lado de uma faixa vale no som que está tocando; tocar em ▶ enquanto carrega cancela.
- Se o processamento em segundo plano cair, a música é refeita em vez de sair muda.

**Vídeo**
- Efeitos que davam um pulo na volta do loop agora fecham sem emenda: aurora, túnel, moldura neon, caleidoscópio em tela cheia, mandala, geometria sagrada, galáxia, raios de sol, vela, cores girando e tremor do fundo. Clarão de lente funciona também no canto da tela.
- Trocar de mídia enquanto outra abre não mistura as duas; vídeos gravados no navegador (sem duração) abrem.

**IA e publicação**
- "Escrever o conto com a IA" voltou a funcionar. A descrição e as licenças citam sons da natureza só quando o projeto usa.
- Teste: `tests/t98-revisao.mjs` (W=390|1280).

## Versão 1.97 (🖼 capa com os textos do editor de vídeo)

- Os textos e formas da capa agora são os mesmos do editor de vídeo: as mesmas fontes (inclusive "Manuscrita"), estilos prontos, cor, degradê, transparência, contorno, brilho, sombra, 3D, reflexo, imagem dentro das letras e fundo do texto. Uma capa e um vídeo feitos com o mesmo texto ficam iguais.
- ✨ Modelos › "Textos que você fez no Vídeo": põe na capa um texto do vídeo do jeito que ele está (letra, cor, transparência, lugar).
- O modelo "Manuscrita" usa a mesma letra "Manuscrita" do editor de vídeo, branca e transparente no meio.
- Onde salva: tudo fica guardado no projeto sozinho ("✓ Guardado no projeto" na barra). "⬇ Baixar capa" gera o arquivo para o YouTube (pasta Downloads) e guarda uma cópia em ✨ Modelos › "Capas que você já baixou" (as 8 últimas), para baixar de novo.
- Girar textos e formas pela bolinha de cima (ímã no reto; Shift gira livre).
- A capa feita na v1.96 é convertida sozinha.

## Versão 1.96 (🖼 editor de capa)

Exportar › Canal e YouTube › 🖼 Capa virou um editor de capa de verdade, para a capa do vídeo (1280×720) e a do canal (2560×1440):

- **Imagem**: botão "⬆ Imagem", arrastar o arquivo para a prévia ou colar com Ctrl+V. As imagens enviadas antes ficam para escolher de novo. Também dá para usar um momento do vídeo, a pintura do fundo ou uma cor lisa. Arraste a imagem para enquadrar e use a roda do mouse para aproximar. Ajustes: brilho, contraste, saturação, temperatura, desfoque, vinheta e véu de cor.
- **Textos e formas são peças**: clique para escolher, arraste para mover (com ímã no centro e nas margens; Shift trava na reta, Alt desliga o ímã) e puxe as alças dos cantos para mudar o tamanho. O texto da peça escolhida se edita logo abaixo da prévia (dois cliques no texto também abrem).
- **Painel da peça**: fonte, negrito, itálico, maiúsculas, alinhamento, tamanho, espaço entre letras, uma linha ou até 2–3, cor (círculos de cor + qualquer cor), transparência, sombra, contorno e papel atrás do texto (cor, transparência, folga, cantos). Formas: retângulo, pílula, elipse ou faixa suave, com cor, transparência, cantos e bordas suaves; o papel pode acompanhar o texto.
- **Modelos**: Do manual, Manuscrita, Faixa com selo, Título central e Só a imagem. Trocam só os textos e formas (a imagem e o que você escreveu ficam).
- Desfazer/refazer (Ctrl+Z / Ctrl+Shift+Z), Delete apaga, Ctrl+D duplica, setas movem, Esc tira a seleção. Guias e formato JPG/PNG na barra de cima.
- A capa feita na v1.93–1.95 é convertida sozinha em peças, com as mesmas cores e transparências.

## Versão 1.95 (🖼 capa num lugar só, texto editável junto da prévia)

- A capa fica num lugar só: **Exportar › 🐇 Canal e YouTube › 🖼 Capa**. O Kit de publicação não tem mais uma segunda área de capa; o estilo antigo dele continua lá como **"Faixa escura com selo"** (mesmo texto, selo, posição e cores).
- O texto da capa (título e linha de baixo) é editado **logo abaixo da prévia**. Apagar o título volta ao do cartão 🐇 Canal.
- Título em **uma linha** por padrão (a letra diminui se não couber), com opção de até duas linhas; tamanho do título de 28 a 120 px e da linha de baixo de 14 a 48 px.
- **Transparência das letras**, **cor das letras** (incluindo cor livre), **cor do papel** e **transparência do papel**.
- O quadrado vermelho da prévia saiu; as guias (margem e terços) ficam desligadas por padrão.
- No PC a prévia fica à esquerda (parada ao rolar) e os ajustes à direita.
- Teste: `tests/t94-capas.mjs` atualizado.

## Versão 1.99 (🧭 telas reorganizadas)

- Nenhuma função saiu: elas foram agrupadas para aparecer só quando fazem sentido.
- **Topo:** cada etapa (Sons, Música, Editor, Vídeo) mostra o que já tem dentro. O botão ＋ começa outro projeto.
- **Buscar (Ctrl+K ou a lupa):** escreva o que quer fazer ("chuva", "legenda", "capa") e abra direto.
- **Sons:** abas Sons, Modelos prontos, Presets e Meus presets. O que está ligado fica em **Sua mistura**, com volume, ajustes e desligar.
- **Música:** abas Estilo, Instrumentos, Batida, Tom e tamanho e Efeito; variação, velocidade e volume ficam sempre ao lado.
- **Editor:** no computador cabe inteiro na janela. O painel da esquerda alterna entre **Adicionar sons** e **Ajustar** (faixa, bloco ou marcados).
- **Vídeo:** as 16 ferramentas ficam em 8 lugares; as parecidas viram abas no topo do mesmo painel.
- Código: `js/shell.js` (ícones, abas, menu, busca) e `css/layout.css` (carregado depois de `app.css`).
- Testes: `tests/t99-layout.mjs`; `t66` e `t67` atualizados.

## Versão 2.1 (🎛️ música profissional)
Nada foi removido: tudo abaixo é novo.
- **Mesa de mixagem** (Editor › Mesa, tecla X): um canal por faixa, grupos e master, com equalizador de 4 pontos, compressor, gate, saturação, largura, "abaixar quando outra faixa toca" (sidechain), reverb e eco compartilhados, medidores e volume em LUFS. O que se ouve é igual ao que é exportado. Código: `js/mesa.js`, `js/audio/strip.js`, `js/audio/strip-worklet.js`.
- **Editor**: metrônomo, compasso (3/4, 6/8…), régua em compassos, BPM de 40 a 220 e por toque, repetir um trecho, marcadores, gravar por cima com contagem e tentativas, juntar faixa num áudio, baixar todas as faixas separadas em ZIP. Código: `js/editor-pro.js`.
- **Áudio**: velocidade e tom independentes, descobrir o BPM e encaixar no projeto, cortar nas batidas, tirar ruído, igualar volume, afinar a voz automaticamente. Código: `js/audio/warp.js`, `js/audio/voice.js`.
- **Estúdio**: teclado na tela, no computador ou MIDI (USB) com gravação em loop, pads de bateria, compassos (2/4 a 12/8), até 16 compassos por parte, casas de 1/4 a 1/32 e tercinas, carimbo de acordes, faixa de força das notas, notas dos outros instrumentos ao fundo, transformar notas (encaixar, humanizar, ligar, dedilhar, espelhar, inverter, dobro, metade, arpejo), abrir e baixar `.mid`, áudio próprio como instrumento ou peça de bateria. Código: `js/studio-pro.js`, `js/studio-tools.js`.
- **Estilos**: 18 estilos novos no gerador, 29 ritmos e 40 instrumentos (pop, disco, funk soul, funk brasileiro, sertanejo, modão, piseiro, axé, reggaeton, salsa, EDM, trance, dubstep, metal, country), mais 4 objetivos no Assistente do Estúdio (canção, festa, treino, trilha). Código: `js/audio/popular.js`. Tudo sintetizado ou derivado das gravações CC0 que já estavam no app.
- Formato: `inst.spb`/`inst.sig` = compasso (ausente = 4/4); notas `s` e `d` podem ter fração; instrumento `smp~<áudio>~<nota>~<início>~<fim>~<modo>~<nome>` = áudio da pessoa.

## Versão 2.1.1 (🔎 revisão do layout novo)

- **Modelo "Contemplação gnóstica"** (preset e modelo de 1 h) não abria: apontava para um estilo que não existe. Um projeto com estilo desconhecido também não trava mais a tela.
- **Duas músicas preparadas ao mesmo tempo** (trocar de preset ou de estilo rápido enquanto toca) davam "Erro no áudio" e podiam estragar o som seguinte. Agora a montagem espera a vez (`toneOffline` em `js/audio/samples.js`); a renderização continua em paralelo.
- **Tela grande da prévia:** a busca aparecia escondida atrás, e trocar de aba pelo teclado deixava o app sem menu.
- **Sons:** o volume do som e o de "Sua mistura" andam juntos; subir o volume de um som desligado já o mostra na mistura.
- **Editor no computador:** o nome da faixa aparece inteiro na maioria dos casos e o painel Ajustar faixa não quebra os nomes dos controles.
- Testes: `t100-musicas-juntas.mjs`, `t100-layout-uso.mjs`, `t100-busca.mjs`, `crawl.mjs` (percorre as telas) e `monkey.mjs` (cliques aleatórios com semente).

## Versão 2.2 (🎬 vídeo: montagem por cenas e ferramentas de edição)

O vídeo em loop com o som do projeto continua igual. Agora também dá para montar um vídeo de qualquer assunto, com começo, meio e fim. Nada foi removido.

- **Cenas** (`js/video/montagem.js`, `mont-ui.js`): vários vídeos, fotos e cartelas na linha do tempo. Cortar no cursor (S), aparar pelas pontas, trocar a ordem, apagar puxando o resto junto (Delete), velocidade, ao contrário, congelar, e transição com duração própria em cada cena. "Voltar ao fundo em loop" troca de modo sem perder nada: cada modo guarda os seus textos, formas e efeitos.
- **Som** (`mont-som.js`): volume de cada cena, separar o som do vídeo, narração gravada no app, áudios em qualquer ponto e música do projeto que abaixa sozinha quando alguém fala.
- **Automático** (`mont-analise.js`): tirar as pausas da fala, achar trocas de cena, cortar no ritmo da música e espalhar fotos.
- **14 modelos** (`mont-modelos.js`): vlog, aula, propaganda, notícia, podcast, receita, convite, álbum, letra de música, trailer, depoimento, top 5, antes e depois e contagem regressiva.
- **Gravar** voz, câmera ou tela. Marcadores (M) e teclas J, K, L, [ e ].
- **Texto** (`elements-mais.js`, `extras-ui.js`): aparecer por palavra ou letra, karaokê, contadores e cronômetros, importar e baixar SRT/VTT, lista de legendas editável, legenda automática da montagem inteira.
- **Formas**: 20 novas (setas, círculo à mão, faixas, barra de progresso…), desenho à mão, e áreas que mudam o que está embaixo: desfocar, pixelar, lupa, holofote, só isto em foco, só isto colorido, clarear e inverter.
- **Animação** (`anima.js`): quadros-chave em qualquer controle, jeitos de andar entre os pontos e "Seguir algo que se move".
- **Imagem**: dividir a tela, medidores de cor e luz, salvar um quadro em PNG, formatos 4:5, 21:9 e 4:3.
- Tudo roda no aparelho, com código próprio, sem biblioteca nova.

## Versão 2.3 (🎨 editor de imagens completo)

- **Aba Imagem** (tecla 5): crie capas, posts, stories, cartazes, convites, cartões, logotipos e figurinhas em 28 tamanhos prontos ou em qualquer medida até 6000 px. As artes ficam guardadas no projeto. É o mesmo editor das capas: em Exportar › Canal e YouTube a capa continua no lugar de sempre, com os modelos do canal.
- **Camadas de imagem:** fotos, logos e PNG por cima de tudo, com cortar, girar, espelhar, perspectiva, máscara, borda, sombra, mistura e transparência. Em **Camadas** dá para arrastar a ordem, travar e esconder.
- **Ferramentas ao lado da prévia:** Mover (V), Cortar (C), Selecionar (W: cor parecida, retângulo, oval, laço, pincel ou pessoa com IA), Pincel (B, 8 tipos), Borracha (E), Retocar (R: apagar defeito ou objeto, carimbo, alisar, desfocar, nitidez, clarear, escurecer, cor), Balde (G), Pegar cor (I) e Mão (H).
- **Tirar o fundo:** Pessoa (IA no aparelho, a mesma do vídeo), Fundo liso ou à mão. **↺ Voltar à original** desfaz.
- **Ajustes de foto:** luz, cor, detalhe, curvas por canal, cada cor separada e 22 efeitos avulsos. Valem para uma foto, para o fundo ou para a arte inteira.
- **Fundos:** foto, cor, degradê, desenhos (com 🎲 Variar) e transparente.
- **Mais:** 15 modelos para outros segmentos, 16 letras e 12 formas novas (também no editor de vídeo), texto em curva, foto dentro de formas, figurinhas, cores tiradas da arte.
- **Vários elementos:** Shift + clique, alinhar, distribuir, agrupar (Ctrl+G), copiar e colar entre artes, copiar estilo. **Zoom:** Ctrl + roda, + e −, dois dedos no celular.
- **Arquivo:** JPG, PNG, WebP (com transparência) e PDF; metade, normal ou dobro do tamanho; ou direto para o vídeo, como fundo ou por cima.
- Código: `js/imagem/` (`ajustes.js` contas de cor e efeitos, `retoque.js` pincéis, seleção e preenchimento, `artes.js` tamanhos e modelos, `ferramentas.js`, `paineis.js`, `arquivo.js` guardar e baixar), `js/capa-editor.js` e `js/capa-ui.js`.
- Teste: `tests/t100-imagem.mjs` (W=1440|390|320, PART=a|b|c|d).

## Versão 2.3.1 (🎬 exportação: erros e lentidão)

- **Fundo em "vai e volta" e cenas de trás para a frente**: a exportação relia o vídeo desde o quadro-chave a cada imagem na volta (15 a 50× mais lento nos testes). Agora lê em blocos.
- **Tempo estimado** medido em até 8 pontos do vídeo, do começo ao fim (antes só no primeiro segundo). Mostra também o trecho mais pesado, quando há um.
- **Falha da placa de vídeo não derruba mais a exportação**: o trecho é refeito e, se falhar de novo, o processador termina. Um codificador ou vídeo travado é percebido em vez de ficar parado para sempre.
- **Continuar de onde parou**: em vídeos longos, um erro não apaga mais o que já ficou pronto. **Copiar detalhes do erro** guarda o motivo técnico.
- **Mexer no projeto durante a exportação** não a afeta mais: ela usa uma cópia da cena e das mídias.
- A janela "onde salvar" abre logo no toque; se o navegador não deixar, o vídeo vai para Downloads em vez de dar erro.
- Aviso quando a janela escondida ou minimizada deixa a exportação mais lenta, e quando outra aba já está exportando.

