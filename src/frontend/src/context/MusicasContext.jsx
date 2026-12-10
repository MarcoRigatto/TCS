import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import * as api from "../services/api.js";
import { reducer, estadoInicial } from "./musicasReducer.js";

// Estado global da biblioteca: Context API + useReducer.
// Telas leem o estado e chamam as ações; o reducer é a única forma de alterar a lista.
const MusicasContext = createContext(null);

export function MusicasProvider({ children }) {
  const [estado, despachar] = useReducer(reducer, estadoInicial);
  const [rascunho, definirRascunho] = useState(null); // dados do catálogo levados ao formulário

  const carregar = useCallback(async () => {
    despachar({ tipo: "CARREGANDO" });
    try {
      despachar({ tipo: "CARREGADO", itens: await api.listarMusicas() });
    } catch (erro) {
      despachar({ tipo: "FALHOU", erro: erro.message });
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const adicionar = useCallback(async dados => {
    const musica = await api.criarMusica(dados);
    despachar({ tipo: "ADICIONADA", musica });
    return musica;
  }, []);

  const atualizar = useCallback(async (id, dados) => {
    const musica = await api.atualizarMusica(id, dados);
    despachar({ tipo: "ATUALIZADA", musica });
    return musica;
  }, []);

  const remover = useCallback(async id => {
    await api.excluirMusica(id);
    despachar({ tipo: "REMOVIDA", id: Number(id) });
  }, []);

  const valor = useMemo(() => ({
    ...estado, carregar, adicionar, atualizar, remover, rascunho, definirRascunho
  }), [estado, carregar, adicionar, atualizar, remover, rascunho]);

  return <MusicasContext.Provider value={valor}>{children}</MusicasContext.Provider>;
}

export function useMusicas() {
  const contexto = useContext(MusicasContext);
  if (!contexto) throw new Error("useMusicas precisa estar dentro de <MusicasProvider>.");
  return contexto;
}

// Localiza uma música: primeiro no estado; se não estiver (ex.: link direto), consulta a API.
export function useMusica(id, ativo = true) {
  const { itens, status } = useMusicas();
  const doEstado = itens.find(m => String(m.id) === String(id));
  const [busca, setBusca] = useState({ id: null, estado: "idle", musica: null, erro: null });

  useEffect(() => {
    if (!ativo || doEstado || status === "idle" || status === "loading") return undefined;
    const controlador = new AbortController();
    setBusca({ id, estado: "loading", musica: null, erro: null });
    api.obterMusica(id, controlador.signal)
      .then(musica => setBusca({ id, estado: "ok", musica, erro: null }))
      .catch(erro => {
        if (controlador.signal.aborted) return;
        const naoEncontrada = erro.status === 404 || erro.status === 400;
        setBusca({ id, estado: naoEncontrada ? "naoEncontrada" : "erro", musica: null, erro: erro.message });
      });
    return () => controlador.abort();
  }, [id, ativo, doEstado, status]);

  if (doEstado) return { musica: doEstado, carregando: false, naoEncontrada: false, erro: null };
  if (!ativo) return { musica: null, carregando: false, naoEncontrada: false, erro: null };
  if (status === "idle" || status === "loading") return { musica: null, carregando: true, naoEncontrada: false, erro: null };
  if (busca.id !== id || busca.estado === "loading" || busca.estado === "idle") return { musica: null, carregando: true, naoEncontrada: false, erro: null };
  if (busca.estado === "ok") return { musica: busca.musica, carregando: false, naoEncontrada: false, erro: null };
  return { musica: null, carregando: false, naoEncontrada: busca.estado === "naoEncontrada", erro: busca.estado === "erro" ? busca.erro : null };
}
