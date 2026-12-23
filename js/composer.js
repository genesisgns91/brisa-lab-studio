// Brisa Lab Studio — Compositor: transforma um pedido em texto numa linha do tempo completa.
// 1) entende o pedido (leitura local por palavras-chave + IA opcional que escolhe do catálogo)
// 2) monta o arranjo de forma determinística: seções, camadas, entradas/saídas suaves,
//    um único tom e afinação para tudo, efeitos e volumes por papel de cada som.
// Todo o áudio continua sendo gerado por código no aparelho.
import { SOUNDS, defaultParams } from './audio/nature.js';
import { INSTRUMENTS } from './audio/music.js';
import { THEMES, KITS, instFromPreset } from './audio/instruments.js';
import { newSoundClip, newInstClip, newFxClip, newId, unitLen } from './audio/timeline.js';

const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const KEY_PT = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const clamp = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
const SOUND_IDS = new Set(SOUNDS.map((s) => s.id));

// ---------------------------------------------------------------- catálogo por papel
// papel do som na composição → nível, efeitos e forma de entrar
const NATURE_ROLE = (id) => {
  const g = SOUNDS.find((s) => s.id === id)?.group;
  if (g === 'Pássaros') return 'aves';
  if (g === 'Sapos e rãs' || g === 'Insetos' || g === 'Animais') return 'bichos';
  if (g === 'Sinos') return 'sinos';
  return 'base'; // chuva, água, vento, fogo, ruídos
};

const SPOT = new Set(['canto', 'canto2', 'templo', 'trompa', 'orgao', 'om', 'gongo']);
// palavras → sons (a primeira regra que casar vence para cada família)
const NATURE_RULES = [
  [/cafe(teria|zinho)? (movimentad|cheio)|cafeteria movimentad/, 'rCafeMovimentado', 'cafe'],
  [/toquio|cafe japones/, 'rCafeToquio', 'cafe'],
  [/\bcafeteria\b|\bcafe\b(?! da manha)|coffee shop/, 'rCafeCalmo', 'cafe'],
  [/sala de leitura/, 'rBibliotecaLeitura', 'biblioteca'],
  [/biblioteca/, 'rBibliotecaSilenciosa', 'biblioteca'],
  [/cabana de retiro|sala de meditacao/, 'rSalaMeditacao', 'sala'],
  [/chuva (muito )?(leve|fina|suave|espacad)|garoa|chuvisco/, 'rChuvaTelha', 'chuva'],
  [/gota(s)? (pingando|das folhas)|pingando/, 'rChuvaTelha', 'chuva'],
  [/chuva (na|de) janela/, 'rChuvaJanela', 'chuva'],
  [/chuva (no|de) telhado/, 'rChuvaTelha', 'chuva'],
  [/chuva forte|tempestade|trovao|trovoes|trovoada/, 'rTempestade', 'chuva'],
  [/chuva/, 'rChuvaTelha', 'chuva'],
  [/bambuza(l|is)|(?<!flauta de |sinos de )bambus?\b/, 'rBambuzal', 'vento'],
  [/capim|campo aberto|pradaria|cerrado/, 'rVentoCapim', 'vento'],
  [/vento (suave )?(nas|sobre|entre)( as)? (folhas|arvores)|folhas ao vento|arbusto/, 'rVentoArbustos', 'vento'],
  [/brisa|(?<!sinos? d[eo]s? |mensageiros? d[eo]s? )vento/, 'rVento', 'vento'],
  [/agua corrente|\brio\b|correnteza|cachoeira|cascata/, 'rRio', 'agua'],
  [/riacho|corrego|lago/, 'rRiacho', 'agua'],
  [/fonte de jardim|chafariz|fonte (grande|de pedra)/, 'rFonteJardim', 'agua'],
  [/fonte|fio de agua|gotas|caverna/, 'rAguaFio', 'agua'],
  [/ondas|\bmar\b|oceano|praia/, 'rOndas', 'mar'],
  [/fogueira|fogo de chao|acampamento/, 'rFogueira', 'fogo'],
  [/lareira|fogo|brasas|vela/, 'rLareira', 'fogo'],
  [/coruja/, 'corujas', 'coruja'],
  [/floresta|mata\b/, 'rFloresta', 'floresta'],
  [/patos?\b|cisnes?/, 'rPatosLago', 'patos'],
  [/roca|fazenda|interior|minas gerais|sitio|bem-te-vi|bem te vi/, 'rAmanhecerMinas', 'aves'],
  [/sabia/, 'rSabia', 'aves'],
  [/pardal|pardais|estorninho/, 'rPardais', 'aves'],
  [/passaro|\baves\b|passarinho|sabia|rouxinol|amanhecer|bem-te-vi/, 'rPassarosFloresta', 'aves'],
  [/noite de verao|noite/, 'rNoiteVerao', 'grilos'],
  [/grilo/, 'rGrilos', 'grilos'],
  [/cigarra/, 'cigarras', 'cigarras'],
  [/sapo|\bras?\b|perereca/, 'rRa', 'sapos'],
  [/baleia/, 'baleias', 'baleia'],
  [/sinos? dos ventos|sinos de vento|mensageiro dos ventos/, 'rSinosKoshi', 'sinosv'],
  // cantos, templos e rituais (gravações reais): entram como camadas que vão e voltam
  [/kirtan|hare krishna|bhajan|mantras? hindu|canto devocional indiano/, 'rKirtan', 'canto'],
  [/monges? (budista|japon|zen)|sutras?|canto budista|canto zen/, 'rMongesJapao', 'canto'],
  [/mongol|canto gutural|monges? tibetan|monges?\b|canto tibetano/, 'rMongesMongolia', 'canto'],
  [/canto em unissono|templo japones/, 'rCantoShitennoji', 'canto'],
  [/canto de mulheres|vozes femininas|nepal/, 'rCantoNepal', 'canto2'],
  [/sinos? de templo|templo hindu|puja|aarti|rishikesh/, 'rSinosRishikesh', 'templo'],
  [/sinos? (da|de) (prece|oracao)/, 'rSinosDelhi', 'templo'],
  [/trompa tibetana|dungchen|trompa/, 'rDungchen', 'trompa'],
  [/tambor (xamanico|de mao|meditativo|ritual)|xamanic|xama\b|tambores/, 'rTamborMao', 'tambor'],
  [/orgao( de igreja)?|igreja|missa/, 'rOrgaoIgreja', 'orgao'],
  [/mantra om|\bom\b|aum/, 'om', 'om'],
  [/gongo|gong\b/, 'gongo', 'gongo'],
  [/ruido marrom/, 'marrom', 'ruido'],
  [/ruido rosa/, 'rosa', 'ruido'],
  [/ruido branco/, 'branco', 'ruido'],
];

