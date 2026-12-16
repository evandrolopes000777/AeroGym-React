import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Cabecalho from './componentes/Cabecalho.jsx'
import MenuLateral from './componentes/MenuLateral.jsx'
import Rodape from './componentes/Rodape.jsx'
import PaginaInicial from './paginas/PaginaInicial.jsx'
import PaginaAutenticacao from './paginas/PaginaAutenticacao.jsx'
import PaginaRecuperacaoSenha from './paginas/PaginaRecuperacaoSenha.jsx'
import PaginaAdmin from './paginas/PaginaAdmin.jsx'
import PaginaAluno from './paginas/PaginaAluno.jsx'
import PaginaAlunos from './paginas/PaginaAlunos.jsx'
import PaginaAdministradores from './paginas/PaginaAdministradores.jsx'
import PaginaPlanos from './paginas/PaginaPlanos.jsx'
import PaginaExercicios from './paginas/PaginaExercicios.jsx'
import PaginaMatriculas from './paginas/PaginaMatriculas.jsx'
import PaginaTreinos from './paginas/PaginaTreinos.jsx'
import PaginaPagamentos from './paginas/PaginaPagamentos.jsx'
import PaginaControleAcesso from './paginas/PaginaControleAcesso.jsx'
import { EVENTO_SESSAO_INVALIDA } from './servicos/servicoRequisicoes.js'
import { lerUsuarioDaSessao } from './servicos/sessao.js'
import './global.css'

function PainelProtegido({ perfil, children }) {
  const usuario = lerUsuarioDaSessao()
  const token = sessionStorage.getItem('aerogym.token')
  return usuario?.perfil === perfil && token
    ? children
    : <Navigate to="/formulario" replace />
}

export default function Aplicacao() {
  const { pathname: caminhoAtual } = useLocation()
  const navegar = useNavigate()
  const estaNaPaginaAutenticacao = caminhoAtual === '/formulario' || caminhoAtual === '/recuperar-senha'
  const estaEmPainel = caminhoAtual.startsWith('/painel')
  const usuario = lerUsuarioDaSessao()
  const autenticado = ['ADMIN', 'ALUNO'].includes(usuario?.perfil)
    && Boolean(sessionStorage.getItem('aerogym.token'))
  const caminhoPainel = usuario?.perfil === 'ALUNO' ? '/painelaluno' : '/paineladm'
  const linksCabecalho = estaEmPainel ? [] : [{ texto: 'Acessar', caminho: '/formulario' }]

  useEffect(() => {
    const lidarComSessaoInvalida = () => {
      navegar('/formulario', { replace: true, state: { sessaoInvalida: true } })
    }
    window.addEventListener(EVENTO_SESSAO_INVALIDA, lidarComSessaoInvalida)
    return () => window.removeEventListener(EVENTO_SESSAO_INVALIDA, lidarComSessaoInvalida)
  }, [navegar])

  useLayoutEffect(() => {
    document.body.classList.toggle('tela-autenticada', estaEmPainel)
    return () => document.body.classList.remove('tela-autenticada')
  }, [estaEmPainel])

  const rotas = <Routes>
    <Route path="/" element={autenticado ? <Navigate to={caminhoPainel} replace /> : <PaginaInicial />} />
    <Route path="/formulario" element={autenticado ? <Navigate to={caminhoPainel} replace /> : <PaginaAutenticacao />} />
    <Route path="/recuperar-senha" element={<PaginaRecuperacaoSenha />} />
    <Route path="/paineladm" element={<PainelProtegido perfil="ADMIN"><PaginaAdmin /></PainelProtegido>} />
    <Route path="/paineladm/alunos" element={<PainelProtegido perfil="ADMIN"><PaginaAlunos /></PainelProtegido>} />
    <Route path="/paineladm/administradores" element={<PainelProtegido perfil="ADMIN"><PaginaAdministradores /></PainelProtegido>} />
    <Route path="/paineladm/planos" element={<PainelProtegido perfil="ADMIN"><PaginaPlanos /></PainelProtegido>} />
    <Route path="/paineladm/exercicios" element={<PainelProtegido perfil="ADMIN"><PaginaExercicios /></PainelProtegido>} />
    <Route path="/paineladm/matriculas" element={<PainelProtegido perfil="ADMIN"><PaginaMatriculas /></PainelProtegido>} />
    <Route path="/paineladm/treinos" element={<PainelProtegido perfil="ADMIN"><PaginaTreinos /></PainelProtegido>} />
    <Route path="/paineladm/pagamentos" element={<PainelProtegido perfil="ADMIN"><PaginaPagamentos /></PainelProtegido>} />
    <Route path="/paineladm/acesso" element={<PainelProtegido perfil="ADMIN"><PaginaControleAcesso /></PainelProtegido>} />
    <Route path="/painelaluno" element={<PainelProtegido perfil="ALUNO"><PaginaAluno /></PainelProtegido>} />
    <Route path="*" element={autenticado ? <Navigate to={caminhoPainel} replace /> : <PaginaInicial />} />
  </Routes>

  return <>
    {estaEmPainel && <div className="superficie-navegacao" aria-hidden="true" />}
    {!estaNaPaginaAutenticacao && <Cabecalho linksNavegacao={linksCabecalho}
      caminhoMarca={estaEmPainel ? caminhoPainel : '/'} painelVazio={estaEmPainel} />}
    {estaEmPainel
      ? <div className="layout-autenticado">
        <MenuLateral perfil={caminhoPainel === '/painelaluno' ? 'ALUNO' : 'ADMIN'} />
        <div className="conteudo-autenticado">{rotas}</div>
      </div>
      : rotas}
    {!estaEmPainel && <Rodape />}
  </>
}
