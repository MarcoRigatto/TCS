import { TIPOS_FONTE, detectarTipoFonte, novaChave } from "../utils/formato.js";

// Lista editável com várias fontes de tablatura por música.
export default function SourcesEditor({ fontes, onChange, erros = {} }) {
  function alterar(chave, mudancas) {
    onChange(fontes.map(fonte => (fonte.chave === chave ? { ...fonte, ...mudancas } : fonte)));
  }
  function aoSairDoLink(fonte) {
    // Sugere o tipo (YouTube, Songsterr, PDF...) quando o usuário ainda não escolheu um.
    if (!fonte.tipoManual && fonte.url.trim()) {
      const sugerido = detectarTipoFonte(fonte.url.trim());
      if (sugerido && sugerido !== fonte.tipo) alterar(fonte.chave, { tipo: sugerido });
    }
  }
  function adicionar() {
    onChange([...fontes, { chave: novaChave(), tipo: "Site externo", nome: "", url: "" }]);
  }
  function remover(chave) {
    onChange(fontes.filter(fonte => fonte.chave !== chave));
  }

  return (
    <fieldset className="source-section">
      <legend>Fontes da tablatura</legend>
      <p className="field-help">Adicione quantas fontes quiser: Songsterr, PDF, Guitar Pro, vídeo-aula, etc.</p>

      {fontes.length === 0 && <p className="muted source-empty">Nenhuma fonte adicionada ainda.</p>}

      <ul className="source-rows">
        {fontes.map((fonte, indice) => {
          const erro = erros[fonte.chave]?.url;
          const idTipo = `fonte-tipo-${fonte.chave}`;
          const idNome = `fonte-nome-${fonte.chave}`;
          const idUrl = `fonte-url-${fonte.chave}`;
          return (
            <li key={fonte.chave} className="source-row">
              <div className="source-row-grid">
                <div className="field">
                  <label htmlFor={idTipo}>Tipo da fonte {indice + 1}</label>
                  <select id={idTipo} value={fonte.tipo} onChange={e => alterar(fonte.chave, { tipo: e.target.value, tipoManual: true })}>
                    {TIPOS_FONTE.map(tipo => <option key={tipo}>{tipo}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={idNome}>Nome (opcional)</label>
                  <input id={idNome} type="text" maxLength={100} placeholder="Ex.: Versão com solo"
                    value={fonte.nome} onChange={e => alterar(fonte.chave, { nome: e.target.value })} />
                </div>
                <div className={`field source-url${erro ? " has-error" : ""}`}>
                  <label htmlFor={idUrl}>Link</label>
                  <input id={idUrl} type="url" placeholder="https://..." value={fonte.url} aria-invalid={Boolean(erro)}
                    aria-describedby={erro ? `erro-${idUrl}` : undefined}
                    onChange={e => alterar(fonte.chave, { url: e.target.value })} onBlur={() => aoSairDoLink(fonte)} />
                  <small className="field-error" id={`erro-${idUrl}`} role={erro ? "alert" : undefined}>{erro || ""}</small>
                </div>
              </div>
              <button type="button" className="button button-danger source-remove" onClick={() => remover(fonte.chave)}
                aria-label={`Remover fonte ${indice + 1}`}>Remover</button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button button-secondary" onClick={adicionar}>+ Adicionar fonte</button>
    </fieldset>
  );
}
