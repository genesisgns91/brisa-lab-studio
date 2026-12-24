// Pequenas melhorias de uso (v1.23): aviso de nova versão, ajuda "?" para termos técnicos,
// player compacto no celular, lembrete de backup e "baixar todos os sons para usar offline".

// ------------------------------------------------------------------ util
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

// ------------------------------------------------------------------ 1. aviso de nova versão
/**
 * Registra o service worker e mostra "Nova versão pronta" quando um app novo terminar de baixar.
 * Só troca de versão quando a pessoa toca em "Atualizar" (antes salva o projeto).
 */
export function setupUpdates({ beforeReload } = {}) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let shown = false, reloading = false;
  const show = (worker) => {
    if (shown || !worker) return; shown = true;
    const bar = el('div', { class: 'updbar', role: 'status' },
      el('span', { class: 'updtxt' }, el('b', {}, 'Nova versão pronta'), el('small', {}, 'Seu projeto fica salvo.')),
      el('button', { type: 'button', class: 'btn primary small', onclick: async () => {
        bar.querySelector('button').textContent = 'Atualizando…';
        try { await beforeReload?.(); } catch {}
        worker.postMessage('skip');
        setTimeout(() => location.reload(), 2500); // garantia, se o controllerchange não vier
      } }, 'Atualizar'),
      el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Depois', title: 'Depois', onclick: () => bar.remove() }, '✕'));
    document.body.append(bar);
    requestAnimationFrame(() => bar.classList.add('show'));
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (shown && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    // logo ao abrir (nada sendo editado ainda): já usa a versão nova sozinho, sem depender do aviso
    const early = () => performance.now() < 15000 && !sessionStorage.getItem('brisaAutoUpd');
    const auto = (w) => { sessionStorage.setItem('brisaAutoUpd', '1'); shown = true; w.postMessage('skip'); setTimeout(() => { if (!reloading) { reloading = true; location.reload(); } }, 3000); };
    if (reg.waiting && navigator.serviceWorker.controller) (early() ? auto : show)(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) (early() ? auto : show)(w); });
    });
    // confere se há versão nova ao voltar para o app (no máximo a cada 30 min)
    let last = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - last > 30 * 60e3) { last = Date.now(); reg.update().catch(() => {}); }
    });
  }).catch((e) => console.warn('SW', e));
}

