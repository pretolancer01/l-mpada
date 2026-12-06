// Primeiro uso: três telas curtas, nome do pastor e um esboço de exemplo.
import * as store from './store.js';
import * as outline from './outline.js';
import { S, saveSettings, go } from './ui.js';
import { openSheet, esc } from './util.js';

const SLIDES = [
  { t: 'Bíblia, plano e pregação num só lugar', p: 'Leia a Bíblia, acompanhe o plano de leitura e monte seus esboços. Tudo fica no seu aparelho e funciona sem internet.', ico: '<path d="M8 10h22a6 6 0 0 1 6 6v34H14a6 6 0 0 1-6-6z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 44h22M22 18v14M16 24h12" stroke="var(--flame)" stroke-width="3" stroke-linecap="round"/>' },
  { t: 'Esboço limpo, anotações por trás', p: 'Selecione uma palavra e toque em Destacar: ela ganha cor e uma mini-anotação que abre num toque. No esboço aparece só a sigla (Tg 2:19); o versículo abre por cima.', ico: '<rect x="6" y="18" width="40" height="14" rx="4" fill="#ffe066"/><path d="M12 25h28" stroke="#111" stroke-width="3" stroke-linecap="round"/><rect x="14" y="38" width="28" height="12" rx="6" fill="none" stroke="var(--flame)" stroke-width="3"/>' },
  { t: 'Modo Púlpito', p: 'Letra grande, tópico atual em destaque, cronômetro discreto com tempo-alvo e tela sempre acesa. Converta o estudo num esboço de púlpito enxuto com um toque.', ico: '<rect x="10" y="8" width="32" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M17 20h18M17 28h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 36h24" stroke="var(--flame)" stroke-width="5" stroke-linecap="round"/>' },
];

export async function maybeWelcome() {
  try { if (localStorage.getItem('lampada:noWelcome')) return; } catch {}
  if (await store.get('onboarded')) return;
  let i = 0;
  const body = document.createElement('div'); body.className = 'welcome';
  const draw = () => {
    const last = i === SLIDES.length - 1, sl = SLIDES[i];
    body.innerHTML = `<svg class="wico" viewBox="0 0 52 60" aria-hidden="true">${sl.ico}</svg>
      <h3>${esc(sl.t)}</h3><p>${esc(sl.p)}</p>
      ${last ? `<form class="wform"><label>Como você quer ser chamado?<input class="inp" name="nome" placeholder="Ex.: Pr. João" value="${esc(S.settings.nome || '')}" autocomplete="name"></label>
        <label class="check"><input type="checkbox" name="exemplo" checked> Criar um esboço de exemplo para explorar</label></form>` : ''}
      <div class="dots" aria-hidden="true">${SLIDES.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row between"><button class="btn ghost" data-w="skip">${last ? '' : 'Pular'}</button><button class="btn primary" data-w="next">${last ? 'Começar' : 'Próximo'}</button></div>`;
  };
  draw();
  const s = openSheet({ title: 'Bem-vindo ao Lâmpada', body, onClose: () => store.set('onboarded', true) });
  body.addEventListener('click', async (e) => {
    const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return;
    if (w === 'skip' && i < SLIDES.length - 1) { i = SLIDES.length - 1; return draw(); }
    if (w === 'next' && i < SLIDES.length - 1) { i++; return draw(); }
    if (w === 'next') {
      const f = new FormData(body.querySelector('form'));
      S.settings.nome = String(f.get('nome') || '').trim(); saveSettings();
      await store.set('onboarded', true);
      s.close();
      if (f.get('exemplo')) { const o = sampleOutline(); await outline.save(o); go('esboco-' + o.id); }
      else go('inicio');
    }
  });
}

// Esboço de exemplo com destaque, referência e sub-tópicos
export function sampleOutline() {
  const o = outline.create('estudo', { titulo: 'Exemplo: A fé que age', textoBase: 'Tg 2:14-26', tema: 'Fé e obras', tempoAlvo: 35, etiquetas: ['exemplo'] });
  const h = outline.addHighlight(o, { trecho: 'demônios', cor: '#d0bfff', categoria: 'ex', titulo: 'Crença sem confiança', anotacao: 'Os demônios sabem quem Deus é, mas não se rendem a Ele. Fé verdadeira é confiar e obedecer.', versiculosRelacionados: 'Mc 1:24; Mt 7:21' });
  const r = outline.addReference(o, { b: 58, c: 2, vs: [19] }, 'Tg 2:19', 'BLIVRE');
  const il = outline.addHighlight(o, { trecho: 'cadeira', cor: '#74c0fc', categoria: 'il', titulo: 'A cadeira', anotacao: 'Dizer que a cadeira aguenta é crença; sentar nela é fé.' });
  const t1 = outline.newTopic(`Crer não basta: até os <mark data-h="${h.id}">demônios</mark> creem. ${outline.refChip(r)}`);
  const t2 = outline.newTopic(`A fé verdadeira se mostra em atitudes. Ilustração: a <mark data-h="${il.id}">cadeira</mark>.`);
  t2.subtopicos = [outline.newTopic('Abraão: obedeceu antes de entender.'), outline.newTopic('Raabe: arriscou a vida pelos espiões.')];
  const t3 = outline.newTopic('Apelo: em que área Deus está pedindo que sua fé vire atitude esta semana?');
  o.topicos = [t1, t2, t3];
  return o;
}
