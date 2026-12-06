<div align="center">

<img src="docs/imagens/banner.png" alt="Lâmpada: Bíblia, plano de leitura e esboços de pregação, do estudo ao púlpito" width="100%">

<br>

![Versão](https://img.shields.io/badge/versão-2.2-ff7a1a?labelColor=1c1a17)
![Android](https://img.shields.io/badge/Android-APK%20offline-ffd43b?labelColor=1c1a17)
![Offline](https://img.shields.io/badge/funciona-sem%20internet-ff7a1a?labelColor=1c1a17)
![IA local](https://img.shields.io/badge/IA-no%20próprio%20celular-f6f1e6?labelColor=1c1a17)
![Licença](https://img.shields.io/badge/código-MIT-f6f1e6?labelColor=1c1a17)

**[⬇ Baixar para Android (APK)](https://github.com/pretolancer01/l-mpada/releases/latest/download/Lampada.apk)** ·
**[Abrir no navegador](https://pretolancer01.github.io/l-mpada/)** ·
[Como usar](docs/GUIA-DE-USO.md) ·
[Arquitetura](#desempenho-e-offline) ·
[Dados e licenças](#dados-de-estudo) ·
[Próximos passos](#próximos-passos-sugeridos)

</div>

---

## Sobre

O **Lâmpada** junta, num só lugar, o que o pastor usa para preparar e pregar:

- **a Bíblia**, com versões livres, busca, favoritos, referências cruzadas e o original grego e hebraico;
- **o plano de leitura**, com o progresso por dia e por capítulo;
- **os esboços**, de estudo e de púlpito, com destaques que guardam uma mini-anotação e siglas que abrem o versículo por cima do texto;
- **o Modo Púlpito**, com letra grande, tópico atual em destaque, cronômetro discreto e tempo-alvo.

Tudo fica no aparelho e funciona sem internet. Não tem rede social, feed nem anúncios: o foco é estudar e pregar.

> “Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.” Salmo 119:105

<img src="docs/imagens/recursos.png" alt="Recursos do Lâmpada" width="100%">

## Telas

<table>
<tr>
<td align="center"><img src="docs/imagens/telas/inicio.png" width="200"><br><sub><b>Início</b><br>esboços recentes, leitura e plano</sub></td>
<td align="center"><img src="docs/imagens/telas/editor.png" width="200"><br><sub><b>Editor de esboço</b><br>texto-base só com a sigla</sub></td>
<td align="center"><img src="docs/imagens/telas/destaque.png" width="200"><br><sub><b>Destaque com anotação</b><br>abre num toque, X volta ao ponto</sub></td>
<td align="center"><img src="docs/imagens/telas/pulpito.png" width="200"><br><sub><b>Modo Púlpito</b><br>tópico atual, tempo-alvo, ensaio</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/imagens/telas/sugerir.png" width="200"><br><sub><b>Sugerir versículo</b><br>IA local, sem enviar o esboço</sub></td>
<td align="center"><img src="docs/imagens/telas/biblia.png" width="200"><br><sub><b>Bíblia</b><br>versões livres, busca, favoritos</sub></td>
<td align="center"><img src="docs/imagens/telas/original.png" width="200"><br><sub><b>Grego e hebraico</b><br>palavra por palavra, com Strong</sub></td>
<td align="center"><img src="docs/imagens/telas/agenda.png" width="200"><br><sub><b>Agenda e séries</b><br>próximas pregações</sub></td>
</tr>
</table>

<sub>Capturas geradas automaticamente num celular virtual (<code>tools/marca/capturas.py</code>), com dados de exemplo.</sub>

## O que já faz

| Tela | Recursos |
|---|---|
| **Início** | Últimos esboços, leitura recente, plano do dia, lembrete de backup, atalhos para novo esboço |
| **Bíblia** | Livro/capítulo/versão, fonte ajustável, busca por referência (`Jo 3:16`, `tg 2.19`, `1 Jo 4`) e por palavra, favoritos, histórico, comparar versões, referências cruzadas, grego/hebraico, inserir no esboço |
| **Plano** | Bíblia em 1 ano, NT em 90 dias, Salmos e Provérbios em 60 dias; progresso por dia e por capítulo |
| **Esboços** | Busca, filtros (livro, igreja, etiqueta, período), agenda e séries, biblioteca de ilustrações, arquivados e lixeira |
| **Editor** | Modelos de esboço, tópicos e sub-tópicos reordenáveis, destaques, referências, sugerir versículo, tempo-alvo, etiquetas, salvamento automático (“Salvo agora”) |
| **Modo Púlpito** | Letra grande, claro/escuro, tópico atual, rolagem suave, cronômetro com tempo-alvo, tempo por tópico, modo ensaio, texto-base em tela cheia, tela sempre acesa |

### Novidades (v2)
- **Púlpito:**
  - tempo-alvo com barra discreta, que fica amarela aos 80% e vermelha ao passar;
  - tempo gasto em cada tópico, com relatório real × planejado salvo no esboço;
  - **modo ensaio**, que avança os tópicos sozinho;
  - texto-base em **tela cheia**.
- **Estudo:**
  - **referências cruzadas** (Treasury of Scripture Knowledge, 304 mil referências);
  - **grego e hebraico** palavra por palavra, com Strong e verbete (STEPBible);
  - **modelos de esboço**: expositivo, temático, narrativo, introdução–desenvolvimento–apelo e os seus;
  - botão **✦ versículo** em cada tópico.
- **Organização:**
  - **agenda** e **planejar série** (cria os esboços com datas e textos);
  - **biblioteca de ilustrações**, com aviso de "já usada nesta igreja";
  - **etiquetas** e **filtros** por livro, igreja, etiqueta e período;
  - **lixeira** de 30 dias.
- **Dados seguros:**
  - backup com lembrete, compartilhado pelo celular (Drive, Gmail, WhatsApp);
  - **backup protegido por senha** (AES-256);
  - **sincronização** celular ⇄ tablet por mescla: vale a versão mais recente de cada esboço.
- **Acabamento:**
  - apresentação no primeiro uso com esboço de exemplo;
  - nome do pastor na saudação e no PDF;
  - tamanho do texto do app e **alto contraste**;
  - **compartilhar esboço como modelo** (sem anotações);
  - **interface em espanhol**, com a **Reina-Valera 1909**.

### Novidades (v2.1)
- **Anotações na própria Bíblia:** grife versículos em 5 cores e escreva notas. Elas aparecem sempre que você lê o texto e também nos popups do esboço.
- **Introdução dos 66 livros:** autor, data, destinatários, tema e versículo-chave, no botão "Sobre o livro".
- **Concordância do original:** todas as passagens onde uma palavra grega ou hebraica aparece (368 mil ocorrências).
- **Roteiro de preparo:** ideia central e 8 etapas para marcar no esboço de estudo.
- **Resumo para a igreja:** texto pronto para o WhatsApp, com palavras-chave em negrito e sem anotações pessoais.
- **PDF em meia folha (A5):** letra grande, para levar ao púlpito no papel.
- **Tablet: Bíblia ao lado.** Um toque no versículo insere a sigla no tópico.
- **Sincronização automática pelo Google Drive:** pasta oculta e privada do app no seu Drive. Requer um ID de cliente OAuth gratuito; o passo a passo está em Ajustes.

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
| **ACF**: Almeida Corrigida Fiel | Incluída **só no app Android**, com autorização da Sociedade Bíblica Trinitariana do Brasil (SBTB). No repositório fica apenas cifrada (`assinatura/textos-licenciados.enc`, AES-256-GCM), e só o build oficial com a chave de assinatura a abre. Não aparece no site público. |
| **ARC1911**: Almeida Revista e Corrigida 1911 | Incluída. Texto de 1911 em domínio público, com ortografia atualizada para o português do Brasil por [RomuloCSR/biblia-almeida-arc-1911-site](https://github.com/RomuloCSR/biblia-almeida-arc-1911-site) (CC0 1.0). Mesmo estilo da família Almeida usada nas igrejas. Permite **comparar versões** sem licença paga. |
| **RV1909**: Reina-Valera 1909 (español) | Incluída. Domínio público (CC0), via [BibleAquifer/ReinaValera1909](https://github.com/BibleAquifer/ReinaValera1909). |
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

## Dados de estudo
| Dado | Fonte | Licença | Script |
|---|---|---|---|
| Referências cruzadas (`data/xref/`) | Treasury of Scripture Knowledge via [CrossReferences.org](https://github.com/CrossReferences-org/bible-cross-references) | CC BY 4.0 | `python3 scripts/build-xref.py crossreferences_kjv.tsv` |
| Concordância (`data/original/conc/`) | Derivada dos dados acima | CC BY 4.0 | `python3 scripts/build-concordance.py` |
| Introdução dos livros (`data/intro.json`) | Texto próprio do Lâmpada | MIT | — |
| Grego/hebraico e léxico (`data/original/`) | [STEPBible.org](https://github.com/STEPBible/STEPBible-Data): TAHOT, TAGNT, TBESH, TBESG (Tyndale House) | CC BY 4.0 | `python3 scripts/build-original.py <pasta STEPBible-Data>` |
| Reina-Valera 1909 | [BibleAquifer](https://github.com/BibleAquifer/ReinaValera1909) | CC0 | `python3 scripts/usfm-to-lampada.py <pasta usfm> RV1909 …` |

Os sentidos das palavras gregas e hebraicas estão em inglês: é o que a fonte livre oferece. Todos os arquivos são divididos por livro e só são baixados quando usados.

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

## App Android (APK)

**[Baixar Lampada.apk](https://github.com/pretolancer01/l-mpada/releases/latest/download/Lampada.apk)** (Android 8+, ~175 MB). Tudo vem dentro do app, então ele funciona sem internet desde a primeira abertura: Bíblias, referências cruzadas, hebraico/grego, introduções, índice de versículos, **modelo de IA local** (multilingual-e5-small) e o motor Transformers.js/ONNX.

Como é montado (sem Android SDK na máquina):

1. `android/` é uma casca nativa em Java: um WebView que serve `assets/www` em `https://appassets.androidplatform.net/` e oferece uma ponte (`js/native.js`) para PDF (impressão do Android), compartilhar arquivos e textos, copiar, tela acesa no púlpito, seletor de arquivos e botão voltar.
2. O workflow **APK Android** compila a casca a cada mudança em `android/`.
3. `scripts/montar-apk.py` junta a casca com o app, os dados, a biblioteca e o modelo, e assina com APK Signature Scheme v2.
4. Com o segredo `LAMPADA_CHAVE_PEM` cadastrado no repositório (Settings › Secrets and variables › Actions), o mesmo workflow publica o APK completo sozinho. O certificado público fica em `assinatura/certificado-lampada.der`. **Sempre use a mesma chave**: só assim o Android aceita atualizar o app sem apagar os esboços.

No APK, a sincronização com o Google Drive fica oculta (o login do Google não funciona dentro de WebView); use o backup criptografado e escolha Drive na tela de compartilhar.

## Desempenho e offline

Medido num celular virtual (Pixel 7, CPU 4× mais lenta e 4G lento de 1,6 Mbps):

| | Antes | Agora |
|---|---|---|
| 1ª abertura (tela inicial) | 8,4 s | 1,4 s |
| Aberturas seguintes | 2,7 s | 0,2 s |
| Sem internet | não abria | 0,2 s (todas as telas e a busca) |
| Travamentos da tela | 1,8 s | nenhum |

Como:
- **Um livro por vez.** O leitor abre só o arquivo do livro (`data/bible/<versao>/NN.json`), sem esperar a Bíblia inteira.
- **Processo paralelo** (`js/engine.js`, Web Worker). Busca por palavra, temas, índice semântico e modelo de IA rodam fora da tela, então a interface nunca trava.
- **Service worker** (`sw.js`):
  - o app abre do cache na hora;
  - a Bíblia Livre fica guardada para uso offline;
  - a ARC 1911, o índice e a biblioteca de IA entram no cache no primeiro uso;
  - as atualizações chegam como versão fechada, com o aviso **“Nova versão disponível · Atualizar”**, e nunca no meio do uso.
- **Fontes embutidas** (Literata e Figtree, SIL OFL): sem depender do Google Fonts e funcionando offline.
- **Salvamento à prova de celular:** o esboço é gravado na hora quando o app vai para segundo plano.
- **Botão voltar do Android** fecha a janela aberta (versículo, destaque, sugestão) sem sair do esboço.

### Publicar uma nova versão
```bash
npm run release   # calcula a versão (hash dos arquivos) e grava em sw.js e js/version.js
git commit -am "…" && git push
```
Os celulares recebem o aviso de atualização na próxima vez que abrirem o app.

## Estrutura

```
index.html  css/app.css  sw.js  manifest.webmanifest  icons/
js/app.js        rotas (#inicio, #biblia, #plano, #esbocos, #esboco-ID, #pulpito-ID, #ajustes), atualizações
js/engine.js     processo paralelo: Bíblia completa, busca, temas, IA local (Web Worker)
js/text.js       livros, referências e normalização (sem tela; usado pela interface e pelo worker)
js/store.js      IndexedDB (tudo local) + backup
js/bible.js      versões, referências (parse/format), leitura, busca
js/outline.js    modelo de esboço, destaques, referências, conversão estudo → púlpito
js/suggest.js    sugestão de versículo (cliente do worker) + nuvem opcional
js/themes.js     temas pastorais e versículos clássicos
js/pdf.js        exportação PDF (limpo/completo)
js/ui.js         popups (versículo, destaque), favoritos, histórico, “Salvo agora”
js/v-*.js        telas
data/bible/      textos livres: arquivo completo + um arquivo por livro
fonts/           Literata e Figtree (SIL Open Font License)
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
- A chave privada de assinatura do APK (`*.pem`, `*.jks`, `*.keystore`): fica só com o dono e no segredo `LAMPADA_CHAVE_PEM`
- Esboços pessoais e backups (`lampada-backup-*.json`, `*.pdf`). Os esboços vivem nos dados do app.

## Próximos passos sugeridos
- Sentidos do léxico em português (tradução dos ~14 mil verbetes breves)
- Siglas dos livros em espanhol na interface em espanhol (hoje as siglas seguem o padrão português)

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
