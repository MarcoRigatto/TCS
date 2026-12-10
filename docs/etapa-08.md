# Etapa 08 — Aplicação com framework front-end (React)

> Projeto: **Tab Files** (antigo Riffly). Tag Git da entrega: `etapa-08`.

## 1. Objetivo e escolha tecnológica

A interface HTML/JS das etapas 2–5 foi reescrita em **React 19** e passou a consumir a API própria (Node + Express + PostgreSQL, Etapas 6 e 7). O pacote é gerado com **esbuild** (`src/frontend/build.mjs`): é uma única dependência de desenvolvimento, compila JSX em milissegundos e gera `dist/app.js` + `dist/app.css`, servidos pela própria API na porta 3000. Não há servidor extra para o front.

Por que React: o domínio tem telas com muito estado compartilhado (lista de músicas usada no dashboard, na biblioteca e nos detalhes), formulários dinâmicos (afinação por corda, fontes múltiplas) e atualização imediata após cada CRUD — exatamente o que componentes + estado declarativo resolvem melhor do que manipular o DOM à mão.

## 2. Como o React organiza componentes e estado (para explicar na auditoria)

**Componentes.** Cada parte da interface é uma função que recebe `props` e devolve JSX. A tela é uma árvore de componentes; quando o estado muda, o React recalcula a árvore e atualiza apenas o que mudou no DOM.

**Estado local (`useState`).** Dados que só interessam a um componente: valores do formulário (`SongForm`), filtros (`BibliotecaPage`), qual música está sendo excluída, termo digitado na busca.

**Estado global (Context + `useReducer`).** A lista de músicas é compartilhada por várias telas, então fica em `context/MusicasContext.jsx`. O reducer (`context/musicasReducer.js`, função pura) é o único lugar que altera a lista, com as ações `CARREGANDO`, `CARREGADO`, `FALHOU`, `ADICIONADA`, `ATUALIZADA` e `REMOVIDA`. As telas leem com `useMusicas()` e chamam `adicionar`, `atualizar`, `remover` e `carregar`, que fazem a requisição à API e só então despacham a ação — assim a interface nunca mostra algo que o servidor não confirmou.

**Efeitos (`useEffect`).** Carregar a lista ao abrir o app, cancelar buscas antigas, esperar o usuário parar de digitar (debounce), abrir/fechar o `<dialog>`.

**Hooks próprios.** `useMusica(id)` (acha a música no estado ou consulta a API) e `useCatalogoBusca()` (debounce + cancelamento + cache da busca iTunes).

**Comunicação entre componentes.**
- Pai → filho: `props` (ex.: `SongCard musica={...}`).
- Filho → pai: funções recebidas por props (`onExcluir`, `onChange`, `onSalvar`).
- Entre telas distantes: Context (lista de músicas; `rascunho` que leva os dados escolhidos no catálogo da Biblioteca ao formulário; `useToast()` para avisos).

**Roteamento.** `router/rotas.jsx` lê `window.location.hash` (`#/biblioteca`, `#/musicas/12/editar`...) e o `App` escolhe a página. O hash dispensa configuração de servidor.

### Árvore de componentes

```
App
├─ ToastProvider (avisos)  └─ MusicasProvider (estado global + ações)
│  ├─ Header
│  ├─ DashboardPage ── SummaryCards, SongCard*, Carregando/Erro/Vazio
│  ├─ BibliotecaPage ─ FilterPanel, SongCard*, ConfirmDialog, CatalogoBusca ── CatalogoResultado*
│  ├─ MusicaDetalhePage ─ CoverArt, StatusBadge, TuningDisplay, ConfirmDialog
│  └─ MusicaFormPage ─ SongForm ─ CatalogoBusca, CoverArt, Campo*, TuningEditor, SourcesEditor
└─ (* = componente reutilizado)
```

Reutilização: `SongCard` (Início e Biblioteca), `CoverArt` (cards, detalhes, formulário, sugestões), `CatalogoBusca` (formulário e Biblioteca), `ConfirmDialog` (Biblioteca e Detalhes), `Campo` (todos os campos), `Carregando/Erro/Vazio` (todas as telas).

## 3. Requisitos da Etapa 08 → onde estão

