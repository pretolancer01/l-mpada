// Estado compartilhado e janelas usadas por várias telas.
import * as store from './store.js';
import * as bible from './bible.js';
import * as outline from './outline.js';
import { $, esc, openSheet, toast, hhmm, historySettled, copyText } from './util.js';

export const S = { settings: null, cats: [], favorites: [], history: [] };

export async function loadState() {
  S.settings = { theme: 'auto', version: 'BLIVRE', bibleFont: 19, pulpitFont: 28, pulpitTheme: 'dark', pos: { b: 42, c: 1 }, ...(await store.get('settings')) };
  S.cats = await outline.categories();
  S.favorites = (await store.get('favorites')) || [];
  S.history = (await store.get('history')) || [];
  S.vnotes = (await store.get('vnotes')) || {};
  applyTheme();
}
export const saveSettings = () => store.set('settings', S.settings);
export function applyTheme() {
  const t = S.settings.theme, root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.dataset.theme = t;
  // Acessibilidade: tamanho do texto da interface e alto contraste
  root.style.setProperty('--z', String(S.settings.uiScale || 1));
  root.toggleAttribute('data-contrast', !!S.settings.highContrast);
}
export const go = (hash) => historySettled().then(() => { if (location.hash === '#' + hash) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash; });

// ---------- "Salvo agora" ----------
let savedAt = null, tick = null;
export function saveStatus(state) {
  const el = $('#savestate'); if (!el) return;
  if (!document.querySelector('.editor')) return clearSaveStatus();
  if (state === 'saving') { el.textContent = 'Salvando…'; el.className = 'save ing'; return; }
  if (state === 'error') { el.textContent = 'Erro ao salvar'; el.className = 'save err'; return; }
  savedAt = new Date(); el.className = 'save ok'; el.textContent = 'Salvo agora';
  clearInterval(tick);
  tick = setInterval(() => { if (Date.now() - savedAt > 45000) { el.textContent = 'Salvo às ' + hhmm(savedAt); clearInterval(tick); } }, 5000);
}
export function clearSaveStatus() { const el = $('#savestate'); if (el) { el.textContent = ''; el.className = 'save'; } clearInterval(tick); }

// ---------- Anotações na Bíblia: grifo colorido e nota por versículo (valem em qualquer versão) ----------
export const VCOLORS = ['#ffe066', '#8ce99a', '#74c0fc', '#faa2c1', '#d0bfff'];
export const vnote = (b, c, v) => S.vnotes[`${b}.${c}.${v}`];
export async function setVNote(b, c, v, patch) {
  const k = `${b}.${c}.${v}`; const cur = { cor: '', nota: '', ...S.vnotes[k], ...patch, at: new Date().toISOString() };
  if (!cur.cor && !cur.nota.trim()) delete S.vnotes[k]; else S.vnotes[k] = cur;
  await store.set('vnotes', S.vnotes);
}

// ---------- Favoritos e histórico ----------
export const favKey = (b, c, v, ver) => `${b}.${c}.${v}.${ver}`;
export const isFav = (b, c, v, ver) => S.favorites.some((f) => favKey(f.ref.b, f.ref.c, f.ref.vs[0], f.versao) === favKey(b, c, v, ver));
export async function toggleFav(b, c, v, ver) {
  const k = favKey(b, c, v, ver);
  const i = S.favorites.findIndex((f) => favKey(f.ref.b, f.ref.c, f.ref.vs[0], f.versao) === k);
  if (i >= 0) S.favorites.splice(i, 1);
  else S.favorites.unshift({ ref: { b, c, vs: [v] }, versao: ver, sigla: bible.fmtRef({ b, c, vs: [v] }), at: new Date().toISOString() });
  await store.set('favorites', S.favorites);
  return i < 0;
}
export async function pushHistory(b, c, versao) {
  S.history = [{ b, c, versao, at: new Date().toISOString() }, ...S.history.filter((h) => !(h.b === b && h.c === c))].slice(0, 60);
  await store.set('history', S.history);
}

