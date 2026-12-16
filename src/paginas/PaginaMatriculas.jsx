import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarDataLocal, obterDataHoje } from '../servicos/formatadores.js'
import { cancelarMatricula, listarMatriculas } from '../servicos/servicoRequisicoes.js'

function obterStatusMatricula(matricula) {
  if (matricula.dataVencimento && matricula.dataVencimento < obterDataHoje()) return 'Vencida'
  return matricula.ativo ? 'Ativa' : 'Encerrada'
}

export default function PaginaMatriculas() {
  const [matriculas, atualizarMatriculas] = useState([])
  const [filtro, atualizarFiltro] = useState('TODAS')
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [erroCarregamento, atualizarErroCarregamento] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [acaoEmAndamento, atualizarAcaoEmAndamento] = useState(false)
  const [versao, atualizarVersao] = useState(0)

  useEffect(() => {
    let cancelado = false
    atualizarCarregando(true)
    atualizarErroCarregamento('')
    listarMatriculas(true)
      .then((lista) => { if (!cancelado) atualizarMatriculas(lista) })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  const filtradas = matriculas.filter((matricula) => {
    const status = obterStatusMatricula(matricula)
    return filtro === 'TODAS'
      || (filtro === 'ATIVAS' && status === 'Ativa')
      || (filtro === 'HISTORICO' && status !== 'Ativa')
  })

  async function cancelar(matricula) {
    const nome = matricula.aluno?.nome || 'este aluno'
    if (!window.confirm(`Cancelar a matrícula de ${nome}?`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      await cancelarMatricula(matricula.id)
      atualizarSucesso('Matrícula encerrada. Ela permanece no histórico.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Matrículas" descricao="Consulte os períodos ativos e o histórico de cada aluno." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <p>Novas matrículas e renovações são iniciadas ao registrar o pagamento.</p>
      <p><Link className="botao botao-primario" to="/paineladm/pagamentos">Matricular ou renovar em Pagamentos</Link></p>
      <section aria-labelledby="titulo-historico-matriculas">
        <h2 id="titulo-historico-matriculas">Histórico de matrículas</h2>
        <label className="campo-formulario">Exibir
          <select value={filtro} onChange={(evento) => atualizarFiltro(evento.target.value)}>
            <option value="TODAS">Todas</option>
            <option value="ATIVAS">Ativas</option>
            <option value="HISTORICO">Encerradas e vencidas</option>
          </select>
        </label>
        {carregando ? <p role="status">Carregando matrículas...</p> : erroCarregamento
          ? <p className="mensagem-erro" role="alert">Não foi possível carregar o histórico: {erroCarregamento}</p>
          : <div className="rolagem-tabela">
            <table className="tabela-dados"><thead><tr>
              <th>ID</th><th>Aluno</th><th>Plano</th><th>Início</th><th>Vencimento</th><th>Status</th><th>Ações</th>
            </tr></thead>
              <tbody>{filtradas.map((matricula) => {
                const status = obterStatusMatricula(matricula)
                return <tr key={matricula.id}>
                  <td data-label="ID">{matricula.id}</td>
                  <td data-label="Aluno">{matricula.aluno?.nome || '—'}</td>
                  <td data-label="Plano">{matricula.plano?.nome || '—'}</td>
                  <td data-label="Início">{formatarDataLocal(matricula.dataInicio)}</td>
                  <td data-label="Vencimento">{formatarDataLocal(matricula.dataVencimento)}</td>
                  <td data-label="Status">{status}</td>
                  <td data-label="Ações" className="acoes-tabela">
                    {status === 'Ativa' && <button className="botao botao-excluir" type="button"
                      disabled={carregando || acaoEmAndamento} onClick={() => cancelar(matricula)}>Encerrar</button>}
                  </td>
                </tr>
              })}</tbody>
            </table>
            {!filtradas.length && <p>Nenhuma matrícula encontrada para este filtro.</p>}
          </div>}
      </section>
    </main>
  </ContainerVidro>
}
