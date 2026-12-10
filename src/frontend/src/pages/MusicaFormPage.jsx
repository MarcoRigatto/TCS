import { useEffect, useMemo } from "react";
import { useMusica, useMusicas } from "../context/MusicasContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useNavegar } from "../router/rotas.jsx";
import SongForm from "../components/SongForm.jsx";
import { Carregando, Erro } from "../components/Feedback.jsx";
import { NaoEncontrada } from "./MusicaDetalhePage.jsx";
import { afinacaoPadrao, resolverNotas } from "../utils/afinacoes.js";
import { fontesParaFormulario, valoresVazios } from "../utils/validacao.js";

function valoresDaMusica(musica) {
  const base = valoresVazios(musica.instrumento || "Guitarra");
  return {
    ...base,
    titulo: musica.titulo || "",
    artista: musica.artista || "",
    album: musica.album || "",
    genero: musica.genero && musica.genero !== "Não informado" ? musica.genero : "",
    dificuldade: musica.dificuldade || "",
    status: musica.status || "Não iniciada",
    afinacaoNotas: resolverNotas(musica) ? [...resolverNotas(musica)] : afinacaoPadrao(base.instrumento),
    tags: (musica.tags || []).join(", "),
    observacoes: musica.observacoes || "",
    artworkUrl: musica.artworkUrl || "",
    fontes: fontesParaFormulario(musica.fontes)
  };
}

// Mesma tela para cadastrar (/musicas/nova) e editar (/musicas/:id/editar).
export default function MusicaFormPage({ id }) {
  const editando = Boolean(id);
  const { adicionar, atualizar, rascunho, definirRascunho, carregar } = useMusicas();
  const { mostrar } = useToast();
  const navegar = useNavegar();
  const { musica, carregando, naoEncontrada, erro } = useMusica(id, editando);

  // O rascunho do catálogo é consumido uma única vez ao abrir o cadastro.
  const rascunhoInicial = useMemo(() => (editando ? null : rascunho), [editando]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ao sair do cadastro sem salvar, o rascunho é descartado para não reaparecer numa próxima visita.
  useEffect(() => () => { if (!editando) definirRascunho(null); }, [editando, definirRascunho]);
  const iniciais = useMemo(() => {
    if (editando) return musica ? valoresDaMusica(musica) : null;
    const vazios = valoresVazios("Guitarra");
    return { ...vazios, afinacaoNotas: afinacaoPadrao("Guitarra"), ...(rascunhoInicial || {}) };
  }, [editando, musica, rascunhoInicial]);

  async function salvar(payload) {
    const salva = editando ? await atualizar(id, payload) : await adicionar(payload);
    if (!editando) definirRascunho(null);
    mostrar(editando ? `"${salva.titulo}" foi atualizada com sucesso.` : `"${salva.titulo}" foi cadastrada com sucesso.`);
    navegar(`/musicas/${salva.id}`);
  }

  if (editando && carregando) return <Carregando texto="Carregando a música..." />;
  if (editando && naoEncontrada) return <NaoEncontrada />;
  if (editando && erro) return <Erro titulo="Não foi possível carregar a música" mensagem={erro} onTentarNovamente={carregar} />;
  if (!iniciais) return null;

  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">{editando ? "Atualizar repertório" : "Novo repertório"}</p>
        <h1>{editando ? "Editar música" : "Cadastrar música"}</h1>
        <p>{editando ? "Altere as informações da música e mantenha seu repertório atualizado." : "Adicione uma nova música e organize as informações importantes para o seu estudo."}</p>
      </section>
      <section className="form-panel" aria-labelledby="form-titulo">
        <div className="panel-heading">
          <h2 id="form-titulo">{editando ? "Editar informações" : "Informações da música"}</h2>
          <p>{editando ? "Atualize os dados da música, a afinação e as fontes de tablatura." : "Dados principais da música, afinação e fontes."}</p>
        </div>
        <SongForm key={editando ? `editar-${id}` : "nova"} valoresIniciais={iniciais} modoEdicao={editando ? id : null} onSalvar={salvar}
          aviso={!editando && rascunhoInicial ? "Os dados do catálogo foram carregados. Complete a dificuldade e a afinação e salve a música." : ""} />
      </section>
    </>
  );
}
