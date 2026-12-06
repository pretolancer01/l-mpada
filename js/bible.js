// Bíblia: versões, referências, leitura e busca.
import * as store from './store.js';
import { norm, BOOKS, CHAPTERS, chapterCount, parseRef, fmtRef, fullName, refKey } from './text.js';
import * as engine from './engine-client.js';
import { isNative } from './native.js';
export { BOOKS, chapterCount, parseRef, fmtRef, fullName, refKey };

// Ordem canônica protestante (66 livros)
// ---------- Versões ----------
// kind: bundled (vem com o app, texto livre) | licensed (precisa de licença: arquivo importado ou API)
export const VERSIONS = [
  { id: 'BLIVRE', name: 'Bíblia Livre', kind: 'bundled', file: 'data/bible/blivre.json', dir: 'data/bible/blivre/',
    license: 'Bíblia Livre (BLIVRE), © Diego Santos, Mario Sérgio e Marco Teles. Licença Creative Commons Atribuição 4.0 Brasil. sites.google.com/site/biblialivre' },
  { id: 'ARC1911', name: 'Almeida Revista e Corrigida 1911', kind: 'bundled', file: 'data/bible/arc1911.json', dir: 'data/bible/arc1911/',
    license: 'Almeida Revista e Corrigida (1911), domínio público. Ortografia atualizada por RomuloCSR (CC0 1.0): github.com/RomuloCSR/biblia-almeida-arc-1911-site' },
  { id: 'RV1909', name: 'Reina-Valera 1909 (español)', kind: 'bundled', file: 'data/bible/rv1909.json', dir: 'data/bible/rv1909/',
    license: 'Reina-Valera 1909, dominio público (CC0). Fuente: BibleAquifer/ReinaValera1909.' },
  { id: 'ACF', name: 'Almeida Corrigida Fiel', kind: 'licensed', owner: 'Sociedade Bíblica Trinitariana do Brasil (SBTB)' },
  { id: 'ARA', name: 'Almeida Revista e Atualizada', kind: 'licensed', owner: 'Sociedade Bíblica do Brasil (SBB)' },
  { id: 'NTLH', name: 'Nova Tradução na Linguagem de Hoje', kind: 'licensed', owner: 'Sociedade Bíblica do Brasil (SBB)' },
  { id: 'NVI', name: 'Nova Versão Internacional', kind: 'licensed', owner: 'Biblica, Inc.' },
  { id: 'OUTRA', name: 'Outra versão (arquivo seu)', kind: 'licensed', owner: 'quem detém os direitos do texto importado' },
];
export const versionInfo = (id) => VERSIONS.find((v) => v.id === id) || VERSIONS[0];

const loaded = new Map();     // id -> { books:[{c:[[...]]}] }
const normCache = new Map();  // id -> array de textos normalizados
let apiConf = {};             // id -> { url, header, key }

// Capítulos por livro (fixo): permite abrir o app e validar referências antes de a Bíblia terminar de carregar
const pending = new Map();    // id -> Promise (evita baixar a mesma versão duas vezes)
const books = new Map();      // 'ID:b' -> Promise<{c}> — leitura: carrega só o livro aberto (rápido, sem travar)

export async function init() {
  apiConf = (await store.get('versionApis')) || {};
  // No APK podem vir versões licenciadas com autorização (data/licensed/index.json); nunca no site público
  if (isNative) try {
    const r = await fetch('data/licensed/index.json');
    if (r.ok) for (const x of await r.json()) { const v = VERSIONS.find((y) => y.id === x.id); if (v) Object.assign(v, { kind: 'bundled', file: x.file, dir: x.dir, license: x.license }); }
  } catch {}
}

// Baixa a versão em segundo plano; quem precisar do texto espera esta promessa
export function ready(id = 'BLIVRE', onProgress) { return loadBundled(id, onProgress); }
export const isLoaded = (id = 'BLIVRE') => loaded.has(id);

function loadBundled(id, onProgress) {
  if (loaded.has(id)) return Promise.resolve(loaded.get(id));
  if (pending.has(id)) return pending.get(id);
  const job = (async () => {
    const v = versionInfo(id);
    const r = await fetch(v.file);
    if (!r.ok) throw new Error('Não foi possível carregar ' + v.file);
    let data;
    if (onProgress && r.body && r.body.getReader) {
      const rd = r.body.getReader(); const parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress(got); }
      const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
      data = JSON.parse(new TextDecoder().decode(buf));
    } else data = await r.json();
    loaded.set(id, data);
    return data;
  })();
  pending.set(id, job);
  job.catch(() => pending.delete(id)); // permite tentar de novo se falhar
  return job;
}