| Requisito | Implementação | Arquivos |
|---|---|---|
| Componentização | 15 arquivos de componentes + 4 páginas | `src/frontend/src/components/`, `pages/` |
| Reutilização | `SongCard`, `CoverArt`, `CatalogoBusca`, `ConfirmDialog`, `Campo`, `Feedback` usados em mais de uma tela | ver árvore acima |
| Comunicação entre componentes | props, callbacks, Context (`rascunho`, toasts, lista) | `SongForm.jsx`, `BibliotecaPage.jsx`, `MusicasContext.jsx` |
| Gerenciamento de estado | Context API + `useReducer` (global) e `useState` (local) | `context/MusicasContext.jsx`, `musicasReducer.js` |
| Consumo da API própria | `fetch` centralizado, JSON, timeout, erros tratados | `services/api.js` |
| Estados de carregamento | spinner na lista, botões "Salvando..."/"Excluindo...", "Consultando o catálogo..." | `Feedback.jsx`, `SongForm.jsx`, `CatalogoBusca.jsx` |
| Tratamento de erros | API fora do ar, 4xx/5xx com mensagem do servidor, música inexistente, catálogo indisponível; botão "Tentar novamente" | `api.js`, `Feedback.jsx`, `MusicaDetalhePage.jsx` |
| Formulários | cadastro/edição controlados, validação por campo, erros acessíveis (`aria-invalid`, `role="alert"`) | `SongForm.jsx`, `utils/validacao.js` |
| Atualização após CRUD | o reducer atualiza a lista; Início, Biblioteca e Detalhes refletem na hora, sem recarregar | `musicasReducer.js` |

## 4. Jornada completa: consultar → visualizar → criar → editar → excluir

1. **Consultar** — `#/biblioteca`: lista vinda de `GET /api/musicas`, com filtros combinados (título, artista, afinação, dificuldade, status, gênero) que atualizam enquanto se digita.
2. **Visualizar** — "Ver música" abre `#/musicas/:id` (`GET /api/musicas/:id` se não estiver no estado): capa, afinação com as notas de cada corda, tags, observações e todas as fontes.
3. **Criar** — "Cadastrar música" (`POST /api/musicas`). Dá para preencher à mão ou escolher uma sugestão do iTunes. Ao salvar, o app abre o detalhe da nova música com um aviso de sucesso.
4. **Editar** — "Editar música" abre o mesmo formulário preenchido (`PUT /api/musicas/:id`). O detalhe e a Biblioteca já mostram os novos dados.
5. **Excluir** — pelo card da Biblioteca ou pela tela de detalhes, com janela de confirmação (`DELETE /api/musicas/:id`). A lista se atualiza e um aviso confirma.

Essa jornada é executada automaticamente por `tests/e2e/executar.js` (ver seção 8).

## 5. Melhorias desta entrega

### 5.1 Afinações personalizadas (estilo Songsterr)
- `components/TuningEditor.jsx`: escolha uma afinação pronta (Standard, Drop D, Eb Standard, D Standard, Drop C, C Standard, Drop B, DADGAD, Double Drop D, Open G/D/E, Drop A, e as de baixo) ou ajuste **cada corda em semitons** com os botões − / +. As cordas aparecem da 1 (aguda) à última (grave), como nas tablaturas. Se as notas não coincidirem com nenhuma afinação pronta, vira **"Personalizada"** e o resumo mostra as notas (ex.: `D A D G B C`).
- O número de cordas segue o instrumento: Guitarra e Violão (6), Guitarra 7 cordas, Baixo (4) e Baixo 5 cordas. Trocar de instrumento com número de cordas diferente volta ao padrão do novo instrumento.
- Persistência: coluna `tuning_notes` (JSONB) guarda as notas ("E2", "F#3"...); `tuning` guarda o nome. Músicas antigas, sem notas salvas, têm as notas deduzidas pelo nome (`utils/afinacoes.js → resolverNotas`).
- Detalhes: `components/TuningDisplay.jsx` mostra as cordas como "pegs" com a nota e a oitava. Cards e filtro usam o nome da afinação.

### 5.2 Busca inteligente de músicas com iTunes
- Back-end: `GET /api/catalogo/busca` (`services/catalogo.service.js`) consulta a iTunes Search API e: **ordena por relevância** (título/artista, palavras inteiras, aceita "Artista - Música"), **remove duplicatas** (a mesma faixa em vários álbuns/remasterizações), **limpa títulos** ("- Remastered 2009", "(Single Version)"), **rebaixa** karaokê, tributo, "ao vivo" e coletâneas, **amplia a capa** de 100 px para 600 px e guarda um **cache** de 10 min. Falhas viram erro 502 com mensagem amigável.
- Front-end: `hooks/useCatalogoBusca.js` exige no mínimo 3 letras, espera 450 ms depois da última tecla (**debounce**), **cancela** a consulta anterior (`AbortController`) e guarda resultados já vistos.
- Usos: no cadastro, "Buscar no catálogo" preenche título, artista, álbum, gênero e capa; na Biblioteca, "Buscar músicas online" leva a sugestão escolhida ao cadastro.
- Isso substitui o antigo "enviar ao serviço de teste (JSONPlaceholder)" da Etapa 5, que não tinha utilidade para o usuário.

