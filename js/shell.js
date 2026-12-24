// Estrutura do app (v1.99): ícones de linha, abas internas, situação do projeto na navegação
// e a busca de comandos (Ctrl+K). Não conhece o estado do projeto: o app.js passa o que for preciso.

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

// ------------------------------------------------------------------ ícones
const PATHS = {
  sons: '<path d="M5 20c0-6 3.5-10.5 10-12"/><path d="M5 20c7.5 0 13-4.5 14-15-8 .5-13 4.5-14 15z"/>',
  musica: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  editor: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  video: '<rect x="3" y="5" width="13" height="14" rx="2.5"/><path d="m16 10 5-3v10l-5-3z"/>',
  exportar: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  camadas: '<path d="m12 4 9 4.5-9 4.5-9-4.5z"/><path d="m3 13 9 4.5 9-4.5"/>',
  imagem: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.8" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  formas: '<rect x="3.5" y="3.5" width="10" height="10" rx="2"/><circle cx="15" cy="15" r="5.5"/>',
  texto: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  efeitos: '<path d="M11 4c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z"/><path d="M19 15.500v5M16.500 18h5"/>',
  som: '<path d="M4 10v4h3.500L12 18V6L7.500 10z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  modelos: '<rect x="3.500" y="4" width="17" height="6" rx="1.800"/><rect x="3.500" y="14" width="7" height="6" rx="1.800"/><rect x="13.500" y="14" width="7" height="6" rx="1.800"/>',
  ia: '<path d="m5 19 9.500-9.500"/><path d="M16.500 3.500v4M14.500 5.500h4M19 11.500v3M17.500 13h3M8.500 4.500v3M7 6h3"/>',
  busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  estudio: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M8 5v8M12 5v8M16 5v8M8 13v6M12 13v6M16 13v6"/>',
  mixagem: '<path d="M6 4v16M12 4v16M18 4v16"/><path d="M3.500 15h5M9.500 8h5M15.500 12.500h5" stroke-width="3"/>',
  dado: '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.600"/>',
  projeto: '<path d="M3 7.500A2.500 2.500 0 0 1 5.500 5H9l2 2h7.500A2.500 2.500 0 0 1 21 9.500v8A2.500 2.500 0 0 1 18.500 20h-13A2.500 2.500 0 0 1 3 17.500z"/>',
  desfazer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>',
  tocar: '<path d="M8 5.500v13l11-6.500z"/>',
  relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  ajustes: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
  ajuda: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.500a2.400 2.400 0 0 1 4.700.7c0 1.600-2.400 2.100-2.400 3.500M12 16.800h.01"/>',
};
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ico' })) s.setAttribute(k, v);
  s.innerHTML = PATHS[name] || '';
  return s;
}

// ------------------------------------------------------------------ abas internas (uma coisa de cada vez)
/** opts: [{v, t, n}] — n é um contador opcional. */
export function seg(opts, value, onPick, { label = '', cls = '' } = {}) {
  const bar = el('div', { class: 'stabs ' + cls, role: 'tablist', 'aria-label': label || null },
    opts.map((o) => el('button', { type: 'button', role: 'tab', class: 'stab' + (o.v === value ? ' on' : ''), 'aria-selected': String(o.v === value), 'data-v': o.v, title: o.title || null,
      onclick: () => onPick(o.v) }, el('span', {}, o.t), o.n ? el('em', {}, String(o.n)) : null)));
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const bs = [...bar.children], i = bs.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); e.stopPropagation(); bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length].focus();
  });
  return bar;
}
/** Preferências de tela (qual aba interna estava aberta), por aparelho. */
const KEY = 'brisa-telas';
let prefs = null;
export function pref(k, dflt) { if (!prefs) { try { prefs = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { prefs = {}; } } return prefs[k] ?? dflt; }
export function setPref(k, v) { pref(k); prefs[k] = v; try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} }

