import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import BotaoSair from './BotaoSair.jsx'

const opcoesAdministrador = [
  ['Visão geral', '/paineladm', true],
  ['Alunos', '/paineladm/alunos'],
  ['Administradores', '/paineladm/administradores'],
  ['Usuários', '/paineladm/usuarios'],
  ['Planos', '/paineladm/planos'],
  ['Exercícios', '/paineladm/exercicios'],
  ['Matrículas', '/paineladm/matriculas'],
  ['Treinos', '/paineladm/treinos'],
  ['Pagamentos', '/paineladm/pagamentos'],
  ['Controle de acesso', '/paineladm/acesso'],
]

const opcoesAluno = [['Meu painel', '/painelaluno', true]]

export default function MenuLateral({ perfil }) {
  const [menuAberto, atualizarMenuAberto] = useState(false)
  const opcoes = perfil === 'ADMIN' ? opcoesAdministrador : opcoesAluno
  const descricaoPerfil = perfil === 'ADMIN' ? 'Área administrativa' : 'Área do aluno'

  useEffect(() => {
    if (!menuAberto) return undefined
    function fecharComEscape(evento) {
      if (evento.key === 'Escape') atualizarMenuAberto(false)
    }
    window.addEventListener('keydown', fecharComEscape)
    return () => window.removeEventListener('keydown', fecharComEscape)
  }, [menuAberto])

  function fecharMenu() {
    atualizarMenuAberto(false)
  }

  return <>
    <button className="botao-toggle-menu" type="button" aria-expanded={menuAberto}
      aria-controls="menu-lateral" onClick={() => atualizarMenuAberto((aberto) => !aberto)}>
      <span aria-hidden="true">☰</span> Menu
    </button>
    {menuAberto && <button className="fundo-menu-lateral" type="button" aria-label="Fechar menu" onClick={fecharMenu} />}
    <aside id="menu-lateral" className={menuAberto ? 'menu-lateral menu-lateral-aberto' : 'menu-lateral'} aria-label="Menu principal">
      <div className="identidade-menu">
        <div><strong>Aero Gym</strong><small>{descricaoPerfil}</small></div>
      </div>
      <nav className="opcoes-menu" aria-label={descricaoPerfil}>
        {opcoes.map(([texto, caminho, exata]) => (
          <NavLink key={caminho} to={caminho} end={exata}
            className={({ isActive }) => isActive ? 'opcao-menu ativa' : 'opcao-menu'}
            onClick={fecharMenu}>
            {texto}
          </NavLink>
        ))}
      </nav>
      <div className="rodape-menu">
        <BotaoSair />
      </div>
    </aside>
  </>
}
