// Normaliza texto para comparação: minúsculas, sem acentos e sem pontuação.
function normalizar(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

module.exports = { normalizar };
