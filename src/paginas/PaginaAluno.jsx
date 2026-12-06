import { useEffect, useState } from 'react'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { buscarFichaAtual, listarMatriculasDoAluno } from '../servicos/servicoRequisicoes.js'

function lerUsuario() {
  try { return JSON.parse(sessionStorage.getItem('aerogym.usuario') || 'null') }
  catch { return null }
}

function dataLocal(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export default function PaginaAluno() {
  const usuario = lerUsuario()
  const alunoId = usuario?.pessoa?.id
  const [matricula, atualizarMatricula] = useState(null)
  const [ficha, atualizarFicha] = useState(null)
  const [carregando, atualizarCarregando] = useState(true)
  const [erro, atualizarErro] = useState('')

  useEffect(() => {
    let cancelado = false
    async function carregar() {
      if (!alunoId) {
        atualizarErro('A conta não possui uma pessoa associada.')
        atualizarCarregando(false)
        return
      }
      const [resultadoMatricula, resultadoFicha] = await Promise.allSettled([
        listarMatriculasDoAluno(alunoId), buscarFichaAtual(alunoId),
      ])
      if (cancelado) return
      if (resultadoMatricula.status === 'fulfilled') {
        atualizarMatricula(resultadoMatricula.value.find((item) => item.ativo) || null)
      } else atualizarErro(resultadoMatricula.reason.message)
      if (resultadoFicha.status === 'fulfilled') atualizarFicha(resultadoFicha.value)
      atualizarCarregando(false)
    }
    carregar()
    return () => { cancelado = true }
  }, [alunoId])

  return <ContainerVidro tipo="pagina-aluno">
    <main>
      <div className="cabecalho-painel">
        <div><h1>Olá, {usuario?.pessoa?.nome || 'aluno(a)'}</h1><p>Seu plano e sua ficha de treino.</p></div>
      </div>
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {carregando ? <p>Carregando suas informações...</p> : <>
        <section className="secao-usuario" aria-labelledby="titulo-plano">
          <h2 id="titulo-plano">Seu plano</h2>
          {matricula ? <div className="resumo-aluno">
            <p><strong>Status:</strong> {matricula.ativo ? 'Ativo' : 'Inativo'}</p>
            <p><strong>Plano:</strong> {matricula.plano?.nome || '—'}</p>
            <p><strong>Vencimento:</strong> {dataLocal(matricula.dataVencimento)}</p>
          </div> : <p>Você não possui um plano ativo no momento.</p>}
        </section>
        <section className="secao-usuario" aria-labelledby="titulo-ficha">
          <h2 id="titulo-ficha">Ficha de treino atual</h2>
          {ficha?.itens?.length ? <>
            <p>{ficha.descricao}</p>
            <div className="rolagem-tabela"><table className="tabela-dados">
              <thead><tr><th>Exercício</th><th>Séries</th><th>Repetições</th><th>Carga</th></tr></thead>
              <tbody>{ficha.itens.map((item) => <tr key={item.id}>
                <td data-label="Exercício">{item.exercicio?.nome || '—'}</td>
                <td data-label="Séries">{item.series}</td>
                <td data-label="Repetições">{item.repeticoes}</td>
                <td data-label="Carga">{item.carga} kg</td>
              </tr>)}</tbody>
            </table></div>
          </> : <p>Nenhuma ficha de treino atual foi encontrada.</p>}
        </section>
      </>}
    </main>
  </ContainerVidro>
}