// palavras → instrumentos. papel: lead (melodia), soft (segunda voz), bowl (toques espaçados), pad (textura)
const INST_RULES = [
  [/tigelas? (tibetana|do himalaia)|tigelas?\b|singing bowl/, 'tigela', 'bowl', 'tigela'],
  [/tigela de cristal|tacas? de cristal/, 'tigelaCristal', 'bowl', 'cristal'],
  [/handpan|hang( drum)?\b/, 'rHang', 'lead', 'handpan'],
  [/steel tongue|tongue drum/, 'steelTongue', 'lead', 'tongue'],
  [/bansuri/, 'rBansuri', 'lead', 'flauta'],
  [/flauta de bambu|\bney\b/, 'rFlautaBambu', 'lead', 'flauta'],
  [/\bdizi\b|flauta chinesa/, 'rDizi', 'lead', 'dizi'],
  [/\bxiao\b/, 'rXiao', 'lead', 'xiao'],
  [/erhu|violino chines/, 'rErhu', 'lead', 'erhu'],
  [/guzheng|dan tranh|citara/, 'rDanTranh', 'soft', 'citara'],
  [/taisho|koto/, 'rTaisho', 'soft', 'koto'],
  [/\bkhim\b|yangqin|qanun|saltério|salterio/, 'rKhim', 'soft', 'khim'],
  [/\bkora\b/, 'rKora', 'soft', 'kora'],
  [/balafon/, 'rBalafon', 'soft', 'balafon'],
  [/gaita de foles|bagpipe/, 'rGaitaFoles', 'lead', 'gaitafoles'],
  [/tin whistle|flauta doce|flauta irlandesa/, 'rFlautaDoce', 'lead', 'flautadoce'],
  [/harpa celta|harpa irlandesa/, 'rHarpaCelta', 'soft', 'harpa'],
  [/\blira\b/, 'rLira', 'soft', 'lira'],
  [/shakuhachi/, 'shakuhachi', 'lead', 'shaku'],
  [/flauta nativa/, 'flautaNativa', 'lead', 'flauta'],
  [/flauta de pa|zampona|siku/, 'rFlautaPa', 'lead', 'flautapa'],
  [/ocarina/, 'rOcarina', 'lead', 'ocarina'],
  [/flauta/, 'rFlauta', 'lead', 'flauta'],
  [/rhodes|piano eletrico|teclado eletrico/, 'rRhodes', 'soft', 'piano'],
  [/piano/, 'rPiano', 'soft', 'piano'],
  [/harpa/, 'rHarpa', 'soft', 'harpa'],
  [/kalimba/, 'rKalimba', 'soft', 'kalimba'],
  [/celesta|caixinha de musica/, 'caixinhaMusica', 'soft', 'celesta'],
  [/vibrafone/, 'rVibArco', 'soft', 'vibra'],
  [/violoncelo|cello/, 'rCello', 'lead', 'cello'],
  [/violino/, 'rViolino', 'lead', 'violino'],
  [/cordas/, 'rCordas', 'pad', 'cordas'],
  [/sitar/, 'rSitar', 'lead', 'sitar'],
  [/sax/, 'rSax', 'lead', 'sax'],
  [/ukulele|cavaquinho|charango/, 'rUkulele', 'soft', 'cavaco'],
  [/violao (de )?nylon|bossa|violao classico|violao espanhol/, 'rViolaoNylon', 'soft', 'violao'],
  [/violao/, 'rViolao', 'soft', 'violao'],
  [/acordeon|sanfona|acordeao/, 'rSanfona', 'lead', 'acordeon'],
  [/orgao de tubos|orgao de igreja/, 'rOrgaoTubos', 'pad', 'orgaoinst'],
  [/coro|vozes|voz angelical/, 'rCoroVoz', 'pad', 'coro'],
  [/didgeridoo/, 'didg', 'pad', 'didg'],
  [/sinos tubulares/, 'rSinosTub', 'bowl', 'sinostub'],
  [/\bsinos\b(?! (dos|de) vento| tubulares| de templo| da prece| de oracao)/, 'sinos', 'soft', 'sinos'],
  [/harmonio/, 'rHarmonio', 'pad', 'harmonio'],
  [/tanpura/, 'tanpura', 'pad', 'tanpura'],
  [/new age/, 'rPadNewAge', 'pad', 'pad'],
  [/textura|atmosfer|etere|pad\b|espacial/, 'padEspacial', 'pad', 'pad'],
];

// v1.90: batida pedida em texto → um ritmo de verdade (antes "batida" no texto livre não virava batida)
// nomes citados primeiro; depois o clima (meditação, tensão, sem grave forte…)
const BEAT_RULES = [
  [/kirtan|manjira/, 'kirtan'], [/mridangam/, 'mridangam'], [/tabla/, 'tabla'], [/damaru/, 'damaru'],
  [/xama|tambor de moldura|frame drum|tambor ritual/, 'frameReal'], [/taiko/, 'taiko'], [/darbuka|derbak/, 'darbuka'],
  [/cajon/, 'cajonReal'], [/bongo|conga/, 'maosReal'], [/pandeiro/, 'pandeiroReal'], [/maraca|chocalho|shaker/, 'shaker'],
  [/claves|tambor de fenda|madeira/, 'madeira'], [/coracao|batimento/, 'coracao'],
  [/lo-?fi|hip hop|boom ?bap/, 'lofiDusty'], [/trap/, 'trapChill'], [/reggae/, 'oneDrop'], [/house|eletronic/, 'chillout'], [/jazz|escovinha/, 'jazzBrush'],
];
// peças graves (bumbo, surdo, taiko, boom…): evitadas quando a pessoa pede "sem grave forte"
const LOW_PIECE = /kick|boom|taiko|timp|surdo|zabumba|808|ge$|thom|rCTomG|rLTom/i;
const kitHasLow = (k) => KITS[k] ? Object.keys(KITS[k].p[0]).some((x) => LOW_PIECE.test(x)) : false;
/** Escolhe a batida pelo texto (já normalizado). Devolve null se a pessoa não pediu batida. */
export function pickBeat(t, objetivo = 'relax') {
  if (!/(batida|bateria|percuss|lo-?fi|hip hop|tabla|damaru|cajon|darbuka|pandeiro|bongo|conga|mridangam)/.test(t) || /sem (batida|bateria|percuss)/.test(t)) return null;
  const semGrave = /sem (grave|bumbo|peso)|graves? (fraco|leve|suave|baixo)|pouco grave|sem muito grave/.test(t);
  const tensao = /tens(ao|o)|suspense|misteri|sombri|intens/.test(t);
  const lenta = /lent|devagar|arrastad|meio-?tempo/.test(t);
  let kit = null, nomeado = false;
  for (const [re, k] of BEAT_RULES) if (re.test(t) && KITS[k]) { kit = k; nomeado = true; break; }
  if (!kit) {
    const ritual = ['meditacao', 'sono'].includes(objetivo) || /medita|ritual|mantra|xaman/.test(t);
    if (ritual) kit = tensao ? (semGrave ? 'madeira' : 'tensao') : semGrave ? 'damaru' : 'frameReal';
    else kit = tensao ? (semGrave ? 'madeira' : 'trapDark') : semGrave ? 'lofiLeve' : 'lofiDusty';
  }
  return { kit, db: ['meditacao', 'sono'].includes(objetivo) ? -26 : -24, baixo: null, semGrave, tensao, lenta, nomeado, pedido: true };
}

