import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import {
  redefinirSenhaRecuperacao, solicitarCodigoRecuperacao, validarCodigoRecuperacao,
} from '../servicos/servicoRequisicoes.js'

const MENSAGEM_SOLICITACAO = 'Se o e-mail estiver cadastrado, você receberá um código de verificação.'

export default function PaginaRecuperacaoSenha() {
  const navegar = useNavigate()
  const [etapa, atualizarEtapa] = useState('email')
  const [email, atualizarEmail] = useState('')
  const [codigo, atualizarCodigo] = useState('')
  const [tokenRedefinicao, atualizarTokenRedefinicao] = useState('')
  const [senha, atualizarSenha] = useState('')
  const [confirmacaoSenha, atualizarConfirmacaoSenha] = useState('')
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [carregando, atualizarCarregando] = useState(false)

  async function solicitarCodigo(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarCarregando(true)
    try {
      await solicitarCodigoRecuperacao(email.trim())
      atualizarEmail(email.trim())
      atualizarEtapa('codigo')
      atualizarSucesso(MENSAGEM_SOLICITACAO)
    } catch (falha) {
      atualizarErro(falha.message)
    } finally {
      atualizarCarregando(false)
    }
  }

  async function validarCodigo(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarCarregando(true)
    try {
      const resposta = await validarCodigoRecuperacao(email, codigo.trim())
      atualizarTokenRedefinicao(resposta.tokenRedefinicao)
      atualizarEtapa('senha')
      atualizarSucesso('Código confirmado. Escolha uma nova senha para sua conta.')
    } catch (falha) {
      atualizarErro(falha.message)
    } finally {
      atualizarCarregando(false)
    }
  }

  async function redefinirSenha(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    if (senha !== confirmacaoSenha) {
      atualizarErro('As senhas informadas não coincidem.')
      return
    }

    atualizarCarregando(true)
    try {
      await redefinirSenhaRecuperacao(tokenRedefinicao, senha)
      atualizarSenha('')
      atualizarConfirmacaoSenha('')
      atualizarTokenRedefinicao('')
      sessionStorage.removeItem('aerogym.usuario')
      sessionStorage.removeItem('aerogym.token')
      navegar('/formulario', { replace: true, state: { senhaRedefinida: true } })
    } catch (falha) {
      atualizarErro(falha.message)
    } finally {
      atualizarCarregando(false)
    }
  }

  async function reenviarCodigo() {
    atualizarErro('')
    atualizarSucesso('')
    atualizarCarregando(true)
    try {
      await solicitarCodigoRecuperacao(email)
      atualizarCodigo('')
      atualizarSucesso(MENSAGEM_SOLICITACAO)
    } catch (falha) {
      atualizarErro(falha.message)
    } finally {
      atualizarCarregando(false)
    }
  }

  function voltarParaEmail() {
    atualizarEtapa('email')
    atualizarCodigo('')
    atualizarErro('')
    atualizarSucesso('')
  }

  const tituloEtapa = etapa === 'email' ? 'Recuperar acesso' : etapa === 'codigo' ? 'Verificar código' : 'Criar nova senha'

  return <ContainerVidro tipo="pagina-autenticacao">
    <main className="cartao-autenticacao">
      <h1>Bem vindo ao Aero Gym!</h1>
      <h2>{tituloEtapa}</h2>
      {etapa === 'email' && <>
        <p className="texto-recuperacao">Informe o e-mail da sua conta para receber um código de verificação.</p>
        <form onSubmit={solicitarCodigo}>
          <div className="campo-formulario">
            <label htmlFor="email-recuperacao">E-mail</label>
            <input id="email-recuperacao" name="email" type="email" autoComplete="email" maxLength="100"
              placeholder="exemplo@email.com" required value={email}
              onChange={(evento) => atualizarEmail(evento.target.value)} />
          </div>
          {erro && <span className="mensagem-erro" role="alert">{erro}</span>}
          <button className="botao botao-primario" type="submit" disabled={carregando}>
            {carregando ? 'Enviando...' : 'Enviar código'}
          </button>
        </form>
      </>}

      {etapa === 'codigo' && <>
        <p className="texto-recuperacao">Digite o código de seis dígitos enviado para <strong>{email}</strong>.</p>
        <form onSubmit={validarCodigo}>
          <div className="campo-formulario">
            <label htmlFor="codigo-recuperacao">Código de verificação</label>
            <input id="codigo-recuperacao" name="codigo" type="text" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength="6" placeholder="000000" required value={codigo}
              onChange={(evento) => atualizarCodigo(evento.target.value.replace(/\D/g, '').slice(0, 6))} />
          </div>
          {erro && <span className="mensagem-erro" role="alert">{erro}</span>}
          <button className="botao botao-primario" type="submit" disabled={carregando}>
            {carregando ? 'Validando...' : 'Validar código'}
          </button>
        </form>
        <div className="acoes-recuperacao">
          <button className="link-recuperacao botao-texto" type="button" disabled={carregando} onClick={voltarParaEmail}>
            Alterar e-mail
          </button>
          <button className="link-recuperacao botao-texto" type="button" disabled={carregando} onClick={reenviarCodigo}>
            Reenviar código
          </button>
        </div>
      </>}

      {etapa === 'senha' && <>
        <p className="texto-recuperacao">Defina uma senha com pelo menos cinco caracteres.</p>
        <form onSubmit={redefinirSenha}>
          <div className="campo-formulario">
            <label htmlFor="nova-senha">Nova senha</label>
            <input id="nova-senha" name="nova-senha" type="password" autoComplete="new-password"
              minLength="5" maxLength="100" required placeholder="Digite sua nova senha"
              value={senha} onChange={(evento) => atualizarSenha(evento.target.value)} />
          </div>
          <div className="campo-formulario">
            <label htmlFor="confirmar-senha">Confirme a nova senha</label>
            <input id="confirmar-senha" name="confirmar-senha" type="password" autoComplete="new-password"
              minLength="5" maxLength="100" required placeholder="Digite a senha novamente"
              value={confirmacaoSenha} onChange={(evento) => atualizarConfirmacaoSenha(evento.target.value)} />
          </div>
          {erro && <span className="mensagem-erro" role="alert">{erro}</span>}
          <button className="botao botao-primario" type="submit" disabled={carregando}>
            {carregando ? 'Salvando...' : 'Redefinir senha'}
          </button>
        </form>
      </>}

      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <Link className="link-recuperacao link-voltar-autenticacao" to="/formulario">Voltar para o login</Link>
    </main>
  </ContainerVidro>
}
