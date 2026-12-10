const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validarAfinacaoNotas, validarFontes } = require("../../src/backend/src/services/validacao.js");
const { validarDados } = require("../../src/backend/src/services/musicas.service.js");

test("afinação: aceita notas válidas e rejeita formato, quantidade e tipo inválidos", () => {
  assert.deepEqual(validarAfinacaoNotas(["D2", "A2", "D3", "G3", "B3", "E4"]).length, 6);
  assert.deepEqual(validarAfinacaoNotas(["Bb1", "F#2", "B2", "E3"]), ["Bb1", "F#2", "B2", "E3"]);
  assert.equal(validarAfinacaoNotas(null), null);
  assert.throws(() => validarAfinacaoNotas(["E2", "A2", "D3"]), { status: 400 });
  assert.throws(() => validarAfinacaoNotas(["E2", "A2", "D3", "H3"]), /Nota inválida na corda 4/);
  assert.throws(() => validarAfinacaoNotas("E A D G"), { status: 400 });
  assert.throws(() => validarAfinacaoNotas(Array(9).fill("E2")), { status: 400 });
});

test("fontes: várias fontes válidas, tipo padrão 'Outro' e nome opcional", () => {
  const fontes = validarFontes([
    { tipo: "YouTube", url: "https://youtu.be/abc" },
    { url: "http://exemplo.com/tab.pdf", nome: "  Versão acústica " }
  ]);
  assert.equal(fontes.length, 2);
  assert.equal(fontes[1].tipo, "Outro");
  assert.equal(fontes[1].nome, "Versão acústica");
});

test("fontes: recusa link inválido, protocolo perigoso, duplicata e excesso", () => {
  assert.throws(() => validarFontes([{ tipo: "PDF", url: "ftp://x.com/a" }]), /link HTTP ou HTTPS válido/);
  assert.throws(() => validarFontes([{ tipo: "PDF", url: "javascript:alert(1)" }]), { status: 400 });
  assert.throws(() => validarFontes([{ url: "https://a.com/x/" }, { url: "https://A.com/x" }]), /repete um link/);
  assert.throws(() => validarFontes(Array.from({ length: 21 }, (_, i) => ({ url: `https://a.com/${i}` }))), /no máximo 20/);
  assert.throws(() => validarFontes("https://a.com"), { status: 400 });
});

test("música: campos obrigatórios, desconhecidos e capa inválida", () => {
  assert.throws(() => validarDados({ titulo: "X" }), /obrigatórios/);
  assert.throws(() => validarDados({ titulo: "X", artista: "Y", cor: "azul" }), /não permitidos: cor/);
  assert.throws(() => validarDados({ titulo: "X", artista: "Y", artworkUrl: "capa.jpg" }), /artworkUrl/);
  const ok = validarDados({ title: "  X ", artist: "Y", tags: [" a ", ""], afinacaoNotas: ["E1", "A1", "D2", "G2"] });
  assert.equal(ok.titulo, "X");
  assert.deepEqual(ok.tags, ["a"]);
  assert.throws(() => validarDados({}, true), /ao menos um campo/);
});
