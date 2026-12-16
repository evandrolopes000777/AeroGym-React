import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { atualizarExercicio, cadastrarExercicio, excluirExercicio, listarExercicios } from '../servicos/servicoRequisicoes.js'

const VAZIO = { nome: '', grupoMuscular: '' }

export default function PaginaExercicios() {
  const [exercicios, atualizarExercicios] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [grupoMuscular, atualizarGrupoMuscular] = useState('')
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
    listarExercicios().then((dados) => { if (!cancelado) atualizarExercicios(dados) })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function editar(exercicio) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarEmEdicao(exercicio)
    atualizarFormulario({ nome: exercicio.nome, grupoMuscular: exercicio.grupoMuscular || '' })
    requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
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

  async function apagar(exercicio) {
    if (!window.confirm(`Apagar o exercício "${exercicio.nome}" do catálogo? Ele continuará aparecendo nos treinos já cadastrados.`)) return
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try { await excluirExercicio(exercicio.id); atualizarSucesso('Exercício apagado do catálogo. Os treinos existentes foram preservados.'); atualizarVersao((atual) => atual + 1) }
    catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  const gruposMusculares = [...new Set(exercicios.map((exercicio) => exercicio.grupoMuscular?.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const filtrados = exercicios.filter((exercicio) => exercicio.nome.toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase())
    && (!grupoMuscular || exercicio.grupoMuscular?.trim() === grupoMuscular))

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main className="pagina-exercicios">
      <CabecalhoGestao titulo="Exercícios" descricao="Organize o catálogo e encontre exercícios pelo grupo muscular."
        acao={<Link className="botao botao-primario" to="/paineladm/treinos">Montar semana de treino</Link>} />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <section className="secao-usuario" aria-labelledby="titulo-form-exercicio" ref={referenciaFormulario}>
        <h2 id="titulo-form-exercicio">{emEdicao ? 'Editar exercício' : 'Cadastrar exercício'}</h2>
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Nome
            <input required maxLength="100" value={formulario.nome} onChange={(e) => atualizarFormulario({ ...formulario, nome: e.target.value })} />
          </label>
          <label className="campo-formulario">Grupo muscular
              <input maxLength={50} value={formulario.grupoMuscular} onChange={(e) => atualizarFormulario({ ...formulario, grupoMuscular: e.target.value })} />
          </label>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : 'Cadastrar exercício'}</button>
            {emEdicao && <button className="botao" type="button" onClick={limpar}>Cancelar edição</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros filtros-duplos filtros-exercicios"><label className="campo-formulario">Pesquisar exercício
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} placeholder="Nome do exercício" />
      </label><label className="campo-formulario">Grupo muscular
        <select value={grupoMuscular} onChange={(e) => atualizarGrupoMuscular(e.target.value)}>
          <option value="">Todos os grupos</option>
          {gruposMusculares.map((grupo) => <option key={grupo} value={grupo}>{grupo}</option>)}
        </select>
      </label></div>
      {!carregando && !erroCarregamento && <p className="contador-resultados">{filtrados.length} {filtrados.length === 1 ? 'exercício encontrado' : 'exercícios encontrados'}</p>}
      {carregando ? <p role="status">Carregando exercícios...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar os exercícios: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Nome</th><th>Grupo muscular</th><th>Ações</th></tr></thead>
          <tbody>{filtrados.map((exercicio) => <tr key={exercicio.id} className={emEdicao?.id === exercicio.id ? 'linha-selecionada' : undefined}>
            <td data-label="ID">{exercicio.id}</td><td data-label="Nome">{exercicio.nome}</td>
            <td data-label="Grupo muscular">{exercicio.grupoMuscular || '—'}</td><td data-label="Ações" className="acoes-tabela">
              <button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editar(exercicio)}>Editar</button>
              <button className="botao botao-excluir" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => apagar(exercicio)}>Apagar</button>
            </td>
          </tr>)}</tbody>
        </table>
        {!filtrados.length && <p>Nenhum exercício encontrado.</p>}
      </div>}
    </main>
  </ContainerVidro>
}