// como cada instrumento costuma soar melhor (padrões e registro)
const INST_STYLE = {
  handpan: { pats: ['gotas', 'arpejo'], oct: [0, -1, 0, 1] },
  rHang: { pats: ['gotas', 'melodia', 'arpejo'], oct: [0, 1, 0] },
  rBansuri: { pats: ['lenta', 'melodia'], oct: [1, 0, 1] },
  rFlautaBambu: { pats: ['lenta', 'melodia'], oct: [1, 0] },
  rDizi: { pats: ['melodia', 'lenta'], oct: [1] },
  rXiao: { pats: ['lenta'], oct: [0, 1] },
  rErhu: { pats: ['lenta', 'melodia'], oct: [0, 1] },
  rDanTranh: { pats: ['cascata', 'gotas'], oct: [0, 1] },
  rTaisho: { pats: ['dedilhado', 'gotas'], oct: [0, 1] },
  rKhim: { pats: ['gotas', 'cascata'], oct: [0, 1] },
  rKora: { pats: ['arpejo', 'gotas'], oct: [0] },
  rBalafon: { pats: ['gotas', 'ostinato'], oct: [0, 1] },
  rGaitaFoles: { pats: ['lenta', 'melodia'], oct: [1] },
  rFlautaDoce: { pats: ['melodia', 'lenta'], oct: [1] },
  rHarpaCelta: { pats: ['arpejo', 'gotas'], oct: [0, 1] },
  rLira: { pats: ['dedilhado', 'gotas'], oct: [0, 1] },
  rRhodes: { pats: ['acordes', 'gotas'], oct: [0] },
  rUkulele: { pats: ['dedilhado'], oct: [0, 1] },
  rViolaoNylon: { pats: ['dedilhado', 'arpejo'], oct: [0] },
  rSanfona: { pats: ['lenta', 'melodia'], oct: [0, 1] },
  rOrgaoTubos: { pats: ['acordes'], oct: [0] },
  rCoroVoz: { pats: ['acordes'], oct: [0] },
  rHarmonio: { pats: ['acordes', 'drone'], oct: [0] },
  rPadNewAge: { pats: ['acordes'], oct: [0] },
  rPadArco: { pats: ['acordes'], oct: [0] },
  rPadCoral: { pats: ['acordes'], oct: [0] },
  steelTongue: { pats: ['gotas', 'arpejo'], oct: [0, 1] },
  bansuri: { pats: ['lenta', 'melodia'], oct: [0, 1, 0] },
  shakuhachi: { pats: ['lenta'], oct: [0] },
  flautaNativa: { pats: ['lenta', 'melodia'], oct: [0, 1] },
  rFlauta: { pats: ['lenta', 'melodia'], oct: [1, 0] },
  rOcarina: { pats: ['lenta', 'melodia'], oct: [0, 1] },
  rPiano: { pats: ['gotas', 'arpejo', 'gotas'], oct: [1, 0, 1, 2] },
  rHarpa: { pats: ['arpejo', 'gotas'], oct: [0, 1] },
  rKalimba: { pats: ['gotas', 'arpejo'], oct: [1, 0] },
  caixinhaMusica: { pats: ['gotas'], oct: [1, 2] },
  rVibArco: { pats: ['lenta', 'gotas'], oct: [0, 1] },
  tigela: { pats: ['gotas'], oct: [0, -1] },
  tigelaCristal: { pats: ['gotas'], oct: [1, 0] },
  rSinosTub: { pats: ['gotas'], oct: [0] },
  padEspacial: { pats: ['acordes'], oct: [0] },
  coro: { pats: ['acordes', 'drone'], oct: [0] },
  rCordas: { pats: ['acordes'], oct: [0] },
  tanpura: { pats: ['drone'], oct: [0] },
  coroGrave: { pats: ['drone'], oct: [0] },
  harmonium: { pats: ['acordes'], oct: [0] },
  orgaoIgreja: { pats: ['acordes'], oct: [0] },
  epiano: { pats: ['acordes'], oct: [0] },
  rViolao: { pats: ['dedilhado', 'gotas'], oct: [0] },
  koto: { pats: ['dedilhado', 'gotas'], oct: [0, 1] },
  rMarimba: { pats: ['gotas', 'arpejo'], oct: [0, 1] },
  santoor: { pats: ['gotas', 'cascata'], oct: [0, 1] },
  synth: { pats: ['arpejo', 'gotas'], oct: [0, 1] },
  celesta: { pats: ['gotas'], oct: [1, 0] },
  rGlock: { pats: ['gotas'], oct: [0, 1] },
  rSinosMao: { pats: ['gotas'], oct: [0] },
  rTacas: { pats: ['lenta'], oct: [0, 1] },
  rViolino: { pats: ['lenta', 'melodia'], oct: [0, 1] },
  rCello: { pats: ['lenta'], oct: [-1, 0] },
  rTrompa: { pats: ['lenta'], oct: [-1] },
  rSitar: { pats: ['melodia', 'lenta'], oct: [0] },
  rVibra: { pats: ['melodia', 'gotas'], oct: [0, 1] },
  rSax: { pats: ['melodia', 'lenta'], oct: [-1, 0] },
};
const styleOf = (inst, role) => INST_STYLE[inst] || (role === 'pad' ? { pats: ['acordes'], oct: [0] } : role === 'bowl' ? { pats: ['gotas'], oct: [0] } : { pats: ['lenta', 'gotas', 'melodia'], oct: [0, 1] });

// ---------------------------------------------------------------- objetivo (clima geral)
const GOALS = {
  sono: { name: 'Sono profundo', bpm: 54, dens: 0.22, theme: 'meditacao', section: 4, reverb: 0.75, nature: 0.24, lead: 0.42, endFade: 120 },
  meditacao: { name: 'Meditação', bpm: 58, dens: 0.3, theme: 'meditacao', section: 4, reverb: 0.7, nature: 0.26, lead: 0.45, endFade: 60 },
  relax: { name: 'Relaxamento', bpm: 62, dens: 0.38, theme: 'ambiente', section: 3, reverb: 0.6, nature: 0.28, lead: 0.48, endFade: 45 },
  foco: { name: 'Foco e estudo', bpm: 66, dens: 0.42, theme: 'ambiente', section: 3, reverb: 0.45, nature: 0.3, lead: 0.42, endFade: 30 },
};

