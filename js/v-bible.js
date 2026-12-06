// Tela Bíblia: leitura, versões, busca, favoritos, histórico, comparar e inserir no esboço.
import * as bible from './bible.js';
import { S, saveSettings, isFav, toggleFav, pushHistory, insertIntoOutline, go, showXrefs, showOriginal, vnote, setVNote, VCOLORS, showIntro } from './ui.js';
import { $, esc, openSheet, toast, copyText, debounce } from './util.js';

export async function render(view) {
  const { pos } = S.settings;
  const ver = S.settings.version;
  const b = Math.min(65, Math.max(0, pos.b)); const c = Math.max(1, Math.min(bible.chapterCount(b), pos.c));
  const st = await bible.status(ver);
  const avail = await bible.available();
  view.innerHTML = `<section class="bible">
    <div class="bar sticky">
      <button class="btn pick" data-a="pick" aria-label="Escolher livro e capítulo">${esc(bible.BOOKS[b].name)} ${c} ▾</button>
      <select class="inp vsel" aria-label="Versão">${bible.VERSIONS.map((v) => `<option value="${v.id}" ${v.id === ver ? 'selected' : ''}>${v.id}</option>`).join('')}</select>
      <button class="icon" data-a="search" aria-label="Buscar"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button>
      <button class="icon" data-a="lists" aria-label="Favoritos e histórico">★</button>
    </div>
    <div class="fontrow"><button class="icon sm" data-a="f-">A−</button><button class="icon sm" data-a="f+">A+</button><span class="muted small">${esc(bible.versionInfo(ver).name)}</span></div>
    <article class="reader" style="--fs:${S.settings.bibleFont}px">${st === 'missing' ? missing(ver) : '<p class="muted">Carregando…</p>'}</article>
    <div class="row between chnav"><button class="btn ghost" data-a="prev">‹ Anterior</button><button class="btn ghost" data-a="next">Próximo ›</button></div>
    ${bible.versionInfo(ver).kind === 'bundled' ? `<p class="credit">${esc(bible.versionInfo(ver).license)}</p>` : ''}
  </section>`;
  const reader = $('.reader', view);
  if (st !== 'missing') {
    let ch = null;
    try { ch = await bible.chapter(ver, b, c); } catch (e) { reader.innerHTML = `<p class="muted">Não foi possível carregar: ${esc(e.message)}</p>`; }
    if (ch) {
      reader.innerHTML = `<div class="chead"><h2>${esc(bible.BOOKS[b].name)} ${c}</h2><button class="btn sm ghost" data-a="intro">Sobre o livro</button></div>` + ch.map((t, i) => {
        const n = vnote(b, c, i + 1);
        return `<p class="v ${isFav(b, c, i + 1, ver) ? 'fav' : ''} ${pos.hl === i + 1 ? 'hl' : ''} ${n?.cor ? 'gr' : ''}" data-v="${i + 1}" ${n?.cor ? `style="--vc:${esc(n.cor)}"` : ''}><sup>${i + 1}</sup>${esc(t)}${n?.nota ? '<span class="vn" aria-label="tem nota">✎</span>' : ''}</p>`;
      }).join('');
      pushHistory(b, c, ver);
      if (pos.hl) { const el = $(`[data-v="${pos.hl}"]`, reader); if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 30); delete S.settings.pos.hl; saveSettings(); }
    } else if (!reader.querySelector('p')) reader.innerHTML = missing(ver);
  }

  const goTo = (nb, nc) => { S.settings.pos = { b: nb, c: nc }; saveSettings(); render(view); $('#view').scrollTop = 0; };
  view.onclick = async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'pick') return picker(goTo);
    if (a === 'search') return search(goTo);
    if (a === 'lists') return lists(goTo);
    if (a === 'f+' || a === 'f-') { S.settings.bibleFont = Math.max(14, Math.min(34, S.settings.bibleFont + (a === 'f+' ? 2 : -2))); saveSettings(); reader.style.setProperty('--fs', S.settings.bibleFont + 'px'); return; }
    if (a === 'prev') { if (c > 1) goTo(b, c - 1); else if (b > 0) goTo(b - 1, bible.chapterCount(b - 1)); return; }
    if (a === 'next') { if (c < bible.chapterCount(b)) goTo(b, c + 1); else if (b < 65) goTo(b + 1, 1); return; }
    if (a === 'useblivre') { S.settings.version = 'BLIVRE'; saveSettings(); return render(view); }
    if (a === 'cfg') return go('ajustes');
    if (a === 'intro') return showIntro(b);
    const v = e.target.closest('.v');
    if (v) verseActions(b, c, +v.dataset.v, ver, v);
  };
  $('.vsel', view).onchange = (e) => { S.settings.version = e.target.value; saveSettings(); render(view); };
}