// ------------------------------------------------------------------ navegação com a situação do projeto
/** status: { mixer: ['1 som', true], … } — texto curto e se há conteúdo naquela etapa. */
export function drawNav(status) {
  for (const b of document.querySelectorAll('nav.tabs button')) {
    const [txt, has] = status[b.dataset.tab] || ['', false];
    let s = b.querySelector('.nst');
    if (!s) { s = el('small', { class: 'nst' }); b.querySelector('b').after(s); }
    if (s.textContent !== txt) s.textContent = txt;
    b.classList.toggle('has', !!has);
    b.title = b.querySelector('b').textContent + (txt ? ': ' + txt : '');
  }
}

// ------------------------------------------------------------------ busca de comandos (Ctrl+K)
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** items: [{ t, g (grupo), ic (ícone de linha) | em (emoji), k (palavras extras), key (atalho), on, run }] */
export function openPalette(items) {
  if (document.querySelector('.modal')) return;
  let hits = [], cur = 0;
  const list = el('div', { class: 'cmdlist', role: 'listbox', id: 'cmdlist', 'aria-label': 'Resultados' });
  const inp = el('input', { type: 'search', class: 'cmdin', placeholder: 'O que você quer fazer? Ex.: chuva, texto, exportar', 'aria-label': 'Buscar comando, som ou ferramenta', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmdlist', autocomplete: 'off', spellcheck: 'false' });
  const close = () => { m.remove(); document.removeEventListener('keydown', esc, true); };
  const run = (it) => { close(); it.run(); };
  const mark = () => {
    [...list.querySelectorAll('.cmdrow')].forEach((r, i) => { r.classList.toggle('on', i === cur); r.setAttribute('aria-selected', String(i === cur)); if (i === cur) { r.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', r.id); } });
  };
  const draw = () => {
    const q = fold(inp.value.trim()).split(/\s+/).filter(Boolean);
    if (!q.length) hits = items.filter((it) => it.top);
    else {
      hits = items.map((it) => {
        const t = fold(it.t), all = t + ' ' + fold(it.g + ' ' + (it.k || ''));
        if (!q.every((w) => all.includes(w))) return null;
        return [it, (t.startsWith(q[0]) ? 0 : q.every((w) => t.includes(w)) ? 1 : 2) + (it.top ? -0.5 : 0)];
      }).filter(Boolean).sort((a, b) => a[1] - b[1]).slice(0, 40).map((x) => x[0]);
      // mantém os grupos juntos, na ordem em que o melhor resultado de cada um apareceu
      const gs = [...new Set(hits.map((x) => x.g))]; hits.sort((a, b) => gs.indexOf(a.g) - gs.indexOf(b.g));
    }
    cur = 0; list.replaceChildren();
    let g = null;
    hits.forEach((it, i) => {
      if (it.g !== g) { g = it.g; list.append(el('div', { class: 'cmdg', role: 'presentation' }, g)); }
      list.append(el('button', { type: 'button', class: 'cmdrow', role: 'option', id: 'cmd' + i, tabindex: '-1', onclick: () => run(it), onpointermove: () => { if (cur !== i) { cur = i; mark(); } } },
        el('span', { class: 'cmdi', 'aria-hidden': 'true' }, it.ic ? icon(it.ic) : it.em || ''), el('span', { class: 'cmdt' }, it.t),
        it.on ? el('em', {}, 'ligado') : null, it.key ? el('kbd', {}, it.key) : null));
    });
    if (!hits.length) list.append(el('p', { class: 'hint' }, 'Nada com esse nome. Tente uma palavra mais curta, como "chuva", "texto" ou "volume".'));
    mark();
  };
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); } }
    else if (e.key === 'Enter' && hits[cur]) { e.preventDefault(); run(hits[cur]); }
  });
  const m = el('div', { class: 'modal cmd', role: 'dialog', 'aria-label': 'Buscar no app', onclick: (e) => { if (e.target === m) close(); } },
    el('div', { class: 'modalbox' }, el('div', { class: 'cmdhead' }, icon('busca'), inp, el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Fechar', onclick: close }, '✕')), list));
  document.addEventListener('keydown', esc, true);
  document.body.append(m); draw(); inp.focus();
}
