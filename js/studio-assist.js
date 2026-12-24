// Brisa Lab Studio — assistente do Estúdio: monta um padrão completo (instrumentos, notas, ritmo,
// velocidade e escala) a partir de "para que é" + "estilo", em linguagem simples.
import { INSTRUMENTS } from './audio/music.js';
import { KITS, THEMES, notesFromAuto } from './audio/instruments.js';
import { CULTURES, PURPOSES } from './recipes.js';
import { rng } from './audio/dsp.js';
import { availableTypes } from './audio/inst-types.js';

// objetivo → como a música se comporta (sem termos técnicos na interface)
export const GOALS = {
  dormir: { name: 'Dormir', icon: '🌙', dica: 'Bem lento, poucas notas, sem batida.', bpm: [50, 58], dens: 0.18, space: 0.85, lead: ['gotas', 'lenta'], leadVol: 0.55, pad: 'lenta', padVol: 0.4, bells: false, bass: null, drums: null, calm: true, modern: { leads: ['rPiano', 'rHarpa', 'rVibArco'], pads: ['rPadNewAge', 'padEspacial'], theme: 'ambiente', scale: 'lydian' } },
  meditar: { name: 'Meditar', icon: '🧘', dica: 'Nota contínua de fundo, toques longos e espaçados.', bpm: [52, 62], dens: 0.25, space: 0.85, lead: ['lenta', 'gotas'], leadVol: 0.6, pad: 'drone', padVol: 0.45, bells: true, bass: null, drums: null, calm: true, modern: { leads: ['rHang', 'rVibArco', 'rFlautaBambu'], soft: ['rTacas', 'rSinosMao'], pads: ['rPadArco', 'padEspacial'], theme: 'meditacao', scale: 'penta' } },
  relaxar: { name: 'Relaxar', icon: '🌿', dica: 'Leve e acolhedor, melodia espaçada.', bpm: [58, 68], dens: 0.32, space: 0.65, lead: ['melodia', 'lenta'], leadVol: 0.65, pad: 'acordes', padVol: 0.4, bells: true, bass: null, drums: null, calm: true, modern: { leads: ['rPiano', 'rViolaoNylon', 'rHarpa'], soft: ['rKalimba', 'rVibra'], pads: ['rPadNewAge', 'rCordas'], theme: 'meditacao', scale: 'major' } },
  transe: { name: 'Transe / xamânico', icon: '🌀', dica: 'Tambor constante e repetitivo, nota grave contínua.', bpm: [108, 120], dens: 0.45, space: 0.7, lead: ['ostinato', 'melodia'], leadVol: 0.55, pad: 'drone', padVol: 0.5, bells: false, bass: null, drums: 'transe', modern: { leads: ['rHang', 'flautaNativa'], pads: ['coroGrave', 'padEscuro'], kits: ['frameReal', 'xama'], theme: 'indigena', scale: 'minorPenta' } },
  sensual: { name: 'Romântico / sensual', icon: '🌹', dica: 'Lento e envolvente, baixo macio e batida leve.', bpm: [66, 78], dens: 0.4, space: 0.5, lead: ['melodia'], leadVol: 0.6, pad: 'acordes', padVol: 0.45, bells: false, bass: 'baixo', drums: 'suave', swing: 0.35, modern: { leads: ['rSax', 'rRhodes', 'rViolaoNylon'], pads: ['rRhodes', 'rPadNewAge'], kits: ['jazzReal', 'cajonReal'], basses: ['rContrabaixo', 'rBaixo'], theme: 'jazz', scale: 'dorian' } },
  estudar: { name: 'Estudar / focar', icon: '📚', dica: 'Lo-fi tranquilo: acordes, baixo e batida suave e constante.', bpm: [72, 84], dens: 0.42, space: 0.35, lead: ['gotas', 'melodia'], leadVol: 0.5, pad: 'acordes', padVol: 0.55, bells: false, bass: 'baixo', drums: 'suave', swing: 0.5, modern: { leads: ['rVibra', 'rPiano', 'rKalimba'], pads: ['rRhodes', 'rPiano'], kits: ['boombapReal'], basses: ['rBaixo', 'rContrabaixo'], theme: 'hiphop', scale: 'minor' } },
  yoga: { name: 'Yoga', icon: '🤸', dica: 'Fluido, com percussão de mão bem baixinha.', bpm: [60, 72], dens: 0.3, space: 0.7, lead: ['melodia', 'lenta'], leadVol: 0.6, pad: 'drone', padVol: 0.45, bells: true, bass: null, drums: 'mao', modern: { leads: ['rHang', 'rBansuri', 'rVibArco'], soft: ['rKalimba'], pads: ['tanpura', 'rPadArco'], kits: ['maosReal', 'frameReal'], theme: 'meditacao', scale: 'penta' } },
  // v2.1: músicas para qualquer assunto, não só para relaxar
  cancao: { name: 'Canção / música completa', icon: '🎤', dica: 'Melodia marcante, acordes, baixo e bateria.', bpm: [88, 108], dens: 0.6, space: 0.3, lead: ['melodia'], leadVol: 0.7, pad: 'acordes', padVol: 0.55, bells: false, bass: 'baixo', drums: 'banda', modern: { leads: ['poPiano', 'poPluck', 'rkClean'], pads: ['poPiano', 'poSynth', 'rkAcoustic'], kits: ['popBase', 'popAcustico', 'rockBasico'], basses: ['poBass', 'poSynBass'], theme: 'acustico', scale: 'major' } },
  festa: { name: 'Festa / dançar', icon: '🎉', dica: 'Animada, com batida forte e grave presente.', bpm: [118, 128], dens: 0.65, space: 0.25, lead: ['melodia', 'ostinato'], leadVol: 0.65, pad: 'acordes', padVol: 0.55, bells: false, bass: 'baixo', drums: 'banda', modern: { leads: ['elPluck', 'poPluck', 'poBrass'], pads: ['elStab', 'poSynth', 'elPianoHouse'], kits: ['popQuatro', 'disco', 'house'], basses: ['elHouseBass', 'poSlap'], theme: 'eletro', scale: 'minor' } },
  treino: { name: 'Treino / energia', icon: '💪', dica: 'Rápida e forte, para correr ou malhar.', bpm: [132, 146], dens: 0.7, space: 0.2, lead: ['ostinato', 'melodia'], leadVol: 0.65, pad: 'acordes', padVol: 0.5, bells: false, bass: 'baixo', drums: 'banda', modern: { leads: ['piSuper', 'rkLead', 'piTrance'], pads: ['piSuper', 'rkCrunch', 'piGate'], kits: ['edm', 'rockPesado', 'trance'], basses: ['piBass', 'rkBassDrive'], theme: 'synthwave', scale: 'minor' } },
  trilha: { name: 'Trilha de vídeo / jogo', icon: '🎮', dica: 'Cria clima para uma cena, abertura ou jogo.', bpm: [84, 112], dens: 0.5, space: 0.5, lead: ['melodia', 'ostinato'], leadVol: 0.65, pad: 'acordes', padVol: 0.55, bells: true, bass: 'baixo', drums: 'banda', modern: { leads: ['cnHorn', 'cnStrings', 'poPluck'], pads: ['cnStringsSoft', 'cnChoirPad', 'elPad'], soft: ['cnGlock', 'cnHarp'], kits: ['epico', 'trailer', 'popBase'], basses: ['cnCello', 'cnSub'], theme: 'cinema', scale: 'minor' } },
};