const missing = (ver) => {
  const v = bible.versionInfo(ver);
  return `<div class="card warn"><h3>${esc(v.name)} não está instalada</h3>
    <p>Esta tradução tem direitos autorais (${esc(v.owner)}). O app não inclui o texto sem licença.
    Você pode importar um arquivo licenciado ou conectar uma API autorizada em <b>Ajustes › Versões</b>.</p>
    <div class="row wrap"><button class="btn primary" data-a="useblivre">Ler na Bíblia Livre</button><button class="btn ghost" data-a="cfg">Abrir Ajustes</button></div></div>`;
};

function picker(goTo) {
  const body = document.createElement('div');
  const books = () => {
    body.innerHTML = `<h3 class="sub">Antigo Testamento</h3><div class="grid books">${bible.BOOKS.filter((x) => !x.nt).map((x) => `<button data-b="${x.i}" title="${esc(x.name)}">${esc(x.abbr)}</button>`).join('')}</div>
      <h3 class="sub">Novo Testamento</h3><div class="grid books">${bible.BOOKS.filter((x) => x.nt).map((x) => `<button data-b="${x.i}" title="${esc(x.name)}">${esc(x.abbr)}</button>`).join('')}</div>`;
  };
  books();
  const s = openSheet({ title: 'Livro e capítulo', body });
  body.onclick = (e) => {
    const bb = e.target.closest('[data-b]');
    if (bb) {
      const b = +bb.dataset.b; const n = bible.chapterCount(b);
      body.innerHTML = `<button class="btn ghost" data-back>‹ Livros</button><h3 class="sub">${esc(bible.BOOKS[b].name)}</h3>
        <div class="grid chs">${Array.from({ length: n }, (_, i) => `<button data-c="${i + 1}" data-bk="${b}">${i + 1}</button>`).join('')}</div>`;
      return;
    }
    if (e.target.closest('[data-back]')) return books();
    const cc = e.target.closest('[data-c]');
    if (cc) { s.close(); goTo(+cc.dataset.bk, +cc.dataset.c); }
  };
}

