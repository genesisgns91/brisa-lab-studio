// IndexedDB simples: estado do projeto, presets do usuário e mídias de fundo.
const DB_NAME = 'brisa-lab-studio';
const VERSION = 3;
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ['kv', 'presets', 'media', 'audio', 'render']) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
    };
    req.onsuccess = () => {
      const db = req.result;
      // outra aba com versão mais nova, ou o navegador fechou o banco: abre de novo no próximo uso
      db.onversionchange = () => { db.close(); dbp = null; };
      db.onclose = () => { dbp = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
  dbp.catch(() => { dbp = null; }); // falhou ao abrir: tenta de novo na próxima vez
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const r = fn(s);
    t.oncomplete = () => resolve(r && 'result' in r ? r.result : undefined);
    t.onerror = () => reject(t.error || r?.error);
    t.onabort = () => reject(t.error || new Error('Gravação cancelada (memória do aparelho cheia?)')); // sem espaço só dispara "abort"
  });
}

export const db = {
  get: (store, key) => tx(store, 'readonly', (s) => s.get(key)),
  set: (store, key, val) => tx(store, 'readwrite', (s) => s.put(val, key)),
  del: (store, key) => tx(store, 'readwrite', (s) => s.delete(key)),
  keys: (store) => tx(store, 'readonly', (s) => s.getAllKeys()),
  all: async (store) => {
    const keys = await db.keys(store);
    const vals = await tx(store, 'readonly', (s) => s.getAll());
    return keys.map((k, i) => [k, vals[i]]);
  },
};

export async function persist() {
  try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch {}
  return false;
}
