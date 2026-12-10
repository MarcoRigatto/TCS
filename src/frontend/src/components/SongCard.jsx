import CoverArt from "./CoverArt.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { Link } from "../router/rotas.jsx";
import { descreverAfinacao } from "../utils/afinacoes.js";

// Card de música reutilizado no Início e na Biblioteca. A exclusão só aparece se onExcluir for informado.
export default function SongCard({ musica, onExcluir }) {
  const totalFontes = musica.fontes.length;
  return (
    <article className="song-card">
      <div className="song-card-head">
        <CoverArt url={musica.artworkUrl} titulo={musica.titulo} tamanho="md" />
        <div className="song-card-title">
          <h3>{musica.titulo}</h3>
          <p className="artist">{musica.artista}</p>
          <StatusBadge status={musica.status} />
        </div>
      </div>
      <dl className="song-meta">
        <div><dt>Afinação</dt><dd>{descreverAfinacao(musica)}</dd></div>
        <div><dt>Instrumento</dt><dd>{musica.instrumento || "—"}</dd></div>
        <div><dt>Dificuldade</dt><dd>{musica.dificuldade || "—"}</dd></div>
        <div><dt>Fontes</dt><dd>{totalFontes === 0 ? "Nenhuma" : `${totalFontes} ${totalFontes === 1 ? "fonte" : "fontes"}`}</dd></div>
      </dl>
      <div className="card-actions">
        <Link para={`/musicas/${musica.id}`} className="button button-secondary">Ver música</Link>
        {onExcluir && (
          <button type="button" className="button button-danger" onClick={() => onExcluir(musica)}>Excluir</button>
        )}
      </div>
    </article>
  );
}
