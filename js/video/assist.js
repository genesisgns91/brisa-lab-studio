// Brisa Lab Studio — assistente da tela Vídeo (v1.74).
// Três ajudas, todas mostradas antes de mudar qualquer coisa (a pessoa marca o que quer e pode desfazer):
//  1) Pedido em texto → lista de mudanças (online: Workers Groq da Gênesis; offline: entende frases simples no aparelho);
//  2) Deixar leve → mede no aparelho quanto cada item custa por quadro e sugere o que tirar/simplificar;
//  3) Organizar → ordem frente/trás, textos sobrepostos ou saindo da tela, itens que nunca aparecem etc.
// Tudo aqui é lógica pura (sem tela): o app passa as medidas e aplica o resultado.
import { VFX_TYPES, newVfx } from './vfx.js';
import { LAYER_TYPES, COMMON_CONTROLS, newLayer, BG_ID, sceneStack } from './visuals.js';
import { ANIMS, FONTS } from './elements.js';

const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const num = (v, d = null) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? d : +v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const uid = () => Math.random().toString(36).slice(2, 9);
const HEX = /^#[0-9a-f]{6}$/i;
const r1 = (v) => Math.round(v * 10) / 10;
export const VIZ = Object.keys(LAYER_TYPES).filter((k) => !['texto', 'imagem', 'forma'].includes(k));
export const FILTERS = VFX_TYPES.filtro.controls.find((c) => c.key === 'preset').options;
const ANIM_IDS = new Set(ANIMS.map((a) => a.v)), FONT_IDS = new Set(FONTS.map((f) => f.v));
const ASPECTS = ['16:9', '9:16', '1:1', '4:5', '21:9', '4:3'];
const POS_Y = { topo: 0.14, cima: 0.14, meio: 0.5, centro: 0.5, baixo: 0.86, embaixo: 0.86 };

// ------------------------------------------------------------------ o que há no vídeo
/**
 * Lista do que há no vídeo, da frente para trás (pos 1 = na frente de tudo).
 * nameOf(k, o) vem do app (o mesmo nome que aparece na linha do tempo).
 */
export function describe(scene, L, nameOf = (k, o) => o.type || k) {
  const st = sceneStack(scene), n = st.length;
  return st.map(([k, o], i) => ({
    id: k === 'bg' ? BG_ID : o.id, k, o, type: k === 'bg' ? 'fundo' : o.type, name: nameOf(k, o), pos: n - i,
    on: k === 'bg' ? !o.hide : o.on !== false, t0: num(o.t0, 0), t1: num(o.t1, null), only: o.only || null,
  })).reverse();
}
const itemLine = (it, L) => `- id "${it.id}": ${it.k === 'bg' ? 'fundo' : it.k === 'fx' ? 'efeito ' + it.type : it.type === 'texto' ? 'texto' : it.type === 'imagem' ? 'imagem' : it.type === 'forma' ? 'forma' : 'visualizador ' + it.type}`
  + ` "${String(it.name).replace(/"/g, "'").slice(0, 50)}"`
  + (it.k === 'layer' && it.o.type === 'texto' ? ` (texto "${String(it.o.text || '').replace(/\s+/g, ' ').replace(/"/g, "'").slice(0, 60)}", y ${r1(it.o.y ?? 0.5)}, tamanho ${r1(it.o.size ?? 0.5)}, cor ${it.o.color})` : '')
  + (it.k === 'fx' ? ` (força ${r1(it.o.amount ?? 1)}${it.o.preset ? ', ' + it.o.preset : ''}${it.only ? ', só no item ' + it.only : ''})` : '')
  + `; aparece ${it.t0 ? 'de ' + r1(it.t0) + ' s' : 'do começo'} ${it.t1 != null ? 'até ' + r1(it.t1) + ' s' : 'até o fim'}`
  + (it.on ? '' : '; DESLIGADO') + `; posição ${it.pos}º a partir da frente`;

// ------------------------------------------------------------------ pedido → IA (Groq)
export function buildVideoPrompt(req, items, L, aspect) {
  const fx = Object.entries(VFX_TYPES).filter(([k]) => k !== 'lut').map(([k, d]) => `${k} (${d.name})`).join(', ');
  const viz = VIZ.map((k) => `${k} (${LAYER_TYPES[k].name})`).join(', ');
  return `Você é o assistente de edição de um app de vídeos calmos (música lofi, meditação, natureza) para o YouTube.
A pessoa pediu: "${String(req).slice(0, 600)}".
O vídeo tem ${Math.round(L)} s, formato ${aspect}. O que há nele agora (da frente para trás):
${items.map((it) => itemLine(it, L)).join('\n') || '- só o fundo'}

Transforme o pedido em AÇÕES deste app. Use SOMENTE estes tipos e valores:
- {"tipo":"texto","texto":"...","y":0.14,"tamanho":0.5,"cor":"#ffffff","fonte":"serif","negrito":false,"entrada":"fade","saida":"fade","inicio":0,"fim":null}
  fontes: ${[...FONT_IDS].join(', ')}; entrada/saida: ${[...ANIM_IDS].join(', ')}; y de 0 (topo) a 1 (embaixo); tamanho de 0.2 a 1.2.
- {"tipo":"efeito","efeito":"id","forca":0.6,"inicio":null,"fim":null,"em":null}  ("em" = id de um item para o efeito valer só nele)
  efeitos: ${fx}
- {"tipo":"filtro","filtro":"id","forca":0.7}  filtros: ${FILTERS.map((f) => `${f.v} (${f.t})`).join(', ')}
- {"tipo":"visualizador","visual":"id","cor":"#ffffff","transparencia":0.7}  visualizadores: ${viz}
- {"tipo":"ajustar","id":"id do item","prop":"opacity|size|x|y|rot|color|color2|text|font|amount|speed|count|anIn|anOut","valor":...}
- {"tipo":"tempo","id":"id","inicio":0,"fim":null}  (fim null = até o fim)
- {"tipo":"ordem","id":"id","para":"frente|tras"}
- {"tipo":"desligar","id":"id"} / {"tipo":"ligar","id":"id"} / {"tipo":"remover","id":"id"}
- {"tipo":"formato","formato":"16:9|9:16|1:1|4:5|21:9|4:3"}
- {"tipo":"leve"} quando a pessoa quiser o vídeo mais leve, rápido ou menor (o app mede e sugere sozinho)
- {"tipo":"organizar"} quando a pessoa quiser arrumar/organizar a edição (o app analisa sozinho)
Regras: use só ids da lista acima; tempos em segundos dentro do vídeo; mude só o que foi pedido; prefira poucos efeitos, um de cada vez, nada de pacotes de efeitos; mantenha o clima calmo do canal.
Responda APENAS com JSON válido, sem texto fora dele:
{"resposta":"uma frase curta em português dizendo o que vai mudar","acoes":[...]}`;
}

