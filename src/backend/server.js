require("dotenv").config();
const app = require("./src/app");
const pool = require("./src/config/database");
const { migrar } = require("./src/config/migrate");

const PORT = process.env.PORT || 3000;

async function iniciar() {
    if (process.env.AUTO_MIGRATE !== "false") {
        try {
            await migrar();
            console.log("Banco de dados verificado (database/schema.sql aplicado).");
        } catch (erro) {
            // A API sobe mesmo assim: /api/health informa o problema de conexão.
            console.error("Nao foi possivel preparar o banco de dados:", erro.message);
        }
    }

    const servidor = app.listen(PORT, () => {
        console.log(`Tab Files API rodando em http://localhost:${PORT}`);
        console.log(`Aplicacao web:        http://localhost:${PORT}/`);
        console.log(`Documentacao basica:  http://localhost:${PORT}/api`);
    });

    async function encerrar() {
        servidor.close(async () => {
            await pool.end();
            process.exit(0);
        });
    }
    process.on("SIGINT", encerrar);
    process.on("SIGTERM", encerrar);
}

iniciar();
