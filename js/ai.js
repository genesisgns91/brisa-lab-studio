// Assistente de composição (opcional, precisa de internet).
// Usa os Workers da Gênesis (Groq): POST { prompt } -> { resposta }.
// A IA só devolve PARÂMETROS (estilo, tom, sons, arranjo). Todo o áudio continua
// sendo gerado por código no aparelho; sem internet o app funciona normalmente.
import { SOUNDS } from './audio/nature.js';
import { STYLES, INSTRUMENTS, FX_PRESETS, KEYS } from './audio/music.js';

export const WORKERS = [
  'https://gns91-groq-proxy.genesisgns.workers.dev/',
  'https://certificados-groq-proxy.genesisgns.workers.dev/',
  'https://forzion-gpt-proxy.genesisgns.workers.dev/',
  'https://mamoot-gpt-proxy.genesisgns.workers.dev/',
  'https://groq-stock2.almatie-stock2.workers.dev/',
  'https://almatie-groq.almatie-stock.workers.dev/',
  'https://gecamaite.genesisgns.workers.dev/',
  'https://xiicarina-groq.almatie-stock.workers.dev/',
  'https://flow-groq.almatie-stock.workers.dev/',
];

export const VISUAL_IDS = ['chuva', 'calmo', 'lofi', 'classico', 'meditacao', 'fogo', 'noite', 'romantico', 'moksha'];

// v1.74: pedidos mais rápidos e com menos erro.
//  • começa pelo Worker que respondeu bem por último (antes a ordem era sorteada a cada pedido);
//  • quem falhou vai para o fim da fila por 10 min;
//  • resposta sem JSON válido não vira erro na tela: pede de novo (a outro Worker) lembrando do formato;
//  • um prazo total (não 40 s por Worker × 9 Workers = até 6 min esperando);
//  • cache: true reaproveita a mesma pergunta por 5 min (desligado por padrão: "tentar de novo" deve trazer outra resposta).
const AI_OK = 'brisa-ai-ok', AI_BAD = 'brisa-ai-bad';
const memo = new Map(); // prompt -> { t, txt }
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
/** Ordem de tentativa: o último que funcionou, depois os outros sorteados, e os que falharam há pouco no fim. */
export function workerOrder(now = Date.now()) {
  const ok = lsGet(AI_OK, null), bad = lsGet(AI_BAD, {});
  const recent = (u) => now - (bad[u] || 0) < 600000;
  const rest = WORKERS.filter((u) => u !== ok).sort(() => Math.random() - 0.5);
  const list = [...(WORKERS.includes(ok) ? [ok] : []), ...rest];
  return [...list.filter((u) => !recent(u)), ...list.filter(recent)];
}
/** true se o texto tem um objeto JSON que dá para ler (todas as funções do app pedem JSON). */
export function hasJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return false;
  try { JSON.parse(text.slice(a, b + 1)); return true; } catch { return false; }
}
const JSON_AGAIN = '\n\nIMPORTANTE: a resposta anterior veio fora do formato. Responda SOMENTE com o JSON válido pedido acima, sem texto antes ou depois, sem comentários e sem vírgula sobrando.';

/** Envia o prompt aos Workers até um responder com JSON válido (json: false aceita qualquer texto). */
export async function ask(prompt, { signal, timeout = 40000, json = true, total = Math.max(60000, timeout * 1.6), cache = false } = {}) {
  if (!navigator.onLine) throw new Error('Sem internet: o assistente precisa estar online (o resto do app funciona offline).');
  const hit = cache && memo.get(prompt);
  if (hit && Date.now() - hit.t < 300000) return hit.txt;
  const list = workerOrder(), end = performance.now() + total;
  let lastErr, p = prompt, formatErr = 0;
  for (const url of list) {
    const left = end - performance.now();
    if (left < 3000) break;
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), Math.min(timeout, left));
    const onAbort = () => ctl.abort();
    signal?.addEventListener('abort', onAbort);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: p }), signal: ctl.signal });
      const j = await r.json().catch(() => ({}));
      if (r.ok && typeof j.resposta === 'string' && j.resposta.trim()) {
        if (!json || hasJson(j.resposta)) {
          lsSet(AI_OK, url); const bad = lsGet(AI_BAD, {}); if (bad[url]) { delete bad[url]; lsSet(AI_BAD, bad); }
          if (cache) { memo.set(prompt, { t: Date.now(), txt: j.resposta }); if (memo.size > 30) memo.delete(memo.keys().next().value); }
          return j.resposta;
        }
        // respondeu, mas fora do formato: tenta de novo (outro Worker) lembrando do formato; não marca como ruim
        formatErr++; p = prompt + JSON_AGAIN; lastErr = new Error('resposta fora do formato');
        if (formatErr >= 3) break;
        continue;
      }
      lastErr = new Error(j.error || 'HTTP ' + r.status);
      lsSet(AI_BAD, { ...lsGet(AI_BAD, {}), [url]: Date.now() });
    } catch (e) {
      if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      lastErr = e; lsSet(AI_BAD, { ...lsGet(AI_BAD, {}), [url]: Date.now() });
    } finally { clearTimeout(tm); signal?.removeEventListener('abort', onAbort); }
  }
  throw new Error('Nenhum assistente respondeu agora (' + (lastErr?.message || 'erro') + '). Tente de novo em instantes.');
}

