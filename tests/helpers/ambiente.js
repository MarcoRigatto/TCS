// Carrega as credenciais do PostgreSQL a partir de src/backend/.env (ou das variáveis de ambiente).
const path = require("path");
const BACKEND = path.join(__dirname, "..", "..", "src", "backend");
try { require(path.join(BACKEND, "node_modules", "dotenv")).config({ path: path.join(BACKEND, ".env") }); } catch { /* sem .env: usa o ambiente */ }
module.exports = { BACKEND };
