// "Sugerir versículo" — IA local-first.
// 1) Semântica: embeddings no navegador (Transformers.js) + índice de versículos pré-calculado guardado no aparelho.
// 2) Reserva: busca por palavras-chave (BM25) + temas pastorais, sempre disponível e offline.
// 3) Nuvem: só se o usuário ligar nas configurações; envia apenas a frase digitada, nunca o esboço.
import * as bible from './bible.js';
import * as store from './store.js';
import { norm } from './util.js';
import { THEMES } from './themes.js';

export const MODEL = {
  id: 'Xenova/multilingual-e5-small', // multilíngue (pt), 384 dimensões, ~118 MB quantizado
  lib: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1',
  dtype: 'q8', queryPrefix: 'query: ', passagePrefix: 'passage: ',
  indexMeta: 'data/index/blivre.e5-small.json',
};

const STOP = new Set(('a o os as um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra com sem sob sobre entre ate ' +
  'e ou mas porem que se nao sim ja mais menos muito muita muitos muitas pouco tudo todo toda todos todas nada algo alguem ninguem ' +
  'eu tu ele ela nos vos eles elas me te se lhe lhes meu minha meus minhas teu tua seu sua seus suas nosso nossa nossos nossas vosso vossa ' +
  'isto isso aquilo este esta estes estas esse essa esses essas aquele aquela quem qual quais quando onde como porque pois entao assim tambem ' +
  'ser sou es e somos sao era foi fui foram sera seja estar estou esta estao estava ter tem temos tinha tenho ha havia fazer faz fez ' +
  'vai vou vamos ir disse dizer diz lhe la lo los ao aos à às o-').split(/\s+/));

// Palavras frequentes demais na Bíblia para explicar uma sugestão
const COMMON = new Set('deus senhor jesus cristo filho filhos pai povo dia dias homem homens casa terra coisa coisas todo toda'.split(' '));

export const stem = (w) => {
  w = norm(w).replace(/[^a-z0-9-]/g, '');
  if (w.length > 4 && w.endsWith('s')) w = w.slice(0, -1);
  if (w.length > 4 && /[aoe]$/.test(w)) w = w.slice(0, -1); // fraca/fraco, santa/santo
  return w.length > 5 ? w.slice(0, 5) : w;
};
export const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));

// ---------- Índice de palavras-chave (montado uma vez, em memória) ----------
let kw = null;
function buildKeyword() {
  if (kw) return kw;
  const refs = [], lens = [], post = new Map(); let total = 0;
  for (const v of bible.allVerses('BLIVRE')) {
    const id = refs.length; refs.push(v);
    const ts = tokens(v.t).map(stem); lens.push(ts.length); total += ts.length;
    const tf = new Map(); for (const s of ts) tf.set(s, (tf.get(s) || 0) + 1);
    for (const [s, f] of tf) { let p = post.get(s); if (!p) post.set(s, (p = [])); p.push(id, f); }
  }
  const seeds = new Map();
  THEMES.forEach((th, ti) => {
    th.stems = new Set(th.p.split(/\s+/).map(stem));
    th.seedIds = [];
    for (const s of th.s) {
      const r = bible.parseRef(s); if (!r) continue;
      for (const n of (r.vs.length ? r.vs.slice(0, 1) : [1])) {
        const id = refs.findIndex((x) => x.b === r.b && x.c === r.c && x.v === n);
        if (id >= 0) { th.seedIds.push({ id, sigla: s }); seeds.set(id, (seeds.get(id) || []).concat(ti)); }
      }
    }
  });
  kw = { refs, lens, post, avg: total / refs.length, N: refs.length, seeds };
  return kw;
}
export const verseCount = () => buildKeyword().N;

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
      const s = idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * lens[id]) / avg)));
      sc.set(id, (sc.get(id) || 0) + s * w);
    }
  }
  return sc;
}

