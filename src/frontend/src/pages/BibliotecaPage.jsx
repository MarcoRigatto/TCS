import { useMemo, useState } from "react";
import { useMusicas } from "../context/MusicasContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useNavegar, Link } from "../router/rotas.jsx";
import FilterPanel, { FILTROS_VAZIOS } from "../components/FilterPanel.jsx";
import SongCard from "../components/SongCard.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import CatalogoBusca from "../components/CatalogoBusca.jsx";
import { Carregando, Erro, Vazio } from "../components/Feedback.jsx";
import { filtrarMusicas } from "../utils/filtros.js";
import { nomesAfinacoesPredefinidas } from "../utils/afinacoes.js";

export default function BibliotecaPage() {
  const { itens, status, erro, carregar, remover, definirRascunho } = useMusicas();
  const { mostrar } = useToast();
  const navegar = useNavegar();
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [paraExcluir, setParaExcluir] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");

  const filtradas = useMemo(() => filtrarMusicas(itens, filtros), [itens, filtros]);
  const artistas = useMemo(() => [...new Set(itens.map(m => m.artista).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")), [itens]);
  const afinacoes = useMemo(
    () => [...new Set([...nomesAfinacoesPredefinidas(), ...itens.map(m => m.afinacao).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [itens]
  );
  const carregando = status === "idle" || status === "loading";

  async function confirmarExclusao() {
    setExcluindo(true);
    setErroExclusao("");
    try {
      await remover(paraExcluir.id);
      mostrar(`"${paraExcluir.titulo}" foi removida da biblioteca.`);
      setParaExcluir(null);
    } catch (e) {
      setErroExclusao(e.message);
    } finally {
      setExcluindo(false);
    }
  }

  function cadastrarDoCatalogo(item) {
    // Comunicação entre telas: os dados do catálogo seguem pelo contexto até o formulário.
    definirRascunho({ titulo: item.titulo, artista: item.artista, album: item.album, genero: item.genero, artworkUrl: item.artworkUrl || "" });
    navegar("/musicas/nova");
  }

  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">Repertório</p>
        <h1>Biblioteca</h1>
        <p>Encontre rapidamente uma música usando os filtros do seu repertório.</p>
      </section>

      <FilterPanel filtros={filtros} onChange={setFiltros} artistas={artistas} afinacoes={afinacoes}
        total={filtradas.length} onLimpar={() => setFiltros(FILTROS_VAZIOS)} />

      <section aria-labelledby="resultados-titulo">
        <div className="section-heading">
          <div><p className="eyebrow">{carregando ? "Carregando" : `${filtradas.length} ${filtradas.length === 1 ? "resultado" : "resultados"}`}</p><h2 id="resultados-titulo">Músicas encontradas</h2></div>
          <Link para="/musicas/nova" className="button button-secondary">+ Nova música</Link>
        </div>
        {carregando && <Carregando texto="Carregando sua biblioteca..." />}
        {status === "error" && <Erro titulo="Não foi possível carregar a biblioteca" mensagem={erro} onTentarNovamente={carregar} />}
        {status === "success" && filtradas.length === 0 && (
          <Vazio titulo="Nenhuma música encontrada" texto={itens.length ? "Tente alterar os filtros." : "Sua biblioteca está vazia. Cadastre a primeira música."}>
            {itens.length === 0 && <Link para="/musicas/nova" className="button button-primary">Cadastrar música</Link>}
          </Vazio>
        )}
        {status === "success" && filtradas.length > 0 && (
          <div id="library-list" className="song-grid">
            {filtradas.map(musica => <SongCard key={musica.id} musica={musica} onExcluir={m => { setErroExclusao(""); setParaExcluir(m); }} />)}
          </div>
        )}
      </section>

      <section className="online-search-panel" aria-labelledby="online-search-title">
        <div className="panel-heading">
          <p className="eyebrow">Catálogo externo</p>
          <h2 id="online-search-title">Buscar músicas online</h2>
          <p>Pesquise no iTunes/Apple. Os resultados mostram a capa do álbum e podem ser levados ao cadastro com um clique.</p>
        </div>
        <CatalogoBusca rotuloCampo="Nome da música ou artista" placeholder="Ex.: System of a Down" rotuloAcao="Cadastrar na biblioteca"
          onEscolher={cadastrarDoCatalogo} comBotao />
      </section>

      <ConfirmDialog aberto={Boolean(paraExcluir)} titulo="Excluir música?" carregando={excluindo} erro={erroExclusao}
        texto={paraExcluir ? `Deseja realmente remover "${paraExcluir.titulo}" de ${paraExcluir.artista}? Esta ação não pode ser desfeita.` : ""}
        rotuloConfirmar="Excluir" onConfirmar={confirmarExclusao} onCancelar={() => setParaExcluir(null)} />
    </>
  );
}
