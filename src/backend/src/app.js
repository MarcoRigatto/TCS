const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const pool = require("./config/database");
const musicasRoutes = require("./routes/musicas.routes");
const catalogoRoutes = require("./routes/catalogo.routes");
const errorMiddleware = require("./middlewares/error.middleware");
const notFoundMiddleware = require("./middlewares/notFound.middleware");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api", (req, res) => res.status(200).json({
    nome: "Tab Files API",
    versao: "2.0.0",
    persistencia: "PostgreSQL",
    endpoints: {
        listar: "GET /api/musicas",
        consultar: "GET /api/musicas/:id",
        criar: "POST /api/musicas",
        atualizar: "PUT /api/musicas/:id",
        excluir: "DELETE /api/musicas/:id",
        catalogo: "GET /api/catalogo/busca?termo=...",
        saude: "GET /api/health"
    }
}));

app.get("/api/health", async (req, res, next) => {
    try {
        await pool.query("SELECT 1");
        res.status(200).json({ api: "ok", banco: "conectado" });
    } catch (error) { next(error); }
});

app.use("/api/musicas", musicasRoutes);
app.use("/api/catalogo", catalogoRoutes);

// Aplicação React compilada (src/frontend/dist), servida na mesma porta da API.
const pastaFront = path.join(__dirname, "..", "..", "frontend", "dist");
if (fs.existsSync(path.join(pastaFront, "index.html"))) {
    app.use(express.static(pastaFront));
} else {
    app.get("/", (req, res) => res.status(200).json({
        mensagem: "API Tab Files funcionando! A interface ainda não foi compilada: execute 'npm run build' em src/frontend.",
        endpointPrincipal: "/api/musicas"
    }));
}

app.use(notFoundMiddleware);
app.use(errorMiddleware);
module.exports = app;
