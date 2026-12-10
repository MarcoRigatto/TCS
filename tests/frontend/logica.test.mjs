import { test } from "node:test";
import assert from "node:assert/strict";
import { interpretarRota } from "../../src/frontend/src/router/interpretarRota.js";
import { reducer, estadoInicial } from "../../src/frontend/src/context/musicasReducer.js";
import { filtrarMusicas } from "../../src/frontend/src/utils/filtros.js";
import { validarMusica, montarPayload, valoresVazios } from "../../src/frontend/src/utils/validacao.js";
import { detectarTipoFonte, urlValida } from "../../src/frontend/src/utils/formato.js";
import { afinacaoPadrao } from "../../src/frontend/src/utils/afinacoes.js";

test("rotas por hash", () => {
  assert.deepEqual(interpretarRota(""), { nome: "inicio" });
  assert.deepEqual(interpretarRota("#/"), { nome: "inicio" });
  assert.deepEqual(interpretarRota("#/biblioteca"), { nome: "biblioteca" });
  assert.deepEqual(interpretarRota("#/musicas/nova"), { nome: "nova" });
  assert.deepEqual(interpretarRota("#/musicas/12"), { nome: "detalhe", id: "12" });
  assert.deepEqual(interpretarRota("#/musicas/12/editar"), { nome: "editar", id: "12" });
  assert.deepEqual(interpretarRota("#/xyz"), { nome: "naoEncontrada" });
});

test("reducer: carregar, adicionar, atualizar e remover mantêm a lista coerente", () => {
  let e = reducer(estadoInicial, { tipo: "CARREGANDO" });
  assert.equal(e.status, "loading");
  e = reducer(e, { tipo: "CARREGADO", itens: [{ id: 1, titulo: "A" }, { id: 2, titulo: "B" }] });
  assert.equal(e.status, "success");
  e = reducer(e, { tipo: "ADICIONADA", musica: { id: 3, titulo: "C" } });
  assert.deepEqual(e.itens.map(m => m.id), [3, 1, 2]);
  e = reducer(e, { tipo: "ATUALIZADA", musica: { id: 1, titulo: "A2" } });
  assert.equal(e.itens.find(m => m.id === 1).titulo, "A2");
  e = reducer(e, { tipo: "REMOVIDA", id: 2 });
  assert.deepEqual(e.itens.map(m => m.id), [3, 1]);
  e = reducer(e, { tipo: "FALHOU", erro: "x" });
  assert.equal(e.status, "error");
  assert.equal(e.itens.length, 2, "erro não apaga a lista já carregada");
});

test("filtros combinados ignoram acentos e maiúsculas", () => {
  const lista = [
    { titulo: "Paranóia", artista: "A", afinacao: "Standard", dificuldade: "Iniciante", status: "Dominada", genero: "Rock" },
    { titulo: "Outra", artista: "B", afinacao: "Drop D", dificuldade: "Avançada", status: "Aprendendo", genero: "Metal" }
  ];
  const vazio = { titulo: "", artista: "", afinacao: "", dificuldade: "", status: "", genero: "" };
  assert.equal(filtrarMusicas(lista, { ...vazio, titulo: "paranoia" }).length, 1);
  assert.equal(filtrarMusicas(lista, { ...vazio, afinacao: "drop d" }).length, 1);
  assert.equal(filtrarMusicas(lista, { ...vazio, status: "Dominada", genero: "met" }).length, 0);
});

test("formulário: obrigatórios, capa inválida, links de fonte inválidos ou repetidos", () => {
  const base = { ...valoresVazios(), afinacaoNotas: afinacaoPadrao("Guitarra") };
  const vazio = validarMusica(base);
  assert.equal(vazio.valido, false);
  assert.ok(vazio.erros.titulo && vazio.erros.artista && vazio.erros.dificuldade);

  const completo = { ...base, titulo: "X", artista: "Y", dificuldade: "Iniciante" };
  assert.equal(validarMusica(completo).valido, true);
  assert.ok(validarMusica({ ...completo, artworkUrl: "capa" }).erros.artworkUrl);

  const fontes = [
    { chave: "a", tipo: "PDF", nome: "", url: "https://a.com/x" },
    { chave: "b", tipo: "PDF", nome: "", url: "https://A.com/x/" },
    { chave: "c", tipo: "PDF", nome: "", url: "isso nao e url" },
    { chave: "d", tipo: "PDF", nome: "sem link", url: "" },
    { chave: "e", tipo: "PDF", nome: "", url: "" }
  ];
  const r = validarMusica({ ...completo, fontes });
  assert.equal(r.valido, false);
  assert.ok(r.errosFontes.b && r.errosFontes.c && r.errosFontes.d);
  assert.equal(r.errosFontes.a, undefined);
  assert.equal(r.errosFontes.e, undefined, "linha totalmente vazia é ignorada");
});

test("payload: calcula o nome da afinação e descarta fontes vazias", () => {
  const payload = montarPayload({
    ...valoresVazios("Baixo"), titulo: " X ", artista: "Y", dificuldade: "Iniciante", tags: "a, b,, ",
    afinacaoNotas: ["D1", "A1", "D2", "G2"],
    fontes: [{ chave: "a", tipo: "YouTube", nome: "", url: " https://youtu.be/x " }, { chave: "b", tipo: "PDF", nome: "", url: "" }]
  });
  assert.equal(payload.titulo, "X");
  assert.equal(payload.afinacao, "Drop D");
  assert.deepEqual(payload.tags, ["a", "b"]);
  assert.deepEqual(payload.fontes, [{ tipo: "YouTube", url: "https://youtu.be/x" }]);
});

test("detecção do tipo de fonte e validação de URL", () => {
  assert.equal(detectarTipoFonte("https://www.youtube.com/watch?v=1"), "YouTube");
  assert.equal(detectarTipoFonte("https://youtu.be/1"), "YouTube");
  assert.equal(detectarTipoFonte("https://www.songsterr.com/a/x"), "Songsterr");
  assert.equal(detectarTipoFonte("https://tabs.ultimate-guitar.com/tab/x"), "Ultimate Guitar");
  assert.equal(detectarTipoFonte("https://a.com/cifra.pdf"), "PDF");
  assert.equal(detectarTipoFonte("https://a.com/musica.gp5"), "Guitar Pro");
  assert.equal(detectarTipoFonte("https://a.com/pagina"), "Site externo");
  assert.equal(urlValida("ftp://a.com"), false);
  assert.equal(urlValida("https://a.com"), true);
});
