// Componentes pequenos e reutilizáveis para estados de carregamento, erro e lista vazia.
export function Carregando({ texto = "Carregando..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{texto}</p>
    </div>
  );
}

export function Erro({ titulo = "Algo deu errado", mensagem, onTentarNovamente }) {
  return (
    <div className="state-box state-error" role="alert">
      <strong>{titulo}</strong>
      <p>{mensagem}</p>
      {onTentarNovamente && (
        <button type="button" className="button button-secondary" onClick={onTentarNovamente}>Tentar novamente</button>
      )}
    </div>
  );
}

export function Vazio({ titulo, texto, children }) {
  return (
    <div className="state-box state-empty">
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}

export function Alerta({ tipo = "error", children }) {
  if (!children) return null;
  return <div className={`alert alert-${tipo}`} role={tipo === "error" ? "alert" : "status"}>{children}</div>;
}
