const AppError = require("../middlewares/AppError");

const NOTA = /^[A-G](#|b)?[0-8]$/;
const TIPOS_FONTE = ["Guitar Pro", "PDF", "Site externo", "YouTube", "Songsterr", "Ultimate Guitar", "Outro"];
const MAX_FONTES = 20;

function urlHttp(valor) {
    try {
        const url = new URL(valor);
        return ["http:", "https:"].includes(url.protocol);
    } catch {
        return false;
    }
}

// Afinação personalizada: lista de notas da corda mais grave para a mais aguda (ex.: ["D2","A2",...]).
function validarAfinacaoNotas(notas) {
    if (notas === null) return null;
    if (!Array.isArray(notas)) throw new AppError(400, "O campo 'afinacaoNotas' deve ser uma lista de notas.");
    if (notas.length < 4 || notas.length > 8) {
        throw new AppError(400, "A afinação deve ter entre 4 e 8 cordas.");
    }
    return notas.map((nota, indice) => {
        if (typeof nota !== "string" || !NOTA.test(nota.trim())) {
            throw new AppError(400, `Nota inválida na corda ${indice + 1}: use o formato 'E2', 'F#3' ou 'Bb1'.`);
        }
        return nota.trim();
    });
}

function chaveUrl(url) {
    return url.trim().replace(/\/+$/, "").toLowerCase();
}

// Cada música pode ter várias fontes de tablatura: [{ tipo, nome?, url }].
function validarFontes(fontes) {
    if (!Array.isArray(fontes)) throw new AppError(400, "O campo 'fontes' deve ser uma lista.");
    if (fontes.length > MAX_FONTES) throw new AppError(400, `Cada música pode ter no máximo ${MAX_FONTES} fontes.`);
    const vistas = new Set();
    return fontes.map((fonte, indice) => {
        const numero = indice + 1;
        if (!fonte || typeof fonte !== "object" || Array.isArray(fonte)) {
            throw new AppError(400, `A fonte ${numero} deve ser um objeto com 'tipo' e 'url'.`);
        }
        const url = typeof fonte.url === "string" ? fonte.url.trim() : "";
        if (!urlHttp(url)) throw new AppError(400, `A fonte ${numero} precisa de um link HTTP ou HTTPS válido.`);
        const chave = chaveUrl(url);
        if (vistas.has(chave)) throw new AppError(400, `A fonte ${numero} repete um link já informado.`);
        vistas.add(chave);
        const tipo = typeof fonte.tipo === "string" && fonte.tipo.trim() ? fonte.tipo.trim() : "Outro";
        if (tipo.length > 60) throw new AppError(400, `O tipo da fonte ${numero} é muito longo.`);
        const resultado = { tipo, url };
        if (fonte.nome !== undefined && fonte.nome !== null && fonte.nome !== "") {
            if (typeof fonte.nome !== "string" || fonte.nome.trim().length > 100) {
                throw new AppError(400, `O nome da fonte ${numero} deve ser um texto de até 100 caracteres.`);
            }
            resultado.nome = fonte.nome.trim();
        }
        return resultado;
    });
}

module.exports = { validarAfinacaoNotas, validarFontes, urlHttp, TIPOS_FONTE, MAX_FONTES };
