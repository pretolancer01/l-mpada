// Persistência local (IndexedDB). Nada aqui vai para a nuvem.
// Chaves: settings, favorites, history, plan, categories, outline:<id>, version:<ID>, index:<...>
const DB = 'lampada', STORE = 'kv';
let dbp = null;
const mem = new Map(); // reserva se IndexedDB não estiver disponível

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
function tx(db, mode) { return db.transaction(STORE, mode).objectStore(STORE); }
const wrap = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function get(key, def = undefined) {
  const db = await open();
  if (!db) return mem.has(key) ? structuredClone(mem.get(key)) : def;
  try { const v = await wrap(tx(db, 'readonly').get(key)); return v === undefined ? def : v; } catch { return def; }
}
export async function set(key, val) {
  const db = await open();
  if (!db) { mem.set(key, structuredClone(val)); return; }
  await wrap(tx(db, 'readwrite').put(val, key));
}
export async function del(key) {
  const db = await open();
  if (!db) { mem.delete(key); return; }
  await wrap(tx(db, 'readwrite').delete(key));
}
export async function keys(prefix = '') {
  const db = await open();
  const all = db ? await wrap(tx(db, 'readonly').getAllKeys()) : [...mem.keys()];
  return all.filter((k) => String(k).startsWith(prefix));
}
export async function getAll(prefix) {
  const ks = await keys(prefix);
  return Promise.all(ks.map((k) => get(k)));
}
export const persistent = async () => !!(await open());

// Pede ao navegador para não apagar os dados em caso de pouco espaço
export async function askPersist() {
  try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch {}
  return false;
}

// ---------- Backup (somente pessoal; nunca vai para o repositório) ----------
export async function exportAll() {
  const ks = (await keys('')).filter((k) => !String(k).startsWith('index:') && !String(k).startsWith('version:'));
  const data = {};
  for (const k of ks) data[k] = await get(k);
  return { app: 'lampada', v: 1, at: new Date().toISOString(), data };
}
export async function importAll(obj) {
  if (!obj || obj.app !== 'lampada' || !obj.data) throw new Error('Arquivo de backup inválido');
  for (const [k, v] of Object.entries(obj.data)) await set(k, v);
}
