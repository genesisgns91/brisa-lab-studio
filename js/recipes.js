// Brisa Lab Studio — Questionário da música: objetivo + estilo + cultura + sons → receita.
// Cada objetivo tem regras próprias (andamento, densidade, batidas, o que combina e o que evitar).
// O motor sorteia dentro das regras e lembra as combinações já usadas para não repetir.
// Frequências e sons são escolhas estéticas: nada aqui promete efeito terapêutico.

const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

// ---------------------------------------------------------------- A) objetivo
// beats: 'nunca' (só percussão ritual, e só se pedirem) | 'opcional' | 'sim'
export const PURPOSES = {
  sono: { name: 'Sono profundo', icon: '🌙', elementos: 'minimo', loud: -24, goal: 'sono', bpm: [50, 58], dens: 0.2, section: 4, reverb: 0.78, endFade: 150, beats: 'nunca', beatDefault: 'sem', drone: true, leads: 2, chants: 0,
    estilos: ['ambient', 'piano', 'drone'], culturas: ['nenhuma', 'nenhuma', 'japones', 'tibetano', 'espacial'], sons: ['chuva', 'vento', 'rio', 'mar'],
    forbid: ['synth', 'rSax', 'rTrompeteSurdina', 'rGuitarraJazz', 'baixoEletrico', 'rMarimba', 'rPizz', 'sarod', 'rShehnai', 'gyaling', 'siku', 'rGaitaFoles', 'rSanfona', 'rBalafon', 'rUkulele'], forbidSons: ['tempestade', 'sapos'],
    dica: 'Poucas notas, sem batidas, tudo vai ficando mais calmo até o fim.' },
  relax: { name: 'Relaxamento', icon: '🌿', elementos: 'pouco', loud: -18, goal: 'relax', bpm: [58, 68], dens: 0.34, section: 3, reverb: 0.62, endFade: 60, beats: 'opcional', beatDefault: 'sem', drone: false, leads: 2, chants: 0,
    estilos: ['ambient', 'piano', 'acustico', 'classica'], culturas: ['nenhuma', 'nenhuma', 'japones', 'brasileiro', 'celta', 'andino'], sons: ['chuva', 'rio', 'passaros', 'vento', 'mar', 'fonte'], forbid: ['rSax'], forbidSons: ['tempestade'],
    dica: 'Clima leve e acolhedor, melodias espaçadas.' },
  estresse: { name: 'Aliviar o estresse', icon: '🫧', elementos: 'minimo', loud: -22, goal: 'relax', bpm: [54, 64], dens: 0.26, section: 4, reverb: 0.7, endFade: 90, beats: 'nunca', beatDefault: 'sem', drone: true, leads: 2, chants: 0,
    estilos: ['ambient', 'drone', 'piano'], culturas: ['nenhuma', 'japones', 'tibetano'], sons: ['chuva', 'rio', 'mar', 'vento', 'fonte'], forbid: ['rGaitaFoles', 'synth', 'rSax', 'rTrompeteSurdina', 'rGuitarraJazz', 'rShehnai'], forbidSons: ['tempestade', 'sapos'],
    dica: 'Respiração lenta: sem picos, sem surpresas, fim bem suave.' },
  meditacao: { name: 'Meditação', icon: '🧘', elementos: 'pouco', loud: -20, goal: 'meditacao', bpm: [50, 62], dens: 0.26, section: 4, reverb: 0.75, endFade: 90, beats: 'nunca', beatDefault: 'sem', drone: true, leads: 2, chants: 0.4, bowls: true,
    estilos: ['drone', 'ambient', 'tradicional'], culturas: ['tibetano', 'japones', 'indiano', 'nenhuma', 'nativo'], sons: ['vento', 'sinos', 'fonte', 'rio'], forbid: ['synth', 'rSax', 'rGuitarraJazz', 'baixoEletrico', 'rTrompeteSurdina'], forbidSons: ['tempestade'],
    dica: 'Drone contínuo, toques longos e espaçados, transições muito suaves.' },
  mantra: { name: 'Mantra', icon: '🕉️', elementos: 'pouco', loud: -20, goal: 'meditacao', bpm: [50, 60], dens: 0.24, section: 4, reverb: 0.78, endFade: 90, beats: 'nunca', beatDefault: 'sem', drone: true, leads: 2, chants: 1, bowls: true,
    estilos: ['tradicional', 'drone'], culturas: ['indiano', 'tibetano', 'japones', 'igreja'], sons: ['fonte', 'vento', 'sinos'], forbid: ['synth', 'rSax', 'rGuitarraJazz', 'baixoEletrico', 'rTrompeteSurdina'], forbidSons: ['tempestade'],
    dica: 'Os cantos reais entram e saem sobre o drone; instrumentos bem discretos.' },
  yoga: { name: 'Yoga', icon: '🪷', elementos: 'pouco', loud: -19, goal: 'meditacao', bpm: [58, 70], dens: 0.32, section: 3, reverb: 0.65, endFade: 60, beats: 'opcional', beatDefault: 'sem', drone: true, leads: 2, chants: 0.3, bowls: true,
    estilos: ['tradicional', 'ambient', 'acustico'], culturas: ['indiano', 'tibetano', 'nenhuma', 'japones'], sons: ['fonte', 'passaros', 'rio', 'vento'], forbid: ['rSax', 'rGuitarraJazz', 'rTrompeteSurdina'], forbidSons: ['tempestade'],
    dica: 'Fluxo constante e orgânico; percussão de mão só se você pedir.' },
  spa: { name: 'Spa e massagem', icon: '💆', elementos: 'pouco', loud: -20, goal: 'relax', bpm: [56, 66], dens: 0.28, section: 3, reverb: 0.7, endFade: 60, beats: 'nunca', beatDefault: 'sem', drone: false, leads: 2, chants: 0,
    estilos: ['ambient', 'piano', 'tradicional'], culturas: ['japones', 'nenhuma', 'chines', 'indiano'], sons: ['fonte', 'rio', 'bambu', 'passaros'], forbid: ['rGaitaFoles', 'synth', 'rSax', 'rGuitarraJazz', 'rTrompeteSurdina', 'rShehnai'], forbidSons: ['tempestade', 'sapos'],
    dica: 'Água, cristais e cordas suaves; nada que chame atenção.' },
  foco: { name: 'Foco profundo', icon: '🎯', elementos: 'medio', loud: -17, goal: 'foco', bpm: [66, 78], dens: 0.38, section: 3, reverb: 0.45, endFade: 30, beats: 'opcional', beatDefault: 'suave', drone: false, leads: 2, chants: 0,
    estilos: ['ambient', 'lofi', 'piano', 'eletronico', 'classica'], culturas: ['nenhuma', 'nenhuma', 'nenhuma', 'japones'], sons: ['biblioteca', 'chuva', 'rio', 'fogo'], forbid: ['rGaitaFoles', 'rShehnai', 'gyaling', 'dungchen'], forbidSons: ['tempestade', 'passaros', 'sapos', 'sabia'],
    dica: 'Constante e previsível: nada de solos chamativos ou mudanças bruscas.' },
  estudo: { name: 'Estudo', icon: '📚', elementos: 'medio', loud: -16, goal: 'foco', bpm: [70, 86], dens: 0.42, section: 3, reverb: 0.4, endFade: 30, beats: 'sim', beatDefault: 'suave', drone: false, leads: 2, chants: 0,
    estilos: ['lofi', 'lofi', 'piano', 'jazz', 'acustico'], culturas: ['nenhuma', 'nenhuma', 'nenhuma', 'japones', 'brasileiro'], sons: ['biblioteca', 'chuva', 'fogo'], forbid: ['rShehnai', 'gyaling', 'dungchen'], forbidSons: ['tempestade', 'sapos'],
    dica: 'Batida leve e contínua (lo-fi), melodias simples que não distraem.' },
  leitura: { name: 'Leitura', icon: '📖', elementos: 'pouco', loud: -18, goal: 'foco', bpm: [60, 72], dens: 0.32, section: 3, reverb: 0.5, endFade: 40, beats: 'nunca', beatDefault: 'sem', drone: false, leads: 2, chants: 0,
    estilos: ['piano', 'classica', 'ambient', 'acustico'], culturas: ['nenhuma', 'nenhuma', 'celta'], sons: ['biblioteca', 'chuva', 'fogo'], forbid: ['rGaitaFoles', 'synth', 'rSax', 'rShehnai', 'gyaling', 'dungchen'], forbidSons: ['tempestade', 'passaros', 'sapos'],
    dica: 'Fundo discreto, sem batidas, para não competir com as palavras.' },
  criatividade: { name: 'Criatividade', icon: '💡', elementos: 'medio', loud: -16, goal: 'foco', bpm: [76, 96], dens: 0.46, section: 3, reverb: 0.45, endFade: 30, beats: 'sim', beatDefault: 'suave', drone: false, leads: 3, chants: 0,
    estilos: ['lofi', 'jazz', 'eletronico', 'acustico'], culturas: ['nenhuma', 'nenhuma', 'brasileiro', 'africano', 'andino'], sons: ['chuva', 'passaros', 'rio'], forbid: [], forbidSons: ['tempestade'],
    dica: 'Mais movimento e variação entre as seções.' },
  cafe: { name: 'Café / lounge', icon: '☕', elementos: 'medio', loud: -16, goal: 'foco', bpm: [80, 104], dens: 0.46, section: 3, reverb: 0.35, endFade: 30, beats: 'sim', beatDefault: 'suave', drone: false, leads: 3, chants: 0,
    estilos: ['jazz', 'jazz', 'lofi', 'acustico'], culturas: ['nenhuma', 'nenhuma', 'brasileiro'], sons: ['cafe', 'cafe', 'chuva', 'fogo'], forbid: [], forbidSons: ['tempestade', 'sapos', 'passaros'],
    dica: 'Clima de café: escovinha de jazz, baixo caminhante, piano e sax.' },
  contemplacao: { name: 'Contemplação / cinema', icon: '🌌', elementos: 'pouco', loud: -18, goal: 'relax', bpm: [56, 70], dens: 0.3, section: 4, reverb: 0.8, endFade: 90, beats: 'opcional', beatDefault: 'sem', drone: true, leads: 2, chants: 0,
    estilos: ['cinematico', 'ambient', 'drone'], culturas: ['espacial', 'nenhuma', 'igreja', 'celta'], sons: ['vento', 'mar'], forbid: ['rSax', 'rGuitarraJazz'], forbidSons: ['sapos'],
    dica: 'Camadas amplas, crescimento lento e uma pausa antes do retorno.' },
};

