import { isNative } from './native.js';
// Inicialização e navegação (rotas por #hash).
import * as bible from './bible.js';
import * as store from './store.js';
import { S, loadState } from './ui.js';
import * as vb from './v-bible.js';
import * as vo from './v-outline.js';
import * as vm from './v-misc.js';
import * as sug from './suggest.js';
import { setLang } from './i18n.js';
import { $, $$, closeTopSheet, sheetOpen, toast, openSheet, esc } from './util.js';

const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));

const ROUTES = {
  inicio: { title: 'Lâmpada', tab: 'inicio', run: vm.home },
  biblia: { title: 'Bíblia', tab: 'biblia', run: vb.render },
  plano: { title: 'Plano de leitura', tab: 'plano', run: vm.readingPlan },
  esbocos: { title: 'Esboços', tab: 'esbocos', run: vo.list },
  ajustes: { title: 'Ajustes', tab: 'ajustes', run: vm.settings },
  esboco: { title: 'Esboço', tab: 'esbocos', run: vo.editor, back: 'esbocos' },
  pulpito: { title: 'Modo Púlpito', tab: 'esbocos', run: vo.pulpit },
  palavra: { title: 'Palavra para hoje', tab: 'inicio', run: (v, a) => import('./v-palavra.js').then((m) => m.render(v, a)), back: 'inicio' },
};

let cleanup = null;
async function route() {
  while (sheetOpen()) closeTopSheet(true);
  const raw = (location.hash || '#inicio').slice(1);
  const m = raw.match(/^(esboco|pulpito|palavra)-(.+)$/);
  const name = m ? m[1] : (ROUTES[raw] ? raw : 'inicio');
  const r = ROUTES[name];
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  const view = $('#view');
  view.onclick = view.onchange = null;
  const fresh = view.cloneNode(false); view.replaceWith(fresh); // remove ouvintes da tela anterior
  $('#ttl').textContent = r.title;
  $('#back').hidden = !r.back;
  $('#back').dataset.to = r.back || '';
  $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === r.tab));
  fresh.scrollTop = 0;
  try { cleanup = (await r.run(fresh, m ? m[2] : undefined)) || null; }
  catch (e) { console.error(e); fresh.innerHTML = `<p class="pad">Algo deu errado: ${e.message}</p>`; }
}

async function boot() {
  // Link de divulgação: ...#instalar abre o guia de instalação (ícone no iPhone, APK no Android)
  const pediuInstalar = location.hash === '#instalar';
  if (pediuInstalar) history.replaceState(null, '', location.pathname + '#inicio');
  await Promise.all([loadState(), bible.init()]);
  setLang(S.settings.lang || 'pt');
  document.documentElement.classList.toggle('native', isNative);
  $('#boot')?.remove();
  import('./outline.js').then((m) => m.purgeTrash()).catch(() => {});
  // A Bíblia completa (para busca e IA) é preparada só quando o aparelho estiver ocioso; a leitura usa um livro por vez
  setTimeout(() => idle(() => sug.warmup()), 2000); // prepara busca e sugestões no processo paralelo
  // Google Drive: sincroniza ao abrir e depois de editar (se o pastor ativou e já entrou nesta sessão)
  if (!isNative) import('./gdrive.js').then((g) => {
    g.autoSync(3000);
    window.addEventListener('hashchange', () => g.autoSync());
    window.addEventListener('lampada:synced', async (e) => { await loadState(); toast(`Sincronizado com o Drive: ${e.detail.novos} novos, ${e.detail.atualizados} atualizados`); if (/^#(inicio|esbocos)?$/.test(location.hash)) route(); });
  }).catch(() => {});
  store.askPersist();
  setTimeout(() => import('./contador.js').then((c) => c.contar(S.settings.contador !== false)).catch(() => {}), 8000);
  $('#back').onclick = () => { history.length > 1 ? history.back() : (location.hash = $('#back').dataset.to); };
  window.addEventListener('hashchange', route);
  await route();
  import('./instalar.js').then((m) => {
    // iPhone/Android no navegador: primeiro o guia de instalação (o ícone guarda os dados à parte do navegador)
    if (m.wanted({ forcar: pediuInstalar }) && (pediuInstalar || m.isIOS)) { m.mostrar(); if (m.isIOS || pediuInstalar) return; }
    else if (m.wanted() && m.isAndroid) setTimeout(() => m.mostrar(), 20000);
    import('./welcome.js').then((w) => w.maybeWelcome()).catch(() => {});
  }).catch(() => import('./welcome.js').then((w) => w.maybeWelcome()));
  registerSW();
}
boot();

// ---------- Atualizações (service worker) ----------
function registerSW() {
  if (isNative) return apkUpdates(); // no APK tudo já vem dentro do app; versões novas vêm do GitHub
  if (!('serviceWorker' in navigator) || !window.isSecureContext || window.self !== window.top) return;
  let wantReload = false; // só recarrega quando o usuário pediu a atualização (nunca no meio do uso)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload) { wantReload = false; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => updateBanner(() => { wantReload = true; w.postMessage('skipWaiting'); });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    // Procura versão nova ao voltar para o app (no máximo 1x por hora)
    let last = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > 3600e3) { last = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
}

export function mostrarNovidades(m, u) {
  document.getElementById('updbar')?.remove();
  const s = openSheet({ title: 'Atualização disponível', body: `<p class="small muted">${esc(u.titulo)} · ${u.mb} MB (use Wi-Fi)</p>
    ${u.notas.length ? `<h4 style="margin:12px 0 6px">O que há de novo</h4><ul class="novidades">${u.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <p class="small muted">Seus esboços, notas e ajustes continuam no app.</p>
    <div class="row end"><button class="btn ghost" data-depois>Depois</button><button class="btn primary" data-baixar>Baixar e instalar</button></div>` });
  s.el.querySelector('[data-depois]').onclick = () => s.close();
  s.el.querySelector('[data-baixar]').onclick = () => { s.close(); if (m.baixar(u)) toast('Baixando a atualização… Quando terminar, toque em Instalar.', 6000); };
}

// APK: ao abrir (e ao voltar para o app), procura versão nova no GitHub
function apkUpdates() {
  const run = (forcar) => import('./atualizar.js').then(async (m) => {
    const u = await m.procurar({ forcar }); if (!u?.nova) return;
    updateBanner(() => mostrarNovidades(m, u), `Nova versão do Lâmpada disponível (${u.mb} MB).`, 'Ver novidades');
  }).catch(() => {});
  setTimeout(() => run(false), 6000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(false); });
  window.addEventListener('lampada:apk', (e) => { if (e.detail === 'erro') document.getElementById('updbar')?.remove(); if (e.detail === 'instalar') document.getElementById('updbar')?.remove(); });
}

export function updateBanner(apply, texto = 'Nova versão do Lâmpada disponível.', botao = 'Atualizar') {
  if (document.getElementById('updbar')) return;
  const show = () => {
    if (document.body.classList.contains('immersive')) return setTimeout(show, 5000); // não interrompe o Modo Púlpito
    const bar = document.createElement('div');
    bar.id = 'updbar'; bar.setAttribute('role', 'status');
    bar.innerHTML = `<span>${texto}</span><button class="btn sm primary">${botao}</button><button class="icon sm" aria-label="Depois">✕</button>`;
    bar.querySelector('.primary').onclick = () => { bar.querySelector('.primary').textContent = 'Atualizando…'; window.dispatchEvent(new Event('lampada:flush')); setTimeout(apply, 150); };
    bar.querySelector('.icon').onclick = () => bar.remove();
    document.body.append(bar);
  };
  show();
}
