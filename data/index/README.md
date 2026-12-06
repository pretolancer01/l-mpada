# Índice semântico dos versículos

Gerado por `npm run build-index`. Arquivos esperados:

- `blivre.e5-small.bin` — vetores int8 (31.102 × 384), ordem livro → capítulo → versículo
- `blivre.e5-small.json` — metadados (`model`, `dim`, `count`, `file`)

Sem estes arquivos, o "Sugerir versículo" usa a busca por palavras-chave e temas
(ou um índice gerado no próprio aparelho em Ajustes › IA local).