// ---------- Popup de versículo (esboço visível ao fundo) ----------
export async function showVerse(ref, versao, sigla) {
  versao = versao || S.settings.version;
  const avail = await bible.available();
  const body = document.createElement('div');
  body.className = 'versepop';
  const render = async (ver) => {
    let vs = await bible.verses(ver, ref).catch(() => null);
    let note = '';
    if (!vs) { note = `<p class="muted small">${esc(ver)} não está instalada neste aparelho. Mostrando a Bíblia Livre.</p>`; vs = await bible.verses('BLIVRE', ref); ver = 'BLIVRE'; }
    body.innerHTML = `<p class="vp-ref">${esc(sigla || bible.fmtRef(ref))} <span class="tag">${esc(ver)}</span></p>
      <div class="vp-text">${(vs || []).map((v) => `${vs.length > 1 ? `<sup>${v.n}</sup>` : ''}${esc(v.t)}`).join(' ')}</div>${note}
      ${(vs || []).map((v) => { const n = vnote(ref.b, ref.c, v.n); return n?.nota ? `<p class="mynote"><b>Minha nota${vs.length > 1 ? ' (v. ' + v.n + ')' : ''}:</b> ${esc(n.nota)}</p>` : ''; }).join('')}
      <div class="row wrap"><label class="sel">Versão <select class="inp">${avail.map((id) => `<option ${id === ver ? 'selected' : ''}>${id}</option>`).join('')}</select></label>
      <button class="btn primary grow" data-open>Abrir na Bíblia</button></div>
      <div class="row wrap study"><button class="btn sm" data-xref>Referências cruzadas</button><button class="btn sm" data-orig>Grego / hebraico</button><button class="btn sm" data-intro>Sobre o livro</button></div>`;
    $('select', body).onchange = (e) => render(e.target.value);
    $('[data-open]', body).onclick = () => { s.close(); S.settings.pos = { b: ref.b, c: ref.c, hl: ref.vs[0] || 0 }; S.settings.version = ver; saveSettings(); go('biblia'); };
    $('[data-xref]', body).onclick = () => showXrefs(ref, ver);
    $('[data-orig]', body).onclick = () => showOriginal(ref);
    $('[data-intro]', body).onclick = () => showIntro(ref.b);
  };
  const s = openSheet({ title: sigla || bible.fmtRef(ref), body, cls: 'pop' });
  await render(versao);
  return s;
}

// ---------- Popup do destaque ----------
export function showHighlight(o, h, { editable = false, onEdit, onRemove } = {}) {
  const cat = S.cats.find((c) => c.id === h.categoria);
  const rel = String(h.versiculosRelacionados || '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
  const body = `<div class="hlpop">
    <p><span class="chip" style="--c:${esc(h.cor)}">${esc(cat?.nome || 'Destaque')}</span>${h.falarSeDerTempo ? ' <span class="chip ghost">só se der tempo</span>' : ''}</p>
    <p class="hl-trecho">“${esc(h.trecho)}”</p>
    ${h.anotacao ? `<div class="hl-note">${esc(h.anotacao).replace(/\n/g, '<br>')}</div>` : '<p class="muted">Sem anotação ainda.</p>'}
    ${rel.length ? `<p class="small muted">Versículos relacionados</p><div class="row wrap">${rel.map((r) => `<button class="ref big" data-rel="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
    ${editable ? '<div class="row end"><button class="btn ghost danger-t" data-rm>Remover destaque</button><button class="btn primary" data-ed>Editar</button></div>' : ''}</div>`;
  const s = openSheet({ title: h.titulo || h.trecho, body, cls: 'pop' });
  s.el.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rel]');
    if (r) { const ref = bible.parseRef(r.dataset.rel); if (ref) showVerse(ref, o.versao, r.dataset.rel); else toast('Referência não reconhecida'); }
    if (e.target.closest('[data-ed]')) { s.close(); onEdit && onEdit(); }
    if (e.target.closest('[data-rm]')) { s.close(); onRemove && onRemove(); }
  });
  return s;
}

// Liga cliques em destaques e referências dentro de um container
export function bindPopups(container, getOutline, opts = {}) {
  container.addEventListener('click', (e) => {
    const ref = e.target.closest('.ref[data-ref], .ref[data-base]');
    const mk = e.target.closest('mark[data-h]');
    const o = getOutline();
    if (ref) {
      e.preventDefault();
      if (ref.dataset.base !== undefined) { const r = bible.parseRef(o.textoBase); if (r) showVerse(r, o.versao, o.textoBase); return; }
      const r = o.referencias.find((x) => x.id === ref.dataset.ref);
      if (r) showVerse({ b: r.livro, c: r.capitulo, vs: r.versiculos }, r.versao, r.sigla);
      else { const p = bible.parseRef(ref.textContent); if (p) showVerse(p, o.versao, ref.textContent); }
      return;
    }
    if (mk) {
      const sel = getSelection();
      if (opts.editable && sel && !sel.isCollapsed) return; // usuário está selecionando texto
      const h = o.destaques.find((x) => x.id === mk.dataset.h);
      if (h) showHighlight(o, h, { editable: opts.editable, onEdit: () => opts.onEdit?.(h, mk), onRemove: () => opts.onRemove?.(h, mk) });
      else if (opts.onOrphan) opts.onOrphan(mk);
    }
  });
}

