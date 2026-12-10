function errorMiddleware(error, req, res, next) {
    if (res.headersSent) return next(error);
    let status = error.status || 500;
    let mensagem = error.message;

    if (error.code === "23503") {
        status = 409;
        mensagem = "A operação não pode ser concluída porque existe um relacionamento com este registro.";
    } else if (error.code === "23505") {
        status = 409;
        mensagem = "Já existe um registro com esses dados únicos.";
    } else if (error.code === "ECONNREFUSED" || error.code === "28P01" || error.code === "3D000") {
        status = 503;
        mensagem = "Não foi possível conectar ao banco de dados. Verifique se o PostgreSQL está ativo e se as configurações estão corretas.";
    } else if (!error.status) {
        status = 500;
        mensagem = "Ocorreu um erro interno no servidor ou na persistência dos dados.";
    }

    // Erros esperados (AppError, ex.: catálogo fora do ar) não precisam de stack trace no console.
    if (status >= 500 && error.name !== "AppError") console.error(error);
    res.status(status).json({ erro: { status, mensagem } });
}
module.exports = errorMiddleware;
