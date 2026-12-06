#!/usr/bin/env node
// Calcula a versão do app (hash dos arquivos) e grava em sw.js e js/version.js.
// Rode antes de publicar: `npm run release`. Assim o celular detecta a atualização sozinho.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sw = readFileSync('sw.js', 'utf8');
const files = JSON.parse(sw.match(/const APP_FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'))
  .filter((f) => f !== './' && f !== 'js/version.js');
const h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(f));
const version = h.digest('hex').slice(0, 10);
writeFileSync('sw.js', sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
const date = new Date().toISOString().slice(0, 10);
writeFileSync('js/version.js', `// Gerado por scripts/release.mjs\nexport const APP_VERSION = '${version}';\nexport const APP_DATE = '${date}';\n`);
console.log(`Versão ${version} (${date})`);