// estilos com nomes simples (usa as culturas do questionário)
export const STYLES = {
  moderno: { name: 'Moderno / neutro', icon: '✨' },
  lofi: { name: 'Lo-fi hip hop', icon: '🎧', pack: { lofi: true, theme: 'hiphop', leads: ['lfPiano', 'lfGuitar', 'lfVibra', 'lfSax', 'lfTrumpet', 'lfKalimba', 'lfFlute', 'lfNylon'], pads: ['lfRhodes', 'lfPianoFelt', 'lfRhodesSynth', 'lfGuitar'],
    soft: ['lfKalimba', 'lfMusicBox', 'lfVibra', 'lfHarp'], basses: ['lfBass', 'lfBassE', 'lfSub'], kits: ['lofiDusty', 'lofiLazy', 'boombap90', 'chillhop', 'jazzhop', 'lofiEstalo', 'lofiHalf'], calmKits: ['lofiLeve', 'lofiHalf', 'lofiSintetico'], subs: 'Pacote lo-fi: instrumentos com som de fita e vinil, bateria real com balanço humano.' } },
  jazz: { name: 'Jazz de café', icon: '🎷', pack: { band: true, swing: 0.6, bpmRange: [80, 112], theme: 'jazz', leads: ['jzSax', 'jzTrumpet', 'jzPiano', 'jzGuitar', 'jzClarinet', 'jzVibra', 'jzTrombone'], pads: ['jzPianoSoft', 'jzRhodes', 'jzGuitar', 'jzOrgan'],
    soft: ['jzVibra', 'jzPianoSoft'], basses: ['jzBass'], kits: ['jazzSwing', 'jazzBrush', 'latinJazz'], calmKits: ['jazzBalada', 'jazzBrush'], subs: 'Pacote jazz: piano, sax e contrabaixo com bateria real de escovinha e ride.' } },
  bossa: { name: 'Bossa nova', icon: '🌴', pack: { band: true, swing: 0, bpmRange: [68, 92], theme: 'brasileiro', leads: ['bsFlute', 'jzSax', 'jzPianoSoft', 'bsVoices', 'jzClarinet', 'jzVibra'], pads: ['bsViolao', 'jzRhodes', 'bsStrings'],
    soft: ['jzVibra', 'bsFlute'], basses: ['jzBass', 'jzBassE'], kits: ['bossaNova', 'sambaCancao', 'bossaLeve'], calmKits: ['bossaLeve', 'bossaNova'], subs: 'Pacote bossa: violão de nylon, flauta e baixo com aro, chimbal e ganzá reais.' } },
  trap: { name: 'Trap', icon: '💎', pack: { band: true, swing: 0, bpmRange: [130, 148], theme: 'trap', leads: ['tpBell', 'tpFlute', 'tpPluck', 'tpPiano', 'tpPizz'], pads: ['tpPad', 'tpChoir', 'tpStrings', 'tpPiano'],
    soft: ['tpBell', 'tpPizz'], basses: ['tp808', 'tp808D'], kits: ['trapDark', 'trapBounce', 'drill', 'trapChill'], calmKits: ['trapChill'], subs: 'Pacote trap: 808 grave, chimbal com rolos e sinos brilhantes.' } },
  rnb: { name: 'R&B', icon: '🌙', pack: { band: true, swing: 0.3, bpmRange: [64, 88], theme: 'jazz', leads: ['rbLead', 'rbGuitar', 'jzSax', 'rbRhodes'], pads: ['rbRhodes', 'rbPad', 'rbGuitar'],
    soft: ['jzVibra', 'tpBell'], basses: ['rbBass', 'tpSub'], kits: ['rnbSlow', 'neoSoul', 'rnb2000'], calmKits: ['rnbSlow'], subs: 'Pacote R&B: Rhodes com chorus, baixo macio e batida de estalo.' } },
  synthwave: { name: 'Synthwave (anos 80)', icon: '🌆', pack: { band: true, swing: 0, bpmRange: [92, 118], theme: 'synthwave', leads: ['swLead', 'swEP', 'swBell', 'swBrass'], pads: ['swPad', 'swStrings', 'swChoir', 'swEP'],
    soft: ['swBell', 'swArp'], basses: ['swBass'], kits: ['sw80', 'swDrive', 'sw808', 'synthPop'], calmKits: ['swLento', 'vapor'], subs: 'Pacote synthwave: sintetizadores anos 80, baixo pulsante e caixa gigante.' } },
  cinema: { name: 'Cinema / épico', icon: '🎬', pack: { band: true, swing: 0, bpmRange: [64, 86], theme: 'cinema', leads: ['cnHorn', 'cnStrings', 'cnPiano', 'cnChoir', 'cnCello'], pads: ['cnStringsSoft', 'cnChoirPad', 'cnBowPad', 'cnChoir'],
    soft: ['cnHarp', 'cnGlock', 'cnBell'], basses: ['cnCello', 'cnSub'], kits: ['epico', 'trailer', 'marcha', 'tensao'], calmKits: ['coracao', 'magico'], subs: 'Pacote cinema: cordas, trompas e coro reais com tambores épicos.' } },
  reggaePack: { name: 'Reggae', icon: '🌞', pack: { band: true, swing: 0.15, bpmRange: [66, 82], theme: 'reggae', leads: ['rgMelodica', 'rgHorns', 'rgPiano'], pads: ['rgOrgan', 'rgSkank', 'rgPiano'],
    soft: ['afKalimba'], basses: ['rgBass', 'rgSub'], kits: ['oneDrop', 'rockers', 'steppers', 'dubLento'], calmKits: ['dubLento', 'oneDrop'], subs: 'Pacote reggae: órgão bubble, guitarra no contratempo, baixo grave e bateria one drop real.' } },
  afroPack: { name: 'Afrobeat / afro', icon: '🪘', pack: { band: true, swing: 0.08, bpmRange: [98, 116], theme: 'africano', leads: ['afSax', 'afGuitar', 'afBalafon', 'afKora', 'afTrumpet'], pads: ['afPad', 'rgOrgan', 'afHighlife'],
    soft: ['afKalimba', 'afKora'], basses: ['afBass', 'afLog'], kits: ['afrobeat', 'afroPop', 'amapiano', 'highlife'], calmKits: ['highlife', 'afroPop'], subs: 'Pacote afro: guitarra afro, sax, balafon e percussão real (congas, bongôs, shekere).' } },
  sambaPack: { name: 'Samba / pagode', icon: '🪇', pack: { band: true, swing: 0.12, bpmRange: [86, 102], theme: 'brasileiro', leads: ['brFlauta', 'brClarinete', 'brCavaco', 'brTrombone'], pads: ['brCavaco', 'brViolao', 'brRhodes'],
    soft: ['brViolao', 'brFlauta'], basses: ['brViolao7', 'brBaixo'], kits: ['sambaRaiz', 'pagode', 'partidoAlto', 'sambaCuica'], calmKits: ['partidoAlto', 'mpbLeve'], subs: 'Pacote samba: cavaquinho, violão 7 cordas e percussão real (surdo, pandeiro, tamborim, repique e cuíca).' } },
  mpbPack: { name: 'MPB', icon: '🎶', pack: { band: true, swing: 0.05, bpmRange: [70, 90], theme: 'brasileiro', leads: ['brPiano', 'brFlauta', 'brRhodes'], pads: ['brViolao', 'brRhodes', 'brCordas'],
    soft: ['brViolao', 'brCordas'], basses: ['brBaixo'], kits: ['mpbLeve', 'partidoAlto'], calmKits: ['mpbLeve'], subs: 'Pacote MPB: violão de aço, piano, Rhodes e cordas com percussão leve.' } },
  forroPack: { name: 'Forró / baião', icon: '🪗', pack: { band: true, swing: 0.06, bpmRange: [78, 116], theme: 'brasileiro', leads: ['brSanfona', 'brFlauta'], pads: ['brSanfona', 'brViolao'],
    soft: ['brFlauta'], basses: ['brBaixo'], kits: ['baiao', 'xote'], calmKits: ['xote'], subs: 'Pacote forró: sanfona, zabumba e triângulo reais.' } },
  gospelPack: { name: 'Gospel / louvor', icon: '🙏', pack: { band: true, swing: 0, bpmRange: [62, 84], theme: 'louvor', leads: ['gsPiano', 'gsShimmer', 'gsEGuitar', 'gsRhodes'], pads: ['gsPad', 'gsPianoAmb', 'gsGuitar', 'gsOrgan', 'gsChoirPad'],
    soft: ['gsPianoAmb', 'gsChoirPad', 'gsShimmer'], basses: ['gsBass'], kits: ['worship', 'louvorAcustico', 'gospelShuffle', 'worshipLento'], calmKits: ['worshipLento', 'louvorAcustico'], subs: 'Pacote louvor: piano, pad de adoração, coral, órgão e bateria real com viradas.' } },
  rockPack: { name: 'Rock', icon: '🎸', pack: { band: true, swing: 0, bpmRange: [96, 126], theme: 'rock', leads: ['rkLead', 'rkClean', 'rkPiano'], pads: ['rkCrunch', 'rkAcoustic', 'rkOrgan'],
    soft: ['rkAcoustic', 'rkPiano', 'rkClean'], basses: ['rkBass', 'rkBassDrive'], kits: ['rockBasico', 'rockPesado', 'punkPop', 'rockViradas'], calmKits: ['baladaRock', 'rockBasico'], subs: 'Pacote rock: guitarras crunch e distorcida, baixo de rock e bateria acústica real.' } },
  indiePack: { name: 'Indie', icon: '🎧', pack: { band: true, swing: 0, bpmRange: [86, 122], theme: 'rock', leads: ['rkClean', 'rkSynth', 'rkGlock', 'rkTrem'], pads: ['rkJangle', 'rkTrem', 'rkStrings'],
    soft: ['rkGlock', 'rkTrem', 'rkStrings'], basses: ['rkBass'], kits: ['indie', 'indieDanca', 'tonsIndie', 'meioTempo'], calmKits: ['meioTempo', 'baladaRock'], subs: 'Pacote indie: guitarra brilhante, tremolo, glockenspiel e bateria real.' } },
  classicoPack: { name: 'Piano solo / clássico', icon: '🎹', pack: { band: true, swing: 0, bpmRange: [58, 80], theme: 'classica', leads: ['clGrand', 'clViolino', 'clFlauta', 'clIntimo'], pads: ['clGrand', 'clIntimo', 'clQuarteto', 'clCravo'],
    soft: ['clIntimo', 'clHarpa', 'clCelesta'], basses: ['clCello'], noDrums: true, kits: [], calmKits: [], subs: 'Pacote clássico: piano de concerto, cravo, quarteto de cordas, violino e violoncelo reais, sem bateria.' } },
  housePack: { name: 'House / deep house', icon: '🎛️', pack: { band: true, swing: 0.08, bpmRange: [116, 126], theme: 'eletro', leads: ['elPluck', 'elVox', 'elPianoHouse', 'elBell'], pads: ['elRhodes', 'elPianoHouse', 'elStab', 'elPad', 'elOrgan'],
    soft: ['elPad', 'elChill', 'elBell'], basses: ['elHouseBass', 'elDeepBass'], kits: ['house', 'deepHouse', 'techHouse', 'techno', 'progressivo'], calmKits: ['deepHouse', 'chillout'], subs: 'Pacote house: bumbo reto, palmas, chimbal aberto no contratempo, piano/Rhodes e baixo de house.' } },
  eletroChillPack: { name: 'Eletrônica chill', icon: '🌙', pack: { band: true, swing: 0.12, bpmRange: [92, 110], theme: 'eletro', leads: ['elPluck', 'elBell', 'elVox'], pads: ['elChill', 'elPad', 'elRhodes'],
    soft: ['elChill', 'elBell', 'elPad'], basses: ['elDeepBass'], kits: ['chillout', 'garage'], calmKits: ['chillout'], subs: 'Pacote eletrônica chill: pads suaves, pluck, sinos FM e batida downtempo.' } },
  dnbPack: { name: 'Drum & bass', icon: '⚡', pack: { band: true, swing: 0, bpmRange: [164, 174], theme: 'eletro', leads: ['elLead', 'elPianoHouse', 'elArp'], pads: ['elPad', 'elArp', 'elStab'],
    soft: ['elPad', 'elChill'], basses: ['elReese', 'elHouseBass'], kits: ['dnb'], calmKits: ['dnb'], subs: 'Pacote drum & bass: baixo reese, pads, piano e bateria quebrada rápida.' } },
  popPack: { name: 'Pop', icon: '🎤', pack: { band: true, swing: 0, bpmRange: [92, 122], theme: 'acustico', leads: ['poPluck', 'poLead', 'poPiano', 'poVox'], pads: ['poPiano', 'poSynth', 'poGuitar'],
    soft: ['poVox', 'poStrings'], basses: ['poSynBass', 'poBass'], kits: ['popBase', 'popQuatro', 'popAcustico', 'kpop'], calmKits: ['popBalada', 'popAcustico'], subs: 'Pacote pop: piano brilhante, sintetizadores, baixo redondo e palmas.' } },
  discoPack: { name: 'Disco / funk soul', icon: '🪩', pack: { band: true, swing: 0.05, bpmRange: [100, 122], theme: 'jazz', leads: ['poStrings', 'poBrass', 'jzSax'], pads: ['poGuitar', 'poClav', 'elRhodes'],
    soft: ['poStrings', 'elRhodes'], basses: ['poSlap'], kits: ['disco', 'funkSoul'], calmKits: ['funkSoul'], subs: 'Pacote disco: guitarra ritmada, cordas, metais e baixo que anda.' } },
  funkPack: { name: 'Funk brasileiro', icon: '🔥', pack: { band: true, swing: 0, bpmRange: [128, 150], theme: 'trap', leads: ['baFlauta', 'baPluck'], pads: ['elStab', 'baTecla'],
    soft: ['baMarimba', 'baPluck'], basses: ['baGrave'], kits: ['funkBaile', 'funk150', 'funkMandela'], calmKits: ['funkBaile'], subs: 'Pacote funk: tamborzão, flautinha e grave forte.' } },
  sertanejoPack: { name: 'Sertanejo', icon: '🤠', pack: { band: true, swing: 0, bpmRange: [78, 104], theme: 'acustico', leads: ['baSanfona', 'baGuitar', 'baViola'], pads: ['baViolao', 'baViola'],
    soft: ['baViola', 'poStrings'], basses: ['baBaixo'], kits: ['sertanejo', 'vaneira', 'modao'], calmKits: ['modao'], subs: 'Pacote sertanejo: violão de aço, viola, sanfona e bateria com ganzá.' } },
  piseiroPack: { name: 'Piseiro', icon: '🪗', pack: { band: true, swing: 0, bpmRange: [144, 158], theme: 'synthwave', leads: ['baSanfona', 'baTecla'], pads: ['baTecla', 'baSanfona'],
    soft: ['baMarimba'], basses: ['baSub'], kits: ['piseiro'], calmKits: ['piseiro'], subs: 'Pacote piseiro: sanfona, teclado e batida de paredão.' } },
  reggaetonPack: { name: 'Reggaeton / latina', icon: '💃', pack: { band: true, swing: 0, bpmRange: [88, 100], theme: 'synthwave', leads: ['baPluck', 'baFlauta', 'baTrompete'], pads: ['baPluck', 'baPiano', 'elPad'],
    soft: ['baMarimba'], basses: ['baSub', 'baBaixo'], kits: ['reggaeton', 'dancehall', 'salsa', 'cumbia'], calmKits: ['reggaeton'], subs: 'Pacote latino: dembow, pluck, metais e percussão real.' } },
  edmPack: { name: 'EDM / trance', icon: '⚡', pack: { band: true, swing: 0, bpmRange: [126, 140], theme: 'synthwave', leads: ['piTrance', 'piSuper', 'elPluck'], pads: ['piSuper', 'piGate', 'elPad'],
    soft: ['elPad', 'elBell'], basses: ['piBass', 'piAcid'], kits: ['edm', 'trance', 'hardstyle'], calmKits: ['chillout'], subs: 'Pacote EDM: supersaw, baixo no contratempo e bumbo reto.' } },
  dubstepPack: { name: 'Dubstep', icon: '👾', pack: { band: true, swing: 0, bpmRange: [138, 146], theme: 'cinema', leads: ['piScream', 'elPluck'], pads: ['piSuper', 'elPad'],
    soft: ['elBell', 'elPad'], basses: ['piWobble'], kits: ['dubstep', 'breakbeat'], calmKits: ['dubstep'], subs: 'Pacote dubstep: baixo wobble, caixa em meio-tempo e sintetizador agressivo.' } },
  metalPack: { name: 'Metal', icon: '🤘', pack: { band: true, swing: 0, bpmRange: [120, 160], theme: 'cinema', leads: ['meLead'], pads: ['meGuitar'],
    soft: ['cnChoir', 'rkStrings'], basses: ['meBass'], kits: ['metal', 'thrash', 'breakdown'], calmKits: ['breakdown'], subs: 'Pacote metal: guitarras distorcidas, bumbo duplo e solo.' } },
  countryPack: { name: 'Country / folk americano', icon: '🪕', pack: { band: true, swing: 0.08, bpmRange: [92, 120], theme: 'acustico', leads: ['coFiddle', 'coTwang', 'coBanjo'], pads: ['coGuitar', 'coBanjo'],
    soft: ['coTwang', 'rkGlock'], basses: ['poBass'], kits: ['country', 'countryBalada'], calmKits: ['countryBalada'], subs: 'Pacote country: banjo, violão, rabeca e batida de trem.' } },
  oriental: { name: 'Oriental (japonês)', icon: '🎋', c: 'japones' },
  chines: { name: 'Chinês', icon: '🏮', c: 'chines' },
  hindu: { name: 'Hindu / indiano', icon: '🪔', c: 'indiano' },
  tibetano: { name: 'Tibetano', icon: '☸️', c: 'tibetano' },
  andino: { name: 'Andino', icon: '🏔️', c: 'andino' },
  indigena: { name: 'Indígena', icon: '🪶', c: 'nativo' },
  egipcio: { name: 'Egípcio / árabe', icon: '🏜️', c: 'arabe' },
  celta: { name: 'Celta', icon: '☘️', c: 'celta' },
  africano: { name: 'Africano', icon: '🌍', c: 'africano' },
  brasileiro: { name: 'Brasileiro', icon: '🇧🇷', c: 'brasileiro' },
  sacro: { name: 'Sacro / igreja', icon: '⛪', c: 'igreja' },
  cosmico: { name: 'Cósmico', icon: '🪐', c: 'espacial' },
};