/** Lê a resposta da IA e devolve só ações válidas (o resto é descartado em silêncio). */
export function parseVideoAi(text, items, L) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('O assistente não devolveu mudanças.');
  let j; try { j = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('O assistente devolveu mudanças com erro de formato. Tente de novo.'); }
  const acts = (Array.isArray(j.acoes) ? j.acoes : []).slice(0, 20).map((x) => normAction(x, items, L)).filter(Boolean);
  return { resposta: String(j.resposta || '').slice(0, 300), acoes: acts };
}

const LAYER_PROPS = { opacity: [0, 1], size: [0.03, 8], x: [-0.2, 1.2], y: [-0.2, 1.2], rot: [-180, 180], speed: [0, 3], intensity: [0, 1.5] };
function ctrlsOf(it) {
  if (it.k === 'fx') return VFX_TYPES[it.o.type]?.controls || [];
  if (it.k === 'layer') return [...COMMON_CONTROLS, ...(LAYER_TYPES[it.o.type]?.extra || [])];
  return [];
}
/** Valida e limpa um valor para a propriedade de um item. undefined = não pode. */
function cleanProp(it, prop, v) {
  if (it.k === 'bg') {
    if (prop === 'opacity') return num(v) == null ? undefined : clamp(+v, 0, 1);
    if (['bright', 'contrast', 'sat'].includes(prop)) return num(v) == null ? undefined : clamp(+v, 0, 2);
    return undefined;
  }
  if (prop === 'color' || prop === 'color2') return HEX.test(String(v)) ? String(v) : undefined;
  if (prop === 'text') return it.o.type === 'texto' && v != null ? String(v).slice(0, 200) : undefined;
  if (prop === 'font') return it.o.type === 'texto' && FONT_IDS.has(v) ? v : undefined;
  if (prop === 'anIn' || prop === 'anOut') return it.k === 'layer' && ANIM_IDS.has(v) ? v : undefined;
  if (prop === 'bold' || prop === 'italic') return it.o.type === 'texto' ? !!v : undefined;
  if (prop === 'amount' && it.k === 'fx') return num(v) == null ? undefined : clamp(+v, 0, 1);
  const c = ctrlsOf(it).find((x) => x.key === prop);
  if (c?.type === 'select') return c.options.some((o) => o.v === v) ? v : undefined;
  if (c?.type === 'check') return !!v;
  if (num(v) == null) return undefined;
  if (c && c.min != null) return clamp(+v, c.min, c.max);
  if (it.k === 'layer' && LAYER_PROPS[prop]) return clamp(+v, ...LAYER_PROPS[prop]);
  return undefined;
}
const tm = (v, L) => (num(v) == null ? null : clamp(+v, 0, Math.max(0, L - 0.1)));