/** Lê o pedido em português e devolve um "briefing" estruturado (sem internet). */
export function parseLocal(text) {
  const t = ' ' + norm(text).replace(/\s+/g, ' ') + ' ';
  const b = { titulo: '', minutos: 10, objetivo: 'relax', tom: null, afinacao: 440, droneHz: [], droneFaixa: null, camadasHz: [], natureza: [], instrumentos: [], reverb: null, eco: null, batidas: false, distantes: [] };
  // duração
  const hm = t.match(/(\d+(?:[.,]\d+)?)\s*(h\b|horas?)/), mm = t.match(/(\d+)\s*(min\b|minutos?)/);
  if (hm) b.minutos = Math.round(parseFloat(hm[1].replace(',', '.')) * 60) + (mm && t.indexOf(mm[0]) > t.indexOf(hm[0]) ? +mm[1] : 0);
  else if (mm) b.minutos = +mm[1];
  b.minutos = clamp(b.minutos, 1, 120, 10);
  // objetivo
  if (/sono|dormir|insonia|adormecer/.test(t)) b.objetivo = 'sono';
  else if (/medita|mantra|chakra|reiki|yoga/.test(t)) b.objetivo = 'meditacao';
  else if (/estud|foco|concentra|trabalh|ler\b|leitura/.test(t)) b.objetivo = 'foco';
  // afinação e frequências
  if (/\b432\b/.test(t)) b.afinacao = 432;
  for (const m of t.matchAll(/entre (\d+(?:[.,]\d+)?) ?(?:hz)? e (\d+(?:[.,]\d+)?) ?hz/g)) {
    const lo = parseFloat(m[1].replace(',', '.')), hi = parseFloat(m[2].replace(',', '.'));
    if (hi < 300) b.droneFaixa = [Math.min(lo, hi), Math.max(lo, hi)];
    else b.camadasHz.push(lo, hi);
  }
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)?) ?hz/g)) {
    const f = parseFloat(m[1].replace(',', '.'));
    if (!(f >= 20 && f <= 2000)) continue;
    if (f < 300) { if (!b.droneFaixa || f < b.droneFaixa[0] || f > b.droneFaixa[1]) b.droneHz.push(f); }
    else b.camadasHz.push(f);
  }
  b.camadasHz = [...new Set(b.camadasHz)].slice(0, 4);
  b.droneHz = [...new Set(b.droneHz)].slice(0, 3);
  b.drone = /drone|zumbido|nota continua|fundo harmonico|tanpura/.test(t) || !!b.droneFaixa || b.droneHz.length > 0;
  // tom pedido ("em ré", "tom de lá")
  const km = t.match(/(?:tom|tonalidade|em) (do|re|mi|fa|sol|la|si)( sustenido| bemol|#)?\b/);
  if (km) { const base = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 }[km[1]]; b.tom = (base + (km[2] ? (/bemol/.test(km[2]) ? 11 : 1) : 0)) % 12; }
  // natureza
  const fam = new Set();
  for (const [re, id, f] of NATURE_RULES) {
    if (fam.has(f)) continue;
    const m = t.match(re); if (!m) continue;
    if (new RegExp('sem ' + m[0].trim().split(' ')[0]).test(t)) continue;
    fam.add(f);
    // modificadores só até a próxima vírgula ou "e" (ex.: "pássaros muito distantes, ...")
    const rest = t.slice(m.index + m[0].length, m.index + m[0].length + 50);
    const cut = rest.search(/[,.;:]| e | com /);
    const near = cut >= 0 ? rest.slice(0, cut) : rest;
    b.natureza.push({ id, distante: /distante|longe|ao fundo|baixinho|abafad/.test(near), generico: id === 'rPassarosFloresta', _at: m.index + (SPOT.has(f) ? 1e4 : 0) });
  }
  // a ordem em que a pessoa citou vale: o primeiro som citado vira a camada principal
  // (cantos, sinos, órgão e gongo não viram fundo contínuo: entram e saem)
  b.natureza.sort((x, y) => x._at - y._at).forEach((n) => delete n._at);
  // instrumentos
  const ifam = new Set();
  for (const [re, inst, role, f] of INST_RULES) {
    if (ifam.has(f) || !INSTRUMENTS[inst]) continue;
    const m = t.match(re); if (!m) continue;
    if (/^ sem /.test(t.slice(Math.max(0, m.index - 5), m.index + 1))) continue;
    ifam.add(f);
    b.instrumentos.push({ inst, papel: role });
  }
  if (/textura|atmosfer|etere/.test(t) && !b.instrumentos.some((i) => i.papel === 'pad')) b.instrumentos.push({ inst: 'padEspacial', papel: 'pad' });
  if (/tibet|budis|himala/.test(t)) b.tema = 'tibetano';
  else if (/indian|raga|india\b|hindu/.test(t)) b.tema = 'indiano';
  else if (/zen|japon|orient/.test(t)) b.tema = 'oriental';
  if (/reverb\w* (ampla|grande|profunda|longa)|reverberacao (ampla|grande|profunda|longa)|catedral/.test(t)) b.reverb = 0.85;
  if (/ecos? (profund|longo|distante)/.test(t) || /\becos?\b/.test(t)) b.eco = 0.32;
  b.batidas = pickBeat(t, b.objetivo) || false;
  // batida lenta: andamento abaixo do normal do objetivo
  if (b.batidas && b.batidas.lenta) b.ajustes = { ...(b.ajustes || {}), bpm: Math.max(46, (GOALS[b.objetivo] || GOALS.relax).bpm - 8) };
  if (b.batidas && b.batidas.tensao && !b.tema) b.tema = 'cinema';
  return b;
}

// ---------------------------------------------------------------- IA (opcional)
export function buildComposerPrompt(text) {
  const groups = {};
  for (const s of SOUNDS) if (!s.hidden) (groups[s.group] ||= []).push(`${s.id}=${s.name.replace('🎙️ ', '')}${s.real ? ' (gravação real)' : ''}`);
  const sounds = Object.entries(groups).filter(([g]) => !['Ruídos', 'Foco', 'Viagem e cidade', 'Frequências'].includes(g)).map(([g, l]) => `${g}: ${l.join('; ')}`).join('\n');
  const insts = Object.entries(INSTRUMENTS).filter(([k]) => k !== 'kit').map(([k, v]) => `${k}=${v.replace('🎙️ ', '')}`).join('; ');
  return `Você é produtor musical especialista em música ambiente para dormir, meditar e relaxar (vídeos longos do YouTube).
Pedido do usuário: """${text}"""
Escolha SOMENTE ids destes catálogos. Para natureza, prefira SEMPRE as gravações reais (ids com prefixo r). Instrumentos com prefixo r também são gravações reais.
SONS NATURAIS:
${sounds}
INSTRUMENTOS: ${insts}
Papéis de instrumento: "lead" (melodia principal, revezam entre seções), "soft" (segunda voz com poucas notas), "bowl" (toques espaçados e longos, como tigelas), "pad" (textura contínua).
BATIDAS (ritmos): ${Object.entries(KITS).map(([k, K]) => `${k}=${K.name}`).join('; ')}
Regras: tudo no mesmo tom; para sono use poucas notas; não invente ids; respeite o que o usuário citou, sem acrescentar coisas que ele não pediu além de no máximo 1 textura; sons "distantes" têm distante=true.
Se o pedido for uma batida/ritmo/percussão, escolha "batida" com o kit que melhor combina (lenta e meditativa = percussão de mão ou ritual; "sem grave forte" = sem bumbo nem tambores graves) e NÃO acrescente sons de natureza nem instrumentos que não foram pedidos. Se não pediu batida, use "batida":null.
Responda APENAS com JSON válido neste formato:
{"titulo":"nome curto e bonito","objetivo":"sono|meditacao|relax|foco","tema":"meditacao|tibetano|indiano|oriental|ambiente","tom":9,"batida":{"kit":"frameReal"},"natureza":[{"id":"chuvaLeve","distante":false,"nivel":0.25}],"instrumentos":[{"inst":"handpan","papel":"lead"}],"reverb":0.8,"eco":0.3,"titulo_youtube":"título atraente e honesto","descricao_youtube":"2 a 4 frases em português, sem promessas médicas","tags":["..."]}`;
}

