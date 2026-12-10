const catalogoService = require("../services/catalogo.service");

async function buscar(req, res, next) {
    try {
        const { termo, limite } = req.query;
        const { resultados, emCache } = await catalogoService.buscar(termo, { limite });
        res.status(200).json({ dados: resultados, total: resultados.length, termo: String(termo).trim(), fonte: "iTunes Search API", emCache });
    } catch (error) { next(error); }
}

module.exports = { buscar };
