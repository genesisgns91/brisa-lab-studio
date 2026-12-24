// Brisa Lab Studio — v1.84: formato do canal "The Rabbit Hole Radio" (guia de identidade da Gênesis).
// Só dados e funções puras: categorias, paletas, montagem dos prompts (imagem e narrador), título
// "Echoes of …", descrição bilíngue, checklist, capa 1280×720 e a abertura/final do vídeo.
// Nada aqui muda o que já existe no app: tudo é acrescentado e cada peça é ajustável em separado.

export const CANAL = { name: 'The Rabbit Hole Radio', tag: 'therabbitholeradio' };
export const CORES = { papel: '#F3EBDD', nanquim: '#4A3C31', sepia: '#6B5F53', nevoa: '#E7E5E2', moletom: '#C8102E', olhos: '#5C0A14' };
export const FONTES = {
  titulo: '"IM Fell English", "EB Garamond", Georgia, serif',
  info: 'Karla, system-ui, sans-serif',
  texto: '"EB Garamond", Georgia, serif',
};
/** Carrega as fontes do canal antes de desenhar no canvas (sem isso o 1º quadro sai em outra fonte). */
export async function loadCanalFonts() {
  if (!globalThis.document?.fonts?.load) return;
  try { await Promise.all(['italic 64px "IM Fell English"', '500 24px Karla', '20px "EB Garamond"', ...SCRIPT_FONTS.map((f) => `${f.w} 64px ${f.css}`)].map((f) => document.fonts.load(f))); } catch { /* segue com a reserva */ }
}
/** v1.93: letras manuscritas para o estilo de capa "manuscrita" (título grande, claro e transparente no centro). */
export const SCRIPT_FONTS = [
  { v: 'sacramento', t: 'Sacramento (traço redondo)', css: '"Sacramento", cursive', w: 400 },
  { v: 'dancing', t: 'Dancing Script (pincel)', css: '"Dancing Script", cursive', w: 500 },
  { v: 'vibes', t: 'Great Vibes (caligrafia)', css: '"Great Vibes", cursive', w: 400 },
];
export const scriptDefaults = () => ({ text: '', font: 'sacramento', alpha: 0.72, color: '#FFFFFF', width: 0.72, y: 0.5, weight: 1, shadow: 0 });

// Famílias de cor do manual da marca (cores em inglês para o prompt, nomes em português para a tela)
export const FAMILIAS = {
  terras: { t: 'Terras antigas', uso: 'Egito, maias, Índia antiga, desertos', cores: [['#D9B48A', 'sand', 'areia'], ['#B98A5E', 'ochre', 'ocre'], ['#8E9A78', 'dry jade', 'jade seco'], ['#6E5A48', 'earth', 'terra']] },
  nevoa: { t: 'Névoa e sonho', uso: 'sonhos, fantasia, sono', cores: [['#E9DCE3', 'rosy dust', 'rosa pó'], ['#CFC8DA', 'lavender', 'lavanda'], ['#A9B4C6', 'mist blue', 'azul névoa'], ['#5E5873', 'plum', 'ameixa']] },
  agua: { t: 'Água e meditação', uso: 'lagos, cavernas, mares, mantras', cores: [['#DCE6E2', 'foam', 'espuma'], ['#A9C6C4', 'sea green', 'verde-água'], ['#6F9AA0', 'petrol blue', 'azul-petróleo'], ['#3F5F6B', 'deep lake', 'fundo do lago']] },
  floresta: { t: 'Floresta e jardim', uso: 'matas, jardins, povos indígenas, serra', cores: [['#C9B98E', 'straw', 'palha'], ['#A8B59B', 'sage', 'sálvia'], ['#6F8A6A', 'moss', 'musgo'], ['#4F5E4A', 'pine', 'pinheiro']] },
  cidade: { t: 'Cidade e hoje', uso: 'ruas, telhados, metrópoles, chuva', cores: [['#C9C4BC', 'concrete', 'concreto'], ['#8B96A6', 'slate', 'ardósia'], ['#D7A574', 'street lamp orange', 'luz de poste'], ['#5A6577', 'rain blue', 'chuva']] },
  cosmos: { t: 'Cosmos e noite', uso: 'estrelas, universo, noites de lua', cores: [['#E8E1CF', 'starlight', 'estrela'], ['#6C78A0', 'dusk blue', 'crepúsculo'], ['#3C4A6B', 'indigo', 'índigo'], ['#2E3548', 'night', 'noite, o limite']] },
};
export const familyPalette = (k) => { const f = FAMILIAS[k] || FAMILIAS.nevoa; const c = f.cores.map(([hx, en]) => `${en} ${hx}`); return c.slice(0, 3).join(', ') + ' and ' + c[3]; };

// ---- textos fixos do guia (prompt de imagem) ----
export const P_STYLE = 'Hand-painted watercolor and fine sepia ink illustration on textured cream paper, antique storybook plate, painterly realism, visible brushstrokes and paper grain, natural imperfections, not cute, not cartoon, not digital.';
export const P_END = 'The red hoodie is the only saturated color in the image; nothing else is red. 16:9, no text, no letters, no border.';
export const P_NEG = 'cute, chibi, cartoon, anime, big eyes, mascot, toy, plush, plastic, 3D render, CGI, neon, oversaturated colors, dark gothic, horror, pure black, centered character, portrait, close-up, sticker, cutout, pasted-in or composited character, outlined character, character lit differently from the scene, flat studio lighting, multiple rabbits, rabbit wearing headphones on ears, red objects other than the hoodie, text, letters, watermark, border';
const P_RABBIT_2 = 'The rabbit belongs to the painting: painted with the same brushstrokes, the same paper and the same light as the landscape. It is lit by the scene\'s own light source from the same direction, its white fur tinted by the ambient color of the place (blue in moonlight, gold at dawn, grey in rain), the red hoodie darker and muted on its shadow side, a soft contact shadow where it stands, a reflection if the ground is wet or icy, and the same mist and distance haze softening it as everything else at that depth. Soft lost edges, no outline, not a sticker, not pasted in.';