// ------------------------------------------------------------------ 7. termos simples com "?"
export const GLOSSARY = [
  [/\bBPM\b|andamento|^\s*velocidade\s*$/i, 'Velocidade', 'É a velocidade da música, em batidas por minuto (BPM). 50–70 é bem calmo (dormir, meditar), 70–90 é o lofi tranquilo e acima de 110 já fica animado.'],
  [/LUFS|volume (alvo|final)|volume do youtube/i, 'Volume do YouTube', 'É o volume médio que o ouvido percebe, medido em LUFS. O YouTube deixa tudo perto de −14. Números mais negativos (−18, −20) soam mais baixos, bom para dormir.'],
  [/\bfade\b|entrada suave|saída suave/i, 'Entrada e saída suave', 'O som aumenta devagar no começo e diminui devagar no fim, em vez de começar ou parar de repente. É o "fade".'],
  [/\bloops?\b/i, 'Loop', 'Um trecho que se repete sem dar para perceber a emenda. Assim um som de 2 minutos vira um vídeo de 1, 3 ou 10 horas.'],
  [/\bpresets?\b/i, 'Preset', 'Uma combinação pronta de sons e ajustes. Toque para aplicar tudo de uma vez e depois mude o que quiser.'],
  [/masteriz/i, 'Masterização', 'É o acabamento final do áudio: deixa o volume uniforme e no nível certo para o YouTube, sem distorcer.'],
  [/compress/i, 'Compressão', 'Aproxima as partes fortes e as fracas, deixando o volume mais constante. Pouca compressão soa mais natural.'],
  [/limitador|dBTP/i, 'Teto do limitador', 'Um teto de segurança: nenhum pico passa desse limite, então o som não estoura. −1 dBTP é o que o YouTube recomenda.'],
  [/estéreo/i, 'Estéreo', 'A sensação de espaço entre o lado esquerdo e o direito do fone. Mais largura = som mais "aberto".'],
  [/reverb|^\s*ambiente\s*$/i, 'Ambiente (reverb)', 'Um eco natural, como se o som estivesse numa sala, num templo ou numa catedral. Mais ambiente = som mais distante e sonhador.'],
  [/binaural/i, 'Binaural', 'Dois tons um pouco diferentes, um em cada ouvido. Só funciona com fone. É um efeito de som; não promete efeitos de saúde.'],
  [/isocr[oô]nic/i, 'Isocrônico', 'Um tom que liga e desliga em pulsos regulares. Funciona sem fone.'],
  [/\bswing\b|balanço/i, 'Balanço (swing)', 'Atrasa de leve algumas batidas para o ritmo ficar menos "robótico", mais humano.'],
  [/tonalidade|^\s*escala\s*$|^\s*tom\s*$/i, 'Tonalidade', 'É a "cor" das notas. Mudar a tonalidade deixa a música mais aguda ou grave sem desafinar. Se não souber, deixe no automático.'],
  [/oitava/i, 'Oitava', 'Sobe ou desce todas as notas ao mesmo tempo: +1 fica mais agudo, −1 mais grave.'],
  [/variaç/i, 'Variações', 'Versões diferentes da mesma música, tocadas uma depois da outra, para o vídeo longo não ficar repetitivo.'],
  [/\bms\b/, 'M e S nas faixas', 'M = silenciar a faixa (mute). S = ouvir só esta faixa (solo). Toque de novo para desfazer.'],
];
const GL_SEL = '.lbl, .card > h3, .tgl > span:last-child, .st-flbl';
let tipEl = null;
function hideTip() { tipEl?.remove(); tipEl = null; }
function showTip(btn, title, text) {
  if (tipEl?.dataset.for === title) { hideTip(); return; }
  hideTip();
  tipEl = el('div', { class: 'gltip', role: 'tooltip', 'data-for': title }, el('b', {}, title), el('p', {}, text));
  document.body.append(tipEl);
  const r = btn.getBoundingClientRect(), w = tipEl.offsetWidth, hgt = tipEl.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const top = r.bottom + 8 + hgt < innerHeight - 140 ? r.bottom + 8 : Math.max(8, r.top - hgt - 8);
  Object.assign(tipEl.style, { left: left + 'px', top: top + 'px' });
}
/** Botão "?" com a explicação de um termo. key = texto que casa com o glossário. */
export function helpBtn(key) {
  const g = GLOSSARY.find(([re]) => re.test(key)); if (!g) return null;
  return el('button', { type: 'button', class: 'gl', 'aria-label': 'O que é ' + g[1] + '?', title: 'O que é isso?',
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); showTip(e.currentTarget, g[1], g[2]); } }, '?');
}
function decorate(root) {
  const list = root.matches?.(GL_SEL) ? [root] : [];
  if (root.querySelectorAll) list.push(...root.querySelectorAll(GL_SEL));
  for (const n of list) {
    if (n.dataset.gl || n.querySelector('.gl')) continue;
    n.dataset.gl = '1';
    const txt = n.textContent;
    if (txt.length > 70) continue;
    const b = helpBtn(txt); if (b) n.append(' ', b);
  }
}
export function setupGlossary() {
  let pending = new Set(), raf = 0;
  const flush = () => { raf = 0; for (const n of pending) if (n.isConnected) decorate(n); pending = new Set(); };
  new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1 && !n.classList.contains('gl') && !n.classList.contains('gltip')) pending.add(n);
    if (pending.size && !raf) raf = requestAnimationFrame(flush);
  }).observe(document.body, { childList: true, subtree: true });
  decorate(document.body);
  document.addEventListener('pointerdown', (e) => { if (tipEl && !e.target.closest('.gltip, .gl')) hideTip(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  addEventListener('scroll', hideTip, { passive: true, capture: true });
}

// ------------------------------------------------------------------ 12. player compacto no celular
export function setupCompactPlayer() {
  const pl = document.querySelector('.player'); if (!pl) return;
  const mq = matchMedia('(max-width: 999px)');
  let lastY = scrollY, acc = 0;
  const set = (mini) => { pl.classList.toggle('mini', mini); document.body.classList.toggle('plmini', mini); };
  addEventListener('scroll', () => {
    if (!mq.matches) { set(false); return; }
    const y = scrollY, dy = y - lastY; lastY = y;
    acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    if (y < 80) set(false);
    else if (acc > 40) set(true);
    else if (acc < -60) set(false);
  }, { passive: true });
  pl.addEventListener('click', (e) => { if (pl.classList.contains('mini') && !e.target.closest('#play')) { set(false); acc = 0; } });
  mq.addEventListener?.('change', () => { if (!mq.matches) set(false); });
}

// ------------------------------------------------------------------ 13. lembrete de backup
const WEEK = 7 * 864e5;
/** Mostra 1x por semana um lembrete para baixar uma cópia, se houver projeto com conteúdo e nenhum backup recente. */
export async function backupReminder({ db, hasContent, onBackup, synced }) {
  try {
    if (navigator.webdriver) return;
    if (synced?.()) return; // com a sincronização ligada os projetos já ficam guardados na nuvem
    const last = (await db.get('kv', 'lastBackup')) || 0, nag = (await db.get('kv', 'lastBackupNag')) || 0;
    if (Date.now() - last < WEEK || Date.now() - nag < WEEK || !(await hasContent())) return;
    await db.set('kv', 'lastBackupNag', Date.now());
    const bar = el('div', { class: 'updbar bkbar', role: 'status' },
      el('span', { class: 'updtxt' }, el('b', {}, 'Proteja seus projetos'), el('small', {}, 'Eles ficam só neste aparelho. Baixe uma cópia.')),
      el('button', { type: 'button', class: 'btn primary small', onclick: () => { bar.remove(); onBackup(); } }, 'Baixar cópia'),
      el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Agora não', title: 'Agora não', onclick: () => bar.remove() }, '✕'));
    setTimeout(() => { document.body.append(bar); requestAnimationFrame(() => bar.classList.add('show')); }, 4000);
  } catch (e) { console.warn(e); }
}

// ------------------------------------------------------------------ 14. baixar todos os sons (offline)
const SAMPLES_CACHE = 'brisa-samples-v1';
let listP = null;
async function sampleList() {
  listP ||= fetch('samples/list.json').then((r) => { if (!r.ok) throw new Error('lista de sons não encontrada'); return r.json(); });
  return listP;
}
export async function offlineStatus() {
  const list = await sampleList();
  if (!('caches' in self)) return { total: list.files.length, have: 0, bytes: list.bytes };
  const c = await caches.open(SAMPLES_CACHE);
  const keys = new Set((await c.keys()).map((r) => new URL(r.url).pathname.split('/samples/')[1]));
  const have = list.files.filter(([f]) => keys.has(f)).length;
  return { total: list.files.length, have, bytes: list.bytes, missing: list.files.filter(([f]) => !keys.has(f)) };
}
/** Baixa os arquivos que faltam (4 por vez). O service worker guarda cada um no cache de amostras. */
export async function downloadAllSamples(onProgress, signal) {
  const st = await offlineStatus();
  const todo = [...(st.missing || [])], total = todo.length;
  const c = 'caches' in self ? await caches.open(SAMPLES_CACHE) : null;
  let done = 0, bytes = 0, fail = 0;
  const totalB = todo.reduce((a, [, b]) => a + b, 0);
  const work = async () => {
    while (todo.length && !signal?.aborted) {
      const [f, b] = todo.shift();
      try {
        const url = new URL('samples/' + f, location.href).href;
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(res.status);
        // sem service worker ativo (1ª visita), guarda aqui mesmo
        if (c && !navigator.serviceWorker?.controller) await c.put(url, res.clone());
        await res.arrayBuffer();
      } catch (e) { if (signal?.aborted) break; fail++; }
      done++; bytes += b; onProgress?.(done, total, bytes, totalB);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return { done, fail, aborted: !!signal?.aborted };
}
export const fmtMB = (b) => (b / 1048576).toFixed(b > 10485760 ? 0 : 1).replace('.', ',') + ' MB';
