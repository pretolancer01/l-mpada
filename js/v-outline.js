import { isNative, nativeShareText, keepAwake } from './native.js';
// Esboços: lista, editor (estudo e púlpito), sugestão de versículo e Modo Púlpito.
import * as outline from './outline.js';
import * as bible from './bible.js';
import * as sug from './suggest.js';
import * as pdf from './pdf.js';
import { S, go, saveStatus, clearSaveStatus, bindPopups, paintMarks, showVerse, saveSettings, vnote } from './ui.js';
import { $, $$, esc, debounce, openSheet, ask, promptText, toast, fmtDate, norm, copyText, shareFile, slug } from './util.js';

// =====================================================================
// Lista
// =====================================================================
let filter = { q: '', f: 'todos', livro: '', igreja: '', etiqueta: '', de: '', ate: '' };
const SEGS = [['todos', 'Todos'], ['estudo', 'Estudo'], ['pulpito', 'Púlpito'], ['agenda', 'Agenda'], ['ilustr', 'Ilustrações'], ['arq', 'Arquivados'], ['lixeira', 'Lixeira']];
const card = (o, extra = '') => `<li class="ocard" data-id="${o.id}">
    <button class="ocard-main" data-open>
      <span class="badge ${o.tipo}">${o.tipo === 'pulpito' ? 'Púlpito' : 'Estudo'}</span>
      <b>${esc(o.titulo || 'Sem título')}</b>
      <small>${[fmtDate(o.data), o.igreja, o.serie && 'Série: ' + o.serie, o.tema && 'Tema: ' + o.tema].filter(Boolean).map(esc).join(' · ')}</small>
      ${(o.textoBase ? `<span class="ref">${esc(o.textoBase)}</span>` : '') + (o.etiquetas || []).map((t) => ` <span class="tag">${esc(t)}</span>`).join('')}
    </button>${extra || '<button class="icon" data-more aria-label="Mais ações">⋯</button>'}</li>`;