/** Junta o que a IA escolheu com a leitura local (números e itens citados pela pessoa têm prioridade). */
export function mergeAi(local, j) {
  const b = JSON.parse(JSON.stringify(local));
  if (!j || typeof j !== 'object') return b;
  if (j.titulo) b.titulo = String(j.titulo).slice(0, 70);
  if (GOALS[j.objetivo] && b.objetivo === 'relax') b.objetivo = j.objetivo;
  if (THEMES[j.tema] && !b.tema) b.tema = j.tema;
  if (b.tom === null && Number.isFinite(+j.tom)) b.tom = ((Math.round(+j.tom) % 12) + 12) % 12;
  if (b.reverb === null && Number.isFinite(+j.reverb)) b.reverb = clamp(j.reverb, 0, 1, null);
  if (b.eco === null && Number.isFinite(+j.eco)) b.eco = clamp(j.eco, 0, 0.6, null);
  const famOf = (id) => SOUNDS.find((s) => s.id === id)?.group;
  // batida: só se a pessoa pediu; a IA pode trocar o kit escolhido pelo clima (não o que a pessoa citou pelo nome)
  const jk = j.batida && typeof j.batida === 'object' ? j.batida.kit : null;
  if (local.batidas && KITS[jk] && !local.batidas.nomeado && !(local.batidas.semGrave && kitHasLow(jk))) b.batidas = { ...b.batidas, kit: jk };
  // pedido de batida sem sons nem instrumentos citados: a IA não acrescenta outras coisas (antes podia virar "vento")
  const soBatida = !!local.batidas && !local.natureza.length && !local.instrumentos.length;
  if (soBatida) { j = { ...j, natureza: [], instrumentos: [] }; }
  for (const n of Array.isArray(j.natureza) ? j.natureza : []) {
    if (!SOUND_IDS.has(n?.id) || SOUNDS.find((x) => x.id === n.id)?.hidden || b.natureza.length >= 6) continue;
    const ex = b.natureza.find((x) => x.id === n.id || famOf(x.id) === famOf(n.id));
    if (ex) { if (n.id !== ex.id && famOf(n.id) === famOf(ex.id) && local.natureza.length === 0) ex.id = n.id; if (Number.isFinite(+n.nivel)) ex.nivel = clamp(n.nivel, 0.05, 0.6, null); continue; }
    if (local.natureza.length) continue; // a pessoa listou os sons: não acrescenta outros
    b.natureza.push({ id: n.id, distante: !!n.distante, nivel: Number.isFinite(+n.nivel) ? clamp(n.nivel, 0.05, 0.6, null) : undefined });
  }
  const roles = ['lead', 'soft', 'bowl', 'pad'];
  for (const i of Array.isArray(j.instrumentos) ? j.instrumentos : []) {
    if (!INSTRUMENTS[i?.inst] || i.inst === 'kit') continue;
    if (b.instrumentos.some((x) => x.inst === i.inst)) continue;
    if (local.instrumentos.length && !(roles.includes(i.papel) && i.papel === 'pad' && !b.instrumentos.some((x) => x.papel === 'pad'))) continue;
    if (b.instrumentos.length >= 6) break;
    b.instrumentos.push({ inst: i.inst, papel: roles.includes(i.papel) ? i.papel : 'lead' });
  }
  b.titulo_youtube = String(j.titulo_youtube || '').slice(0, 100);
  b.descricao_youtube = String(j.descricao_youtube || '').slice(0, 900);
  b.tags = Array.isArray(j.tags) ? j.tags.slice(0, 15).map((x) => String(x).slice(0, 30)) : [];
  return b;
}

// ---------------------------------------------------------------- harmonia
const hzToMidi = (f, a4) => 69 + 12 * Math.log2(f / a4);
/** Distância (cents) da frequência até a nota mais próxima da escala no tom. */
function centsOff(f, key, scale, a4) {
  const m = hzToMidi(f, a4);
  let best = 1e9;
  for (let o = -1; o <= 10; o++) for (const iv of scale) { const n = 12 * o + key + iv; best = Math.min(best, Math.abs((m - n) * 100)); }
  return best;
}
const SCALES_IV = { penta: [0, 2, 4, 7, 9], minorPenta: [0, 3, 5, 7, 10], yaman: [0, 2, 4, 6, 7, 9, 11], hirajoshi: [0, 2, 3, 7, 8], lydian: [0, 2, 4, 6, 7, 9, 11], major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], harmMinor: [0, 2, 3, 5, 7, 8, 11], hijaz: [0, 1, 4, 5, 7, 8, 10], blues: [0, 3, 5, 6, 7, 10] };

// ---------------------------------------------------------------- montagem
const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

/**
 * Monta a linha do tempo a partir do briefing.
 * Devolve { tl, resumo, notas } — tl é uma linha do tempo nova (tracks + clips).
 */
