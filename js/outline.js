// Modelo de esboço, destaques, referências e conversão estudo -> púlpito.
import * as store from './store.js';
import { uid, todayISO } from './util.js';

/* Esboço(id, tipo: estudo|pulpito, estudoOrigemId, titulo, textoBase, data, igreja, tema, serie, topicos[])
   Tópico(id, texto, ordem, subtopicos[])
   Referência(id, esbocoId, sigla, livro, capitulo, versiculos, versao)
   Destaque(id, esbocoId, trecho, cor, categoria, titulo, anotacao, versiculosRelacionados, falarSeDerTempo) */

export const DEFAULT_CATEGORIES = [
  { id: 'kw', nome: 'Palavra-chave', cor: '#ffe066' },
  { id: 'vs', nome: 'Versículo', cor: '#8ce99a' },
  { id: 'il', nome: 'Ilustração', cor: '#74c0fc' },
  { id: 'ap', nome: 'Apelo / aplicação', cor: '#faa2c1' },
  { id: 'ex', nome: 'Explicação / original', cor: '#d0bfff' },
];
export async function categories() { return (await store.get('categories')) || DEFAULT_CATEGORIES; }
export const saveCategories = (c) => store.set('categories', c);

export function newTopic(texto = '') { return { id: uid('t'), texto, ordem: 0, subtopicos: [] }; }

export function create(tipo = 'estudo', extra = {}) {
  const now = new Date().toISOString();
  return { id: uid('e'), tipo, estudoOrigemId: null, titulo: '', textoBase: '', versao: 'BLIVRE', data: todayISO(), igreja: '', tema: '', serie: '',
    notas: '', topicos: [newTopic()], referencias: [], destaques: [], arquivado: false, criadoEm: now, atualizadoEm: now, ...extra };
}

export const save = (o) => { o.atualizadoEm = new Date().toISOString(); renumber(o.topicos); return store.set('outline:' + o.id, o); };
export const load = (id) => store.get('outline:' + id);
// Lixeira: excluir só marca; some de vez depois de 30 dias (ou ao esvaziar)
export async function remove(id) { const o = await load(id); if (!o) return; o.excluidoEm = new Date().toISOString(); await store.set('outline:' + id, o); }
export async function restore(id) { const o = await load(id); if (!o) return; delete o.excluidoEm; await store.set('outline:' + id, o); }
export const destroy = (id) => store.del('outline:' + id);
const byDate = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '');
async function all() { return (await store.getAll('outline:')).filter(Boolean); }
export async function list() { return (await all()).filter((o) => !o.excluidoEm).sort(byDate); }
export async function trash() { return (await all()).filter((o) => o.excluidoEm).sort((a, b) => b.excluidoEm.localeCompare(a.excluidoEm)); }
export async function purgeTrash(days = 30) {
  const lim = Date.now() - days * 864e5;
  for (const o of await trash()) if (Date.parse(o.excluidoEm) < lim) await destroy(o.id);
}

function renumber(ts) { ts.forEach((t, i) => { t.ordem = i; renumber(t.subtopicos || []); }); }

export function* eachTopic(ts, depth = 0, parent = null) {
  for (const t of ts) { yield { t, depth, parent }; yield* eachTopic(t.subtopicos || [], depth + 1, t); }
}
export function findTopic(o, id) { for (const x of eachTopic(o.topicos)) if (x.t.id === id) return x; return null; }
export function siblingsOf(o, id) { const x = findTopic(o, id); return x ? (x.parent ? x.parent.subtopicos : o.topicos) : null; }