export async function list(view) {
  const all = await outline.list();
  const activeFilters = () => ['livro', 'igreja', 'etiqueta', 'de', 'ate'].filter((k) => filter[k]);
  const matches = (o) => {
    const q = norm(filter.q);
    if (q && !norm([o.titulo, o.tema, o.igreja, o.serie, o.textoBase, ...(o.etiquetas || []), ...[...outline.eachTopic(o.topicos)].map((x) => outline.plain(x.t.texto))].join(' ')).includes(q)) return false;
    if (filter.livro !== '' && bible.parseRef(o.textoBase)?.b !== +filter.livro) return false;
    if (filter.igreja && o.igreja !== filter.igreja) return false;
    if (filter.etiqueta && !(o.etiquetas || []).includes(filter.etiqueta)) return false;
    if (filter.de && (o.data || '') < filter.de) return false;
    if (filter.ate && (o.data || '') > filter.ate) return false;
    return true;
  };
  const box = () => $('.olist', view);
  const draw = async () => {
    $('.fchips', view).innerHTML = activeFilters().map((k) => `<button class="chip ghost" data-rmf="${k}">${esc(k === 'livro' ? bible.BOOKS[+filter.livro].name : k === 'de' ? 'desde ' + fmtDate(filter.de) : k === 'ate' ? 'até ' + fmtDate(filter.ate) : filter[k])} ✕</button>`).join('');
    $('.fabrow', view).hidden = ['ilustr', 'lixeira'].includes(filter.f);
    if (filter.f === 'agenda') return drawAgenda(view, all.filter((o) => !o.arquivado && matches(o)));
    if (filter.f === 'ilustr') return drawLibrary(view, all, filter.q);
    if (filter.f === 'lixeira') {
      const t = await outline.trash();
      box().innerHTML = (t.length ? `<li class="note small muted">Esboços excluídos ficam aqui por 30 dias.</li>` : '') + t.map((o) => card(o, `<button class="btn sm" data-restore>Restaurar</button>`)).join('') +
        (t.length ? `<li class="row end"><button class="btn sm danger" data-empty>Esvaziar lixeira</button></li>` : '<li class="empty"><p>A lixeira está vazia.</p></li>');
      return;
    }
    const items = all.filter((o) => (filter.f === 'arq' ? o.arquivado : !o.arquivado))
      .filter((o) => filter.f === 'estudo' ? o.tipo === 'estudo' : filter.f === 'pulpito' ? o.tipo === 'pulpito' : true).filter(matches);
    box().innerHTML = items.map((o) => card(o)).join('') ||
      `<li class="empty"><p>${filter.q || activeFilters().length ? 'Nada encontrado com esses filtros.' : filter.f === 'arq' ? 'Nenhum esboço arquivado.' : 'Nenhum esboço ainda.'}</p></li>`;
  };
  view.innerHTML = `<section class="outlines">
    <div class="row"><input class="inp grow" type="search" placeholder="Buscar por título, tema, igreja, série, etiqueta, texto…" value="${esc(filter.q)}" aria-label="Buscar esboços">
      <button class="btn" data-filters aria-label="Filtros">Filtros${activeFilters().length ? ` (${activeFilters().length})` : ''}</button></div>
    <div class="fchips row wrap"></div>
    <div class="seg" role="tablist">${SEGS.map(([k, l]) => `<button data-f="${k}" role="tab" class="${filter.f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <ul class="olist"></ul>
    <div class="fabrow"><button class="btn primary" data-new="estudo">＋ Esboço de estudo</button><button class="btn" data-new="pulpito">＋ De púlpito</button></div></section>`;
  await draw();
  $('.seg .on', view)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('input', view).oninput = (e) => { filter.q = e.target.value; draw(); };
  view.onclick = async (e) => {
    const f = e.target.closest('[data-f]'); if (f) { filter.f = f.dataset.f; $$('.seg button', view).forEach((b) => b.classList.toggle('on', b === f)); return draw(); }
    const nw = e.target.closest('[data-new]'); if (nw) return newOutline(nw.dataset.new);
    if (e.target.closest('[data-filters]')) return filterSheet(all, () => list(view));
    const rm = e.target.closest('[data-rmf]'); if (rm) { filter[rm.dataset.rmf] = ''; return list(view); }
    if (e.target.closest('[data-series]')) return seriesSheet(() => list(view));
    if (e.target.closest('[data-empty]')) { if (await ask('Apagar definitivamente todos os esboços da lixeira?', { ok: 'Esvaziar', danger: true })) { for (const o of await outline.trash()) await outline.destroy(o.id); toast('Lixeira esvaziada'); draw(); } return; }
    const go2 = e.target.closest('[data-goid]'); if (go2) return go('esboco-' + go2.dataset.goid);
    const c = e.target.closest('.ocard'); if (!c) return;
    if (e.target.closest('[data-restore]')) { await outline.restore(c.dataset.id); toast('Esboço restaurado'); return list(view); }
    if (filter.f === 'lixeira') return toast('Restaure o esboço para abri-lo');
    const o = all.find((x) => x.id === c.dataset.id);
    if (e.target.closest('[data-open]')) return go('esboco-' + o.id);
    if (e.target.closest('[data-more]')) moreMenu(o, () => list(view));
  };
}

// ----- Filtros: livro, igreja, etiqueta, período -----
function filterSheet(all, done) {
  const igrejas = [...new Set(all.map((o) => o.igreja).filter(Boolean))].sort();
  const tags = [...new Set(all.flatMap((o) => o.etiquetas || []))].sort();
  const livros = [...new Set(all.map((o) => bible.parseRef(o.textoBase)?.b).filter((x) => x !== undefined))].sort((a, b) => a - b);
  const opt = (arr, cur, label = (x) => x, val = (x) => x) => `<option value="">Todos</option>` + arr.map((x) => `<option value="${esc(val(x))}" ${String(val(x)) === String(cur) ? 'selected' : ''}>${esc(label(x))}</option>`).join('');
  const s = openSheet({ title: 'Filtrar esboços', body: `<form class="fgrid">
    <label>Livro do texto-base<select class="inp" name="livro">${opt(livros, filter.livro, (b) => bible.BOOKS[b].name)}</select></label>
    <label>Igreja<select class="inp" name="igreja">${opt(igrejas, filter.igreja)}</select></label>
    <label>Etiqueta<select class="inp" name="etiqueta">${opt(tags, filter.etiqueta)}</select></label>
    <label>Desde<input class="inp" type="date" name="de" value="${esc(filter.de)}"></label>
    <label>Até<input class="inp" type="date" name="ate" value="${esc(filter.ate)}"></label>
    <div class="row end wide"><button type="button" class="btn ghost" data-clear>Limpar</button><button class="btn primary">Aplicar</button></div></form>` });
  const f = s.el.querySelector('form');
  f.onsubmit = (e) => { e.preventDefault(); const d = new FormData(f); for (const k of ['livro', 'igreja', 'etiqueta', 'de', 'ate']) filter[k] = d.get(k) || ''; s.close(); done(); };
  f.querySelector('[data-clear]').onclick = () => { for (const k of ['livro', 'igreja', 'etiqueta', 'de', 'ate']) filter[k] = ''; s.close(); done(); };
}

// ----- Agenda: próximas pregações e séries -----
function drawAgenda(view, items) {
  const today = new Date(); const t0 = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const next = items.filter((o) => (o.data || '') >= t0).sort((a, b) => a.data.localeCompare(b.data));
  const past = items.filter((o) => (o.data || '') < t0).slice(0, 10);
  const month = (iso) => new Date(iso + 'T12:00').toLocaleDateString(document.documentElement.lang || 'pt-BR', { month: 'long', year: 'numeric' });
  let html = `<li class="row between agenda-top"><b>Próximas pregações</b><button class="btn sm primary" data-series>＋ Planejar série</button></li>`;
  let last = '';
  for (const o of next) { const m = month(o.data); if (m !== last) { html += `<li class="month">${esc(m)}</li>`; last = m; } html += card(o); }
  if (!next.length) html += '<li class="empty"><p>Nada agendado. Coloque a data no esboço ou planeje uma série.</p></li>';
  if (past.length) html += `<li class="month">Pregados recentemente</li>` + past.map((o) => card(o)).join('');
  $('.olist', view).innerHTML = html;
}

function seriesSheet(done) {
  const d = new Date(); const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + ((7 - d.getDay()) % 7 || 7));
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const s = openSheet({ title: 'Planejar série', body: `<form class="fgrid">
    <label class="wide">Nome da série<input class="inp" name="serie" required placeholder="Ex.: A fé que age — Tiago"></label>
    <label>Primeira data<input class="inp" type="date" name="inicio" value="${iso(next)}" required></label>
    <label>Quantas mensagens<input class="inp" type="number" name="n" min="1" max="52" value="6" inputmode="numeric"></label>
    <label>Intervalo<select class="inp" name="dias"><option value="7">Semanal</option><option value="14">Quinzenal</option><option value="30">Mensal</option></select></label>
    <label>Igreja<input class="inp" name="igreja"></label>
    <label class="wide">Textos-base (um por linha, opcional)<textarea class="inp" name="textos" rows="4" placeholder="Tg 1:2-4&#10;Tg 1:22&#10;Tg 2:14-26"></textarea></label>
    <label>Tipo<select class="inp" name="tipo"><option value="estudo">Estudo</option><option value="pulpito">Púlpito</option></select></label>
    <div class="row end wide"><button class="btn primary">Criar esboços</button></div></form>` });
  s.el.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const n = Math.max(1, Math.min(52, +f.get('n') || 1)); const textos = String(f.get('textos') || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const [y, m, dd] = f.get('inicio').split('-').map(Number);
    for (let i = 0; i < n; i++) {
      const dt = new Date(y, m - 1, dd + i * (+f.get('dias') === 30 ? 0 : +f.get('dias'))); if (+f.get('dias') === 30) dt.setMonth(m - 1 + i);
      const r = bible.parseRef(textos[i] || '');
      await outline.save(outline.create(f.get('tipo'), { titulo: `${f.get('serie')} — ${i + 1}`, serie: f.get('serie'), igreja: f.get('igreja') || '', data: iso(dt), textoBase: r ? bible.fmtRef(r) : '' }));
    }
    s.close(); toast(`${n} esboços criados na agenda`); done();
  };
}

// ----- Biblioteca de ilustrações (e demais destaques) -----
export function libraryItems(all) {
  const map = new Map();
  const ids = new Set(all.map((o) => o.id));
  for (const o of all) {
    if (o.estudoOrigemId && ids.has(o.estudoOrigemId)) continue; // cópia de púlpito: conta só o estudo original
    const present = new Set(outline.presentIds(o).hs);
    for (const h of o.destaques || []) {
      if (!present.has(h.id) || !(h.titulo || h.anotacao)) continue;
      const key = norm((h.titulo || '') + '|' + (h.anotacao || '')).slice(0, 200);
      const it = map.get(key) || { h, usos: [] };
      it.usos.push({ id: o.id, titulo: o.titulo || 'Sem título', data: o.data, igreja: o.igreja });
      map.set(key, it);
    }
  }
  return [...map.values()];
}
let libCat = 'il';
function drawLibrary(view, all, q) {
  const items = libraryItems(all).filter((x) => (libCat === '*' || x.h.categoria === libCat) && (!q || norm(x.h.titulo + ' ' + x.h.anotacao + ' ' + x.h.trecho).includes(norm(q))));
  const cats = [['*', 'Todas', '#ccc'], ...S.cats.map((c) => [c.id, c.nome, c.cor])];
  $('.olist', view).innerHTML = `<li class="row wrap libcats">${cats.map(([id, nome, cor]) => `<button class="catb ${libCat === id ? 'on' : ''}" data-libcat="${id}" style="--c:${esc(cor)}"><i></i>${esc(nome)}</button>`).join('')}</li>` +
    (items.map(({ h, usos }) => `<li class="libitem"><p><span class="chip" style="--c:${esc(h.cor)}">${esc(S.cats.find((c) => c.id === h.categoria)?.nome || 'Destaque')}</span> <b>${esc(h.titulo || h.trecho)}</b></p>
      ${h.anotacao ? `<p class="small">${esc(h.anotacao).replace(/\n/g, '<br>')}</p>` : ''}
      <p class="small muted">Usado em: ${usos.map((u) => `<button class="linkbtn" data-goid="${u.id}">${esc(u.titulo)}${u.data ? ' · ' + fmtDate(u.data) : ''}${u.igreja ? ' · ' + esc(u.igreja) : ''}</button>`).join(', ')}</p></li>`).join('') ||
      '<li class="empty"><p>Nada aqui ainda. Destaques com título ou anotação aparecem nesta biblioteca para reaproveitar.</p></li>');
  $('.olist', view).querySelectorAll('[data-libcat]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); libCat = b.dataset.libcat; drawLibrary(view, all, q); }));
}

export async function newOutline(tipo) {
  const o = outline.create(tipo, { versao: S.settings.version || 'BLIVRE' });
  await outline.save(o);
  go('esboco-' + o.id);
}

function moreMenu(o, refresh) {
  const s = openSheet({ title: o.titulo || 'Sem título', body: `<div class="actions">
    <button class="btn primary" data-m="pulpit">▶ Modo Púlpito</button>
    <button class="btn" data-m="resumo">Enviar resumo para a igreja (WhatsApp)</button>
    <button class="btn" data-m="dup">Duplicar</button>
    <button class="btn" data-m="tpl">Salvar como modelo</button>
    <button class="btn" data-m="share">Compartilhar como modelo (sem anotações)</button>
    <button class="btn" data-m="arch">${o.arquivado ? 'Desarquivar' : 'Arquivar'}</button>
    <button class="btn danger" data-m="del">Excluir</button></div>` });
  s.el.onclick = async (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    s.close();
    if (m === 'pulpit') return go('pulpito-' + o.id);
    if (m === 'resumo') return shareSummary(o);
    if (m === 'dup') { const c = outline.duplicate(o); await outline.save(c); toast('Esboço duplicado'); return refresh(); }
    if (m === 'tpl') { const nome = await promptText('Nome do modelo', { value: o.titulo || '', ok: 'Salvar' }); if (nome) { await outline.saveUserTemplate(outline.toTemplate(o, nome)); toast('Modelo salvo'); } return; }
    if (m === 'share') { const t = outline.toTemplate(o); return shareFile(`modelo-${slug(t.nome)}.json`, JSON.stringify(t, null, 1), 'Modelo de esboço — Lâmpada'); }
    if (m === 'arch') { o.arquivado = !o.arquivado; await outline.save(o); toast(o.arquivado ? 'Arquivado' : 'Desarquivado'); return refresh(); }
    if (m === 'del' && await ask(`Mover “${o.titulo || 'Sem título'}” para a lixeira? Dá para restaurar por 30 dias.`, { ok: 'Mover para a lixeira', danger: true })) { await outline.remove(o.id); toast('Movido para a lixeira'); refresh(); }
  };
}

// =====================================================================
// Editor
// =====================================================================
export async function editor(view, id) {
  const o = await outline.load(id);
  if (!o) { view.innerHTML = '<p class="muted pad">Esboço não encontrado.</p>'; return; }
  let sel = { range: null, el: null };
  const doSave = debounce(async () => { try { await outline.save(o); saveStatus('ok'); } catch { saveStatus('error'); } }, 450);
  const touch = () => { saveStatus('saving'); doSave(); };
  const isStudy = o.tipo === 'estudo';
  const origin = o.estudoOrigemId ? await outline.load(o.estudoOrigemId) : null;
  const children = isStudy ? (await outline.list()).filter((x) => x.estudoOrigemId === o.id) : [];
  const versions = await bible.available();

  view.innerHTML = `<section class="editor ${o.tipo}">
    <div class="ed-head">
      <span class="badge ${o.tipo}">${isStudy ? 'Esboço de estudo' : 'Esboço de púlpito'}</span>
      <textarea class="title-inp" rows="1" data-f="titulo" placeholder="Título da mensagem">${esc(o.titulo)}</textarea>
      <div class="base-row"><span class="lbl">Texto-base</span>
        <span class="ref big" data-base ${o.textoBase && bible.parseRef(o.textoBase) ? '' : 'hidden'}>${esc(o.textoBase)}</span>
        <button class="btn sm ghost base-edit" ${o.textoBase && bible.parseRef(o.textoBase) ? '' : 'hidden'} aria-label="Alterar texto-base">Alterar</button>
        <input class="inp base-inp" data-f="textoBase" value="${esc(o.textoBase)}" placeholder="Ex.: Tg 2:19" autocomplete="off" enterkeyhint="done" ${o.textoBase && bible.parseRef(o.textoBase) ? 'hidden' : ''}></div>
      <p class="base-err small" hidden>Referência não reconhecida. Ex.: Tg 2:19, Jo 3:16-18, Sl 23.</p>
      <details class="meta"><summary>Data, igreja, tema, série e versão</summary>
        <div class="fgrid">
          <label>Data<input class="inp" type="date" data-f="data" value="${esc(o.data)}"></label>
          <label>Igreja<input class="inp" data-f="igreja" value="${esc(o.igreja)}"></label>
          <label>Tema<input class="inp" data-f="tema" value="${esc(o.tema)}"></label>
          <label>Série<input class="inp" data-f="serie" value="${esc(o.serie)}"></label>
          <label>Versão dos popups<select class="inp" data-f="versao">${versions.map((v) => `<option ${v === o.versao ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label>Tempo-alvo (minutos)<input class="inp" type="number" inputmode="numeric" min="0" max="240" data-f="tempoAlvo" value="${esc(o.tempoAlvo || '')}" placeholder="Ex.: 35"></label>
          <label class="wide">Etiquetas (separadas por vírgula)<input class="inp" data-f="etiquetasTxt" value="${esc((o.etiquetas || []).join(', '))}" placeholder="Ex.: santa ceia, jovens, evangelística"></label>
        </div></details>
      ${o.pregacoes?.length ? `<p class="small muted lastp">Última pregação: ${fmtMinutes(o.pregacoes[o.pregacoes.length - 1].total)}${o.pregacoes[o.pregacoes.length - 1].alvo ? ` (alvo ${o.pregacoes[o.pregacoes.length - 1].alvo} min)` : ''} · ${fmtDate(o.pregacoes[o.pregacoes.length - 1].data.slice(0, 10))}</p>` : ''}
      ${origin ? `<div class="link-banner">Vinculado ao estudo <b>${esc(origin.titulo || 'Sem título')}</b> <button class="btn sm ghost" data-go="${origin.id}">Abrir estudo</button></div>` : ''}
      ${o.estudoOrigemId && !origin ? '<div class="link-banner muted">O estudo de origem foi excluído.</div>' : ''}
      ${children.length ? `<div class="link-banner">Versões de púlpito: ${children.map((c) => `<button class="btn sm ghost" data-go="${c.id}">${esc(c.titulo || 'Sem título')} · ${fmtDate(c.data)}</button>`).join(' ')}</div>` : ''}
    </div>
    <div class="ed-actions">
      <button class="btn primary" data-act="pulpit">▶ Modo Púlpito</button>
      ${isStudy ? '<button class="btn accent" data-act="convert">Converter para esboço de púlpito</button>' : ''}
      <button class="btn" data-act="pdf">PDF</button>
      <button class="btn ghost" data-act="more">⋯</button>
    </div>
    ${isStudy ? roteiroHTML(o) : ''}
    ${isStudy ? `<h3 class="sub">Anotações gerais</h3><div class="tx notes" contenteditable="true" data-notes data-ph="Contexto, exegese, ideias soltas…">${o.notas || ''}</div>` : `<p class="tip">Dica: deixe frases curtas e palavras-chave. Os destaques e as anotações continuam aqui.</p>`}
    <div class="tplbar" ${isBlank(o) ? '' : 'hidden'}><p class="small muted">Começar com um modelo:</p><div class="row wrap">${outline.TEMPLATES.map((t) => `<button class="btn sm" data-tpl="${t.id}" title="${esc(t.desc)}">${esc(t.nome)}</button>`).join('')}<button class="btn sm ghost" data-tpl="meus">Meus modelos…</button></div></div>
    <h3 class="sub">Tópicos</h3>
    <ol class="topics"></ol>
    <button class="btn ghost addtopic" data-act="add">＋ Tópico</button>
  </section>
  <div class="edbar" role="toolbar" aria-label="Ferramentas do esboço">
    <button data-tool="hl"><span class="sw"></span>Destacar</button>
    <button data-tool="ref">Referência</button>
    <button data-tool="sug">Sugerir versículo</button>
    <button data-tool="b" aria-label="Negrito"><b>N</b></button>
    <button data-tool="side" class="wideonly" aria-label="Mostrar a Bíblia ao lado do esboço">Bíblia ao lado</button>
  </div>`;

  const topicsEl = $('.topics', view);
  const renderTopics = () => {
    let n = 0;
    const li = (t, depth, idx, len) => `<li class="tp d${depth}" data-id="${t.id}">
      <div class="tp-row"><span class="num">${depth ? String.fromCharCode(97 + idx) : ++n}</span>
        <div class="tx" contenteditable="true" data-t="${t.id}" data-ph="${esc(t.dica || (depth ? 'Sub-tópico' : 'Escreva o tópico…'))}">${t.texto || ''}</div></div>
      <div class="tp-tools">
        <button data-op="up" aria-label="Subir" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button data-op="down" aria-label="Descer" ${idx === len - 1 ? 'disabled' : ''}>↓</button>
        <button data-op="sug" aria-label="Sugerir versículo para este tópico">✦ versículo</button>
        ${depth === 0 ? '<button data-op="sub">＋ sub</button>' : '<button data-op="out" aria-label="Virar tópico">⇤</button>'}
        <button data-op="del" aria-label="Excluir tópico">✕</button></div>
      ${depth === 0 && t.subtopicos.length ? `<ol class="subs">${t.subtopicos.map((s, i) => li(s, 1, i, t.subtopicos.length)).join('')}</ol>` : ''}</li>`;
    topicsEl.innerHTML = o.topicos.map((t, i) => li(t, 0, i, o.topicos.length)).join('');
    paintMarks(view, o);
  };
  renderTopics();
  paintMarks(view, o);

  // ----- campos de cabeçalho -----
  const baseChip = $('[data-base]', view), baseErr = $('.base-err', view);
  view.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    if (f === 'etiquetasTxt') { o.etiquetas = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); return touch(); }
    if (f) {
      o[f] = e.target.value;
      if (f === 'textoBase') {
        const r = bible.parseRef(o.textoBase);
        baseChip.hidden = !r; baseErr.hidden = !!r || !o.textoBase.trim();
        if (r) baseChip.textContent = o.textoBase.trim();
      }
      if (f === 'titulo') autoGrow(e.target);
      return touch();
    }
    if (e.target.dataset.ideia !== undefined) { o.ideiaCentral = e.target.value; return touch(); }
    const tx = e.target.closest('.tx'); if (tx) { syncTx(tx); const tb = $('.tplbar', view); if (tb && !tb.hidden) tb.hidden = true; }
  });
  view.addEventListener('change', (e) => {
    const rk = e.target.dataset.rot;
    if (rk) { o.roteiro = { ...(o.roteiro || {}), [rk]: e.target.checked }; const n = ROTEIRO.filter(([k]) => o.roteiro[k]).length; $('.rot-n', view).textContent = `${n}/${ROTEIRO.length}`; $('.roteiro', view).classList.toggle('ok', n === ROTEIRO.length); touch(); return; }
    if (e.target.dataset.f === 'textoBase') { const r = bible.parseRef(o.textoBase); if (r) { o.textoBase = bible.fmtRef(r); e.target.value = o.textoBase; baseChip.textContent = o.textoBase; touch(); baseMode(true); } }
  });
  autoGrow($('.title-inp', view));
  // Texto-base: com referência válida mostra só a sigla (toque abre o versículo) + "Alterar"
  const baseInp = $('.base-inp', view), baseEdit = $('.base-edit', view);
  const baseMode = (chipOnly) => { baseInp.hidden = chipOnly; baseEdit.hidden = !chipOnly; };
  baseEdit.onclick = () => { baseMode(false); baseInp.focus(); baseInp.select(); };
  baseInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); baseInp.blur(); } });

  const syncTx = (tx) => {
    const html = outline.sanitize(tx.innerHTML);
    if (tx.dataset.notes !== undefined) o.notas = html;
    else { const x = outline.findTopic(o, tx.dataset.t); if (x) x.t.texto = html; }
    touch();
  };

  // ----- seleção (para destacar/inserir no ponto certo) -----
  const onSel = () => {
    const s = getSelection(); if (!s.rangeCount) return;
    const r = s.getRangeAt(0); const node = r.commonAncestorContainer;
    const tx = (node.nodeType === 1 ? node : node.parentElement)?.closest('.tx');
    if (tx && view.contains(tx)) sel = { range: r.cloneRange(), el: tx };
  };
  document.addEventListener('selectionchange', onSel);
  // Celular pode encerrar o app em segundo plano: grava na hora ao sair da tela
  const flushNow = () => doSave.flush();
  const onHide = () => { if (document.visibilityState === 'hidden') flushNow(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flushNow);
  window.addEventListener('lampada:flush', flushNow);

  // ----- popups no editor -----
  bindPopups(view, () => o, {
    editable: true,
    onEdit: (h) => highlightSheet(o, h, () => { paintMarks(view, o); touch(); }),
    onRemove: (h, mk) => { const tx = mk.closest('.tx'); mk.replaceWith(...mk.childNodes); o.destaques = o.destaques.filter((x) => x.id !== h.id); if (tx) syncTx(tx); toast('Destaque removido'); },
    onOrphan: (mk) => { mk.replaceWith(...mk.childNodes); },
  });

  // ----- ações -----
  view.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-go]'); if (g) return go('esboco-' + g.dataset.go);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'pulpit') { doSave.flush(); return go('pulpito-' + o.id); }
    const tb = e.target.closest('[data-tpl]');
    if (tb) {
      if (tb.dataset.tpl === 'meus') return myTemplates(o, (tpl) => { outline.applyTemplate(o, tpl); renderTopics(); touch(); $('.tplbar', view).hidden = true; });
      outline.applyTemplate(o, outline.TEMPLATES.find((t) => t.id === tb.dataset.tpl)); renderTopics(); touch(); $('.tplbar', view).hidden = true;
      toast('Modelo aplicado: escreva em cada tópico'); $('.tx[data-t]', view)?.focus(); return;
    }
    if (act === 'add') { o.topicos.push(outline.newTopic()); renderTopics(); touch(); const last = $$('.tx[data-t]', view).filter((x) => !x.closest('.subs')).pop(); last?.focus(); return; }
    if (act === 'convert') return convert(o, doSave);
    if (act === 'pdf') return pdfSheet(o);
    if (act === 'more') { doSave.flush(); return moreMenu(o, () => go('esbocos')); }
    const op = e.target.closest('[data-op]');
    if (op) {
      const tid = op.closest('.tp').dataset.id; const x = outline.findTopic(o, tid); const sib = outline.siblingsOf(o, tid); const i = sib.indexOf(x.t);
      if (op.dataset.op === 'sug') { // sugere a partir do próprio tópico e insere no fim dele
        const txEl = $(`.tx[data-t="${tid}"]`, view);
        return suggestSheet(o, outline.plain(x.t.texto) || x.t.dica || '', (it) => { const r = document.createRange(); r.selectNodeContents(txEl); r.collapse(false); sel = { range: r, el: txEl }; insertRef(it.ref, it.sigla, it.versao); });
      }
      if (op.dataset.op === 'up' && i > 0) [sib[i - 1], sib[i]] = [sib[i], sib[i - 1]];
      if (op.dataset.op === 'down' && i < sib.length - 1) [sib[i + 1], sib[i]] = [sib[i], sib[i + 1]];
      if (op.dataset.op === 'sub') x.t.subtopicos.push(outline.newTopic());
      if (op.dataset.op === 'out') { sib.splice(i, 1); const pi = o.topicos.indexOf(x.parent); o.topicos.splice(pi + 1, 0, x.t); }
      if (op.dataset.op === 'del') {
        if (outline.plain(x.t.texto) || x.t.subtopicos?.length) { if (!(await ask('Excluir este tópico' + (x.t.subtopicos?.length ? ' e seus sub-tópicos' : '') + '?', { ok: 'Excluir', danger: true }))) return; }
        sib.splice(i, 1); if (!o.topicos.length) o.topicos.push(outline.newTopic());
      }
      const keep = $('#view').scrollTop; renderTopics(); $('#view').scrollTop = keep; touch();
      if (op.dataset.op === 'sub') $(`.tp[data-id="${tid}"] .subs .tp:last-child .tx`, view)?.focus();
    }
  });

  // ----- barra de ferramentas -----
  const bar = $('.edbar', view);
  bar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // não perde a seleção
  bar.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tool]')?.dataset.tool;
    if (t === 'hl') return doHighlight();
    if (t === 'ref') return askRef();
    if (t === 'sug') return suggestSheet(o, selectedText(), (it) => insertRef(it.ref, it.sigla, it.versao));
    if (t === 'b') { restoreSel(); document.execCommand('bold'); if (sel.el) syncTx(sel.el); }
    if (t === 'side') { S.settings.split = !S.settings.split; saveSettingsLater(); sidePanel(S.settings.split); }
  });
  const restoreSel = () => { if (sel.range && sel.el?.isConnected) { const s = getSelection(); s.removeAllRanges(); s.addRange(sel.range); } };
  const selectedText = () => (sel.range && sel.el?.isConnected && !sel.range.collapsed ? sel.range.toString().trim() : '');

  function doHighlight() {
    const r = sel.range;
    if (!r || r.collapsed || !sel.el?.isConnected || !r.toString().trim()) return toast('Selecione uma palavra ou trecho no esboço primeiro');
    const frag = r.cloneContents();
    const inMark = (n) => (n.nodeType === 1 ? n : n.parentElement)?.closest('mark,.ref');
    if (frag.querySelector('mark,.ref') || inMark(r.startContainer) || inMark(r.endContainer)) return toast('Esse trecho já tem destaque ou referência');
    const tx = sel.el; const range = r.cloneRange();
    highlightSheet(o, { trecho: range.toString().trim() }, (h) => {
      const mk = document.createElement('mark'); mk.dataset.h = h.id;
      mk.append(range.extractContents()); range.insertNode(mk);
      getSelection().removeAllRanges();
      paintMarks(view, o); syncTx(tx); sel = { range: null, el: tx };
    });
  }

  async function askRef() {
    const keepSel = sel;
    const t = await promptText('Inserir referência', { placeholder: 'Ex.: Rm 8:28 ou Jo 3:16-18', ok: 'Inserir' });
    if (!t) return;
    const ref = bible.parseRef(t);
    if (!ref) return toast('Referência não reconhecida');
    sel = keepSel; insertRef(ref, bible.fmtRef(ref), o.versao);
  }

  function insertRef(ref, sigla, versao) {
    const r = outline.addReference(o, ref, sigla, versao || o.versao);
    const tmp = document.createElement('template'); tmp.innerHTML = outline.refChip(r); const chip = tmp.content.firstChild;
    let tx = sel.el?.isConnected ? sel.el : null;
    if (tx && sel.range) {
      const range = sel.range.cloneRange(); range.collapse(false);
      range.insertNode(document.createTextNode(' ')); range.insertNode(chip); range.insertNode(document.createTextNode(' '));
    } else {
      tx = $$('.tx[data-t]', view).pop();
      tx.append(' ', chip, ' ');
    }
    syncTx(tx);
    chip.classList.add('flash'); setTimeout(() => chip.classList.remove('flash'), 1200);
    toast(`${sigla} inserido`);
  }

  // ----- Tablet: Bíblia ao lado do esboço; tocar no versículo insere a sigla no tópico atual -----
  const wide = matchMedia('(min-width: 900px)');
  let side = null;
  function sidePanel(on) {
    on = on && wide.matches;
    $('#view').classList.toggle('split', on);
    $('[data-tool=side]', document)?.classList.toggle('on', on);
    if (!on) { side?.remove(); side = null; return; }
    if (side) return;
    side = document.createElement('aside'); side.className = 'side'; side.setAttribute('aria-label', 'Bíblia ao lado');
    const p = { b: S.settings.sideB ?? (bible.parseRef(o.textoBase)?.b ?? 42), c: S.settings.sideC ?? (bible.parseRef(o.textoBase)?.c ?? 1) };
    const draw = async () => {
      side.innerHTML = `<div class="row"><select class="inp" data-sb>${bible.BOOKS.map((x) => `<option value="${x.i}" ${x.i === p.b ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <select class="inp" data-sc style="width:90px">${Array.from({ length: bible.chapterCount(p.b) }, (_, i) => `<option ${i + 1 === p.c ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
        <p class="small muted">Toque num versículo para inserir a sigla no tópico em que você está.</p><div class="sidev"><p class="muted">Carregando…</p></div>`;
      const ch = await bible.chapter(o.versao, p.b, p.c).catch(() => null) || await bible.chapter('BLIVRE', p.b, p.c);
      side.querySelector('.sidev').innerHTML = (ch || []).map((t, i) => `<button class="sv" data-v="${i + 1}"><sup>${i + 1}</sup>${esc(t)}</button>`).join('');
    };
    side.addEventListener('change', (e) => { if (e.target.dataset.sb !== undefined) { p.b = +e.target.value; p.c = 1; } else p.c = +e.target.value; S.settings.sideB = p.b; S.settings.sideC = p.c; saveSettingsLater(); draw(); });
    side.addEventListener('pointerdown', (e) => { if (e.target.closest('.sv')) e.preventDefault(); }); // mantém o cursor no esboço
    side.addEventListener('click', (e) => {
      const v = e.target.closest('.sv'); if (!v) return;
      const ref = { b: p.b, c: p.c, vs: [+v.dataset.v] };
      if (!sel.el?.isConnected) { const last = $$('.tx[data-t]', view).pop(); const r = document.createRange(); r.selectNodeContents(last); r.collapse(false); sel = { range: r, el: last }; }
      insertRef(ref, bible.fmtRef(ref), o.versao);
    });
    view.after(side); draw();
  }
  const onWide = () => sidePanel(!!S.settings.split);
  wide.addEventListener('change', onWide); onWide();

  return () => {
    wide.removeEventListener('change', onWide); side?.remove(); $('#view')?.classList.remove('split');
    document.removeEventListener('selectionchange', onSel); document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flushNow); window.removeEventListener('lampada:flush', flushNow);
    doSave.flush(); clearSaveStatus();
  };
}

// Roteiro de preparo (opcional): mostra o que falta antes do culto
const ROTEIRO = [['contexto', 'Contexto do texto (autor, destinatários, situação)'], ['observacao', 'Palavras-chave e estrutura do texto'], ['ideia', 'Ideia central em uma frase'], ['cristo', 'Ligação com Cristo e o evangelho'], ['aplicacao', 'Aplicação prática para a igreja'], ['ilustracao', 'Ilustração escolhida'], ['apelo', 'Apelo e conclusão'], ['oracao', 'Orei por esta mensagem']];
function roteiroHTML(o) {
  const r = o.roteiro || {}; const n = ROTEIRO.filter(([k]) => r[k]).length;
  return `<details class="roteiro ${n === ROTEIRO.length ? 'ok' : ''}"><summary><span>Roteiro de preparo</span><b class="rot-n">${n}/${ROTEIRO.length}</b></summary>
    <label>Ideia central<input class="inp" data-ideia value="${esc(o.ideiaCentral || '')}" placeholder="Ex.: A fé que salva se mostra em obediência"></label>
    ${ROTEIRO.map(([k, l]) => `<label class="check"><input type="checkbox" data-rot="${k}" ${r[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</details>`;
}
const isBlank = (o) => o.topicos.length <= 1 && !outline.plain(o.topicos[0]?.texto) && !o.topicos[0]?.subtopicos?.length && !o.topicos[0]?.dica;
const fmtMinutes = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? 'menos de 1 min' : m + ' min'; };
const autoGrow = (t) => { if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

// ----- Destaque: criar/editar -----
function highlightSheet(o, h, done) {
  const isNew = !h.id;
  const cur = { cor: h.cor || S.cats[0]?.cor, categoria: h.categoria || S.cats[0]?.id, titulo: h.titulo || '', anotacao: h.anotacao || '', versiculosRelacionados: h.versiculosRelacionados || '', falarSeDerTempo: !!h.falarSeDerTempo };
  const body = document.createElement('form');
  const draw = () => {
    body.innerHTML = `<p class="hl-trecho">“${esc(h.trecho)}”</p>
      ${isNew ? '<button type="button" class="btn sm ghost" data-lib>Usar da biblioteca de ilustrações…</button>' : ''}
      <p class="small muted">Categoria e cor</p>
      <div class="cats">${S.cats.map((c) => `<button type="button" class="catb ${c.id === cur.categoria ? 'on' : ''}" data-cat="${c.id}" style="--c:${esc(c.cor)}"><i></i>${esc(c.nome)}</button>`).join('')}
        <button type="button" class="catb add" data-newcat>＋ Categoria</button></div>
      <label class="row small">Cor deste destaque <input type="color" name="cor" value="${esc(cur.cor)}"></label>
      <label>Título<input class="inp" name="titulo" value="${esc(cur.titulo)}" placeholder="Ex.: crer não basta"></label>
      <label>Mini-anotação<textarea class="inp" name="anotacao" rows="4" placeholder="O que falar sobre esta palavra">${esc(cur.anotacao)}</textarea></label>
      <label>Versículos relacionados (opcional)<input class="inp" name="versiculosRelacionados" value="${esc(cur.versiculosRelacionados)}" placeholder="Ex.: Mt 7:21; Rm 10:9"></label>
      <label class="check"><input type="checkbox" name="falarSeDerTempo" ${cur.falarSeDerTempo ? 'checked' : ''}> Só falar se der tempo</label>
      <div class="row end"><button class="btn primary">${isNew ? 'Criar destaque' : 'Salvar'}</button></div>`;
  };
  draw();
  const s = openSheet({ title: isNew ? 'Novo destaque' : 'Editar destaque', body });
  const read = () => { const f = new FormData(body); for (const k of ['cor', 'titulo', 'anotacao', 'versiculosRelacionados']) cur[k] = f.get(k) || ''; cur.falarSeDerTempo = !!f.get('falarSeDerTempo'); };
  body.addEventListener('click', async (e) => {
    if (e.target.closest('[data-lib]')) {
      read();
      return pickFromLibrary(o, (src) => { Object.assign(cur, { categoria: src.categoria, cor: src.cor, titulo: src.titulo, anotacao: src.anotacao, versiculosRelacionados: src.versiculosRelacionados || '', falarSeDerTempo: !!src.falarSeDerTempo }); draw(); });
    }
    const cb = e.target.closest('[data-cat]');
    if (cb) { read(); cur.categoria = cb.dataset.cat; cur.cor = S.cats.find((c) => c.id === cur.categoria).cor; draw(); return; }
    if (e.target.closest('[data-newcat]')) {
      read(); const nome = await promptText('Nova categoria', { placeholder: 'Ex.: Pergunta retórica', ok: 'Criar' });
      if (!nome) return;
      const c = { id: 'c' + Date.now().toString(36), nome, cor: cur.cor };
      S.cats.push(c); await outline.saveCategories(S.cats); cur.categoria = c.id; draw();
    }
  });
  body.onsubmit = (e) => {
    e.preventDefault(); read();
    if (isNew) { const nh = outline.addHighlight(o, { ...cur, trecho: h.trecho }); s.close(); done(nh); }
    else { Object.assign(h, cur); s.close(); done(h); }
  };
}

// ----- Converter para púlpito -----
async function convert(study, doSave) {
  doSave.flush();
  const s = openSheet({ title: 'Converter para esboço de púlpito', body: `<p>Vou criar uma <b>cópia</b> vinculada a este estudo. O estudo original não é apagado nem alterado.</p>
    <div class="actions"><button class="btn primary" data-c="resumo">Resumir para mim<small>1ª frase de cada tópico + destaques e referências como palavras-chave</small></button>
    <button class="btn" data-c="tudo">Copiar tudo<small>eu mesmo enxugo depois</small></button></div>` });
  s.el.onclick = async (e) => {
    const m = e.target.closest('[data-c]')?.dataset.c; if (!m) return;
    const p = outline.toPulpit(study, m);
    await outline.save(p); s.close();
    toast('Esboço de púlpito criado. O estudo ficou intacto.', 3200);
    go('esboco-' + p.id);
  };
}

// ----- PDF -----
function pdfSheet(o) {
  const s = openSheet({ title: 'Exportar PDF', body: `<div class="actions">
    <button class="btn primary" data-p="limpo">PDF limpo<small>só o esboço, sem anotações</small></button>
    <button class="btn" data-p="completo">PDF completo<small>com anotações dos destaques e versículos ao final</small></button>
    <button class="btn" data-p="meia">Meia folha (A5)<small>letra grande, para levar ao púlpito no papel</small></button></div>
    <p class="small muted">Abre a impressão do sistema: escolha “Salvar como PDF”.</p>` });
  s.el.onclick = async (e) => {
    const m = e.target.closest('[data-p]')?.dataset.p; if (!m) return;
    const ok = await pdf.printOutline(o, m, S.cats);
    if (!ok) {
      s.el.innerHTML = `<p>Esta prévia roda dentro de uma janela protegida que bloqueia a impressão. Abra o Lâmpada pelo endereço próprio (GitHub Pages ou instalado na tela inicial) para salvar o PDF.</p>
        <div class="row wrap"><button class="btn" data-copy>Copiar o esboço como texto</button><button class="btn ghost" data-prev>Ver prévia do PDF</button></div>`;
      s.el.onclick = (ev) => {
        if (ev.target.closest('[data-copy]')) copyText(pdf.outlineAsText(o));
        if (ev.target.closest('[data-prev]')) { const h = document.getElementById('print').innerHTML; s.close(); openSheet({ title: 'Prévia do PDF', body: `<div class="printpreview">${h}</div>`, wide: true }); }
      };
    } else s.close();
  };
}

// =====================================================================
// Sugerir versículo
// =====================================================================
export async function suggestSheet(o, initial, onPick) {
  const conf = await sug.settings();
  const body = document.createElement('div');
  body.innerHTML = `<form class="sg-form">
      <textarea class="inp" rows="3" name="q" placeholder="Escreva uma frase, tema ou o desfecho da pregação. Ex.: não basta crer, a fé verdadeira se mostra nas atitudes">${esc(initial || '')}</textarea>
      ${conf.cloud ? `<label class="check cloud"><input type="checkbox" name="cloud"> Usar IA em nuvem nesta busca (envia <b>só esta frase</b> para ${esc(new URL(conf.cloudUrl).host)})</label>` : ''}
      <button class="btn primary">Sugerir versículos</button></form>
    <p class="privacy small">🔒 A sugestão roda neste aparelho. O texto do esboço não é enviado para lugar nenhum.</p>
    <div class="sg-status small muted" aria-live="polite"></div><div class="sg-res"></div>`;
  const s = openSheet({ title: 'Sugerir versículo', body, wide: true });
  const status = $('.sg-status', body), res = $('.sg-res', body);
  let items = [];
  $('form', body).onsubmit = async (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').trim(); const cloud = !!new FormData(e.target).get('cloud');
    if (q.length < 3) return toast('Escreva uma frase um pouco maior');
    res.innerHTML = ''; status.textContent = 'Procurando…';
    let out;
    try {
      out = cloud ? await sug.suggestCloud(q, { url: conf.cloudUrl, key: conf.cloudKey, model: conf.cloudModel })
        : await sug.suggest(q, { version: o.versao, onStatus: (m) => (status.textContent = m) });
    } catch (err) {
      status.textContent = 'A IA em nuvem falhou (' + err.message + '). Usando a busca local.';
      out = await sug.suggest(q, { version: o.versao });
    }
    items = out.items;
    const label = { semantica: 'IA local (sentido da frase, no aparelho)', palavras: 'Busca por palavras-chave e temas (reserva local)', nuvem: 'IA em nuvem (ligada por você)' }[out.mode] || '';
    status.innerHTML = `<span class="tag">${esc(label)}</span> ${out.note ? esc(out.note) : ''}`;
    res.innerHTML = items.length ? items.map((it, i) => { const x = it.extra || {}; const og = x.original; const mine = vnote(it.ref.b, it.ref.c, it.ref.vs[0]);
      return `<article class="sg-card">
        <header><span class="ref big">${esc(it.sigla)}</span><span class="tag">${esc(it.versao)}</span></header>
        <p class="sg-text">${esc(it.text)}</p>
        <div class="sg-exp"><p><b>Por que combina:</b> ${esc(it.why)}</p>
          ${x.contexto ? `<p><b>Contexto:</b> ${esc(x.contexto)}</p>` : ''}
          ${og ? `<p><b>No ${og.heb ? 'hebraico' : 'grego'}:</b> <i>${esc(og.tr)}</i> <span class="o" lang="${og.heb ? 'he' : 'grc'}">${esc(og.lemma)}</span> (${esc(og.strong)}), “${esc(og.gloss)}” <span class="muted">(sentido em inglês)</span>${og.n ? ` · aparece ${og.n} vez${og.n > 1 ? 'es' : ''} na Bíblia` : ''}.</p>` : ''}
          ${x.veja?.length ? `<p><b>Veja também:</b> ${x.veja.map((r) => `<button class="ref" data-see="${esc(r)}">${esc(r)}</button>`).join(' ')}</p>` : ''}
          ${mine?.nota ? `<p class="mynote"><b>Sua nota:</b> ${esc(mine.nota)}</p>` : ''}</div>
        <div class="row wrap"><button class="btn primary" data-pick="${i}">Inserir ${esc(it.sigla)}</button><button class="btn ghost sm" data-cpx="${i}">Copiar explicação</button></div></article>`; }).join('')
      : '<p class="muted">Não encontrei versículos. Tente outras palavras.</p>';
  };
  res.addEventListener('click', (e) => {
    const see = e.target.closest('[data-see]'); if (see) { const r = bible.parseRef(see.dataset.see); if (r) showVerse(r, o.versao, see.dataset.see); return; }
    const cp = e.target.closest('[data-cpx]');
    if (cp) { const it = items[+cp.dataset.cpx]; const x = it.extra || {}; const og = x.original;
      return copyText([`${it.sigla} — ${it.text}`, `Por que combina: ${it.why}`, x.contexto && `Contexto: ${x.contexto}`, og && `No ${og.heb ? 'hebraico' : 'grego'}: ${og.tr} (${og.lemma}, ${og.strong}), “${og.gloss}”.`, x.veja?.length && `Veja também: ${x.veja.join(', ')}.`].filter(Boolean).join('\n')); }
    const b = e.target.closest('[data-pick]'); if (!b) return;
    s.close(); onPick(items[+b.dataset.pick]);
  });
  if (initial) setTimeout(() => $('form', body).requestSubmit(), 50);
}

// =====================================================================
// Modo Púlpito
// =====================================================================
// Cronômetro por esboço: total, tempo em cada tópico e modo ensaio
const timers = new Map();
const getTimer = (id) => { if (!timers.has(id)) timers.set(id, { acc: 0, since: 0, running: false, per: {}, curId: null, mark: 0 }); return timers.get(id); };
const elapsedOf = (t) => t.acc + (t.running ? Date.now() - t.since : 0);
const fmtT = (ms) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const fmtMin = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? '<1 min' : m + ' min'; };

// Tempo planejado de cada tópico: tempo-alvo dividido pelo tamanho do texto
export function plannedTimes(o) {
  const alvo = (+o.tempoAlvo || 0) * 60000; if (!alvo) return {};
  const items = [...outline.eachTopic(o.topicos)];
  const w = items.map(({ t }) => Math.max(40, outline.plain(t.texto).length));
  const tot = w.reduce((a, b) => a + b, 0);
  const out = {}; items.forEach(({ t }, i) => { out[t.id] = (alvo * w[i]) / tot; });
  return out;
}

export async function pulpit(view, id) {
  const o = await outline.load(id);
  if (!o) { view.innerHTML = '<p class="muted pad">Esboço não encontrado.</p>'; return; }
  document.body.classList.add('immersive');
  const timer = getTimer(o.id);
  let hideOpt = false, rehearse = false;
  const theme = () => S.settings.pulpitTheme;
  let n = 0;
  const li = (t, depth) => `<li class="pt d${depth}" data-id="${t.id}"><span class="num">${depth ? '' : ++n}</span><div class="ptx">${t.texto || ''}</div>
    ${t.subtopicos?.length ? `<ol>${t.subtopicos.map((s) => li(s, 1)).join('')}</ol>` : ''}</li>`;
  view.innerHTML = `<section class="pulpit" data-pt="${theme()}" style="--pf:${S.settings.pulpitFont}px">
    <header class="pl-top">
      <button class="pl-b" data-p="exit" aria-label="Sair do Modo Púlpito">✕</button>
      <span class="pl-timer"><button data-p="tt" aria-label="Iniciar ou pausar cronômetro"></button><button data-p="tr" aria-label="Zerar cronômetro">↺</button><button data-p="end" aria-label="Encerrar e ver o tempo de cada tópico">■</button></span>
      <span class="grow"></span>
      <button class="pl-b" data-p="ens" aria-label="Modo ensaio: avança os tópicos sozinho" title="Ensaio">Ensaio</button>
      <button class="pl-b" data-p="opt" aria-label="Ocultar trechos só se der tempo" title="Só se der tempo">⏳</button>
      <button class="pl-b" data-p="f-" aria-label="Diminuir fonte">A−</button>
      <button class="pl-b" data-p="f+" aria-label="Aumentar fonte">A+</button>
      <button class="pl-b" data-p="th" aria-label="Claro ou escuro"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
      <i class="pl-prog" aria-hidden="true"></i>
    </header>
    <div class="pl-body">
      <h1>${esc(o.titulo || 'Sem título')}</h1>
      ${o.textoBase ? `<p class="pl-base"><span class="ref big" data-base>${esc(o.textoBase)}</span></p>` : ''}
      <ol class="pl-topics">${o.topicos.map((t) => li(t, 0)).join('')}</ol>
      <div class="pl-end">Fim do esboço</div>
    </div>
    <nav class="pl-nav"><button data-p="prev" aria-label="Tópico anterior">▲</button><button data-p="next" aria-label="Próximo tópico">▼</button></nav>
  </section>`;
  const root = $('.pulpit', view); const scroller = $('#view');
  paintMarks(root, o);
  // Texto-base: em tela cheia, para ler em voz alta antes de pregar
  root.addEventListener('click', (e) => { if (e.target.closest('[data-base]')) { e.stopPropagation(); fullVerse(o); } }, true);
  bindPopups(root, () => o, { editable: false });

  const tops = () => $$('.pt', root);
  let cur = null;
  const account = () => { // soma o tempo do tópico atual
    if (timer.running && timer.curId) { timer.per[timer.curId] = (timer.per[timer.curId] || 0) + (Date.now() - timer.mark); }
    timer.mark = Date.now();
  };
  const setCur = (el, scroll) => {
    if (el !== cur) { account(); timer.curId = el?.dataset.id || null; }
    if (cur) cur.classList.remove('cur'); cur = el; if (el) el.classList.add('cur');
    if (el && scroll) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const onScroll = () => {
    if (rehearse) return;
    const y = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3; let best = null;
    for (const t of tops()) { const r = t.getBoundingClientRect(); if (r.top <= y) best = t; else break; }
    if (best !== cur) setCur(best || tops()[0]);
  };
  let raf = 0; const sc = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); };
  scroller.addEventListener('scroll', sc, { passive: true });
  setCur(tops().find((t) => t.dataset.id === timer.curId) || tops()[0], !!timer.curId);
  const step = (d) => { const all = tops(); const i = Math.max(0, all.indexOf(cur)); const nx = all[Math.min(all.length - 1, Math.max(0, i + d))]; setCur(nx, true); };

  const tbtn = $('[data-p="tt"]', root), prog = $('.pl-prog', root), ens = $('[data-p="ens"]', root);
  const draw = () => {
    const el = elapsedOf(timer); const alvo = (+o.tempoAlvo || 0) * 60000;
    tbtn.textContent = fmtT(el) + (alvo ? ` / ${o.tempoAlvo}` : '');
    tbtn.classList.toggle('run', timer.running);
    const f = alvo ? el / alvo : 0;
    prog.style.width = alvo ? Math.min(100, f * 100) + '%' : '0';
    root.dataset.tempo = !alvo ? '' : f >= 1 ? 'passou' : f >= 0.8 ? 'quase' : 'ok';
    if (rehearse && timer.running && cur) { // ensaio: avança quando o tempo planejado do tópico acaba
      const plan = plannedTimes(o)[cur.dataset.id] || 0;
      const spent = (timer.per[cur.dataset.id] || 0) + (Date.now() - timer.mark);
      if (plan && spent >= plan) { if (tops().indexOf(cur) < tops().length - 1) step(1); else { toggleRehearse(false); stop(); } }
    }
  };
  const start = () => { if (!timer.running) { timer.since = Date.now(); timer.mark = Date.now(); timer.running = true; } draw(); };
  const stop = () => { if (timer.running) { account(); timer.acc += Date.now() - timer.since; timer.running = false; } draw(); };
  const iv = setInterval(draw, 500); draw();
  const toggleRehearse = (on) => { rehearse = on; ens.classList.toggle('on', on); root.classList.toggle('rehearse', on); };

  root.addEventListener('click', async (e) => {
    const p = e.target.closest('[data-p]')?.dataset.p;
    if (!p) { const t = e.target.closest('.pt'); if (t && !e.target.closest('mark,.ref')) setCur(t.closest('.pt'), false); return; }
    if (p === 'exit') { account(); return history.length > 1 ? history.back() : go('esboco-' + o.id); }
    if (p === 'tt') { timer.running ? stop() : start(); }
    if (p === 'tr') { Object.assign(timer, { acc: 0, since: Date.now(), mark: Date.now(), per: {} }); draw(); }
    if (p === 'end') { stop(); toggleRehearse(false); report(o, timer, () => { Object.assign(timer, { acc: 0, per: {}, running: false }); draw(); }); }
    if (p === 'ens') {
      if (rehearse) { toggleRehearse(false); stop(); return; }
      if (!+o.tempoAlvo) { const v = await promptText('Tempo-alvo da mensagem (minutos)', { value: '35', ok: 'Começar ensaio' }); if (!+v) return; o.tempoAlvo = +v; await outline.save(o); }
      Object.assign(timer, { acc: 0, per: {}, running: false }); setCur(tops()[0], true);
      toggleRehearse(true); start(); toast(`Ensaio: ${o.tempoAlvo} min, os tópicos avançam sozinhos`);
    }
    if (p === 'f+' || p === 'f-') { const keep = cur; S.settings.pulpitFont = Math.max(18, Math.min(56, S.settings.pulpitFont + (p === 'f+' ? 3 : -3))); root.style.setProperty('--pf', S.settings.pulpitFont + 'px'); saveSettingsLater(); keep?.scrollIntoView({ block: 'start' }); }
    if (p === 'th') { S.settings.pulpitTheme = theme() === 'dark' ? 'light' : 'dark'; root.dataset.pt = theme(); saveSettingsLater(); }
    if (p === 'opt') { hideOpt = !hideOpt; root.classList.toggle('hideopt', hideOpt); e.target.closest('button').classList.toggle('on', hideOpt); toast(hideOpt ? 'Ocultando “só se der tempo”' : 'Mostrando tudo'); }
    if (p === 'prev') step(-1);
    if (p === 'next') step(1);
  });
  // Teclado: setas, PageUp/PageDown, espaço
  const onKey = (e) => {
    if (document.querySelector('.overlay')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); step(1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); step(-1); }
  };
  document.addEventListener('keydown', onKey);
  // Tela sempre acesa
  let lock = null;
  keepAwake(true);
  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };
  const vis = () => { if (document.visibilityState === 'visible') wake(); };
  wake(); document.addEventListener('visibilitychange', vis);

  return () => {
    account(); clearInterval(iv); scroller.removeEventListener('scroll', sc); document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', vis); try { lock?.release(); } catch {} keepAwake(false);
    document.body.classList.remove('immersive');
  };
}

// Texto-base em tela cheia, letra grande
async function fullVerse(o) {
  const ref = bible.parseRef(o.textoBase); if (!ref) return;
  let vs = await bible.verses(o.versao, ref).catch(() => null); let ver = o.versao;
  if (!vs) { vs = await bible.verses('BLIVRE', ref); ver = 'BLIVRE'; }
  openSheet({ title: `${o.textoBase} · ${ver}`, cls: 'fullverse', body: `<div class="fv" data-pt="${S.settings.pulpitTheme}" style="--pf:${S.settings.pulpitFont}px">${(vs || []).map((v) => `${vs.length > 1 ? `<sup>${v.n}</sup>` : ''}${esc(v.t)}`).join(' ')}</div>` });
}

// Relatório ao encerrar: tempo real x planejado por tópico
function report(o, timer, reset) {
  const plan = plannedTimes(o); const total = elapsedOf(timer);
  const rows = [...outline.eachTopic(o.topicos)].map(({ t, depth }, i) => {
    const real = timer.per[t.id] || 0, p = plan[t.id] || 0;
    const over = p && real > p * 1.25;
    return `<tr class="${depth ? 'sub' : ''}"><td>${esc(outline.plain(t.texto).slice(0, 60) || '(tópico)')}</td><td class="num ${over ? 'over' : ''}">${fmtT(real)}</td><td class="num muted">${p ? fmtT(p) : '—'}</td></tr>`;
  }).join('');
  const s = openSheet({ title: 'Tempo da pregação', wide: true, body: `
    <p class="lead"><b>${fmtT(total)}</b>${+o.tempoAlvo ? ` de ${o.tempoAlvo} min planejados` : ''}</p>
    <table class="ttable"><thead><tr><th>Tópico</th><th class="num">Real</th><th class="num">Plano</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="small muted">Em vermelho: tópicos que passaram mais de 25% do tempo planejado.</p>
    <div class="row end"><button class="btn ghost" data-r="no">Descartar</button><button class="btn primary" data-r="save">Salvar no esboço</button></div>` });
  s.el.onclick = async (e) => {
    const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return;
    if (r === 'save') { o.pregacoes = (o.pregacoes || []).concat({ data: new Date().toISOString(), total, alvo: +o.tempoAlvo || 0, topicos: { ...timer.per } }); await outline.save(o); toast('Tempo salvo no esboço'); }
    reset(); s.close();
  };
}
const saveSettingsLater = debounce(() => saveSettings(), 400);

// ----- Meus modelos (salvos ou importados) -----
async function myTemplates(o, apply) {
  const list = await outline.userTemplates();
  const body = document.createElement('div');
  body.innerHTML = `${list.map((t) => `<div class="row"><button class="item grow" data-u="${t.id}"><b>${esc(t.nome)}</b><small>${t.topicos.length} tópicos</small></button><button class="icon" data-del="${t.id}" aria-label="Apagar modelo">✕</button></div>`).join('') || '<p class="muted">Nenhum modelo salvo. No menu ⋯ de um esboço, use “Salvar como modelo”.</p>'}
    <label class="btn ghost">Importar modelo (arquivo .json)<input type="file" accept=".json,application/json" hidden></label>`;
  const s = openSheet({ title: 'Meus modelos', body });
  body.onclick = async (e) => {
    const u = e.target.closest('[data-u]'); if (u) { s.close(); return apply(list.find((t) => t.id === u.dataset.u)); }
    const d = e.target.closest('[data-del]'); if (d && await ask('Apagar este modelo?', { ok: 'Apagar', danger: true })) { await outline.deleteUserTemplate(d.dataset.del); s.close(); myTemplates(o, apply); }
  };
  body.querySelector('input').onchange = async (e) => {
    try { const t = JSON.parse(await e.target.files[0].text()); if (t.app !== 'lampada' || t.tipo !== 'modelo') throw new Error('Arquivo não é um modelo do Lâmpada');
      t.id = 'm' + Date.now().toString(36); await outline.saveUserTemplate(t); toast('Modelo importado'); s.close(); myTemplates(o, apply); }
    catch (err) { toast(err.message, 3500); }
  };
}

async function pickFromLibrary(o, use) {
  const items = libraryItems(await outline.list());
  const body = document.createElement('div');
  const draw = (q = '') => {
    const list = items.filter(({ h }) => !q || norm(h.titulo + ' ' + h.anotacao).includes(norm(q)));
    body.querySelector('.libpick').innerHTML = list.map(({ h, usos }, i) => {
      const same = o.igreja && usos.some((u) => u.igreja === o.igreja && u.id !== o.id);
      return `<button class="item" data-i="${items.indexOf(list[i])}"><b>${esc(h.titulo || h.trecho)}</b><span class="small">${esc((h.anotacao || '').slice(0, 120))}</span>
        <small class="${same ? 'warnc' : ''}">${same ? `Já usada nesta igreja (${esc(o.igreja)}) · ` : ''}usada ${usos.length}x · última: ${esc(usos[usos.length - 1].titulo)}</small></button>`;
    }).join('') || '<p class="muted">Nenhum destaque com título ou anotação ainda.</p>';
  };
  body.innerHTML = '<input class="inp" type="search" placeholder="Buscar na biblioteca"><div class="libpick"></div>';
  const s = openSheet({ title: 'Biblioteca de ilustrações', body });
  draw(); body.querySelector('input').oninput = (e) => draw(e.target.value);
  body.querySelector('.libpick').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { s.close(); use(items[+b.dataset.i].h); } };
}

// ----- Resumo para a igreja -----
export function shareSummary(o) {
  const txt = pdf.summaryText(o);
  const s = openSheet({ title: 'Resumo para a igreja', body: `<p class="small muted">Sem anotações pessoais. Palavras-chave vão em negrito no WhatsApp.</p>
    <textarea class="inp resumo" rows="12">${esc(txt)}</textarea>
    <div class="row end"><button class="btn" data-c>Copiar</button><button class="btn primary" data-w>Compartilhar</button></div>` });
  const ta = s.el.querySelector('textarea');
  s.el.querySelector('[data-c]').onclick = () => copyText(ta.value);
  s.el.querySelector('[data-w]').onclick = async () => {
    if (isNative && nativeShareText(o.titulo || 'Mensagem', ta.value)) return;
    try { if (navigator.share) { await navigator.share({ title: o.titulo || 'Mensagem', text: ta.value }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    location.href = 'https://wa.me/?text=' + encodeURIComponent(ta.value); // sem compartilhamento nativo: abre o WhatsApp
  };
}
