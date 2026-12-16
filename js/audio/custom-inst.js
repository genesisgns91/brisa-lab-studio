// Brisa Lab Studio — "Meus sons": instrumentos criados a partir de um pedido em texto (v1.59).
// O texto vira PARÂMETROS da síntese que o app já tem (makeGenInst + colorChain).
// Online: os Workers Groq da Gênesis sugerem os parâmetros. Offline: um montador por
// palavras-chave faz o mesmo no aparelho. Nenhuma amostra nova e nenhum serviço pago.
import { CUSTOM_INST } from './inst-defs.js';
import { INSTRUMENTS } from './music.js';
import { INST_TYPES } from './inst-types.js';

export { CUSTOM_INST };

/** Papel do som: define o padrão de notas usado na prévia e nas variações. */
export const ROLES = {
  melodia: { name: 'Melodia', pat: 'melodia', theme: 'meditacao', dens: 0.45, oct: 0 },
  pad: { name: 'Fundo (pad)', pat: 'acordes', theme: 'ambiente', dens: 0.35, oct: 0 },
  sino: { name: 'Sino / tigela', pat: 'gotas', theme: 'tibetano', dens: 0.3, oct: 0 },
  dedilhado: { name: 'Dedilhado / arpejo', pat: 'arpejo', theme: 'meditacao', dens: 0.5, oct: 0 },
  baixo: { name: 'Grave (baixo)', pat: 'baixo', theme: 'hiphop', dens: 0.5, oct: -1 },
  drone: { name: 'Drone (nota contínua)', pat: 'drone', theme: 'meditacao', dens: 0.5, oct: -1 },
};

const TYPE = { id: 'meus', name: 'Meus sons (criados)', icon: '✨', insts: [] };
if (!INST_TYPES.some((t) => t.id === 'meus')) INST_TYPES.unshift(TYPE);
const meusType = () => INST_TYPES.find((t) => t.id === 'meus');

export const isCustom = (id) => typeof id === 'string' && id.startsWith('u_');
export const customDef = (id) => CUSTOM_INST[id] || null;
/** Lista de sons salvos (sem os temporários das prévias). */
export const savedCustom = () => Object.values(CUSTOM_INST).filter((d) => d && d.id && !d.tmp).sort((a, b) => (b.created || 0) - (a.created || 0));

/** Coloca o som na lista de instrumentos (Estúdio, Editor, Música). */
export function register(def) {
  CUSTOM_INST[def.id] = def;
  if (!def.tmp) INSTRUMENTS[def.id] = '✨ ' + def.name;
  const t = meusType();
  if (!def.tmp && !t.insts.includes(def.id)) t.insts.unshift(def.id);
}
export function unregister(id) {
  delete CUSTOM_INST[id];
  delete INSTRUMENTS[id];
  const t = meusType(); const k = t.insts.indexOf(id); if (k >= 0) t.insts.splice(k, 1);
}

// ------------------------------------------------------------------ limites seguros
const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
const OSC = ['sine', 'triangle', 'square', 'sawtooth', 'fatsine', 'fattriangle', 'fatsquare', 'fatsawtooth'];
const ENV_LIM = [[0.001, 4], [0.05, 12], [0, 1], [0.05, 10]];
const env4 = (e, d) => (Array.isArray(e) && e.length >= 4 ? e.slice(0, 4).map((v, i) => num(v, ENV_LIM[i][0], ENV_LIM[i][1], d[i])) : d.slice());

