// Esboços: lista, editor (estudo e púlpito), sugestão de versículo e Modo Púlpito.
import * as outline from './outline.js';
import * as bible from './bible.js';
import * as sug from './suggest.js';
import * as pdf from './pdf.js';
import { S, go, saveStatus, clearSaveStatus, bindPopups, paintMarks, showVerse, saveSettings } from './ui.js';
import { $, $$, esc, debounce, openSheet, ask, promptText, toast, fmtDate, norm, copyText } from './util.js';

// =====================================================================
// Lista
// =====================================================================
let filter = { q: '', f: 'todos' };
export async function list(view) {
  const all = await outline.list();
  const draw = () => {
    const q = norm(filter.q);
    const items = all.filter((o) => (filter.f === 'arq' ? o.arquivado : !o.arquivado))
      .filter((o) => filter.f === 'estudo' ? o.tipo === 'estudo' : filter.f === 'pulpito' ? o.tipo === 'pulpito' : true)
      .filter((o) => !q || norm([o.titulo, o.tema, o.igreja, o.serie, o.textoBase, ...[...outline.eachTopic(o.topicos)].map((x) => outline.plain(x.t.texto))].join(' ')).includes(q));
    $('.olist', view).innerHTML = items.map((o) => `<li class="ocard" data-id="${o.id}">
        <button class="ocard-main" data-open>
          <span class="badge ${o.tipo}">${o.tipo === 'pulpito' ? 'Púlpito' : 'Estudo'}</span>
          <b>${esc(o.titulo || 'Sem título')}</b>
          <small>${[fmtDate(o.data), o.igreja, o.serie && 'Série: ' + o.serie, o.tema && 'Tema: ' + o.tema].filter(Boolean).map(esc).join(' · ')}</small>
          ${o.textoBase ? `<span class="ref">${esc(o.textoBase)}</span>` : ''}
        </button>
        <button class="icon" data-more aria-label="Mais ações">⋯</button></li>`).join('') ||
      `<li class="empty"><p>${filter.q ? 'Nada encontrado.' : filter.f === 'arq' ? 'Nenhum esboço arquivado.' : 'Nenhum esboço ainda.'}</p></li>`;
  };
  view.innerHTML = `<section class="outlines">
    <div class="row"><input class="inp grow" type="search" placeholder="Buscar por título, tema, igreja, série, texto…" value="${esc(filter.q)}"></div>
    <div class="seg">${[['todos', 'Todos'], ['estudo', 'Estudo'], ['pulpito', 'Púlpito'], ['arq', 'Arquivados']].map(([k, l]) => `<button data-f="${k}" class="${filter.f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <ul class="olist"></ul>
    <div class="fabrow"><button class="btn primary" data-new="estudo">＋ Esboço de estudo</button><button class="btn" data-new="pulpito">＋ De púlpito</button></div></section>`;
  draw();
  $('input', view).oninput = (e) => { filter.q = e.target.value; draw(); };
  view.onclick = async (e) => {
    const f = e.target.closest('[data-f]'); if (f) { filter.f = f.dataset.f; $$('.seg button', view).forEach((b) => b.classList.toggle('on', b === f)); return draw(); }
    const nw = e.target.closest('[data-new]'); if (nw) return newOutline(nw.dataset.new);
    const card = e.target.closest('.ocard'); if (!card) return;
    const o = all.find((x) => x.id === card.dataset.id);
    if (e.target.closest('[data-open]')) return go('esboco-' + o.id);
    if (e.target.closest('[data-more]')) moreMenu(o, () => list(view));
  };
}

export async function newOutline(tipo) {
  const o = outline.create(tipo);
  await outline.save(o);
  go('esboco-' + o.id);
}

function moreMenu(o, refresh) {
  const s = openSheet({ title: o.titulo || 'Sem título', body: `<div class="actions">
    <button class="btn primary" data-m="pulpit">▶ Modo Púlpito</button>
    <button class="btn" data-m="dup">Duplicar</button>
    <button class="btn" data-m="arch">${o.arquivado ? 'Desarquivar' : 'Arquivar'}</button>
    <button class="btn danger" data-m="del">Excluir</button></div>` });
  s.el.onclick = async (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    s.close();
    if (m === 'pulpit') return go('pulpito-' + o.id);
    if (m === 'dup') { const c = outline.duplicate(o); await outline.save(c); toast('Esboço duplicado'); return refresh(); }
    if (m === 'arch') { o.arquivado = !o.arquivado; await outline.save(o); toast(o.arquivado ? 'Arquivado' : 'Desarquivado'); return refresh(); }
    if (m === 'del' && await ask(`Excluir “${o.titulo || 'Sem título'}” definitivamente?`, { ok: 'Excluir', danger: true })) { await outline.remove(o.id); toast('Excluído'); refresh(); }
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
        </div></details>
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
    ${isStudy ? `<h3 class="sub">Anotações gerais</h3><div class="tx notes" contenteditable="true" data-notes data-ph="Contexto, exegese, ideias soltas…">${o.notas || ''}</div>` : `<p class="tip">Dica: deixe frases curtas e palavras-chave. Os destaques e as anotações continuam aqui.</p>`}
    <h3 class="sub">Tópicos</h3>
    <ol class="topics"></ol>
    <button class="btn ghost addtopic" data-act="add">＋ Tópico</button>
  </section>
  <div class="edbar" role="toolbar" aria-label="Ferramentas do esboço">
    <button data-tool="hl"><span class="sw"></span>Destacar</button>
    <button data-tool="ref">Referência</button>
    <button data-tool="sug">Sugerir versículo</button>
    <button data-tool="b" aria-label="Negrito"><b>N</b></button>
  </div>`;

  const topicsEl = $('.topics', view);
  const renderTopics = () => {
    let n = 0;
    const li = (t, depth, idx, len) => `<li class="tp d${depth}" data-id="${t.id}">
      <div class="tp-row"><span class="num">${depth ? String.fromCharCode(97 + idx) : ++n}</span>
        <div class="tx" contenteditable="true" data-t="${t.id}" data-ph="${depth ? 'Sub-tópico' : 'Escreva o tópico…'}">${t.texto || ''}</div></div>
      <div class="tp-tools">
        <button data-op="up" aria-label="Subir" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button data-op="down" aria-label="Descer" ${idx === len - 1 ? 'disabled' : ''}>↓</button>
        ${depth === 0 ? '<button data-op="sub">＋ sub-tópico</button>' : '<button data-op="out" aria-label="Virar tópico">⇤</button>'}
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
    const tx = e.target.closest('.tx'); if (tx) syncTx(tx);
  });
  view.addEventListener('change', (e) => {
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
    if (act === 'add') { o.topicos.push(outline.newTopic()); renderTopics(); touch(); const last = $$('.tx[data-t]', view).filter((x) => !x.closest('.subs')).pop(); last?.focus(); return; }
    if (act === 'convert') return convert(o, doSave);
    if (act === 'pdf') return pdfSheet(o);
    if (act === 'more') { doSave.flush(); return moreMenu(o, () => go('esbocos')); }
    const op = e.target.closest('[data-op]');
    if (op) {
      const tid = op.closest('.tp').dataset.id; const x = outline.findTopic(o, tid); const sib = outline.siblingsOf(o, tid); const i = sib.indexOf(x.t);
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

  return () => {
    document.removeEventListener('selectionchange', onSel); document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flushNow); window.removeEventListener('lampada:flush', flushNow);
    doSave.flush(); clearSaveStatus();
  };
}

const autoGrow = (t) => { if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

// ----- Destaque: criar/editar -----
function highlightSheet(o, h, done) {
  const isNew = !h.id;
  const cur = { cor: h.cor || S.cats[0]?.cor, categoria: h.categoria || S.cats[0]?.id, titulo: h.titulo || '', anotacao: h.anotacao || '', versiculosRelacionados: h.versiculosRelacionados || '', falarSeDerTempo: !!h.falarSeDerTempo };
  const body = document.createElement('form');
  const draw = () => {
    body.innerHTML = `<p class="hl-trecho">“${esc(h.trecho)}”</p>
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
    <button class="btn" data-p="completo">PDF completo<small>com anotações dos destaques e versículos ao final</small></button></div>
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
    res.innerHTML = items.length ? items.map((it, i) => `<article class="sg-card">
        <header><span class="ref big">${esc(it.sigla)}</span><span class="tag">${esc(it.versao)}</span></header>
        <p class="sg-text">${esc(it.text)}</p><p class="sg-why">${esc(it.why)}</p>
        <button class="btn primary" data-pick="${i}">Inserir ${esc(it.sigla)}</button></article>`).join('')
      : '<p class="muted">Não encontrei versículos. Tente outras palavras.</p>';
  };
  res.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    s.close(); onPick(items[+b.dataset.pick]);
  });
  if (initial) setTimeout(() => $('form', body).requestSubmit(), 50);
}

