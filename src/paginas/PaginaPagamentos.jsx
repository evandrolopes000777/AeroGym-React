import { useEffect, useRef, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf, formatarDataLocal, formatarFormaPagamento, obterDataHoje } from '../servicos/formatadores.js'
import {
  atualizarPagamento, estornarPagamento, listarMatriculas, listarPagamentos,
  listarPessoas, listarPlanos, listarUsuarios, registrarPagamentoComPlano,
} from '../servicos/servicoRequisicoes.js'

const FORMAS = [
  { valor: 'DINHEIRO', rotulo: 'Dinheiro' },
  { valor: 'PIX', rotulo: 'PIX' },
  { valor: 'CARTAO_CREDITO', rotulo: 'Cartão de Crédito' },
  { valor: 'CARTAO_DEBITO', rotulo: 'Cartão de Débito' },
]
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function somarDias(dataIso, dias) {
  const [ano, mes, dia] = dataIso.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  data.setDate(data.getDate() + Number(dias))
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-')
}

export default function PaginaPagamentos() {
  const [alunos, atualizarAlunos] = useState([])
  const [matriculas, atualizarMatriculas] = useState([])
  const [planos, atualizarPlanos] = useState([])
  const [pagamentos, atualizarPagamentos] = useState([])
  const [pesquisaAluno, atualizarPesquisaAluno] = useState('')
  const [pesquisaHistorico, atualizarPesquisaHistorico] = useState('')
  const [situacao, atualizarSituacao] = useState('TODOS')
  const [dataDe, atualizarDataDe] = useState('')
  const [dataAte, atualizarDataAte] = useState('')
  const [aluno, atualizarAluno] = useState(null)
  const [planoId, atualizarPlanoId] = useState('')
  const [valorPagamento, atualizarValorPagamento] = useState('')
  const [formaPagamento, atualizarFormaPagamento] = useState(FORMAS[0].valor)
  const [pagamentoEmEdicao, atualizarPagamentoEmEdicao] = useState(null)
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
    Promise.all([listarUsuarios(), listarMatriculas(), listarPessoas(), listarPagamentos(true), listarPlanos()])
      .then(([usuarios, listaMatriculas, pessoas, listaPagamentos, listaPlanos]) => {
        if (cancelado) return
        const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]))
        atualizarAlunos(usuarios.filter((usuario) => usuario.perfil === 'ALUNO').map((usuario) => ({
          ...usuario, pessoa: { ...porId.get(usuario.pessoa?.id), ...usuario.pessoa },
        })))
        atualizarMatriculas(listaMatriculas)
        atualizarPlanos(listaPlanos)
        atualizarPagamentos((atuais) => {
          const porId = new Map(atuais.filter((pagamento) => pagamento.ativo === false)
            .map((pagamento) => [pagamento.id, pagamento]))
          listaPagamentos.forEach((pagamento) => porId.set(pagamento.id, pagamento))
          return [...porId.values()].sort((a, b) => (b.dataPagamento || '').localeCompare(a.dataPagamento || ''))
        })
      })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  const filtrados = alunos.filter((item) => (item.pessoa?.nome || '')
    .toLocaleLowerCase().includes(pesquisaAluno.toLocaleLowerCase()))
  const matricula = aluno
    ? matriculas.find((item) => item.ativo && item.aluno?.id === aluno.pessoa?.id)
    : null
  const planoSelecionado = planos.find((item) => String(item.id) === planoId)
  const plano = pagamentoEmEdicao?.plano || planoSelecionado || matricula?.plano
  const hoje = obterDataHoje()
  const matriculaVigente = matricula?.dataVencimento >= hoje ? matricula : null
  const pagamentosDaMatriculaCentavos = matriculaVigente
    ? pagamentos
      .filter((pagamento) => pagamento.ativo && pagamento.planoAluno?.id === matriculaVigente.id)
      .reduce((total, pagamento) => total + Math.round(Number(pagamento.valor || 0) * 100), 0)
    : 0
  const valorContratado = matriculaVigente?.valorContratado ?? matriculaVigente?.plano?.valor
  const valorContratadoCentavos = valorContratado == null
    ? null
    : Math.round(Number(valorContratado || 0) * 100)
  const cicloQuitado = valorContratadoCentavos != null
    && pagamentosDaMatriculaCentavos >= valorContratadoCentavos
  let dataMaximaAcesso = ''
  if (!pagamentoEmEdicao && planoSelecionado && Number(planoSelecionado.duracaoDias) > 0) {
    const mesmoPlanoVigente = matriculaVigente
      && String(matriculaVigente.plano?.id) === String(planoSelecionado.id)
    if (!mesmoPlanoVigente) {
      dataMaximaAcesso = somarDias(hoje, planoSelecionado.duracaoDias)
    } else if (cicloQuitado) {
      const dataBase = matriculaVigente.dataVencimento > hoje ? matriculaVigente.dataVencimento : hoje
      dataMaximaAcesso = somarDias(dataBase, planoSelecionado.duracaoDias)
    } else {
      dataMaximaAcesso = matriculaVigente.dataVencimento
    }
  }
  const pagamentosFiltrados = pagamentos.filter((pagamento) => {
    const termo = pesquisaHistorico.toLocaleLowerCase()
    const correspondeTexto = [pagamento.aluno?.nome, pagamento.plano?.nome, pagamento.formaPagamento, String(pagamento.id)]
      .some((valor) => String(valor || '').toLocaleLowerCase().includes(termo))
    const correspondeSituacao = situacao === 'TODOS'
      || (situacao === 'ATIVO' && pagamento.ativo)
      || (situacao === 'ESTORNADO' && !pagamento.ativo)
    const data = pagamento.dataPagamento || ''
    const correspondePeriodo = (!dataDe || data >= dataDe) && (!dataAte || data <= dataAte)
    return correspondeTexto && correspondeSituacao && correspondePeriodo
  })

  function selecionarAluno(item) {
    const vinculo = matriculas.find((registro) => registro.ativo && registro.aluno?.id === item.pessoa?.id)
    const planoPadrao = planos.find((opcao) => opcao.id === vinculo?.plano?.id)
    atualizarErro('')
    atualizarSucesso('')
    atualizarPagamentoEmEdicao(null)
    atualizarAluno(item)
    atualizarPlanoId(planoPadrao ? String(planoPadrao.id) : '')
    atualizarValorPagamento(obterValorPadrao(planoPadrao, vinculo))
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function obterValorPadrao(planoSelecionado, matriculaAtiva) {
    if (!planoSelecionado) return ''
    const valorContratado = Number(matriculaAtiva?.valorContratado ?? matriculaAtiva?.plano?.valor)
    if (matriculaAtiva?.plano?.id === planoSelecionado.id && valorContratado > 0) {
      const totalPagoCentavos = pagamentos
        .filter((pagamento) => pagamento.ativo && pagamento.planoAluno?.id === matriculaAtiva.id)
        .reduce((total, pagamento) => total + Math.round(Number(pagamento.valor || 0) * 100), 0)
      const restanteCentavos = Math.round(valorContratado * 100) - totalPagoCentavos
      if (restanteCentavos > 0) return (restanteCentavos / 100).toFixed(2)
    }
    return planoSelecionado.valor == null ? '' : String(planoSelecionado.valor)
  }

  function editarPagamento(pagamento) {
    const usuario = alunos.find((item) => item.pessoa?.id === pagamento.aluno?.id)
    atualizarErro('')
    atualizarSucesso('')
    atualizarAluno(usuario || { pessoa: pagamento.aluno })
    atualizarPlanoId(pagamento.plano?.id == null ? '' : String(pagamento.plano.id))
    atualizarPagamentoEmEdicao(pagamento)
    atualizarValorPagamento(String(pagamento.valor))
    atualizarFormaPagamento(pagamento.formaPagamento)
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function limparFormulario() {
    atualizarAluno(null)
    atualizarPlanoId('')
    atualizarPagamentoEmEdicao(null)
    atualizarValorPagamento('')
    atualizarFormaPagamento(FORMAS[0].valor)
    atualizarErro('')
    atualizarSucesso('')
  }

  async function confirmar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    if (!aluno) { atualizarErro('Selecione um aluno para continuar.'); return }
    if (!pagamentoEmEdicao && !planoId) {
      atualizarErro('Selecione um plano para registrar o pagamento.')
      return
    }
    atualizarSalvando(true)
    try {
      if (pagamentoEmEdicao) {
        await atualizarPagamento(pagamentoEmEdicao.id, {
          valor: Number(valorPagamento), formaPagamento,
        })
        atualizarSucesso('Pagamento atualizado.')
      } else {
        await registrarPagamentoComPlano({
          alunoId: aluno.pessoa.id,
          planoId: Number(planoId),
          valor: Number(valorPagamento),
          dataPagamento: obterDataHoje(),
          formaPagamento,
        })
        atualizarSucesso('Pagamento confirmado. A matrícula foi iniciada ou atualizada conforme o ciclo do aluno.')
      }
      atualizarAluno(null)
      atualizarPlanoId('')
      atualizarPagamentoEmEdicao(null)
      atualizarValorPagamento('')
      atualizarFormaPagamento(FORMAS[0].valor)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  async function estornar(pagamento) {
    if (!window.confirm(`Estornar o pagamento ${pagamento.id} de ${pagamento.aluno?.nome || 'este aluno'}?`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      await estornarPagamento(pagamento.id)
      atualizarPagamentos((atuais) => atuais.map((item) => item.id === pagamento.id
        ? { ...item, ativo: false }
        : item))
      if (pagamentoEmEdicao?.id === pagamento.id) limparFormulario()
      atualizarSucesso('Pagamento estornado. Ele permanece no histórico.')
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Pagamentos" descricao="Registre pagamentos para iniciar matrículas, quitar ciclos e renovar planos." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar aluno pelo nome
        <input value={pesquisaAluno} onChange={(e) => atualizarPesquisaAluno(e.target.value)} placeholder="Nome do aluno" />
      </label></div>
      {carregando ? <p role="status">Carregando alunos, matrículas e pagamentos...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar os dados de pagamentos: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Aluno</th><th>CPF</th><th>Plano vigente</th><th>Valor contratado</th><th>Ação</th></tr></thead>
          <tbody>{filtrados.map((item) => {
            const vinculo = matriculas.find((registro) => registro.ativo && registro.aluno?.id === item.pessoa?.id)
            const valorVigente = vinculo?.valorContratado ?? vinculo?.plano?.valor
            return <tr key={item.id} className={!pagamentoEmEdicao && aluno?.id === item.id ? 'linha-selecionada' : undefined}>
              <td data-label="ID">{item.id}</td><td data-label="Aluno">{item.pessoa?.nome || 'Pessoa sem nome'}</td>
              <td data-label="CPF">{formatarCpf(item.pessoa?.cpf)}</td>
              <td data-label="Plano vigente">{vinculo?.plano?.nome || 'Sem matrícula'}</td>
              <td data-label="Valor contratado">{valorVigente == null ? '—' : moeda.format(valorVigente)}</td>
              <td data-label="Ação" className="acoes-tabela"><button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => selecionarAluno(item)}>Selecionar</button></td>
            </tr>
          })}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum aluno encontrado.</p>}
      </div>}
      <section className="secao-usuario" aria-labelledby="titulo-pagamento" ref={referenciaFormulario}>
        <h2 id="titulo-pagamento">{pagamentoEmEdicao ? 'Editar pagamento' : 'Registrar pagamento'}</h2>
        <p className="resumo-pagamento">{aluno
          ? `Aluno: ${aluno.pessoa?.nome || '—'} · Plano: ${plano?.nome || 'Selecione um plano'}`
          : 'Selecione um aluno para continuar.'}</p>
        <form className="formulario-usuario formulario-pagamento" onSubmit={confirmar}>
          {!pagamentoEmEdicao ? <label className="campo-formulario">Plano deste pagamento
            <select required value={planoId} disabled={!aluno || !planos.length} onChange={(e) => {
              const planoEscolhido = planos.find((item) => String(item.id) === e.target.value)
              atualizarPlanoId(e.target.value)
              atualizarValorPagamento(obterValorPadrao(planoEscolhido, matricula))
            }}>
              <option value="">Selecione um plano</option>
              {planos.map((opcao) => <option key={opcao.id} value={opcao.id}>
                {opcao.nome} · {opcao.valor == null ? 'valor não informado' : moeda.format(opcao.valor)}
              </option>)}
            </select>
            {!planos.length && <span>Nenhum plano ativo disponível.</span>}
            {dataMaximaAcesso && <span>Data máxima de acesso prevista: {formatarDataLocal(dataMaximaAcesso)}.</span>}
          </label> : <p className="texto-auxiliar">Plano do pagamento: {pagamentoEmEdicao.plano?.nome || 'Não vinculado'}.</p>}
          <label className="campo-formulario">Valor recebido (R$)
            <input type="number" required min="0.01" step="0.01" value={valorPagamento}
              onChange={(e) => atualizarValorPagamento(e.target.value)} />
          </label>
          <label className="campo-formulario">Forma de pagamento
            <select required value={formaPagamento} onChange={(e) => atualizarFormaPagamento(e.target.value)}>
              {FORMAS.map((forma) => <option key={forma.valor} value={forma.valor}>{forma.rotulo}</option>)}
            </select>
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit"
              disabled={salvando || !aluno || (!pagamentoEmEdicao && !planoId) || !valorPagamento}>
              {salvando ? 'Salvando...' : pagamentoEmEdicao ? 'Salvar pagamento' : 'Confirmar pagamento'}
            </button>
            {(aluno || pagamentoEmEdicao) && <button className="botao" type="button" onClick={limparFormulario}>Cancelar</button>}
          </div>
        </form>
      </section>
      <section className="secao-usuario" aria-labelledby="titulo-historico-pagamentos">
        <h2 id="titulo-historico-pagamentos">Histórico de pagamentos</h2>
        <div className="barra-filtros filtros-duplos">
          <label className="campo-formulario">Pesquisar por aluno, plano, forma ou ID
            <input value={pesquisaHistorico} onChange={(e) => atualizarPesquisaHistorico(e.target.value)} />
          </label>
          <label className="campo-formulario">Situação
            <select value={situacao} onChange={(e) => atualizarSituacao(e.target.value)}>
              <option value="TODOS">Todas</option><option value="ATIVO">Confirmados</option><option value="ESTORNADO">Estornados</option>
            </select>
          </label>
        </div>
        <div className="barra-filtros filtros-duplos">
          <label className="campo-formulario">Data inicial
            <input type="date" value={dataDe} max={dataAte || undefined} onChange={(e) => atualizarDataDe(e.target.value)} />
          </label>
          <label className="campo-formulario">Data final
            <input type="date" value={dataAte} min={dataDe || undefined} onChange={(e) => atualizarDataAte(e.target.value)} />
          </label>
        </div>
        {erroCarregamento ? null : carregando ? <p role="status">Carregando histórico...</p> : <div className="rolagem-tabela">
          <table className="tabela-dados"><thead><tr><th>ID</th><th>Aluno</th><th>Plano</th><th>Data</th><th>Valor</th><th>Forma</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>{pagamentosFiltrados.map((pagamento) => <tr key={pagamento.id} className={pagamentoEmEdicao?.id === pagamento.id ? 'linha-selecionada' : undefined}>
              <td data-label="ID">{pagamento.id}</td><td data-label="Aluno">{pagamento.aluno?.nome || '—'}</td>
              <td data-label="Plano">{pagamento.plano?.nome || 'Não vinculado'}</td>
              <td data-label="Data">{formatarDataLocal(pagamento.dataPagamento)}</td><td data-label="Valor">{moeda.format(pagamento.valor)}</td>
              <td data-label="Forma">{formatarFormaPagamento(pagamento.formaPagamento)}</td><td data-label="Situação">{pagamento.ativo ? 'Confirmado' : 'Estornado'}</td>
              <td data-label="Ações" className="acoes-tabela">
                {pagamento.ativo && <>
                  <button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editarPagamento(pagamento)}>Editar</button>
                  <button className="botao botao-excluir" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => estornar(pagamento)}>Estornar</button>
                </>}
              </td>
            </tr>)}</tbody>
          </table>
          {!pagamentosFiltrados.length && <p>Nenhum pagamento encontrado.</p>}
        </div>}
      </section>
    </main>
  </ContainerVidro>
}