// ---------------------------------------------------------------- B) estilo
export const STYLES = {
  ambient: { name: 'Ambient', icon: '☁️', theme: 'ambiente', leads: ['rHang', 'rKalimba', 'rVibra', 'piano', 'rVibArco'], soft: ['rGlock', 'sinos', 'rKalimba'], pads: ['padEspacial', 'rPadNewAge', 'rPadArco', 'rCoroVoz'], bowls: ['tigelaCristal', 'rTacas'], kits: ['shaker'] },
  piano: { name: 'Piano', icon: '🎹', theme: 'classica', leads: ['rPiano', 'piano'], soft: ['rHarpa', 'caixinhaMusica', 'rGlock'], pads: ['rCordas', 'padEspacial'], bowls: [], kits: ['shaker'] },
  drone: { name: 'Drone meditativo', icon: '〰️', theme: 'meditacao', leads: ['rVibArco', 'rHang', 'rFlautaBambu'], soft: ['rTacas', 'rSinosMao'], pads: ['rPadArco', 'padEspacial', 'coroGrave'], bowls: ['tigela', 'tigelaHimalaia', 'tigelaCristal'], kits: ['frameReal'], dens: 0.8 },
  lofi: { name: 'Lo-fi', icon: '🎧', theme: 'hiphop', leads: ['piano', 'rPiano', 'rVibra', 'rKalimba', 'rViolaoNylon'], soft: ['rGlock', 'rKalimba'], pads: ['rRhodes', 'rRhodes', 'epiano'], bowls: [], kits: ['lofi', 'boombapReal', 'lofi'], baixo: ['baixoEletrico', 'baixo'] },
  jazz: { name: 'Jazz', icon: '🎷', theme: 'jazz', leads: ['rSax', 'rPiano', 'rVibra', 'rTrompeteSurdina'], soft: ['rGuitarraJazz', 'rVibra'], pads: ['rRhodes'], bowls: [], kits: ['jazzReal', 'jazz'], baixo: ['rContrabaixo', 'walking'] },
  classica: { name: 'Clássica', icon: '🎼', theme: 'classica', leads: ['rViolino', 'rPiano', 'rFlauta', 'rCello'], soft: ['rHarpa', 'rPizz'], pads: ['rCordas'], bowls: [], kits: [] },
  cinematico: { name: 'Cinematográfico', icon: '🎬', theme: 'orquestra', leads: ['rViolino', 'rCello', 'rTrompa', 'rPiano'], soft: ['rHarpa', 'celesta'], pads: ['rCordas', 'rCoroVoz', 'rPadArco'], bowls: ['rSinosTub'], kits: ['taiko'] },
  acustico: { name: 'Acústico', icon: '🪕', theme: 'acustico', leads: ['rViolao', 'rViolaoNylon', 'rFlauta', 'rOcarina', 'rMarimba'], soft: ['rKalimba', 'rUkulele', 'rGlock'], pads: ['padEspacial'], bowls: [], kits: ['cajonReal', 'tambReal', 'maosReal'], baixo: ['rBaixo', 'baixo'] },
  eletronico: { name: 'Eletrônico suave', icon: '🌀', theme: 'ambiente', leads: ['synth', 'rVibra', 'celesta', 'rRhodes'], soft: ['rGlock'], pads: ['rPadNewAge', 'rPadCoral', 'padEspacial'], bowls: [], kits: ['lofi', 'shaker'], baixo: ['baixoEletrico', 'baixo'] },
  frequencias: { name: 'Só frequências e sons', icon: '〰️', theme: 'meditacao', leads: [], soft: [], pads: [], bowls: [], kits: [] },
  tradicional: { name: 'Tradicional da cultura', icon: '🌍', theme: null, leads: [], soft: [], pads: [], bowls: [], kits: [] },
};

