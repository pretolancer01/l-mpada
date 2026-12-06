// Processo paralelo (Web Worker) do Lâmpada.
// Aqui fica todo o trabalho pesado, longe da tela: Bíblia completa, busca por palavra,
// índice de palavras-chave, índice semântico e o modelo de IA local. A interface nunca trava.
import { norm, parseRef, fmtRef, BOOKS } from './text.js';
import { THEMES } from './themes.js';
import * as store from './store.js';

const NATIVE = self.location?.hostname === 'appassets.androidplatform.net';
export const MODEL = {
  id: 'Xenova/multilingual-e5-small', lib: NATIVE ? new URL('../lib/transformers/transformers.min.js', import.meta.url).href : 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1',
  dtype: 'q8', queryPrefix: 'query: ', passagePrefix: 'passage: ',
  indexMeta: new URL('../data/index/blivre.e5-small.json', import.meta.url).href,
};
const BUNDLED = {
  BLIVRE: new URL('../data/bible/blivre.json', import.meta.url).href,
  ARC1911: new URL('../data/bible/arc1911.json', import.meta.url).href,
  RV1909: new URL('../data/bible/rv1909.json', import.meta.url).href,
};

let licIdx = null;
const licensedIndex = () => (licIdx ??= fetch(new URL('../data/licensed/index.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).catch(() => []));

// ---------- Textos completos ----------
const full = new Map();   // id -> Promise<{books}>
function loadFull(id) {
  if (!full.has(id)) {
    const job = (async () => {
      if (!BUNDLED[id] && NATIVE) { const x = (await licensedIndex()).find((y) => y.id === id); if (x) BUNDLED[id] = new URL('../' + x.file, import.meta.url).href; }
      if (BUNDLED[id]) { const r = await fetch(BUNDLED[id]); if (!r.ok) throw new Error('Bíblia indisponível'); return r.json(); }
      const d = await store.get('version:' + id);
      if (!d) throw new Error('Versão não instalada');
      return d;
    })();
    job.catch(() => full.delete(id));
    full.set(id, job);
  }
  return full.get(id);
}

// ---------- Busca por palavra ----------
const normCache = new Map();
async function search({ id, q, limit = 150 }) {
  let d;
  try { d = await loadFull(id); } catch { return []; }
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

// ---------- Palavras-chave + temas ----------
const STOP = new Set(('a o os as um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra com sem sob sobre entre ate ' +
  'e ou mas porem que se nao sim ja mais menos muito muita muitos muitas pouco tudo todo toda todos todas nada algo alguem ninguem ' +
  'eu tu ele ela nos vos eles elas me te se lhe lhes meu minha meus minhas teu tua seu sua seus suas nosso nossa nossos nossas vosso vossa ' +
  'isto isso aquilo este esta estes estas esse essa esses essas aquele aquela quem qual quais quando onde como porque pois entao assim tambem ' +
  'ser sou es e somos sao era foi fui foram sera seja estar estou esta estao estava ter tem temos tinha tenho ha havia fazer faz fez ' +
  'vai vou vamos ir disse dizer diz lhe la lo los ao aos à às o-').split(/\s+/));
// Palavras frequentes demais na Bíblia para explicar uma sugestão
const COMMON = new Set('deus senhor jesus cristo filho filhos pai povo dia dias homem homens casa terra coisa coisas todo toda'.split(' '));

const stem = (w) => {
  w = norm(w).replace(/[^a-z0-9-]/g, '');
  if (w.length > 4 && w.endsWith('s')) w = w.slice(0, -1);
  if (w.length > 4 && /[aoe]$/.test(w)) w = w.slice(0, -1); // fraca/fraco, santa/santo
  return w.length > 5 ? w.slice(0, 5) : w;
};
const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));

let kwJob = null, kw = null;
function buildKeyword() {
  if (!kwJob) kwJob = loadFull('BLIVRE').then((d) => {
    const refs = [], lens = [], post = new Map(); let total = 0;
    d.books.forEach((bk, b) => bk.c.forEach((ch, ci) => ch.forEach((t, vi) => {
      const id = refs.length; refs.push({ b, c: ci + 1, v: vi + 1, t });
      const ts = tokens(t).map(stem); lens.push(ts.length); total += ts.length;
      const tf = new Map(); for (const s of ts) tf.set(s, (tf.get(s) || 0) + 1);
      for (const [s, f] of tf) { let p = post.get(s); if (!p) post.set(s, (p = [])); p.push(id, f); }
    })));
    const pos = new Map(refs.map((r, i) => [r.b + '.' + r.c + '.' + r.v, i]));
    const seeds = new Map();
    THEMES.forEach((th, ti) => {
      th.stems = new Set(th.p.split(/\s+/).map(stem));
      th.seedIds = [];
      for (const s of th.s) {
        const r = parseRef(s); if (!r) continue;
        const id = pos.get(r.b + '.' + r.c + '.' + (r.vs[0] || 1));
        if (id !== undefined) { th.seedIds.push({ id, sigla: s }); seeds.set(id, (seeds.get(id) || []).concat(ti)); }
      }
    });
    kw = { refs, lens, post, avg: total / refs.length, N: refs.length, seeds };
    return kw;
  });
  kwJob.catch(() => { kwJob = null; });
  return kwJob;
}

function detectThemes(qStems, qNorm) {
  const out = [];
  THEMES.forEach((th, ti) => {
    let hit = 0; for (const s of qStems) if (th.stems.has(s)) hit++;
    const nameWords = norm(th.nome).split(/\s+/).filter((w) => w.length >= 3); // ex.: 'fé' sozinho não conta
    if (nameWords.length && nameWords.every((w) => qNorm.includes(w))) hit += 1;
    if (hit) out.push({ ti, w: hit });
  });
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}

function bm25(termWeights, k1 = 1.2, b = 0.75) {
  const { post, lens, avg, N } = kw; const sc = new Map();
  for (const [t, w] of termWeights) {
    const p = post.get(t); if (!p) continue;
    const df = p.length / 2; const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    for (let i = 0; i < p.length; i += 2) {
      const id = p[i], f = p[i + 1];
      sc.set(id, (sc.get(id) || 0) + idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * lens[id]) / avg))) * w);
    }
  }
  return sc;
}

