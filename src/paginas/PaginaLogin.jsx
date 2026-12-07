import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { autenticar } from '../servicos/servicoRequisicoes.js'

const credenciaisTeste = {
  login: import.meta.env.VITE_TEST_LOGIN || 'admin@aerogym.local',
  senha: import.meta.env.VITE_TEST_PASSWORD || 'SenhaSuperForte',
}

export default function PaginaLogin() {
  const navegar = useNavigate()
  const localizacao = useLocation()
  const [login, atualizarLogin] = useState('')
  const [senha, atualizarSenha] = useState('')
  const [erro, atualizarErro] = useState(() => localizacao.state?.sessaoInvalida
    ? 'Sua sessão não está mais ativa. Faça login novamente.'
    : localizacao.state?.sessaoAlterada
      ? 'Sua conta foi atualizada. Entre novamente com suas novas credenciais.'
      : '')
  const [carregando, atualizarCarregando] = useState(false)

  async function enviarFormulario(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarCarregando(true)
    try {
      const resposta = await autenticar(login.trim(), senha)
      const usuario = resposta.usuario
      sessionStorage.setItem('aerogym.usuario', JSON.stringify(usuario))
      sessionStorage.setItem('aerogym.token', resposta.token)
      navegar(usuario.perfil === 'ADMIN' ? '/paineladm' : '/painelaluno')
    } catch (erroRequisicao) {
      atualizarErro(erroRequisicao.message)
    } finally {
      atualizarCarregando(false)
    }
  }

  return <ContainerVidro tipo="pagina-login">
    <main className="cartao-login">
      <h1>Bem vindo ao Aero Gym!</h1>
      <h2>Faça o seu login!</h2>
      <form id="form-login" onSubmit={enviarFormulario}>
        <div className="campo-formulario">
          <label htmlFor="login">Login</label>
          <input type="text" id="login" name="login" autoComplete="username" required
            placeholder="Digite seu login" value={login} onChange={(evento) => atualizarLogin(evento.target.value)} />
        </div>
        <div className="campo-formulario">
          <label htmlFor="senha">Senha</label>
          <input type="password" id="senha" name="senha" autoComplete="current-password" required
            placeholder="Digite sua senha" value={senha} onChange={(evento) => atualizarSenha(evento.target.value)} />
        </div>
        {erro && <span className="mensagem-erro" role="alert">{erro}</span>}
        <button type="submit" className="botao botao-primario" disabled={carregando}>
          {carregando ? 'Entrando...' : 'Login'}
        </button>
      </form>
    </main>
    <aside className="credenciais-demonstracao" aria-label="Credenciais para avaliação">
      <h2>Acesso para avaliação</h2>
      <p><strong>Login:</strong> <code>{credenciaisTeste.login}</code></p>
      <p><strong>Senha:</strong> <code>{credenciaisTeste.senha}</code></p>
    </aside>
  </ContainerVidro>
}