/** Garante que os parâmetros (da IA ou dos controles) sejam válidos e não machuquem o ouvido. */
export function sanitize(raw = {}) {
  const g = raw.gen || raw.sintese || {};
  const type = ['synth', 'fm', 'pluck'].includes(g.type || g.tipo) ? g.type || g.tipo : 'synth';
  const gen = { type };
  if (type === 'pluck') {
    const p = Array.isArray(g.pluck) ? g.pluck : [];
    gen.pluck = [num(p[0], 0.1, 4, 1.1), num(p[1], 800, 9000, 5200), num(p[2], 0.8, 0.995, 0.98), num(p[3], 800, 12000, 6500)];
  } else {
    gen.env = env4(g.env, type === 'fm' ? [0.002, 2, 0, 1.5] : [0.05, 0.6, 0.7, 1]);
    if (type === 'fm') {
      gen.harm = num(g.harm, 0.25, 12, 2);
      gen.mod = num(g.mod, 0, 20, 1.5);
      if (Array.isArray(g.menv)) gen.menv = env4(g.menv, [0.002, 0.5, 0.1, 0.5]);
    } else if (Array.isArray(g.osc)) {
      const parts = g.osc.slice(0, 12).map((v) => num(v, 0, 1, 0));
      gen.osc = parts.some((v) => v > 0) ? parts : 'triangle';
    } else {
      gen.osc = OSC.includes(g.osc) ? g.osc : 'triangle';
      if (gen.osc.startsWith('fat')) { const f = Array.isArray(g.fat) ? g.fat : []; gen.fat = [Math.round(num(f[0], 2, 5, 3)), num(f[1], 5, 40, 18)]; }
    }
  }
  if (g.lp) { gen.lp = num(g.lp, 200, 12000, 4000); if (g.q) gen.q = num(g.q, 0.3, 6, 0.7); }
  if (Array.isArray(g.peak)) gen.peak = [num(g.peak[0], 200, 8000, 2000), num(g.peak[1], -6, 8, 3)];
  if (Array.isArray(g.trem) && num(g.trem[1], 0, 1, 0) > 0.01) gen.trem = [num(g.trem[0], 0.1, 12, 4), num(g.trem[1], 0, 1, 0.3)];
  if (Array.isArray(g.vib) && num(g.vib[1], 0, 0.4, 0) > 0.005) gen.vib = [num(g.vib[0], 0.1, 10, 5), num(g.vib[1], 0, 0.4, 0.05)];
  if (num(g.chorus, 0, 1, 0) > 0.01) gen.chorus = num(g.chorus, 0, 1, 0);
  if (num(g.dist, 0, 0.8, 0) > 0.01) gen.dist = num(g.dist, 0, 0.8, 0);
  if (num(g.cheby, 0, 0.5, 0) > 0.01) gen.cheby = num(g.cheby, 0, 0.5, 0);
  if (Array.isArray(g.breath) && num(g.breath[0], 0, 0.6, 0) > 0.01 && type !== 'pluck') gen.breath = [num(g.breath[0], 0, 0.6, 0.2), num(g.breath[1], 300, 4000, 1800)];
  if (Array.isArray(g.formants)) {
    const f = g.formants.filter(Array.isArray).slice(0, 3).map((x) => [num(x[0], 200, 5000, 800), num(x[1], 0.5, 10, 4), num(x[2], -12, 12, 6)]);
    if (f.length) gen.formants = f;
  }
  // volume: o bloco é nivelado na renderização; aqui só um limite seguro para tocar ao vivo (Estúdio e Música)
  gen.vol = type === 'pluck' ? num(g.vol, -6, 4, 0) : type === 'fm' ? num(g.vol, -18, 0, -6) : num(g.vol, -22, -4, gen.osc && String(gen.osc).startsWith('fat') ? -14 : -10);
  const c = raw.color || raw.cor || {};
  const color = {};
  if (num(c.hp, 0, 1000, 0) >= 20) color.hp = num(c.hp, 20, 1000, 60);
  if (num(c.sat, 0, 0.8, 0) > 0.01) color.sat = num(c.sat, 0, 0.8, 0);
  if (num(c.wow, 0, 1, 0) > 0.01) color.wow = num(c.wow, 0, 1, 0);
  const role = ROLES[raw.role || raw.papel] ? raw.role || raw.papel : type === 'pluck' ? 'dedilhado' : 'melodia';
  const name = String(raw.name || raw.nome || 'Som novo').replace(/[<>]/g, '').trim().slice(0, 40) || 'Som novo';
  return {
    id: raw.id, name, desc: String(raw.desc || raw.descricao || '').replace(/[<>]/g, '').slice(0, 120), role,
    oct: Math.round(num(raw.oct ?? raw.oitava, -2, 2, 0)), gen, color, prompt: raw.prompt || '', created: raw.created || Date.now(),
  };
}

