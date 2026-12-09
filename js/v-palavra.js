// "Palavra para hoje": a pessoa escreve um tema ou o que está vivendo, e a Lâmpada monta uma palavra
// só com dados do app (nada é inventado): versículo principal com o trecho em volta, contexto do livro,
// palavra no original, perguntas para conversar, mais versículos e um salmo para orar.
import * as bible from './bible.js';
import * as sug from './suggest.js';
import * as store from './store.js';
import * as outline from './outline.js';
import { S, showVerse, go } from './ui.js';
import { esc, toast, copyText, todayISO, fmtDate } from './util.js';
import { isNative, nativeShareText } from './native.js';

const TEMAS = ['gratidão', 'família', 'ansiedade', 'perdão', 'fé', 'esperança', 'força', 'paz', 'oração e jejum', 'consolo', 'casamento', 'propósito'];
const SALMOS = 18;
let ultimo = null; // última palavra montada (para compartilhar e criar esboço)

const curto = (q) => (q.split(/\s+/).length <= 4 ? q.toLowerCase() : 'isso');

export async function render(view, arg) {
  const hist = (await store.get('palavras')) || [];
  view.innerHTML = `<section class="palavra">
    <p class="pl-intro">Escreva um tema ou o que você está vivendo. A Lâmpada procura na Bíblia e monta uma palavra com o texto, o contexto e perguntas para conversar.</p>
    <form class="pl-form" autocomplete="off">
      <input class="inp" name="q" maxlength="200" placeholder="Ex.: gratidão · estou num propósito de oração" aria-label="Tema da palavra">
      <button class="btn primary">Buscar palavra</button>
    </form>
    <div class="row wrap pl-temas">${TEMAS.map((t) => `<button class="chip" data-tema="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="pl-res" aria-live="polite"></div>
    ${hist.length ? `<article class="card pl-hist"><h3>Palavras recentes</h3>${hist.map((h) => `<button class="item" data-tema="${esc(h.q)}"><b>${esc(h.q)}</b><small>${esc(h.sigla)} · ${esc(fmtDate(h.data))}</small></button>`).join('')}</article>` : ''}
  </section>`;
  const form = view.querySelector('.pl-form'); const res = view.querySelector('.pl-res');
  const buscar = (q) => { q = q.trim(); if (!q) return; form.q.value = q; montar(q, res); };
  form.addEventListener('submit', (e) => { e.preventDefault(); form.q.blur(); buscar(form.q.value); });
  view.onclick = (e) => {
    const t = e.target.closest('[data-tema]'); if (t) return buscar(t.dataset.tema);
    const s = e.target.closest('[data-see]'); if (s) { const r = bible.parseRef(s.dataset.see); if (r) showVerse(r, ultimo?.versao || S.settings.version, s.dataset.see); return; }
    if (e.target.closest('[data-pl-share]')) return compartilhar();
    if (e.target.closest('[data-pl-copy]')) return ultimo && copyText(textoPalavra(ultimo));
    if (e.target.closest('[data-pl-esboco]')) return criarEsboco();
  };
  if (arg) buscar(decodeURIComponent(arg));
}

async function montar(q, res) {
  const versao = S.settings.version || 'BLIVRE';
  res.innerHTML = '<p class="muted pl-status">Procurando na Bíblia…</p>';
  const st = res.querySelector('.pl-status');
  let out;
  try { out = await sug.suggest(q, { n: 14, version: versao, onStatus: (m) => { if (st) st.textContent = m; } }); }
  catch (err) { res.innerHTML = `<p class="card warn">Não foi possível buscar agora: ${esc(err.message || err)}</p>`; return; }
  const items = out.items || [];
  if (!items.length) { res.innerHTML = '<p class="card">Não encontrei textos para isso. Tente com outras palavras, como "gratidão" ou "medo do futuro".</p>'; return; }
  const main = items[0];
  const salmo = items.find((x, i) => i > 0 && x.ref.b === SALMOS);
  const mais = items.filter((x) => x !== main && x !== salmo).slice(0, 4);
  const { b, c } = main.ref; const v = main.ref.vs[0];
  const cap = (await bible.chapter(main.versao, b, c)) || [];
  const de = Math.max(1, v - 2), ate = Math.min(cap.length, v + 2);
  const trecho = cap.slice(de - 1, ate).map((t, i) => ({ n: de + i, t }));
  const siglaTrecho = `${bible.BOOKS[b].abbr} ${c}:${de}-${ate}`;
  const tema = curto(q);
  const x = main.extra || {}; const og = x.original;
  const perguntas = [
    `O que ${main.sigla} nos ensina sobre ${tema}?`,
    'Que palavra ou expressão do texto mais chamou sua atenção? Por quê?',
    'O que muda se a gente viver isso hoje, em casa e fora dela?',
  ];
  ultimo = { q, versao: main.versao, main, salmo, mais, trecho, siglaTrecho, perguntas };
  const h = ((await store.get('palavras')) || []).filter((p) => p.q.toLowerCase() !== q.toLowerCase());
  h.unshift({ q, sigla: main.sigla, data: todayISO() }); await store.set('palavras', h.slice(0, 8));

  res.innerHTML = `<article class="card pl-main">
      <p class="pl-kicker">Palavra sobre ${esc(q)}</p>
      <blockquote class="pl-verso">“${esc(main.text)}”<cite><button class="ref" data-see="${esc(main.sigla)}">${esc(main.sigla)}</button> · ${esc(main.versao)}</cite></blockquote>
      <h4>Leia o trecho (${esc(siglaTrecho)})</h4>
      <p class="pl-trecho">${trecho.map((t) => `<span class="${t.n === v ? 'on' : ''}"><sup>${t.n}</sup>${esc(t.t)} </span>`).join('')}</p>
      <div class="sg-exp">
        <p><b>Por que este texto:</b> ${esc(main.why)}</p>
        ${x.contexto ? `<p><b>Contexto:</b> ${esc(x.contexto)}</p>` : ''}
        ${og ? `<p><b>No ${og.heb ? 'hebraico' : 'grego'}:</b> <i>${esc(og.tr)}</i> (${esc(og.strong)}), “${esc(og.gloss)}” <span class="muted">(sentido em inglês)</span>${og.n ? `, aparece ${og.n} vez${og.n > 1 ? 'es' : ''} na Bíblia` : ''}.</p>` : ''}
        ${x.veja?.length ? `<p><b>Veja também:</b> ${x.veja.map((r) => `<button class="ref" data-see="${esc(r)}">${esc(r)}</button>`).join(' ')}</p>` : ''}
      </div>
    </article>
    <article class="card"><h3>Para conversar</h3><ol class="pl-perg">${perguntas.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></article>
    ${mais.length ? `<article class="card"><h3>Mais textos sobre ${esc(tema)}</h3>${mais.map((m) => `<div class="pl-mais"><button class="ref" data-see="${esc(m.sigla)}">${esc(m.sigla)}</button> <span>${esc(m.text)}</span></div>`).join('')}</article>` : ''}
    ${salmo ? `<article class="card pl-ore"><h3>Ore com a Palavra</h3><blockquote class="pl-verso sm">“${esc(salmo.text)}”<cite><button class="ref" data-see="${esc(salmo.sigla)}">${esc(salmo.sigla)}</button></cite></blockquote><p class="small muted">Leia o salmo em voz alta e continue a oração com as suas palavras.</p></article>` : ''}
    <div class="row wrap pl-acoes">
      <button class="btn primary" data-pl-share>Compartilhar</button>
      <button class="btn" data-pl-copy>Copiar</button>
      <button class="btn ghost" data-pl-esboco>Criar esboço com este tema</button>
    </div>
    <p class="small muted">Textos e dados vêm da Bíblia e dos estudos que estão no app; nada é inventado pela IA.</p>`;
  res.querySelector('.pl-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function textoPalavra(p) {
  const m = p.main; const x = m.extra || {};
  return [
    `*Palavra sobre ${p.q}*`, '',
    `“${m.text}” (${m.sigla}, ${m.versao})`, '',
    `Leia o trecho: ${p.siglaTrecho}`,
    x.contexto ? `Contexto: ${x.contexto}` : '', '',
    '*Para conversar*', ...p.perguntas.map((q, i) => `${i + 1}. ${q}`), '',
    p.mais.length ? `*Mais textos:* ${p.mais.map((t) => t.sigla).join(', ')}` : '',
    p.salmo ? `*Ore com a Palavra:* “${p.salmo.text}” (${p.salmo.sigla})` : '', '',
    '— Lâmpada',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
}

async function compartilhar() {
  if (!ultimo) return;
  const t = textoPalavra(ultimo);
  if (isNative && nativeShareText('Palavra sobre ' + ultimo.q, t)) return;
  try { if (navigator.share) { await navigator.share({ title: 'Palavra sobre ' + ultimo.q, text: t }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  copyText(t);
}

async function criarEsboco() {
  if (!ultimo) return;
  const p = ultimo;
  const titulo = p.q.charAt(0).toUpperCase() + p.q.slice(1);
  const o = outline.create('estudo', { titulo, tema: p.q, textoBase: p.main.sigla, versao: p.versao, topicos: [] });
  for (const it of [p.main, ...p.mais, ...(p.salmo ? [p.salmo] : [])]) {
    const r = outline.addReference(o, it.ref, it.sigla, it.versao);
    const t = outline.newTopic(`${outline.refChip(r)} `);
    o.topicos.push(t);
  }
  await outline.save(o);
  toast('Esboço criado com os textos da palavra');
  go('esboco-' + o.id);
}
