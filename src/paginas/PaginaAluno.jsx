import { useEffect, useState } from 'react'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarDataLocal, formatarFormaPagamento } from '../servicos/formatadores.js'
import { lerUsuarioDaSessao } from '../servicos/sessao.js'
import {
  buscarFichaAtual, buscarProgramacaoSemanal, listarMatriculasDoAluno, listarPagamentosDoAluno, verificarAcesso,
} from '../servicos/servicoRequisicoes.js'

const DIAS_SEMANA = [
  { codigo: 'DOMINGO', nome: 'Domingo' },
  { codigo: 'SEGUNDA', nome: 'Segunda-feira' },
  { codigo: 'TERCA', nome: 'Terça-feira' },
  { codigo: 'QUARTA', nome: 'Quarta-feira' },
  { codigo: 'QUINTA', nome: 'Quinta-feira' },
  { codigo: 'SEXTA', nome: 'Sexta-feira' },
  { codigo: 'SABADO', nome: 'Sábado' },
]

function dataHojeLocal() {
  const hoje = new Date()
  const mes = String(hoje.getMonth() + 1).padStart(2, '0')
  const dia = String(hoje.getDate()).padStart(2, '0')
  return [hoje.getFullYear(), mes, dia].join('-')
}

function statusMatricula(matricula) {
  if (matricula?.dataVencimento && matricula.dataVencimento < dataHojeLocal()) return 'Vencida'
  return matricula?.ativo ? 'Ativa' : 'Inativa'
}