function keywordScores(phrase) {
  const qStems = new Set(tokens(phrase).map(stem));
  const themes = detectThemes(qStems, norm(phrase));
  const commonStems = new Set([...COMMON].map(stem));
  const tw = new Map(); for (const s of qStems) tw.set(s, commonStems.has(s) ? 0.2 : 1);
  for (const t of themes) for (const s of THEMES[t.ti].stems) if (!tw.has(s)) tw.set(s, 0.35);
  const sc = bm25(tw);
  let max = 0; for (const v of sc.values()) max = Math.max(max, v);
  const scores = new Map(); for (const [id, v] of sc) scores.set(id, max ? v / max : 0);
  themes.forEach((t, rank) => THEMES[t.ti].seedIds.forEach((s, i) => scores.set(s.id, (scores.get(s.id) || 0) + (1.3 - rank * 0.3) - i * 0.05)));
  return { scores, ctx: { qStems, themes } };
}

function explain(v, ctx, z) {
  const vt = tokens(v.t); const shared = [];
  for (const w of v.t.split(/[^A-Za-zÀ-ÿ0-9]+/)) {
    const lw = w.toLowerCase(); const show = w === w.toUpperCase() ? lw : w;
    if (lw.length > 2 && !STOP.has(norm(lw)) && !COMMON.has(norm(lw)) && ctx.qStems.has(stem(lw)) && !shared.some((x) => x.toLowerCase() === lw)) shared.push(show);
  }
  const themes = ctx.themes.filter((t) => THEMES[t.ti].seedIds.some((s) => s.id === v._id) || vt.some((w) => THEMES[t.ti].stems.has(stem(w)))).map((t) => THEMES[t.ti].nome);
  const dedupe = (arr) => arr.filter((n, i) => !arr.some((m, j) => j !== i && m.includes(n) && m !== n));
  const seedOf = (kw.seeds.get(v._id) || []).map((ti) => THEMES[ti].nome).filter((n) => ctx.themes.some((t) => THEMES[t.ti].nome === n));
  const parts = [];
  if (seedOf.length) parts.push(`Texto clássico sobre ${seedOf[0]}`);
  else if (themes.length) parts.push(`Fala de ${dedupe(themes).slice(0, 2).join(' e ')}`);
  if (z != null) parts.push(`${z >= 4.5 ? 'sentido muito próximo' : z >= 3 ? 'sentido próximo' : 'sentido relacionado'} da sua frase`);
  if (shared.length) parts.push(`palavras em comum: ${shared.slice(0, 3).map((w) => '“' + w + '”').join(', ')}`);
  if (!parts.length) parts.push('Relacionado ao tema da frase');
  const s = parts.join('; ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

// Versículos pouco úteis como referência: muito curtos, listas de nomes, genealogias
function weakVerse(t) {
  const ws = t.split(/\s+/).filter(Boolean);
  if (ws.length < 6) return 1.2;
  const caps = ws.slice(1).filter((w) => /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]/.test(w)).length / Math.max(1, ws.length - 1);
  const names = ws.slice(1).filter((w) => /^[A-ZÁÉÍÓÚ][a-záéíóúâêôãõç]{2,}/.test(w)).length;
  if (caps > 0.4) return 1.5;
  if (/fam[ií]lias? d[oa]s \w+(itas|eus)\b|filhos de [A-Z]\w+[,:;]|\bgerou a [A-Z]/.test(t)) return 1.2;
  if (names >= 2 && ws.length <= 16) return 0.9;
  return 0;
}

function pickDiverse(cands, n) {
  const out = []; const seen = new Set();
  for (const c of cands) { const k = c.b + '.' + c.c; if (seen.has(k)) continue; seen.add(k); out.push(c); if (out.length >= n) break; }
  return out;
}

// ---------- Semântica (modelo + índice) ----------
let sem = { state: 'idle', extractor: null, vecs: null, dim: 0, err: '', from: '' };

async function loadIndex() {
  try {
    const r = await fetch(MODEL.indexMeta);
    if (r.ok) {
      const meta = await r.json();
      const bin = await fetch(new URL(meta.file, MODEL.indexMeta));
      if (bin.ok) return { vecs: new Int8Array(await bin.arrayBuffer()), dim: meta.dim, count: meta.count, from: 'arquivo' };
    }
  } catch {}
  const dev = await store.get('index:device');
  if (dev && dev.done) return { vecs: new Int8Array(dev.buf), dim: dev.dim, count: dev.count, from: 'aparelho' };
  return null;
}

let modelJob = null;
function loadModel(report) {
  if (!modelJob) modelJob = (async () => {
    const lib = await import(MODEL.lib);
    if (NATIVE) { // APK: modelo e motor já vêm dentro do app, nada é baixado
      Object.assign(lib.env, { allowLocalModels: true, allowRemoteModels: false, useBrowserCache: false, localModelPath: new URL('../models/', import.meta.url).href });
      lib.env.backends.onnx.wasm.wasmPaths = new URL('../lib/transformers/', import.meta.url).href;
    } else lib.env.allowLocalModels = false; // vem do Hugging Face na 1ª vez e fica no cache do navegador
    return lib.pipeline('feature-extraction', MODEL.id, {
      dtype: MODEL.dtype,
      progress_callback: (p) => { if (p.status === 'progress' && p.file?.endsWith('.onnx')) report(NATIVE ? 'Carregando modelo local…' : `Baixando modelo local (só na 1ª vez)… ${Math.round(p.progress || 0)}%`); },
    });
  })();
  modelJob.catch(() => { modelJob = null; });
  return modelJob;
}

async function ensureSemantic(enabled, report) {
  if (!enabled) return false;
  if (sem.state === 'ready') return true;
  if (sem.state === 'failed') return false;
  try {
    sem.state = 'loading';
    report('Carregando índice de versículos…');
    const [idx, k] = await Promise.all([loadIndex(), buildKeyword()]);
    if (!idx) throw new Error('Índice de versículos ainda não foi gerado (veja Ajustes › IA local).');
    if (idx.count !== k.N) throw new Error('Índice não corresponde ao texto bíblico carregado.');
    report('Carregando modelo local…');
    sem.extractor = await loadModel(report);
    Object.assign(sem, { vecs: idx.vecs, dim: idx.dim, from: idx.from, state: 'ready' });
    return true;
  } catch (e) {
    sem.state = 'failed'; sem.err = e.message || String(e);
    return false;
  }
}

async function suggest({ phrase, n = 5, semantic = true }, report) {
  phrase = String(phrase || '').trim();
  if (phrase.length < 3) return { mode: 'none', items: [] };
  await buildKeyword();
  const { scores, ctx } = keywordScores(phrase);
  let mode = 'palavras', note = '', cands = null;
  if (await ensureSemantic(semantic, report)) {
    try {
      report('Entendendo o sentido da frase…');
      const q = (await sem.extractor(MODEL.queryPrefix + phrase, { pooling: 'mean', normalize: true })).data;
      const { vecs, dim } = sem; const N = vecs.length / dim; const sims = new Float32Array(N);
      let mean = 0;
      for (let i = 0; i < N; i++) { let d = 0; const o = i * dim; for (let j = 0; j < dim; j++) d += q[j] * vecs[o + j]; sims[i] = d / 127; mean += sims[i]; }
      mean /= N;
      let vv = 0; for (let i = 0; i < N; i++) vv += (sims[i] - mean) ** 2;
      const sd = Math.sqrt(vv / N) || 1; // nota de sentido relativa à Bíblia inteira
      // Os 80 mais próximos pelo sentido (seleção parcial, sem ordenar os 31 mil)
      const top = []; let floor = -Infinity;
      for (let i = 0; i < N; i++) {
        if (sims[i] <= floor && top.length >= 80) continue;
        top.push(i);
        if (top.length > 160) { top.sort((a, b) => sims[b] - sims[a]); top.length = 80; floor = sims[top[79]]; }
      }
      top.sort((a, b) => sims[b] - sims[a]); top.length = Math.min(80, top.length);
      const pool = new Set(top);
      for (const [id, s] of scores) if (s > 0.3) pool.add(id);
      // Híbrido: sentido + temas/palavras-chave, rebaixando versículos fracos como referência
      cands = [...pool].map((id) => {
        const v = kw.refs[id]; const z = (sims[id] - mean) / sd;
        return { ...v, _id: id, z, score: 0.5 * Math.max(0, Math.min(z, 6)) + 1.6 * (scores.get(id) || 0) - weakVerse(v.t) };
      });
      mode = 'semantica';
    } catch (e) { note = 'Modelo local falhou; usei palavras-chave.'; }
  } else if (semantic && sem.state === 'failed') note = 'Modelo local indisponível; usei palavras-chave.';
  if (!cands) cands = [...scores].sort((a, b) => b[1] - a[1]).slice(0, 300).map(([id, s]) => ({ ...kw.refs[id], _id: id, score: s - weakVerse(kw.refs[id].t) * 0.5 }));
  cands.sort((a, b) => b.score - a.score);
  const items = pickDiverse(cands, n).map((c) => ({ ref: { b: c.b, c: c.c, vs: [c.v] }, sigla: fmtRef({ b: c.b, c: c.c, vs: [c.v] }), text: c.t, why: explain(c, ctx, mode === 'semantica' ? c.z : null) }));
  report('Montando as explicações…');
  await Promise.all(items.map(async (it) => { it.extra = await enrich(it, ctx); }));
  return { mode, note, items };
}


// ---------- Texto explicativo (só com dados do próprio app: nada é inventado) ----------
const jcache = new Map();
const getJSON = (rel) => {
  const url = new URL(rel, import.meta.url).href;
  if (!jcache.has(url)) { const j = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); }); j.catch(() => jcache.delete(url)); jcache.set(url, j); }
  return jcache.get(url);
};
const pad = (b) => String(b + 1).padStart(2, '0');
const lexChunk = (s) => s[0] + String(Math.floor(+s.slice(1, 5) / 100)).padStart(2, '0');
function porPhrase(a) {
  a = a.trim();
  if (/^(Autor desconhecido|Autor anônimo)/.test(a)) { const r = a.includes(';') ? a.split(';').slice(1).join(';').trim() : ''; return 'por autor desconhecido' + (r ? ` (${r})` : ''); }
  if (a.startsWith('Tradicionalmente ')) return 'segundo a tradição, por ' + a.slice(17);
  if (a.startsWith('Vários autores:')) return 'por vários autores (' + a.slice(15).trim() + ')';
  if (a.startsWith('Principalmente ')) return 'principalmente por ' + a.slice(15);
  return 'por ' + a;
}

