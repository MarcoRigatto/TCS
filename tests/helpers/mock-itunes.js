// Servidor que imita a iTunes Search API, para testes sem internet.
//   node tests/helpers/mock-itunes.js 9100
// Também serve capas SVG em /capa/<n>/<tamanho>.jpg.
const http = require("http");

const CORES = ["#6c4ce8", "#e8794c", "#2b9c78", "#c4366b", "#3c78d8", "#a8741a", "#7a3cc2", "#1b8a9c"];
const FAIXAS = [
  ["Everlong", "Foo Fighters", "The Colour and the Shape", "Rock", "1997-05-20"],
  ["Everlong - Remastered 2009", "Foo Fighters", "Greatest Hits", "Rock", "2009-11-02"],
  ["Everlong (Karaoke Version)", "Karaoke Hits Band", "Karaoke Rock Hits", "Karaoke", "2011-01-10"],
  ["Everlong - Live", "Foo Fighters", "Skin and Bones", "Rock", "2006-11-07"],
  ["Chop Suey!", "System of a Down", "Toxicity", "Metal", "2001-09-04"],
  ["Chop Suey! - Live", "System of a Down", "Live in Paris", "Metal", "2008-03-01"],
  ["Toxicity", "System of a Down", "Toxicity", "Metal", "2001-09-04"],
  ["Aerials", "System of a Down", "Toxicity", "Metal", "2001-09-04"],
  ["B.Y.O.B.", "System of a Down", "Mezmerize", "Metal", "2005-05-17"],
  ["Smells Like Teen Spirit", "Nirvana", "Nevermind", "Alternative", "1991-09-10"],
  ["Smells Like Teen Spirit - 2021 Remaster", "Nirvana", "Nevermind (Remastered)", "Alternative", "1991-09-10"],
  ["Enter Sandman", "Metallica", "Metallica", "Metal", "1991-08-12"],
  ["Nothing Else Matters", "Metallica", "Metallica", "Metal", "1991-08-12"],
  ["Paranoid", "Black Sabbath", "Paranoid", "Hard Rock", "1970-09-18"],
  ["Californication", "Red Hot Chili Peppers", "Californication", "Rock", "1999-06-08"],
  ["Wish You Were Here", "Pink Floyd", "Wish You Were Here", "Rock", "1975-09-12"]
];

const catalogo = FAIXAS.map(([trackName, artistName, collectionName, primaryGenreName, releaseDate], i) => ({
  trackId: 1000 + i, trackName, artistName, collectionName, primaryGenreName, releaseDate: `${releaseDate}T07:00:00Z`,
  trackViewUrl: `https://music.apple.com/br/album/mock/${1000 + i}`,
  artworkUrl100: `http://127.0.0.1:__PORTA__/capa/${i % CORES.length}/100x100bb.jpg`
}));

function svg(indice, texto) {
  const cor = CORES[indice % CORES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cor}"/><stop offset="1" stop-color="#1c1633"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="300" r="170" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="8"/><circle cx="300" cy="300" r="40" fill="#fff" fill-opacity=".85"/><text x="300" y="540" font-family="Arial" font-size="52" font-weight="700" fill="#fff" text-anchor="middle">${texto}</text></svg>`;
}

function iniciarMock(porta = 9100) {
  const pedidos = [];
  const servidor = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${porta}`);
    pedidos.push(url.pathname + url.search);
    if (url.pathname.startsWith("/capa/")) {
      const indice = Number(url.pathname.split("/")[2]) || 0;
      res.writeHead(200, { "Content-Type": "image/svg+xml", "Access-Control-Allow-Origin": "*" });
      return res.end(svg(indice, "Tab Files"));
    }
    if (url.pathname === "/search") {
      if (url.searchParams.get("term") === "erro500") { res.writeHead(500); return res.end("falha"); }
      if (url.searchParams.get("term") === "lixo") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end("<html>nao e json"); }
      const palavras = (url.searchParams.get("term") || "").toLowerCase().split(/\s+/).filter(Boolean);
      const achados = catalogo.filter(item => {
        const texto = `${item.trackName} ${item.artistName} ${item.collectionName}`.toLowerCase();
        return palavras.some(p => texto.includes(p));
      }).map(item => ({ ...item, artworkUrl100: item.artworkUrl100.replace("__PORTA__", porta) }));
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" });
      return res.end(JSON.stringify({ resultCount: achados.length, results: achados }));
    }
    res.writeHead(404); res.end();
  });
  return new Promise(resolve => servidor.listen(porta, "127.0.0.1", () => resolve({ servidor, pedidos, porta })));
}

module.exports = { iniciarMock, catalogo };

if (require.main === module) {
  const porta = Number(process.argv[2] || 9100);
  iniciarMock(porta).then(() => console.log(`Mock da iTunes Search API em http://127.0.0.1:${porta}/search`));
}
