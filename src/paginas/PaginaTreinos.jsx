import { useEffect, useRef, useState } from 'react'
import CabecalhoGestao from '../componentes/CabecalhoGestao.jsx'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import EditorProgramacaoSemanal from '../componentes/EditorProgramacaoSemanal.jsx'
import { formatarDataLocal, obterDataHoje } from '../servicos/formatadores.js'
import {
  atualizarFichaTreino, buscarFichaTreino, buscarProgramacaoSemanal, cadastrarFichaTreino, desativarFichaTreino,
  listarExercicios, listarFichasTreino, listarPessoas,
} from '../servicos/servicoRequisicoes.js'

const VAZIO = { descricao: '', alunoId: '' }

export default function PaginaTreinos() {
  const [fichas, atualizarFichas] = useState([])
  const [alunos, atualizarAlunos] = useState([])
  const [exercicios, atualizarExercicios] = useState([])
  const [pesquisa, atualizarPesquisa] = useState('')
  const [pesquisaExercicio, atualizarPesquisaExercicio] = useState('')
  const [grupoMuscularExercicio, atualizarGrupoMuscularExercicio] = useState('')
  const [formulario, atualizarFormulario] = useState(VAZIO)
  const [itens, atualizarItens] = useState([])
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
    Promise.all([listarFichasTreino(), listarPessoas(), listarExercicios()])
      .then(([listaFichas, pessoas, catalogo]) => {
        if (cancelado) return
        atualizarFichas(listaFichas)
        atualizarAlunos(pessoas.filter((pessoa) => pessoa.ativo !== false && pessoa.tipoPessoa === 'ALUNO'))
        atualizarExercicios(catalogo.filter((exercicio) => exercicio.ativo !== false))
      })
      .catch((falha) => { if (!cancelado) atualizarErroCarregamento(falha.message) })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  function limpar() {
    atualizarFormulario(VAZIO)
    atualizarItens([])
    atualizarEmEdicao(null)
    atualizarPesquisaExercicio('')
    atualizarErro('')
    atualizarSucesso('')
  }

  async function editar(item) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      const ficha = await buscarFichaTreino(item.id)
      atualizarEmEdicao(ficha)
      atualizarFormulario({ descricao: ficha.descricao || '', alunoId: String(ficha.aluno?.id || '') })
      atualizarItens((ficha.itens || []).map((exercicio) => ({
        exercicioId: String(exercicio.exercicio?.id || ''), nome: exercicio.exercicio?.nome || '',
        grupoMuscular: exercicio.exercicio?.grupoMuscular || '',
        series: String(exercicio.series ?? ''), repeticoes: String(exercicio.repeticoes ?? ''), carga: String(exercicio.carga ?? ''),
      })))
      requestAnimationFrame(() => referenciaFormulario.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  function adicionarExercicio(exercicio) {
    atualizarItens((atuais) => [...atuais, {
      exercicioId: String(exercicio.id), nome: exercicio.nome, grupoMuscular: exercicio.grupoMuscular || '',
      series: '3', repeticoes: '12', carga: '0',
    }])
  }

  function alterarItem(indice, campo, valor) {
    atualizarItens((atuais) => atuais.map((item, posicao) => posicao === indice ? { ...item, [campo]: valor } : item))
  }

  async function salvar(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    atualizarSalvando(true)
    const dadosItens = itens.map((item) => ({
      exercicioId: Number(item.exercicioId), series: Number(item.series),
      nomeExercicio: item.nome, grupoMuscularExercicio: item.grupoMuscular,
      repeticoes: Number(item.repeticoes), carga: Number(item.carga),
    }))
    const payload = emEdicao
      ? { descricao: formulario.descricao.trim(), itens: dadosItens }
      : { descricao: formulario.descricao.trim(), dataCriacao: obterDataHoje(), alunoId: Number(formulario.alunoId), itens: dadosItens }
    try {
      if (emEdicao) await atualizarFichaTreino(emEdicao.id, payload)
      else await cadastrarFichaTreino(payload)
      const mensagem = emEdicao ? 'Treino atualizado.' : 'Treino cadastrado.'
      limpar()
      atualizarSucesso(mensagem)
      atualizarVersao((atual) => atual + 1)
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  async function desativar(ficha) {
    atualizarErro('')
    atualizarSucesso('')
    atualizarAcaoEmAndamento(true)
    try {
      if (ficha.aluno?.id) {
        const programacao = await buscarProgramacaoSemanal(ficha.aluno.id)
        const fazParteDaSemana = programacao.dias?.some((dia) => String(dia.fichaTreinoId) === String(ficha.id))
        if (fazParteDaSemana) {
          atualizarErro('Esta ficha está na semana do aluno. Remova os exercícios do dia ou troque a ficha na programação antes de desativá-la.')
          return
        }
      }
      if (!window.confirm(`Desativar o treino "${ficha.descricao}"?`)) return
      await desativarFichaTreino(ficha.id)
      atualizarSucesso('Treino desativado.')
      atualizarVersao((atual) => atual + 1)
    }
    catch (falha) { atualizarErro(falha.message) }
    finally { atualizarAcaoEmAndamento(false) }
  }

  const filtradas = fichas.filter((ficha) => `${ficha.descricao} ${ficha.aluno?.nome || ''}`.toLocaleLowerCase().includes(pesquisa.toLocaleLowerCase()))
  const gruposMusculares = [...new Set(exercicios.map((exercicio) => exercicio.grupoMuscular?.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const exerciciosFiltrados = exercicios.filter((exercicio) => exercicio.nome.toLocaleLowerCase().includes(pesquisaExercicio.toLocaleLowerCase())
    && (!grupoMuscularExercicio || exercicio.grupoMuscular?.trim() === grupoMuscularExercicio))

  return <ContainerVidro tipo="pagina-admin pagina-gestao">
    <main>
      <CabecalhoGestao titulo="Treinos" descricao="Monte fichas de exercícios e organize a semana de cada aluno." />
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
      <EditorProgramacaoSemanal alunos={alunos} exercicios={exercicios} versao={versao}
        aoSalvar={() => atualizarVersao((atual) => atual + 1)} />
      <details className="detalhes-fichas">
        <summary>Fichas cadastradas e edição avulsa</summary>
        <div className="conteudo-detalhes-fichas">
      <section className="secao-usuario" aria-labelledby="titulo-form-treino" ref={referenciaFormulario}>
        <h2 id="titulo-form-treino">{emEdicao ? 'Editar treino' : 'Cadastrar treino'}</h2>
        {emEdicao && <p className="aviso-contrato">A API não permite alterar o aluno de uma ficha existente; a associação atual foi mantida.</p>}
        <form className="formulario-usuario" onSubmit={salvar}>
          <label className="campo-formulario">Aluno
            <select required disabled={Boolean(emEdicao)} value={formulario.alunoId} onChange={(e) => atualizarFormulario({ ...formulario, alunoId: e.target.value })}>
              <option value="">Selecione um aluno</option>
              {alunos.map((aluno) => <option key={aluno.id} value={aluno.id}>{aluno.nome} · ID {aluno.id}</option>)}
            </select>
          </label>
          <label className="campo-formulario">Descrição
            <input required maxLength="200" value={formulario.descricao} onChange={(e) => atualizarFormulario({ ...formulario, descricao: e.target.value })} />
          </label>
          <div className="seletor-exercicios">
            <h3>Exercícios disponíveis</h3>
            <label className="campo-formulario">Pesquisar exercício
              <input value={pesquisaExercicio} onChange={(e) => atualizarPesquisaExercicio(e.target.value)} />
            </label>
            <label className="campo-formulario">Grupo muscular
              <select value={grupoMuscularExercicio} onChange={(e) => atualizarGrupoMuscularExercicio(e.target.value)}>
                <option value="">Todos os grupos</option>
                {gruposMusculares.map((grupo) => <option key={grupo} value={grupo}>{grupo}</option>)}
              </select>
            </label>
            <div className="lista-exercicios">{exerciciosFiltrados.map((exercicio) => <div className="linha-exercicio" key={exercicio.id}>
              <span><small>ID {exercicio.id}</small>{exercicio.nome}<small>{exercicio.grupoMuscular || 'Grupo não informado'}</small></span>
              <button className="botao" type="button" onClick={() => adicionarExercicio(exercicio)}>Adicionar</button>
            </div>)}{!exerciciosFiltrados.length && <p>Nenhum exercício encontrado.</p>}</div>
          </div>
          <div className="itens-treino">
            <h3>Exercícios da ficha</h3>
            {itens.map((item, indice) => <div className="item-treino" key={`${item.exercicioId}-${indice}`}>
              <strong>{item.nome}<small>ID {item.exercicioId}</small></strong>
              <label>Séries<input aria-label={`Séries de ${item.nome}`} type="number" required min="1" step="1" value={item.series} onChange={(e) => alterarItem(indice, 'series', e.target.value)} /></label>
              <label>Repetições<input aria-label={`Repetições de ${item.nome}`} type="number" required min="1" step="1" value={item.repeticoes} onChange={(e) => alterarItem(indice, 'repeticoes', e.target.value)} /></label>
              <label>Carga (kg)<input aria-label={`Carga de ${item.nome}`} type="number" required min="0" step="0.1" value={item.carga} onChange={(e) => alterarItem(indice, 'carga', e.target.value)} /></label>
              <button className="botao botao-excluir" type="button" onClick={() => atualizarItens((atuais) => atuais.filter((_, pos) => pos !== indice))}>Remover</button>
            </div>)}
            {!itens.length && <p>Adicione exercícios para montar a ficha.</p>}
          </div>
          <div className="acoes-formulario">
            <button className="botao botao-primario" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : emEdicao ? 'Salvar alterações' : 'Cadastrar treino'}</button>
            {emEdicao && <button className="botao" type="button" onClick={limpar}>Cancelar edição</button>}
          </div>
        </form>
      </section>
      <div className="barra-filtros"><label className="campo-formulario">Pesquisar por descrição ou aluno
        <input value={pesquisa} onChange={(e) => atualizarPesquisa(e.target.value)} />
      </label></div>
      {carregando ? <p role="status">Carregando fichas...</p> : erroCarregamento
        ? <p className="mensagem-erro" role="alert">Não foi possível carregar as fichas: {erroCarregamento}</p> : <div className="rolagem-tabela">
        <table className="tabela-dados"><thead><tr><th>ID</th><th>Descrição</th><th>Aluno</th><th>Data</th><th>Ações</th></tr></thead>
          <tbody>{filtradas.map((ficha) => <tr key={ficha.id} className={emEdicao?.id === ficha.id ? 'linha-selecionada' : undefined}>
            <td data-label="ID">{ficha.id}</td><td data-label="Descrição">{ficha.descricao}</td><td data-label="Aluno">{ficha.aluno?.nome || 'Sem vínculo'}</td>
            <td data-label="Data">{formatarDataLocal(ficha.dataCriacao)}</td><td data-label="Ações" className="acoes-tabela">
              <button className="botao botao-editar" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => editar(ficha)}>Editar</button>
              <button className="botao botao-excluir" type="button" disabled={carregando || salvando || acaoEmAndamento} onClick={() => desativar(ficha)}>Desativar</button>
            </td>
          </tr>)}</tbody>
        </table>
        {!filtradas.length && <p>Nenhum treino encontrado.</p>}
      </div>}
        </div>
      </details>
    </main>
  </ContainerVidro>
}
