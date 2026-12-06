# Lâmpada

> “Lâmpada para os meus pés é a tua palavra” (Sl 119:105)

Bíblia, plano de leitura e esboços de pregação num só lugar. É um app web em português do Brasil, feito primeiro para o celular e que também funciona no tablet. Ele guarda tudo no próprio aparelho e funciona offline. Não tem rede social, feed nem comentários: o foco é estudar e pregar.

## O que já faz

| Tela | Recursos |
|---|---|
| **Início** | Últimos esboços, leitura recente, plano do dia, atalhos para novo esboço |
| **Bíblia** | Livro/capítulo/versão, fonte ajustável, busca por referência (`Jo 3:16`, `tg 2.19`, `1 Jo 4`) e por palavra, favoritos, histórico, comparar versões, inserir versículo no esboço com um toque |
| **Plano** | Bíblia em 1 ano, NT em 90 dias, Salmos e Provérbios em 60 dias; progresso por dia e por capítulo |
| **Esboços** | Lista por data, tema, igreja, série e texto-base; criar, editar, duplicar, arquivar, excluir e buscar |
| **Editor** | Título, texto-base, data, igreja, tema, série; tópicos e sub-tópicos reordenáveis; salvamento automático com “Salvo agora” |
| **Modo Púlpito** | Tela limpa, fonte grande, claro/escuro, tópico atual destacado, rolagem suave, cronômetro discreto, tela sempre acesa, pedal ou teclado (setas, PageUp/PageDown) e botão para ocultar o que é “só se der tempo” |

### Regras centrais
- **Texto de referência:** o esboço mostra só a sigla (`Tg 2:19`). Ao tocar nela, abre uma janela por cima do esboço com o versículo completo, a versão e o botão **Abrir na Bíblia**. O **X** fecha e volta ao mesmo ponto da leitura. Isso vale para o texto-base e para qualquer referência do esboço.
- **Destaques com popup:** selecione uma palavra ou trecho, toque em **Destacar** e escolha a categoria/cor. As categorias são editáveis: amarelo (palavra-chave), verde (versículo), azul (ilustração), rosa (apelo/aplicação) e roxo (explicação/original). Cada destaque tem título, mini-anotação, versículos relacionados e a opção “só falar se der tempo”. Tocar no destaque abre o popup, tanto no editor quanto no Púlpito.
- **Dois tipos de esboço:** o *Estudo* é completo. O *Púlpito* é enxuto, com palavras-chave. O botão **Converter para esboço de púlpito** cria uma cópia vinculada e não altera o estudo. Você escolhe entre “Resumir para mim” (1ª frase de cada tópico, com destaques e referências como palavras-chave) e “Copiar tudo”.
- **PDF:** versão *limpa*, sem anotações, ou *completa*, com as anotações dos destaques e os versículos citados no final. Usa a impressão do sistema (“Salvar como PDF”).

## Sugerir versículo (IA local)

No editor, toque em **Sugerir versículo** e escreva uma frase, um tema ou o desfecho da pregação. O app mostra de 3 a 5 versículos, cada um com sigla, versão e o motivo da combinação. **Você escolhe; nada é inserido sozinho.** No esboço entra só a sigla.

Como funciona (local-first):

