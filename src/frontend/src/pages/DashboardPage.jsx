import { useMemo } from "react";
import { useMusicas } from "../context/MusicasContext.jsx";
import SummaryCards from "../components/SummaryCards.jsx";
import SongCard from "../components/SongCard.jsx";
import { Carregando, Erro, Vazio } from "../components/Feedback.jsx";
import { Link } from "../router/rotas.jsx";

export default function DashboardPage() {
  const { itens, status, erro, carregar } = useMusicas();
  const recentes = useMemo(
    () => [...itens].sort((a, b) => new Date(b.atualizadoEm) - new Date(a.atualizadoEm)).slice(0, 3),
    [itens]
  );
  const carregando = status === "idle" || status === "loading";

  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">Seu repertório</p>
        <h1>Dashboard</h1>
        <p>Uma visão geral das suas músicas e do seu progresso musical.</p>
      </section>

      <section aria-labelledby="resumo-titulo">
        <div className="section-heading"><div><h2 id="resumo-titulo">Resumo do repertório</h2></div></div>
        <SummaryCards musicas={itens} carregando={carregando} />
      </section>

      <section aria-labelledby="recentes-titulo">
        <div className="section-heading">
          <div><p className="eyebrow">Atividade recente</p><h2 id="recentes-titulo">Músicas estudadas recentemente</h2></div>
          <Link para="/biblioteca" className="text-link">Ver biblioteca</Link>
        </div>
        {carregando && <Carregando texto="Carregando seu repertório..." />}
        {status === "error" && <Erro titulo="Não foi possível carregar a biblioteca" mensagem={erro} onTentarNovamente={carregar} />}
        {status === "success" && recentes.length === 0 && (
          <Vazio titulo="Seu repertório está vazio" texto="Cadastre sua primeira música para começar.">
            <Link para="/musicas/nova" className="button button-primary">Cadastrar música</Link>
          </Vazio>
        )}
        {status === "success" && recentes.length > 0 && (
          <div className="song-grid">{recentes.map(musica => <SongCard key={musica.id} musica={musica} />)}</div>
        )}
      </section>

      <section className="quick-actions" aria-labelledby="acoes-titulo">
        <div><p className="eyebrow">Comece por aqui</p><h2 id="acoes-titulo">Acesso rápido</h2></div>
        <div className="action-group">
          <Link para="/biblioteca" className="button button-secondary">Consultar biblioteca</Link>
          <Link para="/musicas/nova" className="button button-primary">Cadastrar nova música</Link>
        </div>
      </section>
    </>
  );
}