// ------------------------------------------------------------------ montador sem internet
const BASES = [
  { re: /tigela|tibet|taca|singing bowl/, role: 'sino', name: 'Tigela', gen: { type: 'fm', harm: 2.76, mod: 0.7, env: [0.02, 9, 0, 6], menv: [0.01, 4, 0.2, 4], trem: [3.3, 0.25], vol: -6 } },
  { re: /sino|bell|carrilh|gongo|campan/, role: 'sino', name: 'Sino', gen: { type: 'fm', harm: 3.5, mod: 4, env: [0.001, 5, 0, 4], menv: [0.001, 1, 0, 1], vol: -9 } },
  { re: /kalimba|marimba|xilofone|caixinha|music box|celesta/, role: 'melodia', name: 'Teclinhas', gen: { type: 'fm', harm: 5.07, mod: 1.2, env: [0.001, 1.3, 0, 0.9], menv: [0.001, 0.08, 0, 0.1], vol: -4 } },
  { re: /harpa|violao|guitarra|dedilh|pluck|cord[ao] solta|banjo|ukulele|cítara|citara/, role: 'dedilhado', name: 'Corda dedilhada', gen: { type: 'pluck', pluck: [1.1, 5200, 0.985, 6500], vol: 0 } },
  { re: /baixo|bass|sub\b|808/, role: 'baixo', name: 'Grave', gen: { type: 'synth', osc: [1, 0.5, 0.2, 0.08], env: [0.01, 0.6, 0.6, 0.3], lp: 900, vol: -6 } },
  { re: /orgao|organ|harmonio/, role: 'pad', name: 'Órgão', gen: { type: 'synth', osc: [1, 0.8, 0.6, 0, 0.4, 0, 0.3, 0, 0.2], env: [0.03, 0.2, 0.9, 0.25], lp: 4000, vol: -14 } },
  { re: /flaut|sopro|ocarina|apito|assobio|bansuri|pan/, role: 'melodia', name: 'Sopro', gen: { type: 'synth', osc: 'sine', env: [0.08, 0.3, 0.8, 0.4], breath: [0.25, 1800], vib: [5, 0.05], vol: -8 } },
  { re: /violin|violoncel|cordas|orquestr|string/, role: 'pad', name: 'Cordas', gen: { type: 'synth', osc: 'fatsawtooth', fat: [5, 26], env: [0.5, 0.6, 0.85, 1.6], lp: 2600, vib: [5.2, 0.04], chorus: 0.3, vol: -16 } },
  { re: /\bvoz|coro|vocal|canto|aah|ooh/, role: 'pad', name: 'Coro', gen: { type: 'synth', osc: 'fatsawtooth', fat: [4, 20], env: [0.4, 0.6, 0.85, 1.5], lp: 2000, formants: [[700, 4, 8], [1200, 4, 6]], vol: -16 } },
  { re: /piano|teclad|rhodes|eletrico/, role: 'melodia', name: 'Teclado', gen: { type: 'fm', harm: 1, mod: 1.8, env: [0.002, 2, 0.15, 1], menv: [0.001, 0.6, 0.1, 0.5], vol: -8 } },
  { re: /lead|anos ?80|synthwave|sintetiz|retro|game|8 ?bit/, role: 'melodia', name: 'Sintetizador', gen: { type: 'synth', osc: 'fatsawtooth', fat: [3, 15], env: [0.02, 0.3, 0.7, 0.4], lp: 3000, vol: -14 } },
  { re: /drone|zumbido|tanpura|contin/, role: 'drone', name: 'Drone', gen: { type: 'synth', osc: 'fattriangle', fat: [3, 12], env: [2, 1, 1, 4], lp: 1800, chorus: 0.3, vol: -12 } },
  { re: /pad|eter|nuvem|atmosf|ambient|espacial|cosmic|textura|fundo/, role: 'pad', name: 'Pad', gen: { type: 'synth', osc: 'fattriangle', fat: [4, 22], env: [1.2, 1, 0.85, 3], lp: 2600, chorus: 0.4, vol: -14 } },
];
const DEFAULT_BASE = { role: 'melodia', name: 'Som', gen: { type: 'synth', osc: 'fattriangle', fat: [3, 12], env: [0.05, 0.8, 0.5, 1.2], lp: 3500, vol: -10 } };

const clean = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const clone = (o) => JSON.parse(JSON.stringify(o));

