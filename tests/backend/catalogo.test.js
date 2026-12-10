// Testes do serviço de busca no catálogo iTunes (sem internet: usa um servidor simulado).
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { iniciarMock } = require("../helpers/mock-itunes.js");

let mock;
let catalogo;

before(async () => {
  mock = await iniciarMock(0);
  process.env.ITUNES_API_URL = `http://127.0.0.1:${mock.servidor.address().port}/search`;
  // O mock grava a porta no endereço das capas; com porta 0 usamos a porta real.
  catalogo = require("../../src/backend/src/services/catalogo.service.js");
});
after(() => mock.servidor.close());

test("limparTitulo remove sufixos de remasterização e versões, mas preserva o resto", () => {
  assert.equal(catalogo.limparTitulo("Everlong - Remastered 2009"), "Everlong");
  assert.equal(catalogo.limparTitulo("Smells Like Teen Spirit - 2021 Remaster"), "Smells Like Teen Spirit");
  assert.equal(catalogo.limparTitulo("Enter Sandman (Remastered)"), "Enter Sandman");
  assert.equal(catalogo.limparTitulo("Hurt - Single Version"), "Hurt");
  assert.equal(catalogo.limparTitulo("Chop Suey! - Live"), "Chop Suey! - Live");
  assert.equal(catalogo.limparTitulo("B.Y.O.B."), "B.Y.O.B.");
});

test("ampliarCapa troca o tamanho da imagem do iTunes", () => {
  assert.equal(catalogo.ampliarCapa("https://is1.mzstatic.com/image/thumb/abc/100x100bb.jpg"), "https://is1.mzstatic.com/image/thumb/abc/600x600bb.jpg");
  assert.equal(catalogo.ampliarCapa("https://x.com/a/60x60bb.png", 120), "https://x.com/a/120x120bb.png");
  assert.equal(catalogo.ampliarCapa(null), null);
});

test("busca ordena por relevância, remove duplicatas e rebaixa karaokê", async () => {
  catalogo.limparCache();
  const { resultados, emCache } = await catalogo.buscar("everlong foo fighters");
  assert.equal(emCache, false);
  assert.equal(resultados[0].titulo, "Everlong");
  assert.equal(resultados[0].artista, "Foo Fighters");
  const chaves = resultados.map(r => `${r.titulo}|${r.artista}`);
  assert.equal(new Set(chaves).size, chaves.length, "não pode haver duplicatas");
  assert.ok(resultados.at(-1).artista.includes("Karaoke"), "karaokê deve ficar por último");
  assert.match(resultados[0].artworkUrl, /600x600bb\.jpg$/);
});

test("segunda busca igual vem do cache (não consulta o iTunes de novo)", async () => {
  catalogo.limparCache();
  mock.pedidos.length = 0;
  await catalogo.buscar("nirvana teen spirit");
  const depoisDaPrimeira = mock.pedidos.filter(p => p.startsWith("/search")).length;
  const segunda = await catalogo.buscar("  Nirvana   TEEN spirit ");
  assert.equal(segunda.emCache, true);
  assert.equal(mock.pedidos.filter(p => p.startsWith("/search")).length, depoisDaPrimeira);
});

test("busca aceita o formato 'Artista - Música'", async () => {
  catalogo.limparCache();
  const { resultados } = await catalogo.buscar("Metallica - Enter Sandman");
  assert.equal(resultados[0].titulo, "Enter Sandman");
});

test("termo curto ou longo demais é recusado (400)", async () => {
  await assert.rejects(() => catalogo.buscar("a"), { status: 400 });
  await assert.rejects(() => catalogo.buscar("x".repeat(101)), { status: 400 });
});

test("falha do iTunes vira erro 502 com mensagem amigável", async () => {
  catalogo.limparCache();
  await assert.rejects(() => catalogo.buscar("erro500"), err => err.status === 502 && /status 500/.test(err.message));
  await assert.rejects(() => catalogo.buscar("lixo"), err => err.status === 502 && /ilegível/.test(err.message));
});
