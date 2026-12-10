// Instrumentos, afinações predefinidas e funções de notas (estilo Songsterr).
// Notas usam a notação científica com sustenidos: "E2", "F#3". As listas vão da corda
// mais GRAVE (índice 0) para a mais AGUDA — o editor exibe na ordem inversa, como o Songsterr.

export const INSTRUMENTOS = [
  { nome: "Guitarra", cordas: 6, familia: "guitarra" },
  { nome: "Violão", cordas: 6, familia: "guitarra" },
  { nome: "Guitarra 7 cordas", cordas: 7, familia: "guitarra" },
  { nome: "Baixo", cordas: 4, familia: "baixo" },
  { nome: "Baixo 5 cordas", cordas: 5, familia: "baixo" }
];

const lista = texto => texto.split(" ");

const PREDEFINIDAS = {
  "guitarra-6": [
    { nome: "Standard", notas: lista("E2 A2 D3 G3 B3 E4") },
    { nome: "Drop D", notas: lista("D2 A2 D3 G3 B3 E4") },
    { nome: "Eb Standard", notas: lista("D#2 G#2 C#3 F#3 A#3 D#4") },
    { nome: "D Standard", notas: lista("D2 G2 C3 F3 A3 D4") },
    { nome: "Drop C", notas: lista("C2 G2 C3 F3 A3 D4") },
    { nome: "C Standard", notas: lista("C2 F2 A#2 D#3 G3 C4") },
    { nome: "Drop B", notas: lista("B1 F#2 B2 E3 G#3 C#4") },
    { nome: "DADGAD", notas: lista("D2 A2 D3 G3 A3 D4") },
    { nome: "Double Drop D", notas: lista("D2 A2 D3 G3 B3 D4") },
    { nome: "Open G", notas: lista("D2 G2 D3 G3 B3 D4") },
    { nome: "Open D", notas: lista("D2 A2 D3 F#3 A3 D4") },
    { nome: "Open E", notas: lista("E2 B2 E3 G#3 B3 E4") }
  ],
  "guitarra-7": [
    { nome: "Standard", notas: lista("B1 E2 A2 D3 G3 B3 E4") },
    { nome: "Eb Standard", notas: lista("A#1 D#2 G#2 C#3 F#3 A#3 D#4") },
    { nome: "Drop A", notas: lista("A1 E2 A2 D3 G3 B3 E4") }
  ],
  "baixo-4": [
    { nome: "Standard", notas: lista("E1 A1 D2 G2") },
    { nome: "Drop D", notas: lista("D1 A1 D2 G2") },
    { nome: "Eb Standard", notas: lista("D#1 G#1 C#2 F#2") },
    { nome: "D Standard", notas: lista("D1 G1 C2 F2") },
    { nome: "Drop C", notas: lista("C1 G1 C2 F2") }
  ],
  "baixo-5": [
    { nome: "Standard", notas: lista("B0 E1 A1 D2 G2") },
    { nome: "Drop A", notas: lista("A0 E1 A1 D2 G2") }
  ]
};

export const NOME_PERSONALIZADA = "Personalizada";

const NOMES_NOTAS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const MIDI_MIN = 12;  // C0
export const MIDI_MAX = 76;  // E5

export function notaParaMidi(nota) {
  const partes = /^([A-G])(#|b)?(-?\d)$/.exec(String(nota ?? "").trim());
  if (!partes) return null;
  const [, letra, acidente, oitava] = partes;
  return (Number(oitava) + 1) * 12 + BASE[letra] + (acidente === "#" ? 1 : acidente === "b" ? -1 : 0);
}

export function midiParaNota(midi) {
  return `${NOMES_NOTAS[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

export function semOitava(nota) {
  return String(nota).replace(/-?\d$/, "");
}

export function deslocarNota(nota, semitons) {
  const midi = notaParaMidi(nota);
  if (midi === null) return nota;
  return midiParaNota(Math.min(MIDI_MAX, Math.max(MIDI_MIN, midi + semitons)));
}

export function infoInstrumento(nome) {
  return INSTRUMENTOS.find(item => item.nome === nome) || INSTRUMENTOS[0];
}

export function afinacoesDoInstrumento(nomeInstrumento) {
  const { familia, cordas } = infoInstrumento(nomeInstrumento);
  return PREDEFINIDAS[`${familia}-${cordas}`] || [];
}

export function afinacaoPadrao(nomeInstrumento) {
  return [...afinacoesDoInstrumento(nomeInstrumento)[0].notas];
}

// Todos os nomes de afinações predefinidas (usado no filtro da biblioteca).
export function nomesAfinacoesPredefinidas() {
  return [...new Set(Object.values(PREDEFINIDAS).flat().map(item => item.nome))];
}

function mesmasNotas(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((nota, i) => notaParaMidi(nota) !== null && notaParaMidi(nota) === notaParaMidi(b[i]));
}

// Devolve o nome da afinação predefinida igual às notas, ou "Personalizada".
export function nomeAfinacao(nomeInstrumento, notas) {
  const igual = afinacoesDoInstrumento(nomeInstrumento).find(item => mesmasNotas(item.notas, notas));
  return igual ? igual.nome : NOME_PERSONALIZADA;
}

export function notasValidas(notas) {
  return Array.isArray(notas) && notas.length >= 4 && notas.every(nota => notaParaMidi(nota) !== null);
}

// Notas de uma música já cadastrada: usa as salvas; senão deduz pelo nome da afinação (dados antigos).
export function resolverNotas(musica) {
  if (!musica) return null;
  if (notasValidas(musica.afinacaoNotas)) return musica.afinacaoNotas;
  const predefinida = afinacoesDoInstrumento(musica.instrumento).find(item => item.nome === musica.afinacao);
  return predefinida ? predefinida.notas : null;
}

// "D A D G B E" (sem oitavas), da corda grave para a aguda.
export function resumoNotas(notas) {
  return Array.isArray(notas) ? notas.map(semOitava).join(" ") : "";
}

// Texto curto para cards e detalhes: "Drop D" ou "Personalizada (D A D G B D)".
export function descreverAfinacao(musica) {
  const nome = musica?.afinacao || "Não informada";
  if (nome === NOME_PERSONALIZADA) {
    const notas = resolverNotas(musica);
    return notas ? `${NOME_PERSONALIZADA} (${resumoNotas(notas)})` : NOME_PERSONALIZADA;
  }
  return nome;
}
