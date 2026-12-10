import { useCallback, useEffect, useState } from "react";
import { buscarCatalogo } from "../services/api.js";
import { normalizar } from "../utils/formato.js";

const cacheDaSessao = new Map(); // termo normalizado -> resultados

// Busca "inteligente" no catálogo do iTunes:
//  - espera o usuário parar de digitar (debounce) e exige um mínimo de caracteres;
//  - cancela a consulta anterior quando o termo muda (AbortController);
//  - reaproveita resultados já consultados na sessão;
//  - o servidor ordena por relevância, remove duplicatas e amplia as capas.
export function useCatalogoBusca({ minimo = 3, atraso = 450 } = {}) {
  const [termo, setTermo] = useState("");
  const [consulta, setConsulta] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [estado, setEstado] = useState({ status: "idle", resultados: [], erro: null });

  useEffect(() => {
    const relogio = window.setTimeout(() => setConsulta(termo.trim()), atraso);
    return () => window.clearTimeout(relogio);
  }, [termo, atraso]);

  useEffect(() => {
    if (consulta.length < minimo) {
      setEstado({ status: "idle", resultados: [], erro: null });
      return undefined;
    }
    const chave = normalizar(consulta);
    if (cacheDaSessao.has(chave)) {
      setEstado({ status: "success", resultados: cacheDaSessao.get(chave), erro: null });
      return undefined;
    }
    const controlador = new AbortController();
    setEstado(atual => ({ ...atual, status: "loading", erro: null }));
    buscarCatalogo(consulta, controlador.signal)
      .then(resultados => {
        cacheDaSessao.set(chave, resultados);
        setEstado({ status: "success", resultados, erro: null });
      })
      .catch(erro => {
        if (controlador.signal.aborted) return;
        setEstado({ status: "error", resultados: [], erro: erro.message });
      });
    return () => controlador.abort();
  }, [consulta, minimo, tentativa]);

  const buscarAgora = useCallback(() => setConsulta(termo.trim()), [termo]);
  const tentarNovamente = useCallback(() => {
    cacheDaSessao.delete(normalizar(consulta));
    setTentativa(n => n + 1);
  }, [consulta]);
  const limpar = useCallback(() => { setTermo(""); setConsulta(""); }, []);
  const aguardando = termo.trim().length >= minimo && termo.trim() !== consulta;

  return { termo, setTermo, ...estado, aguardando, minimo, buscarAgora, tentarNovamente, limpar };
}