// ---------------------------------------------------------------- C) cultura / tema
// subs = instrumentos pedidos que não existem no catálogo e o substituto usado
export const CULTURES = {
  nenhuma: { name: 'Nenhuma em especial', icon: '⚪' },
  japones: { name: 'Japonês / zen', icon: '🎋', theme: 'oriental', leads: ['shakuhachi', 'rTaisho', 'rFlautaBambu'], soft: ['rTaisho', 'rKalimba'], pads: ['padEspacial'], bowls: ['rSinosTub', 'tigelaCristal'], kits: ['taiko'], nature: ['bambu', 'fonte', 'rio', 'sinos'], chants: ['rMongesJapao', 'rCantoShitennoji'], templo: ['rSinosKoshi'],
    subs: 'Koto e shamisen reais não existem em CC0: uso o taishōgoto (cítara japonesa real). O shakuhachi e os taikos são sintetizados.' },
  chines: { name: 'Chinês', icon: '🏮', theme: 'chines', leads: ['rErhu', 'rDizi', 'rXiao'], soft: ['rDanTranh', 'rKhim'], pads: ['padEspacial'], bowls: ['rSinosTub'], kits: [], nature: ['rio', 'bambu', 'fonte'], chants: [],
    subs: 'Guzheng → đàn tranh (cítara vietnamita, real); yangqin → khim (real). Erhu, dizi e xiao são gravações reais.' },
  tibetano: { name: 'Tibetano / budista', icon: '☸️', theme: 'tibetano', leads: ['rFlautaBambu', 'rVibArco'], soft: ['rTacas', 'rSinosMao'], pads: ['coroGrave', 'rPadArco'], bowls: ['tigelaHimalaia', 'tigela'], kits: ['damaru', 'frameReal'], nature: ['vento', 'sinos'], chants: ['rCantoNepal', 'rMongesMongolia'], templo: ['rDungchen', 'rSinosKoshi'] },
  indiano: { name: 'Indiano', icon: '🪔', theme: 'indiano', leads: ['rBansuri', 'rSitar', 'santoor', 'sarangi'], soft: ['santoor', 'rSinosMao'], pads: ['tanpura', 'rHarmonio'], bowls: ['rSinosMao'], kits: ['tabla', 'kirtan'], nature: ['fonte', 'rio', 'passaros'], chants: ['rKirtan'], templo: ['rSinosRishikesh', 'rSinosDelhi'] },
  nativo: { name: 'Indígena / xamânico', icon: '🪶', theme: 'indigena', leads: ['flautaNativa', 'rFlautaBambu'], soft: ['rOcarina'], pads: ['coroGrave'], bowls: [], kits: ['xama', 'frameReal', 'maraca'], nature: ['fogo', 'noite', 'vento'], chants: ['rTamborMao'] },
  andino: { name: 'Andino', icon: '🏔️', theme: 'indigena', leads: ['rFlautaPa', 'quena', 'siku'], soft: ['rUkulele'], pads: ['padEspacial'], bowls: [], kits: ['bongo', 'maraca'], nature: ['vento', 'rio'], chants: [],
    subs: 'Charango → ukulele real (substituto mais próximo).' },
  africano: { name: 'Africano', icon: '🌍', theme: 'africano', leads: ['rKora', 'rBalafon', 'rKalimba'], soft: ['rKalimba', 'rMarimba'], pads: ['padEspacial'], bowls: [], kits: ['maosReal', 'cerimonial'], nature: ['noite', 'fogo', 'rio'], chants: [],
    subs: 'Mbira → kalimba real (substituto). Kora e balafon são gravações reais.' },
  celta: { name: 'Celta', icon: '☘️', theme: 'celta', leads: ['rFlautaDoce', 'rHarpaCelta', 'rViolino', 'rGaitaFoles'], soft: ['rHarpaCelta', 'rLira'], pads: ['rCordas'], bowls: [], kits: ['tambReal'], nature: ['vento', 'rio', 'fogo'], chants: [], },
  arabe: { name: 'Árabe / deserto', icon: '🏜️', theme: 'arabe', leads: ['sarod', 'rFlautaBambu'], soft: ['rKhim', 'santoor'], pads: ['coroGrave'], bowls: [], kits: ['darbuka'], nature: ['vento', 'fogo', 'fonte'], chants: [],
    subs: 'Oud → sarod (sintetizado); ney → flauta de bambu real; qanun → khim real (substitutos).' },
  brasileiro: { name: 'Brasileiro', icon: '🇧🇷', theme: 'brasileiro', leads: ['rViolaoNylon', 'rFlauta', 'rSanfona'], soft: ['rUkulele', 'rMarimba'], pads: ['padEspacial'], bowls: [], kits: ['pandeiroReal', 'tambReal'], nature: ['sabia', 'passaros', 'rio', 'chuva'], chants: [] },
  igreja: { name: 'Sacro / gnóstico', icon: '✨', theme: 'orquestra', temaNome: 'Sacro', leads: ['rCello', 'rViolino'], soft: ['rHarpa', 'rSinosTub'], pads: ['rCoroVoz', 'rOrgaoTubos'], bowls: ['rSinosTub'], kits: [], nature: ['fogo', 'chuva'], chants: ['rOrgaoIgreja'] },
  espacial: { name: 'Espacial / cósmico', icon: '🪐', theme: 'ambiente', leads: ['rVibArco', 'celesta', 'synth'], soft: ['rTacas', 'rGlock'], pads: ['rPadNewAge', 'padEspacial', 'rPadCoral'], bowls: ['rTacas'], kits: [], nature: [], chants: [] },
};