/** Uma ação só passa se tudo nela for válido. */
export function normAction(x, items, L) {
  if (!x || typeof x !== 'object') return null;
  const byId = new Map(items.map((it) => [it.id, it]));
  const t = String(x.tipo || '');
  if (t === 'texto') {
    const txt = String(x.texto ?? '').trim().slice(0, 200); if (!txt) return null;
    const y = typeof x.y === 'string' ? POS_Y[fold(x.y)] : num(x.y);
    return { tipo: 'texto', texto: txt, y: y == null ? null : clamp(y, 0.04, 0.96), tamanho: num(x.tamanho) == null ? null : clamp(+x.tamanho, 0.15, 1.5),
      cor: HEX.test(x.cor) ? x.cor : null, fonte: FONT_IDS.has(x.fonte) ? x.fonte : null, negrito: x.negrito == null ? null : !!x.negrito,
      entrada: ANIM_IDS.has(x.entrada) ? x.entrada : null, saida: ANIM_IDS.has(x.saida) ? x.saida : null, inicio: tm(x.inicio, L), fim: tm(x.fim, L) };
  }
  if (t === 'efeito') {
    const e = VFX_TYPES[x.efeito] ? x.efeito : findFx(x.efeito); if (!e || e === 'lut') return null;
    const em = x.em && byId.has(x.em) && byId.get(x.em).k !== 'fx' ? x.em : null;
    return { tipo: 'efeito', efeito: e, forca: num(x.forca) == null ? null : clamp(+x.forca, 0.05, 1), inicio: tm(x.inicio, L), fim: tm(x.fim, L), em };
  }
  if (t === 'filtro') {
    const f = FILTERS.find((o) => o.v === x.filtro) || FILTERS.find((o) => fold(o.t).includes(fold(x.filtro)) && fold(x.filtro).length > 2); if (!f) return null;
    return { tipo: 'filtro', filtro: f.v, forca: num(x.forca) == null ? 0.7 : clamp(+x.forca, 0.05, 1) };
  }
  if (t === 'visualizador') {
    const v = VIZ.includes(x.visual) ? x.visual : null; if (!v) return null;
    return { tipo: 'visualizador', visual: v, cor: HEX.test(x.cor) ? x.cor : null, transparencia: num(x.transparencia) == null ? null : clamp(+x.transparencia, 0.05, 1) };
  }
  if (t === 'formato') return ASPECTS.includes(x.formato) ? { tipo: 'formato', formato: x.formato } : null;
  if (t === 'leve' || t === 'organizar') return { tipo: t };
  const it = byId.get(x.id); if (!it) return null;
  if (t === 'ajustar') {
    const prop = String(x.prop || ''), v = cleanProp(it, prop, x.valor);
    return v === undefined ? null : { tipo: 'ajustar', id: it.id, prop, valor: v };
  }
  if (t === 'tempo') {
    if (it.k === 'bg') return null;
    const a = tm(x.inicio, L) ?? 0, b = tm(x.fim, L);
    return { tipo: 'tempo', id: it.id, inicio: a, fim: b != null && b > a + 0.2 ? b : null };
  }
  if (t === 'ordem') return x.para === 'frente' || x.para === 'tras' ? { tipo: 'ordem', id: it.id, para: x.para } : null;
  if (t === 'desligar' || t === 'ligar' || t === 'remover') return t === 'remover' && it.k === 'bg' ? null : { tipo: t, id: it.id };
  return null;
}
function findFx(q) {
  const f = fold(q); if (f.length < 3) return null;
  const hit = Object.entries(VFX_TYPES).find(([k, d]) => fold(k) === f || fold(d.name) === f) || Object.entries(VFX_TYPES).find(([, d]) => fold(d.name).includes(f));
  return hit ? hit[0] : null;
}