### 5.3 Capas dos álbuns na Biblioteca e nas sugestões
`components/CoverArt.jsx` exibe a capa (`artwork_url`) nos cards da **Biblioteca** e do **Início**, na tela de **detalhes**, no **formulário** e nas **sugestões** do iTunes (autocompletar do cadastro e busca da Biblioteca). Sem imagem, ou se ela falhar ao carregar, aparece um quadrado com as iniciais da música.

### 5.4 Nome "Tab Files" e sua verificação
O aplicativo foi renomeado de Riffly para **Tab Files** (cabeçalho, título da aba, rodapé, favicon, package.json, README, Postman, mensagens da API e script de inicialização). Duas verificações automáticas:
- `node tests/verificar-nome.js` varre código, interface e documentação atuais e **falha se encontrar "Riffly"**. Ficam de fora, de propósito: os documentos históricos das etapas 1–7 e o nome do banco `riffly`, mantido para não quebrar instalações existentes.
- O teste de navegador confere que a marca "Tab Files" aparece no cabeçalho e no título da aba em todas as telas e que nenhum "Riffly" está visível.

### 5.5 Múltiplas fontes por música
`components/SourcesEditor.jsx`: adicione quantas fontes quiser (tipo, nome opcional, link). O tipo é **sugerido pelo link** (YouTube, Songsterr, Ultimate Guitar, PDF, Guitar Pro). Links inválidos ou repetidos são recusados no formulário e também na API (`services/validacao.js`, máximo de 20 fontes). O detalhe lista todas com "Abrir fonte" e os cards mostram a quantidade.

## 6. Mudanças no banco e na API
- Nova coluna `songs.tuning_notes JSONB`. `songs.sources` passa a aceitar `{ tipo, nome?, url }` por item.
- `database/schema.sql` é idempotente e consolida o modelo (cria o que falta, amplia colunas curtas, preserva dados). A API o executa ao iniciar e cria o banco se necessário.
- Novos campos na API: `afinacaoNotas`; novo endpoint `GET /api/catalogo/busca`. Documentação e coleção Postman: `src/backend/README.md` e `src/backend/postman/`.

## 7. Decisões técnicas
- **Hash routing** em vez de uma biblioteca de rotas: zero dependências e nenhuma configuração de servidor.
- **Context + useReducer** em vez de Redux: o estado global é uma única lista; o reducer puro é fácil de testar.
- **A API serve o front compilado** (mesma origem): sem CORS e um único comando para iniciar.
- **A busca no iTunes passa pelo back-end**: permite ranking, deduplicação e cache, e esconde detalhes da API externa do front.
- **Funções puras separadas dos componentes** (`utils/`, `musicasReducer.js`, `interpretarRota.js`): testáveis sem navegador.
- **`<dialog>` nativo** para confirmações: foco, tecla Esc e acessibilidade já tratados pelo navegador.
- **Dados do servidor são a fonte da verdade**: o estado só muda depois da resposta da API.

## 8. Como executar e testar
Instruções completas em [`README.md`](../README.md) e `COMO_TESTAR.txt`.

```bash
npm test            # 26 testes: 16 do back-end (com PostgreSQL), 10 do front + verificação do nome
npm run test:e2e    # jornada completa no navegador (consultar → ver → criar → editar → excluir)
npm run evidencias  # repete a jornada e regrava os prints em docs/evidencias/etapa-08/
```

O teste de ponta a ponta usa um banco separado (`tab_files_e2e`) e um iTunes simulado (`tests/helpers/mock-itunes.js`), por isso não altera seus dados e não depende da internet. Cobre: carregamento, erro de API com nova tentativa, filtros, busca iTunes com capas, validações, afinação personalizada, múltiplas fontes, criar/editar/excluir, rotas inexistentes e nome do app.

## 9. Limitações conhecidas
- A busca no iTunes e o carregamento das capas exigem internet; sem ela, o cadastro manual continua funcionando e as capas mostram as iniciais.
- A iTunes Search API limita o número de consultas por minuto; o debounce e o cache reduzem o risco.
- Não há autenticação: o repertório é de uso local de um único usuário.
- Os prints em `docs/evidencias/etapa-08/` foram gerados com o iTunes simulado (capas ilustrativas "Tab Files"); com internet, as capas reais do iTunes aparecem no lugar.
- O front usa esbuild, sem Vite/Webpack: `npm run dev` recompila ao salvar, mas o navegador precisa ser recarregado manualmente (sem hot reload).
