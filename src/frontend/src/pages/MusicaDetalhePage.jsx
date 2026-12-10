import { useState } from "react";
import { useMusica, useMusicas } from "../context/MusicasContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Link, useNavegar } from "../router/rotas.jsx";
import CoverArt from "../components/CoverArt.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import TuningDisplay from "../components/TuningDisplay.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { Carregando, Erro, Vazio } from "../components/Feedback.jsx";
import { hostDaUrl } from "../utils/formato.js";

export function NaoEncontrada({ titulo = "Música não encontrada", texto = "A música pode ter sido removida ou o endereço não é válido." }) {
  return (
    <Vazio titulo={titulo} texto={texto}>
      <Link para="/biblioteca" className="button button-primary">Voltar para a biblioteca</Link>
    </Vazio>
  );
}

export default function MusicaDetalhePage({ id }) {
  const { remover, carregar } = useMusicas();
  const { mostrar } = useToast();
  const navegar = useNavegar();
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");
  const [removida, setRemovida] = useState(false);
  const { musica, carregando, naoEncontrada, erro } = useMusica(id, !removida);

  if (removida) return null;
  if (carregando) return <Carregando texto="Carregando a música..." />;
  if (naoEncontrada) return <NaoEncontrada />;
  if (erro) return <Erro titulo="Não foi possível carregar a música" mensagem={erro} onTentarNovamente={carregar} />;
  if (!musica) return null;

  async function excluir() {
    setExcluindo(true);
    setErroExclusao("");
    try {
      await remover(musica.id);
      setRemovida(true);
      mostrar(`"${musica.titulo}" foi removida da biblioteca.`);
      navegar("/biblioteca");
    } catch (e) {
      setErroExclusao(e.message);
      setExcluindo(false);
    }
  }

  return (
    <div id="song-detail">
      <section className="detail-hero" aria-labelledby="detail-title">
        <CoverArt url={musica.artworkUrl} titulo={musica.titulo} tamanho="xl" />
        <div className="detail-hero-text">
          <p className="eyebrow">Detalhes da música</p>
          <h1 id="detail-title">{musica.titulo}</h1>
          <p className="detail-artist">{musica.artista}</p>
          <StatusBadge status={musica.status} />
        </div>
      </section>

      <section className="detail-grid" aria-label="Informações da música">
        <article className="detail-panel">
          <div className="panel-heading"><h2>Informações</h2><p>Dados cadastrados para esta música.</p></div>
          <dl className="detail-meta">
            <div><dt>Álbum</dt><dd>{musica.album || "Não informado"}</dd></div>
            <div><dt>Instrumento</dt><dd>{musica.instrumento || "Não informado"}</dd></div>
            <div><dt>Gênero</dt><dd>{musica.genero || "Não informado"}</dd></div>
            <div><dt>Dificuldade</dt><dd>{musica.dificuldade || "Não informada"}</dd></div>
          </dl>
          <div className="detail-block">
            <h3>Afinação</h3>
            <TuningDisplay musica={musica} />
          </div>
          <div className="detail-block">
            <h3>Tags</h3>
            <div className="tag-list">
              {musica.tags.length ? musica.tags.map(tag => <span key={tag} className="tag">{tag}</span>) : <span className="muted">Nenhuma tag cadastrada.</span>}
            </div>
          </div>
          <div className="detail-block">
            <h3>Observações</h3>
            <p className="detail-notes">{musica.observacoes || "Nenhuma observação registrada."}</p>
          </div>
        </article>

        <article className="detail-panel">
          <div className="panel-heading"><h2>Tablaturas e fontes</h2><p>Links e fontes associados a esta música.</p></div>
          <div className="source-list">
            {musica.fontes.length === 0 && <p className="muted">Nenhuma fonte cadastrada.</p>}
            {musica.fontes.map((fonte, i) => (
              <article key={`${fonte.url}-${i}`} className="source-card">
                <div>
                  <strong>{fonte.tipo || "Fonte"}</strong>
                  {fonte.nome && <span className="source-name"> · {fonte.nome}</span>}
                  <p>{hostDaUrl(fonte.url)}</p>
                </div>
                <a className="button button-secondary" href={fonte.url} target="_blank" rel="noopener noreferrer">Abrir fonte</a>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="detail-actions">
        <Link para="/biblioteca" className="button button-secondary">Voltar para biblioteca</Link>
        <div className="detail-actions-right">
          <button type="button" className="button button-danger" onClick={() => { setErroExclusao(""); setConfirmando(true); }}>Excluir música</button>
          <Link para={`/musicas/${musica.id}/editar`} className="button button-primary">Editar música</Link>
        </div>
      </section>

      <ConfirmDialog aberto={confirmando} titulo="Excluir música?" carregando={excluindo} erro={erroExclusao}
        texto={`Deseja realmente remover "${musica.titulo}" de ${musica.artista}? Esta ação não pode ser desfeita.`}
        rotuloConfirmar="Excluir" onConfirmar={excluir} onCancelar={() => setConfirmando(false)} />
    </div>
  );
}
