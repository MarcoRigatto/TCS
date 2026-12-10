import { normalizar } from "./formato.js";

export function filtrarMusicas(musicas, filtros) {
  return musicas.filter(musica => {
    const titulo = !filtros.titulo || normalizar(musica.titulo).includes(normalizar(filtros.titulo));
    const artista = !filtros.artista || normalizar(musica.artista) === normalizar(filtros.artista);
    const afinacao = !filtros.afinacao || normalizar(musica.afinacao) === normalizar(filtros.afinacao);
    const dificuldade = !filtros.dificuldade || normalizar(musica.dificuldade) === normalizar(filtros.dificuldade);
    const status = !filtros.status || normalizar(musica.status) === normalizar(filtros.status);
    const genero = !filtros.genero || normalizar(musica.genero).includes(normalizar(filtros.genero));
    return titulo && artista && afinacao && dificuldade && status && genero;
  });
}