function applyMods(d, t) {
  const g = d.gen, e = g.env;
  const mods = [];
  if (/brilh|vidro|cristal|cintil|claro|agudo/.test(t)) {
    g.lp = Math.max(g.lp || 0, 7000); g.peak = [3200, 4];
    if (g.type === 'fm') g.mod = Math.min(20, (g.mod || 1) + 1.2);
    if (g.type === 'pluck') g.pluck[1] = 8000;
    mods.push('brilho');
  }
  if (/vidro|cristal|glass/.test(t) && g.type !== 'pluck') { g.cheby = 0.06; if (!g.chorus) g.chorus = 0.25; }
  if (/escur|abafad|quente|aveludad|macio|fosco/.test(t)) {
    g.lp = Math.min(g.lp || 12000, 1300); if (g.peak) delete g.peak;
    if (g.type === 'pluck') g.pluck[1] = 2500;
    if (/quente/.test(t)) d.color.sat = 0.12;
    mods.push('escuro');
  }
  if (/\bgrave|profund|fundo grave/.test(t) && d.role !== 'baixo') { d.oct = Math.max(-2, (d.oct || 0) - 1); mods.push('grave'); }
  if (/\bagud|fininho|alto\b/.test(t)) d.oct = Math.min(2, (d.oct || 0) + 1);
  if (e && /long|infinit|espacos|eco|reverber|demorad/.test(t)) { e[1] = Math.min(12, e[1] * 2); e[3] = Math.min(10, e[3] * 2); mods.push('longo'); }
  if (e && /curt|seco|staccat|picad|percuss/.test(t)) { e[1] = Math.min(e[1], 0.4); e[2] = Math.min(e[2], 0.2); e[3] = Math.min(e[3], 0.25); }
  if (e && /lent|suave|devagar|sopro de|eter|nuvem|respir/.test(t) && g.type === 'synth') e[0] = Math.max(e[0], 0.6);
  if (/etere|eter|celest|angelic|sonho|onir/.test(t)) { g.chorus = Math.max(g.chorus || 0, 0.5); if (e) e[3] = Math.max(e[3], 3); }
  if (/vibrat|ondul|cantad/.test(t) && g.type !== 'pluck') g.vib = [5.5, 0.1];
  if (/tremol|puls|trem/.test(t)) g.trem = [4, 0.5];
  if (/distor|sujo|rasgad|agressiv|pesad|rock/.test(t)) g.dist = 0.35;
  if (/lo-?fi|fita|antig|vintage|vinil|retro|nostalg/.test(t)) { d.color.wow = 0.5; d.color.sat = Math.max(d.color.sat || 0, 0.2); g.lp = Math.min(g.lp || 12000, 3200); }
  if (/coro|larg|ampl|espacial|aberto|estereo/.test(t)) g.chorus = Math.max(g.chorus || 0, 0.5);
  if (/metal/.test(t) && g.type === 'fm') { g.mod = Math.min(20, (g.mod || 1) + 3); g.harm = 3.5; }
  if (/ar\b|aerad|sopr|respir/.test(t) && g.type === 'synth') g.breath = [0.3, 2000];
  return mods;
}

/** Monta 3 opções a partir do texto, sem internet. */
export function localDesign(text, count = 3) {
  const t = clean(text);
  const base = BASES.find((b) => b.re.test(t)) || DEFAULT_BASE;
  const out = [];
  const label = cap((text || '').trim().replace(/^(quero|queria|crie|criar|fa[cç]a|um|uma)\s+/i, '').replace(/^(um|uma|o|a)\s+/i, '').slice(0, 34)) || base.name;
  for (let k = 0; k < count; k++) {
    const d = { name: label, desc: '', role: base.role, oct: 0, gen: clone(base.gen), color: {} };
    applyMods(d, t);
    const g = d.gen, e = g.env;
    if (k === 1) { // mais aberto e longo
      g.lp = Math.min(12000, (g.lp || 6000) * 1.6); if (e) e[3] = Math.min(10, e[3] * 1.5);
      g.chorus = Math.min(1, (g.chorus || 0) + 0.25); d.desc = 'mais aberto e espaçoso'; d.name = label + ' · aberto';
    } else if (k === 2) { // mais quente e macio
      g.lp = Math.max(400, (g.lp || 6000) * 0.5); d.color.sat = Math.max(d.color.sat || 0, 0.15);
      if (g.type === 'fm') g.mod = Math.max(0.2, (g.mod || 1) * 0.6); if (e) e[0] = Math.min(4, e[0] * 1.5 + 0.01);
      d.desc = 'mais quente e macio'; d.name = label + ' · quente';
    } else d.desc = 'versão principal';
    out.push(sanitize(d));
  }
  return out;
}

