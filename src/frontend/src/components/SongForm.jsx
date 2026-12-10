import { useMemo, useRef, useState } from "react";
import Campo from "./Campo.jsx";
import CoverArt from "./CoverArt.jsx";
import TuningEditor from "./TuningEditor.jsx";
import SourcesEditor from "./SourcesEditor.jsx";
import CatalogoBusca from "./CatalogoBusca.jsx";
import { Alerta } from "./Feedback.jsx";
import { Link } from "../router/rotas.jsx";
import { DIFICULDADES, STATUS } from "../utils/formato.js";
import { INSTRUMENTOS, afinacaoPadrao, infoInstrumento } from "../utils/afinacoes.js";
import { validarMusica, montarPayload } from "../utils/validacao.js";

// Formulário de cadastro/edição. É "controlado": todos os valores vivem no estado deste componente
// e o pai (página) só recebe o payload pronto em onSalvar.
export default function SongForm({ valoresIniciais, modoEdicao, aviso, onSalvar }) {
  const [valores, setValores] = useState(valoresIniciais);
  const [erros, setErros] = useState({});
  const [errosFontes, setErrosFontes] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [erroApi, setErroApi] = useState("");
  const [preenchidoPeloCatalogo, setPreenchidoPeloCatalogo] = useState(false);
  const topoRef = useRef(null);

  const definir = campo => evento => setValores(atual => ({ ...atual, [campo]: evento.target.value }));
  const mudar = mudancas => setValores(atual => ({ ...atual, ...mudancas }));

  function trocarInstrumento(evento) {
    const instrumento = evento.target.value;
    // Se o número de cordas muda (ex.: guitarra -> baixo), a afinação volta ao padrão do novo instrumento.
    const mesmoNumero = infoInstrumento(instrumento).cordas === valores.afinacaoNotas.length
      && infoInstrumento(instrumento).familia === infoInstrumento(valores.instrumento).familia;
    mudar({ instrumento, afinacaoNotas: mesmoNumero ? valores.afinacaoNotas : afinacaoPadrao(instrumento) });
  }

  function usarSugestao(item) {
    mudar({
      titulo: item.titulo,
      artista: item.artista,
      album: item.album || valores.album,
      genero: item.genero || valores.genero,
      artworkUrl: item.artworkUrl || ""
    });
    setErros(atual => ({ ...atual, titulo: undefined, artista: undefined }));
    setPreenchidoPeloCatalogo(true);
  }

  const resumoErros = useMemo(() => Object.values(erros).filter(Boolean), [erros]);

  async function enviar(evento) {
    evento.preventDefault();
    setErroApi("");
    const resultado = validarMusica(valores);
    setErros(resultado.erros);
    setErrosFontes(resultado.errosFontes);
    if (!resultado.valido) {
      topoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setSalvando(true);
    try {
      await onSalvar(montarPayload(valores));
    } catch (erro) {
      setErroApi(erro.message);
      topoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setSalvando(false);
    }
  }

  return (
    <form className="song-form" onSubmit={enviar} noValidate aria-label={modoEdicao ? "Editar música" : "Cadastrar música"}>
      <div ref={topoRef} className="form-top">
        {resumoErros.length > 0 && <Alerta tipo="error">Corrija os campos indicados antes de salvar.</Alerta>}
        {erroApi && <Alerta tipo="error">{erroApi}</Alerta>}
        {aviso && <Alerta tipo="info">{aviso}</Alerta>}
      </div>

      <section className="form-block" aria-labelledby="bloco-catalogo">
        <h3 id="bloco-catalogo">Buscar no catálogo (opcional)</h3>
        <p className="field-help">Pesquise a música no iTunes para preencher título, artista, álbum, gênero e capa automaticamente.</p>
        <CatalogoBusca rotuloCampo="Música ou artista" placeholder="Ex.: Everlong Foo Fighters" rotuloAcao="Usar estes dados" onEscolher={usarSugestao} />
        {preenchidoPeloCatalogo && <Alerta tipo="success">Dados preenchidos a partir do iTunes. Revise antes de salvar.</Alerta>}
      </section>

      <section className="form-block" aria-labelledby="bloco-dados">
        <h3 id="bloco-dados">Informações da música</h3>
        <div className="form-with-cover">
          <div className="form-cover">
            <CoverArt url={valores.artworkUrl.trim()} titulo={valores.titulo || "música"} tamanho="lg" />
            {valores.artworkUrl && (
              <button type="button" className="text-button" onClick={() => mudar({ artworkUrl: "" })}>Remover capa</button>
            )}
          </div>
          <div className="form-grid">
            <Campo id="song-title" rotulo="Título da música" obrigatorio erro={erros.titulo} classe="field-span-2">
              <input id="song-title" name="title" type="text" value={valores.titulo} onChange={definir("titulo")} placeholder="Ex.: Everlong"
                aria-invalid={Boolean(erros.titulo)} aria-describedby="erro-song-title" />
            </Campo>
            <Campo id="song-artist" rotulo="Artista ou banda" obrigatorio erro={erros.artista}>
              <input id="song-artist" name="artist" type="text" value={valores.artista} onChange={definir("artista")} placeholder="Ex.: Foo Fighters"
                aria-invalid={Boolean(erros.artista)} aria-describedby="erro-song-artist" />
            </Campo>
            <Campo id="song-album" rotulo="Álbum">
              <input id="song-album" name="album" type="text" value={valores.album} onChange={definir("album")} placeholder="Ex.: The Colour and the Shape" />
            </Campo>
            <Campo id="song-genre" rotulo="Gênero">
              <input id="song-genre" name="genre" type="text" value={valores.genero} onChange={definir("genero")} placeholder="Ex.: Rock" />
            </Campo>
            <Campo id="song-instrument" rotulo="Instrumento" obrigatorio erro={erros.instrumento}>
              <select id="song-instrument" name="instrument" value={valores.instrumento} onChange={trocarInstrumento}>
                {INSTRUMENTOS.map(item => <option key={item.nome}>{item.nome}</option>)}
              </select>
            </Campo>
            <Campo id="song-difficulty" rotulo="Dificuldade" obrigatorio erro={erros.dificuldade}>
              <select id="song-difficulty" name="difficulty" value={valores.dificuldade} onChange={definir("dificuldade")}
                aria-invalid={Boolean(erros.dificuldade)} aria-describedby="erro-song-difficulty">
                <option value="">Selecione a dificuldade</option>
                {DIFICULDADES.map(item => <option key={item}>{item}</option>)}
              </select>
            </Campo>
          </div>
        </div>

        <fieldset className="field status-field">
          <legend>Status de aprendizado <span className="required">*</span></legend>
          <div className="status-options">
            {STATUS.map(item => (
              <label key={item}>
                <input type="radio" name="status" value={item} checked={valores.status === item} onChange={definir("status")} /> {item}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="form-block" aria-labelledby="bloco-afinacao">
        <h3 id="bloco-afinacao" className="sr-only">Afinação</h3>
        <TuningEditor instrumento={valores.instrumento} notas={valores.afinacaoNotas.length ? valores.afinacaoNotas : afinacaoPadrao(valores.instrumento)}
          onChange={notas => mudar({ afinacaoNotas: notas })} erro={erros.afinacao} />
      </section>

      <section className="form-block" aria-labelledby="bloco-extras">
        <h3 id="bloco-extras">Detalhes</h3>
        <div className="form-grid">
          <Campo id="song-tags" rotulo="Tags" classe="field-span-2" ajuda="Separe por vírgula.">
            <input id="song-tags" name="tags" type="text" value={valores.tags} onChange={definir("tags")} placeholder="Ex.: Rock, Riff, Solo" />
          </Campo>
          <Campo id="song-notes" rotulo="Observações" classe="field-span-2">
            <textarea id="song-notes" name="notes" rows={4} value={valores.observacoes} onChange={definir("observacoes")} placeholder="Anote detalhes importantes para o estudo." />
          </Campo>
          <Campo id="song-cover" rotulo="Link da capa (opcional)" classe="field-span-2" erro={erros.artworkUrl}>
            <input id="song-cover" name="artworkUrl" type="url" value={valores.artworkUrl} onChange={definir("artworkUrl")} placeholder="https://..."
              aria-invalid={Boolean(erros.artworkUrl)} aria-describedby="erro-song-cover" />
          </Campo>
        </div>
      </section>

      <section className="form-block" aria-labelledby="bloco-fontes">
        <h3 id="bloco-fontes" className="sr-only">Fontes</h3>
        <SourcesEditor fontes={valores.fontes} onChange={fontes => mudar({ fontes })} erros={errosFontes} />
        {erros.fontes && <small className="field-error" role="alert">{erros.fontes}</small>}
      </section>

      <div className="form-actions">
        <Link para={modoEdicao ? `/musicas/${modoEdicao}` : "/biblioteca"} className="button button-secondary">Cancelar</Link>
        <button className="button button-primary" type="submit" disabled={salvando}>
          {salvando ? "Salvando..." : modoEdicao ? "Salvar alterações" : "Cadastrar música"}
        </button>
      </div>
    </form>
  );
}
