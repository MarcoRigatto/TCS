import { test } from "node:test";
import assert from "node:assert/strict";
import * as a from "../../src/frontend/src/utils/afinacoes.js";

test("conversão nota <-> MIDI e deslocamento em semitons", () => {
  assert.equal(a.notaParaMidi("E2"), 40);
  assert.equal(a.midiParaNota(40), "E2");
  assert.equal(a.notaParaMidi("Eb2"), a.notaParaMidi("D#2"));
  assert.equal(a.deslocarNota("E2", -1), "D#2");
  assert.equal(a.deslocarNota("C0", -1), "C0", "não passa do limite inferior");
  assert.equal(a.notaParaMidi("H2"), null);
});

test("reconhece afinações predefinidas por instrumento e cai em 'Personalizada'", () => {
  assert.equal(a.nomeAfinacao("Guitarra", ["E2", "A2", "D3", "G3", "B3", "E4"]), "Standard");
  assert.equal(a.nomeAfinacao("Violão", ["D2", "A2", "D3", "G3", "B3", "E4"]), "Drop D");
  assert.equal(a.nomeAfinacao("Baixo", ["E1", "A1", "D2", "G2"]), "Standard");
  assert.equal(a.nomeAfinacao("Guitarra", ["Eb2", "Ab2", "Db3", "Gb3", "Bb3", "Eb4"]), "Eb Standard", "aceita bemóis equivalentes");
  assert.equal(a.nomeAfinacao("Guitarra", ["D2", "A2", "D3", "G3", "B3", "C4"]), "Personalizada");
});

test("cada instrumento tem afinação padrão com o número certo de cordas", () => {
  for (const instrumento of a.INSTRUMENTOS) {
    assert.equal(a.afinacaoPadrao(instrumento.nome).length, instrumento.cordas, instrumento.nome);
  }
});

test("músicas antigas (sem notas salvas) têm as notas deduzidas pelo nome da afinação", () => {
  assert.deepEqual(a.resolverNotas({ afinacao: "Drop D", instrumento: "Guitarra" }), ["D2", "A2", "D3", "G3", "B3", "E4"]);
  assert.equal(a.resolverNotas({ afinacao: "DADGAD", instrumento: "Baixo" }), null);
  assert.equal(a.descreverAfinacao({ afinacao: "Personalizada", instrumento: "Guitarra", afinacaoNotas: ["D2", "A2", "D3", "G3", "B3", "C4"] }), "Personalizada (D A D G B C)");
  assert.equal(a.descreverAfinacao({ afinacao: "Drop C" }), "Drop C");
});
