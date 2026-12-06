// Contador anônimo de uso (GoatCounter). Uma vez por dia, se houver internet, envia só:
// "abriu" + tipo (android | iphone | navegador) + versão. Nada de nome, e-mail, esboços, notas ou buscas;
// nenhum identificador do aparelho é criado. O pastor pode desligar em Ajustes › Sobre.
import { isNative, appInfo } from './native.js';
import { APP_VERSION } from './version.js';

export const GOAT = 'pretolancer'; // nome escolhido no goatcounter.com (ex.: 'lampada'); vazio = contador desligado

export function tipo() {
  if (isNative) return 'android-app';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const icone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  return (ios ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'computador') + (icone ? '-icone' : '-navegador');
}

export function contar(ligado = true) {
  if (!GOAT || !ligado || !navigator.onLine) return false;
  const hoje = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem('lampada:contado') === hoje) return false; localStorage.setItem('lampada:contado', hoje); } catch {}
  const versao = (isNative && appInfo()?.codigo) || APP_VERSION;
  const q = new URLSearchParams({ p: `/uso/${tipo()}/${versao}`, t: 'Lâmpada aberto', r: '', rnd: Math.random().toString(36).slice(2) });
  const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = `https://${GOAT}.goatcounter.com/count?${q}`;
  return true;
}