export const POSICOES = [['left', 'in the left third', 'No terço esquerdo'], ['right', 'in the right third', 'No terço direito'], ['lower', 'in the lower third', 'No terço de baixo (à esquerda)']];
export const VISTAS = [['behind', 'seen from behind', 'De costas'], ['profile', 'seen in side profile walking', 'De perfil, andando']];

// ---- categorias de áudio (seção 5 do guia) ----
// mode: 'min' | 'max' | 'cult' (maximalista cultural) | 'alt' (alternar) | 'both' (os dois)
export const CATEGORIAS = {
  sono: { t: 'Sono profundo', en: 'Deep sleep', icon: '🌙', mode: 'min', fams: ['nevoa', 'cosmos'], ex: 'Echoes of the Sleeping Glacier', fn: 'Deep Sleep Music', freq: 'Delta 2 Hz',
    world: '[A STILL, SILENT PLACE AT NIGHT OR TWILIGHT, e.g. a frozen sea under a pale aurora, a salt desert under the moon], with [ONE LANDMARK].',
    light: 'Soft moonlight, very low contrast, palette of rosy dust #E9DCE3, lavender #CFC8DA, mist blue #A9B4C6 and plum #5E5873, never pure black.',
    motion: ['estrelas', 'neblina', 'neve'], tags: ['deepsleep', 'sleepmusic', 'deltawaves'] },
  meditacao: { t: 'Meditação', en: 'Meditation music', icon: '🪷', mode: 'min', fams: ['agua'], ex: 'Echoes of the Moonlit Well', fn: 'Meditation Music', freq: 'Theta 6 Hz',
    world: '[A QUIET PLACE WITH WATER OR STONE, e.g. a cave lake under a beam of light, a mountain lake at dawn], with [ONE LANDMARK].',
    light: 'Soft diffuse light, low contrast, palette of foam #DCE6E2, sea green #A9C6C4, petrol blue #6F9AA0 and deep lake #3F5F6B, never pure black.',
    motion: ['agua', 'neblina', 'respirarLuz'], tags: ['meditation', 'thetawaves', 'meditationmusic'] },
  mantras: { t: 'Mantras', en: 'Mantra chant', icon: '🕉️', mode: 'cult', fams: ['terras'], ex: 'Echoes of the River Steps', fn: 'Om Chant for Meditation', freq: '432 Hz',
    world: '[AN ANCIENT PLACE OF A REAL CULTURE AT DAWN, e.g. stone ghats on a sacred river in old India, a Himalayan monastery courtyard], with its real architecture, clothing and objects, shown with respect.',
    light: 'Soft golden dawn light and mist, low contrast, palette of sand #D9B48A, ochre #C9A56B, dry jade #8E9A78 and earth #6E5A48, never pure black, flowers and cloth in pale ochre or cream, no red objects. The rabbit does not take part in any ritual.',
    motion: ['fumaca', 'lanternas', 'neblina'], tags: ['mantra', 'omchant', 'meditation'] },
  relax: { t: 'Relaxamento', en: 'Relaxing music', icon: '🍃', mode: 'alt', fams: Object.keys(FAMILIAS), ex: 'Echoes of the Mountain Chalet', fn: 'Relaxing Music', freq: '432 Hz',
    world: '[A CALM PLACE, e.g. an old wooden chalet in the mountains after rain, a quiet fishing village at sunset].',
    light: '[TIME OF DAY] light, low contrast, desaturated palette of {PALETTE}, never pure black.',
    motion: ['nuvens', 'neblina', 'fumaca'], tags: ['relaxingmusic', 'relax', 'calm'] },
  lofi: { t: 'Lo-fi', en: 'Lo-fi', icon: '🎧', mode: 'max', fams: ['cidade', 'nevoa'], ex: 'Echoes of the Rain Alley', fn: 'Lo-fi for Study and Focus', freq: 'Lo-fi beats',
    world: '[A PLACE OF TODAY\'S WORLD AT DUSK OR AFTER RAIN, e.g. a narrow old city alley, a rooftop over a metropolis], with worn walls, cables, puddles, small shops without readable letters, people living their day.',
    light: 'Blue-hour light with warm window glows, low contrast, palette of concrete #C9C4BC, slate #8B96A6, street lamp orange #D7A574 and rain blue #5A6577, never pure black; lanterns and signs in cream or pale ochre, never red.',
    motion: ['chuvaFx', 'lanternas', 'fumaca'], tags: ['lofi', 'lofibeats', 'studymusic'] },
  estudo: { t: 'Estudo e concentração', en: 'Music for study and focus', icon: '📚', mode: 'max', fams: ['floresta', 'cidade'], ex: 'Echoes of the Forest Library', fn: 'Music for Study and Focus', freq: 'Alpha 10 Hz',
    world: '[A PLACE OF QUIET WORK, e.g. an old library inside a forest, a scholar\'s courtyard in ancient Greece, an observatory in the mountains], full of books, tools and small signs of daily work.',
    light: 'Soft afternoon light, low contrast, palette of straw #C9B98E, sage #A8B59B, moss #6F8A6A and pine #4F5E4A, never pure black.',
    motion: ['poeira', 'lanternas', 'fumaca'], tags: ['studymusic', 'focus', 'concentration'] },
  paisagens: { t: 'Paisagens sonoras', en: 'Ambient soundscape', icon: '🏜️', mode: 'min', fams: ['terras', 'floresta'], ex: 'Echoes of the Waiting Pyramid', fn: 'Ambient Soundscape', freq: 'Nature sounds',
    world: '[A VAST OPEN LANDSCAPE OF A REAL PLACE, e.g. an Egyptian desert, a steppe with a lone tree, an empty salt flat].',
    light: '[GOLDEN HOUR / DUSK] light, low contrast, palette of sand #D9B48A, ochre #B98A5E, dry jade #8E9A78 and earth #6E5A48, never pure black.',
    motion: ['nuvens', 'calor', 'neblina'], tags: ['ambient', 'soundscape', 'naturesounds'] },
  sonhos: { t: 'Sonhos e fantasia', en: 'Dream music', icon: '🪐', mode: 'both', fams: ['nevoa'], ex: 'Echoes of the Floating Library', fn: 'Dreamy Ambient Music', freq: '528 Hz',
    world: '[A DREAM WORLD WITH ITS OWN COHERENT RULES, e.g. floating stone islands with old libraries, a sea where a stone sphere hovers], painted as if it were real.',
    light: 'Soft hazy light, low contrast, palette of rosy dust #E9DCE3, lavender #CFC8DA, mist blue #A9B4C6 and cream #F3EBDD, never pure black.',
    motion: ['nuvens', 'estrelas', 'neblina'], tags: ['dreammusic', 'fantasy', 'ambient'] },
};
// nome em português para a descrição bilíngue
export const CAT_PT = { sono: 'Música para sono profundo', meditacao: 'Música para meditação', mantras: 'Mantra para meditação', relax: 'Música para relaxar', lofi: 'Lo-fi', estudo: 'Música para estudo e concentração', paisagens: 'Paisagem sonora', sonhos: 'Música de sonho e fantasia' };
export const MODE_T = { min: 'Minimalista', max: 'Maximalista', cult: 'Maximalista cultural', alt: 'Alternar', both: 'Os dois' };
/** Modo concreto da imagem (o que vai no prompt): 'min' ou 'max'. */
export const sceneMode = (cat, chosen) => (chosen === 'min' || chosen === 'max' ? chosen : (CATEGORIAS[cat]?.mode === 'min' ? 'min' : 'max'));

