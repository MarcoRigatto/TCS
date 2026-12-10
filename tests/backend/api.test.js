// Testes de integração da API REST com PostgreSQL real (banco separado: tab_files_teste).
// São ignorados automaticamente se o PostgreSQL não estiver acessível.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
require("../helpers/ambiente.js");
process.env.DB_NAME = "tab_files_teste";

let servidor, base, pronto = false, pool;

before(async () => {
  try {
    const { migrar } = require("../../src/backend/src/config/migrate.js");
    await migrar();
    pool = require("../../src/backend/src/config/database.js");
    await pool.query("TRUNCATE songs, artists RESTART IDENTITY CASCADE");
    const app = require("../../src/backend/src/app.js");
    await new Promise(resolve => { servidor = app.listen(0, resolve); });
    base = `http://127.0.0.1:${servidor.address().port}/api`;
    pronto = true;
  } catch (erro) {
    console.warn(`PostgreSQL indisponível; testes de API ignorados (${erro.message})`);
  }
});
after(async () => {
  if (servidor) await new Promise(r => servidor.close(r));
  if (pool) await pool.end();
});

const json = (metodo, corpo) => ({ method: metodo, headers: { "Content-Type": "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
const MUSICA = {
  titulo: "Everlong", artista: "Foo Fighters", album: "The Colour and the Shape", instrumento: "Guitarra", dificuldade: "Intermediária",
  afinacao: "Drop D", afinacaoNotas: ["D2", "A2", "D3", "G3", "B3", "E4"], artworkUrl: "https://exemplo.com/capa.jpg",
  fontes: [{ tipo: "Songsterr", nome: "Original", url: "https://songsterr.com/a" }, { tipo: "YouTube", url: "https://youtu.be/x" }]
};

test("CRUD completo com afinação personalizada, capa e múltiplas fontes", async t => {
  if (!pronto) return t.skip("sem PostgreSQL");

  const criada = await fetch(`${base}/musicas`, json("POST", MUSICA));
  assert.equal(criada.status, 201);
  const { dados } = await criada.json();
  assert.equal(dados.afinacao, "Drop D");
  assert.deepEqual(dados.afinacaoNotas, MUSICA.afinacaoNotas);
  assert.equal(dados.fontes.length, 2);
  assert.equal(dados.artworkUrl, MUSICA.artworkUrl);

  const lista = await (await fetch(`${base}/musicas`)).json();
  assert.equal(lista.total, 1);

  const unica = await fetch(`${base}/musicas/${dados.id}`);
  assert.equal(unica.status, 200);

  const nova = ["D2", "A2", "D3", "G3", "B3", "D4"];
  const editada = await fetch(`${base}/musicas/${dados.id}`, json("PUT", { afinacao: "Personalizada", afinacaoNotas: nova, fontes: [MUSICA.fontes[0]], status: "Dominada" }));
  assert.equal(editada.status, 200);
  const depois = (await editada.json()).dados;
  assert.deepEqual(depois.afinacaoNotas, nova);
  assert.equal(depois.fontes.length, 1);
  assert.equal(depois.status, "Dominada");
  assert.equal(depois.titulo, "Everlong", "campos não enviados permanecem");

  const semNotas = (await (await fetch(`${base}/musicas/${dados.id}`, json("PUT", { afinacaoNotas: null }))).json()).dados;
  assert.equal(semNotas.afinacaoNotas, null);

  const excluida = await fetch(`${base}/musicas/${dados.id}`, { method: "DELETE" });
  assert.equal(excluida.status, 200);
  assert.equal((await fetch(`${base}/musicas/${dados.id}`)).status, 404);
});

test("validações retornam 400 com mensagem consistente", async t => {
  if (!pronto) return t.skip("sem PostgreSQL");
  const casos = [
    [{ titulo: "X" }, /obrigatórios/],
    [{ ...MUSICA, afinacaoNotas: ["E2", "A2"] }, /entre 4 e 8 cordas/],
    [{ ...MUSICA, fontes: [{ tipo: "PDF", url: "nao-e-url" }] }, /link HTTP ou HTTPS válido/],
    [{ ...MUSICA, fontes: [{ url: "https://a.com" }, { url: "https://a.com/" }] }, /repete um link/]
  ];
  for (const [corpo, regex] of casos) {
    const r = await fetch(`${base}/musicas`, json("POST", corpo));
    assert.equal(r.status, 400);
    const erro = (await r.json()).erro;
    assert.equal(erro.status, 400);
    assert.match(erro.mensagem, regex);
  }
});

test("ID inválido, inexistente e rota desconhecida", async t => {
  if (!pronto) return t.skip("sem PostgreSQL");
  assert.equal((await fetch(`${base}/musicas/abc`)).status, 400);
  assert.equal((await fetch(`${base}/musicas/999999`)).status, 404);
  assert.equal((await fetch(`${base}/musicas/999999`, json("PUT", { titulo: "x" }))).status, 404);
  assert.equal((await fetch(`${base}/musicas/999999`, { method: "DELETE" })).status, 404);
  assert.equal((await fetch(`${base}/nao-existe`)).status, 404);
});

test("mesmo artista é reaproveitado (relacionamento 1:N)", async t => {
  if (!pronto) return t.skip("sem PostgreSQL");
  await fetch(`${base}/musicas`, json("POST", { titulo: "A", artista: "Banda Unica" }));
  await fetch(`${base}/musicas`, json("POST", { titulo: "B", artista: "Banda Unica" }));
  const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM artists WHERE name = 'Banda Unica'");
  assert.equal(rows[0].n, 1);
});

test("saúde da API e do banco", async t => {
  if (!pronto) return t.skip("sem PostgreSQL");
  const r = await (await fetch(`${base}/health`)).json();
  assert.deepEqual(r, { api: "ok", banco: "conectado" });
});
