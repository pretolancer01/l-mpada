import { isNative, nativeCopy, nativeShareFile } from './native.js';
// Utilidades gerais da interface (sem dependências externas)
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function debounce(fn, ms) {
  let t, pending = null;
  const d = (...a) => { clearTimeout(t); pending = a; t = setTimeout(() => { const x = pending; pending = null; fn(...x); }, ms); };
  d.flush = () => { clearTimeout(t); if (pending) { const x = pending; pending = null; fn(...x); } }; // só grava se houver mudança
  return d;
}

// Remove acentos e baixa a caixa (para busca)
export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
export function hhmm(date = new Date()) {
  return date.toLocaleTimeString(document.documentElement.lang || 'pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function toast(msg, ms = 2200) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- Janelas (popup / folha inferior) ----------
// Guarda a posição de rolagem do conteúdo de fundo e devolve exatamente ao mesmo ponto ao fechar.
const stack = [];
// Botão "voltar" do Android fecha a janela aberta (e não sai da tela).
// Enquanto houver janelas abertas existe UMA entrada extra no histórico; ela é devolvida quando a última fecha.
let ignorePop = 0, entry = false, backTimer = 0; const waiters = [];
const settle = () => { if (!ignorePop && !backTimer) waiters.splice(0).forEach((r) => r()); };
window.addEventListener('popstate', () => {
  if (ignorePop > 0) { ignorePop--; settle(); return; }
  if (!entry) return;
  entry = false;
  const top = stack[stack.length - 1]; if (top) top({ fromPop: true });
  if (stack.length) { try { history.pushState({ sheet: true }, ''); entry = true; } catch {} } // ainda há janela aberta por baixo
});
function releaseEntry() { // chamado quando a última janela fecha pela interface
  clearTimeout(backTimer);
  backTimer = setTimeout(() => {
    backTimer = 0;
    if (!stack.length && entry) { entry = false; ignorePop++; history.back(); } else settle();
  }, 0); // se outra janela abrir em seguida (ex.: menu → confirmação), a entrada é reaproveitada
}
// Espera o histórico assentar antes de navegar (evita corrida entre history.back() e a troca de tela)
export const historySettled = () => new Promise((r) => (ignorePop > 0 || backTimer ? waiters.push(r) : r()));
export function openSheet({ title = '', body = '', cls = '', onClose, wide = false } = {}) {
  const scroller = $('#view');
  const saved = { top: scroller ? scroller.scrollTop : 0, focus: document.activeElement };
  if (saved.focus && saved.focus.blur && saved.focus.isContentEditable) saved.focus.blur();
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<div class="sheet ${cls} ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="sheet-h"><h2>${esc(title)}</h2><button class="x" aria-label="Fechar">✕</button></header>
      <div class="sheet-b"></div></div>`;
  const b = $('.sheet-b', wrap);
  if (typeof body === 'string') b.innerHTML = body; else b.append(body);
  const claim = () => { if (!entry && wrap.isConnected) { try { history.pushState({ sheet: true }, ''); entry = true; } catch {} } };
  const close = (how = {}) => {
    if (!wrap.isConnected) return;
    wrap.remove();
    if (how.fromNav) entry = false; // a troca de tela já mudou o histórico
    else if (!how.fromPop) releaseEntry(); // agenda já: quem navegar em seguida espera o histórico assentar
    const i = stack.indexOf(close); if (i >= 0) stack.splice(i, 1);
    if (scroller) scroller.scrollTop = saved.top;
    requestAnimationFrame(() => { if (scroller) scroller.scrollTop = saved.top; });
    onClose && onClose();
  };
  $('.x', wrap).onclick = () => close();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  document.body.append(wrap);
  stack.push(close);
  // Se um "voltar" ainda está a caminho (janela anterior acabou de fechar), espera ele terminar antes de criar a entrada
  if (!entry) { if (ignorePop > 0) waiters.push(claim); else claim(); }
  requestAnimationFrame(() => wrap.classList.add('on'));
  return { el: b, root: wrap, close: () => close() };
}
export const closeTopSheet = (fromNav = false) => { const c = stack[stack.length - 1]; if (c) { c({ fromNav }); return true; } return false; };
export const sheetOpen = () => stack.length > 0;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTopSheet(); });

// Confirmação dentro da página (confirm() é bloqueado em alguns ambientes)
export function ask(message, { ok = 'Confirmar', cancel = 'Cancelar', danger = false } = {}) {
  return new Promise((res) => {
    let done = false;
    const s = openSheet({ title: 'Confirmar', body: `<p class="lead">${esc(message)}</p>
      <div class="row end"><button class="btn ghost" data-a="n">${esc(cancel)}</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-a="y">${esc(ok)}</button></div>`,
      onClose: () => { if (!done) res(false); } });
    s.el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      done = true; res(a === 'y'); s.close();
    });
  });
}

export function promptText(title, { value = '', placeholder = '', ok = 'OK', multiline = false, password = false } = {}) {
  return new Promise((res) => {
    let done = false;
    const field = multiline
      ? `<textarea class="inp" rows="4" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
      : `<input class="inp" ${password ? 'type="password" autocomplete="new-password"' : ''} value="${esc(value)}" placeholder="${esc(placeholder)}">`;
    const s = openSheet({ title, body: `<form>${field}<div class="row end"><button class="btn primary">${esc(ok)}</button></div></form>`,
      onClose: () => { if (!done) res(null); } });
    const f = $('form', s.el); const i = $('.inp', s.el);
    setTimeout(() => i.focus(), 50);
    f.onsubmit = (e) => { e.preventDefault(); done = true; res(i.value.trim()); s.close(); };
  });
}

export async function copyText(t) {
  if (isNative && nativeCopy(t)) { toast('Copiado'); return; }
  try { await navigator.clipboard.writeText(t); toast('Copiado'); }
  catch { toast('Não foi possível copiar aqui'); }
}

export const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'arquivo';

// Compartilha um arquivo (Android: Drive, Gmail, WhatsApp…) ou baixa, se o aparelho não permitir
export async function shareFile(name, text, title = 'Lâmpada', type = 'application/json') {
  if (isNative && nativeShareFile(name, type, String(text))) return 'shared';
  const file = new File([text], name, { type });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return 'shared'; }
  } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Arquivo salvo em Downloads'); return 'download';
  } catch { toast('Não foi possível salvar o arquivo aqui'); return 'fail'; }
}
