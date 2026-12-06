// Planos de leitura: distribuem capítulos de forma equilibrada pelos dias.
import { BOOKS, chapterCount } from './bible.js';
import * as store from './store.js';
import { todayISO } from './util.js';

export const PLANS = [
  { id: 'ano', name: 'Bíblia em 1 ano', days: 365, books: [0, 66] },
  { id: 'nt90', name: 'Novo Testamento em 90 dias', days: 90, books: [39, 66] },
  { id: 'sl60', name: 'Salmos e Provérbios em 60 dias', days: 60, list: [18, 19] },
];

export function chaptersOf(plan) {
  const ids = plan.list || BOOKS.slice(plan.books[0], plan.books[1]).map((b) => b.i);
  const out = [];
  for (const b of ids) for (let c = 1; c <= chapterCount(b); c++) out.push({ b, c });
  return out;
}

// PlanoLeitura(dia, capítulos, concluído)
export function days(plan) {
  const all = chaptersOf(plan); const res = [];
  for (let d = 0; d < plan.days; d++) {
    const a = Math.round((d * all.length) / plan.days), z = Math.round(((d + 1) * all.length) / plan.days);
    res.push({ dia: d + 1, capitulos: all.slice(a, z) });
  }
  return res;
}

export async function state() {
  const s = await store.get('plan');
  return s || { id: 'ano', start: todayISO(), done: {} };
}
export const save = (s) => store.set('plan', s);
export const key = (x) => `${x.b}.${x.c}`;
export const dayDone = (s, day) => day.capitulos.every((x) => s.done[key(x)]);

export function todayIndex(s) {
  const [y, m, d] = s.start.split('-').map(Number);
  const start = new Date(y, m - 1, d); const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((now - start) / 86400000));
}