// ------------------------------------------------------------------ pedido → sem internet (frases simples)
const NUMS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, dez: 10, quinze: 15, vinte: 20, trinta: 30 };
function secsIn(s) {
  const m = s.match(/(\d+(?:[.,]\d+)?|\b(?:um|uma|dois|duas|tres|quatro|cinco|seis|dez|quinze|vinte|trinta)\b)\s*(s\b|seg|segundos?|min|minutos?)/);
  if (!m) return null;
  const v = NUMS[m[1]] ?? +m[1].replace(',', '.');
  return /^min/.test(m[2]) ? v * 60 : v;
}
/** Entende pedidos comuns sem internet. Devolve { acoes, resposta } (acoes vazia = não entendeu). */
export function parseLocal(req, items, L) {
  const raw = String(req || ''), s = fold(raw), s2 = s.replace(/-/g, ''), acts = [];
  const add = (a) => { const n = normAction(a, items, L); if (n) acts.push(n); };
  const quoted = raw.match(/["“”'‘’]([^"“”'‘’]{1,200})["“”'‘’]/);
  if (/\b(leve|lev[ae]|pesad|travand|lent[oa]|rapid|menor|engasg)/.test(s)) add({ tipo: 'leve' });
  if (/\b(organiz|arrum|bagun|ajeit)/.test(s)) add({ tipo: 'organizar' });
  const fmt = /\b(9[:x]16|vertical|shorts?|reels|tiktok|stories)\b/.test(s) ? '9:16' : /\b(1[:x]1|quadrad)/.test(s) ? '1:1' : /\b(4[:x]5|feed)\b/.test(s) ? '4:5' : /\b(21[:x]9|cinema scope|cinemascope)\b/.test(s) ? '21:9' : /\b4[:x]3\b/.test(s) ? '4:3' : /\b(16[:x]9|horizontal|deitad)/.test(s) ? '16:9' : null;
  if (fmt && /\b(format|deix|mud|vir|para|em)\b/.test(s)) add({ tipo: 'formato', formato: fmt });
  const remAll = /\b(tir|remov|apag|exclu|sem)\w*\b.*\b(todos? os |os )?efeitos\b/.test(s);
  if (remAll) for (const it of items) if (it.k === 'fx') add({ tipo: 'remover', id: it.id });
  if (quoted && /\b(texto|titulo|escrev|frase|legenda|nome|colo[cq]|poe|ponha|adicion)/.test(s)) {
    const sec = secsIn(s);
    const y = /\b(embaixo|em baixo|rodape|inferior|baixo)\b/.test(s) ? 0.86 : /\b(meio|centro)\b/.test(s) ? 0.5 : /\b(topo|em cima|superior)\b/.test(s) ? 0.14 : null;
    const ini = /\b(final|fim)\b/.test(s) ? Math.max(0, L - (sec || 8)) : 0;
    const fim = /\b(final|fim)\b/.test(s) ? null : /\b(comeco|inicio|abertura)\b/.test(s) || sec ? ini + (sec || 8) : null;
    add({ tipo: 'texto', texto: quoted[1], y, inicio: ini, fim, entrada: 'fade', saida: 'fade' });
  }
  if (!remAll) {
    const fl = /\bmais quent|\bquent/.test(s) ? 'quente' : /\bmais fri|\bfri[oa]\b|\bazulad/.test(s) ? 'frio' : /\bpreto e branco|\bp&b|\bpb\b/.test(s) ? 'pb' : null;
    const named = FILTERS.find((o) => o.v.length > 3 && s.includes(fold(o.t).split(' (')[0]) && /\bfiltro|\bcor|\btom|\bdeix|\bclima/.test(s));
    if (fl || named) add({ tipo: 'filtro', filtro: fl || named.v });
    // efeitos citados pelo nome ("neve", "vaga-lumes", "bokeh"…)
    if (/\b(colo[cq]|poe|ponh|adicion|bot|quer|inclu|com\b|acrescent|ter\b|tenha)/.test(s)) {
      let n = 0;
      for (const [k] of Object.entries(VFX_TYPES)) {
        if (k === 'lut' || k === 'filtro' || n >= 3) continue;
        if (fxWords(k).some((w) => new RegExp('\\b' + w + '\\b').test(s2))) { n++; add({ tipo: 'efeito', efeito: k }); }
      }
    }
  }
  // "tire/apague o texto X", "tire a neve": remove o item citado pelo nome
  if (/\b(tir|remov|apag|exclu)\w*\b/.test(s) && !remAll) {
    for (const it of items) {
      if (it.k === 'bg') continue;
      if (it.k === 'fx') { if (fxWords(it.type).some((w) => new RegExp('\\b' + w + '\\b').test(s2))) add({ tipo: 'remover', id: it.id }); continue; }
      const nm = fold(it.o.type === 'texto' ? it.o.text : it.name).trim();
      if (nm.length >= 4 && s.includes(nm)) add({ tipo: 'remover', id: it.id });
    }
  }
  return { acoes: dedupe(acts), resposta: acts.length ? '' : 'Sem internet eu entendo pedidos simples: texto entre aspas, filtros (mais quente, frio, preto e branco), efeitos pelo nome, formato, tirar efeitos, "deixar leve" e "organizar".' };
}
// palavras que citam um efeito: o id, o nome inteiro e a 1ª palavra do nome (se não for genérica)
const GENERIC = new Set(['luz', 'luzes', 'cores', 'cor', 'zoom', 'desfoque', 'camera', 'tela', 'filme', 'brilho', 'brilhos', 'so', 'duas', 'ar', 'foto', 'fita', 'tv', 'pulso', 'flash', 'reflexo', 'vidro', 'contorno', 'separacao', 'trocar', 'mapa', 'eco', 'janela', 'moldura', 'barras', 'tira', 'visor', 'console', 'ajustes', 'curvas', 'giro', 'foco', 'lente', 'sonho', 'estrelas', 'raios', 'tremor', 'vibracao', 'espelho']);
function fxWords(k) {
  const d = VFX_TYPES[k], nm = fold(d.name).replace(/-/g, '').replace(/\(.*\)/, '').trim(), first = nm.split(/[\s/]+/)[0];
  return [...new Set([fold(k), nm, ...(first.length >= 4 && !GENERIC.has(first) ? [first] : [])])].filter((w) => w.length >= 4).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}
const dedupe = (acts) => { const seen = new Set(); return acts.filter((a) => { const k = JSON.stringify(a); if (seen.has(k)) return false; seen.add(k); return true; }); };

