import { useEffect, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { atualizarExercicio, cadastrarExercicio, desativarExercicio, listarExercicios } from '../servicos/servicoRequisicoes.js'

const VAZIO = { nome: '', grupoMuscular: '' }

export default function PaginaExercicios() {
  const [exercicios, atualizarExercicios] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [formulario, atualizarFormulario] = useState(VAZIO)
  const [emEdicao, atualizarEmEdicao] = useState(null)
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')
  const [carregando, atualizarCarregando] = useState(true)
  const [salvando, atualizarSalvando] = useState(false)
  const [versao, atualizarVersao] = useState(0)

  useEffect(() => {
    let cancelado = false
    listarExercicios().then((dados) => { if (!cancelado) atualizarExercicios(dados) })
      .catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function editar(exercicio) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(exercicio)
    atualizarFormulario({ nome: exercicio.nome, grupoMuscular: exercicio.grupoMuscular || '' })
  }

  function limpar() { atualizarFormulario(VAZIO); atualizarEmEdicao(null); atualizarErro(''); atualizarSucesso('') }

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    const payload = { nome: formulario.nome.trim(), grupoMuscular: formulario.grupoMuscular.trim() }
    try {
      if (emEdicao) await atualizarExercicio(emEdicao.id, payload)
      else await cadastrarExercicio(payload)
      const mensagem = emEdicao ? 'Exercício atualizado.' : 'Exercício cadastrado.'
      limpar()
      atualizarSucesso(mensagem)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  async function desativar(exercicio) {
    if (!window.confirm(`Desativar o exercício "${exercicio.nome}"?`)) return
    atualizarErro('')
    try { await desativarExercicio(exercicio.id); atualizarSucesso('Exercício desativado.'); atualizarVersao((atual) => atual + 1) }
    catch (falha) { atualizarErro(falha.message) }
  }

  const filtrados = exercicios.filter((exercicio) => exercicio.nome.toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Exercícios" descricao="Mantenha o catálogo usado na montagem das fichas." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-exercicio">
        <h2 id="titulo-form-exercicio">{emEdicao ? 'Editar exercício' : 'Cadastrar exercício'}</h2>
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Nome
            <input required maxLength="100" value={formulario.nome} onChange={(e) => atualizarFormulario({ ...formulario, nome: e.target.value })} />
          </label>
          <label className="campo-formulario">Grupo muscular
            <input maxLength="100" value={formulario.grupoMuscular} onChange={(e) => atualizarFormulario({ ...formulario, grupoMuscular: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : 'Cadastrar exercício'}</button>
            {emEdicao && <button className="botao" type="button" onClick={limpar}>Cancelar edição</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar exercício pelo nome
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome do exercício" />
      </label></div>
      {carregando ? <p>Carregando exercícios...</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Nome</th><th>Grupo muscular</th><th>Ações</th></tr></thead>
          <tbody>{filtrados.map((exercicio) => <tr key={exercicio.id}>
            <td data-label="ID">{exercicio.id}</td><td data-label="Nome">{exercicio.nome}</td>
            <td data-label="Grupo muscular">{exercicio.grupoMuscular || '—'}</td><td data-label="Ações" className="acoes-tabela">
              <button className="botao botao-editar" type="button" onClick={() => editar(exercicio)}>Editar</button>
              <button className="botao botao-excluir" type="button" onClick={() => desativar(exercicio)}>Desativar</button>
            </td>
          </tr>)}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum exercício encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
