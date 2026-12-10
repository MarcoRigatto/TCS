const AppError = require("../middlewares/AppError");
const { normalizar } = require("../utils/texto");

const ITUNES_URL = () => process.env.ITUNES_API_URL || "https://itunes.apple.com/search";
const TEMPO_LIMITE_MS = 8000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map();

const PADROES_VARIANTE = /\b(karaoke|tribute|made famous|originally performed|ringtone|lullaby|8 bit|workout|backing track|instrumental version|cover version)\b/;
const PADROES_AO_VIVO = /\b(live|ao vivo|unplugged)\b/;
const COLETANEA = /\b(greatest hits|best of|the very best|collection|essentials|anthology)\b/;

// Remove sufixos de edição que atrapalham o cadastro: "- Remastered 2009", "(Remastered)", "- Single Version"...
function limparTitulo(titulo) {
    return String(titulo ?? "")
        .replace(/\s*[(\[]\s*(?:\d{4}\s+)?(?:digital\s+)?remaster(?:ed|izad[ao])?[^)\]]*[)\]]/gi, "")
        .replace(/\s*[-–—]\s*(?:\d{4}\s+)?(?:digital\s+)?remaster(?:ed|izad[ao])?(?:\s+\d{4})?(?:\s+version)?\s*$/gi, "")
        .replace(/\s*[-–—]\s*(?:single|album|radio|mono|stereo)\s+(?:version|edit|mix)\s*$/gi, "")
        .replace(/\s*[(\[]\s*(?:single|album|radio|mono|stereo)\s+(?:version|edit|mix)\s*[)\]]/gi, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

// A iTunes entrega capas de 100x100; troca o tamanho no endereço para obter uma imagem nítida.
function ampliarCapa(url, tamanho = 600) {
    if (!url || typeof url !== "string") return null;
    return url.replace(/\/\d+x\d+(bb|sr|cc)?\.(jpg|jpeg|png|webp)(\?.*)?$/i, `/${tamanho}x${tamanho}bb.$2`);
}

function converterResultado(item) {
    if (!item || !item.trackName || !item.artistName) return null;
    const miniatura = item.artworkUrl100 || item.artworkUrl60 || null;
    return {
        id: item.trackId ?? null,
        titulo: limparTitulo(item.trackName),
        tituloOriginal: item.trackName,
        artista: String(item.artistName).trim(),
        album: item.collectionName ? String(item.collectionName).trim() : "",
        genero: item.primaryGenreName || "",
        anoLancamento: item.releaseDate ? Number(String(item.releaseDate).slice(0, 4)) || null : null,
        artworkUrl: ampliarCapa(miniatura, 600),
        miniaturaUrl: ampliarCapa(miniatura, 120),
        linkCatalogo: item.trackViewUrl || null
    };
}

// Pontua o quanto um resultado corresponde ao que o usuário digitou (maior = melhor).
function pontuar(resultado, termo) {
    const alvo = normalizar(termo);
    const palavras = alvo.split(" ").filter(Boolean);
    const titulo = normalizar(resultado.titulo);
    const artista = normalizar(resultado.artista);
    const album = normalizar(resultado.album);
    const conjunto = `${titulo} ${artista}`;
    let pontos = 0;

    if (titulo === alvo) pontos += 60;
    else if (titulo.startsWith(alvo)) pontos += 40;
    else if (titulo.includes(alvo)) pontos += 25;
    if (artista === alvo) pontos += 30;
    else if (artista.includes(alvo)) pontos += 15;

    // Palavras curtas ("a", "of") só valem como palavra inteira; as demais, como início de palavra.
    const contem = (texto, palavra) => (palavra.length <= 2
        ? ` ${texto} `.includes(` ${palavra} `)
        : ` ${texto}`.includes(` ${palavra}`));
    for (const palavra of palavras) {
        if (contem(titulo, palavra)) pontos += 8;
        else if (contem(artista, palavra)) pontos += 6;
        else if (contem(album, palavra)) pontos += 2;
        else pontos -= 4;
    }
    if (palavras.length && palavras.every(palavra => contem(conjunto, palavra))) pontos += 15;

    const variante = PADROES_VARIANTE.test(`${titulo} ${artista} ${album}`);
    if (variante && !PADROES_VARIANTE.test(alvo)) pontos -= 40;
    if (PADROES_AO_VIVO.test(`${resultado.tituloOriginal ? normalizar(resultado.tituloOriginal) : titulo} ${album}`) && !PADROES_AO_VIVO.test(alvo)) pontos -= 8;
    if (COLETANEA.test(album) && !COLETANEA.test(alvo)) pontos -= 3;
    if (resultado.artworkUrl) pontos += 1;
    return pontos;
}

// Remove duplicatas (mesma música em vários álbuns/remasterizações), mantendo a melhor.
function ordenarSemDuplicatas(resultados, termo, limite) {
    const melhores = new Map();
    resultados.forEach((resultado, ordem) => {
        const pontos = pontuar(resultado, termo);
        const chave = `${normalizar(resultado.titulo)}|${normalizar(resultado.artista)}`;
        const atual = melhores.get(chave);
        if (!atual || pontos > atual.pontos) melhores.set(chave, { ...resultado, pontos, ordem: atual ? Math.min(atual.ordem, ordem) : ordem });
    });
    // Em empate de pontos, mantém a ordem original do iTunes (que já considera popularidade).
    return [...melhores.values()]
        .sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem)
        .slice(0, limite)
        .map(({ pontos, ordem, tituloOriginal, ...resto }) => resto);
}

