import { descreverAfinacao, resolverNotas, semOitava } from "../utils/afinacoes.js";

// Visualização somente leitura da afinação (detalhes da música).
export default function TuningDisplay({ musica }) {
  const notas = resolverNotas(musica);
  return (
    <div className="tuning-display">
      <p className="tuning-name">{descreverAfinacao(musica)}</p>
      {notas ? (
        <ol className="tuning-pegs" aria-label="Notas das cordas, da mais aguda para a mais grave">
          {[...notas].reverse().map((nota, i) => (
            <li key={i}>
              <span className="peg-number">{i + 1}</span>
              <span className="peg-note" title={nota}>{semOitava(nota)}<small>{nota.match(/-?\d$/)?.[0]}</small></span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">As notas de cada corda não foram registradas para esta música.</p>
      )}
    </div>
  );
}