function explain(v, ctx, semSim) {
  const vt = tokens(v.t); const shared = [];
  for (const w of v.t.split(/[^A-Za-zÀ-ÿ0-9]+/)) { const lw = w.toLowerCase(); const show = w === w.toUpperCase() ? lw : w; if (lw.length > 2 && !STOP.has(norm(lw)) && !COMMON.has(norm(lw)) && ctx.qStems.has(stem(lw)) && !shared.some((x) => x.toLowerCase() === lw)) shared.push(show); }
  const themes = ctx.themes.filter((t) => THEMES[t.ti].stems && (THEMES[t.ti].seedIds.some((s) => s.id === v._id) || vt.some((w) => THEMES[t.ti].stems.has(stem(w))))).map((t) => THEMES[t.ti].nome);
  const dedupe = (arr) => arr.filter((n, i) => !arr.some((m, j) => j !== i && m.includes(n) && m !== n));
  const seedOf = (kw.seeds.get(v._id) || []).map((ti) => THEMES[ti].nome).filter((n) => ctx.themes.some((t) => THEMES[t.ti].nome === n));
  const parts = [];
  if (seedOf.length) parts.push(`Texto clássico sobre ${seedOf[0]}`);
  else if (themes.length) parts.push(`Fala de ${dedupe(themes).slice(0, 2).join(' e ')}`);
  if (semSim != null) parts.push(`${semSim >= 4.5 ? 'sentido muito próximo' : semSim >= 3 ? 'sentido próximo' : 'sentido relacionado'} da sua frase`);
  if (shared.length) parts.push(`palavras em comum: ${shared.slice(0, 3).map((w) => '“' + w + '”').join(', ')}`);
  if (!parts.length) parts.push('Relacionado ao tema da frase');
  const s = parts.join('; ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

// Versículos pouco úteis como referência: muito curtos ou listas de nomes/genealogias
function weakVerse(t) {
  const ws = t.split(/\s+/).filter(Boolean);
  if (ws.length < 6) return 1.2;
  const caps = ws.slice(1).filter((w) => /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]/.test(w)).length / Math.max(1, ws.length - 1);
  const names = ws.slice(1).filter((w) => /^[A-ZÁÉÍÓÚ][a-záéíóúâêôãõç]{2,}/.test(w)).length;
  if (caps > 0.4) return 1.5;
  if (/fam[ií]lias? d[oa]s \w+(itas|eus)\b|filhos de [A-Z]\w+[,:;]|\bgerou a [A-Z]/.test(t)) return 1.2; // genealogias
  if (names >= 2 && ws.length <= 16) return 0.9; // genealogias e listas (ex.: “a família dos aroditas”)
  return 0;
}

function pickDiverse(cands, n) {
  const out = []; const seen = new Set();
  for (const c of cands) { const k = c.b + '.' + c.c; if (seen.has(k)) continue; seen.add(k); out.push(c); if (out.length >= n) break; }
  return out;
}

function keywordScores(phrase) {
  buildKeyword();
  const qt = tokens(phrase); const qStems = new Set(qt.map(stem));
  const themes = detectThemes(qStems, norm(phrase));
  const commonStems = new Set([...COMMON].map(stem));
  const tw = new Map(); for (const s of qStems) tw.set(s, commonStems.has(s) ? 0.2 : 1);
  for (const t of themes) for (const s of THEMES[t.ti].stems) if (!tw.has(s)) tw.set(s, 0.35);
  const sc = bm25(tw);
  let max = 0; for (const v of sc.values()) max = Math.max(max, v);
  const norm01 = new Map(); for (const [id, v] of sc) norm01.set(id, max ? v / max : 0);
  themes.forEach((t, rank) => THEMES[t.ti].seedIds.forEach((s, i) => norm01.set(s.id, (norm01.get(s.id) || 0) + (1.3 - rank * 0.3) - i * 0.05)));
  return { scores: norm01, ctx: { qStems, themes } };
}

// ---------- Semântica ----------
let sem = { state: 'idle', extractor: null, vecs: null, dim: 0, err: '' };
export const semState = () => sem.state;
export const semError = () => sem.err;

async function loadIndex() {
  try {
    const r = await fetch(MODEL.indexMeta);
    if (r.ok) {
      const meta = await r.json();
      const bin = await fetch(new URL(meta.file, new URL(MODEL.indexMeta, location.href)));
      if (bin.ok) {
        const buf = await bin.arrayBuffer();
        return { vecs: new Int8Array(buf), dim: meta.dim, count: meta.count, from: 'arquivo' };
      }
    }
  } catch {}
  const dev = await store.get('index:device');
  if (dev && dev.done) return { vecs: new Int8Array(dev.buf), dim: dev.dim, count: dev.count, from: 'aparelho' };
  return null;
}

async function loadModel(onStatus) {
  const lib = await import(/* webpackIgnore: true */ MODEL.lib);
  lib.env.allowLocalModels = false; // modelo vem do Hugging Face na 1ª vez e fica em cache no aparelho
  return lib.pipeline('feature-extraction', MODEL.id, {
    dtype: MODEL.dtype,
    progress_callback: (p) => { if (p.status === 'progress' && onStatus) onStatus(`Baixando modelo local… ${Math.round(p.progress || 0)}%`); },
  });
}

export async function ensureSemantic(onStatus) {
  if (sem.state === 'ready') return true;
  if (sem.state === 'failed') return false;
  const s = await settings();
  if (!s.semantic) { sem.state = 'off'; return false; }
  try {
    sem.state = 'loading';
    onStatus && onStatus('Carregando índice de versículos…');
    const idx = await loadIndex();
    if (!idx) throw new Error('Índice de versículos ainda não foi gerado (veja Ajustes › IA local).');
    if (idx.count !== verseCount()) throw new Error('Índice não corresponde ao texto bíblico carregado.');
    onStatus && onStatus('Carregando modelo local…');
    sem.extractor = await loadModel(onStatus);
    Object.assign(sem, { vecs: idx.vecs, dim: idx.dim, from: idx.from, state: 'ready' });
    return true;
  } catch (e) {
    sem.state = 'failed'; sem.err = e.message || String(e);
    return false;
  }
}
export function resetSemantic() { sem = { state: 'idle', extractor: null, vecs: null, dim: 0, err: '' }; }

async function embed(text, prefix) {
  const out = await sem.extractor(prefix + text, { pooling: 'mean', normalize: true });
  return out.data;
}

// ---------- API principal ----------
export async function suggest(phrase, { n = 5, version = 'BLIVRE', onStatus } = {}) {
  phrase = String(phrase || '').trim();
  if (phrase.length < 3) return { mode: 'none', items: [] };
  const { scores, ctx } = keywordScores(phrase);
  let mode = 'palavras', note = '';
  let cands;
  if (await ensureSemantic(onStatus)) {
    try {
      onStatus && onStatus('Entendendo o sentido da frase…');
      const q = await embed(phrase, MODEL.queryPrefix);
      const { vecs, dim } = sem; const N = vecs.length / dim; const sims = new Float32Array(N);
      for (let i = 0; i < N; i++) { let d = 0; const o = i * dim; for (let j = 0; j < dim; j++) d += q[j] * vecs[o + j]; sims[i] = d / 127; }
      // Híbrido: sentido (normalizado) + temas/palavras-chave, penalizando versículos muito curtos ou listas de nomes
      const order = [...sims.keys()].sort((a, b) => sims[b] - sims[a]);
      const head = order.slice(0, 300);
      let mean = 0; for (let i = 0; i < N; i++) mean += sims[i]; mean /= N;
      let vv = 0; for (let i = 0; i < N; i++) vv += (sims[i] - mean) ** 2;
      const sd = Math.sqrt(vv / N) || 1; // nota de sentido relativa à Bíblia inteira
      const pool = new Set(head.slice(0, 80));
      for (const [id, s] of scores) if (s > 0.3) pool.add(id);
      cands = [...pool].map((id) => {
        const v = kw.refs[id]; const z = (sims[id] - mean) / sd;
        return { ...v, _id: id, sim: sims[id], z, score: 0.5 * Math.max(0, Math.min(z, 6)) + 1.6 * (scores.get(id) || 0) - weakVerse(v.t) };
      });      mode = 'semantica';
    } catch (e) { note = 'Modelo local falhou; usei palavras-chave.'; }
  } else if (sem.state === 'failed') note = 'Modelo local indisponível; usei palavras-chave.';
  if (!cands) cands = [...scores].map(([id, s]) => ({ ...kw.refs[id], _id: id, score: s }));
  cands.sort((a, b) => b.score - a.score);
  const picked = pickDiverse(cands, n);
  const items = [];
  for (const c of picked) {
    const ref = { b: c.b, c: c.c, vs: [c.v] };
    let text = c.t, versao = 'BLIVRE';
    if (version !== 'BLIVRE') { const got = await bible.verses(version, ref).catch(() => null); if (got && got[0]) { text = got[0].t; versao = version; } }
    items.push({ ref, sigla: bible.fmtRef(ref), versao, text, why: explain(c, ctx, mode === 'semantica' ? c.z : null) });
  }
  return { mode, note, items };
}

// ---------- Nuvem (opcional, desligada por padrão) ----------
export async function suggestCloud(phrase, conf) {
  const body = {
    model: conf.model || 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'Você sugere versículos bíblicos. Responda só JSON: {"itens":[{"ref":"Tg 2:19","motivo":"..."}]} com 5 itens, siglas em português (ex.: Jo 3:16).' },
      { role: 'user', content: phrase },
    ],
  };
  const r = await fetch(conf.url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + conf.key }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Serviço respondeu ' + r.status);
  const j = await r.json();
  const txt = j.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  const items = [];
  for (const it of parsed.itens || []) {
    const ref = bible.parseRef(it.ref); if (!ref || !ref.vs.length) continue; // valida contra a Bíblia local
    const v = await bible.verses('BLIVRE', ref); if (!v || !v.length) continue;
    items.push({ ref, sigla: bible.fmtRef(ref), versao: 'BLIVRE', text: v.map((x) => x.t).join(' '), why: String(it.motivo || '').slice(0, 200) });
  }
  return { mode: 'nuvem', items: items.slice(0, 5) };
}