async function pickOriginal(b, c, v, themes) {
  let words; try { words = (await getJSON(`../data/original/${pad(b)}.json`))[`${c}:${v}`]; } catch { return null; }
  if (!words?.length) return null;
  const en = themes.flatMap((t) => (THEMES[t.ti].en || '').split(/\s+/)).filter(Boolean);
  const cands = [];
  for (const w of words) {
    const s = w[2]; if (/^H90/.test(s)) continue;
    let lex; try { const L = await getJSON(`../data/original/lex/${lexChunk(s)}.json`); lex = L[s] || L[s.slice(0, 5)]; } catch {}
    if (!lex) continue;
    const [lemma, tr, gloss, , n] = lex;
    if (!gloss || /^[A-Z]/.test(gloss) || n > 800) continue; // nomes próprios e palavras muito comuns (e, de, ele…)
    const text = (gloss + ' ' + (w[3] || '')).toLowerCase();
    const hit = en.some((k) => new RegExp('\\b' + k).test(text));
    cands.push({ word: w[0], tr: w[1] || tr, lemma, strong: s.replace(/^([GH])0*/, '$1').replace(/[A-Z]$/, ''), gloss, n, hit });
  }
  if (!cands.length) return null;
  cands.sort((a, b) => (b.hit - a.hit) || ((a.n < 3) - (b.n < 3)) || (a.n - b.n));
  return { ...cands[0], heb: b < 39 };
}

