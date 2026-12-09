// Início, Plano de leitura e Ajustes.
import * as bible from './bible.js';
import * as outline from './outline.js';
import * as plan from './plan.js';
import * as store from './store.js';
import * as sug from './suggest.js';
import { S, go, saveSettings, applyTheme, loadState } from './ui.js';
import * as backup from './backup.js';
import * as gdrive from './gdrive.js';
import { setLang } from './i18n.js';
import { newOutline } from './v-outline.js';
import { $, esc, toast, fmtDate, todayISO, ask, openSheet, copyText, promptText, shareFile } from './util.js';
import { APP_VERSION, APP_DATE } from './version.js';

// =====================================================================
// Início
// =====================================================================
export async function home(view) {
  const outsAll = await outline.list();
  const outs = outsAll.filter((o) => !o.arquivado).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')).slice(0, 4);
  const bk = await backup.status();
  const h = S.history[0];
  const ps = await plan.state(); const p = plan.PLANS.find((x) => x.id === ps.id) || plan.PLANS[0];
  const days = plan.days(p); const ti = Math.min(days.length - 1, plan.todayIndex(ps)); const today = days[ti];
  const doneCh = Object.keys(ps.done).length; const totalCh = days.reduce((a, d) => a + d.capitulos.length, 0);
  const hour = new Date().getHours();
  view.innerHTML = `<section class="home">
    <p class="hello">${hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'}, ${esc(S.settings.nome || 'pastor')}.</p>
    ${bk.due && outsAll.length ? `<div class="card warn bkwarn"><p><b>${bk.last ? `Seu último backup foi há ${bk.days} dias.` : 'Você ainda não fez backup dos esboços.'}</b> Eles ficam só neste aparelho.</p><div class="row wrap"><button class="btn primary sm" data-backup>Fazer backup</button><button class="btn ghost sm" data-later>Depois</button></div></div>` : ''}
    ${gdrive.configured() && !gdrive.hasToken() ? '<button class="chip ghost gchip" data-gsync>Google Drive: toque para sincronizar</button>' : ''}
    <div class="quick"><button class="btn primary big" data-new="estudo">＋ Novo esboço de estudo</button><button class="btn big" data-new="pulpito">＋ Novo de púlpito</button></div>
    <article class="card pl-home"><h3>Palavra para hoje</h3>
      <p class="small muted">Um tema ou o que você está vivendo: a Lâmpada traz o texto, o contexto e perguntas para conversar.</p>
      <form class="pl-form" data-plh autocomplete="off"><input class="inp" name="q" maxlength="200" placeholder="Ex.: gratidão, família, ansiedade…" aria-label="Tema da palavra"><button class="btn primary">Buscar</button></form>
      <div class="row wrap pl-temas">${['gratidão', 'família', 'esperança', 'perdão'].map((t) => `<button class="chip" data-plt="${t}">${t}</button>`).join('')}</div>
    </article>
    <div class="cards">
      <article class="card"><h3>Últimos esboços</h3>
        ${outs.map((o) => `<button class="item" data-o="${o.id}"><b>${esc(o.titulo || 'Sem título')}</b><small><span class="badge ${o.tipo}">${o.tipo === 'pulpito' ? 'Púlpito' : 'Estudo'}</span> ${esc(fmtDate(o.data))}${o.textoBase ? ' · ' + esc(o.textoBase) : ''}</small></button>`).join('') || '<p class="muted">Seus esboços aparecem aqui.</p>'}
        <button class="btn ghost sm" data-go="esbocos">Ver todos</button></article>
      <article class="card"><h3>Leitura recente</h3>
        ${h ? `<button class="item" data-read="${h.b}.${h.c}.${h.versao}"><b>${esc(bible.BOOKS[h.b].name)} ${h.c}</b><small>${esc(h.versao)} · continuar lendo</small></button>` : '<p class="muted">Comece pela Bíblia.</p>'}
        <button class="btn ghost sm" data-go="biblia">Abrir a Bíblia</button></article>
      <article class="card"><h3>${esc(p.name)}</h3>
        <div class="prog"><i style="width:${((doneCh / totalCh) * 100).toFixed(1)}%"></i></div>
        <p class="small muted">${doneCh} de ${totalCh} capítulos · hoje é o dia ${today.dia}</p>
        <div class="row wrap">${today.capitulos.map((x) => `<button class="chip-ch ${ps.done[plan.key(x)] ? 'done' : ''}" data-read="${x.b}.${x.c}">${esc(bible.BOOKS[x.b].abbr)} ${x.c}</button>`).join('')}</div>
        <button class="btn ghost sm" data-go="plano">Ver plano</button></article>
    </div></section>`;
  view.addEventListener('submit', (e) => { const f = e.target.closest('[data-plh]'); if (!f) return; e.preventDefault(); const q = f.q.value.trim(); if (q) go('palavra-' + encodeURIComponent(q)); });
  view.addEventListener('click', (e) => { const t = e.target.closest('[data-plt]'); if (t) go('palavra-' + encodeURIComponent(t.dataset.plt)); });
  view.onclick = async (e) => {
    const n = e.target.closest('[data-new]'); if (n) return newOutline(n.dataset.new);
    if (e.target.closest('[data-backup]')) { const r = await shareFile(`lampada-backup-${todayISO()}.json`, JSON.stringify(await backup.snapshot()), 'Backup do Lâmpada'); if (r === 'shared' || r === 'download') { await backup.markDone(); toast('Backup feito ✓'); home(view); } return; }
    if (e.target.closest('[data-gsync]')) { try { const r = await gdrive.syncNow({ interactive: true }); await loadState(); toast(`Sincronizado ✓ ${r.novos} novos, ${r.atualizados} atualizados`); home(view); } catch (err) { toast(err.message, 4000); } return; }
    if (e.target.closest('[data-later]')) { await backup.markDone(); e.target.closest('.bkwarn').remove(); return; }
    const o = e.target.closest('[data-o]'); if (o) return go('esboco-' + o.dataset.o);
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const r = e.target.closest('[data-read]');
    if (r) { const [b, c, v] = r.dataset.read.split('.'); S.settings.pos = { b: +b, c: +c }; if (v) S.settings.version = v; saveSettings(); go('biblia'); }
  };
}