// ------------------------------------------------------------------ pedido à IA
export function buildPrompt(text, count = 3) {
  return `Você é um designer de som (sintetizador). O usuário pediu: "${text}".
Crie ${count} versões diferentes desse som usando APENAS os parâmetros abaixo (o app sintetiza com Tone.js; não há gravações).
"sintese":
- "type": "synth" (oscilador), "fm" (FM: sinos, teclas, metais) ou "pluck" (corda dedilhada).
- synth: "osc": "sine"|"triangle"|"square"|"sawtooth"|"fatsine"|"fattriangle"|"fatsquare"|"fatsawtooth" OU lista de até 12 harmônicos (0 a 1); com fat* use "fat":[vozes 2-5, desafinação 5-40].
- fm: "harm" (0.25-12; inteiro = afinado, quebrado como 2.76 ou 3.5 = sino), "mod" (0-20, brilho metálico), "menv":[a,d,s,r] do brilho.
- pluck: "pluck":[ruído 0.1-4, abafamento 800-9000 Hz, ressonância 0.8-0.995, passa-baixa 800-12000].
- "env":[ataque 0.001-4 s, decaimento 0.05-12 s, sustentação 0-1, soltura 0.05-10 s] (synth e fm).
- opcionais: "lp" passa-baixa 200-12000 Hz, "q" 0.3-6, "peak":[Hz, ganho dB], "vib":[Hz, prof 0-0.4], "trem":[Hz, prof 0-1], "chorus" 0-1, "dist" 0-0.8, "cheby" 0-0.5, "breath":[quantidade 0-0.6, Hz] (sopro/ar), "formants":[[Hz,Q,dB]] (voz, até 3), "vol" dB (-30 a 6).
"cor" (opcional): "hp" Hz, "sat" 0-0.8 (calor), "wow" 0-1 (fita antiga).
"papel": "melodia" | "pad" | "sino" | "dedilhado" | "baixo" | "drone". "oitava": -2 a 2.
Faça versões realmente diferentes entre si (timbre, brilho, duração), todas fiéis ao pedido e agradáveis para relaxar/meditar.
Responda APENAS com JSON válido, sem texto fora dele:
{"opcoes":[{"nome":"nome curto em português","descricao":"até 8 palavras","papel":"pad","oitava":0,"sintese":{"type":"synth","osc":"fattriangle","fat":[4,20],"env":[1.2,1,0.85,3],"lp":3000,"chorus":0.4,"vol":-14},"cor":{"sat":0.1}}]}`;
}

export function parseAi(text, prompt = '') {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('resposta sem JSON');
  const j = JSON.parse(s.slice(a, b + 1));
  const list = Array.isArray(j) ? j : j.opcoes || j.options || [j];
  const out = list.filter((x) => x && typeof x === 'object' && (x.sintese || x.gen)).slice(0, 4).map((x) => sanitize({ ...x, prompt }));
  if (!out.length) throw new Error('nenhuma opção válida');
  return out;
}

// ------------------------------------------------------------------ guardar no aparelho
const KV = 'customInst';
/** Lê os sons salvos e coloca na lista de instrumentos. */
export async function loadCustom(db) {
  try { const list = (await db.get('kv', KV)) || []; for (const d of list) if (d && /^u_[a-z0-9]+$/i.test(d.id || '') && d.gen) register(sanitize(d)); } catch (e) { console.warn('meus sons', e); }
}
export async function persistCustom(db) { await db.set('kv', KV, savedCustom()); }

/** Copia de um som (para guardar dentro do bloco, sem campos de controle). */
export const defForClip = (id) => { const d = CUSTOM_INST[id]; return d ? { name: d.name, role: d.role, oct: d.oct, gen: clone(d.gen), color: clone(d.color || {}) } : null; };
