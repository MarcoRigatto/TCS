import { Link } from "../router/rotas.jsx";

const LINKS = [
  { para: "/", rotulo: "Início", ativo: nome => nome === "inicio" },
  { para: "/biblioteca", rotulo: "Biblioteca", ativo: nome => ["biblioteca", "detalhe", "editar"].includes(nome) },
  { para: "/musicas/nova", rotulo: "Cadastrar música", ativo: nome => nome === "nova" }
];

export default function Header({ rota }) {
  return (
    <header className="site-header">
      <div className="container header-content">
        <Link para="/" className="brand" aria-label="Tab Files — início">
          <span className="brand-name">Tab Files <span className="brand-mark">♪</span></span>
          <span className="brand-tagline">Organize. Practice. Play.</span>
        </Link>
        <nav className="main-nav" aria-label="Navegação principal">
          {LINKS.map(item => (
            <Link key={item.para} para={item.para} className={`nav-link${item.ativo(rota.nome) ? " active" : ""}`}
              aria-current={item.ativo(rota.nome) ? "page" : undefined}>
              {item.rotulo}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
