import { useId } from "react";
import { useCatalogoBusca } from "../hooks/useCatalogoBusca.js";
import CatalogoResultado from "./CatalogoResultado.jsx";
import { Erro } from "./Feedback.jsx";

// Corpo comum da busca no catálogo: campo, estados (carregando/erro/vazio) e lista de sugestões.
export default function CatalogoBusca({ rotuloCampo, placeholder, rotuloAcao, onEscolher, comBotao = false }) {
  const id = useId();
  const busca = useCatalogoBusca();
  const { termo, setTermo, status, resultados, erro, aguardando, minimo } = busca;
  const pesquisando = status === "loading" || aguardando;
  const digitou = termo.trim().length;

  function escolher(item) {
    onEscolher(item);
    busca.limpar();
  }

  return (
    <div className="catalog-search">
      <form className="catalog-form" onSubmit={e => { e.preventDefault(); busca.buscarAgora(); }} role="search">
        <div className="field">
          <label htmlFor={id}>{rotuloCampo}</label>
          <input id={id} type="search" value={termo} placeholder={placeholder} autoComplete="off"
            onChange={e => setTermo(e.target.value)} aria-describedby={`${id}-estado`} />
        </div>
        {comBotao && <button className="button button-primary" type="submit" disabled={digitou < 2}>Buscar</button>}
      </form>

      <div id={`${id}-estado`} className="catalog-status" aria-live="polite">
        {digitou > 0 && digitou < minimo && <p className="muted">Digite pelo menos {minimo} letras para pesquisar.</p>}
        {pesquisando && digitou >= minimo && (
          <p className="loading-line"><span className="spinner spinner-sm" aria-hidden="true" /> Consultando o catálogo do iTunes...</p>
        )}
        {status === "success" && !pesquisando && resultados.length === 0 && (
          <p className="muted">Nenhuma música encontrada para “{termo.trim()}”. Tente outro nome ou inclua o artista.</p>
        )}
      </div>

      {status === "error" && !pesquisando && (
        <Erro titulo="Não foi possível consultar o catálogo" mensagem={erro} onTentarNovamente={busca.tentarNovamente} />
      )}

      {status === "success" && resultados.length > 0 && !pesquisando && (
        <ul className="catalog-list" aria-label="Sugestões do catálogo">
          {resultados.map(item => (
            <CatalogoResultado key={item.id ?? `${item.titulo}-${item.artista}`} item={item} rotuloAcao={rotuloAcao} onEscolher={escolher} />
          ))}
        </ul>
      )}
    </div>
  );
}
