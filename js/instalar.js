// "Instalar" pelo link: no iPhone mostra onde tocar para criar o ícone (a Apple não deixa sites fazerem isso sozinhos);
// no Android (navegador) oferece o APK. Link para divulgar: https://pretolancer01.github.io/l-mpada/#instalar
import { isNative } from './native.js';
import { copyText } from './util.js';

const APK = 'https://github.com/pretolancer01/l-mpada/releases/latest/download/Lampada.apk';
const LINK = 'https://pretolancer01.github.io/l-mpada/#instalar';
const ua = navigator.userAgent;
export const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/.test(ua);
export const installed = () => isNative || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const iosSafari = isIOS && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
const SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-label="Compartilhar" style="vertical-align:-5px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

let promptEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvt = e; });

export function wanted({ forcar = false } = {}) {
  if (installed() || !(isIOS || isAndroid)) return false;
  if (forcar) return true;
  try { return Date.now() - (+localStorage.getItem('lampada:instalarDepois') || 0) > 7 * 864e5; } catch { return true; }
}

export function mostrar() {
  document.getElementById('instalar')?.remove();
  const el = document.createElement('div');
  el.id = 'instalar'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Instalar o Lâmpada');
  let corpo;
  if (isIOS && iosSafari) corpo = `<h3>Instale o Lâmpada no iPhone</h3>
      <ol class="inst-passos">
        <li>Toque em <b>Compartilhar</b> ${SHARE} na barra do Safari.<br><small>No iOS 26, toque antes em <b>⋯</b>.</small></li>
        <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
        <li>Toque em <b>Adicionar</b>. O ícone da Lâmpada aparece na tela inicial e funciona sem internet.</li>
      </ol>
      <p class="small muted">Depois, abra sempre pelo ícone: os esboços ficam guardados nele.</p>`;
  else if (isIOS) corpo = `<h3>Abra no Safari para instalar</h3>
      <p>O jeito mais garantido de criar o ícone do app no iPhone é pelo <b>Safari</b>. Copie o link e cole no Safari.</p>
      <p><button class="btn primary" data-copiar>Copiar o link</button></p>`;
  else corpo = `<h3>Lâmpada para Android</h3>
      <p>Baixe o app completo: funciona sem internet, com a Bíblia, a IA e a ACF dentro dele (cerca de 178 MB, use Wi-Fi).</p>
      <p><a class="btn primary" href="${APK}" data-apk>Baixar o app (APK)</a></p>
      <p class="small muted">Depois de baixar, toque no arquivo e em <b>Instalar</b>. Se o Android pedir, permita instalar apps desta fonte.</p>`;
  el.innerHTML = `<div class="inst-card">${corpo}<p class="row end"><button class="btn ghost sm" data-depois>Agora não</button></p></div>
    ${isIOS && iosSafari ? '<div class="inst-seta" aria-hidden="true">↓</div>' : ''}`;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-depois]') || e.target === el) { try { localStorage.setItem('lampada:instalarDepois', Date.now()); } catch {} el.remove(); }
    if (e.target.closest('[data-copiar]')) copyText(LINK);
  });
  document.body.append(el);
}

export const podePromptNavegador = () => !!promptEvt;
