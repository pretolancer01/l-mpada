// Planos de leitura: distribuem capítulos de forma equilibrada pelos dias.
import { BOOKS, chapterCount } from './bible.js';
import * as store from './store.js';
import { todayISO } from './util.js';

// books: [início, fim) pelos índices de BOOKS (0 = Gênesis … 65 = Apocalipse); list: livros avulsos
export const PLANS = [
  { g: 'Bíblia toda', id: 'ano', name: 'Bíblia em 1 ano', days: 365, books: [0, 66] },
  { g: 'Bíblia toda', id: 'b2', name: 'Bíblia em 2 anos', days: 730, books: [0, 66] },
  { g: 'Bíblia toda', id: 'b6m', name: 'Bíblia em 6 meses', days: 182, books: [0, 66] },
  { g: 'Antigo Testamento', id: 'at1', name: 'Antigo Testamento em 1 ano', days: 365, books: [0, 39] },
  { g: 'Antigo Testamento', id: 'pent', name: 'Pentateuco (Gênesis a Deuteronômio) em 50 dias', days: 50, books: [0, 5] },
  { g: 'Antigo Testamento', id: 'hist', name: 'Livros históricos (Josué a Ester) em 90 dias', days: 90, books: [5, 17] },
  { g: 'Antigo Testamento', id: 'poe', name: 'Livros poéticos (Jó a Cantares) em 80 dias', days: 80, books: [17, 22] },
  { g: 'Antigo Testamento', id: 'pmai', name: 'Profetas Maiores (Isaías a Daniel) em 60 dias', days: 60, books: [22, 27] },
  { g: 'Antigo Testamento', id: 'pmen', name: 'Profetas Menores (Oseias a Malaquias) em 30 dias', days: 30, books: [27, 39] },
  { g: 'Antigo Testamento', id: 'prof', name: 'Todos os Profetas em 120 dias', days: 120, books: [22, 39] },
  { g: 'Novo Testamento', id: 'nt90', name: 'Novo Testamento em 90 dias', days: 90, books: [39, 66] },
  { g: 'Novo Testamento', id: 'nt6m', name: 'Novo Testamento em 6 meses', days: 182, books: [39, 66] },
  { g: 'Novo Testamento', id: 'ev30', name: 'Evangelhos em 30 dias', days: 30, books: [39, 43] },
  { g: 'Novo Testamento', id: 'evat', name: 'Evangelhos e Atos em 40 dias', days: 40, books: [39, 44] },
  { g: 'Novo Testamento', id: 'paulo', name: 'Cartas de Paulo (Romanos a Filemom) em 30 dias', days: 30, books: [44, 57] },
  { g: 'Novo Testamento', id: 'gerais', name: 'Hebreus, cartas gerais e Apocalipse em 30 dias', days: 30, books: [57, 66] },
  { g: 'Livros', id: 'sl60', name: 'Salmos e Provérbios em 60 dias', days: 60, list: [18, 19] },
  { g: 'Livros', id: 'sl30', name: 'Salmos em 30 dias', days: 30, list: [18] },
  { g: 'Livros', id: 'pv31', name: 'Provérbios em 31 dias (um por dia)', days: 31, list: [19] },
  { g: 'Livros', id: 'jo21', name: 'Evangelho de João em 21 dias', days: 21, list: [42] },
  { g: 'Livros', id: 'gn50', name: 'Gênesis em 50 dias', days: 50, list: [0] },
  { g: 'Livros', id: 'at28', name: 'Atos dos Apóstolos em 28 dias', days: 28, list: [43] },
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
