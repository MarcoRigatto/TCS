// Reducer do estado global da biblioteca (função pura, testável sem React).
export const estadoInicial = { itens: [], status: "idle", erro: null };

export function reducer(estado, acao) {
  switch (acao.tipo) {
    case "CARREGANDO":
      return { ...estado, status: "loading", erro: null };
    case "CARREGADO":
      return { itens: acao.itens, status: "success", erro: null };
    case "FALHOU":
      return { ...estado, status: "error", erro: acao.erro };
    case "ADICIONADA":
      return { ...estado, itens: [acao.musica, ...estado.itens.filter(m => m.id !== acao.musica.id)] };
    case "ATUALIZADA": {
      const existe = estado.itens.some(m => m.id === acao.musica.id);
      return {
        ...estado,
        itens: existe ? estado.itens.map(m => (m.id === acao.musica.id ? acao.musica : m)) : [acao.musica, ...estado.itens]
      };
    }
    case "REMOVIDA":
      return { ...estado, itens: estado.itens.filter(m => m.id !== acao.id) };
    default:
      return estado;
  }
}
