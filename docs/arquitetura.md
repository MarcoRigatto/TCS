# Arquitetura — Tab Files

## Visão geral

```
Navegador (React)  ──HTTP/JSON──▶  API Express (porta 3000)  ──SQL──▶  PostgreSQL
 src/frontend                       src/backend                          banco "riffly"
                                       │
                                       └──HTTP──▶ iTunes Search API (catálogo e capas)
```

A API também serve os arquivos compilados do front (`src/frontend/dist`), então uma única porta atende a interface e os dados.

## Back-end (camadas)

`Routes → Controllers → Services → Repositories → PostgreSQL`

| Camada | Responsabilidade | Arquivos |
|---|---|---|
| Routes | URLs e métodos HTTP | `routes/musicas.routes.js`, `catalogo.routes.js` |
| Controllers | Traduzem HTTP ↔ serviços | `controllers/` |
| Services | Validação e regras de negócio; integração com o iTunes | `services/musicas.service.js`, `validacao.js`, `catalogo.service.js` |
| Repositories | Único lugar com SQL | `repositories/musicas.repository.js` |
| Config | Pool de conexões e migração automática | `config/database.js`, `migrate.js` |
| Middlewares | Erros padronizados `{ erro: { status, mensagem } }` | `middlewares/` |

## Front-end

Páginas → componentes → utilitários puros; estado global em Context + reducer; acesso à API somente por `services/api.js`. Detalhes e árvore de componentes em [`etapa-08.md`](etapa-08.md).

## Banco de dados

`artists (1) ──< songs (N)`. `songs.tags`, `songs.sources` e `songs.tuning_notes` usam JSONB: são listas pequenas, sempre lidas junto com a música e sem consultas independentes. Esquema completo e idempotente em `src/backend/database/schema.sql`.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| PostgreSQL relacional | Relacionamento artista → músicas com chave estrangeira (Etapa 7) |
| JSONB para tags, fontes e notas das cordas | Listas pequenas e acopladas à música; evita três tabelas extras |
| React + esbuild | Componentização e estado declarativo com uma dependência de build |
| Context + useReducer | Estado global simples e testável |
| Hash routing | Sem dependência e sem configuração de servidor |
| Catálogo iTunes via API própria | Ranking, deduplicação, cache e tratamento de falhas centralizados |
| Migração automática no início | Evita esquecer scripts SQL; idempotente e segura em bancos existentes |
| Banco mantém o nome `riffly` | Compatibilidade com instalações existentes (configurável em `DB_NAME`) |
