// Verificação do nome do aplicativo: o produto agora se chama "Tab Files".
// Procura o nome antigo ("Riffly") em arquivos que o usuário enxerga (código-fonte, interface, README, docs atuais).
//   node tests/verificar-nome.js
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const IGNORAR_PASTAS = new Set(["node_modules", "dist", ".git", "evidencias"]);
// Arquivos históricos (etapas 1–7, quando o projeto ainda se chamava Riffly) e scripts SQL legados.
const PERMITIDOS = [
  /docs[\\/]etapa-0[1-7]\.md$/, /database[\\/]etapa-07\.sql$/, /data[\\/]musicas\.json$/,
  /tests[\\/]verificar-nome\.js$/, /tests[\\/]e2e[\\/]executar\.js$/, /package-lock\.json$/
];
// Menções que continuam corretas: o banco "riffly" não é renomeado para não quebrar instalações existentes.
const EXCECOES_LINHA = [/DB_NAME/i, /banco\s+["`]?riffly/i, /nome original/i, /originalmente/i, /antigo(s)? nome/i, /chamado Riffly/i, /chamava Riffly/i, /antigo Riffly/i, /de Riffly para/i, /["“']Riffly["”']/i, /database["`]?\s*[:=]\s*process\.env\.DB_NAME/i, /\|\| "riffly"/];

const achados = [];
function varrer(pasta) {
  for (const nome of fs.readdirSync(pasta)) {
    const caminho = path.join(pasta, nome);
    const stat = fs.statSync(caminho);
    if (stat.isDirectory()) { if (!IGNORAR_PASTAS.has(nome)) varrer(caminho); continue; }
    if (!/\.(js|jsx|mjs|json|md|html|css|txt|bat|sql|svg|example)$/i.test(nome) && nome !== ".env.example") continue;
    if (PERMITIDOS.some(regex => regex.test(caminho))) continue;
    fs.readFileSync(caminho, "utf8").split(/\r?\n/).forEach((linha, i) => {
      if (/riffly/i.test(linha) && !EXCECOES_LINHA.some(regex => regex.test(linha))) {
        achados.push(`${path.relative(RAIZ, caminho)}:${i + 1}: ${linha.trim().slice(0, 110)}`);
      }
    });
  }
}
varrer(RAIZ);

if (achados.length) {
  console.error(`✗ O nome antigo ainda aparece em ${achados.length} lugar(es):\n  ` + achados.join("\n  "));
  process.exit(1);
}
console.log('✓ Nome verificado: nenhuma referência indevida a "Riffly" (o banco "riffly" é mantido de propósito).');
