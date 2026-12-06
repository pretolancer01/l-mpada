// APK: procura versão nova no GitHub e oferece baixar e instalar (o Android pede só a confirmação)
import { N, appInfo } from './native.js';

const API = 'https://api.github.com/repos/pretolancer01/l-mpada/releases/latest';
const CHAVE = 'lampada:apkCheck';

export async function procurar({ forcar = false } = {}) {
  const info = appInfo();
  if (!info?.codigo || !navigator.onLine) return null;
  try { if (!forcar && Date.now() - (+localStorage.getItem(CHAVE) || 0) < 6 * 3600e3) return null; localStorage.setItem(CHAVE, Date.now()); } catch {}
  const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!r.ok) throw new Error('Não foi possível consultar as versões agora.');
  const j = await r.json();
  const codigo = +(/android-v[\d.]*\.(\d+)$/.exec(j.tag_name || '') || [])[1] || 0;
  const apk = (j.assets || []).find((a) => a.name === 'Lampada.apk');
  if (!apk || codigo <= info.codigo) return { nova: false, codigo: info.codigo };
  return { nova: true, codigo, url: apk.browser_download_url, mb: Math.round(apk.size / 1e6), titulo: j.name || '', notas: novidades(j.body) };
}

// Lista "O que há de novo": linhas da descrição da versão que começam com "- "
export function novidades(body = '') {
  return String(body).split('\n').map((l) => l.trim()).filter((l) => /^[-*] /.test(l)).map((l) => l.slice(2).replace(/\*\*/g, '')).slice(0, 12);
}

export const baixar = (u) => { try { N.downloadUpdate(u.url, String(u.codigo)); return true; } catch { return false; } };
