import { useEffect, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf } from '../servicos/formatadores.js'
import {
  atualizarUsuario, cadastrarPessoa, cadastrarUsuario, desativarPessoa,
  desativarUsuario, listarPessoas, listarUsuarios, atualizarPessoa,
} from '../servicos/servicoRequisicoes.js'

const FORMULARIO_VAZIO = { nome: '', cpf: '', telefone: '', dataNascimento: '', login: '', senha: '' }

function ontem() {
  const data = new Date()
  data.setDate(data.getDate() - 1)
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-')
}

function dataLocal(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export default function PaginaAlunos() {
  const [alunos, atualizarAlunos] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [formulario, atualizarFormulario] = useState(FORMULARIO_VAZIO)
  const [emEdicao, atualizarEmEdicao] = useState(null)
  const [editarDadosPessoa, atualizarEditarDadosPessoa] = useState(false)
  const [pessoaPendente, atualizarPessoaPendente] = useState(null)
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [salvando, atualizarSalvando] = useState(false)
  const [versao, atualizarVersao] = useState(0)

  useEffect(() => {
    let cancelado = false
    Promise.all([listarUsuarios(), listarPessoas()])
      .then(([usuarios, pessoas]) => {
        if (cancelado) return
        const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]))
        atualizarAlunos(usuarios.filter((usuario) => usuario.perfil === 'ALUNO').map((usuario) => ({
          ...usuario,
          pessoa: porId.get(usuario.pessoa?.id) || usuario.pessoa,
        })))
      })
      .catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function limparFormulario() {
    atualizarFormulario(FORMULARIO_VAZIO)
    atualizarEmEdicao(null)
    atualizarEditarDadosPessoa(false)
    atualizarPessoaPendente(null)
    atualizarErro('')
    atualizarSucesso('')
  }

  function editar(aluno) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(aluno)
    atualizarEditarDadosPessoa(false)
    atualizarPessoaPendente(null)
    atualizarFormulario({
      nome: aluno.pessoa?.nome || '', cpf: aluno.pessoa?.cpf?.replace(/\D/g, '') || '', telefone: aluno.pessoa?.telefone || '',
      dataNascimento: aluno.pessoa?.dataNascimento || '', login: aluno.login || '', senha: '',
    })
  }

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    try {
      if (emEdicao) {
        if (editarDadosPessoa) {
          await atualizarPessoa(emEdicao.pessoa.id, {
            nome: formulario.nome.trim(), cpf: formulario.cpf,
            telefone: formulario.telefone.trim(), dataNascimento: formulario.dataNascimento,
            isAdministrador: false,
          })
        }
        await atualizarUsuario(emEdicao.id, {
          login: formulario.login.trim(), senha: formulario.senha || undefined, perfil: 'ALUNO',
        })
        atualizarSucesso(editarDadosPessoa ? 'Conta e dados pessoais atualizados.' : 'Dados da conta atualizados.')
      } else {
        let pessoa = pessoaPendente
        if (!pessoa) {
          pessoa = await cadastrarPessoa({
            nome: formulario.nome.trim(), cpf: formulario.cpf,
            telefone: formulario.telefone.trim(), dataNascimento: formulario.dataNascimento,
            isAdministrador: false,
          })
          atualizarPessoaPendente(pessoa)
        }
        try {
          await cadastrarUsuario({
            login: formulario.login.trim(), senha: formulario.senha,
            perfil: 'ALUNO', pessoaId: pessoa.id,
          })
        } catch (falha) {
          throw new Error(`Pessoa criada (ID ${pessoa.id}), mas a conta não foi criada: ${falha.message}. Tente novamente para concluir a associação.`, { cause: falha })
        }
        atualizarPessoaPendente(null)
        atualizarSucesso('Aluno cadastrado com sucesso.')
      }
      atualizarFormulario(FORMULARIO_VAZIO)
      atualizarEmEdicao(null)
      atualizarEditarDadosPessoa(false)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  async function desativar(aluno) {
    if (!window.confirm(`Desativar o aluno "${aluno.pessoa?.nome || aluno.login}"?`)) return
    atualizarErro('')
    atualizarSucesso('')
    try {
      await desativarUsuario(aluno.id)
      if (aluno.pessoa?.id) await desativarPessoa(aluno.pessoa.id)
      atualizarSucesso('Aluno desativado.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
  }

  const filtrados = alunos.filter((aluno) => (aluno.pessoa?.nome || '').toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))
  const identidadeBloqueada = Boolean(pessoaPendente || (emEdicao && !editarDadosPessoa))

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Gerenciar alunos" descricao="Cadastre alunos e mantenha suas contas ativas." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-aluno">
        <h2 id="titulo-form-aluno">{emEdicao ? 'Editar conta do aluno' : 'Cadastrar aluno'}</h2>
        {pessoaPendente && <p className="mensagem-sucesso">Pessoa criada. Complete agora a criação da conta; os dados pessoais foram preservados.</p>}
        <form className="formulario-usuario" onSubmit={salvar}>
          {emEdicao && <label className="opcao-dados-pessoais"><input type="checkbox" checked={editarDadosPessoa}
            onChange={(e) => atualizarEditarDadosPessoa(e.target.checked)} /> Atualizar também os dados pessoais</label>}
          <label className="campo-formulario">Nome
            <input required maxLength="150" disabled={identidadeBloqueada} value={formulario.nome}
              onChange={(e) => atualizarFormulario({ ...formulario, nome: e.target.value })} />
          </label>
          <label className="campo-formulario">CPF (11 dígitos)
            <input required pattern="[0-9]{11}" inputMode="numeric" maxLength="11" disabled={identidadeBloqueada}
              value={formulario.cpf} onChange={(e) => atualizarFormulario({ ...formulario, cpf: e.target.value.replace(/\D/g, '').slice(0, 11) })} />
          </label>
          <label className="campo-formulario">Telefone
            <input required pattern="[0-9()+ -]{8,20}" maxLength="20" disabled={identidadeBloqueada}
              value={formulario.telefone} onChange={(e) => atualizarFormulario({ ...formulario, telefone: e.target.value })} />
          </label>
          <label className="campo-formulario">Data de nascimento
            <input type="date" required max={ontem()} disabled={identidadeBloqueada}
              value={formulario.dataNascimento} onChange={(e) => atualizarFormulario({ ...formulario, dataNascimento: e.target.value })} />
          </label>
          <label className="campo-formulario">Login
            <input required maxLength="100" autoComplete="username" value={formulario.login}
              onChange={(e) => atualizarFormulario({ ...formulario, login: e.target.value })} />
          </label>
          <label className="campo-formulario">Senha {emEdicao && <span>(em branco mantém a senha)</span>}
            <input type="password" autoComplete={emEdicao ? 'new-password' : 'new-password'}
              required={!emEdicao} minLength="5" maxLength="100" value={formulario.senha}
              onChange={(e) => atualizarFormulario({ ...formulario, senha: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : pessoaPendente ? 'Concluir cadastro' : 'Cadastrar aluno'}
            </button>
            {(emEdicao || pessoaPendente) && <button className="botao" type="button" onClick={limparFormulario}>Cancelar</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar aluno pelo nome
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome do aluno" />
      </label></div>
      {carregando ? <p>Carregando alunos...</p> : <div className="rolagem-tabela">
        <table className="tabela-dados">
          <thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>Telefone</th><th>Nascimento</th><th>Login</th><th>Ações</th></tr></thead>
          <tbody>{filtrados.map((aluno) => <tr key={aluno.id}>
            <td data-label="ID">{aluno.id}</td><td data-label="Nome">{aluno.pessoa?.nome || 'Pessoa sem nome'}</td>
            <td data-label="CPF">{formatarCpf(aluno.pessoa?.cpf)}</td><td data-label="Telefone">{aluno.pessoa?.telefone || '—'}</td>
            <td data-label="Nascimento">{dataLocal(aluno.pessoa?.dataNascimento)}</td><td data-label="Login">{aluno.login}</td>
            <td data-label="Ações" className="acoes-tabela"><button className="botao botao-editar" type="button" onClick={() => editar(aluno)}>Editar</button>
              <button className="botao botao-excluir" type="button" onClick={() => desativar(aluno)}>Desativar</button></td>
          </tr>)}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum aluno encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