// ---------- HTML seguro do texto dos tópicos ----------
const ALLOWED = new Set(['B', 'STRONG', 'I', 'EM', 'BR', 'DIV', 'P', 'MARK', 'SPAN']);
export function sanitize(html) {
  const t = document.createElement('template');
  t.innerHTML = html || '';
  const clean = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) continue;
      if (n.nodeType !== 1 || !ALLOWED.has(n.nodeName) || (n.nodeName === 'SPAN' && !n.dataset.ref)) {
        if (n.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(n.nodeName)) { clean(n); n.replaceWith(...n.childNodes); } else n.remove();
        continue;
      }
      const keep = n.nodeName === 'MARK' ? { 'data-h': n.dataset.h } : n.nodeName === 'SPAN' ? { 'data-ref': n.dataset.ref } : {};
      for (const a of [...n.attributes]) n.removeAttribute(a.name);
      for (const [k, v] of Object.entries(keep)) if (v) n.setAttribute(k, v);
      if (n.nodeName === 'SPAN') { n.className = 'ref'; n.setAttribute('contenteditable', 'false'); n.textContent = n.textContent; }
      else clean(n);
    }
  };
  clean(t.content);
  return t.innerHTML;
}
export const plain = (html) => { const d = document.createElement('div'); d.innerHTML = (html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };

// ---------- Destaques e referências ----------
export function addHighlight(o, data) {
  const h = { id: uid('h'), esbocoId: o.id, trecho: '', cor: '#ffe066', categoria: 'kw', titulo: '', anotacao: '', versiculosRelacionados: '', falarSeDerTempo: false, ...data };
  o.destaques.push(h); return h;
}
export function addReference(o, ref, sigla, versao) {
  const r = { id: uid('r'), esbocoId: o.id, sigla, livro: ref.b, capitulo: ref.c, versiculos: ref.vs.slice(), versao: versao || o.versao };
  o.referencias.push(r); return r;
}
export const refChip = (r) => `<span class="ref" data-ref="${r.id}" contenteditable="false">${r.sigla}</span>`;

// ---------- Duplicar e converter ----------
function cloneWithNewIds(o, extra) {
  const c = structuredClone(o);
  const map = {};
  c.id = uid('e');
  c.destaques = c.destaques.map((h) => { const n = uid('h'); map['h:' + h.id] = n; return { ...h, id: n, esbocoId: c.id }; });
  c.referencias = c.referencias.map((r) => { const n = uid('r'); map['r:' + r.id] = n; return { ...r, id: n, esbocoId: c.id }; });
  const swap = (html) => (html || '').replace(/data-h="([^"]+)"/g, (m, id) => `data-h="${map['h:' + id] || id}"`).replace(/data-ref="([^"]+)"/g, (m, id) => `data-ref="${map['r:' + id] || id}"`);
  for (const { t } of eachTopic(c.topicos)) { t.id = uid('t'); t.texto = swap(t.texto); }
  c.notas = swap(c.notas);
  const now = new Date().toISOString();
  Object.assign(c, { criadoEm: now, atualizadoEm: now, arquivado: false }, extra);
  return c;
}
export const duplicate = (o) => cloneWithNewIds(o, { titulo: (o.titulo || 'Sem título') + ' (cópia)' });

// Cria uma cópia de púlpito vinculada; o estudo original não é alterado.
export function toPulpit(study, mode = 'resumo') {
  const p = cloneWithNewIds(study, { tipo: 'pulpito', estudoOrigemId: study.id, titulo: study.titulo || 'Sem título', notas: '' });
  if (mode === 'resumo') for (const { t } of eachTopic(p.topicos)) t.texto = summarize(t.texto);
  return p;
}

// Resumo: primeira frase (até ~14 palavras) + destaques e referências restantes como palavras-chave
export function summarize(html, maxWords = 14) {
  const t = document.createElement('template'); t.innerHTML = html || '';
  const out = document.createElement('div'); const extras = [];
  let cut = false, words = 0;
  const walk = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        if (cut) continue;
        const s = n.textContent; const m = s.match(/^[\s\S]*?[.!?;](?=\s|$)/); // ':' não encerra a frase (ex.: "Abraão: obedeceu…")
        let take = m ? m[0] : s;
        const ws = take.split(/\s+/).filter(Boolean);
        if (words + ws.length > maxWords) { take = ws.slice(0, Math.max(1, maxWords - words)).join(' ') + '…'; cut = true; }
        else if (m) cut = true;
        words += ws.length;
        out.append(take);
      } else if (n.nodeType === 1 && (n.nodeName === 'MARK' || n.classList.contains('ref'))) {
        if (cut) extras.push(n.cloneNode(true)); else { out.append(n.cloneNode(true)); words += n.textContent.split(/\s+/).length; }
      } else if (n.nodeName === 'BR') { if (!cut) out.append(' '); }
      else if (n.nodeType === 1) { if (!cut && out.textContent && !/\s$/.test(out.textContent)) out.append(' '); walk(n); }
    }
  };
  walk(t.content);
  for (const e of extras) { out.append(' · '); out.append(e); }
  return out.innerHTML.replace(/^\s+|\s+$/g, '');
}

