function notFoundMiddleware(req, res) {
    res.status(404).json({
        erro: "Rota não encontrada.",
        caminho: req.originalUrl,
        metodo: req.method
    });
}

module.exports = notFoundMiddleware;