export function buildPrompt(desc, target) {
  const sounds = SOUNDS.filter((s) => !s.hidden).map((s) => `${s.id} (${s.name})`).join(', ');
  const styles = Object.entries(STYLES).map(([id, s]) => `${id} (${s.name}: ${s.uso})`).join(', ');
  return `Você é um produtor musical especialista em música para relaxar, meditar, dormir e estudar, para vídeos longos do YouTube.
O usuário quer: "${desc}".
Monte um projeto ORIGINAL e harmonioso para um app que gera tudo por síntese. Escolha só entre as opções abaixo.
Estilos de música: ${styles}.
Sons disponíveis: ${sounds}.
Instrumentos: ${Object.keys(INSTRUMENTS).join(', ')}.
Efeitos: ${Object.keys(FX_PRESETS).join(', ')}. Temas visuais: ${VISUAL_IDS.join(', ')}.
Tons: 0=C, 1=C#, 2=D, 3=Eb, 4=E, 5=F, 6=F#, 7=G, 8=Ab, 9=A, 10=Bb, 11=B.
Regras de harmonia: sons tonais (tigelas, OM, tanpura, binaural, tom, sinos) devem combinar com o tom da música; não exagere no número de sons (2 a 5); volumes de natureza baixos quando houver música; ${target === 'timeline' ? 'crie um arranjo com começo suave, desenvolvimento e final que volte ao início (para loop), de 3 a 12 minutos, em até 4 faixas.' : 'pense num loop contínuo.'}
Responda APENAS com JSON válido, sem texto antes ou depois, neste formato:
{"titulo":"nome curto","estilo":"id","bpm":60,"tom":0,"efeito":"meditacao","instrumentos":{"chords":"piano","melody":"bansuri","pad":"tanpura","extra":"sinos"},"partes":{"drums":false,"bass":true,"chords":true,"melody":true,"pad":true,"extra":true},"volume_musica":0.8,
"sons":[{"id":"chuva","volume":0.3,"altura":0,"graves":0,"agudos":0,"intensidade":0.5}],
"linha_do_tempo":[{"tipo":"musica","faixa":1,"inicio":0,"repeticoes":3,"fade_in":4,"fade_out":6,"volume":0.8},{"tipo":"som","id":"chuva","faixa":2,"inicio":0,"repeticoes":6,"duracao_loop":30,"fade_in":3,"fade_out":5,"volume":0.4}],
"visual":"moksha","titulo_youtube":"título atraente e honesto","descricao_youtube":"2 a 4 frases em português explicando o propósito, sem promessas médicas","tags":["..."]}`;
}

/** Extrai e valida o JSON da resposta. */
export function parsePlan(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('O assistente não devolveu um plano válido.');
  let j;
  try { j = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('O assistente devolveu um plano com erro de formato. Tente de novo.'); }
  const clamp = (v, lo, hi, d) => (v !== null && v !== '' && Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d); // a IA às vezes manda null: vale o padrão
  const ids = new Set(SOUNDS.map((s) => s.id));
  const plan = {
    titulo: String(j.titulo || 'Criação do assistente').slice(0, 60),
    estilo: STYLES[j.estilo] ? j.estilo : null,
    bpm: clamp(j.bpm, 40, 140, null),
    tom: clamp(j.tom, 0, 11, null),
    efeito: FX_PRESETS[j.efeito] ? j.efeito : null,
    instrumentos: Object.fromEntries(Object.entries(j.instrumentos || {}).filter(([k, v]) => ['chords', 'melody', 'pad', 'extra'].includes(k) && INSTRUMENTS[v])),
    partes: Object.fromEntries(Object.entries(j.partes || {}).filter(([k]) => ['drums', 'bass', 'chords', 'melody', 'pad', 'extra'].includes(k)).map(([k, v]) => [k, !!v])),
    volume_musica: clamp(j.volume_musica, 0, 1, 0.8),
    sons: (Array.isArray(j.sons) ? j.sons : []).filter((s) => ids.has(s?.id)).slice(0, 8).map((s) => ({
      id: s.id, volume: clamp(s.volume, 0, 1, 0.4), altura: Math.round(clamp(s.altura, -12, 12, 0)),
      graves: Math.round(clamp(s.graves, -12, 12, 0)), agudos: Math.round(clamp(s.agudos, -12, 12, 0)), intensidade: clamp(s.intensidade, 0, 1, 0.5) })),
    linha: (Array.isArray(j.linha_do_tempo) ? j.linha_do_tempo : []).slice(0, 16).filter((c) => c && (c.tipo === 'musica' || ids.has(c.id))).map((c) => ({
      tipo: c.tipo === 'musica' ? 'musica' : 'som', id: c.id, faixa: Math.round(clamp(c.faixa, 1, 6, 1)), inicio: clamp(c.inicio, 0, 3600, 0),
      repeticoes: Math.round(clamp(c.repeticoes, 1, 60, 2)), duracao_loop: clamp(c.duracao_loop, 10, 120, 30),
      fade_in: clamp(c.fade_in, 0, 20, 2), fade_out: clamp(c.fade_out, 0, 20, 3), volume: clamp(c.volume, 0, 1.5, 0.7) })),
    visual: VISUAL_IDS.includes(j.visual) ? j.visual : null,
    titulo_youtube: String(j.titulo_youtube || '').slice(0, 100),
    descricao_youtube: String(j.descricao_youtube || '').slice(0, 1200),
    tags: (Array.isArray(j.tags) ? j.tags : []).map(String).slice(0, 15),
  };
  return plan;
}

