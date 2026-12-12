import { useEffect, useRef, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { atualizarPlano, cadastrarPlano, desativarPlano, listarPlanos } from '../servicos/servicoRequisicoes.js'

const VAZIO = { nome: '', duracaoDias: '', valor: '' }
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PaginaPlanos() {
  const [planos, atualizarPlanos] = useState([])
  const [formulario, atualizarFormulario] = useState(VAZIO)
  const [emEdicao, atualizarEmEdicao] = useState(null)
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
    listarPlanos().then((dados) => { if (!cancelado) atualizarPlanos(dados) })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function editar(plano) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(plano)
    atualizarFormulario({ nome: plano.nome, duracaoDias: String(plano.duracaoDias), valor: String(plano.valor) })
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function limpar() { atualizarFormulario(VAZIO); atualizarEmEdicao(null); atualizarErro(''); atualizarSucesso('') }

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    const payload = { nome: formulario.nome.trim(), duracaoDias: Number(formulario.duracaoDias), valor: Number(formulario.valor) }
    try {
      if (emEdicao) await atualizarPlano(emEdicao.id, payload)
      else await cadastrarPlano(payload)
      const mensagem = emEdicao ? 'Plano atualizado.' : 'Plano cadastrado.'
      limpar()
      atualizarSucesso(mensagem)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  async function desativar(plano) {
    if (!window.confirm(`Desativar o plano "${plano.nome}"?`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try { await desativarPlano(plano.id); atualizarSucesso('Plano desativado.'); atualizarVersao((atual) => atual + 1) }
    catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Planos" descricao="Cadastre, atualize e desative os planos da academia." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-plano" ref={referenciaFormulario}>
        <h2 id="titulo-form-plano">{emEdicao ? 'Editar plano' : 'Cadastrar plano'}</h2>
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Nome
            <input required maxLength="100" value={formulario.nome} onChange={(e) => atualizarFormulario({ ...formulario, nome: e.target.value })} />
          </label>
          <label className="campo-formulario">Duração (dias)
            <input type="number" required min="1" step="1" value={formulario.duracaoDias}
              onChange={(e) => atualizarFormulario({ ...formulario, duracaoDias: e.target.value })} />
          </label>
          <label className="campo-formulario">Valor (R$)
            <input type="number" required min="0.01" step="0.01" value={formulario.valor}
              onChange={(e) => atualizarFormulario({ ...formulario, valor: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : 'Cadastrar plano'}</button>
            {emEdicao && <button className="botao" type="button" onClick={limpar}>Cancelar edição</button>}
          </div>
        </form>
      </section>
      {carregando ? <p role="status">Carregando planos...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar os planos: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Nome</th><th>Duração</th><th>Valor</th><th>Ações</th></tr></thead>
          <tbody>{planos.map((plano) => <tr key={plano.id} className={emEdicao?.id === plano.id ? 'linha-selecionada' : undefined}>
            <td data-label="ID">{plano.id}</td><td data-label="Nome">{plano.nome}</td>
            <td data-label="Duração">{plano.duracaoDias} dias</td><td data-label="Valor">{moeda.format(plano.valor)}</td>
            <td data-label="Ações" className="acoes-tabela"><button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editar(plano)}>Editar</button>
              <button className="botao botao-excluir" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => desativar(plano)}>Desativar</button></td>
          </tr>)}</tbody>
        </table>
        {!planos.length && <p>Nenhum plano ativo encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
