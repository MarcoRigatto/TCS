import { useEffect, useState, useCallback } from "react";
import { interpretarRota } from "./interpretarRota.js";

// Roteamento por hash (#/biblioteca): não precisa de configuração no servidor.

export function useRota() {
  const [rota, setRota] = useState(() => interpretarRota(window.location.hash));
  useEffect(() => {
    const atualizar = () => {
      setRota(interpretarRota(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", atualizar);
    return () => window.removeEventListener("hashchange", atualizar);
  }, []);
  return rota;
}

export function useNavegar() {
  return useCallback((caminho) => { window.location.hash = caminho; }, []);
}

export function Link({ para, className, children, ...resto }) {
  return <a href={`#${para}`} className={className} {...resto}>{children}</a>;
}