// ---------------------------------------------------------------- D) sons de fundo (só gravações reais)
export const SONS = {
  chuva: { name: 'Chuva', icon: '🌧️', ids: ['rChuvaTelha', 'rChuvaJanela'] },
  tempestade: { name: 'Tempestade', icon: '⛈️', ids: ['rTempestade'] },
  rio: { name: 'Rio / riacho', icon: '🏞️', ids: ['rRio', 'rRiacho'] },
  mar: { name: 'Mar', icon: '🌊', ids: ['rOndas'] },
  fonte: { name: 'Fonte / água', icon: '⛲', ids: ['rFonteJardim', 'rAguaFio'] },
  vento: { name: 'Vento', icon: '🍃', ids: ['rVentoArbustos', 'rVento', 'rVentoCapim'] },
  bambu: { name: 'Bambuzal', icon: '🎍', ids: ['rBambuzal'] },
  fogo: { name: 'Lareira / fogueira', icon: '🔥', ids: ['rLareira', 'rFogueira'] },
  passaros: { name: 'Pássaros', icon: '🐦', ids: ['rPassarosFloresta'], generico: true },
  sabia: { name: 'Sabiá', icon: '🎶', ids: ['rSabia'] },
  noite: { name: 'Noite com grilos', icon: '🦗', ids: ['rNoiteVerao', 'rGrilos'] },
  sapos: { name: 'Sapos', icon: '🐸', ids: ['rRa'] },
  sinos: { name: 'Sinos de vento', icon: '🎐', ids: ['rSinosKoshi'] },
  cafe: { name: 'Café', icon: '☕', ids: ['rCafeCalmo', 'rCafeMovimentado', 'rCafeToquio'] },
  biblioteca: { name: 'Biblioteca', icon: '📚', ids: ['rBibliotecaSilenciosa', 'rBibliotecaLeitura'] },
};

