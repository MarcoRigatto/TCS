// Resumo do repertório calculado a partir do estado global (nenhuma consulta extra à API).
export default function SummaryCards({ musicas, carregando }) {
  const contar = status => musicas.filter(m => m.status === status).length;
  const cartoes = [
    { rotulo: "Músicas cadastradas", valor: musicas.length, nota: "no repertório", id: "total-musicas" },
    { rotulo: "Músicas dominadas", valor: contar("Dominada"), nota: "já finalizadas", id: "total-dominadas" },
    { rotulo: "Em aprendizado", valor: contar("Aprendendo") + contar("Em prática"), nota: "em desenvolvimento", id: "total-aprendendo" },
    { rotulo: "Não iniciadas", valor: contar("Não iniciada"), nota: "aguardando estudo", id: "total-nao-iniciadas" }
  ];
  return (
    <div className="summary-grid">
      {cartoes.map(cartao => (
        <article key={cartao.id} className="summary-card">
          <span>{cartao.rotulo}</span>
          <strong id={cartao.id}>{carregando ? "…" : cartao.valor}</strong>
          <small>{cartao.nota}</small>
        </article>
      ))}
    </div>
  );
}
