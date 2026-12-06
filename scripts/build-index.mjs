#!/usr/bin/env node
// Gera o índice de busca semântica dos versículos (usado pelo "Sugerir versículo").
//
// Uso:
//   npm install
//   npm run build-index                      # usa data/bible/blivre.json
//   node scripts/build-index.mjs data/bible/blivre.json
//   node scripts/build-index.mjs data/bible/blivre.json --models ./models   # modelo já baixado (sem internet)
//
// Saída (em data/index/):
//   <versao>.e5-small.bin   vetores int8 (N versículos × 384), na ordem livro → capítulo → versículo
//   <versao>.e5-small.json  metadados (modelo, dimensão, quantidade, arquivo)
//
// O mesmo modelo roda no navegador para entender a frase do pastor; aqui ele pré-calcula
// os vetores dos versículos uma única vez. Gere o índice só de textos livres ou licenciados
// para isso. Leva ~10–30 min num computador comum (uma vez só).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename } from 'node:path';
import { pipeline, env } from '@huggingface/transformers';

const MODEL = 'Xenova/multilingual-e5-small';
const PREFIX = 'passage: '; // o app usa 'query: ' para a frase (padrão do modelo E5)
const args = process.argv.slice(2);
const mi = args.indexOf('--models');
if (mi >= 0) { env.localModelPath = args[mi + 1]; env.allowRemoteModels = false; args.splice(mi, 2); }
const input = args[0] || 'data/bible/blivre.json';
const base = basename(input, '.json');
const bible = JSON.parse(readFileSync(input, 'utf8'));

const verses = [];
bible.books.forEach((b) => b.c.forEach((ch) => ch.forEach((t) => verses.push(t))));
console.log(`${verses.length} versículos de ${input}. Carregando modelo ${MODEL}…`);

const extractor = await pipeline('feature-extraction', MODEL, { dtype: 'q8' });
const dim = 384;
const out = new Int8Array(verses.length * dim);
const B = 32;
const t0 = Date.now();
for (let i = 0; i < verses.length; i += B) {
  const batch = verses.slice(i, i + B).map((t) => PREFIX + t);
  const emb = await extractor(batch, { pooling: 'mean', normalize: true });
  for (let k = 0; k < batch.length; k++)
    for (let j = 0; j < dim; j++) out[(i + k) * dim + j] = Math.max(-127, Math.min(127, Math.round(emb.data[k * dim + j] * 127)));
  if ((i / B) % 20 === 0) {
    const done = i + batch.length, el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r${done}/${verses.length} · ${Math.round(el)}s · faltam ~${Math.round((el / done) * (verses.length - done))}s   `);
  }
}
mkdirSync('data/index', { recursive: true });
const file = `${base}.e5-small.bin`;
writeFileSync(`data/index/${file}`, Buffer.from(out.buffer));
writeFileSync(`data/index/${base}.e5-small.json`, JSON.stringify({
  model: MODEL, dim, count: verses.length, file, version: bible.id, quant: 'int8 (x/127)',
  queryPrefix: 'query: ', passagePrefix: PREFIX, createdAt: new Date().toISOString(),
}, null, 2));
console.log(`\nOK: data/index/${file} (${(out.byteLength / 1e6).toFixed(1)} MB)`);
