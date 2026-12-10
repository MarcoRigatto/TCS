// Roteamento por hash (#/biblioteca): não precisa de configuração no servidor.
export function interpretarRota(hash) {
  const caminho = (hash || "").replace(/^#/, "").replace(/\/+$/, "") || "/";
  if (caminho === "/") return { nome: "inicio" };
  if (caminho === "/biblioteca") return { nome: "biblioteca" };
  if (caminho === "/musicas/nova") return { nome: "nova" };
  let partes = /^\/musicas\/([^/]+)\/editar$/.exec(caminho);
  if (partes) return { nome: "editar", id: decodeURIComponent(partes[1]) };
  partes = /^\/musicas\/([^/]+)$/.exec(caminho);
  if (partes) return { nome: "detalhe", id: decodeURIComponent(partes[1]) };
  return { nome: "naoEncontrada" };
}
