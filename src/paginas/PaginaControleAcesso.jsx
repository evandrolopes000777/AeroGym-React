import { useEffect, useRef, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { formatarCpf } from '../servicos/formatadores.js'
import { buscarPessoa, listarPessoas, verificarAcesso } from '../servicos/servicoRequisicoes.js'

export default function PaginaControleAcesso() {
  const [pessoas, atualizarPessoas] = useState([])
  const [idPesquisa, atualizarIdPesquisa] = useState('')
  const [nomePesquisa, atualizarNomePesquisa] = useState('')
  const [selecionada, atualizarSelecionada] = useState(null)
  const [resultado, atualizarResultado] = useState(null)
  const [erro, atualizarErro] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [verificando, atualizarVerificando] = useState(false)
  const verificacaoAtual = useRef(0)

  useEffect(() => {
    let cancelado = false
    listarPessoas().then((dados) => {
      if (!cancelado) atualizarPessoas(dados.filter((pessoa) => pessoa.isAdministrador !== true
        && pessoa.nome?.trim().toLocaleLowerCase() !== 'administrador padrão'))
    }).catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [])

  const filtradas = pessoas.filter((pessoa) => {
    const idOk = !idPesquisa.trim() || String(pessoa.id) === idPesquisa.trim()
    const nomeOk = (pessoa.nome || '').toLocaleLowerCase().includes(nomePesquisa.toLocaleLowerCase())
    return idOk && nomeOk
  })

  async function verificar(pessoaSelecionada = selecionada) {
    if (!pessoaSelecionada && !idPesquisa.trim()) { atualizarErro('Selecione uma pessoa na tabela ou informe um ID.'); return }
    const idVerificacao = ++verificacaoAtual.current
    atualizarErro('')
    atualizarResultado(null)
    atualizarVerificando(true)
    try {
      const pessoa = pessoaSelecionada || await buscarPessoa(Number(idPesquisa.trim()))
      if (idVerificacao !== verificacaoAtual.current) return
      if (pessoa.isAdministrador === true || pessoa.nome?.trim().toLocaleLowerCase() === 'administrador padrão') {
        atualizarErro('Administradores não fazem parte da lista de controle de acesso.')
        return
      }
      if (pessoa.ativo === false) {
        atualizarResultado({ acessoLiberado: false, mensagem: 'BLOQUEADO (CONTA INATIVA)' })
        return
      }
      const respostaAcesso = await verificarAcesso(pessoa.id)
      if (idVerificacao === verificacaoAtual.current) atualizarResultado(respostaAcesso)
    } catch (falha) {
      if (idVerificacao === verificacaoAtual.current) atualizarErro(falha.message)
    } finally {
      if (idVerificacao === verificacaoAtual.current) atualizarVerificando(false)
    }
  }

  function selecionar(pessoa) {
    atualizarSelecionada(pessoa)
    atualizarErro('')
    atualizarResultado(null)
    void verificar(pessoa)
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Controle de acesso" descricao="Verifique se o aluno está liberado para acessar a academia." />
      <div className="barra-filtros filtros-duplos">
        <label className="campo-formulario">Pesquisar por ID
          <input inputMode="numeric" value={idPesquisa} onChange={(e) => {
            verificacaoAtual.current += 1
            atualizarVerificando(false)
            atualizarIdPesquisa(e.target.value.replace(/\D/g, ''))
            atualizarSelecionada(null)
            atualizarResultado(null)
          }} />
        </label>
        <label className="campo-formulario">Pesquisar por nome
          <input value={nomePesquisa} onChange={(e) => {
            verificacaoAtual.current += 1
            atualizarVerificando(false)
            atualizarNomePesquisa(e.target.value)
            atualizarSelecionada(null)
            atualizarResultado(null)
          }} />
        </label>
      </div>
      <p className="texto-auxiliar">Se a pessoa não aparecer na lista, informe o ID e verifique o acesso.</p>
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {carregando ? <p>Carregando pessoas...</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Nome</th><th>CPF</th><th>Conta</th><th>Ação</th></tr></thead>
          <tbody>{filtradas.map((pessoa) => <tr key={pessoa.id} className={selecionada?.id === pessoa.id ? 'linha-selecionada' : ''}>
            <td data-label="ID">{pessoa.id}</td><td data-label="Nome">{pessoa.nome}</td><td data-label="CPF">{formatarCpf(pessoa.cpf)}</td>
            <td data-label="Conta">{pessoa.ativo === false ? 'Inativa' : 'Ativa'}</td>
            <td data-label="Ação" className="acoes-tabela"><button className="botao botao-editar" type="button"
              aria-pressed={selecionada?.id === pessoa.id} onClick={() => selecionar(pessoa)}>
              {selecionada?.id === pessoa.id ? 'Selecionado' : 'Selecionar'}
            </button></td>
          </tr>)}</tbody>
        </table>
        {!filtradas.length && <p>Nenhuma pessoa encontrada.</p>}
      </div>}
      <section className="secao-usuario secao-status" aria-live="polite">
        <div><h2>Status de acesso</h2>
          {selecionada && <p>Aluno selecionado: {selecionada.nome} · ID {selecionada.id}</p>}
          <p>{verificando ? 'Consultando acesso...' : resultado?.mensagem || 'Aguardando verificação...'}</p>
        </div>
        <span className={'etiqueta-status ' + (resultado ? resultado.acessoLiberado ? 'status-ativo' : 'status-inativo' : '')}>
          {resultado ? resultado.acessoLiberado ? 'Liberado' : 'Bloqueado' : 'Pendente'}
        </span>
        <button className="botao botao-primario" type="button" disabled={verificando || (!selecionada && !idPesquisa.trim())} onClick={verificar}>
          {verificando ? 'Verificando...' : resultado ? 'Verificar novamente' : 'Verificar acesso'}
        </button>
      </section>
    </main>
  </ContainerVidro>
}