async function enrich(item, ctx) {
  const { b, c } = item.ref; const v = item.ref.vs[0];
  const out = { contexto: '', original: null, veja: [] };
  try {
    const it = (await getJSON('../data/intro.json'))[b];
    out.contexto = `${BOOKS[b].name}, escrito ${porPhrase(it.autor)}. Época: ${it.data.replace(/\.$/, '')}. Destinatários: ${it.para.replace(/\.$/, '')}. Tema: ${it.tema.replace(/\.$/, '')}.`;
  } catch {}
  try { out.original = await pickOriginal(b, c, v, ctx.themes || []); } catch {}
  try {
    const xs = String((await getJSON(`../data/xref/${pad(b)}.json`))[`${c}:${v}`] || '').split(';').filter(Boolean);
    const seen = new Set();
    for (const x of xs) { const r = parseRef(x); if (!r || (r.b === b && r.c === c)) continue; const k = r.b + '.' + r.c; if (seen.has(k)) continue; seen.add(k); out.veja.push(x); if (out.veja.length >= 3) break; }
  } catch {}
  return out;
}

// ---------- Índice gerado no próprio aparelho ----------
let stopBuild = false;
async function buildDeviceIndex(report) {
  stopBuild = false;
  const k = await buildKeyword();
  const extractor = await loadModel(report);
  const dim = 384, N = k.N;
  const saved = (await store.get('index:device')) || { dim, count: N, upto: 0, buf: new Int8Array(N * dim).buffer, done: false };
  const arr = new Int8Array(saved.buf);
  for (let i = saved.upto; i < N && !stopBuild; i += 16) {
    const batch = k.refs.slice(i, i + 16).map((v) => MODEL.passagePrefix + v.t);
    const out = await extractor(batch, { pooling: 'mean', normalize: true });
    for (let a = 0; a < batch.length; a++) for (let j = 0; j < dim; j++) arr[(i + a) * dim + j] = Math.max(-127, Math.min(127, Math.round(out.data[a * dim + j] * 127)));
    saved.upto = Math.min(N, i + 16);
    if (saved.upto % 512 < 16 || saved.upto === N) { saved.buf = arr.buffer; await store.set('index:device', saved); report(`Gerando índice no aparelho… ${saved.upto}/${N}`); }
  }
  saved.done = saved.upto >= N; saved.buf = arr.buffer;
  await store.set('index:device', saved);
  if (saved.done) sem = { state: 'idle', extractor: null, vecs: null, dim: 0, err: '', from: '' };
  return saved.done;
}

