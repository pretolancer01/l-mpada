// Bíblia: versões, referências, leitura e busca.
import * as store from './store.js';
import { norm } from './util.js';

// Ordem canônica protestante (66 livros)
export const BOOKS = [
  ['Gênesis', 'Gn'], ['Êxodo', 'Êx'], ['Levítico', 'Lv'], ['Números', 'Nm'], ['Deuteronômio', 'Dt'], ['Josué', 'Js'], ['Juízes', 'Jz'], ['Rute', 'Rt'],
  ['1 Samuel', '1Sm'], ['2 Samuel', '2Sm'], ['1 Reis', '1Rs'], ['2 Reis', '2Rs'], ['1 Crônicas', '1Cr'], ['2 Crônicas', '2Cr'], ['Esdras', 'Ed'], ['Neemias', 'Ne'],
  ['Ester', 'Et'], ['Jó', 'Jó'], ['Salmos', 'Sl'], ['Provérbios', 'Pv'], ['Eclesiastes', 'Ec'], ['Cantares', 'Ct'], ['Isaías', 'Is'], ['Jeremias', 'Jr'],
  ['Lamentações', 'Lm'], ['Ezequiel', 'Ez'], ['Daniel', 'Dn'], ['Oseias', 'Os'], ['Joel', 'Jl'], ['Amós', 'Am'], ['Obadias', 'Ob'], ['Jonas', 'Jn'],
  ['Miqueias', 'Mq'], ['Naum', 'Na'], ['Habacuque', 'Hc'], ['Sofonias', 'Sf'], ['Ageu', 'Ag'], ['Zacarias', 'Zc'], ['Malaquias', 'Ml'],
  ['Mateus', 'Mt'], ['Marcos', 'Mc'], ['Lucas', 'Lc'], ['João', 'Jo'], ['Atos', 'At'], ['Romanos', 'Rm'], ['1 Coríntios', '1Co'], ['2 Coríntios', '2Co'],
  ['Gálatas', 'Gl'], ['Efésios', 'Ef'], ['Filipenses', 'Fp'], ['Colossenses', 'Cl'], ['1 Tessalonicenses', '1Ts'], ['2 Tessalonicenses', '2Ts'],
  ['1 Timóteo', '1Tm'], ['2 Timóteo', '2Tm'], ['Tito', 'Tt'], ['Filemom', 'Fm'], ['Hebreus', 'Hb'], ['Tiago', 'Tg'], ['1 Pedro', '1Pe'], ['2 Pedro', '2Pe'],
  ['1 João', '1Jo'], ['2 João', '2Jo'], ['3 João', '3Jo'], ['Judas', 'Jd'], ['Apocalipse', 'Ap'],
].map(([name, abbr], i) => ({ i, name, abbr, nt: i >= 39 }));

