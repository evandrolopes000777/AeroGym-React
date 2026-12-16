import { useEffect, useRef, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf, formatarDataLocal, obterDataOntem } from '../servicos/formatadores.js'
import {
  atualizarUsuario, cadastrarAluno, desativarAluno,
  listarPessoas, listarUsuarios, atualizarPessoa,
} from '../servicos/servicoRequisicoes.js'

const FORMULARIO_VAZIO = { nome: '', cpf: '', telefone: '', dataNascimento: '', email: '', senha: '' }

export default function PaginaAlunos() {
  const [alunos, atualizarAlunos] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [formulario, atualizarFormulario] = useState(FORMULARIO_VAZIO)
  const [emEdicao, atualizarEmEdicao] = useState(null)
  const [editarDadosPessoa, atualizarEditarDadosPessoa] = useState(false)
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
    Promise.all([listarUsuarios(), listarPessoas()])
      .then(([usuarios, pessoas]) => {
        if (cancelado) return
        const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]))
        atualizarAlunos(usuarios.filter((usuario) => usuario.perfil === 'ALUNO').map((usuario) => ({
          ...usuario,
          pessoa: porId.get(usuario.pessoa?.id) || usuario.pessoa,
        })))
      })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function limparFormulario() {
    atualizarFormulario(FORMULARIO_VAZIO)
    atualizarEmEdicao(null)
    atualizarEditarDadosPessoa(false)
    atualizarErro('')
    atualizarSucesso('')
  }

  function editar(aluno) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(aluno)
    atualizarEditarDadosPessoa(false)
    atualizarFormulario({
      nome: aluno.pessoa?.nome || '', cpf: aluno.pessoa?.cpf?.replace(/\D/g, '') || '', telefone: aluno.pessoa?.telefone || '',
      dataNascimento: aluno.pessoa?.dataNascimento || '', email: aluno.email || '', senha: '',
    })
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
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
            telefone: formulario.telefone.trim(), dataNascimento: formulario.dataNascimento,
          })
          dadosPessoaSalvos = true
        }
        await atualizarUsuario(emEdicao.id, {
          email: formulario.email.trim(), senha: formulario.senha || undefined, perfil: 'ALUNO',
        })
        atualizarSucesso(editarDadosPessoa ? 'Conta e dados pessoais atualizados.' : 'Dados da conta atualizados.')
      } else {
        await cadastrarAluno({
          nome: formulario.nome.trim(), cpf: formulario.cpf,
          telefone: formulario.telefone.trim(), dataNascimento: formulario.dataNascimento,
          email: formulario.email.trim(), senha: formulario.senha,
        })
        atualizarSucesso('Aluno cadastrado com sucesso.')
      }
      atualizarFormulario(FORMULARIO_VAZIO)
      atualizarEmEdicao(null)
      atualizarEditarDadosPessoa(false)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) {
      if (dadosPessoaSalvos) {
        atualizarErro(`Os dados pessoais foram salvos, mas não foi possível atualizar a conta do aluno: ${falha.message}`)
        atualizarVersao((atual) => atual + 1)
      } else atualizarErro(falha.message)
    }
    finally { atualizarSalvando(false) }
  }

  async function desativar(aluno) {
    if (!window.confirm(`Desativar o aluno "${aluno.pessoa?.nome || aluno.email}"?`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      await desativarAluno(aluno.id)
      atualizarSucesso('Aluno desativado.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  const filtrados = alunos.filter((aluno) => (aluno.pessoa?.nome || '').toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))
  const identidadeBloqueada = Boolean(emEdicao && !editarDadosPessoa)

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Gerenciar alunos" descricao="Cadastre alunos e mantenha suas contas ativas." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-aluno" ref={referenciaFormulario}>
        <h2 id="titulo-form-aluno">{emEdicao ? 'Editar conta do aluno' : 'Cadastrar aluno'}</h2>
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
            <input pattern="[0-9()+ -]{8,15}" maxLength="15" disabled={identidadeBloqueada}
              value={formulario.telefone} onChange={(e) => atualizarFormulario({ ...formulario, telefone: e.target.value })} />
          </label>
          <label className="campo-formulario">Data de nascimento
            <input type="date" required max={obterDataOntem()} disabled={identidadeBloqueada}
              value={formulario.dataNascimento} onChange={(e) => atualizarFormulario({ ...formulario, dataNascimento: e.target.value })} />
          </label>
          <label className="campo-formulario">E-mail
            <input type="email" required maxLength="100" autoComplete="email" placeholder="exemplo@email.com" value={formulario.email}
              onChange={(e) => atualizarFormulario({ ...formulario, email: e.target.value })} />
          </label>
          <label className="campo-formulario">Senha {emEdicao && <span>(em branco mantém a senha)</span>}
            <input type="password" autoComplete={emEdicao ? 'new-password' : 'new-password'}
              required={!emEdicao} minLength="5" maxLength="100" value={formulario.senha}
              onChange={(e) => atualizarFormulario({ ...formulario, senha: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : 'Cadastrar aluno'}
            </button>
            {emEdicao && <button className="botao" type="button" onClick={limparFormulario}>Cancelar</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar aluno pelo nome
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome do aluno" />
      </label></div>
      {carregando ? <p role="status">Carregando alunos...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar os alunos: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados">
          <thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>Telefone</th><th>Nascimento</th><th>E-mail</th><th>Ações</th></tr></thead>
          <tbody>{filtrados.map((aluno) => <tr key={aluno.id} className={emEdicao?.id === aluno.id ? 'linha-selecionada' : undefined}>
            <td data-label="ID">{aluno.id}</td><td data-label="Nome">{aluno.pessoa?.nome || 'Pessoa sem nome'}</td>
            <td data-label="CPF">{formatarCpf(aluno.pessoa?.cpf)}</td><td data-label="Telefone">{aluno.pessoa?.telefone || '—'}</td>
            <td data-label="Nascimento">{formatarDataLocal(aluno.pessoa?.dataNascimento)}</td><td data-label="E-mail">{aluno.email}</td>
            <td data-label="Ações" className="acoes-tabela"><button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editar(aluno)}>Editar</button>
              <button className="botao botao-excluir" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => desativar(aluno)}>Desativar</button></td>
          </tr>)}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum aluno encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
