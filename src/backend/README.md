# Tab Files API — Etapa 08

API REST construída com Node.js, Express e PostgreSQL. O acesso ao banco fica isolado na camada `repositories`; controllers, services e routes mantêm suas responsabilidades separadas. Em produção local, a mesma porta (3000) também serve a interface React compilada.

## Requisitos
- Node.js 18 ou superior e npm
- PostgreSQL em execução

## Configuração
1. Copie `.env.example` para `.env` e informe a senha do usuário `postgres` em `DB_PASSWORD`. Não compartilhe o `.env`.
2. Instale as dependências: `npm install`.
3. Inicie: `npm start` (ou `npm run dev` para reiniciar ao salvar).

Ao iniciar, a API **cria o banco (se não existir) e aplica `database/schema.sql`**, que é idempotente: serve tanto para um banco novo quanto para o banco das etapas anteriores (nada é apagado). Para desativar, use `AUTO_MIGRATE=false` no `.env`. O script também pode ser executado manualmente no pgAdmin (Query Tool).

> O banco continua se chamando `riffly` (nome original do projeto) para não quebrar instalações existentes. Para usar outro nome, altere `DB_NAME`.

Verificação: http://localhost:3000/api/health

## Modelo de dados
- `artists`: `id` (PK), `name` (único).
- `songs`: `id` (PK), `title`, `artist_id` (FK → `artists.id`), `album`, `tuning` (nome da afinação), **`tuning_notes` (JSONB, notas por corda)**, `instrument`, `status`, `genre`, `difficulty`, `link`, `observations`, `tags` (JSONB), **`sources` (JSONB, várias fontes)**, **`artwork_url` (capa)**, `created_at`, `updated_at`.
- Relacionamento 1:N: um artista possui várias músicas.

## Endpoints
| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/musicas` | Lista músicas (com artista) |
| GET | `/api/musicas/:id` | Consulta uma música |
| POST | `/api/musicas` | Cria música (cria/reaproveita o artista) |
| PUT | `/api/musicas/:id` | Atualiza os campos enviados |
| DELETE | `/api/musicas/:id` | Exclui |
| GET | `/api/catalogo/busca?termo=...&limite=8` | Busca no iTunes: ranking, sem duplicatas, capas ampliadas, cache de 10 min |
| GET | `/api/health` | Saúde da API e do banco |

### Exemplo de POST
```json
{
  "titulo": "Chop Suey!",
  "artista": "System of a Down",
  "album": "Toxicity",
  "genero": "Metal",
  "instrumento": "Guitarra",
  "dificuldade": "Avançada",
  "status": "Aprendendo",
  "afinacao": "Personalizada",
  "afinacaoNotas": ["C2", "G2", "C3", "F3", "A3", "E4"],
  "tags": ["Metal", "Riff"],
  "artworkUrl": "https://exemplo.com/capa.jpg",
  "fontes": [
    { "tipo": "Songsterr", "nome": "Versão original", "url": "https://www.songsterr.com/" },
    { "tipo": "YouTube", "url": "https://www.youtube.com/" }
  ]
}
```
Resposta `201`: `{ "mensagem": "Música criada com sucesso.", "dados": { "id": 1, ... } }`.

### Regras de validação (HTTP 400)
- `titulo` e `artista` obrigatórios na criação; campos desconhecidos são recusados.
- `afinacaoNotas`: de 4 a 8 notas no formato `E2`, `F#3` ou `Bb1` (da corda grave para a aguda); `null` remove as notas.
- `fontes`: até 20; cada uma com `url` HTTP/HTTPS válida (sem repetir), `tipo` e `nome` opcionais.
- `artworkUrl`: HTTP/HTTPS válida.
- Erros seguem sempre o formato `{ "erro": { "status": 400, "mensagem": "..." } }`. Falha do iTunes: 502. Banco indisponível: 503.

### Catálogo iTunes
`GET /api/catalogo/busca?termo=everlong foo fighters` devolve `{ dados: [{ titulo, artista, album, genero, anoLancamento, artworkUrl, miniaturaUrl, linkCatalogo }], total, emCache }`. A API consulta `https://itunes.apple.com/search` (variável opcional `ITUNES_API_URL`), remove sufixos como "- Remastered 2009", descarta duplicatas, rebaixa versões karaokê/tributo/ao vivo e amplia a capa de 100 px para 600 px.

## Testes
`npm test` executa 16 testes (`../../tests/backend`). Os de API usam um banco separado (`tab_files_teste`, criado automaticamente) e são ignorados se o PostgreSQL não estiver acessível. A coleção Postman está em `postman/Tab_Files_API_Etapa_08.postman_collection.json`.
