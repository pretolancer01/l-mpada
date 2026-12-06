// "Sugerir versículo" — IA local-first (cliente).
// O trabalho pesado (temas, palavras-chave, índice semântico e modelo) roda em js/engine.js, num processo paralelo.
// 1) Semântica: embeddings no aparelho (Transformers.js) + índice de versículos pré-calculado.
// 2) Reserva: palavras-chave (BM25) + temas pastorais, sempre disponível e offline.
// 3) Nuvem: só se o usuário ligar nas configurações; envia apenas a frase digitada, nunca o esboço.
import * as bible from './bible.js';
import * as store from './store.js';
import * as engine from './engine-client.js';

export const MODEL = { id: 'Xenova/multilingual-e5-small', indexMeta: 'data/index/blivre.e5-small.json' };

export async function suggest(phrase, { n = 5, version = 'BLIVRE', onStatus } = {}) {
  const { semantic } = await settings();
  const out = await engine.call('suggest', { phrase, n, semantic }, onStatus);
  for (const it of out.items) {
    it.versao = 'BLIVRE';
    if (version !== 'BLIVRE') { const got = await bible.verses(version, it.ref).catch(() => null); if (got && got[0]) { it.text = got[0].t; it.versao = version; } }
  }
  return out;
}

export const warmup = () => engine.call('warmup').catch(() => {});
export async function testModel(onStatus) { const { semantic } = await settings(); return engine.call('testModel', { semantic }, onStatus); }
export const resetSemantic = () => engine.call('resetSemantic');
export const buildDeviceIndex = (onProgress) => engine.call('buildIndex', {}, onProgress);
export const stopBuild = () => engine.call('stopBuild');
export const _debugKeyword = (phrase) => engine.call('debugKeyword', { phrase });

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
  const top = items.slice(0, 5);
  try { const ex = await engine.call('enrich', { refs: top.map((i) => i.ref), phrase }); top.forEach((it, k) => { it.extra = ex[k]; }); } catch {}
  return { mode: 'nuvem', items: top };
}

// ---------- Configurações ----------
export async function settings() {
  return { semantic: true, cloud: false, cloudUrl: 'https://api.openai.com/v1/chat/completions', cloudKey: '', cloudModel: '', ...(await store.get('aiSettings')) };
}
export const saveSettings = (s) => store.set('aiSettings', s);
