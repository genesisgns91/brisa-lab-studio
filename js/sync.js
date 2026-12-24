// Sincronização de projetos entre aparelhos (v1.23) — Firebase (plano grátis Spark):
// login com Google + Firestore. O app continua 100% offline: tudo é salvo primeiro no aparelho
// (IndexedDB) e, quando há internet, enviado/recebido da sua conta.
//
// Estrutura no Firestore (regras: só o dono do uid lê e escreve):
//   users/{uid}/projects/{projId}  { name, created, updated, clips, dur, deleted, enc, data: Bytes(gzip JSON), srv }
//   users/{uid}/media/{id}         { store: 'media'|'audio', name, type, size, chunks, ...licença, srv }
//   users/{uid}/media/{id}/c/{000} { d: Bytes }  (pedaços de 700 KB; documentos do Firestore aceitam até 1 MB)
// O SDK do Firebase (vendor/firebase.mjs, ~264 KB) só é carregado quando a sincronização está ligada.
import { smpRefs } from './studio-tools.js';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyANG75Bb8umeGCMgt7FM2rythC6cB6-AcY',
  authDomain: 'brisa-lab.firebaseapp.com',
  projectId: 'brisa-lab',
  storageBucket: 'brisa-lab.firebasestorage.app',
  messagingSenderId: '500058501109',
  appId: '1:500058501109:web:97bf93b91642425e523abc',
};
const SDK_URL = new URL('../vendor/firebase.mjs', import.meta.url).href;
const CHUNK = 700 * 1024;
export const MEDIA_MAX = 100 * 1048576; // arquivos maiores ficam só no aparelho (era 20 MB até a v1.66)
const PULL_EVERY = 45e3;

export const sync = {
  on: false, user: null, status: 'off', last: 0, error: '', skipped: [],
  listeners: new Set(),
};
const emit = () => { for (const f of sync.listeners) try { f(sync); } catch (e) { console.warn(e); } };
const setStatus = (status, error = '') => { sync.status = status; sync.error = error; emit(); };

let swept = false, api = null, fb = null, auth = null, fs = null, sdkP = null, meta = null, pushT = null, running = null, pullTimer = null;

async function sdk() {
  sdkP ||= import(SDK_URL).then((m) => {
    fb = m;
    const app = m.initializeApp(FIREBASE_CONFIG);
    auth = m.initializeAuth(app, { persistence: [m.indexedDBLocalPersistence, m.browserLocalPersistence], popupRedirectResolver: m.browserPopupRedirectResolver });
    fs = m.getFirestore(app);
    return m;
  }).catch((e) => { sdkP = null; throw e; }); // sem internet agora: a próxima tentativa carrega de novo
  return sdkP;
}
async function loadMeta() { meta ||= (await api.db.get('kv', 'syncMeta').catch(() => null)) || { pushed: {}, pulledAt: 0, media: {}, del: [] }; return meta; }
async function saveMeta() { await api.db.set('kv', 'syncMeta', meta); }

