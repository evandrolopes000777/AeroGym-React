import { useEffect, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import {
  atualizarMatricula, cadastrarMatricula, cancelarMatricula, listarMatriculas,
  listarPessoas, listarPlanos,
} from '../servicos/servicoRequisicoes.js'

const hoje = () => {
  const data = new Date()
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-')
}

function dataLocal(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export default function PaginaMatriculas() {
  const [alunos, atualizarAlunos] = useState([])
  const [planos, atualizarPlanos] = useState([])
  const [matriculas, atualizarMatriculas] = useState([])
  const [alunoId, atualizarAlunoId] = useState('')
  const [planoId, atualizarPlanoId] = useState('')
  const [dataInicio, atualizarDataInicio] = useState(hoje())
  const [matriculaEmEdicao, atualizarMatriculaEmEdicao] = useState(null)
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [salvando, atualizarSalvando] = useState(false)
  const [versao, atualizarVersao] = useState(0)

  useEffect(() => {
    let cancelado = false
    Promise.all([listarPessoas(), listarPlanos(), listarMatriculas()])
      .then(([pessoas, catalogoPlanos, listaMatriculas]) => {
        if (cancelado) return
        atualizarAlunos(pessoas.filter((pessoa) => pessoa.ativo !== false && pessoa.isAdministrador !== true
          && pessoa.nome?.trim().toLocaleLowerCase() !== 'administrador padrão'))
        atualizarPlanos(catalogoPlanos)
        atualizarMatriculas(listaMatriculas)
      })
      .catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    try {
      const dados = { alunoId: Number(alunoId), planoId: Number(planoId), dataInicio }
      if (matriculaEmEdicao) {
        await atualizarMatricula(matriculaEmEdicao.id, dados)
        atualizarSucesso('Matrícula atualizada e vencimento recalculado.')
      } else {
        await cadastrarMatricula(dados)
        atualizarSucesso('Aluno matriculado com sucesso.')
      }
      atualizarAlunoId('')
      atualizarPlanoId('')
      atualizarDataInicio(hoje())
      atualizarMatriculaEmEdicao(null)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  function editar(matricula) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarMatriculaEmEdicao(matricula)
    atualizarAlunoId(String(matricula.aluno?.id || ''))
    atualizarPlanoId(String(matricula.plano?.id || ''))
    atualizarDataInicio(matricula.dataInicio || hoje())
  }

  function limparFormulario() {
    atualizarMatriculaEmEdicao(null)
    atualizarAlunoId('')
    atualizarPlanoId('')
    atualizarDataInicio(hoje())
    atualizarErro('')
    atualizarSucesso('')
  }

  async function cancelar(matricula) {
    const nome = matricula.aluno?.nome || 'este aluno'
    if (!window.confirm(`Cancelar a matrícula de ${nome}?`)) return
    atualizarErro('')
    atualizarSucesso('')
    try {
      await cancelarMatricula(matricula.id)
      atualizarSucesso('Matrícula cancelada.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Matrículas" descricao="Vincule alunos a planos e acompanhe os vencimentos." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-matricula">
        <h2 id="titulo-form-matricula">{matriculaEmEdicao ? 'Editar matrícula' : 'Matricular aluno'}</h2>
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Aluno
            <select required disabled={Boolean(matriculaEmEdicao)} value={alunoId} onChange={(e) => atualizarAlunoId(e.target.value)}>
              <option value="">Selecione um aluno</option>
              {alunos.map((aluno) => <option key={aluno.id} value={aluno.id}>{aluno.nome} · ID {aluno.id}</option>)}
            </select>
          </label>
          <label className="campo-formulario">Plano
            <select required value={planoId} onChange={(e) => atualizarPlanoId(e.target.value)}>
              <option value="">Selecione um plano</option>
              {planos.map((plano) => <option key={plano.id} value={plano.id}>{plano.nome}</option>)}
            </select>
          </label>
          <label className="campo-formulario">Data de início
            <input type="date" required max={hoje()} value={dataInicio} onChange={(e) => atualizarDataInicio(e.target.value)} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : matriculaEmEdicao ? 'Salvar matrícula' : 'Matricular aluno'}
            </button>
            {matriculaEmEdicao && <button className="botao" type="button" onClick={limparFormulario}>Cancelar edição</button>}
          </div>
        </form>
      </section>
      <h2>Matrículas ativas</h2>
      {carregando ? <p>Carregando matrículas...</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Aluno</th><th>Plano</th><th>Início</th><th>Vencimento</th><th>Ações</th></tr></thead>
          <tbody>{matriculas.map((matricula) => <tr key={matricula.id}>
            <td data-label="ID">{matricula.id}</td><td data-label="Aluno">{matricula.aluno?.nome || '—'}</td>
            <td data-label="Plano">{matricula.plano?.nome || '—'}</td><td data-label="Início">{dataLocal(matricula.dataInicio)}</td>
            <td data-label="Vencimento">{dataLocal(matricula.dataVencimento)}</td><td data-label="Ações" className="acoes-tabela">
              <button className="botao botao-editar" type="button" onClick={() => editar(matricula)}>Editar</button>
              <button className="botao botao-excluir" type="button" onClick={() => cancelar(matricula)}>Cancelar matrícula</button>
            </td>
          </tr>)}</tbody>
        </table>
        {!matriculas.length && <p>Nenhuma matrícula ativa.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
