import { useEffect, useRef } from "react";

// Janela de confirmação baseada no elemento nativo <dialog> (foco e tecla Esc tratados pelo navegador).
export default function ConfirmDialog({ aberto, titulo, texto, rotuloConfirmar = "Confirmar", carregando = false, erro = "", onConfirmar, onCancelar }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialogo-titulo" onCancel={evento => { evento.preventDefault(); if (!carregando) onCancelar(); }}>
      <h2 id="dialogo-titulo">{titulo}</h2>
      <p>{texto}</p>
      {erro && <p className="dialog-erro" role="alert">{erro}</p>}
      <div className="dialog-acoes">
        <button type="button" className="button button-secondary" onClick={onCancelar} disabled={carregando}>Cancelar</button>
        <button type="button" className="button button-danger-solid" onClick={onConfirmar} disabled={carregando}>
          {carregando ? "Excluindo..." : rotuloConfirmar}
        </button>
      </div>
    </dialog>
  );
}