// ---------- Configurações ----------
export async function settings() {
  return { semantic: true, cloud: false, cloudUrl: 'https://api.openai.com/v1/chat/completions', cloudKey: '', cloudModel: '', ...(await store.get('aiSettings')) };
}
export const saveSettings = (s) => store.set('aiSettings', s);

// ---------- Gerar o índice no próprio aparelho (alternativa ao script) ----------
export async function buildDeviceIndex(onProgress, shouldStop = () => false) {
  buildKeyword();
  const extractor = sem.extractor || (sem.extractor = await loadModel((m) => onProgress(m)));
  const dim = 384, N = kw.N;
  const saved = (await store.get('index:device')) || { dim, count: N, upto: 0, buf: new Int8Array(N * dim).buffer, done: false };
  const arr = new Int8Array(saved.buf);
  const B = 16;
  for (let i = saved.upto; i < N; i += B) {
    if (shouldStop()) break;
    const batch = kw.refs.slice(i, i + B).map((v) => MODEL.passagePrefix + v.t);
    const out = await extractor(batch, { pooling: 'mean', normalize: true });
    for (let k = 0; k < batch.length; k++) for (let j = 0; j < dim; j++) arr[(i + k) * dim + j] = Math.max(-127, Math.min(127, Math.round(out.data[k * dim + j] * 127)));
    saved.upto = Math.min(N, i + B);
    if (saved.upto % 512 < B || saved.upto === N) { saved.buf = arr.buffer; await store.set('index:device', saved); onProgress(`Gerando índice no aparelho… ${saved.upto}/${N}`); }
  }
  saved.done = saved.upto >= N; saved.buf = arr.buffer;
  await store.set('index:device', saved);
  if (saved.done) resetSemantic();
  return saved.done;
}

// Diagnóstico (usado nos testes): temas detectados e pontuação de palavras-chave
export function _debugKeyword(phrase) {
  const { scores, ctx } = keywordScores(phrase);
  const top = [...scores].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, s]) => [bible.fmtRef({ b: kw.refs[id].b, c: kw.refs[id].c, vs: [kw.refs[id].v] }), +s.toFixed(2)]);
  return { themes: ctx.themes.map((t) => [THEMES[t.ti].nome, t.w]), top };
}