export function compose(brief, { seed = Date.now() } = {}) {
  const r = rngOf(seed);
  // o questionário pode ajustar andamento, densidade, seções e final (brief.ajustes)
  const G = { ...(GOALS[brief.objetivo] || GOALS.relax), ...(brief.ajustes || {}) };
  const theme = brief.tema && THEMES[brief.tema] ? brief.tema : G.theme;
  const th = THEMES[theme];
  const scaleName = th.scale in SCALES_IV ? th.scale : 'penta';
  const scale = SCALES_IV[scaleName];
  const a4 = brief.afinacao === 432 ? 432 : 440;
  const notas = [];

  // ---- tom: o pedido manda; senão, a primeira camada de Hz; senão, Lá (sono) / Ré
  let key = brief.tom;
  const layers = (brief.camadasHz || []).filter((f) => f >= 200 && f <= 2000);
  if (key === null || key === undefined) {
    if (layers.length) key = ((Math.round(hzToMidi(layers[0], a4)) % 12) + 12) % 12;
    else if (brief.droneHz?.length) key = ((Math.round(hzToMidi(brief.droneHz[0], a4)) % 12) + 12) % 12;
    else key = brief.objetivo === 'sono' ? 9 : 2;
  }
  const bpm = G.bpm;
  const T = Math.round(clamp(brief.minutos, 1, 120, 10) * 60);

  // ---- drone grave: tônica (+ quinta) dentro da faixa pedida
  const tonicHz = (lo, hi) => {
    const out = [];
    for (let m = 24; m < 72; m++) {
      const f = a4 * Math.pow(2, (m - 69) / 12);
      if (f < lo || f > hi) continue;
      const pc = ((m % 12) + 12) % 12;
      if (pc === key) out.unshift(f); else if (pc === (key + 7) % 12) out.push(f);
    }
    return out;
  };
  let droneFreqs = [];
  if (brief.droneFaixa) droneFreqs = tonicHz(brief.droneFaixa[0], brief.droneFaixa[1]).slice(0, 2);
  for (const f of brief.droneHz || []) if (droneFreqs.length < 3) droneFreqs.push(f);
  if (brief.drone && !droneFreqs.length) droneFreqs = tonicHz(90, 180).slice(0, 2);
  if (droneFreqs.length && brief.droneFaixa) notas.push(`Drone grave em ${droneFreqs.map((f) => f.toFixed(0) + ' Hz').join(' e ')} (tônica${droneFreqs.length > 1 ? ' e quinta' : ''} de ${KEY_PT[key]}, dentro da faixa ${brief.droneFaixa[0]}–${brief.droneFaixa[1]} Hz).`);

  // ---- seções
  const secLen = clamp(G.section * 60, 120, 360, 240);
  const nSec = Math.max(1, Math.round(T / secLen));
  const S = T / nSec;
  const intro = Math.min(75, T * 0.12);
  const X = Math.min(18, S * 0.15); // sobreposição das transições (crossfade)
  // trecho de uma seção (ou de k seções) com crossfade exato de X segundos nas bordas
  const span = (s, k = 1, first = 0) => [s === 0 ? first : s * S - X / 2, s + k >= nSec ? T : (s + k) * S + X / 2];
  // história da música: introdução → desenvolvimento → variação → pausa → retorno → encerramento
  const pauseSec = brief.arco && nSec >= 4 ? Math.min(nSec - 2, Math.round(nSec * 0.6)) : -1;

  // ---- faixas
  const tracks = [];
  const track = (name, color) => { const tr = { id: newId(), name, vol: 1, mute: false, color }; tracks.push(tr); return tr.id; };
  const clips = [];
  // volume alvo de cada bloco em dB RMS (aplicado depois de gerar, medindo o áudio real)
  const LV = new Map();
  const lv = (c, db) => { LV.set(c.id, +db.toFixed(1)); c.vol = +Math.pow(10, (db + 14) / 20).toFixed(3); };
  const dbOf = (x) => 20 * Math.log10(Math.max(1e-3, x));
  const fx = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== 0));
  const rev = clamp(brief.reverb ?? G.reverb, 0, 1, 0.6), eco = clamp(brief.eco ?? 0, 0, 0.6, 0);
  const proj = { key, bpm };
  const instCfg = (inst, pat, dens, oct, bars = 8) => {
    const c = instFromPreset({ name: INSTRUMENTS[inst] || inst, theme, inst, pat, dens, oct, bars }, proj, Math.floor(r() * 1e9));
    if (a4 !== 440) c.tune = a4;
    c.space = Math.max(c.space, 0.55 + rev * 0.4);
    return c;
  };
  const place = (c, start, dur) => { c.start = Math.max(0, start); const u = unitLen(c); c.reps = Math.max(1, Math.ceil(dur / u)); if (Math.abs(c.reps * u - dur) > 0.01) c.dur = dur; clips.push(c); return c; };

  // 1) drone(s) contínuo(s)
  if (droneFreqs.length) {
    const tid = track('Drone', '#b7a6ff');
    droneFreqs.forEach((f, i) => {
      const c = newSoundClip('droneHz', tid, 0);
      c.params = { ...defaultParams('droneHz'), freq: +f.toFixed(2), width: 1.3 };
      c.loopSec = 120; lv(c, i === 0 ? -24 : -29); c.fadeIn = 45; c.fadeOut = G.endFade;
      c.fx = fx({ lp: 0.62, rev: 0.35, revSize: 0.9, width: 1.4 });
      place(c, 0, T);
    });
  }
  // 2) camadas de Hz: revezam entre seções, com entradas e saídas bem longas
  if (layers.length) {
    const tid = track('Frequências', '#7fb8ff');
    const fit = layers.map((f) => ({ f, off: centsOff(f, key, scale, a4) }));
    for (const x of fit) if (x.off > 20) notas.push(`${x.f} Hz fica ${Math.round(x.off)} cents fora da escala de ${KEY_PT[key]} (afinação ${a4} Hz): entra em seções alternadas e mais baixa, para não brigar com a melodia.`);
    for (let s = 0; s < nSec; s++) {
      const x = fit[s % fit.length];
      const [st, end] = span(s, 1, intro * 0.5), dur = end - st;
      const c = newSoundClip('tomSuave', tid, st); c.seed = 1000 + (s % fit.length);
      c.params = { ...defaultParams('tomSuave'), freq: x.f, width: 1.2 };
      c.loopSec = 60; lv(c, x.off > 20 ? -37 : -32);
      c.fadeIn = s === 0 ? Math.min(40, dur * 0.3) : X; c.fadeOut = s === nSec - 1 ? Math.min(G.endFade, dur * 0.4) : X;
      c.fx = fx({ rev: 0.5, revSize: 0.9, high: -3 });
      place(c, st, dur);
    }
  }
  // 3) natureza
  const nat = (brief.natureza || []).filter((n) => SOUND_IDS.has(n.id)).slice(0, 8);
  const baseNat = nat.filter((n) => NATURE_ROLE(n.id) === 'base');
  const otherNat = nat.filter((n) => NATURE_ROLE(n.id) !== 'base');
  baseNat.forEach((n, i) => {
    const nseed = Math.floor(r() * 1e6); // mesma semente em todos os trechos: gera uma vez só
    const tid = track(SOUNDS.find((s) => s.id === n.id).name.replace('🎙️ ', '').split(' ')[0], '#8fd3c7');
    const lvl = (i === 0 ? -27 : -30) + (n.nivel ? dbOf(n.nivel / 0.25) : 0) + (n.distante ? -4 : 0);
    const fxs = fx({ lp: n.distante ? 0.6 : 0.82, low: -2, rev: n.distante ? 0.45 : 0.15, revSize: 0.8 });
    if (i === 0) {
      // camada principal: o tempo todo, com respirações lentas de volume entre seções
      for (let s = 0; s < nSec; s++) {
        const [st, end] = span(s), dur = end - st;
        const c = newSoundClip(n.id, tid, st); c.seed = nseed;
        c.params = { ...defaultParams(n.id), amt: n.distante ? 0.35 : 0.75 };
        c.loopSec = 120; lv(c, lvl + dbOf(0.85 + 0.3 * r()));
        c.fadeIn = s === 0 ? 30 : X; c.fadeOut = s === nSec - 1 ? Math.min(G.endFade, dur * 0.5) : X;
        c.fx = fxs; place(c, st, dur);
      }
    } else {
      // camadas secundárias: entram e saem em seções alternadas (nunca de repente)
      for (let s = i % 2; s < nSec; s += 2) {
        const st = Math.max(intro * 0.4, s * S - X * 2);
        const dur = Math.min(T - st, S + X * 3);
        const c = newSoundClip(n.id, tid, st); c.seed = nseed;
        c.params = { ...defaultParams(n.id), amt: n.distante ? 0.35 : 0.6 };
        c.loopSec = 120; lv(c, lvl);
        c.fadeIn = Math.min(45, dur * 0.3); c.fadeOut = Math.min(s >= nSec - 2 ? G.endFade : 45, dur * 0.35);
        c.fx = fxs; place(c, st, dur);
      }
    }
  });
  otherNat.forEach((n) => {
    const role = NATURE_ROLE(n.id);
    const tid = track(n.generico ? 'Pássaros' : SOUNDS.find((s) => s.id === n.id).name.replace('🎙️ ', '').split(' ')[0], role === 'aves' ? '#ffe08a' : '#9be38f');
    const lvl = (role === 'aves' ? -32 : -31) + (n.nivel ? dbOf(n.nivel / 0.25) : 0) + (n.distante ? -4 : 0);
    // aparições curtas e espaçadas, cada uma com uma variação diferente
    const win = Math.min(S * 0.55, 110);
    for (let s = 0; s < nSec; s++) {
      if (brief.objetivo === 'sono' && s >= nSec - 1 && nSec > 2) break; // no fim, só o essencial
      if (role === 'aves' && s % 2 === 1 && nSec > 3) continue;
      const st = s * S + S * (0.15 + 0.35 * r());
      const dur = Math.min(win, T - st - 5);
      if (dur < 20) continue;
      const vid = n.generico ? ['rPassarosFloresta', 'rPassarosManha', 'rFloresta'][Math.floor(s / 2) % 3] : n.id;
      const c = newSoundClip(vid, tid, st);
      c.params = { ...defaultParams(vid), amt: n.distante ? 0.4 : 0.6, pan: +((r() - 0.5) * 0.8).toFixed(2) };
      c.loopSec = 60; lv(c, lvl);
      c.fadeIn = Math.min(20, dur * 0.35); c.fadeOut = Math.min(25, dur * 0.4);
      c.fx = fx(n.distante || role === 'aves' ? { lp: 0.5, rev: 0.6, revSize: 0.85, low: -4, high: -2 } : { lp: 0.75, rev: 0.3 });
      place(c, st, dur);
    }
  });

  // 4) instrumentos
  const insts = (brief.instrumentos || []).filter((i) => INSTRUMENTS[i.inst]).slice(0, 7);
  const leads = insts.filter((i) => i.papel === 'lead');
  const softs = insts.filter((i) => i.papel === 'soft');
  const bowls = insts.filter((i) => i.papel === 'bowl');
  const pads = insts.filter((i) => i.papel === 'pad');
  // sem nenhum lead, a primeira voz "soft" assume
  if (!leads.length && softs.length) leads.push(softs.shift());
  // curva de energia: começa leve, cresce um pouco e vai descendo para o sono
  const energy = (s) => {
    const x = nSec === 1 ? 0.5 : s / (nSec - 1);
    if (brief.objetivo === 'sono') return x < 0.35 ? 0.8 + x * 0.6 : Math.max(0.45, 1.05 - (x - 0.35) * 0.9);
    return x < 0.3 ? 0.8 + x * 0.7 : x > 0.8 ? 1 - (x - 0.8) * 1.5 : 1;
  };
  const leadFx = fx({ rev: +(0.35 + rev * 0.45).toFixed(2), revSize: 0.92, echo: eco || undefined, echoTime: eco ? 0.75 : undefined, echoFb: eco ? 0.45 : undefined, width: 1.3, high: -1 });
  const leadStart = Math.min(intro, S * 0.3);
  // pad / textura: contínuo, troca de variação a cada 2 seções
  pads.forEach((p, i) => {
    const tid = track('Textura', '#e7a6ff');
    const st0 = styleOf(p.inst, 'pad');
    for (let s = 0; s < nSec; s += 2) {
      const [st, end] = span(s, 2, intro * 0.3);
      const pc = instCfg(p.inst, st0.pats[(s / 2) % st0.pats.length], 0.3, st0.oct[0]); pc.seed = 777 + i; // mesma textura: gera uma vez só
      const c = newInstClip(pc, tid, st);
      lv(c, i ? -30 : -27); c.fadeIn = s === 0 ? 40 : X; c.fadeOut = end >= T ? Math.min(G.endFade, (end - st) * 0.4) : X;
      c.fx = fx({ lp: 0.7, rev: +(0.4 + rev * 0.4).toFixed(2), revSize: 0.95, width: 1.5, low: -3 });
      place(c, st, end - st);
    }
  });
  // leads: revezam; a cada seção um instrumento, registro e frase novos
  if (leads.length) {
    const tidA = track('Melodia', '#f5b6d0');
    const AR = brief.arranjo || {};
    const pres = AR.presenca ?? 1;
    const tidB = AR.segundaVoz !== false && (leads.length > 1 || softs.length) ? track('Segunda voz', '#ffb38a') : null;
    for (let s = 0; s < nSec; s++) {
      // pouca presença: a melodia aparece em algumas seções e deixa espaço (silêncio de melodia) nas outras
      if (pres < 1 && nSec > 1 && s > 0 && (pres <= 0.5 ? s % 2 === 1 : s % 4 === 3)) continue;
      const L = leads[s % leads.length];
      const sty = styleOf(L.inst, 'lead');
      const e = energy(s) * (s === pauseSec ? 0.5 : 1);
      let [st, end] = span(s, 1, leadStart);
      if (s === nSec - 1) end = T - Math.min(40, G.endFade * 0.3);
      if (pres < 1) { const keep = (end - st) * (0.45 + 0.4 * pres); st += (end - st - keep) * 0.35; end = st + keep; }
      const c = newInstClip(instCfg(L.inst, sty.pats[Math.floor(s / leads.length) % sty.pats.length], +(G.dens * e).toFixed(2), sty.oct[s % sty.oct.length]), tidA, st);
      lv(c, -22 + (AR.leadDb || 0) + dbOf(0.9 + 0.15 * e));
      c.fadeIn = s === 0 ? 20 : pres < 1 ? Math.min(30, (end - st) * 0.25) : X;
      c.fadeOut = s === nSec - 1 ? Math.min(G.endFade, (end - st) * 0.4) : pres < 1 ? Math.min(35, (end - st) * 0.3) : X;
      c.fx = { ...leadFx, pan: +((s % 2 ? 0.12 : -0.12)).toFixed(2) };
      place(c, st, end - st);
      // segunda voz: poucas notas, em seções alternadas, outro registro
      if (tidB && s % 2 === 1 && s < nSec - 1 && s !== pauseSec) {
        const pool = softs.length ? softs : leads.filter((x) => x !== L);
        const B = pool[Math.floor(s / 2) % pool.length];
        const sb = styleOf(B.inst, 'soft');
        const st2 = s * S + S * 0.25, end2 = (s + 1) * S + X * 0.5;
        const c2 = newInstClip(instCfg(B.inst, sb.pats[0], +(G.dens * 0.6 * e).toFixed(2), sb.oct[(s + 1) % sb.oct.length]), tidB, st2);
        lv(c2, -26.5); c2.fadeIn = 15; c2.fadeOut = 20;
        c2.fx = { ...leadFx, pan: s % 4 === 1 ? 0.25 : -0.25 };
        place(c2, st2, end2 - st2);
      }
    }
  }
  // batidas (questionário): entram depois da introdução, somem na pausa e antes do fim
  const BT = brief.batidas === true ? pickBeat('batida', brief.objetivo) : brief.batidas && typeof brief.batidas === 'object' && KITS[brief.batidas.kit] ? brief.batidas : null;
  if (BT) {
    const tid = track('Batida', '#ffd27f');
    const tidBx = BT.baixo && INSTRUMENTS[BT.baixo] ? track('Baixo', '#d9b48f') : null;
    const kseeds = [Math.floor(r() * 1e9), Math.floor(r() * 1e9)];
    const bseed = Math.floor(r() * 1e9);
    for (let s = 0; s < nSec; s++) {
      if (s === pauseSec) continue;
      let [st, end] = span(s);
      if (s === 0) st = nSec === 1 ? Math.min(30, T * 0.15) : Math.max(intro, S * 0.4);
      if (s === nSec - 1) end = T - Math.max(25, Math.min(G.endFade, (T - st) * 0.5));
      if (s === pauseSec + 1) st = s * S; // volta seca depois da pausa, sem esperar o crossfade
      if (end - st < 16) continue;
      const kc = instFromPreset({ name: KITS[BT.kit].name, theme, inst: 'kit', kit: BT.kit, pat: 'ritmo', dens: 0.5, oct: 0, bars: 4 }, proj, kseeds[s % 2]);
      const c = newInstClip(kc, tid, st);
      lv(c, BT.db); c.fadeIn = s === 0 || s === pauseSec + 1 ? 10 : X; c.fadeOut = s === nSec - 1 || s === pauseSec - 1 ? 14 : X;
      c.fx = fx({ rev: 0.18, revSize: 0.5, lp: BT.db < -26 ? 0.7 : undefined, hp: BT.semGrave ? 0.42 : undefined, low: BT.semGrave ? -6 : undefined });
      place(c, st, end - st);
      if (tidBx) {
        const bc = instCfg(BT.baixo, BT.baixoPat || 'baixo', 0.5, -1, 4); bc.seed = bseed;
        const c2 = newInstClip(bc, tidBx, st);
        lv(c2, BT.db - 2); c2.fadeIn = c.fadeIn; c2.fadeOut = c.fadeOut; c2.fx = fx({ rev: 0.12, lp: 0.6 });
        place(c2, st, end - st);
      }
    }
    notas.push(`Batida: ${KITS[BT.kit].name}${tidBx ? ' com baixo' : ''}, a ${bpm} BPM${BT.semGrave ? ', com os graves cortados (sem grave forte)' : ''}. Entra depois da introdução${pauseSec >= 0 ? ', some na pausa' : ''} e sai antes do final.`);
  }
  if (pauseSec >= 0) notas.push(`História da música: introdução, desenvolvimento, variações a cada seção, uma pausa mais leve na seção ${pauseSec + 1}, retorno e encerramento suave.`);
  // frequências do questionário: tom puro, binaural e/ou isocrônico; a "jornada" muda a onda aos poucos
  const FQ = brief.freq;
  if (FQ) {
    let car = typeof FQ.portadora === 'number' ? FQ.portadora : FQ.portadora?.midi ? a4 * Math.pow(2, (FQ.portadora.midi - 69) / 12) : (tonicHz(110, 240)[0] || 200);
    car = +car.toFixed(2);
    const base = FQ.nivel === 'medio' ? -27 : -31;
    const kinds = FQ.tipo === 'ambos' ? ['binaural', 'isocronico'] : [FQ.tipo];
    const seq = FQ.beats.length > 1 ? FQ.beats : [FQ.beats[0]];
    for (const kind of kinds) {
      const tid = track(kind === 'binaural' ? 'Binaural' : kind === 'isocronico' ? 'Isocrônico' : 'Tom puro', '#9ad0ff');
      const pieces = kind === 'tom' ? 1 : seq.length;
      const len = T / pieces;
      for (let k = 0; k < pieces; k++) {
        const st = Math.max(0, k * len - (k ? X : 0)), end = Math.min(T, (k + 1) * len + (k < pieces - 1 ? X : 0));
        const c = newSoundClip(kind, tid, st);
        c.params = kind === 'tom' ? { ...defaultParams('tom'), freq: car } : { ...defaultParams(kind), freq: kind === 'isocronico' ? +(car * 2).toFixed(2) : car, beat: seq[k] };
        c.loopSec = 60; lv(c, base + (kind === 'isocronico' ? -3 : 0) + (brief.objetivo === 'sono' ? -2 : 0));
        c.fadeIn = k === 0 ? 30 : X; c.fadeOut = k === pieces - 1 ? Math.min(G.endFade, (end - st) * 0.4) : X;
        place(c, st, end - st);
      }
    }
    const ond = seq.length > 1 ? `de ${seq[0]} Hz até ${seq[seq.length - 1]} Hz aos poucos` : `${seq[0]} Hz`;
    notas.push(`Frequência: ${kinds.map((k) => ({ binaural: 'binaural (use fones)', isocronico: 'isocrônico', tom: 'tom puro' }[k])).join(' + ')}, portadora ${car} Hz${FQ.tipo !== 'tom' ? ', pulso ' + ond : ''}. Uso estético: não há promessa de efeito no corpo ou na mente.`);
  }
  // tigelas e toques longos: espaçados, mais presentes no começo e nas transições
  bowls.forEach((bw, i) => {
    const tid = track(i ? 'Toques 2' : 'Tigelas', '#ffe08a');
    const sty = styleOf(bw.inst, 'bowl');
    const bseeds = [Math.floor(r() * 1e9), Math.floor(r() * 1e9)];
    for (let s = i; s < nSec; s += bowls.length > 1 ? 2 : 1) {
      const st = s === 0 ? Math.max(8, intro * 0.4) : s * S - S * 0.1;
      const end = Math.min(T - 20, st + S * 0.55);
      if (end - st < 30) continue;
      const cfg = instCfg(bw.inst, sty.pats[0], 0.12, sty.oct[s % sty.oct.length]); cfg.seed = bseeds[s % 2];
      const c = newInstClip(cfg, tid, st);
      lv(c, -25); c.fadeIn = 6; c.fadeOut = 25;
      c.fx = fx({ rev: +(0.3 + rev * 0.4).toFixed(2), revSize: 0.95, echo: eco ? eco * 0.6 : undefined, echoTime: eco ? 1.1 : undefined, echoFb: eco ? 0.35 : undefined, width: 1.4, pan: (s % 2 ? 0.3 : -0.3) });
      place(c, st, end - st);
    }
  });
  // marcos de transição: um toque de tigela suave no início de algumas seções (se houver tigelas ou meditação)
  if ((bowls.length || brief.objetivo === 'meditacao') && nSec > 1) {
    const tid = track('Transições', '#ffcf8a');
    for (let s = 1; s < nSec; s += 2) {
      const c = newFxClip('tigelaFx', tid, s * S - 2);
      let p = (key - 9 + 12) % 12; if (p > 5) p -= 12;
      c.params = { ...c.params, pitch: p, decay: 1.5, space: 0.8, tone: 0.35 };
      c.vol = 0.3; c.fx = fx({ rev: 0.5, revSize: 0.95 });
      clips.push(c);
    }
  }

  const tl = { tracks, clips, zoom: 1, loopAll: false, key, bpm };
  const instNames = insts.map((i) => (INSTRUMENTS[i.inst] || i.inst).replace('🎙️ ', ''));
  const resumo = {
    titulo: brief.titulo || `${G.name} · ${KEY_PT[key]}${a4 === 432 ? ' (432 Hz)' : ''}`,
    duracao: T, secoes: nSec, secaoSeg: Math.round(S), tom: `${KEY_PT[key]} (${KEYS[key]})`, escala: scaleName, afinacao: a4, bpm, tema: brief.temaNome || th.name,
    natureza: nat.map((n) => (n.generico ? 'Pássaros (gravações reais: floresta e manhã)' : SOUNDS.find((s) => s.id === n.id).name) + (n.distante ? ' (distante)' : '')),
    instrumentos: instNames, batida: BT ? KITS[BT.kit].name : null, faixas: tracks.length, blocos: clips.length,
  };
  if (!insts.length && !brief.soFrequencias && !BT) notas.push('Nenhum instrumento foi citado: a composição ficou só com sons e frequências. Cite instrumentos (ex.: piano, handpan, flauta) para ter melodia.');
  if (T >= 20 * 60) notas.push('Peças longas levam mais tempo para gerar na primeira vez; depois ficam guardadas no aparelho.');
  return { tl, resumo, notas, meta: { S, nSec, T, X, pauseSec, levels: Object.fromEntries(LV) } };
}