/** Estado do canal no projeto (state.canal). Valores novos têm padrão: projetos antigos continuam iguais. */
export function canalDefaults() {
  return { cat: 'sono', chapter: 1, place: '', fn: '', freq: '', sep: ' · ', ptTitle: '', mode: '', fam: '',
    world: '', light: '', details: '', domColor: '', horizon: 'low', landmark: '', pos: 'left', view: 'behind', looks: '', size: 1,
    scene: '', audio: '', taleEn: '', talePt: '', dur: '', prev: '', next: '', tags: '', check: {},
    thumb: { t: 0.37, label: null, ink: 'auto', upper: true, size: 64, src: 'video', mediaId: null, align: 'left', fmt: 'jpg', style: 'manual', script: scriptDefaults(),
      title: '', sub: null, lines: 1, fsize: 24, inkAlpha: 1, labelColor: CORES.papel, labelAlpha: 0.94, guides: false },
    banner: { name: CANAL.name, tagline: 'Echoes of other worlds · new chapters every week', tag: true, ink: 'auto', src: 'video', mediaId: null, t: 0.37, fy: 0.5, veil: 0, size: 112, fmt: 'jpg', style: 'manual', script: scriptDefaults() } };
}
export function canalOf(state) {
  const c = (state.canal ||= canalDefaults());
  const d = canalDefaults();
  for (const k of Object.keys(d)) if (c[k] === undefined) c[k] = d[k];
  for (const k of Object.keys(d.thumb)) if (c.thumb[k] === undefined) c.thumb[k] = d.thumb[k];
  for (const k of Object.keys(d.banner)) if (c.banner[k] === undefined) c.banner[k] = d.banner[k];
  for (const o of [c.thumb, c.banner]) for (const [k, v] of Object.entries(scriptDefaults())) if (o.script[k] === undefined) o.script[k] = v;
  return c;
}

// ---- título (seção 7) ----
/** "the River Steps" a partir do que a pessoa digitou (aceita com ou sem "Echoes of"). */
export function placeOf(s) { return String(s || '').trim().replace(/^echoes\s+of\s*/i, '').replace(/^[·|—-]\s*/, '').trim(); }
export function chapterTitle(c) { const p = placeOf(c.place); return p ? 'Echoes of ' + p : 'Echoes of …'; }
export function functionLine(c) { const cat = CATEGORIAS[c.cat] || CATEGORIAS.sono; return [c.fn || cat.fn, c.freq].filter(Boolean).join(' · '); }
export function youtubeTitle(c) { return chapterTitle(c) + (c.sep || ' · ') + functionLine(c); }
/** Avisos sobre o título (vazio = ok). */
export function titleIssues(c) {
  const out = [], p = placeOf(c.place);
  if (!p) out.push('Falta o lugar: o título é "Echoes of" + o lugar (ex.: the River Steps).');
  if (p && /[À-ÿ]/.test(p)) out.push('O título é sempre em inglês. A versão em português vai na descrição.');
  if (p && p.split(/\s+/).length > 6) out.push('Título longo: o manual pede até 6 palavras na capa.');
  if (p && /^(the\s+)?(dreams?|peace|relax(ing)?|calm|sleep)$/i.test(p)) out.push('Evite palavras genéricas sozinhas: use um lugar ou coisa concreta com uma qualidade (ex.: the Silent Sphere).');
  if (youtubeTitle(c).length > 100) out.push(`O YouTube corta títulos com mais de 100 caracteres (este tem ${youtubeTitle(c).length}).`);
  return out;
}

