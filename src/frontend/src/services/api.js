// Camada de acesso à API do Tab Files. Todas as telas falam com o servidor por aqui.
const BASE_URL = process.env.API_URL;
const TEMPO_LIMITE_MS = 15000;

export class ApiError extends Error {
  constructor(mensagem, status = 0) {
    super(mensagem);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requisicao(caminho, { metodo = "GET", corpo, sinal } = {}) {
  const controlador = new AbortController();
  const relogio = setTimeout(() => controlador.abort("tempo-esgotado"), TEMPO_LIMITE_MS);
  if (sinal) {
    if (sinal.aborted) controlador.abort(sinal.reason);
    else sinal.addEventListener("abort", () => controlador.abort(sinal.reason), { once: true });
  }

  let resposta;
  try {
    resposta = await fetch(`${BASE_URL}${caminho}`, {
      method: metodo,
      headers: corpo ? { "Content-Type": "application/json" } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controlador.signal
    });
  } catch (erro) {
    if (sinal?.aborted) throw erro; // cancelado de propósito pelo chamador
    if (controlador.signal.reason === "tempo-esgotado") {
      throw new ApiError("A API demorou demais para responder. Tente novamente.");
    }
    throw new ApiError("Não foi possível acessar a API. Verifique se o servidor do Tab Files está em execução.");
  } finally {
    clearTimeout(relogio);
  }

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem = dados?.erro?.mensagem || (typeof dados?.erro === "string" ? dados.erro : null)
      || "A API não conseguiu concluir a operação.";
    throw new ApiError(mensagem, resposta.status);
  }
  return dados;
}

export function normalizarMusica(musica) {
  return {
    ...musica,
    tags: Array.isArray(musica.tags) ? musica.tags : [],
    fontes: Array.isArray(musica.fontes) ? musica.fontes : [],
    afinacaoNotas: Array.isArray(musica.afinacaoNotas) ? musica.afinacaoNotas : null
  };
}

export async function listarMusicas(sinal) {
  const resposta = await requisicao("/musicas", { sinal });
  return (resposta.dados || []).map(normalizarMusica);
}

export async function obterMusica(id, sinal) {
  const resposta = await requisicao(`/musicas/${encodeURIComponent(id)}`, { sinal });
  return normalizarMusica(resposta.dados);
}

export async function criarMusica(dados) {
  const resposta = await requisicao("/musicas", { metodo: "POST", corpo: dados });
  return normalizarMusica(resposta.dados);
}

export async function atualizarMusica(id, dados) {
  const resposta = await requisicao(`/musicas/${encodeURIComponent(id)}`, { metodo: "PUT", corpo: dados });
  return normalizarMusica(resposta.dados);
}

export async function excluirMusica(id) {
  await requisicao(`/musicas/${encodeURIComponent(id)}`, { metodo: "DELETE" });
}

export async function buscarCatalogo(termo, sinal) {
  const resposta = await requisicao(`/catalogo/busca?termo=${encodeURIComponent(termo)}&limite=8`, { sinal });
  return resposta.dados || [];
}