// quantidade de elementos: quanto "cabe" na música ao mesmo tempo
export const ELEMENTOS = {
  minimo: { name: 'Mínimo (bem vazio)', leads: 1, soft: false, bowls: false, nature: 1, dens: 0.45, presenca: 0.5, leadDb: -4 },
  pouco: { name: 'Poucos', leads: 2, soft: false, bowls: true, nature: 2, dens: 0.7, presenca: 0.75, leadDb: -2 },
  medio: { name: 'Médio', leads: 2, soft: true, bowls: true, nature: 2, dens: 1, presenca: 1, leadDb: 0 },
  rico: { name: 'Rico (bem cheio)', leads: 3, soft: true, bowls: true, nature: 3, dens: 1.15, presenca: 1, leadDb: 0 },
};
// frequências (uso estético; binaural só funciona com fones)
export const FREQ_TIPOS = { nenhuma: 'Nenhuma', tom: 'Tom puro', binaural: 'Binaural (fones)', isocronico: 'Isocrônico', ambos: 'Binaural + isocrônico' };
export const ONDAS = {
  delta: { name: 'Delta (2 Hz)', hz: 2 }, theta: { name: 'Theta (6 Hz)', hz: 6 }, alfa: { name: 'Alfa (10 Hz)', hz: 10 },
  beta: { name: 'Beta (16 Hz)', hz: 16 }, gama: { name: 'Gama (40 Hz)', hz: 40 },
  descer: { name: 'Jornada: alfa → theta → delta', seq: [10, 8, 6, 4, 3, 2] }, subir: { name: 'Jornada: theta → alfa → beta', seq: [6, 8, 10, 12, 14, 16] },
  livre: { name: 'Outra (Hz)', hz: null },
};
export const NOTAS_PT = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
export const VOLUMES = { auto: 'Automático (pelo objetivo)', '-14': 'Alto (−14 LUFS)', '-16': 'Equilibrado (−16)', '-18': 'Suave (−18)', '-20': 'Baixo (−20)', '-24': 'Bem baixo para dormir (−24)' };
export const BATIDAS = { auto: 'Automático', sem: 'Sem batida', suave: 'Suave', marcada: 'Marcada' };
export const VOZES = { auto: 'Automático', sem: 'Sem cantos', com: 'Com cantos reais' };

// ---------------------------------------------------------------- receitas prontas
export const RECIPES = [
  { id: 'deep-sleep', name: 'Sono profundo', icon: '🌙', a: { objetivo: 'sono', estilo: 'ambient', cultura: 'nenhuma', sons: ['chuva', 'vento'], batida: 'sem', vozes: 'sem', minutos: 60, afinacao: 440 } },
  { id: 'cozy', name: 'Aconchego', icon: '🛋️', a: { objetivo: 'relax', estilo: 'piano', cultura: 'nenhuma', sons: ['chuva', 'fogo'], batida: 'sem', vozes: 'sem', minutos: 30, afinacao: 440 } },
  { id: 'tibetan', name: 'Meditação tibetana', icon: '☸️', a: { objetivo: 'meditacao', estilo: 'drone', cultura: 'tibetano', sons: ['vento', 'sinos'], batida: 'sem', vozes: 'auto', minutos: 30, afinacao: 440 } },
  { id: 'mantra', name: 'Meditação com mantra', icon: '🕉️', a: { objetivo: 'mantra', estilo: 'tradicional', cultura: 'indiano', sons: ['fonte'], batida: 'sem', vozes: 'com', minutos: 30, afinacao: 432 } },
  { id: 'deep-focus', name: 'Foco profundo', icon: '🎯', a: { objetivo: 'foco', estilo: 'ambient', cultura: 'nenhuma', sons: ['chuva'], batida: 'suave', vozes: 'sem', minutos: 60, afinacao: 440 } },
  { id: 'study-lofi', name: 'Estudo lo-fi', icon: '📚', a: { objetivo: 'estudo', estilo: 'lofi', cultura: 'nenhuma', sons: ['chuva'], batida: 'suave', vozes: 'sem', minutos: 60, afinacao: 440 } },
  { id: 'jazz-lounge', name: 'Jazz lounge', icon: '☕', a: { objetivo: 'cafe', estilo: 'jazz', cultura: 'nenhuma', sons: ['cafe', 'chuva'], batida: 'suave', vozes: 'sem', minutos: 60, afinacao: 440 } },
  { id: 'nature', name: 'Natureza ambiente', icon: '🌳', a: { objetivo: 'relax', estilo: 'acustico', cultura: 'brasileiro', sons: ['passaros', 'rio', 'sabia'], batida: 'sem', vozes: 'sem', minutos: 30, afinacao: 440 } },
  { id: 'japan', name: 'Paisagem japonesa', icon: '🎋', a: { objetivo: 'spa', estilo: 'tradicional', cultura: 'japones', sons: ['bambu', 'fonte'], batida: 'sem', vozes: 'sem', minutos: 30, afinacao: 440 } },
  { id: 'space', name: 'Espaço cinematográfico', icon: '🪐', a: { objetivo: 'contemplacao', estilo: 'cinematico', cultura: 'espacial', sons: [], batida: 'sem', vozes: 'sem', minutos: 30, afinacao: 440 } },
];

export const DEFAULT_ANSWERS = { objetivo: 'relax', estilo: 'auto', cultura: 'auto', sons: ['auto'], batida: 'auto', vozes: 'auto', minutos: 30, afinacao: 440,
  elementos: 'auto', bpm: 'auto', volume: 'auto', freqTipo: 'nenhuma', onda: 'theta', ondaHz: 6, portadora: 'auto', portadoraHz: 200, freqNivel: 'baixo', extra: '' };

// ---------------------------------------------------------------- memória de combinações
const HIST_KEY = 'brisa-receitas-usadas';
export function loadHistory() { try { return JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch { return []; } }
export function remember(combo) {
  try { const h = loadHistory().filter((x) => x !== combo); h.unshift(combo); localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(0, 40))); } catch { /* sem armazenamento */ }
}

