import { useState } from 'react'
import { Link } from 'react-router-dom'
import SeletorTema from './SeletorTema.jsx'

export default function Cabecalho({ linksNavegacao, caminhoMarca = '/', painelVazio = false }) {
  const [menuAberto, setMenuAberto] = useState(false)

  if (painelVazio) return <header className="cabecalho cabecalho-autenticado">
    <Link className="marca" to={caminhoMarca}>Aero Gym</Link>
    <SeletorTema />
  </header>

  return (
    <header className="cabecalho">
      <div className="barra-cabecalho">
        <Link className="marca" to={caminhoMarca}>Aero Gym</Link>
        {linksNavegacao.length > 0 && <button
          className="botao-menu"
          type="button"
          aria-expanded={menuAberto}
          aria-controls="links-navegacao"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setMenuAberto((aberto) => !aberto)}
        >
          <span /><span /><span />
        </button>}
        {linksNavegacao.length > 0 && <nav id="links-navegacao" className={menuAberto ? 'links-navegacao aberto' : 'links-navegacao'} aria-label="Navegação principal">
          {linksNavegacao.map((link) => (
            <Link key={link.caminho} to={link.caminho} onClick={() => setMenuAberto(false)}>{link.texto}</Link>
          ))}
        </nav>}
      </div>
    </header>
  )
}
