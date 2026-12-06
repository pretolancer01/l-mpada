import { isNative, nativePrint } from './native.js';
// Exportar esboço em PDF pelo diálogo de impressão do sistema ("Salvar como PDF").
// limpo: sem popups/anotações. completo: anotações dos destaques e versículos ao final.
import * as bible from './bible.js';
import { esc, fmtDate } from './util.js';
import { eachTopic, presentIds, plain } from './outline.js';
import { S } from './ui.js';
const S_nome = () => S.settings?.nome || '';

export async function buildPrint(o, mode, cats) {
  const { hs, rs } = presentIds(o);
  const hNum = new Map(hs.map((id, i) => [id, i + 1]));
  const renderText = (html) => {
    const d = document.createElement('div'); d.innerHTML = html || '';
    for (const m of d.querySelectorAll('mark')) {
      const h = o.destaques.find((x) => x.id === m.dataset.h);
      const s = document.createElement('strong');
      s.textContent = m.textContent;
      if (mode === 'completo' && h) { const sup = document.createElement('sup'); sup.textContent = hNum.get(h.id) || ''; s.append(sup); s.style.background = h.cor; }
      m.replaceWith(s);
    }
    for (const r of d.querySelectorAll('.ref')) { const s = document.createElement('span'); s.className = 'pref'; s.textContent = r.textContent; r.replaceWith(s); }
    return d.innerHTML;
  };
  const meta = [o.data && fmtDate(o.data), o.igreja, o.tema && 'Tema: ' + o.tema, o.serie && 'Série: ' + o.serie].filter(Boolean).map(esc).join(' · ');
  let html = `<article class="pdoc"><h1>${esc(o.titulo || 'Sem título')}</h1>
    <p class="pmeta">${o.textoBase ? `<b>Texto-base: ${esc(o.textoBase)}</b> · ` : ''}${meta}</p>`;
  if (o.tipo === 'estudo' && plain(o.notas)) html += `<div class="pnotes">${renderText(o.notas)}</div>`;
  html += '<ol class="ptopics">';
  const walk = (ts) => ts.map((t) => `<li>${renderText(t.texto)}${t.subtopicos?.length ? `<ol type="a">${walk(t.subtopicos)}</ol>` : ''}</li>`).join('');
  html += walk(o.topicos) + '</ol>';

  if (mode === 'completo') {
    const notes = hs.map((id) => o.destaques.find((h) => h.id === id)).filter(Boolean);
    if (notes.length) {
      html += '<h2>Anotações dos destaques</h2><ol class="pnotes-list">';
      for (const h of notes) {
        const cat = cats.find((c) => c.id === h.categoria);
        html += `<li><b>${esc(h.titulo || h.trecho)}</b> <span class="pcat" style="background:${esc(h.cor)}">${esc(cat?.nome || '')}</span>
          ${h.falarSeDerTempo ? '<em> (só falar se der tempo)</em>' : ''}<br>“${esc(h.trecho)}”${h.anotacao ? `<br>${esc(h.anotacao).replace(/\n/g, '<br>')}` : ''}
          ${h.versiculosRelacionados ? `<br><small>Ver também: ${esc(h.versiculosRelacionados)}</small>` : ''}</li>`;
      }
      html += '</ol>';
    }
    const refs = [];
    const base = bible.parseRef(o.textoBase);
    if (base) refs.push({ sigla: o.textoBase, ref: base, versao: o.versao });
    for (const id of rs) { const r = o.referencias.find((x) => x.id === id); if (r) refs.push({ sigla: r.sigla, ref: { b: r.livro, c: r.capitulo, vs: r.versiculos }, versao: r.versao }); }
    if (refs.length) {
      html += '<h2>Versículos citados</h2>';
      for (const x of refs) {
        let vs = await bible.verses(x.versao, x.ref).catch(() => null); let ver = x.versao;
        if (!vs) { vs = await bible.verses('BLIVRE', x.ref); ver = 'BLIVRE'; }
        html += `<p class="pverse"><b>${esc(x.sigla)}</b> (${esc(ver)}) — ${esc((vs || []).map((v) => (x.ref.vs.length > 1 ? v.n + ' ' : '') + v.t).join(' '))}</p>`;
      }
    }
  }
  if (mode === 'meia') html = `<style>@page{size:A5;margin:10mm 11mm}</style>` + html.replace('<article class="pdoc">', '<article class="pdoc a5">');
  html += `<footer class="pfoot">${S_nome() ? esc(S_nome()) + ' · ' : ''}Lâmpada · ${mode === 'completo' ? 'versão completa' : mode === 'meia' ? 'meia folha' : 'versão limpa'}${o.tipo === 'pulpito' ? ' · esboço de púlpito' : ' · esboço de estudo'}<br>
    <small>Textos bíblicos: Bíblia Livre (BLIVRE), CC BY 4.0 BR · Almeida Revista e Corrigida 1911, domínio público.${o.versao === 'ACF' || /\bACF\b/.test(html) ? '<br>Almeida Corrigida Fiel (ACF) © 1994, 1995, 2007, 2011 Sociedade Bíblica Trinitariana do Brasil (SBTB). Todos os direitos reservados. Texto bíblico utilizado com autorização.' : ''}</small></footer></article>`;
  return html;
}

