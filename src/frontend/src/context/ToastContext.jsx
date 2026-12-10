import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const proximoId = useRef(1);

  const remover = useCallback(id => setAvisos(lista => lista.filter(aviso => aviso.id !== id)), []);
  const mostrar = useCallback((texto, tipo = "success") => {
    const id = proximoId.current++;
    setAvisos(lista => [...lista, { id, texto, tipo }]);
    window.setTimeout(() => remover(id), 5000);
  }, [remover]);

  const valor = useMemo(() => ({ mostrar }), [mostrar]);
  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="toast-area" role="status" aria-live="polite">
        {avisos.map(aviso => (
          <div key={aviso.id} className={`toast toast-${aviso.tipo}`}>
            <span>{aviso.texto}</span>
            <button type="button" className="toast-fechar" aria-label="Fechar aviso" onClick={() => remover(aviso.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const contexto = useContext(ToastContext);
  if (!contexto) throw new Error("useToast precisa estar dentro de <ToastProvider>.");
  return contexto;
}