// Pinta os destaques com as cores salvas
export function paintMarks(container, o) {
  for (const m of container.querySelectorAll('mark[data-h]')) {
    const h = o.destaques.find((x) => x.id === m.dataset.h);
    m.style.setProperty('--hc', h ? h.cor : '#ddd');
    m.classList.toggle('opt', !!h?.falarSeDerTempo);
  }
}

// ---------- Inserir versículo num esboço (a partir da Bíblia) ----------
export async function insertIntoOutline(ref, versao) {
  const list = (await outline.list()).filter((o) => !o.arquivado).slice(0, 25);
  const sigla = bible.fmtRef(ref);
  const body = document.createElement('div');
  const step1 = () => {
    body.innerHTML = `<p class="muted">Inserir <b>${esc(sigla)}</b> em qual esboço?</p>
      <button class="item" data-new><b>+ Novo esboço de estudo</b></button>
      ${list.map((o) => `<button class="item" data-o="${o.id}"><b>${esc(o.titulo || 'Sem título')}</b><small>${o.tipo === 'pulpito' ? 'Púlpito' : 'Estudo'} · ${esc(o.data || '')}</small></button>`).join('') || '<p class="muted">Nenhum esboço ainda.</p>'}`;
  };
  const step2 = (o) => {
    const rows = [...outline.eachTopic(o.topicos)];
    body.innerHTML = `<p class="muted">Em qual tópico de <b>${esc(o.titulo || 'Sem título')}</b>?</p>
      ${rows.map(({ t, depth }, i) => `<button class="item" data-t="${t.id}" style="padding-left:${12 + depth * 18}px">${i + 1}. ${esc(outline.plain(t.texto).slice(0, 70) || '(tópico vazio)')}</button>`).join('')}
      <button class="item" data-t="__new"><b>+ Novo tópico no final</b></button>`;
    body.onclick = async (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      const r = outline.addReference(o, ref, sigla, versao);
      let t = b.dataset.t === '__new' ? null : outline.findTopic(o, b.dataset.t)?.t;
      if (!t) { t = outline.newTopic(); o.topicos.push(t); }
      t.texto = (t.texto ? t.texto.replace(/(<br>)+$/, '') + ' ' : '') + outline.refChip(r) + '&nbsp;';
      await outline.save(o);
      s.close(); toast(`${sigla} inserido em “${o.titulo || 'Sem título'}”`);
    };
  };
  step1();
  const s = openSheet({ title: 'Inserir no esboço', body });
  body.onclick = async (e) => {
    const nb = e.target.closest('[data-new]');
    if (nb) { const o = outline.create('estudo'); await outline.save(o); step2(o); return; }
    const b = e.target.closest('[data-o]'); if (!b) return;
    step2(await outline.load(b.dataset.o));
  };
}

// ---------- Estudo: referências cruzadas e texto original ----------
const dataCache = new Map();
function bookData(kind, b) {
  const url = `data/${kind}/${String(b + 1).padStart(2, '0')}.json`;
  if (!dataCache.has(url)) { const j = fetch(url).then((r) => { if (!r.ok) throw new Error('Dados indisponíveis'); return r.json(); }); j.catch(() => dataCache.delete(url)); dataCache.set(url, j); }
  return dataCache.get(url);
}

