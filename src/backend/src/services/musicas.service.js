const musicasRepository = require("../repositories/musicas.repository");
const AppError = require("../middlewares/AppError");
const { validarAfinacaoNotas, validarFontes, urlHttp } = require("./validacao");

const CAMPOS_PERMITIDOS = [
    "titulo", "artista", "afinacao", "afinacaoNotas", "instrumento", "status", "link",
    "observacoes", "album", "genero", "dificuldade", "tags", "fontes", "artworkUrl"
];
const LIMITE_TEXTO = { titulo: 255, artista: 255, album: 255, afinacao: 255, instrumento: 100, status: 50, genero: 100, dificuldade: 50, link: 2000, artworkUrl: 2000, observacoes: 5000 };

function normalizarDados(body = {}) {
    const dados = { ...body };
    if (dados.titulo === undefined && dados.title !== undefined) dados.titulo = dados.title;
    if (dados.artista === undefined && dados.artist !== undefined) dados.artista = dados.artist;
    delete dados.title;
    delete dados.artist;
    return dados;
}

function validarDados(body, parcial = false) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new AppError(400, "O corpo da requisição deve ser um objeto JSON.");
    }
    const dados = normalizarDados(body);
    const camposRecebidos = Object.keys(dados);
    const desconhecidos = camposRecebidos.filter(campo => !CAMPOS_PERMITIDOS.includes(campo));
    if (desconhecidos.length) throw new AppError(400, `Campos não permitidos: ${desconhecidos.join(", ")}.`);
    if (!parcial && (!dados.titulo || !dados.artista)) {
        throw new AppError(400, "Os campos 'titulo' e 'artista' são obrigatórios.");
    }
    if (parcial && !camposRecebidos.length) throw new AppError(400, "Informe ao menos um campo para atualizar.");

    for (const campo of ["titulo", "artista"]) {
        if (dados[campo] !== undefined) {
            if (typeof dados[campo] !== "string" || !dados[campo].trim()) {
                throw new AppError(400, `O campo '${campo}' deve ser um texto não vazio.`);
            }
        }
    }
    for (const campo of CAMPOS_PERMITIDOS) {
        if (["tags", "fontes", "afinacaoNotas"].includes(campo) || dados[campo] === undefined) continue;
        if (typeof dados[campo] !== "string") throw new AppError(400, `O campo '${campo}' deve ser texto.`);
        dados[campo] = dados[campo].trim();
        if (dados[campo].length > LIMITE_TEXTO[campo]) {
            throw new AppError(400, `O campo '${campo}' aceita no máximo ${LIMITE_TEXTO[campo]} caracteres.`);
        }
    }
    if (dados.artworkUrl && !urlHttp(dados.artworkUrl)) {
        throw new AppError(400, "O campo 'artworkUrl' deve ser um link HTTP ou HTTPS válido.");
    }
    if (dados.tags !== undefined) {
        if (!Array.isArray(dados.tags)) throw new AppError(400, "O campo 'tags' deve ser uma lista.");
        if (dados.tags.some(tag => typeof tag !== "string")) throw new AppError(400, "Cada tag deve ser um texto.");
        dados.tags = dados.tags.map(tag => tag.trim()).filter(Boolean);
    }
    if (dados.fontes !== undefined) dados.fontes = validarFontes(dados.fontes);
    if (dados.afinacaoNotas !== undefined) dados.afinacaoNotas = validarAfinacaoNotas(dados.afinacaoNotas);
    return dados;
}

function validarId(id) {
    if (!/^\d+$/.test(String(id || "")) || Number(id) <= 0) throw new AppError(400, "O ID informado e inválido.");
}

async function listar() { return musicasRepository.listar(); }
async function buscarPorId(id) {
    validarId(id);
    const musica = await musicasRepository.buscarPorId(id);
    if (!musica) throw new AppError(404, "Música não encontrada.");
    return musica;
}
async function criar(body) { return musicasRepository.criar(validarDados(body)); }
async function atualizar(id, body) {
    validarId(id);
    const atualizada = await musicasRepository.atualizar(id, validarDados(body, true));
    if (!atualizada) throw new AppError(404, "Música não encontrada.");
    return atualizada;
}
async function excluir(id) {
    validarId(id);
    if (!await musicasRepository.excluir(id)) throw new AppError(404, "Música não encontrada.");
}

module.exports = { listar, buscarPorId, criar, atualizar, excluir, validarDados };