function search(goTo) {
  const body = document.createElement('div');
  body.innerHTML = `<form class="row"><input class="inp grow" name="q" placeholder="Jo 3:16, Tg 2 ou uma palavra" autocomplete="off" enterkeyhint="search"><button class="btn primary">Buscar</button></form>
    <p class="muted small">Referência abre o capítulo. Palavras buscam em ${esc(S.settings.version)}.</p><div class="results"></div>`;
  const s = openSheet({ title: 'Buscar na Bíblia', body });
  const inp = $('input', body); setTimeout(() => inp.focus(), 60);
  $('form', body).onsubmit = async (e) => {
    e.preventDefault();
    const q = inp.value.trim(); if (!q) return;
    const ref = bible.parseRef(q);
    if (ref) { s.close(); S.settings.pos = { b: ref.b, c: ref.c, hl: ref.vs[0] || 0 }; saveSettings(); go('biblia'); return; }
    const ver = (await bible.status(S.settings.version)) === 'missing' ? 'BLIVRE' : S.settings.version;
    const res = await bible.searchWords(ver, q);
    const rx = new RegExp(q.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi');
    $('.results', body).innerHTML = res.length ? `<p class="small muted">${res.length >= 150 ? '150+' : res.length} resultado(s)</p>` + res.map((r) => `<button class="item" data-b="${r.b}" data-c="${r.c}" data-v="${r.v}"><b>${bible.fmtRef({ b: r.b, c: r.c, vs: [r.v] })}</b><span>${esc(r.t).replace(rx, (m) => `<em>${m}</em>`)}</span></button>`).join('') : '<p class="muted">Nada encontrado.</p>';
  };
  body.addEventListener('click', (e) => {
    const it = e.target.closest('.item'); if (!it) return;
    s.close(); S.settings.pos = { b: +it.dataset.b, c: +it.dataset.c, hl: +it.dataset.v }; saveSettings(); go('biblia');
  });
}

function lists(goTo) {
  const body = document.createElement('div');
  const tab = (which) => {
    const favs = S.favorites; const hist = S.history;
    body.innerHTML = `<div class="seg"><button class="${which === 'f' ? 'on' : ''}" data-tab="f">Favoritos (${favs.length})</button><button class="${which === 'h' ? 'on' : ''}" data-tab="h">Histórico</button></div>` +
      (which === 'f'
        ? (favs.map((f) => `<button class="item" data-b="${f.ref.b}" data-c="${f.ref.c}" data-v="${f.ref.vs[0]}" data-ver="${f.versao}"><b>★ ${esc(f.sigla)}</b><small>${esc(f.versao)}</small></button>`).join('') || '<p class="muted">Toque num versículo e escolha “Favoritar”.</p>')
        : (hist.map((h) => `<button class="item" data-b="${h.b}" data-c="${h.c}" data-ver="${h.versao}"><b>${esc(bible.BOOKS[h.b].name)} ${h.c}</b><small>${esc(h.versao)} · ${new Date(h.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></button>`).join('') || '<p class="muted">Nenhuma leitura ainda.</p>'));
  };
  tab('f');
  const s = openSheet({ title: 'Favoritos e histórico', body });
  body.onclick = (e) => {
    const t = e.target.closest('[data-tab]'); if (t) return tab(t.dataset.tab);
    const it = e.target.closest('.item'); if (!it) return;
    s.close(); S.settings.version = it.dataset.ver || S.settings.version; S.settings.pos = { b: +it.dataset.b, c: +it.dataset.c, hl: +it.dataset.v || 0 }; saveSettings(); go('biblia');
  };
}

async function verseActions(b, c, v, ver, el) {
  const ref = { b, c, vs: [v] }; const sigla = bible.fmtRef(ref);
  const fav = isFav(b, c, v, ver);
  const n = vnote(b, c, v) || { cor: '', nota: '' };
  const body = `<p class="vp-text">${esc(el.textContent.replace(/^\d+/, '').replace(/✎$/, ''))}</p>
    <div class="vmark"><span class="small muted">Grifar</span>${['', ...VCOLORS].map((cor) => `<button class="vdot ${n.cor === cor ? 'on' : ''}" data-cor="${cor}" style="--c:${cor || 'transparent'}" aria-label="${cor ? 'Grifar com esta cor' : 'Sem grifo'}">${cor ? '' : '∅'}</button>`).join('')}</div>
    <label class="small">Minha nota neste versículo<textarea class="inp" rows="2" data-nota placeholder="Escreva uma observação; ela aparece sempre que você ler este texto">${esc(n.nota)}</textarea></label>
    <div class="actions">
      <button class="btn" data-x="fav">${fav ? '★ Remover dos favoritos' : '☆ Favoritar'}</button>
      <button class="btn" data-x="cmp">⇆ Comparar versões</button>
      <button class="btn primary" data-x="ins">＋ Inserir no esboço</button>
      <button class="btn" data-x="xref">Referências cruzadas</button>
      <button class="btn" data-x="orig">Grego / hebraico</button>
      <button class="btn ghost" data-x="copy">Copiar</button></div>`;
  const s = openSheet({ title: `${sigla} · ${ver}`, body, cls: 'pop' });
  const ta = s.el.querySelector('[data-nota]');
  const repaint = () => { const m = vnote(b, c, v); el.classList.toggle('gr', !!m?.cor); el.style.setProperty('--vc', m?.cor || ''); el.querySelector('.vn')?.remove(); if (m?.nota) el.insertAdjacentHTML('beforeend', '<span class="vn" aria-label="tem nota">✎</span>'); };
  ta.addEventListener('input', debounce(async () => { await setVNote(b, c, v, { nota: ta.value }); repaint(); }, 400));
  s.el.onclick = async (e) => {
    const dot = e.target.closest('[data-cor]');
    if (dot) { await setVNote(b, c, v, { cor: dot.dataset.cor }); s.el.querySelectorAll('.vdot').forEach((d) => d.classList.toggle('on', d === dot)); repaint(); return; }
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'fav') { const on = await toggleFav(b, c, v, ver); el.classList.toggle('fav', on); toast(on ? 'Favoritado' : 'Removido dos favoritos'); s.close(); }
    if (x === 'cmp') { s.close(); compare(ref, ver); }
    if (x === 'ins') { s.close(); insertIntoOutline(ref, ver); }
    if (x === 'xref') showXrefs(ref, ver);
    if (x === 'orig') showOriginal(ref);
    if (x === 'copy') copyText(`${sigla} (${ver}) ${el.textContent.replace(/^\d+/, '')}`);
  };
}

export async function compare(ref, ver) {
  const avail = await bible.available();
  const others = avail.filter((x) => x !== ver);
  const body = document.createElement('div');
  const draw = async (other) => {
    const a = await bible.verses(ver, ref).catch(() => null);
    const bb = other ? await bible.verses(other, ref).catch(() => null) : null;
    body.innerHTML = `<div class="cmp">
      <div><span class="tag">${esc(ver)}</span><p>${esc(a?.[0]?.t || '—')}</p></div>
      <div>${others.length ? `<select class="inp">${others.map((o) => `<option ${o === other ? 'selected' : ''}>${o}</option>`).join('')}</select><p>${esc(bb?.[0]?.t || '—')}</p>`
        : '<p class="muted">Só há uma versão instalada. Importe outra versão (licenciada ou um arquivo seu) em <b>Ajustes › Versões</b> para comparar.</p>'}</div></div>`;
    const sel = $('select', body); if (sel) sel.onchange = (e) => draw(e.target.value);
  };
  openSheet({ title: 'Comparar ' + bible.fmtRef(ref), body, wide: true });
  draw(others[0]);
}