// Destaques e referências realmente presentes no texto (na ordem em que aparecem)
export function presentIds(o) {
  const html = [o.notas, ...[...eachTopic(o.topicos)].map((x) => x.t.texto)].join(' ');
  const hs = [...html.matchAll(/data-h="([^"]+)"/g)].map((m) => m[1]);
  const rs = [...html.matchAll(/data-ref="([^"]+)"/g)].map((m) => m[1]);
  return { hs: [...new Set(hs)], rs: [...new Set(rs)] };
}

// ---------- Modelos de esboço ----------
// Cada tópico: [dica, [sub-dicas]]. A dica aparece como texto-guia no tópico vazio.
export const TEMPLATES = [
  { id: 'expositivo', nome: 'Expositivo', desc: 'segue o texto: o que diz, o que significa, como aplicar',
    t: [['Introdução: contexto do texto (autor, destinatários, situação)', []], ['O que o texto diz', ['Observação', 'Palavras-chave']], ['O que o texto significa', ['Explicação', 'Princípio']], ['Como aplicar hoje', ['Aplicação pessoal', 'Aplicação para a igreja']], ['Conclusão e apelo', []]] },
  { id: 'tematico', nome: 'Temático (3 pontos)', desc: 'um tema, três pontos com versículo, ilustração e aplicação',
    t: [['Introdução: apresente o tema', []], ['Primeiro ponto', ['Versículo', 'Ilustração', 'Aplicação']], ['Segundo ponto', ['Versículo', 'Ilustração', 'Aplicação']], ['Terceiro ponto', ['Versículo', 'Ilustração', 'Aplicação']], ['Conclusão e apelo', []]] },
  { id: 'narrativo', nome: 'Narrativo', desc: 'conta a história: cenário, conflito, virada, desfecho',
    t: [['Cenário: onde e quando', []], ['Conflito: o problema', []], ['Virada: o que Deus faz', []], ['Desfecho', []], ['Lição para hoje', ['Aplicação']]] },
  { id: 'ida', nome: 'Introdução · Desenvolvimento · Apelo', desc: 'estrutura clássica e direta',
    t: [['Introdução: um gancho que prende a atenção', []], ['Desenvolvimento', ['Primeiro argumento', 'Segundo argumento', 'Terceiro argumento']], ['Apelo', []]] },
];

export function applyTemplate(o, tpl) {
  if (tpl.t) o.topicos = tpl.t.map(([dica, subs]) => ({ ...newTopic(), dica, subtopicos: subs.map((d) => ({ ...newTopic(), dica: d })) }));
  else o.topicos = structuredClone(tpl.topicos).map(function fix(t) { return { ...newTopic(t.texto || ''), dica: t.dica || '', subtopicos: (t.subtopicos || []).map(fix) }; });
  return o;
}

// Modelo a partir de um esboço: mantém a estrutura e os títulos, sem anotações nem destaques pessoais
export function toTemplate(o, nome) {
  const strip = (t) => ({ texto: '', dica: plain(t.texto).replace(/\s*·.*$/, '').slice(0, 120), subtopicos: (t.subtopicos || []).map(strip) });
  return { app: 'lampada', tipo: 'modelo', v: 1, id: uid('m'), nome: nome || o.titulo || 'Meu modelo', criadoEm: new Date().toISOString(), topicos: o.topicos.map(strip) };
}
export async function userTemplates() { return (await store.get('templates')) || []; }
export async function saveUserTemplate(t) { const all = await userTemplates(); all.unshift(t); await store.set('templates', all.slice(0, 50)); }
export async function deleteUserTemplate(id) { await store.set('templates', (await userTemplates()).filter((t) => t.id !== id)); }