// Referências cruzadas do Treasury of Scripture Knowledge (CrossReferences.org, CC BY 4.0)
export async function showXrefs(ref, versao = S.settings.version) {
  const v = ref.vs[0] || 1;
  const body = document.createElement('div');
  body.innerHTML = '<p class="muted">Carregando…</p>';
  const s = openSheet({ title: `Referências de ${bible.fmtRef({ b: ref.b, c: ref.c, vs: [v] })}`, body, wide: true });
  let list = [];
  try { list = String((await bookData('xref', ref.b))[`${ref.c}:${v}`] || '').split(';').filter(Boolean); }
  catch { body.innerHTML = '<p class="muted">Não foi possível carregar (sem internet na primeira vez?).</p>'; return s; }
  if (!list.length) { body.innerHTML = '<p class="muted">Nenhuma referência cruzada para este versículo.</p>'; return s; }
  const show = Math.min(list.length, 40);
  body.innerHTML = `<p class="small muted">${list.length} referência(s) · Treasury of Scripture Knowledge</p><div class="xlist"></div>
    ${list.length > show ? `<p class="small muted">Mostrando ${show}.</p>` : ''}<p class="credit">Fonte: Treasury of Scripture Knowledge via CrossReferences.org (CC BY 4.0).</p>`;
  const box = $('.xlist', body);
  for (const sig of list.slice(0, show)) {
    const r = bible.parseRef(sig); if (!r) continue;
    const row = document.createElement('button'); row.className = 'item'; row.dataset.sig = sig;
    row.innerHTML = `<b>${esc(sig)}</b><span class="muted">…</span>`;
    box.append(row);
    bible.verses(versao, { ...r, vs: r.vs.slice(0, 3) }).catch(() => null).then(async (vs) => {
      if (!vs) vs = await bible.verses('BLIVRE', { ...r, vs: r.vs.slice(0, 3) });
      row.querySelector('span').textContent = (vs || []).map((x) => x.t).join(' ').slice(0, 180);
    });
  }
  box.onclick = (e) => { const it = e.target.closest('[data-sig]'); if (it) { const r = bible.parseRef(it.dataset.sig); if (r) showVerse(r, versao, it.dataset.sig); } };
  return s;
}

// Texto original palavra por palavra (STEPBible, CC BY 4.0)
export async function showOriginal(ref) {
  const nums = (ref.vs.length ? ref.vs : [1]).slice(0, 4);
  const heb = ref.b < 39;
  const body = document.createElement('div'); body.innerHTML = '<p class="muted">Carregando…</p>';
  const s = openSheet({ title: `${heb ? 'Hebraico' : 'Grego'} · ${bible.fmtRef({ b: ref.b, c: ref.c, vs: nums })}`, body, wide: true });
  let d;
  try { d = await bookData('original', ref.b); } catch { body.innerHTML = '<p class="muted">Não foi possível carregar (sem internet na primeira vez?).</p>'; return s; }
  body.innerHTML = nums.map((n) => {
    const ws = d[`${ref.c}:${n}`] || [];
    return `${nums.length > 1 ? `<p class="small muted">Versículo ${n}</p>` : ''}<div class="orig ${heb ? 'heb' : 'grk'}">${ws.map((w) => `<button class="ow" data-s="${esc(w[2])}"><span class="o" lang="${heb ? 'he' : 'grc'}">${esc(w[0])}</span><span class="tr">${esc(w[1])}</span><span class="gl">${esc(w[3])}</span><span class="sn">${esc(w[2].replace(/^([GH])0*/, '$1'))}</span></button>`).join('') || '<p class="muted">Sem dados para este versículo.</p>'}</div>`;
  }).join('') + '<p class="small muted">Toque numa palavra para ver o verbete. Sentidos em inglês (fonte livre).</p><p class="credit">Dados: STEPBible.org (Tyndale House, CC BY 4.0) — TAHOT, TAGNT, TBESH, TBESG.</p>';
  body.onclick = (e) => { const w = e.target.closest('[data-s]'); if (w) showLexicon(w.dataset.s); };
  return s;
}