// ---------------------------------------------------------------- motor
const uniq = (a) => [...new Set(a.filter(Boolean))];
/** Texto curto que descreve as respostas (para a IA dar título e descrição). */
export function describeAnswers(a, brief) {
  const P = PURPOSES[a.objetivo] || PURPOSES.relax;
  return `${P.name}; estilo ${STYLES[brief?._estilo]?.name || a.estilo}; cultura ${CULTURES[brief?._cultura]?.name || a.cultura}; ${brief?.minutos || a.minutos} minutos`;
}

/**
 * Transforma as respostas do questionário num briefing para compose().
 * Sorteia o que ficou em "automático" dentro das regras do objetivo e evita repetir
 * combinações recentes (history = lista de combinações já usadas).
 */
export function buildBrief(ans, { seed = Date.now(), history = [], extra = null } = {}) {
  const a = { ...DEFAULT_ANSWERS, ...ans };
  const P = PURPOSES[a.objetivo] || PURPOSES.relax;
  const notas = [];
  // o texto extra pode ajustar respostas antes de montar (ex.: "bem minimalista", "60 bpm", "binaural theta")
  const tx = ' ' + norm(a.extra) + ' ';
  if (tx.trim()) {
    if (/minimalista|poucos elementos|bem vazio|pouquissim|quase nada|bem simples/.test(tx)) a.elementos = 'minimo';
    else if (/bem cheio|muitos elementos|rico em camadas/.test(tx)) a.elementos = 'rico';
    const bm = tx.match(/(\d{2,3}) ?bpm/); if (bm) a.bpm = +bm[1];
    if (/\bsem (batida|bateria|percuss)/.test(tx)) a.batida = 'sem';
    if (/\bsem (canto|voz|vozes|mantra)/.test(tx)) a.vozes = 'sem';
    if (/binaural/.test(tx) && /isocron/.test(tx)) a.freqTipo = 'ambos'; else if (/binaural/.test(tx)) a.freqTipo = 'binaural'; else if (/isocron/.test(tx)) a.freqTipo = 'isocronico';
    const on = tx.match(/\b(delta|theta|teta|alfa|alpha|beta|gama|gamma)\b/);
    if (on) { a.onda = { teta: 'theta', alpha: 'alfa', gamma: 'gama' }[on[1]] || on[1]; if (a.freqTipo === 'nenhuma') a.freqTipo = 'binaural'; }
  }
  const E = ELEMENTOS[a.elementos] || ELEMENTOS[P.elementos] || ELEMENTOS.medio;
  let best = null;
  // até 8 tentativas para fugir de uma combinação já usada
  for (let tryN = 0; tryN < 8; tryN++) {
    const r = rngOf(seed + tryN * 7919);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const shuffle = (arr) => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
    let estilo = a.estilo === 'auto' || !STYLES[a.estilo] ? pick(P.estilos) : a.estilo;
    const cultura = a.cultura === 'auto' || !CULTURES[a.cultura] ? pick(P.culturas) : a.cultura;
    if (estilo === 'tradicional' && cultura === 'nenhuma') estilo = 'ambient';
    const St = STYLES[estilo], Cu = CULTURES[cultura];
    const ok = (i) => !P.forbid.includes(i);
    const theme = Cu.theme || St.theme || 'ambiente';
    // instrumentos: a cultura dá a cor; o estilo, a forma
    const cu = cultura !== 'nenhuma';
    const cl = shuffle(Cu.leads || []).filter(ok), sl = shuffle(St.leads).filter(ok);
    // com cultura: o primeiro solista é da cultura; o segundo, do estilo (se o estilo não for "tradicional")
    const leadPool = uniq(cu ? (estilo === 'tradicional' ? cl : [cl[0], sl[0], ...cl.slice(1), ...sl.slice(1)]) : sl);
    const nLeads = Math.min(leadPool.length, P.leads, E.leads);
    const leads = leadPool.slice(0, nLeads);
    const softPool = uniq([...(cu ? Cu.soft || [] : []), ...St.soft]).filter((i) => ok(i) && !leads.includes(i));
    const padPool = uniq([...(cu ? Cu.pads || [] : []), ...St.pads]).filter(ok);
    const instrumentos = leads.map((inst) => ({ inst, papel: 'lead' }));
    if (softPool.length && P.dens >= 0.24 && E.soft) instrumentos.push({ inst: pick(softPool), papel: 'soft' });
    if (padPool.length) instrumentos.push({ inst: cu && Cu.pads?.length ? Cu.pads[0] : pick(padPool), papel: 'pad' });
    const bowlPool = uniq([...(cu ? Cu.bowls || [] : []), ...St.bowls]).filter((i) => ok(i) && !instrumentos.some((x) => x.inst === i));
    if (bowlPool.length && E.bowls && (P.bowls || estilo === 'drone' || cultura === 'tibetano')) instrumentos.push({ inst: pick(bowlPool), papel: 'bowl' });

    // sons de fundo
    const sonsAuto = !Array.isArray(a.sons) || a.sons.includes('auto');
    let sons = sonsAuto ? uniq(shuffle(uniq([...(cu ? Cu.nature || [] : []), ...P.sons])).slice(0, Math.min(E.nature, P.goal === 'foco' ? 1 : 3))) : a.sons.filter((s) => SONS[s]);
    const barrados = sons.filter((s) => P.forbidSons.includes(s));
    if (barrados.length && sonsAuto) sons = sons.filter((s) => !barrados.includes(s));
    const natureza = sons.map((s) => { const S = SONS[s]; return { id: pick(S.ids), distante: ['passaros', 'sabia', 'sinos', 'noite'].includes(s), generico: !!S.generico }; });

    // cantos (gravações reais)
    const wantChant = a.vozes === 'com' || (a.vozes === 'auto' && P.chants > 0 && r() < P.chants);
    let canto = null;
    if (wantChant && a.vozes !== 'sem') {
      const pool = cu && Cu.chants?.length ? Cu.chants : ['rMongesJapao', 'rCantoNepal', 'rKirtan'];
      canto = pick(pool);
      natureza.push({ id: canto, distante: true });
      // mantra: um som de templo da mesma cultura entra de vez em quando
      if (a.objetivo === 'mantra' && cu && Cu.templo?.length) natureza.push({ id: pick(Cu.templo), distante: true });
    }

    // batidas
    let bat = a.batida === 'auto' ? P.beatDefault : a.batida;
    let batidas = null;
    if (bat !== 'sem') {
      const ritual = cu && Cu.kits?.length ? Cu.kits : [];
      const groove = St.kits || [];
      if (P.beats === 'nunca' && a.batida !== 'auto' && !['meditacao', 'mantra', 'yoga'].includes(a.objetivo)) {
        notas.push(`Para ${P.name.toLowerCase()} as batidas atrapalham, então a música ficou sem batida.`); bat = 'sem';
      } else {
        const kits = P.beats === 'nunca' ? ritual : (groove.length ? groove : ritual);
        if (kits.length) {
          const kit = pick(kits);
          const bx = bat === 'marcada' || P.beats === 'sim' ? St.baixo : null;
          batidas = { kit, db: bat === 'marcada' ? -22 : P.beats === 'nunca' ? -29 : -25, baixo: bx ? bx[0] : null, baixoPat: bx ? bx[1] : null };
        } else if (a.batida !== 'auto') notas.push('Este estilo e esta cultura não têm uma percussão que combine; a música ficou sem batida.');
      }
    }

    const bpm = Number.isFinite(+a.bpm) && a.bpm !== 'auto' && +a.bpm > 0 ? Math.max(40, Math.min(140, Math.round(+a.bpm))) : Math.round(P.bpm[0] + r() * (P.bpm[1] - P.bpm[0]));
    const tom = [2, 9, 7, 0, 4, 5, 10][Math.floor(r() * 7)];
    const combo = [a.objetivo, estilo, cultura, ...leads.slice().sort(), batidas?.kit || '-', canto || '-'].join('|');
    const brief = {
      titulo: `${P.name} · ${cu && estilo === 'tradicional' ? Cu.name : St.name + (cu ? ' · ' + Cu.name : '')}`, minutos: Math.max(1, Math.min(120, +a.minutos || 30)), objetivo: P.goal, tom, afinacao: +a.afinacao === 432 ? 432 : 440,
      droneHz: [], droneFaixa: null, camadasHz: [], natureza, instrumentos, reverb: P.reverb, eco: P.goal === 'sono' || P.goal === 'meditacao' ? 0.28 : null,
      batidas, tema: theme, drone: P.drone || estilo === 'drone', arco: true,
      ajustes: { name: P.name, bpm, dens: +(P.dens * (St.dens || 1) * E.dens).toFixed(2), section: P.section, reverb: P.reverb, endFade: P.endFade },
      arranjo: { presenca: E.presenca, leadDb: E.leadDb, segundaVoz: E.soft },
      loud: a.volume === 'auto' || !Number.isFinite(+a.volume) ? P.loud : +a.volume,
      freq: freqOf(a), soFrequencias: estilo === 'frequencias',
      temaNome: Cu.temaNome || (cu ? Cu.name : null),
      _estilo: estilo, _cultura: cultura, _combo: combo,
    };
    best = brief;
    if (!history.includes(combo)) break;
  }
  const Cu = CULTURES[best._cultura];
  if (Cu.subs && best._estilo !== 'frequencias') notas.push(Cu.subs);
  if (Number.isFinite(+a.bpm) && a.bpm !== 'auto' && (+a.bpm < P.bpm[0] - 8 || +a.bpm > P.bpm[1] + 8)) notas.push(`Você pediu ${a.bpm} BPM; para ${P.name.toLowerCase()} o comum é ${P.bpm[0]} a ${P.bpm[1]}. Usei o que você pediu.`);
  if (extra) applyExtra(best, extra, tx, notas, a);
  if (a.sons?.some((s) => P.forbidSons.includes(s))) notas.push(`Você escolheu ${a.sons.filter((s) => P.forbidSons.includes(s)).map((s) => SONS[s].name.toLowerCase()).join(', ')}, que costuma atrapalhar ${P.name.toLowerCase()}. Mantive, mas bem ao fundo.`);
  if (best.batidas && P.beats === 'nunca') notas.push('A percussão ficou ritual e bem baixa, como pede este objetivo.');
  const fundo = new Set((a.sons || []).filter((s) => P.forbidSons.includes(s)).flatMap((s) => SONS[s].ids));
  for (const n of best.natureza) if (fundo.has(n.id)) n.distante = true;
  return { brief: best, notas };
}