export { KEYS };

// ------------------------------------------------------------------ opções de instrumento
import { THEMES, PATTERNS, KITS } from './audio/instruments.js';
import { SCALES } from './audio/music.js';

export function buildOptionsPrompt(desc, project, count = 4) {
  const insts = Object.entries(INSTRUMENTS).map(([id, n]) => `${id} (${n})`).join(', ');
  return `Você é um arranjador musical. O usuário pediu um som de instrumento: "${desc}".
Crie ${count} OPÇÕES DIFERENTES entre si (timbre, padrão, registro ou clima), todas fiéis ao pedido, para um app que sintetiza tudo por código.
Projeto atual: tom ${KEYS[project.key || 0]}, ${project.bpm || 70} BPM.
Use SOMENTE estes valores:
- instrumento: ${insts}, ou "kit" para percussão (ids que começam com "r" são gravações reais de instrumentos; prefira-os quando o pedido falar em som real, acústico, natural ou orgânico)
- kit (só se instrumento = kit): ${Object.entries(KITS).map(([id, k]) => `${id} (${k.name})`).join(', ')}
- padrao: ${Object.entries(PATTERNS).map(([id, n]) => `${id} (${n})`).join(', ')} (kit usa sempre "ritmo")
- tema: ${Object.entries(THEMES).map(([id, t]) => `${id} (${t.name})`).join(', ')}
- escala: ${Object.keys(SCALES).join(', ')}
Responda APENAS com JSON, sem texto fora dele:
{"opcoes":[{"nome":"nome curto em português","descricao":"uma frase","instrumento":"id","kit":null,"padrao":"id","tema":"id","escala":"id","oitava":0,"densidade":0.4,"espaco":0.6,"brilho":0.5,"lofi":0,"compassos":4}]}
oitava de -2 a 2; densidade, espaco, brilho e lofi de 0 a 1; compassos 2, 4 ou 8.`;
}

export function parseOptions(text, project) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('O assistente não devolveu opções válidas.');
  let j;
  try { j = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('O assistente devolveu opções com erro de formato.'); }
  const clamp = (v, lo, hi, d) => (v !== null && v !== '' && Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d); // a IA às vezes manda null: vale o padrão
  const out = [];
  for (const o of (Array.isArray(j.opcoes) ? j.opcoes : []).slice(0, 6)) {
    if (!o || typeof o !== 'object') continue;
    const kit = o.instrumento === 'kit' || KITS[o.kit] && !INSTRUMENTS[o.instrumento];
    if (!kit && !INSTRUMENTS[o.instrumento]) continue;
    const theme = THEMES[o.tema] ? o.tema : 'meditacao';
    const th = THEMES[theme];
    out.push({
      name: String(o.nome || 'Opção').slice(0, 40), desc: String(o.descricao || '').slice(0, 140), theme,
      inst: kit ? 'kit' : o.instrumento, kit: kit ? (KITS[o.kit] ? o.kit : 'lofi') : null,
      pat: kit ? 'ritmo' : (PATTERNS[o.padrao] && o.padrao !== 'ritmo' ? o.padrao : 'melodia'),
      key: project.key || 0, bpm: project.bpm || th.bpm, bars: [2, 4, 8].includes(+o.compassos) ? +o.compassos : 4,
      scale: SCALES[o.escala] ? o.escala : th.scale, oct: Math.round(clamp(o.oitava, -2, 2, 0)), dens: clamp(o.densidade, 0.1, 0.95, 0.45),
      space: clamp(o.espaco, 0, 1, th.space), bright: clamp(o.brilho, 0, 1, th.bright), lofi: clamp(o.lofi, 0, 1, th.lofi), swing: th.swing || 0,
      seed: Math.floor(Math.random() * 1e9),
    });
  }
  if (!out.length) throw new Error('O assistente não sugeriu instrumentos válidos.');
  return out;
}