// ------------------------------------------------------------------ compressão
async function gzip(str) {
  const bytes = new TextEncoder().encode(str);
  if (!globalThis.CompressionStream) return { enc: 'json', bytes };
  const out = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return { enc: 'gz', bytes: new Uint8Array(out) };
}
async function gunzip(bytes, enc) {
  if (enc !== 'gz') return new TextDecoder().decode(bytes);
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

// ------------------------------------------------------------------ início
/**
 * api = { db, list(): projIndex, read(id) → state, write(meta, state), remove(id), snapshot(why), toast }
 */
export async function initSync(a) {
  api = a;
  await loadMeta();
  sync.on = !!(await api.db.get('kv', 'syncOn').catch(() => false));
  sync.withMedia = (await api.db.get('kv', 'syncMedia').catch(() => null)) !== false;
  if (!sync.on) { emit(); return; }
  await connect();
}
let connecting = false, connected = false;
/** Abre a conta que já estava ligada (ao abrir o app ou quando a internet volta). */
async function connect() {
  if (connected || connecting) return;
  connecting = true;
  setStatus('starting');
  try {
    await sdk();
    fb.getRedirectResult(auth).catch(() => {});
    fb.onAuthStateChanged(auth, (u) => {
      sync.user = u ? { uid: u.uid, email: u.email, name: u.displayName } : null;
      if (u) { if (meta.uid && meta.uid !== u.uid) { meta = { pushed: {}, pulledAt: 0, media: {}, del: [], uid: u.uid }; saveMeta(); } meta.uid = u.uid; syncNow(); startPulling(); }
      else setStatus('signedout');
    });
    connected = true;
  } catch (e) { console.warn('sync', e); setStatus('error', navigator.onLine ? 'Não consegui carregar o Firebase.' : 'Sem internet: sincroniza quando voltar.'); }
  connecting = false;
}

export async function signIn() {
  setStatus('starting');
  try {
    await sdk();
    await api.db.set('kv', 'syncOn', true); sync.on = true;
    const prov = new fb.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    let ok = false;
    fb.onAuthStateChanged(auth, (u) => {
      if (!u || ok) return; ok = true;
      sync.user = { uid: u.uid, email: u.email, name: u.displayName };
      if (meta.uid && meta.uid !== u.uid) meta = { pushed: {}, pulledAt: 0, media: {}, del: [] };
      meta.uid = u.uid; saveMeta();
      syncNow(); startPulling();
    });
    try { await fb.signInWithPopup(auth, prov); }
    catch (e) {
      if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(e.code || '')) await fb.signInWithRedirect(auth, prov);
      else throw e;
    }
  } catch (e) {
    console.warn('login', e);
    const msg = /popup-closed|cancelled-popup/.test(e.code || '') ? 'Login cancelado.'
      : /unauthorized-domain/.test(e.code || '') ? 'Este endereço ainda não está liberado no Firebase (Authentication → Configurações → Domínios autorizados).'
      : /operation-not-allowed|configuration-not-found/.test(e.code || '') ? 'O login com Google ainda não foi ativado no Firebase (Authentication → Método de login → Google).'
      : 'Não consegui entrar: ' + (e.code || e.message);
    if (!sync.user) { sync.on = false; await api.db.set('kv', 'syncOn', false); }
    setStatus(sync.user ? 'idle' : 'off', msg);
    throw new Error(msg);
  }
}

export async function signOutSync() {
  stopPulling();
  sync.on = false; sync.user = null;
  await api.db.set('kv', 'syncOn', false);
  try { if (auth) await fb.signOut(auth); } catch {}
  setStatus('off');
}

export async function setSyncMedia(v) { sync.withMedia = v; await api.db.set('kv', 'syncMedia', v); if (v) schedulePush(500); }

function startPulling() {
  stopPulling();
  pullTimer = setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, PULL_EVERY);
}
function stopPulling() { clearInterval(pullTimer); pullTimer = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sync.user) syncNow(); else if (sync.user) schedulePush(0); });
addEventListener('online', () => { if (sync.user) syncNow(); else if (sync.on && api) connect(); });

/** Chamado sempre que um projeto é salvo no aparelho. */
export function schedulePush(ms = 4000) {
  if (!sync.on) return;
  clearTimeout(pushT); pushT = setTimeout(() => { if (sync.user) syncNow(); }, ms);
}
/** Marca um projeto apagado neste aparelho para apagar também nos outros. */
export async function markDeleted(id) {
  if (!sync.on) return;
  await loadMeta(); meta.del.push(id); delete meta.pushed[id]; await saveMeta(); schedulePush(500);
}

// ------------------------------------------------------------------ ciclo: receber, depois enviar
export function syncNow() {
  if (!sync.user || !navigator.onLine) { if (sync.on && !navigator.onLine) setStatus('offline'); return Promise.resolve(); }
  if (running) { running.again = true; return running.p; }
  running = { again: false };
  running.p = (async () => {
    setStatus('busy');
    try {
      do { running.again = false; await pull(); await push(); } while (running.again);
      if (!swept) { await sweepMedia(); swept = true; }
      sync.last = Date.now(); setStatus('idle');
    } catch (e) {
      console.warn('sync', e);
      const perm = /permission/i.test(e.code || e.message);
      setStatus('error', perm ? 'O Firebase recusou o acesso. Confira se as regras do Firestore foram publicadas.' : /unavailable|offline|network/i.test(e.code || e.message) ? 'Sem conexão com o Firebase agora; tento de novo depois.' : 'Erro: ' + (e.code || e.message));
    }
    running = null;
  })();
  return running.p;
}