/** Prompt curto para a IA só dar nome, título e descrição (os sons já foram escolhidos pelas regras). */
export function buildRecipePrompt(brief, resumo) {
  return `Você cria títulos para vídeos longos de música ambiente no YouTube, em português do Brasil.
Música: ${brief.ajustes?.name || ''}; clima ${resumo.tema}; ${Math.round(resumo.duracao / 60)} minutos; ${resumo.bpm} BPM; tom ${resumo.tom}.
Sons: ${resumo.natureza.join(', ') || 'nenhum'}. Instrumentos: ${resumo.instrumentos.join(', ')}.
Não prometa cura nem efeitos médicos; frequências são só estética. Seja honesto e atraente.
Responda APENAS com JSON: {"titulo":"nome curto e bonito","titulo_youtube":"...","descricao_youtube":"2 a 4 frases","tags":["..."]}`;
}

const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Frequências pedidas no questionário → { tipo, beats: [Hz por trecho], portadora: Hz | null, nivel }. */
function freqOf(a) {
  if (!a.freqTipo || a.freqTipo === 'nenhuma') return null;
  const O = ONDAS[a.onda] || ONDAS.theta;
  const beats = O.seq ? O.seq : [O.hz ?? Math.max(0.5, Math.min(45, +a.ondaHz || 6))];
  let portadora = null;
  if (a.portadora === 'hz') portadora = Math.max(40, Math.min(1500, +a.portadoraHz || 200));
  else if (/^n\d+$/.test(a.portadora || '')) portadora = { midi: +a.portadora.slice(1) };
  return { tipo: a.freqTipo, beats, onda: a.onda, portadora, nivel: a.freqNivel || 'baixo' };
}