1. **Semântica no aparelho:** o modelo [`Xenova/multilingual-e5-small`](https://huggingface.co/Xenova/multilingual-e5-small) (multilíngue, ~118 MB quantizado) roda no navegador via [Transformers.js](https://huggingface.co/docs/transformers.js). Ele transforma a frase num vetor e compara com o **índice pré-calculado** dos 31.102 versículos, que **já vem no repositório** (`data/index/blivre.e5-small.bin`, 11,9 MB). Não há LLM generativo no celular.
2. **Híbrido:** a nota final soma o sentido da frase com os temas pastorais e as palavras-chave. Versículos muito curtos, listas de nomes e genealogias são rebaixados.
3. **Offline:** na primeira vez, com internet, o modelo é baixado (~118 MB) e fica no cache do navegador. Em *Ajustes › IA local › Testar modelo* você já faz essa carga. Depois tudo funciona sem internet.
4. **Reserva:** se o modelo ou o índice faltarem, entra a busca por palavras-chave (BM25), ampliada com ~50 temas pastorais e seus versículos clássicos (`js/themes.js`, que você pode editar).
5. **Privacidade:** o texto do esboço nunca sai do aparelho. A **IA em nuvem** vem desligada. Se você ligar em Ajustes, aparece uma caixa extra que envia **só a frase digitada** para um serviço compatível com a API da OpenAI, usando a sua chave. As referências devolvidas são conferidas com a Bíblia local.

### Gerar o índice de busca

```bash
npm install            # instala @huggingface/transformers (só para o script)
npm run build-index    # lê data/bible/blivre.json → data/index/blivre.e5-small.{bin,json}
```
O índice já está incluído. Só gere de novo se trocar o texto-base. Leva ~5 minutos num computador comum e gera ~12 MB (int8). Com o modelo já baixado numa pasta, funciona sem internet: `node scripts/build-index.mjs data/bible/blivre.json --models ./models`. O app também pode gerar o índice **no próprio aparelho** em *Ajustes › IA local*. É mais lento, mas o progresso fica salvo.

## Bíblia e versões

| Versão | Situação |
|---|---|
| **BLIVRE**: Bíblia Livre | Incluída. © Diego Santos, Mario Sérgio e Marco Teles, [CC BY 4.0 BR](http://creativecommons.org/licenses/by/4.0/br/). Fonte do JSON: [eversondeveloper/bibialivrejson](https://github.com/eversondeveloper/bibialivrejson). Adaptação: no Sl 119 foram removidos os títulos acrósticos (Alef, Bete…) colados no 1º versículo de cada estrofe. |
| **ARC1911**: Almeida Revista e Corrigida 1911 | Incluída. Texto de 1911 em domínio público, com ortografia atualizada para o português do Brasil por [RomuloCSR/biblia-almeida-arc-1911-site](https://github.com/RomuloCSR/biblia-almeida-arc-1911-site) (CC0 1.0). Mesmo estilo da família Almeida usada nas igrejas. Permite **comparar versões** sem licença paga. |
| **ACF**: Almeida Corrigida Fiel | Direitos da SBTB. Não incluída. |
| **ARA**: Almeida Revista e Atualizada | Direitos da SBB. Não incluída. |
| **NTLH**: Nova Tradução na Linguagem de Hoje | Direitos da SBB. Não incluída. |
| **NVI**: Nova Versão Internacional | Direitos da Biblica, Inc. Não incluída. |
| **OUTRA** | Espaço para um arquivo seu (por exemplo, outra versão livre) |

A arquitetura já está pronta para plugar cada versão protegida, de duas formas:
- **Arquivo licenciado:** em *Ajustes › Versões › Importar arquivo*. O texto fica no IndexedDB **deste aparelho** e nunca vai para o repositório. Formatos aceitos: `{"books":[{"c":[["v1","v2"],…]}]}` ou `[{"chapters":[[…]]}]`.
- **API autorizada:** URL com `{livro}`, `{livroNum}` e `{cap}`, mais o cabeçalho e a chave. Os capítulos lidos ficam em cache para leitura offline.

Para converter outro texto **livre** para o formato do app:
```bash
node scripts/convert-bible.mjs entrada.json TB "Tradução Brasileira" "Domínio público"
```

## Instalação

Não há etapa de build. São arquivos estáticos.

```bash
git clone https://github.com/pretolancer01/l-mpada.git
cd l-mpada
npm start              # abre em http://localhost:8080
```

**Publicar no celular (GitHub Pages, grátis):**
1. No repositório: *Settings › Pages › Source: Deploy from a branch › Branch: `main` / `(root)` › Save*.
2. Em 1 ou 2 minutos o app fica em `https://pretolancer01.github.io/l-mpada/`.
3. Abra esse endereço no celular e escolha **Adicionar à tela inicial**. O app abre em tela cheia e funciona offline (service worker em `sw.js`).
4. Com internet, abra *Ajustes › IA local › Testar modelo* uma vez para baixar o modelo.

No GitHub Pages funcionam o PDF (impressão do sistema), a IA local e o salvamento permanente no aparelho. O plano gratuito do GitHub exige repositório **público** para o Pages. Os esboços continuam privados, porque ficam só no aparelho.

## Estrutura

```
index.html  css/app.css  sw.js  manifest.webmanifest  icons/
js/app.js        rotas (#inicio, #biblia, #plano, #esbocos, #esboco-ID, #pulpito-ID, #ajustes)
js/store.js      IndexedDB (tudo local) + backup
js/bible.js      versões, referências (parse/format), leitura, busca
js/outline.js    modelo de esboço, destaques, referências, conversão estudo → púlpito
js/suggest.js    sugestão de versículo: embeddings locais + reserva BM25 + nuvem opcional
js/themes.js     temas pastorais e versículos clássicos
js/pdf.js        exportação PDF (limpo/completo)
js/ui.js         popups (versículo, destaque), favoritos, histórico, “Salvo agora”
js/v-*.js        telas
data/bible/      textos livres no formato do app
data/index/      índice semântico gerado pelo script
scripts/         convert-bible.mjs, build-index.mjs
```

### Modelo de dados (IndexedDB, chave `outline:<id>`)
```
Esboço(id, tipo: estudo|pulpito, estudoOrigemId, titulo, textoBase, versao, data, igreja, tema, serie, notas, topicos[], referencias[], destaques[], arquivado)
Tópico(id, texto, ordem, subtopicos[])
Referência(id, esbocoId, sigla, livro, capitulo, versiculos[], versao)
Destaque(id, esbocoId, trecho, cor, categoria, titulo, anotacao, versiculosRelacionados, falarSeDerTempo)
Favorito(ref, versao) · PlanoLeitura(dia, capitulos, concluido) · categorias · settings
```
O texto dos tópicos é HTML limpo (`sanitize`): `<mark data-h>` liga a palavra ao destaque e `<span class="ref" data-ref>` liga a sigla à referência.

## O que NUNCA vai para o repositório
- Traduções protegidas sem licença (`data/licensed/` está no `.gitignore`)
- Chaves de API e senhas (`.env`, `*.key`)
- Esboços pessoais e backups (`lampada-backup-*.json`, `*.pdf`). Os esboços vivem nos dados do app.

## Próximos passos sugeridos
1. Licenciar ACF/ARA/NTLH/NVI (SBTB, SBB, Biblica)
2. Tempo por tópico no Modo Púlpito (ensaio)
3. Aviso discreto de tempo alvo por tópico
4. Biblioteca de ilustrações reaproveitáveis, com aviso de repetição por igreja
5. Histórico do que já foi pregado em cada igreja e série
6. Planejar séries com calendário
7. Sincronização criptografada entre celular e tablet
8. Referências cruzadas (Treasury of Scripture Knowledge, domínio público)
9. Léxico Strong grego/hebraico para as notas “original”
10. Tablet em duas colunas: Bíblia ao lado do esboço, com arrastar e soltar
11. Contas opcionais e esboços-modelo compartilháveis, sem anotações pessoais, para outros pastores
12. Interface em espanhol

## Licenças
- Código: MIT (`LICENSE`)
- Texto bíblico BLIVRE: CC BY 4.0 BR, com o crédito exibido no app e no PDF
- Texto bíblico ARC1911: domínio público (ortografia atualizada sob CC0 1.0)
- Modelo e5-small: MIT (intfloat/multilingual-e5-small)