export async function showLexicon(strong) {
  const base = strong.slice(0, 5); const chunk = strong[0] + String(Math.floor(+base.slice(1) / 100)).padStart(2, '0');
  const url = `data/original/lex/${chunk}.json`;
  if (!dataCache.has(url)) { const j = fetch(url).then((r) => r.json()); j.catch(() => dataCache.delete(url)); dataCache.set(url, j); }
  let e;
  try { const lex = await dataCache.get(url); e = lex[strong] || lex[base] || lex[base + 'G'] || Object.entries(lex).find(([k]) => k.startsWith(base))?.[1]; } catch {}
  const label = strong.replace(/^([GH])0*/, '$1');
  if (!e) return openSheet({ title: label, body: '<p class="muted">Verbete não encontrado.</p>' });
  const [lemma, tr, gloss, def, n] = e;
  const txt = `${lemma} (${tr}) — ${label}: ${gloss}`;
  const s = openSheet({ title: `${lemma} · ${label}`, cls: 'pop', body: `
    <p class="lex-head"><span class="o" lang="${strong[0] === 'H' ? 'he' : 'grc'}">${esc(lemma)}</span> <i>${esc(tr)}</i></p>
    <p><b>${esc(gloss)}</b>${n ? ` · ocorre ${n} vez${n > 1 ? 'es' : ''} na Bíblia` : ''}</p>
    ${def ? `<details><summary class="small">Definição completa (inglês)</summary><p class="small">${esc(def)}</p></details>` : ''}
    <div class="row end"><button class="btn" data-conc>Ver todas as passagens</button><button class="btn" data-cp>Copiar para a anotação</button></div>
    <p class="credit">STEPBible.org (CC BY 4.0)</p>` });
  s.el.querySelector('[data-cp]').onclick = () => copyText(txt);
  s.el.querySelector('[data-conc]').onclick = () => showConcordance(strong, `${lemma} (${tr})`);
  return s;
}

// Concordância: todos os versículos onde a palavra original aparece
export async function showConcordance(strong, label) {
  const chunk = strong[0] + String(Math.floor(+strong.slice(1, 5) / 100)).padStart(2, '0');
  const url = `data/original/conc/${chunk}.json`;
  if (!dataCache.has(url)) { const j = fetch(url).then((r) => r.json()); j.catch(() => dataCache.delete(url)); dataCache.set(url, j); }
  const body = document.createElement('div'); body.innerHTML = '<p class="muted">Carregando…</p>';
  const s = openSheet({ title: `${label} · ${strong.replace(/^([GH])0*/, '$1')}`, body, wide: true });
  let refs = [];
  try { refs = String((await dataCache.get(url))[strong] || '').split(',').filter(Boolean).map((x) => x.split('.').map(Number)); }
  catch { body.innerHTML = '<p class="muted">Não foi possível carregar (sem internet na primeira vez?).</p>'; return s; }
  body.innerHTML = `<p class="small muted">${refs.length} passagem(ns)</p><div class="xlist"></div><div class="row end"><button class="btn ghost" data-more hidden>Mostrar mais</button></div>`;
  const box = $('.xlist', body), more = $('[data-more]', body); let shown = 0;
  const page = () => {
    for (const [b, c, v] of refs.slice(shown, shown + 40)) {
      const r = { b, c, vs: [v] }; const sig = bible.fmtRef(r);
      const row = document.createElement('button'); row.className = 'item'; row.dataset.sig = sig;
      row.innerHTML = `<b>${esc(sig)}</b><span class="muted">…</span>`; box.append(row);
      bible.verses(S.settings.version, r).catch(() => null).then(async (vs) => { if (!vs) vs = await bible.verses('BLIVRE', r); row.querySelector('span').textContent = vs?.[0]?.t || ''; });
    }
    shown = Math.min(refs.length, shown + 40); more.hidden = shown >= refs.length;
  };
  page(); more.onclick = page;
  box.onclick = (e) => { const it = e.target.closest('[data-sig]'); if (it) showVerse(bible.parseRef(it.dataset.sig), S.settings.version, it.dataset.sig); };
  return s;
}

// Introdução do livro: autor, data, destinatários, tema, versículo-chave
let introJob = null;
export async function showIntro(b) {
  if (!introJob) { introJob = fetch('data/intro.json').then((r) => r.json()); introJob.catch(() => { introJob = null; }); }
  let it; try { it = (await introJob)[b]; } catch { return toast('Não foi possível carregar (sem internet na primeira vez?)'); }
  const s = openSheet({ title: bible.BOOKS[b].name, cls: 'pop', body: `<div class="intro">
    <p class="lead">${esc(it.resumo)}</p>
    <dl><dt>Autor</dt><dd>${esc(it.autor)}</dd><dt>Data</dt><dd>${esc(it.data)}</dd><dt>Para quem</dt><dd>${esc(it.para)}</dd><dt>Tema</dt><dd>${esc(it.tema)}</dd>
    <dt>Versículo-chave</dt><dd><button class="ref big" data-k>${esc(it.chave)}</button></dd></dl>
    <p class="credit">Datas aproximadas; autoria segundo a tradição quando o livro não a declara.</p></div>` });
  s.el.querySelector('[data-k]').onclick = () => showVerse(bible.parseRef(it.chave), S.settings.version, it.chave);
  return s;
}