const userCol = (...p) => fb.collection(fs, 'users', sync.user.uid, ...p);
const userDoc = (...p) => fb.doc(fs, 'users', sync.user.uid, ...p);

async function pull() {
  const q = meta.pulledAt ? fb.query(userCol('projects'), fb.where('srv', '>', new Date(meta.pulledAt))) : userCol('projects');
  const snap = await fb.getDocs(q);
  let maxSrv = meta.pulledAt, got = 0;
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.updated - b.updated);
  for (const r of docs) {
    const srv = r.srv?.toMillis?.() || 0; if (srv > maxSrv) maxSrv = srv;
    const local = api.list().find((p) => p.id === r.id);
    if (r.deleted) {
      if (local && local.updated <= r.updated) { await api.remove(r.id); got++; }
      delete meta.pushed[r.id];
      continue;
    }
    if (local && local.updated >= r.updated) continue;
    if (!r.data) continue;
    const st = JSON.parse(await gunzip(r.data.toUint8Array(), r.enc));
    if (local && meta.pushed[r.id] !== local.updated) await api.snapshot?.(r.id, 'sincronização (versão deste aparelho)');
    await pullMedia(st);
    const m = { id: r.id, name: r.name, created: r.created, updated: r.updated, clips: r.clips || 0, dur: r.dur || 0 };
    await api.write(m, st);
    meta.pushed[r.id] = r.updated; got++;
  }
  meta.pulledAt = maxSrv;
  await saveMeta();
  if (got) await api.afterPull?.();
  if (got) api.toast?.(got === 1 ? '☁️ 1 projeto atualizado do outro aparelho.' : `☁️ ${got} projetos atualizados do outro aparelho.`);
}

async function push() {
  // projetos apagados
  for (const id of [...meta.del]) {
    await fb.setDoc(userDoc('projects', id), { deleted: true, updated: Date.now(), srv: fb.serverTimestamp() });
    meta.del = meta.del.filter((x) => x !== id); await saveMeta();
  }
  for (const p of api.list()) {
    if (meta.pushed[p.id] === p.updated || api.pristine?.(p)) continue;
    const st = await api.read(p.id); if (!st) continue;
    // a data desta cópia: se o projeto for editado durante o envio, ele continua marcado para enviar de novo
    const updated = p.updated;
    if (sync.withMedia) await pushMedia(st);
    const { enc, bytes } = await gzip(JSON.stringify(st));
    if (bytes.length > 950 * 1024) { sync.skipped = [...new Set([...sync.skipped, p.name])]; continue; }
    await fb.setDoc(userDoc('projects', p.id), { name: p.name, created: p.created || updated, updated, clips: p.clips || 0, dur: p.dur || 0,
      deleted: false, enc, data: fb.Bytes.fromUint8Array(bytes), size: bytes.length, srv: fb.serverTimestamp() });
    meta.pushed[p.id] = updated; await saveMeta();
  }
}

