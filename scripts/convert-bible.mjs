#!/usr/bin/env node
// Converte um texto bíblico para o formato do Lâmpada:
//   {"id","name","license","books":[{"n":"Gênesis","a":"Gn","c":[["v1","v2"],...]}, ... 66]}
//
// Uso:
//   node scripts/convert-bible.mjs <entrada.json> <SAIDA_ID> "<Nome>" "<licença>" [saida.json]
//
// Entradas aceitas: [{nome, capitulos}], [{abbrev, chapters}], {books:[{c}]}.
// IMPORTANTE: só converta e publique textos de domínio público ou com licença que permita.
// Textos licenciados (ACF, ARA, NTLH, NVI...) devem ser importados no app (Ajustes › Versões),
// nunca colocados neste repositório. A pasta data/licensed/ está no .gitignore.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ABBR = 'Gn Êx Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Ed Ne Et Jó Sl Pv Ec Ct Is Jr Lm Ez Dn Os Jl Am Ob Jn Mq Na Hc Sf Ag Zc Ml Mt Mc Lc Jo At Rm 1Co 2Co Gl Ef Fp Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pe 2Pe 1Jo 2Jo 3Jo Jd Ap'.split(' ');
const [, , input, id, name, license, out] = process.argv;
if (!input || !id) { console.error('Uso: node scripts/convert-bible.mjs entrada.json ID "Nome" "Licença" [saida.json]'); process.exit(1); }

const raw = JSON.parse(readFileSync(input, 'utf8').replace(/^﻿/, ''));
const arr = (Array.isArray(raw) ? raw : raw.books).filter((b) => b && (b.c || b.chapters || b.capitulos));
if (arr.length !== 66) { console.error(`Esperava 66 livros, encontrei ${arr.length}.`); process.exit(1); }

const books = arr.map((b, i) => ({
  n: b.nome || b.name || b.n || ABBR[i],
  a: ABBR[i],
  c: (b.c || b.chapters || b.capitulos).map((ch) => ch.map((v) => String(typeof v === 'string' ? v : v.text).replace(/\s+/g, ' ').trim())),
}));
// Salmo 119: remove os títulos acrósticos (Alef:, Bete:…) que algumas fontes colam no 1º versículo de cada estrofe
const s119 = books[18]?.c[118];
if (s119) for (let i = 0; i < s119.length; i += 8) s119[i] = s119[i].replace(/^[A-ZÀ-Ú][a-zà-ú]+\s?:\s*/, '');
const verses = books.reduce((a, b) => a + b.c.reduce((x, ch) => x + ch.length, 0), 0);
const dest = out || `data/bible/${id.toLowerCase()}.json`;
writeFileSync(dest, JSON.stringify({ id, name: name || id, license: license || '', books }));
// Também um arquivo por livro (o leitor abre só o livro necessário: mais rápido no celular)
const dir = dest.replace(/\.json$/, '');
mkdirSync(dir, { recursive: true });
books.forEach((b, i) => writeFileSync(`${dir}/${String(i + 1).padStart(2, '0')}.json`, JSON.stringify({ c: b.c })));
console.log(`OK: ${dest} + ${dir}/01..66.json · ${books.length} livros · ${verses} versículos`);
