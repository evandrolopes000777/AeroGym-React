import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf, obterDataOntem } from '../servicos/formatadores.js'
import { lerUsuarioDaSessao } from '../servicos/sessao.js'
import { atualizarPessoa, atualizarUsuario, cadastrarPessoa, cadastrarUsuario, desativarUsuario, listarPessoas, listarUsuarios } from '../servicos/servicoRequisicoes.js'

const FORMULARIO_VAZIO = { nome: '', cpf: '', telefone: '', dataNascimento: '', email: '', senha: '' }

export default function PaginaAdministradores() {
  const navegar = useNavigate()
  const [administradores, atualizarAdministradores] = useState([])
  const [usuarioLogado] = useState(lerUsuarioDaSessao)
  const [pesquisa, atualizarPesquisa] = useState('')
  const [formulario, atualizarFormulario] = useState(FORMULARIO_VAZIO)
  const [emEdicao, atualizarEmEdicao] = useState(null)
  const [editarDadosPessoa, atualizarEditarDadosPessoa] = useState(false)
  const [pessoaPendente, atualizarPessoaPendente] = useState(null)
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [erroCarregamento, atualizarErroCarregamento] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [salvando, atualizarSalvando] = useState(false)
  const [acaoEmAndamento, atualizarAcaoEmAndamento] = useState(false)
  const [versao, atualizarVersao] = useState(0)
  const referenciaFormulario = useRef(null)

  useEffect(() => {
    let cancelado = false
    atualizarCarregando(true)
    atualizarErroCarregamento('')
    Promise.all([listarUsuarios(), listarPessoas()]).then(([dados, pessoas]) => {
      if (!cancelado) {
        const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]))
        atualizarAdministradores(dados.filter((usuario) => usuario.perfil === 'ADMIN').map((usuario) => ({
          ...usuario, pessoa: { ...porId.get(usuario.pessoa?.id), ...usuario.pessoa },
        })))
      }
    }).catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function editar(admin) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(admin)
    atualizarEditarDadosPessoa(false)
    atualizarPessoaPendente(null)
    atualizarFormulario({
      nome: admin.pessoa?.nome || '', cpf: admin.pessoa?.cpf?.replace(/\D/g, '') || '',
      telefone: admin.pessoa?.telefone || '', dataNascimento: admin.pessoa?.dataNascimento || '',
      email: admin.email || '', senha: '',
    })
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function limpar() {
    atualizarFormulario(FORMULARIO_VAZIO)
    atualizarEmEdicao(null)
    atualizarEditarDadosPessoa(false)
    atualizarPessoaPendente(null)
    atualizarErro('')
    atualizarSucesso('')
  }

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    let dadosPessoaSalvos = false
    try {
      if (emEdicao) {
        if (editarDadosPessoa) {
          await atualizarPessoa(emEdicao.pessoa.id, {
            nome: formulario.nome.trim(), cpf: formulario.cpf,
            telefone: formulario.telefone.trim(),
            dataNascimento: formulario.dataNascimento,
          })
          dadosPessoaSalvos = true
        }
        await atualizarUsuario(emEdicao.id, {
          email: formulario.email.trim(), senha: formulario.senha || undefined, perfil: 'ADMIN',
        })
        const usuarioAtual = JSON.parse(sessionStorage.getItem('aerogym.usuario') || 'null')
        if (emEdicao.id === usuarioAtual?.id) {
          sessionStorage.removeItem('aerogym.usuario')
          sessionStorage.removeItem('aerogym.token')
          navegar('/formulario', { replace: true, state: { sessaoAlterada: true } })
          return
        }
        atualizarSucesso(editarDadosPessoa ? 'Conta e dados pessoais atualizados.' : 'Dados da conta atualizados.')
      } else {
        let pessoa = pessoaPendente
        if (!pessoa) {
          pessoa = await cadastrarPessoa({
            nome: formulario.nome.trim(), cpf: formulario.cpf, telefone: formulario.telefone.trim(),
            dataNascimento: formulario.dataNascimento, tipoPessoa: 'ADMINISTRADOR',
          })
          atualizarPessoaPendente(pessoa)
        }
        try {
          await cadastrarUsuario({ email: formulario.email.trim(), senha: formulario.senha, perfil: 'ADMIN', pessoaId: pessoa.id })
        } catch (falha) {
          throw new Error(`Pessoa criada (ID ${pessoa.id}), mas a conta não foi criada: ${falha.message}. Tente novamente para concluir a associação.`, { cause: falha })
        }
        atualizarPessoaPendente(null)
        atualizarSucesso('Administrador cadastrado com sucesso.')
      }
      atualizarFormulario(FORMULARIO_VAZIO)
      atualizarEmEdicao(null)
      atualizarEditarDadosPessoa(false)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) {
      if (dadosPessoaSalvos) {
        atualizarErro(`Os dados pessoais foram salvos, mas não foi possível atualizar a conta do administrador: ${falha.message}`)
        atualizarVersao((atual) => atual + 1)
      } else atualizarErro(falha.message)
    }
    finally { atualizarSalvando(false) }
  }

  async function desativar(admin) {
    if (!window.confirm(`Desativar o administrador "${admin.email}"?`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      await desativarUsuario(admin.id)
      atualizarSucesso('Administrador desativado.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  const filtrados = administradores.filter((admin) => (admin.pessoa?.nome || '').toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))
  const pessoaBloqueada = Boolean(pessoaPendente || (emEdicao && !editarDadosPessoa))

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Gerenciar administradores" descricao="Cadastre contas com perfil de administração." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-admin" ref={referenciaFormulario}>
        <h2 id="titulo-form-admin">{emEdicao ? 'Editar conta do administrador' : 'Cadastrar administrador'}</h2>
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Perfil da conta
            <input value="Administrador" readOnly aria-readonly="true" />
          </label>
          <p className="texto-auxiliar">Os dados pessoais informados são vinculados à conta automaticamente.</p>
          {emEdicao && <label className="opcao-dados-pessoais"><input type="checkbox" checked={editarDadosPessoa}
            onChange={(e) => atualizarEditarDadosPessoa(e.target.checked)} /> Atualizar também os dados pessoais</label>}
          <label className="campo-formulario">Nome
            <input required maxLength="150" disabled={pessoaBloqueada} value={formulario.nome}
              onChange={(e) => atualizarFormulario({ ...formulario, nome: e.target.value })} />
          </label>
          <label className="campo-formulario">CPF (11 dígitos)
            <input required pattern="[0-9]{11}" inputMode="numeric" maxLength="11" disabled={pessoaBloqueada}
              value={formulario.cpf}
              onChange={(e) => atualizarFormulario({ ...formulario, cpf: e.target.value.replace(/\D/g, '').slice(0, 11) })} />
          </label>
          <label className="campo-formulario">Telefone
            <input pattern="[0-9()+ -]{8,15}" maxLength="15" disabled={pessoaBloqueada}
              value={formulario.telefone}
              onChange={(e) => atualizarFormulario({ ...formulario, telefone: e.target.value })} />
          </label>
          <label className="campo-formulario">Data de nascimento
            <input type="date" required max={obterDataOntem()} disabled={pessoaBloqueada} value={formulario.dataNascimento}
              onChange={(e) => atualizarFormulario({ ...formulario, dataNascimento: e.target.value })} />
          </label>
          <label className="campo-formulario">E-mail
            <input type="email" required maxLength="100" autoComplete="email" placeholder="exemplo@email.com" value={formulario.email}
              onChange={(e) => atualizarFormulario({ ...formulario, email: e.target.value })} />
          </label>
          <label className="campo-formulario">Senha {emEdicao && <span>(em branco mantém a senha)</span>}
            <input type="password" required={!emEdicao} minLength="5" maxLength="100" autoComplete="new-password"
              value={formulario.senha} onChange={(e) => atualizarFormulario({ ...formulario, senha: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : pessoaPendente ? 'Concluir cadastro' : 'Cadastrar administrador'}
            </button>
            {(emEdicao || pessoaPendente) && <button className="botao" type="button" onClick={limpar}>Cancelar</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar administrador pelo nome
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome" />
      </label></div>
      {carregando ? <p role="status">Carregando administradores...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar os administradores: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>E-mail</th><th>Ações</th></tr></thead>
          <tbody>{filtrados.map((admin) => <tr key={admin.id} className={emEdicao?.id === admin.id ? 'linha-selecionada' : undefined}>
            <td data-label="ID">{admin.id}</td><td data-label="Nome">{admin.pessoa?.nome || 'Pessoa sem nome'}</td>
            <td data-label="CPF">{formatarCpf(admin.pessoa?.cpf)}</td>
            <td data-label="E-mail">{admin.email}</td><td data-label="Ações" className="acoes-tabela">
              <button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editar(admin)}>Editar</button>
              <button className="botao botao-excluir" type="button" disabled={admin.id === usuarioLogado?.id || carregando || salvando || acaoEmAndamento}
                title={admin.id === usuarioLogado?.id ? 'Não é possível desativar a própria conta.' : undefined}
                onClick={() => desativar(admin)}>Desativar</button>
            </td>
          </tr>)}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum administrador encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
