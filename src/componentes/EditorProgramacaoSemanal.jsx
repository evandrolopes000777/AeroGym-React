import { useEffect, useState } from 'react'
import { buscarProgramacaoSemanal, salvarProgramacaoSemanal } from '../servicos/servicoRequisicoes.js'

const DIAS_SEMANA = [
  { codigo: 'DOMINGO', nome: 'Domingo', inicial: 'D' },
  { codigo: 'SEGUNDA', nome: 'Segunda-feira', inicial: 'S' },
  { codigo: 'TERCA', nome: 'Terça-feira', inicial: 'T' },
  { codigo: 'QUARTA', nome: 'Quarta-feira', inicial: 'Q' },
  { codigo: 'QUINTA', nome: 'Quinta-feira', inicial: 'Q' },
  { codigo: 'SEXTA', nome: 'Sexta-feira', inicial: 'S' },
  { codigo: 'SABADO', nome: 'Sábado', inicial: 'S' },
]

function diasVazios() {
  return DIAS_SEMANA.map(({ codigo, nome }) => ({
    diaSemana: codigo,
    fichaTreinoId: '',
    descricao: `Treino de ${nome}`,
    itens: [],
  }))
}

function prepararDias(programacao) {
  const diasSalvos = new Map((programacao.dias || []).map((dia) => [dia.diaSemana, dia]))
  return DIAS_SEMANA.map(({ codigo, nome }) => {
    const diaSalvo = diasSalvos.get(codigo)
    const treino = diaSalvo?.treino
    return {
      diaSemana: codigo,
      fichaTreinoId: diaSalvo?.fichaTreinoId ? String(diaSalvo.fichaTreinoId) : '',
      descricao: treino?.descricao || `Treino de ${nome}`,
      itens: (treino?.itens || []).map((item) => ({
        exercicioId: String(item.exercicio?.id || ''),
        nome: item.exercicio?.nome || 'Exercício',
        grupoMuscular: item.exercicio?.grupoMuscular || '',
        series: String(item.series ?? ''),
        repeticoes: String(item.repeticoes ?? ''),
        carga: String(item.carga ?? ''),
      })),
    }
  })
}