/**
 * Nivelamento: com o áudio já gerado, mede a energia de cada seção e ajusta o volume
 * dos instrumentos para todas ficarem parecidas (volume uniforme, sem seção alta ou vazia).
 * ms(c) = energia média (média dos quadrados) de uma repetição do bloco, já com efeitos.
 */
export function levelSections(tl, meta, ms) {
  const { S, nSec, T } = meta;
  if (nSec < 2) return 0;
  const env = (c, t) => {
    const rel = t - c.start, dur = c.dur > 0 ? c.dur : unitLen(c) * c.reps;
    if (rel < 0 || rel > dur) return 0;
    let g = c.vol;
    if (c.fadeIn > 0 && rel < c.fadeIn) g *= Math.sin((rel / c.fadeIn) * Math.PI / 2) ** 2;
    if (c.fadeOut > 0 && rel > dur - c.fadeOut) g *= Math.sin(Math.max(0, (dur - rel) / c.fadeOut) * Math.PI / 2) ** 2;
    return g;
  };
  const powerAt = (t) => tl.clips.reduce((a, c) => a + (c.kind === 'efeito' ? 0 : env(c, t) ** 2 * (ms(c) || 0)), 0);
  const secPower = (s) => { let a = 0, k = 0; const t0 = Math.max(s * S + S * 0.15, 60), t1 = Math.min((s + 1) * S - S * 0.1, T - 60); for (let t = t0; t <= t1; t += 5) { a += powerAt(t); k++; } return k ? a / k : 0; };
  const body = [...Array(nSec - 1).keys()].filter((s) => s !== meta.pauseSec); // a saída (fade) e a pausa ficam fora
  const movable = (c) => c.kind === 'inst' && !/Textura/.test(tl.tracks.find((t) => t.id === c.track)?.name || '');
  let changed = 0;
  for (let it = 0; it < 3; it++) {
    const P = body.map(secPower);
    const sorted = P.filter((x) => x > 0).sort((a, b) => a - b);
    if (!sorted.length) break;
    const target = sorted[Math.floor(sorted.length / 2)];
    body.forEach((s, i) => {
      if (!(P[i] > 0)) return;
      const f = Math.min(1.45, Math.max(0.7, Math.sqrt(target / P[i])));
      if (Math.abs(f - 1) < 0.04) return;
      for (const c of tl.clips) {
        if (!movable(c)) continue;
        const mid = c.start + (c.dur > 0 ? c.dur : unitLen(c) * c.reps) / 2;
        if (mid >= s * S && mid < (s + 1) * S) { c.vol = +Math.min(1.5, Math.max(0.01, c.vol * f)).toFixed(4); changed++; }
      }
    });
  }
  return changed;
}
