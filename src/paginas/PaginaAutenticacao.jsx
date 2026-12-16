import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { autenticar } from '../servicos/servicoRequisicoes.js'

const credenciaisTeste = import.meta.env.DEV
  && import.meta.env.VITE_TEST_EMAIL?.trim()
  && import.meta.env.VITE_TEST_PASSWORD
  ? { email: import.meta.env.VITE_TEST_EMAIL.trim(), senha: import.meta.env.VITE_TEST_PASSWORD }
  : null

export default function PaginaAutenticacao() {
  const navegar = useNavigate()
  const localizacao = useLocation()
  const [email, atualizarEmail] = useState('')
  const [senha, atualizarSenha] = useState('')
  const [erro, atualizarErro] = useState(() => localizacao.state?.sessaoInvalida
    ? 'Sua sessão não está mais ativa. Autentique-se novamente.'
    : localizacao.state?.sessaoAlterada
      ? 'Sua conta foi atualizada. Entre novamente com suas novas credenciais.'
      : '')
  const [sucesso, atualizarSucesso] = useState(() => localizacao.state?.senhaRedefinida
    ? 'Senha redefinida. Entre com sua nova senha.'
    : '')
  const [carregando, atualizarCarregando] = useState(false)

  async function enviarFormulario(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarCarregando(true)
    try {
      const resposta = await autenticar(email.trim(), senha)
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

  return <ContainerVidro tipo="pagina-autenticacao">
    <main className="cartao-autenticacao">
      <h1>Bem vindo ao Aero Gym!</h1>
      <h2>Acesse sua conta</h2>
      <form id="form-autenticacao" onSubmit={enviarFormulario}>
        <div className="campo-formulario">
          <label htmlFor="email">E-mail</label>
          <input type="email" id="email" name="email" autoComplete="email" maxLength="100" required
            placeholder="exemplo@email.com" value={email} onChange={(evento) => atualizarEmail(evento.target.value)} />
        </div>
        <div className="campo-formulario">
          <label htmlFor="senha">Senha</label>
          <input type="password" id="senha" name="senha" autoComplete="current-password" required
            placeholder="Digite sua senha" value={senha} onChange={(evento) => atualizarSenha(evento.target.value)} />
        </div>
        <Link className="link-recuperacao" to="/recuperar-senha">Esqueceu sua senha?</Link>
        {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
        {erro && <span className="mensagem-erro" role="alert">{erro}</span>}
        <button type="submit" className="botao botao-primario" disabled={carregando}>
          {carregando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
    {import.meta.env.DEV && credenciaisTeste && <aside className="credenciais-demonstracao" aria-label="Credenciais para avaliação">
      <h2>Acesso para avaliação</h2>
      <p><strong>E-mail:</strong> <code>{credenciaisTeste.email}</code></p>
      <p><strong>Senha:</strong> <code>{credenciaisTeste.senha}</code></p>
    </aside>}
  </ContainerVidro>
}