const DRONES = new Set(['tanpura', 'coroGrave', 'padEscuro', 'didg', 'monocordio', 'harmonium', 'rHarmonio', 'rOrgaoTubos', 'rDungchen']);
const has = (id) => !!INSTRUMENTS[id];
const clean = (s) => String(s || '').replace(/^🎙️\s*/, '');

/**
 * Monta um padrão a partir do objetivo e do estilo.
 * makeInst(inst, key) e makeKit(kit, bars, fill) criam canais no formato do estúdio.
 */
export const SPEEDS = { auto: 'A IA escolhe', lento: 'Lento', medio: 'Médio', animado: 'Animado' };
const typeOfInst = (id) => availableTypes().find((t) => t.insts.includes(id));
const PADS = new Set(['rPadNewAge', 'rPadArco', 'rPadCoral', 'coro', 'pad', 'padEspacial', 'rCordas', 'cordas', 'rCoroVoz', 'synth', 'rOrgaoTubos', 'orgao', 'orgaoIgreja', 'harmonium', 'rHarmonio']);
const SOFT = new Set(['sinos', 'metalofones', 'meditativos']);
/** Papel de um instrumento escolhido pela pessoa (para a IA saber o que ele toca). */
function roleOf(id, first) {
  const t = typeOfInst(id);
  if (t?.bass) return 'Grave';
  if (t?.drone || DRONES.has(id)) return 'Nota de fundo';
  if (PADS.has(id)) return 'Acordes de fundo';
  if (!first && SOFT.has(t?.id)) return 'Enfeites';
  return first ? 'Melodia' : 'Segunda voz';
}

