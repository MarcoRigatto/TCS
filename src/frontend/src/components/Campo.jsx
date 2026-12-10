// Campo de formulário com label associado, indicação de obrigatório e mensagem de erro.
export default function Campo({ id, rotulo, obrigatorio = false, erro, ajuda, classe = "", children }) {
  return (
    <div className={`field ${classe}${erro ? " has-error" : ""}`}>
      <label htmlFor={id}>{rotulo}{obrigatorio && <span className="required"> *</span>}</label>
      {children}
      {ajuda && !erro && <small className="field-help">{ajuda}</small>}
      <small className="field-error" id={`erro-${id}`} role={erro ? "alert" : undefined}>{erro || ""}</small>
    </div>
  );
}