// ---------- Mensagens ----------
const handlers = {
  search,
  suggest,
  warmup: async () => { await buildKeyword(); return true; },
  testModel: async ({ semantic = true }, report) => { sem.state = sem.state === 'ready' ? 'ready' : 'idle'; const ok = await ensureSemantic(semantic, report); return { ok, err: sem.err, from: sem.from }; },
  resetSemantic: async () => { sem = { state: 'idle', extractor: sem.extractor, vecs: null, dim: 0, err: '', from: '' }; return true; },
  buildIndex: (args, report) => buildDeviceIndex(report),
  stopBuild: async () => { stopBuild = true; return true; },
  // Explicação para referências vindas de fora (ex.: IA em nuvem)
  enrich: async ({ refs, phrase }) => { await buildKeyword(); const { ctx } = keywordScores(phrase || ''); return Promise.all(refs.map((ref) => enrich({ ref }, ctx))); },
  forget: async ({ id }) => { full.delete(id); normCache.delete(id); return true; },
  debugKeyword: async ({ phrase }) => {
    await buildKeyword(); const { scores, ctx } = keywordScores(phrase);
    const top = [...scores].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, s]) => [fmtRef({ b: kw.refs[id].b, c: kw.refs[id].c, vs: [kw.refs[id].v] }), +s.toFixed(2)]);
    return { themes: ctx.themes.map((t) => [THEMES[t.ti].nome, t.w]), top };
  },
};

self.onmessage = async (e) => {
  const { id, type, args } = e.data;
  const report = (progress) => self.postMessage({ id, progress });
  try { self.postMessage({ id, ok: true, result: await handlers[type](args || {}, report) }); }
  catch (err) { self.postMessage({ id, ok: false, error: err?.message || String(err) }); }
};
