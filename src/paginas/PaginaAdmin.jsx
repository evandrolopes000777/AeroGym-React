import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ContainerVidro from '../componentes/ContainerVidro.jsx'
import { listarExercicios, listarMatriculas, listarPagamentos, listarPessoas, listarPlanos, listarFichasTreino } from '../servicos/servicoRequisicoes.js'

export default function PaginaAdmin() {
  const [resumos, atualizarResumos] = useState(null)
  const [erro, atualizarErro] = useState('')

  useEffect(() => {
    let cancelado = false
    Promise.all([listarPessoas(), listarPlanos(), listarExercicios(), listarMatriculas(), listarPagamentos(), listarFichasTreino()])
      .then(([pessoas, planos, exercicios, matriculas, pagamentos, treinos]) => {
        if (cancelado) return
        atualizarResumos([
          { titulo: 'Alunos ativos', valor: pessoas.filter((pessoa) => pessoa.ativo !== false && pessoa.tipoPessoa === 'ALUNO'
            && pessoa.nome?.trim().toLocaleLowerCase() !== 'administrador padrão').length, caminho: '/paineladm/alunos' },
          { titulo: 'Planos disponíveis', valor: planos.length, caminho: '/paineladm/planos' },
          { titulo: 'Exercícios no catálogo', valor: exercicios.length, caminho: '/paineladm/exercicios' },
          { titulo: 'Matrículas ativas', valor: matriculas.length, caminho: '/paineladm/matriculas' },
          { titulo: 'Pagamentos confirmados', valor: pagamentos.length, caminho: '/paineladm/pagamentos' },
          { titulo: 'Fichas de treino', valor: treinos.length, caminho: '/paineladm/treinos' },
        ])
      })
      .catch((falha) => { if (!cancelado) atualizarErro(falha.message) })
    return () => { cancelado = true }
  }, [])

  return <ContainerVidro tipo="pagina-admin pagina-modulos">
    <main>
      <div className="cabecalho-painel">
        <div><h1>Painel administrativo</h1><p>Acompanhe a academia e acesse rapidamente as áreas de gestão.</p></div>
      </div>
      <section className="grade-resumos-admin" aria-label="Resumo da academia">
        {resumos ? resumos.map((resumo) => <Link className="cartao-resumo-admin" to={resumo.caminho} key={resumo.titulo}>
          <span>{resumo.titulo}</span><strong>{resumo.valor}</strong>
        </Link>) : erro ? <p className="mensagem-erro" role="alert">Não foi possível carregar o resumo: {erro}</p>
          : <p role="status">Carregando resumo da academia...</p>}
      </section>
      <section aria-labelledby="titulo-atalhos-admin">
        <h2 id="titulo-atalhos-admin">Acesso rápido</h2>
        <div className="atalhos-admin">
          <Link className="botao botao-primario" to="/paineladm/alunos">Cadastrar aluno</Link>
          <Link className="botao" to="/paineladm/matriculas">Nova matrícula</Link>
          <Link className="botao" to="/paineladm/pagamentos">Registrar pagamento</Link>
          <Link className="botao" to="/paineladm/treinos">Montar semana de treino</Link>
        </div>
      </section>
    </main>
  </ContainerVidro>
}
