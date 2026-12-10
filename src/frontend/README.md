# Tab Files — interface React (Etapa 08)

React 19 + esbuild. A API Node serve o resultado de `npm run build` (pasta `dist/`) em http://localhost:3000/.

```bash
npm install
npm run build   # gera dist/
npm run dev     # http://localhost:5173 (recompila ao salvar; API em http://localhost:3000)
npm test        # testes das funções puras (afinações, validação, reducer, rotas, filtros)
```

Estrutura de `src/`:

| Pasta | Conteúdo |
|---|---|
| `pages/` | Telas (Dashboard, Biblioteca, Detalhe, Formulário) |
| `components/` | Componentes reutilizáveis (SongCard, CoverArt, TuningEditor, SourcesEditor, CatalogoBusca...) |
| `context/` | Estado global (MusicasContext + reducer) e avisos (ToastContext) |
| `hooks/` | Hooks próprios (`useCatalogoBusca`) |
| `services/` | `api.js`: único ponto de acesso à API |
| `router/` | Roteamento por hash (`#/biblioteca`) |
| `utils/` | Funções puras: afinações, validação, filtros, formatação |
| `styles/` | CSS responsivo (breakpoints 1023px e 767px) |

A documentação completa está em [`../../docs/etapa-08.md`](../../docs/etapa-08.md).
