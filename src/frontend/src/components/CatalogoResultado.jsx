import CoverArt from "./CoverArt.jsx";

// Um resultado do catálogo iTunes (sugestão), com capa. Usado na busca do formulário e na Biblioteca.
export default function CatalogoResultado({ item, rotuloAcao, onEscolher }) {
  const detalhes = [item.album, item.anoLancamento, item.genero].filter(Boolean).join(" · ");
  return (
    <li className="catalog-item">
      <CoverArt url={item.miniaturaUrl || item.artworkUrl} titulo={item.titulo} tamanho="sm" />
      <div className="catalog-info">
        <strong>{item.titulo}</strong>
        <span>{item.artista}</span>
        {detalhes && <small>{detalhes}</small>}
      </div>
      <div className="catalog-actions">
        {item.linkCatalogo && (
          <a className="text-link" href={item.linkCatalogo} target="_blank" rel="noopener noreferrer">Ver no iTunes</a>
        )}
        <button type="button" className="button button-secondary" onClick={() => onEscolher(item)}>{rotuloAcao}</button>
      </div>
    </li>
  );
}
