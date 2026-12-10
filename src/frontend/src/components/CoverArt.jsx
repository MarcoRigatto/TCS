import { useEffect, useRef, useState } from "react";
import { iniciais } from "../utils/formato.js";

// Capa do álbum. Sem imagem (ou se ela falhar ao carregar), mostra um quadrado com as iniciais.
export default function CoverArt({ url, titulo, tamanho = "md" }) {
  const [falhou, setFalhou] = useState(false);
  const imagem = useRef(null);
  useEffect(() => setFalhou(false), [url]);
  // Se a imagem já falhou antes de o React anexar o evento onError, detecta pelo estado do elemento.
  useEffect(() => {
    const el = imagem.current;
    if (el && el.complete && el.naturalWidth === 0) setFalhou(true);
  }, [url]);

  return (
    <div className={`cover cover-${tamanho}`}>
      {url && !falhou ? (
        <img ref={imagem} src={url} alt={`Capa do álbum de ${titulo}`} loading="lazy" onError={() => setFalhou(true)} />
      ) : (
        <span className="cover-fallback" role="img" aria-label={`Sem capa para ${titulo}`}>{iniciais(titulo)}</span>
      )}
    </div>
  );
}