// ---------- Versões ----------
// kind: bundled (vem com o app, texto livre) | licensed (precisa de licença: arquivo importado ou API)
export const VERSIONS = [
  { id: 'BLIVRE', name: 'Bíblia Livre', kind: 'bundled', file: 'data/bible/blivre.json',
    license: 'Bíblia Livre (BLIVRE), © Diego Santos, Mario Sérgio e Marco Teles. Licença Creative Commons Atribuição 4.0 Brasil. sites.google.com/site/biblialivre' },
  { id: 'ARC1911', name: 'Almeida Revista e Corrigida 1911', kind: 'bundled', file: 'data/bible/arc1911.json',
    license: 'Almeida Revista e Corrigida (1911), domínio público. Ortografia atualizada por RomuloCSR (CC0 1.0): github.com/RomuloCSR/biblia-almeida-arc-1911-site' },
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

export async function init(onProgress) {
  apiConf = (await store.get('versionApis')) || {};
  await loadBundled('BLIVRE', onProgress);
}

async function loadBundled(id, onProgress) {
  if (loaded.has(id)) return loaded.get(id);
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
  loaded.set(id, data); normCache.delete(id);
}
export async function removeVersion(id) {
  await store.del('version:' + id); loaded.delete(id); normCache.delete(id);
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

// Retorna array de versículos do capítulo (strings) ou null
export async function chapter(id, b, c) {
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

export const chapterCount = (b) => (loaded.get('BLIVRE')?.books[b]?.c.length) || 0;

export async function verses(id, ref) {
  const ch = await chapter(id, ref.b, ref.c);
  if (!ch) return null;
  const nums = ref.vs.length ? ref.vs : ch.map((_, i) => i + 1);
  return nums.filter((n) => n >= 1 && n <= ch.length).map((n) => ({ n, t: ch[n - 1] }));
}

// ---------- Referências ----------
const ALIASES = (() => {
  const m = new Map();
  const add = (k, i) => m.set(norm(k).replace(/[\s.]/g, ''), i);
  BOOKS.forEach((bk, i) => { add(bk.name, i); add(bk.abbr, i); });
  const extra = { gen: 0, ex: 1, exo: 1, lev: 2, num: 3, deu: 4, deut: 4, jos: 5, juizes: 6, jui: 6, rute: 7, '1sam': 8, '2sam': 9, '1rei': 10, '2rei': 11,
    '1cron': 12, '2cron': 13, esd: 14, nee: 15, est: 16, job: 17, sal: 18, salmo: 18, ps: 18, prov: 19, ecl: 20, cant: 21, ctc: 21, cantico: 21, canticos: 21, isa: 22,
    jer: 23, lam: 24, eze: 25, dan: 26, ose: 27, joe: 28, amo: 29, oba: 30, jon: 31, miq: 32, nau: 33, hab: 34, sof: 35, age: 36, zac: 37, mal: 38,
    mat: 39, mar: 40, luc: 41, joao: 42, jo: 42, ato: 43, rom: 44, '1cor': 45, '2cor': 46, gal: 47, efe: 48, fil: 49, col: 50, '1tes': 51, '2tes': 52,
    '1tim': 53, '2tim': 54, tit: 55, flm: 56, filemon: 56, heb: 57, tia: 58, '1ped': 59, '2ped': 60, '1joao': 61, '2joao': 62, '3joao': 63, jud: 64, apoc: 65, apc: 65 };
  for (const [k, i] of Object.entries(extra)) m.set(k, i);
  m.set('jó', 17);
  return m;
})();

function bookIndex(raw) {
  const r = raw.trim();
  if (/^j[óÓ]$/i.test(r)) return 17;
  const k = norm(r.replace(/^(I{1,3})\s+/i, (x, g) => String(g.length))).replace(/[\s.º°ª]/g, '');
  if (ALIASES.has(k)) return ALIASES.get(k);
  // prefixo único (ex.: "apo", "filip")
  const hits = new Set();
  for (const [a, i] of ALIASES) if (a.startsWith(k) && k.length >= 3) hits.add(i);
  return hits.size === 1 ? [...hits][0] : -1;
}

// "Tg 2:19", "Tg 2.19", "tiago 2 19", "1 Jo 4:8", "Jo 3:16-18", "Sl 23", "Rm 8:28,31"
export function parseRef(text) {
  const s = String(text || '').trim();
  const m = s.match(/^([1-3]?\s*[A-Za-zÀ-ÿ.\s]+?)\s*(\d+)(?:\s*[:.\s]\s*(\d+(?:\s*[-–]\s*\d+)?(?:\s*,\s*\d+(?:\s*[-–]\s*\d+)?)*))?\s*$/);
  if (!m) return null;
  const b = bookIndex(m[1]);
  if (b < 0) return null;
  const c = +m[2];
  const max = chapterCount(b);
  if (c < 1 || (max && c > max)) return null;
  const vs = [];
  if (m[3]) for (const part of m[3].split(',')) {
    const [a, z] = part.split(/[-–]/).map((x) => +x.trim());
    if (z && z >= a) for (let n = a; n <= Math.min(z, a + 200); n++) vs.push(n); else vs.push(a);
  }
  return { b, c, vs };
}

export function fmtRef(ref) {
  if (!ref) return '';
  const bk = BOOKS[ref.b].abbr;
  if (!ref.vs || !ref.vs.length) return `${bk} ${ref.c}`;
  // compacta 16,17,18 -> 16-18
  const parts = []; let st = ref.vs[0], pv = st;
  for (const n of ref.vs.slice(1).concat([null])) {
    if (n === pv + 1) { pv = n; continue; }
    parts.push(st === pv ? `${st}` : `${st}-${pv}`); st = pv = n;
  }
  return `${bk} ${ref.c}:${parts.join(',')}`;
}
export const fullName = (ref) => fmtRef(ref).replace(BOOKS[ref.b].abbr, BOOKS[ref.b].name);
export const refKey = (b, c, v) => `${b}.${c}.${v}`;

// ---------- Busca por palavra ----------
export async function searchWords(id, q, limit = 150) {
  const d = await ensure(id);
  if (!d) return [];
  if (!normCache.has(id)) {
    const arr = [];
    d.books.forEach((bk, b) => bk.c.forEach((ch, ci) => ch.forEach((t, vi) => arr.push([b, ci + 1, vi + 1, norm(t)]))));
    normCache.set(id, arr);
  }
  let terms = norm(q).split(/\s+/).filter(Boolean);
  if (terms.some((w) => w.length > 2)) terms = terms.filter((w) => w.length > 2); // ignora 'os', 'de', 'e'…
  if (!terms.length) return [];
  const res = [];
  for (const [b, c, v, t] of normCache.get(id)) {
    if (terms.every((w) => t.includes(w))) { res.push({ b, c, v, t: d.books[b].c[c - 1][v - 1] }); if (res.length >= limit) break; }
  }
  return res;
}

// Percorre todos os versículos (usado pela sugestão e pelo índice)
export function* allVerses(id = 'BLIVRE') {
  const d = loaded.get(id); if (!d) return;
  for (let b = 0; b < d.books.length; b++) for (let c = 0; c < d.books[b].c.length; c++)
    for (let v = 0; v < d.books[b].c[c].length; v++) yield { b, c: c + 1, v: v + 1, t: d.books[b].c[c][v] };
}