// =====================================================================
// Plano de leitura
// =====================================================================
export async function readingPlan(view) {
  const ps = await plan.state(); const p = plan.PLANS.find((x) => x.id === ps.id) || plan.PLANS[0];
  const days = plan.days(p); const ti = Math.min(days.length - 1, plan.todayIndex(ps));
  const totalCh = days.reduce((a, d) => a + d.capitulos.length, 0);
  let showAll = false;
  const dayHtml = (d, i) => {
    const dd = plan.dayDone(ps, d);
    return `<li class="day ${dd ? 'done' : ''} ${i === ti ? 'today' : ''}" id="dia-${d.dia}">
      <button class="daychk" data-day="${i}" aria-label="Marcar dia ${d.dia} como concluído">✓</button>
      <div><b>Dia ${d.dia}${i === ti ? ' · hoje' : ''}</b>
      <div class="row wrap">${d.capitulos.map((x) => `<span class="chs-i"><button class="chip-ch ${ps.done[plan.key(x)] ? 'done' : ''}" data-read="${x.b}.${x.c}">${esc(bible.BOOKS[x.b].abbr)} ${x.c}</button><button class="tick" data-tick="${x.b}.${x.c}" aria-label="Marcar capítulo">${ps.done[plan.key(x)] ? '✓' : '○'}</button></span>`).join('')}</div></div></li>`;
  };
  const draw = () => {
    const doneCh = Object.keys(ps.done).length; const doneDays = days.filter((d) => plan.dayDone(ps, d)).length;
    const from = showAll ? 0 : Math.max(0, ti - 3), to = showAll ? days.length : Math.min(days.length, ti + 8);
    view.innerHTML = `<section class="plan">
      <div class="row wrap"><select class="inp" data-plan>${[...new Set(plan.PLANS.map((x) => x.g))].map((g) => `<optgroup label="${esc(g)}">${plan.PLANS.filter((x) => x.g === g).map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        <label class="small">Início <input class="inp" type="date" data-start value="${esc(ps.start)}"></label></div>
      <div class="prog big"><i style="width:${((doneCh / totalCh) * 100).toFixed(1)}%"></i></div>
      <p class="small muted">${doneCh}/${totalCh} capítulos · ${doneDays}/${days.length} dias concluídos</p>
      ${!showAll && from > 0 ? '<button class="btn ghost sm" data-all>Mostrar todos os dias</button>' : ''}
      <ol class="days">${days.slice(from, to).map((d, k) => dayHtml(d, from + k)).join('')}</ol>
      ${!showAll ? '<button class="btn ghost" data-all>Mostrar todos os dias</button>' : ''}</section>`;
  };
  draw();
  const save = async () => { await plan.save(ps); draw(); };
  view.onclick = async (e) => {
    if (e.target.closest('[data-all]')) { showAll = true; draw(); return; }
    const dbtn = e.target.closest('[data-day]');
    if (dbtn) { const d = days[+dbtn.dataset.day]; const all = plan.dayDone(ps, d); for (const x of d.capitulos) { if (all) delete ps.done[plan.key(x)]; else ps.done[plan.key(x)] = todayISO(); } if (!all) toast(`Dia ${d.dia} concluído`); return save(); }
    const tk = e.target.closest('[data-tick]');
    if (tk) { const k = tk.dataset.tick; if (ps.done[k]) delete ps.done[k]; else ps.done[k] = todayISO(); return save(); }
    const r = e.target.closest('[data-read]');
    if (r) { const [b, c] = r.dataset.read.split('.').map(Number); S.settings.pos = { b, c }; saveSettings(); go('biblia'); }
  };
  view.onchange = async (e) => {
    if (e.target.dataset.plan !== undefined) {
      if (Object.keys(ps.done).length && !(await ask('Trocar de plano? O progresso atual será zerado.', { ok: 'Trocar' }))) { e.target.value = p.id; return; }
      await plan.save({ id: e.target.value, start: todayISO(), done: {} }); return readingPlan(view);
    }
    if (e.target.dataset.start !== undefined) { ps.start = e.target.value || todayISO(); await plan.save(ps); readingPlan(view); }
  };
}

// =====================================================================
// Ajustes
// =====================================================================
export async function settings(view) {
  const ai = await sug.settings();
  const statuses = {}; for (const v of bible.VERSIONS) statuses[v.id] = await bible.status(v.id);
  const dev = await store.get('index:device');
  const bk = await backup.status();
  const stLabel = { ok: 'incluída (texto livre)', imported: 'importada neste aparelho', api: 'conectada por API', missing: 'não instalada · requer licença' };
  view.innerHTML = `<section class="settings">
    <article class="card"><h3>Idioma · Idioma</h3>
      <div class="seg">${[['pt', 'Português'], ['es', 'Español']].map(([k, l]) => `<button data-lang="${k}" class="${(S.settings.lang || 'pt') === k ? 'on' : ''}" lang="${k}">${l}</button>`).join('')}</div>
      <p class="small muted">Em espanhol, a Bíblia padrão passa a ser a Reina-Valera 1909 (domínio público). A sugestão de versículos entende frases em espanhol pelo modelo local.</p></article>

    <article class="card"><h3>Você</h3>
      <label>Nome (aparece na saudação e no PDF)<input class="inp" data-nome value="${esc(S.settings.nome || '')}" placeholder="Ex.: Pr. João" autocomplete="name"></label></article>

    <article class="card"><h3>Aparência e acessibilidade</h3>
      <div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => `<button data-theme="${k}" class="${S.settings.theme === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="small muted">Tamanho do texto do aplicativo</p>
      <div class="seg">${[[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Muito grande']].map(([k, l]) => `<button data-scale="${k}" class="${(S.settings.uiScale || 1) === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" data-contrast ${S.settings.highContrast ? 'checked' : ''}> Alto contraste (textos e bordas mais fortes)</label>
      <p class="small muted">No Modo Púlpito, a letra se ajusta com A− e A+, e os dois temas já usam contraste máximo.</p></article>

    <article class="card"><h3>Versões bíblicas</h3>
      <p class="small">O Lâmpada traz duas versões livres: a <b>Bíblia Livre</b> e a <b>Almeida Revista e Corrigida 1911</b> (domínio público, ortografia atualizada). ACF, ARA, NTLH e NVI têm <b>direitos autorais</b>, por isso o app não traz esses textos. Para usá-las, importe um arquivo que você tenha licença para usar, ou conecte uma API autorizada. Esse conteúdo fica <b>só neste aparelho</b> e nunca vai para o repositório.</p>
      ${bible.VERSIONS.map((v) => `<div class="ver"><div><b>${esc(v.id)}</b> · ${esc(v.name)}<br><small class="${statuses[v.id] === 'missing' ? 'muted' : 'okc'}">${statuses[v.id] === 'ok' && /autoriza/.test(v.license || '') ? 'incluída (com autorização do detentor)' : stLabel[statuses[v.id]]}</small>
          ${v.kind === 'bundled' ? `<br><small class="muted">${esc(v.license)}</small>` : `<br><small class="muted">Direitos: ${esc(v.owner)}</small>`}</div>
        ${v.kind === 'licensed' ? `<div class="row wrap"><label class="btn sm">Importar arquivo<input type="file" accept=".json,application/json" data-imp="${v.id}" hidden></label>
          <button class="btn sm ghost" data-api="${v.id}">API</button>${statuses[v.id] !== 'missing' ? `<button class="btn sm ghost danger-t" data-rmv="${v.id}">Remover</button>` : ''}</div>` : ''}</div>`).join('')}
      <details><summary class="small">Formato do arquivo</summary><pre class="small">{"books":[{"c":[["v1","v2"],["..."]]}, … 66 livros]}
ou [{"abbrev":"gn","chapters":[["v1","v2"]]}, …]</pre></details></article>

    <article class="card"><h3>Cores e categorias de destaque</h3>
      <div class="catlist">${S.cats.map((c, i) => `<div class="row"><input type="color" value="${esc(c.cor)}" data-cc="${i}"><input class="inp grow" value="${esc(c.nome)}" data-cn="${i}"><button class="icon" data-cd="${i}" aria-label="Excluir categoria">✕</button></div>`).join('')}</div>
      <div class="row wrap"><button class="btn sm" data-cadd>＋ Categoria</button><button class="btn sm ghost" data-creset>Restaurar sugestão inicial</button></div></article>

    <article class="card"><h3>IA local · Sugerir versículo</h3>
      <p class="small">Entende o sentido da frase usando um modelo pequeno de <i>embeddings</i> (${esc(sug.MODEL.id)}) que roda no navegador, comparando com um índice dos 31.102 versículos guardado no aparelho. Depois da primeira carga, funciona offline. Se o modelo falhar, usa palavras-chave e temas.</p>
      <label class="check"><input type="checkbox" data-sem ${ai.semantic ? 'checked' : ''}> Usar modelo local de sentido (recomendado)</label>
      <p class="small muted" data-semst>Índice no aparelho: ${dev?.done ? 'pronto' : dev ? `parcial (${dev.upto}/${dev.count})` : 'não gerado'} · arquivo do repositório: verificando…</p>
      <div class="row wrap"><button class="btn sm" data-test>Testar modelo</button><button class="btn sm ghost" data-build>${dev && !dev.done ? 'Continuar' : 'Gerar'} índice neste aparelho</button></div>
      <p class="small muted" data-buildst></p></article>

    <article class="card ${ai.cloud ? 'warn' : ''}"><h3>IA em nuvem (opcional)</h3>
      <p class="small"><b>Desligada por padrão.</b> Se ligar, o botão “Sugerir versículo” mostra uma opção extra que envia <b>somente a frase digitada</b> (nunca o esboço) para o serviço abaixo, com a sua chave. A chave fica só neste aparelho.</p>
      <label class="check"><input type="checkbox" data-cloud ${ai.cloud ? 'checked' : ''}> Permitir IA em nuvem</label>
      <div class="fgrid" ${ai.cloud ? '' : 'hidden'} data-cloudf>
        <label>Endereço (compatível com OpenAI)<input class="inp" data-ck="cloudUrl" value="${esc(ai.cloudUrl)}"></label>
        <label>Modelo<input class="inp" data-ck="cloudModel" value="${esc(ai.cloudModel)}" placeholder="gpt-4o-mini"></label>
        <label>Chave de API<input class="inp" type="password" data-ck="cloudKey" value="${esc(ai.cloudKey)}" autocomplete="off"></label></div></article>

    <article class="card" id="backup"><h3>Backup e sincronização</h3>
      <p class="small">Seus esboços ficam guardados <b>neste aparelho</b>. O backup gera um arquivo que você envia para onde quiser (Google Drive, e-mail, WhatsApp). Para usar no celular e no tablet, envie o backup de um e abra no outro: o Lâmpada <b>mescla</b> os dois, mantendo a versão mais recente de cada esboço.</p>
      <p class="small muted" data-bkst>${bk.last ? `Último backup: ${new Date(bk.last).toLocaleDateString(document.documentElement.lang || 'pt-BR')} (há ${bk.days} dia${bk.days === 1 ? '' : 's'})` : 'Nenhum backup feito ainda.'}</p>
      <div class="actions">
        <button class="btn primary" data-bk="plain">Fazer backup agora</button>
        <button class="btn" data-bk="enc">Backup protegido por senha<small>criptografado (AES-256): ideal para nuvem e para sincronizar</small></button>
        <label class="btn ghost">Abrir backup / sincronizar de outro aparelho<input type="file" accept=".json,.lampada,application/json" data-bimp hidden></label>
      </div>
      <label class="row small" style="margin-top:10px">Lembrar de fazer backup a cada
        <select class="inp" data-bkdays style="width:auto">${[[0, 'nunca'], [3, '3 dias'], [7, '7 dias'], [14, '14 dias'], [30, '30 dias']].map(([v, l]) => `<option value="${v}" ${+(S.settings.backupDays ?? 7) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></article>

    <p class="card small only-native">No app Android, use o <b>backup criptografado</b> e escolha <b>Drive</b> na tela de compartilhar para guardar uma cópia. A sincronização automática com o Google Drive funciona na versão de navegador.</p>
    <article class="card" id="gdrive"><h3>Sincronização automática (Google Drive)</h3>
      <p class="small">Mantém celular e tablet iguais sozinho, usando uma <b>pasta oculta e privada do app no seu Google Drive</b>. Nenhum outro app ou pessoa vê esses dados.</p>
      <label class="check"><input type="checkbox" data-gon ${S.settings.gdriveOn ? 'checked' : ''}> Ativar sincronização automática</label>
      <div ${S.settings.gdriveOn ? '' : 'hidden'} data-gbox>
        <label>ID do cliente do Google (OAuth)<input class="inp" data-gid value="${esc(S.settings.gdriveClientId || '')}" placeholder="123456-abc.apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
        <p class="small muted" data-gst>${S.settings.gdriveLast ? 'Última sincronização: ' + new Date(S.settings.gdriveLast).toLocaleString(document.documentElement.lang || 'pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Ainda não sincronizado.'}</p>
        <div class="row wrap"><button class="btn primary sm" data-gsync>Conectar e sincronizar agora</button><button class="btn ghost sm" data-gout>Desconectar</button></div>
        <details><summary class="small">Como conseguir o ID do cliente (grátis, uma vez só)</summary><ol class="small steps">
          <li>No computador, abra <b>console.cloud.google.com</b> e crie um projeto (ex.: “Lâmpada”).</li>
          <li>Em <b>APIs e serviços › Biblioteca</b>, ative a <b>Google Drive API</b>.</li>
          <li>Em <b>Tela de consentimento OAuth</b>, escolha “Externo”, preencha o nome e adicione o seu e-mail em <b>Usuários de teste</b>.</li>
          <li>Em <b>Credenciais › Criar credenciais › ID do cliente OAuth</b>, escolha <b>Aplicativo da Web</b>.</li>
          <li>Em <b>Origens JavaScript autorizadas</b>, adicione <code>${esc(location.origin)}</code>.</li>
          <li>Copie o <b>ID do cliente</b> e cole no campo acima. Depois toque em “Conectar e sincronizar agora” no celular e no tablet.</li></ol></details>
      </div></article>

    <article class="card"><h3>Sobre</h3>
      <p class="small"><b>Lâmpada</b> · “Lâmpada para os meus pés é a tua palavra” (Sl 119:105).<br>Bíblia Livre (BLIVRE), © Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 4.0 Brasil.<br>Almeida Revista e Corrigida 1911, domínio público; ortografia atualizada por RomuloCSR (CC0).<br>
      Sem rede social, sem anúncios, sem rastreamento.</p>
      <p class="small muted">Versão ${esc(APP_VERSION)} · ${esc(fmtDate(APP_DATE))}</p>
      <p class="only-native" style="padding:0;border:0;background:none"><button class="btn sm" data-apkup>Procurar atualização do app</button></p>
      <label class="check" style="margin-top:10px"><input type="checkbox" data-contador ${S.settings.contador !== false ? 'checked' : ''}> Contador anônimo de uso</label>
      <p class="small muted">Uma vez por dia, com internet, o app avisa só que foi aberto, o tipo de aparelho e a versão. Ajuda a saber quantos pastores usam a Lâmpada. Nunca envia nome, e-mail, esboços, notas ou buscas.</p>
      <button class="btn sm ghost" data-tour>Ver a apresentação de novo</button></article>
  </section>`;

  fetch(sug.MODEL.indexMeta).then((r) => r.ok).catch(() => false).then((ok) => { const el = $('[data-semst]', view); if (el) el.textContent = el.textContent.replace('verificando…', ok ? 'encontrado' : 'não encontrado'); });

  const saveAi = () => sug.saveSettings(ai);
  view.onclick = async (e) => {
    const t = e.target.closest('[data-theme]');
    if (t) { S.settings.theme = t.dataset.theme; saveSettings(); applyTheme(); return settings(view); }
    const lg = e.target.closest('[data-lang]');
    if (lg) {
      const l = lg.dataset.lang; if (l === (S.settings.lang || 'pt')) return;
      S.settings.lang = l;
      if (l === 'es' && S.settings.version === 'BLIVRE') S.settings.version = 'RV1909';
      if (l === 'pt' && S.settings.version === 'RV1909') S.settings.version = 'BLIVRE';
      saveSettings(); setLang(l); return settings(view);
    }
    const sc = e.target.closest('[data-scale]'); if (sc) { S.settings.uiScale = +sc.dataset.scale; saveSettings(); applyTheme(); return settings(view); }
    if (e.target.closest('[data-tour]')) { await store.del('onboarded'); try { localStorage.removeItem('lampada:noWelcome'); } catch {} return import('./welcome.js').then((m) => m.maybeWelcome()); }
    const api = e.target.closest('[data-api]'); if (api) return apiSheet(api.dataset.api, () => settings(view));
    const rmv = e.target.closest('[data-rmv]');
    if (rmv && await ask(`Remover ${rmv.dataset.rmv} deste aparelho?`, { ok: 'Remover', danger: true })) { await bible.removeVersion(rmv.dataset.rmv); return settings(view); }
    const cd = e.target.closest('[data-cd]');
    if (cd) { if (S.cats.length <= 1) return toast('Mantenha ao menos uma categoria'); S.cats.splice(+cd.dataset.cd, 1); await outline.saveCategories(S.cats); return settings(view); }
    if (e.target.closest('[data-cadd]')) { S.cats.push({ id: 'c' + Date.now().toString(36), nome: 'Nova categoria', cor: '#ffc078' }); await outline.saveCategories(S.cats); return settings(view); }
    if (e.target.closest('[data-creset]')) { S.cats = structuredClone(outline.DEFAULT_CATEGORIES); await outline.saveCategories(S.cats); return settings(view); }
    if (e.target.closest('[data-test]')) {
      const st = $('[data-buildst]', view); st.textContent = 'Testando…';
      try {
        const r = await sug.testModel((m) => (st.textContent = m));
        st.textContent = r.ok ? `Modelo local funcionando ✓ (índice do ${r.from === 'aparelho' ? 'aparelho' : 'app'}). Já funciona offline.` : 'Modelo local indisponível: ' + r.err + ' A busca por palavras-chave continua funcionando.';
      } catch (err) { st.textContent = 'Não foi possível testar: ' + err.message; }
    }
    if (e.target.closest('[data-build]')) {
      const st = $('[data-buildst]', view);
      if (!(await ask('Gerar o índice neste aparelho baixa o modelo (~120 MB) e pode levar de 10 a 40 minutos. O progresso é salvo e pode continuar depois. (O app já vem com um índice pronto: só faça isso se o “Testar modelo” disser que o índice não foi encontrado.)', { ok: 'Começar' }))) return;
      const b = e.target.closest('[data-build]'); b.textContent = 'Parar'; b.removeAttribute('data-build'); b.onclick = () => sug.stopBuild();
      try { const done = await sug.buildDeviceIndex((m) => (st.textContent = m)); st.textContent = done ? 'Índice pronto ✓' : 'Pausado. Toque em Continuar depois.'; }
      catch (err) { st.textContent = 'Não foi possível: ' + err.message; }
    }
    if (e.target.closest('[data-gsync]')) {
      const st = $('[data-gst]', view); st.textContent = 'Sincronizando…';
      try { const r = await gdrive.syncNow({ interactive: true }); await loadState(); st.textContent = `Sincronizado agora ✓ (${r.novos} novos, ${r.atualizados} atualizados)`; }
      catch (err) { st.textContent = err.message === 'need-login' ? 'Toque de novo para entrar com o Google.' : 'Não foi possível: ' + err.message; }
      return;
    }
    if (e.target.closest('[data-contador]')) { S.settings.contador = e.target.checked; saveSettings(); toast(e.target.checked ? 'Contador anônimo ligado' : 'Contador anônimo desligado'); return; }
    if (e.target.closest('[data-apkup]')) {
      const btn = e.target.closest('[data-apkup]'); btn.disabled = true; btn.textContent = 'Procurando…';
      try {
        const m = await import('./atualizar.js'); const u = await m.procurar({ forcar: true });
        if (!u) toast('Sem internet agora. Tente de novo mais tarde.');
        else if (!u.nova) toast('Você já tem a versão mais recente ✓');
        else (await import('./app.js')).mostrarNovidades(m, u);
      } catch (err) { toast(err.message || 'Não foi possível procurar agora.'); }
      btn.disabled = false; btn.textContent = 'Procurar atualização do app'; return;
    }
    if (e.target.closest('[data-gout]')) { gdrive.signOut(); toast('Desconectado do Google Drive'); return; }
    const bkb = e.target.closest('[data-bk]');
    if (bkb) {
      let snap = await backup.snapshot(), name = `lampada-backup-${todayISO()}`;
      if (bkb.dataset.bk === 'enc') {
        const p1 = await promptText('Crie uma senha para o backup', { placeholder: 'mínimo 6 caracteres', ok: 'Continuar', password: true }); if (!p1) return;
        if (p1.length < 6) return toast('Use pelo menos 6 caracteres');
        const p2 = await promptText('Repita a senha', { ok: 'Criar backup', password: true }); if (p2 !== p1) return toast('As senhas não conferem');
        snap = await backup.encrypt(snap, p1); name += '-protegido';
      }
      const r = await shareFile(name + '.json', JSON.stringify(snap), 'Backup do Lâmpada');
      if (r === 'shared' || r === 'download') { await backup.markDone(); toast('Backup feito ✓'); settings(view); }
    }
  };
  view.onchange = async (e) => {
    const d = e.target.dataset;
    if (d.imp) {
      const f = e.target.files[0]; if (!f) return;
      try { await bible.importVersion(d.imp, JSON.parse(await f.text())); toast(`${d.imp} importada neste aparelho`); settings(view); }
      catch (err) { toast('Não foi possível importar: ' + err.message, 4000); }
    }
    if (d.bimp) {
      const f = e.target.files[0]; if (!f) return;
      try {
        let snap = JSON.parse(await f.text());
        if (snap.enc) { const p = await promptText('Senha do backup', { ok: 'Abrir', password: true }); if (!p) return; snap = await backup.decrypt(snap, p); }
        const r = await backup.merge(snap);
        await loadState(); toast(`Sincronizado: ${r.novos} novos, ${r.atualizados} atualizados`, 3500); settings(view);
      } catch (err) { toast(err.message, 4000); }
    }
    if (d.gon !== undefined) { S.settings.gdriveOn = e.target.checked; saveSettings(); $('[data-gbox]', view).hidden = !e.target.checked; }
    if (d.gid !== undefined) { S.settings.gdriveClientId = e.target.value.trim(); saveSettings(); toast('ID salvo'); }
    if (d.nome !== undefined) { S.settings.nome = e.target.value.trim(); saveSettings(); toast('Nome salvo'); }
    if (d.contrast !== undefined) { S.settings.highContrast = e.target.checked; saveSettings(); applyTheme(); }
    if (d.bkdays !== undefined) { S.settings.backupDays = +e.target.value; saveSettings(); }
    if (d.cc !== undefined) { S.cats[+d.cc].cor = e.target.value; await outline.saveCategories(S.cats); }
    if (d.cn !== undefined) { S.cats[+d.cn].nome = e.target.value || 'Sem nome'; await outline.saveCategories(S.cats); }
    if (d.sem !== undefined) { ai.semantic = e.target.checked; await saveAi(); sug.resetSemantic(); }
    if (d.cloud !== undefined) {
      if (e.target.checked && !(await ask('Ao ligar, você poderá escolher enviar a frase digitada para um serviço de IA externo. O esboço nunca é enviado. Ligar?', { ok: 'Ligar' }))) { e.target.checked = false; return; }
      ai.cloud = e.target.checked; await saveAi(); settings(view);
    }
    if (d.ck) { ai[d.ck] = e.target.value.trim(); await saveAi(); }
  };
}

function apiSheet(id, done) {
  const c = bible.getApi(id);
  const s = openSheet({ title: 'API para ' + id, body: `<form class="stack">
    <p class="small">Use apenas uma API que tenha licença para servir ${esc(id)}. O endereço pode usar {livro} (sigla, ex.: Jo), {livroNum} (1–66) e {cap}. A resposta deve ser uma lista de textos ou {"verses":[{"text":"…"}]}. Capítulos lidos ficam guardados para leitura offline.</p>
    <label>Endereço<input class="inp" name="url" value="${esc(c.url || '')}" placeholder="https://api.exemplo.com/${id.toLowerCase()}/{livro}/{cap}"></label>
    <label>Cabeçalho da chave<input class="inp" name="header" value="${esc(c.header || '')}" placeholder="Authorization"></label>
    <label>Chave<input class="inp" type="password" name="key" value="${esc(c.key || '')}"></label>
    <div class="row end"><button class="btn primary">Salvar</button></div></form>` });
  $('form', s.el).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); await bible.setApi(id, { url: f.get('url').trim(), header: f.get('header').trim(), key: f.get('key').trim() }); s.close(); done(); };
}
