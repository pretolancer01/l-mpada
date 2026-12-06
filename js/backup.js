// Backup e sincronização entre aparelhos (celular ⇄ tablet) por arquivo, com criptografia opcional.
// Nada vai para servidor do Lâmpada: o arquivo é compartilhado pelo próprio celular (Drive, Gmail, WhatsApp…).
import * as store from './store.js';

const KEEP_LOCAL = new Set(['settings', 'aiSettings', 'versionApis', 'lastBackup']); // preferências de cada aparelho

export async function snapshot() {
  const ks = (await store.keys('')).filter((k) => !/^(index:|version:|api:)/.test(k) && !KEEP_LOCAL.has(k));
  const data = {};
  for (const k of ks) data[k] = await store.get(k);
  return { app: 'lampada', v: 2, at: new Date().toISOString(), data };
}

// ---------- Criptografia (AES-GCM 256 + PBKDF2) ----------
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encrypt(obj, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt), new TextEncoder().encode(JSON.stringify(obj)));
  // b64 em blocos para não estourar a pilha com arquivos grandes
  const u = new Uint8Array(ct); let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return { app: 'lampada', enc: 1, salt: b64(salt), iv: b64(iv), data: btoa(bin) };
}
export async function decrypt(file, pass) {
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(file.iv) }, await key(pass, unb64(file.salt)), unb64(file.data));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch { throw new Error('Senha incorreta ou arquivo danificado.'); }
}

// ---------- Mesclar (sincronizar) ----------
// Esboços: fica a versão editada por último. Favoritos, histórico, plano, categorias e modelos: união.
export async function merge(snap) {
  if (!snap || snap.app !== 'lampada' || !snap.data) throw new Error('Arquivo não é um backup do Lâmpada.');
  const r = { novos: 0, atualizados: 0, mantidos: 0 };
  for (const [k, v] of Object.entries(snap.data)) {
    if (KEEP_LOCAL.has(k) || /^(index:|version:|api:)/.test(k)) continue;
    const mine = await store.get(k);
    if (k.startsWith('outline:')) {
      if (!mine) { await store.set(k, v); r.novos++; continue; }
      const t = (o) => Math.max(Date.parse(o.atualizadoEm || 0) || 0, Date.parse(o.excluidoEm || 0) || 0);
      if (t(v) > t(mine)) { await store.set(k, v); r.atualizados++; } else r.mantidos++;
      continue;
    }
    if (mine === undefined) { await store.set(k, v); continue; }
    if (k === 'favorites') { const key = (f) => `${f.ref.b}.${f.ref.c}.${f.ref.vs[0]}.${f.versao}`; const m = new Map([...v, ...mine].map((f) => [key(f), f])); await store.set(k, [...m.values()]); }
    else if (k === 'history') { const m = new Map([...v, ...mine].sort((a, b) => a.at.localeCompare(b.at)).map((h) => [h.b + '.' + h.c, h])); await store.set(k, [...m.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60)); }
    else if (k === 'plan') { if (mine.id === v.id) await store.set(k, { ...mine, done: { ...v.done, ...mine.done } }); }
    else if (k === 'vnotes') { const m = { ...v }; for (const [key, n] of Object.entries(mine)) if (!m[key] || (n.at || '') >= (m[key].at || '')) m[key] = n; await store.set(k, m); }
    else if (k === 'categories' || k === 'templates') { const m = new Map([...v, ...mine].map((x) => [x.id, x])); await store.set(k, [...m.values()]); }
  }
  return r;
}

// ---------- Lembrete ----------
export async function status() {
  const last = await store.get('lastBackup');
  const every = (await store.get('settings'))?.backupDays ?? 7;
  const days = last ? Math.floor((Date.now() - Date.parse(last)) / 864e5) : null;
  return { last, every, days, due: every > 0 && (days === null || days >= every) };
}
export const markDone = () => store.set('lastBackup', new Date().toISOString());
