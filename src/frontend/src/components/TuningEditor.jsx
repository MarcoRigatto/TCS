import { afinacoesDoInstrumento, deslocarNota, nomeAfinacao, NOME_PERSONALIZADA, resumoNotas, MIDI_MIN, MIDI_MAX, notaParaMidi } from "../utils/afinacoes.js";

// Editor de afinação no estilo do Songsterr: escolha uma afinação pronta ou ajuste cada corda em semitons.
export default function TuningEditor({ instrumento, notas, onChange, erro }) {
  const predefinidas = afinacoesDoInstrumento(instrumento);
  const nome = nomeAfinacao(instrumento, notas);
  const total = notas.length;

  function escolherPredefinida(evento) {
    const escolhida = predefinidas.find(item => item.nome === evento.target.value);
    if (escolhida) onChange([...escolhida.notas]);
  }

  function ajustar(indice, semitons) {
    onChange(notas.map((nota, i) => (i === indice ? deslocarNota(nota, semitons) : nota)));
  }

  // Exibe da corda 1 (mais aguda) até a última (mais grave), como nas tablaturas.
  const cordas = notas.map((nota, indice) => ({ nota, indice, numero: total - indice })).reverse();

  return (
    <fieldset className={`tuning-editor${erro ? " has-error" : ""}`}>
      <legend>Afinação <span className="required">*</span></legend>
      <div className="tuning-toolbar">
        <div className="field tuning-select">
          <label htmlFor="afinacao-predefinida">Afinação pronta</label>
          <select id="afinacao-predefinida" value={nome} onChange={escolherPredefinida}>
            {predefinidas.map(item => <option key={item.nome} value={item.nome}>{item.nome}</option>)}
            {nome === NOME_PERSONALIZADA && <option value={NOME_PERSONALIZADA}>{NOME_PERSONALIZADA}</option>}
          </select>
        </div>
        <button type="button" className="button button-secondary" onClick={() => onChange([...predefinidas[0].notas])}>
          Restaurar padrão
        </button>
      </div>

      <ol className="tuning-strings" aria-label={`Cordas de ${instrumento}`}>
        {cordas.map(({ nota, indice, numero }) => {
          const midi = notaParaMidi(nota);
          return (
            <li key={indice} className="tuning-string">
              <span className="string-label">Corda {numero}<small>{numero === total ? " · grave" : numero === 1 ? " · aguda" : ""}</small></span>
              <button type="button" className="step-button" aria-label={`Baixar meio tom da corda ${numero}`}
                disabled={midi <= MIDI_MIN} onClick={() => ajustar(indice, -1)}>−</button>
              <output className="string-note" aria-label={`Nota da corda ${numero}`}>{nota}</output>
              <button type="button" className="step-button" aria-label={`Subir meio tom da corda ${numero}`}
                disabled={midi >= MIDI_MAX} onClick={() => ajustar(indice, 1)}>+</button>
              <span className="string-line" aria-hidden="true" />
            </li>
          );
        })}
      </ol>
      <p className="tuning-summary" aria-live="polite">
        <strong>{nome}</strong> · {resumoNotas(notas)} <span className="muted">(da corda grave para a aguda)</span>
      </p>
      {erro && <small className="field-error" role="alert">{erro}</small>}
    </fieldset>
  );
}