// ---- prompt de imagem (seção 4): STYLE + WORLD + MODO + LIGHT + RABBIT + END ----
export function worldText(c) { return (c.world || '').trim() || CATEGORIAS[c.cat].world; }
export function lightText(c) {
  const cat = CATEGORIAS[c.cat];
  const fam = c.fam && FAMILIAS[c.fam] ? c.fam : cat.fams[0];
  return ((c.light || '').trim() || cat.light).replace('{PALETTE}', familyPalette(fam));
}
export function modeText(c) {
  const m = sceneMode(c.cat, c.mode);
  if (m === 'max') return `Maximalist composition: dense layered scene filling the whole frame with many small details and parallel little stories: ${(c.details || '').trim() || '[3 TO 5 EVERYDAY DETAILS OF THIS PLACE]'}.`;
  return `Minimalist composition: one dominant color, ${(c.domColor || '').trim() || '[DOMINANT COLOR]'}, covering most of the image, vast negative space, at most three elements: the ${c.horizon === 'high' ? 'high' : 'low'} horizon, ${(c.landmark || '').trim() || '[THE LANDMARK]'} and the rabbit.`;
}
export function rabbitText(c) {
  const pos = (POSICOES.find((p) => p[0] === c.pos) || POSICOES[0])[1];
  const view = (VISTAS.find((v) => v[0] === c.view) || VISTAS[0])[1];
  return `${pos[0].toUpperCase() + pos.slice(1)}, never in the center and never in the bottom-right corner: one single small realistic white rabbit with natural anatomy and real fur, small dark wine-red eyes, wearing a vivid red hoodie with the hood down and silver-black headphones resting around its neck, ${view}, quietly observing ${(c.looks || '').trim() || '[WHAT HE LOOKS AT]'} with curiosity, not touching or interacting with anything, tiny, about ${c.size === 2 ? 2 : 1} percent of the image. Only one rabbit.\n\n${P_RABBIT_2}`;
}
export function imagePrompt(c) { return [P_STYLE, worldText(c), modeText(c), lightText(c), rabbitText(c), P_END].join('\n\n'); }
/** Trechos entre [colchetes] que ainda precisam ser trocados. */
export const placeholders = (txt) => [...new Set((txt.match(/\[[A-Z][^\]]*\]/g) || []))];