/**
 * opções da pessoa (tudo opcional; o que ficar vazio a IA escolhe):
 *   insts: instrumentos escolhidos · count: quantos instrumentos (sem contar a percussão)
 *   drums: 'auto' | 'sim' | 'nao' · speed: 'auto' | 'lento' | 'medio' | 'animado'
 */
export function assistPattern(goalId, styleId, { seed = Date.now(), makeInst, makeKit, name, insts = [], count = null, drums = 'auto', speed = 'auto' } = {}) {
  const G = GOALS[goalId] || GOALS.relaxar;
  const St = STYLES[styleId] || STYLES.moderno;
  const C = St.pack || (St.c ? CULTURES[St.c] : null);
  const LF = !!(St.pack?.lofi || St.pack?.band);
  const PSW = St.pack?.swing ?? 0.5;
  const PBPM = St.pack?.bpmRange || [70, 92];
  const r = rng(seed >>> 0);
  const pick = (arr) => (arr && arr.length ? arr[Math.floor(r() * arr.length)] : null);
  const forbid = new Set(G.calm ? PURPOSES.sono.forbid : []);
  const ok = (list) => (list || []).filter((i) => has(i) && !forbid.has(i));
  const M = G.modern;
  const theme = C?.theme && THEMES[C.theme] ? C.theme : M.theme;
  const scale = C?.theme ? THEMES[theme].scale : M.scale;
  const key = pick([0, 2, 4, 5, 7, 9]);
  const SP = { lento: [52, 64], medio: [68, 84], animado: [92, 116] }[speed];
  const bpm = Math.round(SP ? SP[0] + r() * (SP[1] - SP[0]) : G.bpm[0] + r() * (G.bpm[1] - G.bpm[0]));
  const bars = 4;
  const base = { key, scale, bpm, bars, theme, dens: G.dens };
  const ch = [];
  const fill = (c, pat, oct, vol, role, dens = G.dens) => {
    const notes = notesFromAuto({ ...base, inst: c.inst, pat, oct, dens, seed: Math.floor(r() * 1e9) });
    c.notes = notes.map((nt) => ({ s: nt.s, n: nt.n, d: Math.min(nt.d, bars * 16 - nt.s), v: Math.min(1, nt.v) }));
    c.base = 60 + key + 12 * oct;
    c.vol = vol; c.role = role;
    return c;
  };
  const chosen = (insts || []).filter(has);
  if (chosen.length) {
    // instrumentos escolhidos pela pessoa: cada um ganha o papel que combina com ele
    let hasLead = false;
    chosen.forEach((id) => {
      const role = roleOf(id, !hasLead);
      if (role === 'Melodia') hasLead = true;
      const c = makeInst(id, key);
      if (role === 'Grave') fill(c, G.bass || 'baixo', -1, 0.55, role);
      else if (role === 'Nota de fundo') fill(c, 'drone', -1, G.padVol, role, Math.min(G.dens, 0.4));
      else if (role === 'Acordes de fundo') fill(c, G.pad === 'drone' ? 'lenta' : G.pad, -1, G.padVol, role, Math.min(G.dens, 0.4));
      else if (role === 'Enfeites') fill(c, 'gotas', 1, 0.4, role, 0.18);
      else if (role === 'Melodia') fill(c, pick(G.lead), 0, G.leadVol, role);
      else fill(c, pick(['lenta', 'arpejo', 'dedilhado']), 0, G.leadVol * 0.7, role, G.dens * 0.7);
      ch.push(c);
    });
  } else {
    // melodia principal
    const lead = pick(ok(C?.leads)) || pick(ok(M.leads)) || 'rPiano';
    ch.push(fill(makeInst(lead, key), pick(G.lead), 0, G.leadVol, 'Melodia'));
    // fundo (pad ou nota contínua)
    const padId = pick(ok(C?.pads)) || pick(ok(M.pads));
    if (padId) {
      const isDrone = G.pad === 'drone' || DRONES.has(padId);
      ch.push(LF ? fill(makeInst(padId, key), 'acordes', -1, Math.max(0.5, G.padVol), 'Acordes de fundo', 0.5) : fill(makeInst(padId, key), isDrone ? 'drone' : G.pad, -1, G.padVol, isDrone ? 'Nota de fundo' : 'Acordes de fundo', Math.min(G.dens, 0.4)));
    }
    // enfeites (sinos, kalimba…)
    if (G.bells || (count && count > ch.length)) {
      const soft = pick(ok(C?.soft).filter((i) => i !== lead)) || pick(ok(M.soft).filter((i) => i !== lead)) || pick(ok(['rKalimba', 'rSinosMao', 'rVibra', 'rHarpa']).filter((i) => i !== lead));
      if (soft) ch.push(fill(makeInst(soft, key), 'gotas', 1, 0.4, 'Enfeites', 0.18));
    }
    // grave
    if (G.bass || LF || (count && count > ch.length && !G.calm)) {
      const b = pick(ok(C?.basses)) || pick(ok(M.basses)) || 'rBaixo';
      if (has(b)) ch.push(fill(makeInst(b, key), G.bass || 'baixo', -1, 0.55, 'Grave'));
    }
  }
  // completa até a quantidade pedida (sem repetir instrumento) ou corta o que sobrar
  if (count) {
    const used = new Set(ch.map((c) => c.inst));
    const extra = ok([...(C?.leads || []), ...(C?.soft || []), ...(M.leads || []), ...(M.soft || []), ...(C?.pads || []), ...(M.pads || []), 'rHarpa', 'rKalimba', 'rVibArco', 'rFlautaBambu', 'rCordas']).filter((i) => !used.has(i));
    while (ch.length < count && extra.length) {
      const id = extra.splice(Math.floor(r() * extra.length), 1)[0]; used.add(id);
      const role = roleOf(id, false);
      const c = makeInst(id, key);
      if (role === 'Nota de fundo') fill(c, 'drone', -1, G.padVol * 0.8, role, 0.3);
      else if (role === 'Acordes de fundo') fill(c, 'lenta', -1, G.padVol * 0.8, role, 0.3);
      else if (role === 'Grave') fill(c, 'baixo', -1, 0.5, role);
      else fill(c, pick(['gotas', 'lenta', 'arpejo']), r() < 0.5 ? 1 : 0, 0.42, role === 'Melodia' ? 'Segunda voz' : role, Math.max(0.15, G.dens * 0.6));
      ch.push(c);
    }
    if (ch.length > count) ch.splice(Math.max(count, chosen.length));
  }
  // ritmo
  const wantDrums = drums === 'sim' ? true : drums === 'nao' ? false : C?.noDrums ? false : !!G.drums || LF;
  if (wantDrums) {
    const kits = ((LF && G.calm ? C.calmKits : C?.kits) || []).filter((k) => KITS[k]);
    let kit = pick(kits) || pick(M.kits || ['maosReal', 'frameReal']) || 'frameReal';
    if (G.drums === 'suave' && !kits.length && M.kits) kit = pick(M.kits);
    const k = makeKit(kit, bars, true);
    if (G.drums === 'transe') {
      // batida constante em colcheias, com acento no tempo forte
      const main = k.pieces[0];
      k.notes = [];
      for (let s = 0; s < bars * 16; s += 2) k.notes.push({ s, drum: main, v: s % 4 === 0 ? 0.85 : 0.55 });
      k.pieces = [main, ...k.pieces.slice(1)];
    } else if (LF) {
      for (const nt of k.notes) nt.v = Math.min(1, nt.v * (G.calm ? 0.65 : 0.85));
      k.human = 1;
    } else if (G.drums === 'mao' || G.drums === 'suave' || !G.drums) {
      for (const nt of k.notes) nt.v = Math.min(nt.v, 0.6);
    }
    k.vol = LF ? (G.calm ? 0.45 : 0.65) : G.drums === 'banda' ? 0.65 : G.drums === 'transe' ? 0.7 : G.drums === 'mao' || !G.drums ? 0.35 : 0.5;
    k.role = 'Ritmo';
    ch.push(k);
  }
  const fbpm = !LF || speed !== 'auto' ? bpm : G.calm ? Math.max(PBPM[0] - 8, Math.min(PBPM[0] + 4, bpm)) : Math.max(PBPM[0], Math.min(PBPM[1], bpm + 8));
  const nomeStyle = St.name.split(' (')[0].split(' /')[0];
  return {
    name: name || `${G.name.split(' /')[0]} · ${nomeStyle}`,
    bpm: fbpm, bars, key, scale, theme, swing: LF ? PSW : G.swing || 0, space: G.space, tune: 440, ch,
    resumo: `${ch.map((c) => `${c.role}: ${clean(c.name)}`).join(' · ')}. Velocidade ${fbpm} BPM.` + (C?.subs ? ' ' + C.subs : ''),
  };
}