function guardarNoCache(chave, valor) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(chave, { valor, expira: Date.now() + CACHE_TTL_MS });
}

async function consultarItunes(termo) {
    const parametros = new URLSearchParams({ term: termo, media: "music", entity: "song", limit: "40", country: "br" });
    let resposta;
    try {
        resposta = await fetch(`${ITUNES_URL()}?${parametros}`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    } catch {
        throw new AppError(502, "Não foi possível consultar o catálogo do iTunes agora. Verifique a conexão com a internet e tente novamente.");
    }
    if (!resposta.ok) throw new AppError(502, `O catálogo do iTunes respondeu com status ${resposta.status}. Tente novamente em instantes.`);
    let dados;
    try { dados = await resposta.json(); }
    catch { throw new AppError(502, "O catálogo do iTunes enviou uma resposta ilegível."); }
    if (!dados || !Array.isArray(dados.results)) throw new AppError(502, "O catálogo do iTunes enviou uma resposta em formato inesperado.");
    return dados.results;
}

async function buscar(termo, { limite = 10 } = {}) {
    const termoLimpo = String(termo ?? "").trim().replace(/\s+/g, " ");
    if (termoLimpo.length < 2) throw new AppError(400, "Informe ao menos 2 caracteres para pesquisar.");
    if (termoLimpo.length > 100) throw new AppError(400, "O termo de busca deve ter no máximo 100 caracteres.");
    const quantidade = Math.min(Math.max(Number(limite) || 10, 1), 25);

    // "Artista - Música" também funciona: a busca usa o texto inteiro e o ranking cuida do resto.
    const chave = `${normalizar(termoLimpo)}|${quantidade}`;
    const emCache = cache.get(chave);
    if (emCache && emCache.expira > Date.now()) return { resultados: emCache.valor, emCache: true };

    const brutos = await consultarItunes(termoLimpo.replace(/\s[-–—]\s/g, " "));
    const convertidos = brutos.map(converterResultado).filter(Boolean);
    const resultados = ordenarSemDuplicatas(convertidos, termoLimpo.replace(/\s[-–—]\s/g, " "), quantidade);
    guardarNoCache(chave, resultados);
    return { resultados, emCache: false };
}

function limparCache() { cache.clear(); }

module.exports = { buscar, limparTitulo, ampliarCapa, converterResultado, pontuar, ordenarSemDuplicatas, limparCache };