export default function EditorProgramacaoSemanal({ alunos, exercicios, versao, aoSalvar }) {
  const [alunoId, atualizarAlunoId] = useState('')
  const [alunoCarregadoId, atualizarAlunoCarregadoId] = useState('')
  const [dias, atualizarDias] = useState(diasVazios)
  const [diaSelecionado, atualizarDiaSelecionado] = useState('SEGUNDA')
  const [pesquisaExercicio, atualizarPesquisaExercicio] = useState('')
  const [grupoMuscular, atualizarGrupoMuscular] = useState('')
  const [carregando, atualizarCarregando] = useState(false)
  const [falhaCarregamento, atualizarFalhaCarregamento] = useState(false)
  const [tentativa, atualizarTentativa] = useState(0)
  const [salvando, atualizarSalvando] = useState(false)
  const [erro, atualizarErro] = useState('')
  const [sucesso, atualizarSucesso] = useState('')

  useEffect(() => {
    if (!alunoId) {
      atualizarDias(diasVazios())
      atualizarAlunoCarregadoId('')
      atualizarCarregando(false)
      atualizarFalhaCarregamento(false)
      atualizarErro('')
      atualizarSucesso('')
      atualizarDiaSelecionado('SEGUNDA')
      return undefined
    }

    let cancelado = false
    atualizarCarregando(true)
    atualizarFalhaCarregamento(false)
    atualizarErro('')
    buscarProgramacaoSemanal(alunoId)
      .then((programacao) => {
        if (cancelado) return
        const diasCarregados = prepararDias(programacao)
        atualizarDias(diasCarregados)
        atualizarDiaSelecionado(diasCarregados.find((dia) => dia.itens.length > 0)?.diaSemana || 'SEGUNDA')
        atualizarAlunoCarregadoId(alunoId)
      })
      .catch((falha) => {
        if (cancelado) return
        atualizarErro(falha.message)
        atualizarDias(diasVazios())
        atualizarDiaSelecionado('SEGUNDA')
        atualizarFalhaCarregamento(true)
        atualizarAlunoCarregadoId(alunoId)
      })
      .finally(() => { if (!cancelado) atualizarCarregando(false) })
    return () => { cancelado = true }
  }, [alunoId, tentativa, versao])

  const diaAtual = dias.find((dia) => dia.diaSemana === diaSelecionado) || dias[1]
  const exerciciosDoDia = diaAtual?.itens || []
  const gruposMusculares = [...new Set(exercicios.map((exercicio) => exercicio.grupoMuscular?.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const exerciciosFiltrados = exercicios.filter((exercicio) => exercicio.nome.toLocaleLowerCase().includes(pesquisaExercicio.toLocaleLowerCase())
    && (!grupoMuscular || exercicio.grupoMuscular?.trim() === grupoMuscular))
  const diasComTreino = dias.filter((dia) => dia.itens.length > 0).length

  function atualizarDia(codigo, atualizar) {
    atualizarDias((atuais) => atuais.map((dia) => dia.diaSemana === codigo ? atualizar(dia) : dia))
    atualizarErro('')
    atualizarSucesso('')
  }

  function adicionarExercicio(exercicio) {
    if (exerciciosDoDia.some((item) => item.exercicioId === String(exercicio.id))) return
    atualizarDia(diaSelecionado, (dia) => ({
      ...dia,
      itens: [...dia.itens, {
        exercicioId: String(exercicio.id), nome: exercicio.nome, grupoMuscular: exercicio.grupoMuscular || '',
        series: '3', repeticoes: '12', carga: '0',
      }],
    }))
  }

  function alterarItem(indice, campo, valor) {
    atualizarDia(diaSelecionado, (dia) => ({
      ...dia,
      itens: dia.itens.map((item, posicao) => posicao === indice ? { ...item, [campo]: valor } : item),
    }))
  }

  function removerItem(indice) {
    atualizarDia(diaSelecionado, (dia) => ({
      ...dia,
      itens: dia.itens.filter((_, posicao) => posicao !== indice),
    }))
  }

  async function salvarSemana(evento) {
    evento.preventDefault()
    atualizarErro('')
    atualizarSucesso('')
    const diaInvalido = dias.find((dia) => dia.itens.some((item) => (
      !Number.isInteger(Number(item.series)) || Number(item.series) < 1
      || !Number.isInteger(Number(item.repeticoes)) || Number(item.repeticoes) < 1
      || !Number.isFinite(Number(item.carga)) || Number(item.carga) < 0
    )))
    if (diaInvalido) {
      atualizarDiaSelecionado(diaInvalido.diaSemana)
      atualizarErro('Confira séries, repetições e carga no treino destacado antes de salvar a semana.')
      return
    }

    atualizarSalvando(true)
    try {
      const programacao = await salvarProgramacaoSemanal(alunoId, {
        dias: dias.map((dia) => ({
          diaSemana: dia.diaSemana,
          treino: dia.itens.length ? {
            fichaTreinoId: dia.fichaTreinoId ? Number(dia.fichaTreinoId) : null,
            descricao: dia.descricao.trim() || `Treino de ${DIAS_SEMANA.find((item) => item.codigo === dia.diaSemana).nome}`,
            itens: dia.itens.map((item) => ({
              exercicioId: Number(item.exercicioId),
              nomeExercicio: item.nome,
              grupoMuscularExercicio: item.grupoMuscular,
              series: Number(item.series),
              repeticoes: Number(item.repeticoes),
              carga: Number(item.carga),
            })),
          } : null,
        })),
      })
      const diasAtualizados = prepararDias(programacao)
      atualizarDias(diasAtualizados)
      atualizarSucesso('Semana de treinos salva.')
      aoSalvar?.()
    } catch (falha) { atualizarErro(falha.message) }
    finally { atualizarSalvando(false) }
  }

  return <section className="secao-usuario secao-programacao" aria-labelledby="titulo-programacao-semanal">
    <div className="programacao-cabecalho">
      <div>
        <h2 id="titulo-programacao-semanal">Semana de treinos</h2>
        <p>Escolha um aluno, monte cada dia e percorra a semana pelos círculos.</p>
      </div>
      <span className="resumo-progresso-semana">{diasComTreino} de 7 dias com treino</span>
    </div>
    {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
    {sucesso && <p className="mensagem-sucesso" role="status">{sucesso}</p>}
    <label className="campo-formulario programacao-aluno">Aluno
      <select required value={alunoId} onChange={(evento) => {
        atualizarErro('')
        atualizarSucesso('')
        atualizarAlunoId(evento.target.value)
      }}>
        <option value="">Selecione um aluno</option>
        {alunos.map((aluno) => <option key={aluno.id} value={aluno.id}>{aluno.nome} · ID {aluno.id}</option>)}
      </select>
    </label>
    {alunoId && (carregando || alunoCarregadoId !== alunoId) ? <p>Carregando semana...</p> : alunoId && falhaCarregamento ? <div className="erro-carregamento-programacao">
      <p>Não foi possível carregar esta programação. Tente novamente antes de editar.</p>
      <button className="botao" type="button" onClick={() => atualizarTentativa((atual) => atual + 1)}>Tentar novamente</button>
    </div> : alunoId ? <form onSubmit={salvarSemana}>
      <div className="barra-dias-semana" role="group" aria-label="Selecionar dia do treino">
        {DIAS_SEMANA.map(({ codigo, nome, inicial }) => {
          const dia = dias.find((item) => item.diaSemana === codigo)
          const temTreino = Boolean(dia?.itens.length)
          const selecionado = diaSelecionado === codigo
          return <button className={temTreino ? 'botao-dia-semana com-treino' : 'botao-dia-semana'}
            type="button" key={codigo} title={`Treino de ${nome}`} aria-label={`Treino de ${nome}${temTreino ? ', configurado' : ', vazio'}`}
            aria-pressed={selecionado} onClick={() => { atualizarDiaSelecionado(codigo); atualizarErro('') }}>
            {inicial}
          </button>
        })}
      </div>
      <div className="legenda-dias-semana" aria-label="Legenda dos dias">
        <span><i className="legenda-circulo com-treino" />Dia com exercícios</span>
        <span><i className="legenda-circulo" />Dia vazio ou descanso</span>
      </div>
      <section className="editor-dia-semana" aria-labelledby="titulo-dia-selecionado">
        <div className="cabecalho-dia-semana">
          <div>
            <h3 id="titulo-dia-selecionado">Treino de {DIAS_SEMANA.find((dia) => dia.codigo === diaSelecionado)?.nome}</h3>
            <p>{exerciciosDoDia.length ? `${exerciciosDoDia.length} ${exerciciosDoDia.length === 1 ? 'exercício' : 'exercícios'} neste dia` : 'Nenhum exercício adicionado · dia de descanso'}</p>
          </div>
          <span className={exerciciosDoDia.length ? 'status-dia-semana com-treino' : 'status-dia-semana'}>
            {exerciciosDoDia.length ? 'Treino configurado' : 'Dia vazio'}
          </span>
        </div>
        <label className="campo-formulario descricao-dia-semana">Nome do treino
          <input maxLength="200" value={diaAtual?.descricao || ''}
            onChange={(evento) => atualizarDia(diaSelecionado, (dia) => ({ ...dia, descricao: evento.target.value }))} />
        </label>
        <div className="seletor-exercicios seletor-exercicios-semana">
          <h3>Adicionar exercícios</h3>
          <div className="filtros-semana">
            <label className="campo-formulario">Pesquisar exercício
              <input value={pesquisaExercicio} onChange={(evento) => atualizarPesquisaExercicio(evento.target.value)} placeholder="Digite o nome do exercício" />
            </label>
            <label className="campo-formulario">Grupo muscular
              <select value={grupoMuscular} onChange={(evento) => atualizarGrupoMuscular(evento.target.value)}>
                <option value="">Todos os grupos</option>
                {gruposMusculares.map((grupo) => <option key={grupo} value={grupo}>{grupo}</option>)}
              </select>
            </label>
          </div>
          <div className="lista-exercicios">{exerciciosFiltrados.map((exercicio) => {
            const jaAdicionado = exerciciosDoDia.some((item) => item.exercicioId === String(exercicio.id))
            return <div className="linha-exercicio" key={exercicio.id}>
              <span><strong>{exercicio.nome}</strong><small>{exercicio.grupoMuscular || 'Grupo não informado'}</small></span>
              <button className="botao" type="button" disabled={jaAdicionado} onClick={() => adicionarExercicio(exercicio)}>
                {jaAdicionado ? 'Adicionado' : 'Adicionar'}
              </button>
            </div>
          })}{!exerciciosFiltrados.length && <p>Nenhum exercício encontrado.</p>}</div>
        </div>
        <div className="itens-treino itens-treino-semana">
          <h3>Exercícios de {DIAS_SEMANA.find((dia) => dia.codigo === diaSelecionado)?.nome}</h3>
          {exerciciosDoDia.map((item, indice) => <div className="item-treino" key={`${item.exercicioId}-${indice}`}>
            <div className="identificacao-exercicio-treino">
              <strong>{item.nome}</strong>
              <span className="grupo-muscular-exercicio">Grupo muscular: {item.grupoMuscular || exercicios.find((exercicio) => String(exercicio.id) === item.exercicioId)?.grupoMuscular || 'não informado'}</span>
            </div>
            <label>Séries<input aria-label={`Séries de ${item.nome}`} type="number" required min="1" step="1" value={item.series}
              onChange={(evento) => alterarItem(indice, 'series', evento.target.value)} /></label>
            <label>Repetições<input aria-label={`Repetições de ${item.nome}`} type="number" required min="1" step="1" value={item.repeticoes}
              onChange={(evento) => alterarItem(indice, 'repeticoes', evento.target.value)} /></label>
            <label>Carga (kg)<input aria-label={`Carga de ${item.nome}`} type="number" required min="0" step="0.1" value={item.carga}
              onChange={(evento) => alterarItem(indice, 'carga', evento.target.value)} /></label>
            <button className="botao botao-excluir" type="button" onClick={() => removerItem(indice)}>Remover</button>
          </div>)}
          {!exerciciosDoDia.length && <p>Adicione exercícios para montar este dia ou deixe-o como descanso.</p>}
        </div>
      </section>
      <div className="acoes-formulario acoes-programacao">
        <button className="botao botao-primario" type="submit" disabled={salvando}>
          {salvando ? 'Salvando semana...' : 'Salvar semana de treinos'}
        </button>
      </div>
    </form> : <p className="texto-ajuda-programacao">Selecione um aluno para montar ou atualizar a programação semanal.</p>}
  </section>
}