// Retorna true se abriu o diálogo de impressão
export async function printOutline(o, mode, cats) {
  const holder = document.getElementById('print');
  holder.innerHTML = await buildPrint(o, mode, cats);
  if (isNative) return nativePrint((o.titulo || 'esboco') + (mode === 'completo' ? ' - completo' : ''));
  const sandboxed = (() => { try { return window.self !== window.top; } catch { return true; } })();
  if (sandboxed) return false;
  const t = document.title; document.title = (o.titulo || 'esboco') + (mode === 'completo' ? ' - completo' : '');
  window.print();
  setTimeout(() => { document.title = t; }, 500);
  return true;
}

export function outlineAsText(o) {
  const lines = [o.titulo || 'Sem título', o.textoBase ? 'Texto-base: ' + o.textoBase : '', ''];
  for (const { t, depth } of eachTopic(o.topicos)) lines.push('  '.repeat(depth) + (depth ? '- ' : '• ') + plain(t.texto));
  return lines.filter((l, i) => l || i === 2).join('\n');
}

// Resumo para a igreja (WhatsApp): título, texto-base, tópicos e versículos. Sem anotações pessoais.
export function summaryText(o) {
  const inline = (html) => {
    const d = document.createElement('div'); d.innerHTML = (html || '').replace(/<br\s*\/?>/gi, ' ');
    for (const m of d.querySelectorAll('mark')) m.replaceWith('*' + m.textContent.trim() + '*'); // palavra-chave em negrito
    return d.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').replace(/\s+·\s*$/, '').trim();
  };
  const L = [`*${o.titulo || 'Mensagem'}*`];
  if (o.textoBase) L.push(`📖 Texto-base: ${o.textoBase}`);
  const meta = [o.data && fmtDate(o.data), o.igreja, o.serie && 'Série: ' + o.serie].filter(Boolean).join(' · ');
  if (meta) L.push(meta);
  L.push('');
  o.topicos.forEach((t, i) => {
    const tx = inline(t.texto); if (tx) L.push(`${i + 1}. ${tx}`);
    (t.subtopicos || []).forEach((s, k) => { const st = inline(s.texto); if (st) L.push(`   ${String.fromCharCode(97 + k)}) ${st}`); });
  });
  const { rs } = presentIds(o);
  const siglas = [...new Set(rs.map((id) => o.referencias.find((r) => r.id === id)?.sigla).filter(Boolean))];
  if (siglas.length) L.push('', `Versículos: ${siglas.join(', ')}`);
  L.push('', S_nome() ? `— ${S_nome()}` : '', '_Preparado no Lâmpada_');
  return L.filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
