import { MusicasProvider } from "./context/MusicasContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { useRota } from "./router/rotas.jsx";
import Header from "./components/Header.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import BibliotecaPage from "./pages/BibliotecaPage.jsx";
import MusicaDetalhePage, { NaoEncontrada } from "./pages/MusicaDetalhePage.jsx";
import MusicaFormPage from "./pages/MusicaFormPage.jsx";

const TITULOS = {
  inicio: "Início", biblioteca: "Biblioteca", nova: "Cadastrar música",
  detalhe: "Música", editar: "Editar música", naoEncontrada: "Página não encontrada"
};

function Pagina({ rota }) {
  switch (rota.nome) {
    case "inicio": return <DashboardPage />;
    case "biblioteca": return <BibliotecaPage />;
    case "nova": return <MusicaFormPage />;
    case "editar": return <MusicaFormPage id={rota.id} />;
    case "detalhe": return <MusicaDetalhePage id={rota.id} key={rota.id} />;
    default: return <NaoEncontrada titulo="Página não encontrada" texto="O endereço informado não existe no Tab Files." />;
  }
}

export default function App() {
  const rota = useRota();
  document.title = `Tab Files — ${TITULOS[rota.nome] || "Tab Files"}`;
  return (
    <ToastProvider>
      <MusicasProvider>
        <Header rota={rota} />
        <main className="container page-content" id="conteudo">
          <Pagina rota={rota} />
        </main>
        <footer className="site-footer"><div className="container">Tab Files · Organize. Practice. Play.</div></footer>
      </MusicasProvider>
    </ToastProvider>
  );
}
