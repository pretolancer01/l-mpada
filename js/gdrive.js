// Sincronização automática pelo Google Drive do próprio pastor.
// Os dados ficam na pasta oculta do app (appDataFolder): só este app, com a sua conta, consegue ler.
// Precisa de um "ID do cliente OAuth" gratuito do Google (ver Ajustes › Sincronização automática).
import * as backup from './backup.js';
import { S, saveSettings } from './ui.js';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE = 'lampada-sync.json';
const API = 'https://www.googleapis.com/drive/v3/files';
const UP = 'https://www.googleapis.com/upload/drive/v3/files';
let token = null, tokenExp = 0, gisJob = null, busy = null;

try { const t = JSON.parse(sessionStorage.getItem('lampada:gtok') || 'null'); if (t && t.exp > Date.now()) { token = t.v; tokenExp = t.exp; } } catch {}

export const configured = () => !!(S.settings.gdriveClientId && S.settings.gdriveOn);
export const hasToken = () => !!token && tokenExp > Date.now() + 30e3;

function loadGIS() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisJob) gisJob = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = res; s.onerror = () => { gisJob = null; rej(new Error('Não foi possível carregar o login do Google (sem internet?)')); };
    document.head.append(s);
  });
  return gisJob;
}

// Pede permissão (precisa de um toque do usuário na primeira vez de cada sessão)
export async function signIn(interactive = true) {
  if (hasToken()) return token;
  await loadGIS();
  return new Promise((res, rej) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: S.settings.gdriveClientId, scope: SCOPE, prompt: interactive ? '' : 'none',
      callback: (r) => {
        if (r.error || !r.access_token) return rej(new Error(r.error_description || r.error || 'Permissão negada'));
        token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000;
        try { sessionStorage.setItem('lampada:gtok', JSON.stringify({ v: token, exp: tokenExp })); } catch {}
        res(token);
      },
      error_callback: (e) => rej(new Error(e?.message || 'Login cancelado')),
    });
    client.requestAccessToken();
  });
}
export function signOut() {
  try { if (token) window.google?.accounts?.oauth2?.revoke(token, () => {}); } catch {}
  token = null; tokenExp = 0; try { sessionStorage.removeItem('lampada:gtok'); } catch {}
}

async function api(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
  if (r.status === 401) { token = null; throw new Error('Sessão do Google expirou: toque em Sincronizar agora.'); }
  if (!r.ok) throw new Error('Google Drive respondeu ' + r.status);
  return r;
}

// Baixa a cópia do Drive, mescla com a do aparelho e envia o resultado
export function syncNow({ interactive = false } = {}) {
  if (busy) return busy;
  busy = (async () => {
    if (!S.settings.gdriveClientId) throw new Error('Configure o ID do cliente do Google primeiro.');
    if (!hasToken()) { if (!interactive) throw new Error('need-login'); await signIn(true); }
    const q = encodeURIComponent(`name='${FILE}'`);
    const list = await (await api(`${API}?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)`)).json();
    const id = list.files?.[0]?.id;
    let res = { novos: 0, atualizados: 0 };
    if (id) { const remote = await (await api(`${API}/${id}?alt=media`)).json(); res = await backup.merge(remote); }
    const body = JSON.stringify(await backup.snapshot());
    if (id) await api(`${UP}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
    else {
      const meta = { name: FILE, parents: ['appDataFolder'] }; const bnd = 'lampada' + Date.now();
      const multi = `--${bnd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bnd}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bnd}--`;
      await api(`${UP}?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bnd }, body: multi });
    }
    S.settings.gdriveLast = new Date().toISOString(); await saveSettings(); await backup.markDone();
    return res;
  })().finally(() => { busy = null; });
  return busy;
}

// Sincroniza sozinho (ao abrir o app e depois de editar), sem interromper o uso
let timer = 0;
export function autoSync(delay = 20000) {
  if (!configured() || !hasToken()) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow().then((r) => { if (r.novos || r.atualizados) window.dispatchEvent(new CustomEvent('lampada:synced', { detail: r })); }).catch(() => {}), delay);
}