const SEM = { chuva: /chuva|tempestade/, rio: /\brio|riacho/, mar: /\bmar\b|ondas/, fonte: /fonte|agua/, vento: /vento/, bambu: /bambu/, fogo: /fogo|lareira|fogueira/,
  passaros: /passaro|aves|pardal|sabia/, noite: /grilo|noite|inseto/, sapos: /sapo|\bra\b/, sinos: /sinos/, cafe: /cafe/, biblioteca: /biblioteca/ };
/** Soma o texto extra ao briefing: sons e instrumentos citados entram, "sem X" tira, números (Hz, tom, 432) valem. */
function applyExtra(b, x, tx, notas, a = {}) {
  const got = [];
  // v1.90: batida pedida no texto vale (antes era ignorada e só ficavam os sons automáticos, ex.: vento)
  if (x.batidas && typeof x.batidas === 'object') {
    b.batidas = { ...x.batidas };
    if (x.batidas.lenta && !(Number.isFinite(+a.bpm) && a.bpm !== 'auto' && +a.bpm > 0)) b.ajustes = { ...(b.ajustes || {}), bpm: Math.max(44, Math.round((b.ajustes?.bpm || 60) - 8)) };
    got.push('batida ' + (x.batidas.lenta ? 'lenta ' : '') + (x.batidas.semGrave ? 'sem grave forte' : 'pedida no texto'));
    // pediu só a batida (sem citar sons nem instrumentos): tira o que o app escolheria sozinho
    if (!(x.natureza || []).length && !(x.instrumentos || []).length) {
      const sonsAuto = !Array.isArray(a.sons) || a.sons.includes('auto');
      if (sonsAuto && a.vozes !== 'com') b.natureza = [];
      b.instrumentos = [];
      b.drone = false;
      got.push('só a batida, sem sons e instrumentos automáticos');
    }
  }
  for (const [k, re] of Object.entries(SEM)) {
    const m = tx.match(new RegExp('\\bsem (o |a |os |as )?(' + re.source + ')'));
    if (!m) continue;
    const before = b.natureza.length;
    b.natureza = b.natureza.filter((n) => !SONS[k].ids.includes(n.id) && !(k === 'passaros' && /^r(Passaros|Sabia|Pardais|Amanhecer|Floresta)/.test(n.id)));
    if (b.natureza.length < before) got.push('tirei ' + SONS[k].name.toLowerCase());
  }
  if (/\bsem (drone|zumbido)/.test(tx)) { b.drone = false; got.push('sem drone'); }
  if (/\bsem (melodia|instrumento)/.test(tx)) { b.instrumentos = b.instrumentos.filter((i) => i.papel === 'pad'); got.push('sem melodia'); }
  for (const n of x.natureza || []) if (!b.natureza.some((y) => y.id === n.id)) { b.natureza.push(n); got.push('+ ' + n.id.replace(/^r/, '')); }
  const cited = (x.instrumentos || []);
  if (cited.length) {
    const leads = cited.filter((i) => i.papel === 'lead' || i.papel === 'soft');
    if (leads.length) b.instrumentos = [...leads.map((i, k) => ({ inst: i.inst, papel: k === 0 || i.papel === 'lead' ? 'lead' : 'soft' })), ...b.instrumentos.filter((i) => i.papel !== 'lead' && i.papel !== 'soft')];
    for (const i of cited.filter((i) => i.papel === 'pad' || i.papel === 'bowl')) {
      b.instrumentos = b.instrumentos.filter((y) => y.papel !== i.papel || i.papel === 'bowl');
      if (!b.instrumentos.some((y) => y.inst === i.inst)) b.instrumentos.push(i);
    }
    got.push('instrumentos citados no texto entraram no lugar dos sugeridos');
  }
  if (x.droneHz?.length) { b.droneHz = x.droneHz; b.drone = true; }
  if (x.droneFaixa) { b.droneFaixa = x.droneFaixa; b.drone = true; }
  if (x.camadasHz?.length) b.camadasHz = x.camadasHz;
  if (x.afinacao === 432) b.afinacao = 432;
  if (x.tom !== null && x.tom !== undefined) b.tom = x.tom;
  if (x.reverb !== null && x.reverb !== undefined) b.reverb = x.reverb;
  if (x.eco !== null && x.eco !== undefined) b.eco = x.eco;
  if (/(\d+)\s*(min|minutos?|h\b|horas?)/.test(tx)) b.minutos = x.minutos;
  if (got.length) notas.push('Do seu texto: ' + got.join('; ') + '.');
}
