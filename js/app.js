// Inicialização e navegação (rotas por #hash).
import * as bible from './bible.js';
import * as store from './store.js';
import { S, loadState } from './ui.js';
import * as vb from './v-bible.js';
import * as vo from './v-outline.js';
import * as vm from './v-misc.js';
import { $, $$, closeTopSheet, sheetOpen } from './util.js';

const ROUTES = {
  inicio: { title: 'Lâmpada', tab: 'inicio', run: vm.home },
  biblia: { title: 'Bíblia', tab: 'biblia', run: vb.render },
  plano: { title: 'Plano de leitura', tab: 'plano', run: vm.readingPlan },
  esbocos: { title: 'Esboços', tab: 'esbocos', run: vo.list },
  ajustes: { title: 'Ajustes', tab: 'ajustes', run: vm.settings },
  esboco: { title: 'Esboço', tab: 'esbocos', run: vo.editor, back: 'esbocos' },
  pulpito: { title: 'Modo Púlpito', tab: 'esbocos', run: vo.pulpit },
};

let cleanup = null;
async function route() {
  while (sheetOpen()) closeTopSheet();
  const raw = (location.hash || '#inicio').slice(1);
  const m = raw.match(/^(esboco|pulpito)-(.+)$/);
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
  const bar = $('#bootbar');
  await loadState();
  try {
    await bible.init((got) => { bar.style.width = Math.min(100, (got / 3951021) * 100) + '%'; });
  } catch (e) {
    $('#boot').innerHTML = `<p>Não foi possível carregar a Bíblia (${e.message}). Verifique a conexão na primeira abertura.</p>`; return;
  }
  $('#boot').remove();
  store.askPersist();
  $('#back').onclick = () => { history.length > 1 ? history.back() : (location.hash = $('#back').dataset.to); };
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