// ------------------------------------------------------------------ áudios e imagens importados
function mediaRefs(st) {
  const out = [];
  if (st?.scene?.bg?.mediaId) out.push(['media', st.scene.bg.mediaId]);
  for (const c of st?.scene?.bg?.clips || []) if (c.mediaId && c.mediaId !== st.scene.bg.mediaId) out.push(['media', c.mediaId]);
  for (const l of st?.scene?.layers || []) { if (l.type === 'imagem' && l.mediaId) out.push(['media', l.mediaId]); if (l.fillImg) out.push(['media', l.fillImg]); } // imagem na tela e imagem dentro do texto/forma
  for (const c of st?.timeline?.clips || []) if (c.kind === 'audio' && c.ref) out.push(['audio', c.ref]);
  const mont = st?.scene?.bg?.mont; // montagem por cenas (v2.0): narração/áudios e o que ficou guardado do outro modo
  for (const x of mont?.aud || []) if (x.ref && !out.some((y) => y[1] === x.ref)) out.push(['audio', x.ref]);
  for (const c of [...(mont?.clips || []), ...(mont?.loop?.clips || []), mont?.loop]) if (c?.mediaId && !out.some((y) => y[1] === c.mediaId)) out.push(['media', c.mediaId]);
  for (const l of [...(mont?.over?.layers || []), ...(mont?.loop?.over?.layers || [])]) for (const id of [l.type === 'imagem' && l.mediaId, l.fillImg]) if (id && !out.some((y) => y[1] === id)) out.push(['media', id]);
  for (const id of smpRefs([st?.timeline?.clips, st?.studio?.patterns])) if (!out.some((x) => x[1] === id)) out.push(['audio', id]); // áudio usado como instrumento (v2.1)
  const capas = Object.values(st?.canal?.capa || {}); // editor de capa (v1.96)
  for (const id of [st?.canal?.thumb?.mediaId, st?.canal?.banner?.mediaId, ...capas.flatMap((d) => [d?.bg?.mediaId, ...(d?.items || []).flatMap((x) => [x.fillImg, x.type === 'imagem' ? x.mediaId : null])])]) if (id && !out.some((x) => x[1] === id)) out.push(['media', id]); // capas do canal (v1.93)
  return out;
}
async function pushMedia(st) {
  for (const [store, id] of mediaRefs(st)) {
    if (meta.media[id]) continue;
    const it = await api.db.get(store, id).catch(() => null);
    if (!it?.blob) continue;
    if (it.blob.size > MEDIA_MAX) { sync.skipped = [...new Set([...sync.skipped, it.name || id])]; continue; }
    const buf = new Uint8Array(await it.blob.arrayBuffer());
    const n = Math.ceil(buf.length / CHUNK);
    for (let i = 0; i < n; i++) await fb.setDoc(userDoc('media', id, 'c', String(i).padStart(4, '0')), { d: fb.Bytes.fromUint8Array(buf.subarray(i * CHUNK, (i + 1) * CHUNK)) });
    const info = Object.fromEntries(Object.entries(it).filter(([k, v]) => k !== 'blob' && v !== undefined && typeof v !== 'object'));
    await fb.setDoc(userDoc('media', id), { ...info, store, type: it.type === 'imagem/edit' ? it.type : it.blob.type || it.type || '', size: buf.length, chunks: n, srv: fb.serverTimestamp() });
    meta.media[id] = 1; await saveMeta();
  }
}
async function pullMedia(st) {
  for (const [store, id] of mediaRefs(st)) await getMedia(store, id).catch((e) => console.warn('mídia', id, e));
}
/** Baixa da conta um arquivo que falta neste aparelho. true se ele está aqui agora. */
const fetching = new Map();
async function getMedia(store, id) {
  if (await api.db.get(store, id).catch(() => null)) return true;
  if (fetching.has(id)) return fetching.get(id);
  const p = (async () => {
    const m = await fb.getDoc(userDoc('media', id));
    if (!m.exists()) return false;
    const info = m.data();
    const parts = (await fb.getDocs(userCol('media', id, 'c'))).docs.sort((a, b) => a.id.localeCompare(b.id)).map((d) => d.data().d.toUint8Array());
    if (parts.length !== info.chunks) return false; // o outro aparelho ainda está enviando
    const { srv, chunks, size, store: _s, ...rest } = info;
    await api.db.set(store, id, { ...rest, blob: new Blob(parts, { type: info.type || '' }) });
    meta.media[id] = 1;
    return true;
  })();
  fetching.set(id, p); p.finally(() => fetching.delete(id));
  return p;
}
/** Para quem toca um projeto e não acha um áudio/imagem: tenta trazer da conta na hora. */
export async function fetchMissingMedia(store, id) {
  if (!sync.on || !navigator.onLine) return false;
  if (!sync.user) { await new Promise((r) => setTimeout(r, 2500)); if (!sync.user) return false; } // login ainda abrindo
  try { await sdk(); return await getMedia(store, id); } catch (e) { console.warn('mídia', id, e); return false; }
}
/** Uma vez por abertura do app: envia o que ficou para trás (ex.: arquivos acima do limite antigo de 20 MB)
 * e baixa o que falta aqui de projetos que já tinham chegado sem os arquivos. */
async function sweepMedia() {
  for (const p of api.list()) {
    const st = await api.read(p.id).catch(() => null); if (!st) continue;
    if (sync.withMedia) await pushMedia(st);
    await pullMedia(st);
  }
  await saveMeta();
}