// ------------------------------------------------------------------ como mostrar uma ação
export function actionLabel(a, items) {
  const nm = (id) => items.find((it) => it.id === id)?.name || 'item';
  const when = (i, f) => (i ? ` de ${fmt(i)}` : '') + (f != null ? ` até ${fmt(f)}` : i ? ' até o fim' : '');
  switch (a.tipo) {
    case 'texto': return `🔤 Texto “${a.texto.slice(0, 40)}”${when(a.inicio, a.fim)}`;
    case 'efeito': return `✨ Efeito ${VFX_TYPES[a.efeito].name}${a.em ? ' só em ' + nm(a.em) : ''}${when(a.inicio, a.fim)}`;
    case 'filtro': return `🎨 Filtro ${FILTERS.find((f) => f.v === a.filtro)?.t || a.filtro}`;
    case 'visualizador': return `〰️ ${LAYER_TYPES[a.visual].name}`;
    case 'ajustar': return `🎚️ ${nm(a.id)}: ${PROP_NAMES[a.prop] || a.prop} → ${typeof a.valor === 'number' ? r2(a.valor) : String(a.valor).slice(0, 30)}`;
    case 'tempo': return `⏱ ${nm(a.id)}: aparece${when(a.inicio, a.fim) || ' o vídeo todo'}`;
    case 'ordem': return `⇅ ${nm(a.id)}: ${a.para === 'frente' ? 'para a frente' : 'para trás'}`;
    case 'desligar': return `⏸ Desligar ${nm(a.id)}`;
    case 'ligar': return `▶ Ligar ${nm(a.id)}`;
    case 'remover': return `🗑 Tirar ${nm(a.id)}`;
    case 'formato': return `▭ Formato ${a.formato}`;
    case 'leve': return '⚡ Ver o que deixa o vídeo pesado';
    case 'organizar': return '🧹 Organizar a edição';
    case 'exportar': return `💾 Exportar ${a.fps ? 'em ' + a.fps + ' quadros/s' : a.res ? 'em ' + a.res : 'com qualidade ' + a.quality}`;
    default: return a.tipo;
  }
}
const PROP_NAMES = { opacity: 'transparência', size: 'tamanho', x: 'posição X', y: 'posição Y', rot: 'giro', color: 'cor', color2: 'cor 2', text: 'texto', font: 'fonte', amount: 'força', speed: 'velocidade', count: 'quantidade', anIn: 'entrada', anOut: 'saída', bright: 'brilho', contrast: 'contraste', sat: 'saturação' };
const r2 = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
const fmt = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = Math.round(s - m * 60); return m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`; };

// ------------------------------------------------------------------ aplicar
/**
 * Aplica as ações na cena (muda scene). ctx: { L, textName } .
 * Devolve { added: [ids], meta: ['leve'|'organizar'], aspect, exp: {fps,res,quality} } para o app terminar o serviço.
 */
export function applyActions(scene, acts, ctx = {}) {
  const L = ctx.L || 30, out = { added: [], meta: [], aspect: null, exp: {} };
  scene.order ||= sceneStack(scene).map(([k, o]) => (k === 'bg' ? BG_ID : o.id));
  const find = (id) => (id === BG_ID ? { k: 'bg', o: scene.bg } : scene.layers.find((l) => l.id === id) ? { k: 'layer', o: scene.layers.find((l) => l.id === id) } : scene.fx.find((f) => f.id === id) ? { k: 'fx', o: scene.fx.find((f) => f.id === id) } : null);
  const front = (id) => { scene.order = scene.order.filter((x) => x !== id); scene.order.push(id); };
  const setTime = (o, a, b) => { o.t0 = a || 0; o.t1 = b != null && b > o.t0 + 0.2 ? b : null; };
  for (const a of acts) {
    if (a.tipo === 'texto') {
      const n = newLayer('texto');
      Object.assign(n, { text: a.texto, y: a.y ?? nextTextY(scene), size: a.tamanho ?? 0.55, ...(a.cor ? { color: a.cor } : {}), ...(a.fonte ? { font: a.fonte } : {}),
        ...(a.negrito != null ? { bold: a.negrito } : {}), anIn: a.entrada || 'fade', anOut: a.saida || 'fade', anDur: 1 });
      setTime(n, a.inicio, a.fim);
      scene.layers.push(n); front(n.id); out.added.push(n.id);
    } else if (a.tipo === 'efeito') {
      const n = newVfx(a.efeito);
      if (a.forca != null && 'amount' in n) n.amount = a.forca;
      if (a.em) n.only = a.em; else if (a.inicio || a.fim != null) setTime(n, a.inicio, a.fim);
      scene.fx.push(n); front(n.id); out.added.push(n.id);
    } else if (a.tipo === 'filtro') {
      // um filtro só: se já há um filtro geral, troca o tipo dele em vez de empilhar outro
      const old = scene.fx.find((f) => f.type === 'filtro' && !f.only && !f.t0 && f.t1 == null);
      if (old) { old.preset = a.filtro; old.amount = a.forca; old.on = true; }
      else { const n = newVfx('filtro'); n.preset = a.filtro; n.amount = a.forca; scene.fx.push(n); front(n.id); out.added.push(n.id); }
    } else if (a.tipo === 'visualizador') {
      const n = newLayer(a.visual);
      if (a.cor) n.color = a.cor; if (a.transparencia != null) n.opacity = a.transparencia;
      scene.layers.push(n);
      // entra logo acima do fundo/imagens, atrás dos textos
      const firstText = scene.order.findIndex((id) => scene.layers.find((l) => l.id === id)?.type === 'texto');
      if (firstText >= 0) scene.order.splice(firstText, 0, n.id); else front(n.id);
      out.added.push(n.id);
    } else if (a.tipo === 'formato') out.aspect = a.formato;
    else if (a.tipo === 'leve' || a.tipo === 'organizar') out.meta.push(a.tipo);
    else if (a.tipo === 'exportar') Object.assign(out.exp, Object.fromEntries(['fps', 'res', 'quality'].filter((k) => a[k] != null).map((k) => [k, a[k]])));
    else {
      const f = find(a.id); if (!f) continue;
      const o = f.o;
      if (a.tipo === 'ajustar') { if (f.k === 'layer' && a.prop === 'size' && o.kf) delete o.kf; o[a.prop] = a.valor; }
      else if (a.tipo === 'tempo') setTime(o, a.inicio, a.fim);
      else if (a.tipo === 'desligar') { if (f.k === 'bg') o.hide = true; else o.on = false; }
      else if (a.tipo === 'ligar') { if (f.k === 'bg') o.hide = false; else o.on = true; }
      else if (a.tipo === 'ordem') {
        if (a.para === 'frente') front(a.id);
        else { scene.order = scene.order.filter((x) => x !== a.id); const bi = scene.order.indexOf(BG_ID); scene.order.splice(a.id === BG_ID ? 0 : bi === 0 ? 1 : 0, 0, a.id); if (a.id === BG_ID) scene.bgMoved = false; }
      } else if (a.tipo === 'remover') {
        if (f.k === 'layer') scene.layers = scene.layers.filter((x) => x !== o);
        if (f.k === 'fx') scene.fx = scene.fx.filter((x) => x !== o);
        scene.fx = scene.fx.filter((x) => x.only !== a.id); // efeitos presos ao item vão junto
        scene.order = scene.order.filter((x) => x !== a.id);
      } else if (a.tipo === 'reduzir') { for (const [k, v] of Object.entries(a.set)) o[k] = v; }
    }
  }
  return out;
}
function nextTextY(scene) {
  const ys = scene.layers.filter((l) => l.type === 'texto').map((l) => l.y ?? 0.5);
  for (const y of [0.14, 0.86, 0.5, 0.3, 0.7]) if (ys.every((v) => Math.abs(v - y) > 0.1)) return y;
  return 0.5;
}

// ------------------------------------------------------------------ organizar
/**
 * Sugestões para arrumar a edição. Cada uma = { key, title, why, on (marcada por padrão), acts }.
 * h: { boxOf(o) -> {x0,y0,x1,y1} em 0..1 ou null, L }
 */
export function organizePlan(scene, items, h = {}) {
  const L = h.L || 30, out = [];
  const st = sceneStack(scene), ids = new Set(items.map((it) => it.id));
  const layers = items.filter((it) => it.k === 'layer');
  const bg = scene.bg;
  // 1) efeito preso a um item que não existe mais
  const orphans = items.filter((it) => it.k === 'fx' && it.only && !ids.has(it.only));
  if (orphans.length) out.push({ key: 'orfaos', title: `Tirar ${orphans.length} efeito${orphans.length > 1 ? 's' : ''} sem dono`, why: 'Eram de um item que você apagou. Não aparecem em lugar nenhum, só ocupam a lista.', on: true, acts: orphans.map((it) => ({ tipo: 'remover', id: it.id })) });
  // 2) fundo na frente escondendo coisas
  const bi = st.findIndex((e) => e[0] === 'bg');
  const opaque = bg && !bg.hide && (bg.opacity ?? 1) > 0.98;
  const behind = opaque ? st.slice(0, bi).filter(([k, o]) => k === 'layer' && o.on !== false) : [];
  if (behind.length) out.push({ key: 'fundo', title: 'Levar o fundo para trás de tudo', why: `${behind.length} item${behind.length > 1 ? 's estão' : ' está'} atrás do fundo e não aparece${behind.length > 1 ? 'm' : ''} no vídeo.`, on: true, acts: [{ tipo: 'ordem', id: BG_ID, para: 'tras' }] });
  // 3) itens que começam depois do fim do vídeo
  const late = layers.concat(items.filter((it) => it.k === 'fx')).filter((it) => it.on && !it.only && it.t0 >= L - 0.2);
  if (late.length) out.push({ key: 'tarde', title: `Trazer ${late.length} item${late.length > 1 ? 's' : ''} para dentro do vídeo`, why: `Começa${late.length > 1 ? 'm' : ''} depois do fim (${Math.round(L)} s), então nunca aparece${late.length > 1 ? 'm' : ''}.`, on: true,
    acts: late.map((it) => { const d = it.t1 != null ? Math.max(1, it.t1 - it.t0) : 8; return { tipo: 'tempo', id: it.id, inicio: Math.max(0, L - d), fim: null }; }) });
  // 4) textos atrás de imagens/efeitos gerais (ficam cobertos ou borrados)
  const texts = st.map((e, i) => [e, i]).filter(([[k, o]]) => k === 'layer' && o.type === 'texto' && o.on !== false);
  const covered = texts.filter(([, i]) => st.slice(i + 1).some(([k, o]) => o.on !== false && ((k === 'fx' && !o.only && VFX_TYPES[o.type]?.group !== 'Molduras' && o.type !== 'filtro' && o.type !== 'ajustes') || (k === 'layer' && o.type !== 'texto'))));
  if (covered.length) out.push({ key: 'textos', title: 'Trazer os textos para a frente', why: `${covered.length > 1 ? covered.length + ' textos estão' : 'Um texto está'} atrás de imagens ou efeitos, que podem cobrir ou borrar as letras.`, on: true,
    acts: texts.map(([[, o]]) => ({ tipo: 'ordem', id: o.id, para: 'frente' })) });
  // 5) textos saindo da tela e textos um em cima do outro
  if (h.boxOf) {
    const boxes = new Map();
    for (const it of layers) if (it.on && it.o.type === 'texto') { const b = h.boxOf(it.o); if (b) boxes.set(it.id, b); }
    const fixes = [], ynow = new Map();
    for (const [id, b] of boxes) {
      const it = items.find((x) => x.id === id), o = it.o, w = b.x1 - b.x0, hh = b.y1 - b.y0, m = 0.03;
      if (b.x0 >= -0.005 && b.x1 <= 1.005 && b.y0 >= -0.005 && b.y1 <= 1.005) continue;
      const k = Math.min(1, (1 - 2 * m) / Math.max(w, 1e-3), (1 - 2 * m) / Math.max(hh, 1e-3));
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, nw = w * k, nh = hh * k;
      const ncx = clamp(cx, m + nw / 2, 1 - m - nw / 2), ncy = clamp(cy, m + nh / 2, 1 - m - nh / 2);
      if (k < 0.98) fixes.push({ tipo: 'ajustar', id, prop: 'size', valor: Math.round((o.size ?? 0.5) * k * 1000) / 1000 });
      if (Math.abs(ncx - cx) > 0.003) fixes.push({ tipo: 'ajustar', id, prop: 'x', valor: Math.round(((o.x ?? 0.5) + ncx - cx) * 1000) / 1000 });
      if (Math.abs(ncy - cy) > 0.003) { const v = Math.round(((o.y ?? 0.5) + ncy - cy) * 1000) / 1000; ynow.set(id, v); fixes.push({ tipo: 'ajustar', id, prop: 'y', valor: v }); }
      boxes.set(id, { x0: ncx - nw / 2, x1: ncx + nw / 2, y0: ncy - nh / 2, y1: ncy + nh / 2 });
    }
    if (fixes.length) out.push({ key: 'fora', title: 'Encaixar textos que saem da tela', why: 'Parte das letras fica cortada fora da imagem.', on: true, acts: fixes });
    // sobreposição (mesmo tempo e mesmo lugar): desce/sobe o mais novo para um lugar livre
    const list = [...boxes.entries()].map(([id, b]) => ({ id, b, it: items.find((x) => x.id === id) }));
    const moves = [], placed = [];
    const hit = (a, b, A, B) => Math.min(a.it.t1 ?? L, b.it.t1 ?? L) - Math.max(a.it.t0, b.it.t0) > 0.3 && A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1;
    for (const cur of list.slice().reverse()) { // de trás para a frente: o de trás fica, o da frente muda
      if (placed.some((p) => hit(cur, p, cur.b, p.b))) {
        const hh = cur.b.y1 - cur.b.y0, cy = (cur.b.y0 + cur.b.y1) / 2;
        const cands = [0.14, 0.86, 0.5, 0.3, 0.7, 0.22, 0.78].map((y) => ({ y, b: { ...cur.b, y0: y - hh / 2, y1: y + hh / 2 } }))
          .filter((c) => c.b.y0 >= 0.02 && c.b.y1 <= 0.98 && !placed.some((p) => hit(cur, p, c.b, p.b)))
          .sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy));
        if (cands.length) { const c = cands[0]; moves.push({ tipo: 'ajustar', id: cur.id, prop: 'y', valor: Math.round(((ynow.get(cur.id) ?? cur.it.o.y ?? 0.5) + c.y - cy) * 1000) / 1000 }); cur.b = c.b; }
      }
      placed.push(cur);
    }
    if (moves.length) out.push({ key: 'sobre', title: `Separar ${moves.length > 1 ? moves.length + ' textos' : 'um texto'} que fica${moves.length > 1 ? 'm' : ''} em cima de outro`, why: 'Aparecem ao mesmo tempo no mesmo lugar e as letras se misturam.', on: true, acts: moves });
  }
  // 6) efeitos repetidos (mesmo tipo, mesmo jeito, mesmo tempo)
  const seen = new Map(), dup = [];
  for (const it of items) if (it.k === 'fx' && it.on) { const k = [it.type, it.o.preset, it.only, it.t0, it.t1].join('|'); if (seen.has(k)) dup.push(it); else seen.set(k, it); }
  if (dup.length) out.push({ key: 'repetidos', title: `Tirar ${dup.length} efeito${dup.length > 1 ? 's' : ''} repetido${dup.length > 1 ? 's' : ''}`, why: 'O mesmo efeito está duas vezes no mesmo trecho. Se foi de propósito (para ficar mais forte), deixe desmarcado.', on: false, acts: dup.map((it) => ({ tipo: 'remover', id: it.id })) });
  // 7) itens desligados acumulados
  const off = items.filter((it) => it.k !== 'bg' && !it.on);
  if (off.length >= 2) out.push({ key: 'desligados', title: `Apagar ${off.length} itens desligados`, why: 'Estão desligados e não aparecem. Apagar só limpa a lista; deixe desmarcado se ainda vai usar.', on: false, acts: off.map((it) => ({ tipo: 'remover', id: it.id })) });
  return out;
}

// ------------------------------------------------------------------ deixar leve
/** Itens que dá para medir (tirar da cena para ver quanto ela fica mais rápida). */
export function measurable(scene) {
  const list = [];
  if (scene.bg && !scene.bg.hide) list.push({ id: BG_ID, k: 'bg' });
  for (const l of scene.layers) if (l.on !== false) list.push({ id: l.id, k: 'layer' });
  for (const f of scene.fx) if (f.on !== false) list.push({ id: f.id, k: 'fx' });
  for (const l of scene.layers) if (l.on !== false) for (const e of l.fx || []) if (e.on !== false) list.push({ id: l.id + '/' + e.id, k: 'elfx', of: l.id, fx: e.id });
  return list;
}
/** A mesma cena sem um item (para medir quanto ele custa). */
export function without(scene, m) {
  if (m.k === 'bg') return { ...scene, bg: { ...scene.bg, hide: true } };
  if (m.k === 'layer') return { ...scene, layers: scene.layers.filter((l) => l.id !== m.id), fx: scene.fx.filter((f) => f.only !== m.id) };
  if (m.k === 'fx') return { ...scene, fx: scene.fx.filter((f) => f.id !== m.id) };
  if (m.k === 'elfx') return { ...scene, layers: scene.layers.map((l) => (l.id === m.of ? { ...l, fx: l.fx.filter((e) => e.id !== m.fx) } : l)) };
  return scene;
}
/** Tempos de amostra espalhados pelo vídeo (mais o começo de cada item, para pegar quem aparece pouco). */
export function sampleTimes(scene, L, n = 6) {
  const ts = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * L);
  for (const o of [...scene.layers, ...scene.fx]) if (o.t0 > 0 || o.t1 != null) { const a = o.t0 || 0, b = o.t1 ?? L; ts.push(Math.min(L - 0.05, (a + b) / 2)); }
  return [...new Set(ts.map((t) => Math.round(t * 10) / 10))].slice(0, n + 6);
}

/**
 * Monta as sugestões a partir das medidas.
 * r = { base: ms por quadro com tudo, costs: [{ id, k, of?, fx?, ms }], W, H, frames, fileMB, exp: {fps,res,quality}, sizes: {res: [w,h]} }
 */
export function lightPlan(scene, items, r, h = {}) {
  const out = [], total = Math.max(0.01, r.base);
  const byId = new Map(items.map((it) => [it.id, it]));
  const share = (ms) => Math.round((100 * ms) / total);
  // invisíveis: custam e não aparecem
  const ghost = [];
  for (const it of items) {
    if (it.k === 'bg' || !it.on) continue;
    const o = it.o;
    const zero = (it.k === 'layer' && (o.opacity ?? 1) < 0.01) || (it.k === 'fx' && 'amount' in o && (o.amount ?? 1) < 0.01);
    if (zero) ghost.push([it, 'está com força/transparência zero']);
  }
  if (ghost.length) out.push({ key: 'invisiveis', title: `Tirar ${ghost.length} item${ghost.length > 1 ? 's' : ''} que não aparece${ghost.length > 1 ? 'm' : ''}`, why: ghost.map(([it, w]) => `${it.name}: ${w}`).join('; ') + '.', on: true, acts: ghost.map(([it]) => ({ tipo: 'remover', id: it.id })) });
  // os que mais pesam
  const heavy = r.costs.filter((c) => c.ms >= Math.max(1.5, total * 0.12)).sort((a, b) => b.ms - a.ms).slice(0, 6);
  for (const c of heavy) {
    if (c.k === 'bg') { out.push({ key: 'h-bg', title: `O fundo leva ${share(c.ms)}% do tempo de cada quadro`, why: h.bgWhy || 'É normal o fundo pesar mais. Um vídeo de fundo em resolução menor (1080p) deixa tudo mais leve.', on: false, acts: [], info: true, ms: c.ms }); continue; }
    if (c.k === 'elfx') {
      const it = byId.get(c.of), e = it?.o.fx?.find((x) => x.id === c.fx); if (!it || !e) continue;
      out.push({ key: 'h-' + c.id, title: `Desligar o efeito do item ${it.name}`, why: `Pesa ${share(c.ms)}% de cada quadro.`, on: false, ms: c.ms, acts: [{ tipo: 'reduzir', id: it.id, set: { fx: it.o.fx.map((x) => (x.id === e.id ? { ...x, on: false } : x)) } }] });
      continue;
    }
    const it = byId.get(c.id); if (!it) continue;
    const o = it.o, acts = [], half = {};
    if (it.k === 'layer' && o.type === 'imagem' && o.rmbg) { out.push({ key: 'h-' + c.id, title: `${it.name}: desligar "remover fundo"`, why: `O recorte por IA roda em todo quadro e pesa ${share(c.ms)}%. Se a imagem já não tem fundo (PNG), ele não é preciso.`, on: false, ms: c.ms, acts: [{ tipo: 'reduzir', id: it.id, set: { rmbg: false } }] }); continue; }
    if (typeof o.count === 'number' && o.count > 16) half.count = Math.max(10, Math.round(o.count / 2));
    if (Object.keys(half).length) out.push({ key: 'h-' + c.id, title: `${it.name}: metade da quantidade`, why: `Pesa ${share(c.ms)}% de cada quadro. Com metade (${half.count}) fica parecido e bem mais leve.`, on: false, ms: c.ms, acts: [{ tipo: 'reduzir', id: it.id, set: half }] });
    else acts.push({ tipo: 'desligar', id: it.id });
    if (acts.length) out.push({ key: 'h-' + c.id, title: `Desligar ${it.name}`, why: `Pesa ${share(c.ms)}% de cada quadro. Fica guardado: dá para ligar de novo.`, on: false, ms: c.ms, acts });
  }
  // exportação
  const e = r.exp || {};
  if (e.fps > 30) out.push({ key: 'fps', title: 'Exportar em 30 quadros por segundo', why: `Em ${e.fps} quadros/s o app desenha o dobro de quadros e o arquivo fica bem maior. Para vídeos calmos, 30 fica igual.`, on: true, acts: [{ tipo: 'exportar', fps: 30 }] });
  if (/^(4k|2160p|1440p|2k)$/i.test(String(e.res))) out.push({ key: 'res', title: 'Exportar em 1080p', why: 'Resoluções acima de 1080p levam 2 a 4 vezes mais tempo e o arquivo fica muito maior.', on: false, acts: [{ tipo: 'exportar', res: '1080p' }] });
  if (e.quality === 'maxima') out.push({ key: 'q', title: 'Tamanho do arquivo: Equilibrada', why: 'O YouTube recomprime todo vídeo; em cenas calmas a Equilibrada fica igual na tela e o arquivo cai pela metade.', on: false, acts: [{ tipo: 'exportar', quality: 'equilibrada' }] });
  const grain = items.filter((it) => it.k === 'fx' && it.on && it.type === 'granulado' && (it.o.amount ?? 0) > 0.25);
  if (grain.length) out.push({ key: 'grao', title: 'Granulado mais suave', why: 'Grão novo em cada quadro é o que mais aumenta o arquivo (e o YouTube alisa boa parte dele).', on: false, acts: grain.map((it) => ({ tipo: 'ajustar', id: it.id, prop: 'amount', valor: 0.2 })) });
  return out;
}