export default function PaginaAluno() {
  const usuario = lerUsuarioDaSessao()
  const alunoId = usuario?.pessoa?.id
  const [matricula, atualizarMatricula] = useState(null)
  const [ficha, atualizarFicha] = useState(null)
  const [programacaoSemanal, atualizarProgramacaoSemanal] = useState(null)
  const [pagamentos, atualizarPagamentos] = useState([])
  const [acesso, atualizarAcesso] = useState(null)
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
      const [resultadoMatricula, resultadoFicha, resultadoProgramacao, resultadoPagamentos, resultadoAcesso] = await Promise.allSettled([
        listarMatriculasDoAluno(alunoId), buscarFichaAtual(alunoId), buscarProgramacaoSemanal(alunoId),
        listarPagamentosDoAluno(alunoId, true), verificarAcesso(alunoId),
      ])
      if (cancelado) return
      const falhas = []
      if (resultadoMatricula.status === 'fulfilled') {
        atualizarMatricula(resultadoMatricula.value.find((item) => item.ativo) || resultadoMatricula.value[0] || null)
      } else falhas.push(resultadoMatricula.reason.message)
      if (resultadoFicha.status === 'fulfilled') atualizarFicha(resultadoFicha.value)
      if (resultadoProgramacao.status === 'fulfilled') atualizarProgramacaoSemanal(resultadoProgramacao.value)
      else falhas.push(resultadoProgramacao.reason.message)
      if (resultadoPagamentos.status === 'fulfilled') {
        atualizarPagamentos([...resultadoPagamentos.value].sort((a, b) => (b.dataPagamento || '').localeCompare(a.dataPagamento || '')))
      } else falhas.push(resultadoPagamentos.reason.message)
      if (resultadoAcesso.status === 'fulfilled') atualizarAcesso(resultadoAcesso.value)
      else falhas.push(resultadoAcesso.reason.message)
      if (falhas.length) atualizarErro(falhas.join(' '))
      atualizarCarregando(false)
    }
    carregar()
    return () => { cancelado = true }
  }, [alunoId])

  return <ContainerVidro tipo="pagina-aluno">
    <main>
      <div className="cabecalho-painel">
        <div><h1>Olá, {usuario?.pessoa?.nome || 'aluno(a)'}</h1><p>Seu plano e sua semana de treino.</p></div>
      </div>
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {carregando ? <p>Carregando suas informações...</p> : <>
        <section className="secao-usuario" aria-labelledby="titulo-plano">
          <h2 id="titulo-plano">Seu plano</h2>
          {matricula ? <div className="resumo-aluno">
            <p><strong>Status:</strong> {statusMatricula(matricula)}</p>
            <p><strong>Plano:</strong> {matricula.plano?.nome || '—'}</p>
            <p><strong>Vencimento:</strong> {formatarDataLocal(matricula.dataVencimento)}</p>
          </div> : <p>Você não possui um plano ativo no momento.</p>}
        </section>
        <section className="secao-usuario" aria-labelledby="titulo-ficha">
          <h2 id="titulo-ficha">Sua semana de treinos</h2>
          {programacaoSemanal?.configurada ? <div className="grade-semana grade-semana-aluno">
            {DIAS_SEMANA.map(({ codigo, nome }) => {
              const treino = programacaoSemanal.dias?.find((dia) => dia.diaSemana === codigo)?.treino
              return <article className={treino ? 'cartao-dia cartao-dia-planejado' : 'cartao-dia'} key={codigo}>
                <h3><span>{nome}</span><small>{treino ? 'Treino' : 'Descanso'}</small></h3>
                {treino ? <>
                  <p className="descricao-treino-dia">{treino.descricao}</p>
                  {treino.itens?.length ? <ul className="lista-treino-aluno">{treino.itens.map((item, indice) => <li key={`${item.id || item.exercicio?.id || item.exercicio?.nome}-${indice}`}>
                    <strong>{item.exercicio?.nome || 'Exercício'}</strong>
                    <span>{item.series} séries × {item.repeticoes} repetições</span>
                    <span>{item.carga} kg</span>
                  </li>)}</ul> : <p className="dia-descanso">Esta ficha não possui exercícios cadastrados.</p>}
                </> : <p className="dia-descanso">Dia livre para recuperação.</p>}
              </article>
            })}
          </div> : <>
            <p>A equipe ainda não montou sua semana de treinos.</p>
            {ficha?.itens?.length ? <div className="ficha-atual">
              <h3>Ficha de treino atual · {ficha.descricao}</h3>
              <div className="rolagem-tabela"><table className="tabela-dados">
                <thead><tr><th>Exercício</th><th>Séries</th><th>Repetições</th><th>Carga</th></tr></thead>
                <tbody>{ficha.itens.map((item) => <tr key={item.id}>
                  <td data-label="Exercício">{item.exercicio?.nome || '—'}</td>
                  <td data-label="Séries">{item.series}</td>
                  <td data-label="Repetições">{item.repeticoes}</td>
                  <td data-label="Carga">{item.carga} kg</td>
                </tr>)}</tbody>
              </table></div>
            </div> : <p>Nenhuma ficha de treino atual foi encontrada.</p>}
          </>}
        </section>
        <section className="secao-usuario" aria-labelledby="titulo-financeiro-aluno">
          <h2 id="titulo-financeiro-aluno">Pagamentos e acesso</h2>
          <p><strong>Acesso:</strong> {acesso?.acessoLiberado ? 'Liberado' : acesso ? 'Bloqueado' : 'Indisponível'}</p>
          {acesso?.mensagem && <p>{acesso.mensagem}</p>}
          <div className="rolagem-tabela"><table className="tabela-dados">
            <thead><tr><th>Data</th><th>Plano</th><th>Valor</th><th>Forma</th><th>Situação</th></tr></thead>
            <tbody>{pagamentos.map((pagamento) => <tr key={pagamento.id}>
              <td data-label="Data">{formatarDataLocal(pagamento.dataPagamento)}</td>
              <td data-label="Plano">{pagamento.plano?.nome || 'Plano não vinculado'}</td>
              <td data-label="Valor">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pagamento.valor)}</td>
              <td data-label="Forma">{formatarFormaPagamento(pagamento.formaPagamento)}</td>
              <td data-label="Situação">{pagamento.ativo ? 'Confirmado' : 'Estornado'}</td>
            </tr>)}</tbody>
          </table>
          {!pagamentos.length && <p>Nenhum pagamento registrado.</p>}</div>
        </section>
      </>}
    </main>
  </ContainerVidro>
}