// ---- narrador (seção 9) ----
export function narratorPrompt(c) {
  const cat = CATEGORIAS[c.cat];
  return `You are the anonymous narrator of The Rabbit Hole Radio, a book of tales where each YouTube video is one chapter. Write the tale excerpt for this chapter.

Chapter: ${c.chapter || '[NUMBER]'} · ${placeOf(c.place) ? chapterTitle(c) : '[ECHOES OF THE ...]'}
Scene: ${(c.scene || '').trim() || '[DESCRIBE THE IMAGE: place, culture, time of day, main elements]'}
Audio: ${(c.audio || '').trim() || [cat.en, c.freq || cat.freq].filter(Boolean).join(', ')}

Rules:
- Never introduce yourself, never say "I", never address the reader or the channel.
- Third person, present tense: the scene is happening now, while the music plays.
- Show through the senses: light, sound, smell, temperature, texture. Concrete details, few adjectives.
- Notice the ordinary and the worn: rust, mud, cracked stone are beautiful too.
- Do not explain, teach or give a moral. End on an open image, like an echo.
- The rabbit is never named. At most he appears in passing as "someone small, in red", and sometimes not at all.
- 60 to 120 words, one or two paragraphs.

Write it first in English, then the same text in Brazilian Portuguese, adapted naturally (not word for word). Then give the chapter title translated to Portuguese ("Ecos de/do/da ...").`;
}
/** Pedido para o assistente do app: mesmo prompt do guia, com a resposta em JSON para preencher os campos. */
export function narratorAskPrompt(c) {
  return narratorPrompt(c) + '\n\nAnswer ONLY with JSON: {"en": "tale in English", "pt": "conto em português", "titulo_pt": "Ecos ..."}';
}
export function parseNarrator(txt) {
  const m = String(txt || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { const j = JSON.parse(m[0]); if (!j.en || !j.pt) return null; return { en: String(j.en).trim(), pt: String(j.pt).trim(), ptTitle: String(j.titulo_pt || j.title_pt || '').trim() }; } catch { return null; }
}
export const wordCount = (s) => (String(s || '').trim().match(/\S+/g) || []).length;
/** Avisos sobre o conto (regras do narrador). */
export function taleIssues(txt, lang = 'en') {
  const out = [], n = wordCount(txt);
  if (!n) return out;
  if (n < 60 || n > 120) out.push(`${n} palavras (o guia pede de 60 a 120).`);
  if (lang === 'en' && /\b(I|me|my|I'm|you|your)\b/.test(txt)) out.push('O narrador não fala "I" nem se dirige ao leitor ("you").');
  if (lang === 'pt' && /\b(eu|meu|minha|você|vocês)\b/i.test(txt)) out.push('O narrador não fala "eu" nem se dirige ao leitor ("você").');
  if (/\brabbit\b|\bcoelho\b/i.test(txt)) out.push('O coelho nunca é nomeado: no máximo "someone small, in red" / "alguém pequeno, de vermelho".');
  return out;
}

// ---- descrição bilíngue (seção 9) ----
const hashtag = (s) => '#' + String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
export function hashtags(c) {
  const cat = CATEGORIAS[c.cat];
  const own = (c.tags || '').split(/[,\s#]+/).map((t) => t.trim()).filter(Boolean);
  const freq = (c.freq || cat.freq || '').replace(/\d+(\.\d+)?\s*hz/i, '').trim();
  const list = own.length ? own : [cat.tags[0], freq && !/lo-?fi|nature/i.test(freq) ? freq + 'waves' : cat.tags[1]];
  return [...new Set([...list.map(hashtag), '#' + CANAL.tag])].filter((x) => x.length > 1).slice(0, 5).join(' ');
}
/** Duração para a descrição: { en: '8 hours', pt: '8 horas' }. */
export function durationText(sec) {
  sec = Math.round(sec || 0);
  if (sec <= 0) return { en: '', pt: '' };
  if (sec >= 3600 && sec % 1800 === 0) { const hh = sec / 3600, n = String(hh).replace('.', ','); return { en: `${hh} hour${hh === 1 ? '' : 's'}`, pt: `${n} hora${hh === 1 ? '' : 's'}` }; }
  const m = Math.round(sec / 60);
  if (m >= 1) return { en: `${m} min`, pt: `${m} min` };
  return { en: `${sec} s`, pt: `${sec} s` };
}
export function description(c, durText = '') {
  const cat = CATEGORIAS[c.cat];
  const freq = c.freq || '';
  const own = (c.dur || '').trim();
  const dEn = own || (typeof durText === 'object' ? durText.en : durText), dPt = own || (typeof durText === 'object' ? durText.pt : durText);
  const en = [cat.en, freq, dEn].filter(Boolean).join(' · ');
  const pt = [CAT_PT[c.cat], freq, dPt].filter(Boolean).join(' · ');
  const n = c.chapter || '[N]';
  return [
    `Chapter ${n} · ${chapterTitle(c)}`, '',
    (c.taleEn || '').trim() || '[TALE IN ENGLISH, 60–120 words]', '',
    '· · ·', '',
    `Capítulo ${n} · ${(c.ptTitle || '').trim() || 'Ecos [do/da/de] [...]'}`, '',
    (c.talePt || '').trim() || '[CONTO EM PORTUGUÊS]', '',
    '—', en, pt, 'Use headphones / Use fones de ouvido', '',
    `← Previous chapter / Capítulo anterior: ${(c.prev || '').trim() || '[link]'}`,
    `→ Next chapter / Próximo capítulo: ${(c.next || '').trim() || '[link]'}`, '',
    hashtags(c),
  ].join('\n');
}

// ---- checklist antes de postar (seção 11) ----
export const CHECKLIST = [
  ['cenario', 'O cenário mostra uma cultura, uma época ou um sonho claro.'],
  ['coelho', 'Há um só coelho, pequeno, fora do centro, de costas ou de perfil, recebendo a mesma luz da cena.'],
  ['vermelho', 'O moletom é o único vermelho da imagem.'],
  ['nadaFofo', 'Nada fofo, nada neon, sem preto puro.'],
  ['titulo', 'O título começa com "Echoes of …", e a thumbnail segue as regras da seção 8.'],
  ['descricao', 'A descrição tem o número do capítulo e o conto em EN e PT.'],
  ['video', 'O vídeo tem movimento sutil, câmera fixa e o coelho parado.'],
];

// ---- capa 1280×720 (seção 8) ----
/** Cor média da área do título (para escolher Nanquim ou Papel automaticamente). */
function areaLight(ctx, x, y, w, hh) {
  try {
    const d = ctx.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(hh))).data;
    let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) { s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; }
    return n ? s / n : 255;
  } catch { return 255; }
}
function fitLines(ctx, text, maxW, maxLines = 2) {
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const rest = lines.splice(maxLines - 1); lines.push(rest.join(' ')); }
  return lines;
}
/**
 * Desenha o texto da capa por cima da pintura já desenhada em ctx (1280×720 ou proporcional).
 * Título em IM Fell English itálico (56–68 px), linha de função em Karla 24 px, margem de 64 px,
 * etiqueta Papel 94% no modo maximalista. Nada no canto inferior direito.
 */
export function drawThumbText(ctx, W, H, c) {
  const k = W / 1280, M = 64 * k, th = c.thumb || {};
  // v1.95: o texto da capa pode ser editado direto (th.title / th.sub); vazio = o título e a função do cartão do canal
  const title = (th.title || '').trim() || chapterTitle(c);
  const fline = th.sub == null ? functionLine(c) : String(th.sub).trim();
  const oneLine = (th.lines || 1) === 1;
  let size = Math.max(28, Math.min(120, th.size || 64)) * k;
  const fsize = Math.max(14, Math.min(48, th.fsize || 24)) * k;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  ctx.font = `italic ${size}px ${FONTES.titulo}`;
  const label = th.label ?? (sceneMode(c.cat, c.mode) === 'max');
  const padX = 0.9 * fsize, padY = 0.55 * fsize;
  const maxW = oneLine ? W - 2 * M - (label ? 2 * padX : 0) : W * 0.6 - M;
  let lines;
  if (oneLine) {
    // uma linha só: se não couber, a letra diminui até caber (nunca quebra)
    while (ctx.measureText(title).width > maxW && size > 20 * k) { size -= 1 * k; ctx.font = `italic ${size}px ${FONTES.titulo}`; }
    lines = [title];
  } else lines = fitLines(ctx, title, maxW, 2);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.font = `500 ${fsize}px ${FONTES.info}`;
  const ftxt = th.upper ? fline.toUpperCase() : fline;
  const fw = fline ? ctx.measureText(ftxt).width : 0;
  const lh = size * 1.08, blockH = lines.length * lh + (fline ? fsize * 1.9 : 0);
  const textBottom = fline ? size * 0.86 + (lines.length - 1) * lh + fsize * 2.0 : size * 0.86 + (lines.length - 1) * lh + size * 0.28;
  // centralizado no alto: o manual só permite quando o céu é todo vazio (escolha da pessoa)
  const center = th.align === 'center';
  const bw = Math.max(tw + size * 0.1, fw) + (label ? 2 * padX : 0), bh = textBottom + (label ? 2 * padY : 0);
  const bx = center ? (W - bw) / 2 : M - (label ? padX : 0), by = M - (label ? padY : 0);
  let ink = th.ink === 'papel' ? CORES.papel : th.ink === 'nanquim' ? CORES.nanquim : th.ink && th.ink.startsWith('#') ? th.ink : null;
  if (label) {
    ctx.globalAlpha = Math.max(0, Math.min(1, th.labelAlpha ?? 0.94)); ctx.fillStyle = th.labelColor || CORES.papel;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 2 * k) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.globalAlpha = 1;
    ink ||= lum(th.labelColor || CORES.papel) * (th.labelAlpha ?? 0.94) + areaLight(ctx, bx, by, bw, bh) * (1 - (th.labelAlpha ?? 0.94)) < 120 ? CORES.papel : CORES.nanquim;
  }
  ink ||= areaLight(ctx, center ? (W - Math.max(tw, fw)) / 2 : M, M, Math.max(tw, fw), blockH) < 120 ? CORES.papel : CORES.nanquim;
  const tx = center ? W / 2 : M;
  if (center) ctx.textAlign = 'center';
  ctx.globalAlpha = Math.max(0.1, Math.min(1, th.inkAlpha ?? 1));
  ctx.fillStyle = ink;
  ctx.font = `italic ${size}px ${FONTES.titulo}`;
  lines.forEach((l, i) => ctx.fillText(l, tx, M + size * 0.86 + i * lh));
  if (fline) {
    ctx.font = `500 ${fsize}px ${FONTES.info}`;
    ctx.fillStyle = th.subInk || (ink === CORES.nanquim ? CORES.sepia : ink === CORES.papel ? CORES.papel : ink);
    ctx.fillText(ftxt, tx, M + size * 0.86 + (lines.length - 1) * lh + fsize * 1.7);
  }
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh, lines: lines.length, size: size / k };
}
const lum = (hex) => { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0; return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
/** Guia visual (só na tela, não vai no arquivo): margem de 64 px e terços. */
export function drawThumbGuides(ctx, W, H) {
  const k = W / 1280;
  ctx.save();
  ctx.setLineDash([10 * k, 8 * k]); ctx.lineWidth = 2 * k; ctx.strokeStyle = 'rgba(74,60,49,0.7)';
  ctx.strokeRect(64 * k, 64 * k, W - 128 * k, H - 128 * k);
  ctx.setLineDash([]); ctx.lineWidth = 1 * k; ctx.strokeStyle = 'rgba(138,122,102,0.6)';
  for (const x of [W / 3, 2 * W / 3]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (const y of [H / 3, 2 * H / 3]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
}

/**
 * Estilo "manuscrita": uma linha de letra cursiva grande, centralizada, clara e semitransparente,
 * ocupando boa parte da largura (como uma assinatura pintada por cima da cena).
 * box = área onde centralizar (padrão: a imagem toda). s = { text, font, alpha, color, width, y, weight, shadow }.
 */
export function drawScriptText(ctx, W, H, s, text, box = { x: 0, y: 0, w: W, h: H }) {
  const t = String(text || '').trim(); if (!t) return null;
  const f = SCRIPT_FONTS.find((x) => x.v === s.font) || SCRIPT_FONTS[0];
  const want = box.w * Math.max(0.3, Math.min(0.95, s.width ?? 0.72));
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = box.h * 0.9;
  ctx.font = `${f.w} ${size}px ${f.css}`;
  const w0 = ctx.measureText(t).width || 1;
  size = Math.min(size * want / w0, box.h * 0.95);
  ctx.font = `${f.w} ${size}px ${f.css}`;
  const cx = box.x + box.w / 2, cy = box.y + box.h * Math.max(0.1, Math.min(0.9, s.y ?? 0.5));
  // desenha opaco numa camada à parte e aplica a transparência de uma vez (o contorno não soma por cima da letra)
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = cv.getContext('2d');
  g.font = ctx.font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = g.strokeStyle = s.color || '#FFFFFF';
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillText(t, cx, cy);
  const lw = size * 0.03 * Math.max(0, s.weight ?? 1);
  if (lw > 0.2) { g.lineWidth = lw; g.strokeText(t, cx, cy); }
  if (s.shadow > 0) { ctx.shadowColor = `rgba(40,30,20,${Math.min(0.6, s.shadow)})`; ctx.shadowBlur = size * 0.08; }
  ctx.globalAlpha = Math.max(0.1, Math.min(1, s.alpha ?? 0.72));
  ctx.drawImage(cv, 0, 0);
  ctx.restore();
  return { size, cx, cy };
}

// ---- capa do canal no YouTube (manual da marca, "Capa e avatar") ----
// Arquivo 2560×1440. Só a faixa central de 1546×423 aparece em todos os aparelhos: nome e coelho ficam nela.
export const BANNER = { W: 2560, H: 1440, safe: { x: 507, y: 508, w: 1546, h: 423 } };
/** Desenha uma imagem cobrindo a área toda (sem distorcer), com o ponto de foco vertical fy (0 = topo, 1 = base). */
export function drawCover(ctx, img, W, H, fy = 0.5, fx = 0.5) {
  const iw = img.naturalWidth || img.videoWidth || img.width, ih = img.naturalHeight || img.videoHeight || img.height;
  if (!iw || !ih) return false;
  const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
  ctx.drawImage(img, (W - dw) * fx, (H - dh) * fy, dw, dh);
  return true;
}
/** Nome do canal em IM Fell English itálico e frase de apoio em Karla, centrados na área segura. */
export function drawBannerText(ctx, W, H, b = {}) {
  const k = W / BANNER.W, S = BANNER.safe;
  const sx = S.x * k, sy = S.y * k, sw = S.w * k, sh = S.h * k;
  const name = String(b.name ?? CANAL.name).trim(), tag = b.tag === false ? '' : String(b.tagline || '').trim();
  ctx.save();
  if (b.veil > 0) { ctx.globalAlpha = Math.min(0.6, b.veil); ctx.fillStyle = CORES.papel; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  let size = Math.max(72, Math.min(140, b.size || 112)) * k;
  ctx.font = `italic ${size}px ${FONTES.titulo}`;
  while (name && ctx.measureText(name).width > sw * 0.94 && size > 40 * k) { size -= 2 * k; ctx.font = `italic ${size}px ${FONTES.titulo}`; }
  let ts = 40 * k;
  ctx.font = `500 ${ts}px ${FONTES.info}`;
  while (tag && ctx.measureText(tag).width > sw * 0.94 && ts > 20 * k) { ts -= 1 * k; ctx.font = `500 ${ts}px ${FONTES.info}`; }
  const gap = tag ? ts * 1.7 : 0, blockH = size * 0.8 + gap;
  const base = sy + (sh - blockH) / 2 + size * 0.8;
  const cx = sx + sw / 2;
  let ink = b.ink === 'papel' ? CORES.papel : b.ink === 'nanquim' ? CORES.nanquim : null;
  ctx.font = `italic ${size}px ${FONTES.titulo}`;
  const tw = Math.max(name ? ctx.measureText(name).width : 0, 1);
  ink ||= areaLight(ctx, cx - tw / 2, base - size * 0.8, tw, blockH) < 120 ? CORES.papel : CORES.nanquim;
  ctx.fillStyle = ink;
  if (name) ctx.fillText(name, cx, base);
  if (tag) { ctx.font = `500 ${ts}px ${FONTES.info}`; ctx.fillStyle = ink === CORES.nanquim ? CORES.sepia : CORES.papel; ctx.fillText(tag, cx, base + gap); }
  ctx.restore();
  return { ink, size: size / k, tagSize: ts / k };
}
/** Guia (só na tela): a área segura de 1546×423 e o que some na TV, no computador e no celular. */
export function drawBannerGuides(ctx, W, H) {
  const k = W / BANNER.W, S = BANNER.safe;
  const sx = S.x * k, sy = S.y * k, sw = S.w * k, sh = S.h * k;
  ctx.save();
  // faixa visível no computador: 2560×423 no meio; fora dela só aparece na TV
  ctx.fillStyle = 'rgba(30,24,18,0.38)';
  ctx.fillRect(0, 0, W, sy); ctx.fillRect(0, sy + sh, W, H - sy - sh);
  ctx.fillStyle = 'rgba(30,24,18,0.16)';
  ctx.fillRect(0, sy, sx, sh); ctx.fillRect(sx + sw, sy, W - sx - sw, sh);
  ctx.setLineDash([24 * k, 16 * k]); ctx.lineWidth = 6 * k; ctx.strokeStyle = 'rgba(243,235,221,0.95)';
  ctx.strokeRect(sx, sy, sw, sh);
  ctx.setLineDash([]); ctx.font = `500 ${34 * k}px ${FONTES.info}`; ctx.fillStyle = '#F3EBDD';
  ctx.textAlign = 'left';
  ctx.fillText('área segura 1546 × 423 (aparece em todos os aparelhos)', sx, sy - 18 * k);
  ctx.fillText('só na TV', 40 * k, 70 * k);
  ctx.fillText('computador', 40 * k, sy + 50 * k);
  ctx.restore();
}

// ---- abertura e final do vídeo (seção 6) ----
// Ficam fora do loop: a abertura só aparece nos primeiros segundos do ARQUIVO (não a cada repetição)
// e o final só nos últimos. Ficam em state.scene.canal para irem junto com o projeto e com a exportação.
export function bookendDefaults() {
  return { intro: { on: false, text: '', dur: 7, fade: 1.6, ink: 'nanquim', color: CORES.nanquim, size: 1, x: 0.05, y: 0.09, sub: '' },
    outro: { on: false, dur: 8, to: 'papel', color: CORES.papel } };
}
export function bookendsOf(scene) {
  const b = scene?.canal;
  if (!b) return null;
  const intro = b.intro?.on && String(b.intro.text || '').trim() ? b.intro : null;
  const outro = b.outro?.on && b.outro.to !== 'cena' && b.outro.dur > 0 ? b.outro : null;
  return intro || outro ? { intro, outro } : null;
}
/** Durações (s) a reservar no começo e no fim do arquivo. */
export function bookendSpan(scene) {
  const b = bookendsOf(scene);
  return { intro: b?.intro ? Math.max(1, +b.intro.dur || 7) : 0, outro: b?.outro ? Math.max(0.5, +b.outro.dur || 8) : 0 };
}
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const inkOf = (o) => (o.ink === 'papel' ? CORES.papel : o.ink === 'cor' ? o.color || CORES.nanquim : CORES.nanquim);
/** Desenha abertura e/ou final no quadro, pelo tempo absoluto do arquivo (tAbs) e a duração total. */
export function drawBookends(ctx, W, H, tAbs, total, scene) {
  const b = bookendsOf(scene); if (!b) return;
  if (b.intro) {
    const o = b.intro, d = Math.max(1, +o.dur || 7), f = Math.min(d / 2, Math.max(0.2, +o.fade || 1.6));
    if (tAbs < d) {
      const a = Math.min(ease(tAbs / f), ease((d - tAbs) / f));
      if (a > 0.001) {
        const S = Math.min(W, H) / 1080, size = 64 * (H / 720) * (W >= H ? 1 : 0.62) * (o.size || 1);
        const x = W * (o.x ?? 0.05), y = H * (o.y ?? 0.09);
        ctx.save();
        ctx.globalAlpha = a; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
        ctx.shadowColor = 'transparent'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = inkOf(o);
        ctx.font = `italic ${size}px ${FONTES.titulo}`;
        const lines = String(o.text).split('\n');
        lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * 1.1));
        if (o.sub) {
          const fs = size * 0.38;
          ctx.font = `500 ${fs}px ${FONTES.info}`;
          ctx.fillStyle = o.ink === 'nanquim' ? CORES.sepia : inkOf(o);
          ctx.fillText(o.sub, x + 2 * S, y + lines.length * size * 1.1 + fs * 0.4);
        }
        ctx.restore();
      }
    }
  }
  if (b.outro) {
    const o = b.outro, d = Math.max(0.5, +o.dur || 8), p = (tAbs - (total - d)) / d;
    if (p > 0) {
      ctx.save();
      ctx.globalAlpha = ease(Math.min(1, p * 1.04)); ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
      ctx.fillStyle = o.to === 'cor' ? o.color || CORES.papel : CORES.papel;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}
/** O que vai para o exportador (opts.bookends). */
export function bookendsForExport(scene) {
  const sp = bookendSpan(scene);
  if (!sp.intro && !sp.outro) return null;
  const snap = JSON.parse(JSON.stringify({ canal: scene.canal }));
  return { intro: sp.intro, outro: sp.outro, draw: (ctx, W, H, tAbs, total) => drawBookends(ctx, W, H, tAbs, total, snap) };
}

// ---- conferir o vídeo pelas regras do guia (seção 6) ----
const LOUD_FX = /glitch|neon|rgb|vhs|pixel|flash|tremor|zoomBatida|zoomRitmo|camMao|vibracao|confete|coracoes|notas|holofote|prisma|rec$|termico|kenBurns|zoomBlur|desfoqueMov/i;
/** Lista de avisos (não muda nada no vídeo). */
export function videoIssues(state, { VFX_TYPES = {}, LAYER_TYPES = {}, MOTIONS = {} } = {}) {
  const out = [], sc = state.scene || {};
  if ((state.aspect || '16:9') !== '16:9') out.push(['formato', 'O canal usa 16:9 (1920×1080 ou 3840×2160). O vídeo está em ' + state.aspect + '.']);
  const res = state.exp?.res;
  if (res && !['1080p', '4K'].includes(res)) out.push(['resolucao', `Resolução ${res}: o guia pede 1080p (1920×1080) ou 4K (3840×2160).`]);
  const viz = (sc.layers || []).filter((l) => l.on !== false && !['texto', 'forma', 'imagem'].includes(l.type) && LAYER_TYPES[l.type] && !/agua|nuvem|nevoa|neblina|chuva|neve/i.test(l.type));
  if (viz.length) out.push(['viz', `Há ${viz.length} visualizador(es) de áudio (${viz.map((l) => LAYER_TYPES[l.type]?.name || l.type).slice(0, 3).join(', ')}). O guia não usa visualizador.`]);
  const loud = (sc.fx || []).filter((f) => f.on !== false && LOUD_FX.test(f.type));
  if (loud.length) out.push(['fx', `Efeitos fora do estilo do canal: ${loud.map((f) => VFX_TYPES[f.type]?.name || f.type).slice(0, 4).join(', ')} (nada de glitch, neon, flash ou câmera mexendo).`]);
  const react = (sc.fx || []).filter((f) => f.on !== false && (f.react || 0) > 0.15 && !LOUD_FX.test(f.type));
  if (react.length) out.push(['react', `${react.length} efeito(s) pulsam com a música. Para o movimento ficar calmo, ponha "reage ao som" perto de zero.`]);
  const mo = sc.bg?.motion;
  if (mo && /zoomIn|panLR|panRL|panUp|panDown|balanco|deriva/.test(mo)) out.push(['camera', `Movimento do fundo "${MOTIONS[mo]?.name || mo}": a câmera fica fixa (no máximo um zoom out bem lento). Nunca dê zoom em direção ao coelho.`]);
  if (mo === 'zoomOut') out.push(['zoomout', 'Zoom out em uma direção volta ao começo a cada ciclo (dá um pulo). Para o loop não ter emenda, use "Zoom vai e volta" bem fraco e lento.']);
  if ((sc.bg?.hand || 0) > 0.03 || (sc.bg?.pulse || 0) > 0.03) out.push(['camera2', 'Câmera na mão ou pulso com os graves estão ligados no fundo: a câmera do canal fica fixa.']);
  const texts = (sc.layers || []).filter((l) => l.type === 'texto' && l.on !== false && String(l.text || '').trim());
  if (texts.length) out.push(['texto', `Há ${texts.length} texto(s) no vídeo. Depois da abertura não aparece mais texto na tela (use a Abertura do canal, que só aparece no começo do arquivo).`]);
  const isRed = (hx) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hx || '')); if (!m) return false; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > 150 && g < 80 && b < 90; };
  const red = (sc.layers || []).filter((l) => l.on !== false && (isRed(l.color) || isRed(l.color2)));
  if (red.length) out.push(['vermelho', 'Há elementos vermelhos no vídeo: o único vermelho é o moletom do coelho.']);
  return out;
}
