# Tab Files — Organize. Practice. Play.

Aplicação web para organizar o repertório musical de quem toca guitarra, violão ou baixo: cadastre músicas, registre a **afinação de cada corda** (como no Songsterr), guarde **várias fontes de tablatura** por música, veja a **capa do álbum** e acompanhe seu aprendizado.

> Projeto integrador de Tecnologia de Construção de Software I. Até a Etapa 7 o projeto se chamava Riffly; a partir da Etapa 8 chama-se Tab Files.

## Problema que resolve
Quem estuda música espalha tablaturas, vídeos e anotações em vários lugares e esquece em qual afinação cada música está. O Tab Files concentra tudo: música, afinação, dificuldade, status de estudo e links das fontes.

## Funcionalidades
- Dashboard com resumo do repertório e músicas recentes (com capa).
- Biblioteca com filtros combinados (título, artista, afinação, dificuldade, status, gênero).
- Cadastro, edição, detalhes e exclusão de músicas (jornada CRUD completa).
- **Afinações personalizadas por corda**, com afinações prontas e instrumentos de 4 a 7 cordas.
- **Busca inteligente no iTunes** (ranking, sem duplicatas, títulos limpos) para preencher o cadastro.
- **Capas dos álbuns** na Biblioteca, no Início, nos detalhes e nas sugestões.
- **Múltiplas fontes de tablatura** por música, com tipo detectado pelo link.

## Tecnologias
React 19 + esbuild (front-end) · Node.js 18+ / Express 5 (API REST) · PostgreSQL (persistência) · iTunes Search API (catálogo). Testes com `node:test` e Playwright.

## Como executar
**Windows:** instale Node.js e PostgreSQL, execute `INICIAR_TAB_FILES.bat` e, na primeira vez, informe a senha do PostgreSQL no `src/backend/.env` que ele abrir. A aplicação abre em http://localhost:3000/.

**Manual:**
```bash
cd src/backend  && npm install              # copie .env.example para .env e informe DB_PASSWORD
cd ../frontend  && npm install && npm run build
cd ../backend   && npm start                # http://localhost:3000/
```
O banco e as tabelas são criados/atualizados automaticamente ao iniciar a API (`src/backend/database/schema.sql`, idempotente, preserva dados existentes).

## Como testar
```bash
npm install                      # na raiz (Playwright)
npx playwright install chromium
npm test                         # 26 testes + verificação do nome "Tab Files"
npm run test:e2e                 # jornada completa no navegador
```
Detalhes em `COMO_TESTAR.txt`. Coleção Postman: `src/backend/postman/`.

## Estrutura
```
README.md  COMO_TESTAR.txt  INICIAR_TAB_FILES.bat
docs/        proposta, etapas, arquitetura.md, evidencias.md, evidencias/
src/backend/ API (routes, controllers, services, repositories, database/)
src/frontend/ React (pages, components, context, hooks, services, utils)
tests/       backend, frontend, e2e e verificar-nome.js
```

## Documentação
- [Etapa 08 — React, componentes e estado](docs/etapa-08.md)
- [Arquitetura e decisões técnicas](docs/arquitetura.md)
- [Evidências](docs/evidencias.md)
- [API e modelo de dados](src/backend/README.md)
- Etapas anteriores: [Etapa 05](docs/etapa-05.md) · [Etapa 07](docs/etapa-07.md) (históricas: descrevem a versão com HTML/JS puro)

## Limitações conhecidas
- Busca no iTunes e capas exigem internet.
- Sem autenticação (uso local, um usuário).
- O banco mantém o nome `riffly` por compatibilidade (configurável em `DB_NAME`).
