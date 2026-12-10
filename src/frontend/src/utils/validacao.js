import { nomeAfinacao } from "./afinacoes.js";
import { urlValida, novaChave } from "./formato.js";

export function valoresVazios(instrumento = "Guitarra") {
  return {
    titulo: "", artista: "", album: "", genero: "",
    instrumento, dificuldade: "", status: "Não iniciada",
    afinacaoNotas: [], tags: "", observacoes: "", artworkUrl: "",
    fontes: []
  };
}

export function chaveUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "").toLowerCase();
}

// Retorna { erros: { campo: mensagem }, fontes: { chave: { url?, tipo? } } }.
export function validarMusica(valores) {
  const erros = {};
  const errosFontes = {};
  if (!valores.titulo.trim()) erros.titulo = "Informe o título da música.";
  if (!valores.artista.trim()) erros.artista = "Informe o artista ou banda.";
  if (!valores.instrumento) erros.instrumento = "Selecione um instrumento.";
  if (!valores.dificuldade) erros.dificuldade = "Selecione a dificuldade.";
  if (!valores.afinacaoNotas.length) erros.afinacao = "Defina a afinação das cordas.";
  if (valores.artworkUrl.trim() && !urlValida(valores.artworkUrl.trim())) {
    erros.artworkUrl = "Informe um link HTTP ou HTTPS válido para a capa.";
  }

  const vistas = new Map();
  valores.fontes.forEach(fonte => {
    const url = fonte.url.trim();
    const vazia = !url && !fonte.nome.trim();
    if (vazia) return;
    if (!url) { errosFontes[fonte.chave] = { url: "Informe o link da fonte." }; return; }
    if (!urlValida(url)) { errosFontes[fonte.chave] = { url: "Informe um link HTTP ou HTTPS válido." }; return; }
    const chave = chaveUrl(url);
    if (vistas.has(chave)) { errosFontes[fonte.chave] = { url: "Este link já foi adicionado a outra fonte." }; return; }
    vistas.set(chave, true);
  });
  if (Object.keys(errosFontes).length) erros.fontes = "Corrija os links das fontes indicadas.";
  return { erros, errosFontes, valido: Object.keys(erros).length === 0 };
}

// Converte os valores do formulário no corpo esperado pela API.
export function montarPayload(valores) {
  const fontes = valores.fontes
    .filter(fonte => fonte.url.trim())
    .map(fonte => {
      const item = { tipo: fonte.tipo || "Outro", url: fonte.url.trim() };
      if (fonte.nome.trim()) item.nome = fonte.nome.trim();
      return item;
    });
  return {
    titulo: valores.titulo.trim(),
    artista: valores.artista.trim(),
    album: valores.album.trim(),
    genero: valores.genero.trim(),
    instrumento: valores.instrumento,
    dificuldade: valores.dificuldade,
    status: valores.status,
    afinacao: nomeAfinacao(valores.instrumento, valores.afinacaoNotas),
    afinacaoNotas: valores.afinacaoNotas,
    tags: valores.tags.split(",").map(tag => tag.trim()).filter(Boolean),
    observacoes: valores.observacoes.trim(),
    artworkUrl: valores.artworkUrl.trim(),
    fontes
  };
}

export function fontesParaFormulario(fontes = []) {
  return fontes.map(fonte => ({ chave: novaChave(), tipo: fonte.tipo || "Outro", tipoManual: true, nome: fonte.nome || "", url: fonte.url || "" }));
}
