import Campo from "./Campo.jsx";
import { STATUS, DIFICULDADES } from "../utils/formato.js";

export const FILTROS_VAZIOS = { titulo: "", artista: "", afinacao: "", dificuldade: "", status: "", genero: "" };

// Filtros controlados: o estado fica na Biblioteca e a lista é filtrada a cada alteração.
export default function FilterPanel({ filtros, onChange, artistas, afinacoes, total, onLimpar }) {
  const definir = campo => evento => onChange({ ...filtros, [campo]: evento.target.value });
  return (
    <section className="filter-panel" aria-labelledby="filtros-titulo">
      <div className="panel-heading">
        <h2 id="filtros-titulo">Pesquisa e filtros</h2>
        <p>Combine os critérios para refinar sua busca. A lista é atualizada enquanto você digita.</p>
      </div>
      <form className="filter-form" onSubmit={e => e.preventDefault()} noValidate>
        <div className="filter-grid">
          <Campo id="filtro-titulo" rotulo="Pesquisar música" classe="field-wide">
            <input id="filtro-titulo" type="search" placeholder="Nome da música" value={filtros.titulo} onChange={definir("titulo")} />
          </Campo>
          <Campo id="filtro-artista" rotulo="Artista">
            <select id="filtro-artista" value={filtros.artista} onChange={definir("artista")}>
              <option value="">Todos</option>
              {artistas.map(artista => <option key={artista}>{artista}</option>)}
            </select>
          </Campo>
          <Campo id="filtro-afinacao" rotulo="Afinação">
            <select id="filtro-afinacao" value={filtros.afinacao} onChange={definir("afinacao")}>
              <option value="">Todas</option>
              {afinacoes.map(afinacao => <option key={afinacao}>{afinacao}</option>)}
            </select>
          </Campo>
          <Campo id="filtro-dificuldade" rotulo="Dificuldade">
            <select id="filtro-dificuldade" value={filtros.dificuldade} onChange={definir("dificuldade")}>
              <option value="">Todas</option>
              {DIFICULDADES.map(item => <option key={item}>{item}</option>)}
            </select>
          </Campo>
          <Campo id="filtro-status" rotulo="Status de aprendizado">
            <select id="filtro-status" value={filtros.status} onChange={definir("status")}>
              <option value="">Todos</option>
              {STATUS.map(item => <option key={item}>{item}</option>)}
            </select>
          </Campo>
          <Campo id="filtro-genero" rotulo="Gênero">
            <input id="filtro-genero" type="text" placeholder="Ex.: Rock" value={filtros.genero} onChange={definir("genero")} />
          </Campo>
        </div>
        <div className="filter-actions">
          <button className="button button-secondary" type="button" onClick={onLimpar}>Limpar filtros</button>
          <span className="muted" aria-live="polite">{total} {total === 1 ? "resultado" : "resultados"}</span>
        </div>
      </form>
    </section>
  );
}