// =====================================================================
// Modo Púlpito
// =====================================================================
const timer = { acc: 0, since: 0, running: false };
const elapsed = () => timer.acc + (timer.running ? Date.now() - timer.since : 0);
const fmtT = (ms) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export async function pulpit(view, id) {
  const o = await outline.load(id);
  if (!o) { view.innerHTML = '<p class="muted pad">Esboço não encontrado.</p>'; return; }
  document.body.classList.add('immersive');
  let hideOpt = false;
  const theme = () => S.settings.pulpitTheme;
  let n = 0;
  const li = (t, depth) => `<li class="pt d${depth}" data-id="${t.id}"><span class="num">${depth ? '' : ++n}</span><div class="ptx">${t.texto || ''}</div>
    ${t.subtopicos?.length ? `<ol>${t.subtopicos.map((s) => li(s, 1)).join('')}</ol>` : ''}</li>`;
  view.innerHTML = `<section class="pulpit" data-pt="${theme()}" style="--pf:${S.settings.pulpitFont}px">
    <header class="pl-top">
      <button class="pl-b" data-p="exit" aria-label="Sair do Modo Púlpito">✕</button>
      <span class="pl-timer"><button data-p="tt" aria-label="Iniciar ou pausar cronômetro">${fmtT(elapsed())}</button><button data-p="tr" aria-label="Zerar cronômetro">↺</button></span>
      <span class="grow"></span>
      <button class="pl-b" data-p="opt" aria-label="Ocultar trechos só se der tempo" title="Só se der tempo">⏳</button>
      <button class="pl-b" data-p="f-" aria-label="Diminuir fonte">A−</button>
      <button class="pl-b" data-p="f+" aria-label="Aumentar fonte">A+</button>
      <button class="pl-b" data-p="th" aria-label="Claro ou escuro"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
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
  bindPopups(root, () => o, { editable: false });

  const tops = () => $$('.pt', root);
  let cur = null;
  const setCur = (el, scroll) => {
    if (cur) cur.classList.remove('cur'); cur = el; if (el) el.classList.add('cur');
    if (el && scroll) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const onScroll = () => {
    const y = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3; let best = null;
    for (const t of tops()) { const r = t.getBoundingClientRect(); if (r.top <= y) best = t; else break; }
    if (best !== cur) setCur(best || tops()[0]);
  };
  let raf = 0; const sc = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); };
  scroller.addEventListener('scroll', sc, { passive: true });
  setCur(tops()[0]);
  const step = (d) => { const all = tops(); const i = Math.max(0, all.indexOf(cur)); const nx = all[Math.min(all.length - 1, Math.max(0, i + d))]; setCur(nx, true); };

  const tbtn = $('[data-p="tt"]', root);
  const iv = setInterval(() => { tbtn.textContent = fmtT(elapsed()); }, 1000);
  tbtn.classList.toggle('run', timer.running);

  root.addEventListener('click', (e) => {
    const p = e.target.closest('[data-p]')?.dataset.p;
    if (!p) { const t = e.target.closest('.pt'); if (t && !e.target.closest('mark,.ref')) setCur(t.closest('.pt'), false); return; }
    if (p === 'exit') return history.length > 1 ? history.back() : go('esboco-' + o.id);
    if (p === 'tt') { if (timer.running) { timer.acc += Date.now() - timer.since; timer.running = false; } else { timer.since = Date.now(); timer.running = true; } tbtn.classList.toggle('run', timer.running); tbtn.textContent = fmtT(elapsed()); }
    if (p === 'tr') { timer.acc = 0; timer.since = Date.now(); tbtn.textContent = fmtT(elapsed()); }
    if (p === 'f+' || p === 'f-') { const keep = cur; S.settings.pulpitFont = Math.max(18, Math.min(56, S.settings.pulpitFont + (p === 'f+' ? 3 : -3))); root.style.setProperty('--pf', S.settings.pulpitFont + 'px'); saveSettingsLater(); keep?.scrollIntoView({ block: 'start' }); }
    if (p === 'th') { S.settings.pulpitTheme = theme() === 'dark' ? 'light' : 'dark'; root.dataset.pt = theme(); saveSettingsLater(); }
    if (p === 'opt') { hideOpt = !hideOpt; root.classList.toggle('hideopt', hideOpt); e.target.closest('button').classList.toggle('on', hideOpt); toast(hideOpt ? 'Ocultando “só se der tempo”' : 'Mostrando tudo'); }
    if (p === 'prev') step(-1);
    if (p === 'next') step(1);
  });
  // Pedal Bluetooth / teclado: setas, PageUp/PageDown, espaço
  const onKey = (e) => {
    if (document.querySelector('.overlay')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); step(1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); step(-1); }
  };
  document.addEventListener('keydown', onKey);
  // Tela sempre acesa
  let lock = null;
  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };
  const vis = () => { if (document.visibilityState === 'visible') wake(); };
  wake(); document.addEventListener('visibilitychange', vis);

  return () => {
    clearInterval(iv); scroller.removeEventListener('scroll', sc); document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', vis); try { lock?.release(); } catch {}
    document.body.classList.remove('immersive');
  };
}
const saveSettingsLater = debounce(() => saveSettings(), 400);