// Estado de cada versão: 'ok' | 'imported' | 'api' | 'missing'
export async function status(id) {
  const v = versionInfo(id);
  if (v.kind === 'bundled') return 'ok';
  if (loaded.has(id)) return 'imported';
  if (await store.get('version:' + id)) return 'imported';
  if (apiConf[id]?.url) return 'api';
  return 'missing';
}
export async function available() {
  const out = [];
  for (const v of VERSIONS) if ((await status(v.id)) !== 'missing') out.push(v.id);
  return out;
}

// Importa um arquivo licenciado (fica só neste aparelho, nunca no repositório)
export async function importVersion(id, json) {
  const books = parseAnyFormat(json);
  if (books.length !== 66) throw new Error(`Esperava 66 livros, encontrei ${books.length}.`);
  const data = { id, books };
  await store.set('version:' + id, data);
  loaded.set(id, data); normCache.delete(id); engine.call('forget', { id }).catch(() => {});
}
export async function removeVersion(id) {
  await store.del('version:' + id); loaded.delete(id); normCache.delete(id); engine.call('forget', { id }).catch(() => {});
  delete apiConf[id]; await store.set('versionApis', apiConf);
}
export async function setApi(id, conf) { apiConf[id] = conf; await store.set('versionApis', apiConf); }
export const getApi = (id) => apiConf[id] || {};

// Aceita: {books:[{c:[[..]]}]}, [{chapters:[[..]]}], [{capitulos:[[..]]}]
function parseAnyFormat(j) {
  const arr = Array.isArray(j) ? j : j.books;
  if (!Array.isArray(arr)) throw new Error('Formato não reconhecido.');
  return arr.filter((b) => b && (b.c || b.chapters || b.capitulos)).map((b) => ({ c: (b.c || b.chapters || b.capitulos).map((ch) => ch.map((v) => String(typeof v === 'string' ? v : v.text || '').trim())) }));
}

async function ensure(id) {
  if (loaded.has(id)) return loaded.get(id);
  const v = versionInfo(id);
  if (v.kind === 'bundled') return loadBundled(id);
  const d = await store.get('version:' + id);
  if (d) { loaded.set(id, d); return d; }
  return null;
}

function loadBook(v, b) {
  const k = v.id + ':' + b;
  if (!books.has(k)) {
    const job = fetch(v.dir + String(b + 1).padStart(2, '0') + '.json').then((r) => { if (!r.ok) throw new Error('Livro indisponível'); return r.json(); });
    job.catch(() => books.delete(k));
    books.set(k, job);
  }
  return books.get(k);
}

// Retorna array de versículos do capítulo (strings) ou null
export async function chapter(id, b, c) {
  const v = versionInfo(id);
  if (v.kind === 'bundled' && !loaded.has(id) && v.dir) return (await loadBook(v, b)).c[c - 1] || null;
  const d = await ensure(id);
  if (d) return d.books[b]?.c[c - 1] || null;
  const api = apiConf[id];
  if (api?.url) return apiChapter(id, b, c, api);
  return null;
}
async function apiChapter(id, b, c, api) {
  const ck = `api:${id}:${b}:${c}`;
  const cached = await store.get(ck);
  if (cached) return cached;
  const url = api.url.replace('{livro}', BOOKS[b].abbr).replace('{livroNum}', b + 1).replace('{cap}', c);
  const headers = api.header && api.key ? { [api.header]: api.key } : {};
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error('API respondeu ' + r.status);
  const j = await r.json();
  const vs = Array.isArray(j) ? j.map((x) => (typeof x === 'string' ? x : x.text)) : (j.verses || []).map((x) => x.text);
  await store.set(ck, vs); // cache local para ler offline
  return vs;
}


export async function verses(id, ref) {
  const ch = await chapter(id, ref.b, ref.c);
  if (!ch) return null;
  const nums = ref.vs.length ? ref.vs : ch.map((_, i) => i + 1);
  return nums.filter((n) => n >= 1 && n <= ch.length).map((n) => ({ n, t: ch[n - 1] }));
}

// ---------- Busca por palavra (no processo paralelo, sem travar a tela) ----------
export const searchWords = (id, q, limit = 150) => engine.call('search', { id, q, limit });
