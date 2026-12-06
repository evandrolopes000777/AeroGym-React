import { useEffect, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf } from '../servicos/formatadores.js'
import { listarMatriculas, listarPessoas, listarUsuarios, registrarPagamento } from '../servicos/servicoRequisicoes.js'

const FORMAS = ['Dinheiro', 'PIX', 'Cartão de Crédito', 'Cartão de Débito']
const hoje = () => {
  const data = new Date()
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-')
}
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PaginaPagamentos() {
  const [alunos, atualizarAlunos] = useState([])
  const [matriculas, atualizarMatriculas] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [aluno, atualizarAluno] = useState(null)
  const [formaPagamento, atualizarFormaPagamento] = useState(FORMAS[0])
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [salvando, atualizarSalvando] = useState(false)

  useEffect(() => {
    let cancelado = false
    Promise.all([listarUsuarios(), listarMatriculas(), listarPessoas()])
      .then(([usuarios, listaMatriculas, pessoas]) => {
        if (cancelado) return
        const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]))
        atualizarAlunos(usuarios.filter((usuario) => usuario.perfil === 'ALUNO').map((usuario) => ({
          ...usuario, pessoa: { ...porId.get(usuario.pessoa?.id), ...usuario.pessoa },
        })))
        atualizarMatriculas(listaMatriculas)
      })
      .catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [])

  const filtrados = alunos.filter((item) => (item.pessoa?.nome || '').toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))
  const matricula = aluno ? matriculas.find((item) => item.ativo && item.aluno?.id === aluno.pessoa?.id) : null
  const plano = matricula?.plano

  function selecionar(item) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarAluno(item)
  }

  async function confirmar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    if (!aluno) { atualizarErro('Selecione um aluno na tabela.'); return }
    if (!plano) { atualizarErro('Este aluno não possui matrícula ativa. Cadastre-o em um plano primeiro.'); return }
    atualizarSalvando(true)
    try {
      await registrarPagamento({
        alunoId: aluno.pessoa.id,
        valor: Number(plano.valor),
        dataPagamento: hoje(),
        formaPagamento,
      })
      atualizarSucesso('Pagamento registrado com sucesso.')
      atualizarAluno(null)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Pagamentos" descricao="Registre o pagamento do plano selecionado para o aluno." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar aluno pelo nome
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome do aluno" />
      </label></div>
      {carregando ? <p>Carregando alunos e matrículas...</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Aluno</th><th>CPF</th><th>Telefone</th><th>Plano ativo</th><th>Valor</th><th>Ação</th></tr></thead>
          <tbody>{filtrados.map((item) => {
            const vinculo = matriculas.find((registro) => registro.ativo && registro.aluno?.id === item.pessoa?.id)
            return <tr key={item.id}>
              <td data-label="ID">{item.id}</td><td data-label="Aluno">{item.pessoa?.nome || 'Pessoa sem nome'}</td>
              <td data-label="CPF">{formatarCpf(item.pessoa?.cpf)}</td><td data-label="Telefone">{item.pessoa?.telefone || '—'}</td>
              <td data-label="Plano ativo">{vinculo?.plano?.nome || 'Sem matrícula'}</td>
              <td data-label="Valor">{vinculo?.plano?.valor == null ? '—' : moeda.format(vinculo.plano.valor)}</td>
              <td data-label="Ação" className="acoes-tabela"><button className="botao botao-editar" type="button" onClick={() => selecionar(item)}>Selecionar</button></td>
            </tr>
          })}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum aluno encontrado.</p>}
      </div>}
      <section className="secao-usuario" aria-labelledby="titulo-pagamento">
        <h2 id="titulo-pagamento">Confirmar pagamento</h2>
        <p className="resumo-pagamento">{aluno && plano
          ? `Aluno: ${aluno.pessoa?.nome || '—'} · Plano: ${plano.nome} · Receber: ${moeda.format(plano.valor)}`
          : 'Selecione um aluno matriculado para continuar.'}</p>
        <form className="formulario-usuario formulario-pagamento" onSubmit={confirmar}>
          <label className="campo-formulario">Forma de pagamento
            <select required value={formaPagamento} onChange={(e) => atualizarFormaPagamento(e.target.value)}>
              {FORMAS.map((forma) => <option key={forma} value={forma}>{forma}</option>)}
            </select>
          </label>
          <div className="acoes-formulario"><button className="botao botao-primario" type="submit" disabled={salvando || !aluno || !plano}>
            {salvando ? 'Registrando...' : 'Confirmar pagamento'}
          </button></div>
        </form>
      </section>
    </main>
  </ContainerVidro>
}
