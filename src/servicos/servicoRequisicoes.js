const API_BASE = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
export const EVENTO_SESSAO_INVALIDA = 'aerogym:sessao-invalida'

async function requisitar(caminho, opcoes = {}) {
  if (!API_BASE) {
    throw new Error('A API não está configurada. Defina VITE_API_URL com o endereço público do backend.');
  }
  const token = sessionStorage.getItem('aerogym.token')
  const headers = { 'Content-Type': 'application/json', ...opcoes.headers }
  if (token) headers.Authorization = 'Bearer ' + token

  let resposta
  try {
    resposta = await fetch(API_BASE + caminho, { ...opcoes, headers })
  } catch {
    throw new Error('Não foi possível conectar à API. Confira se o backend está ativo.')
  }

  const texto = await resposta.text()
  let dados = null
  if (texto) {
    try { dados = JSON.parse(texto) }
    catch { dados = { mensagem: texto } }
  }
  if (!resposta.ok) {
    const sessaoInvalidada = resposta.status === 401 && token
      && !['/usuarios/login', '/usuarios/sessao'].includes(caminho)
    if (sessaoInvalidada) {
      const haviaToken = Boolean(sessionStorage.getItem('aerogym.token'))
      sessionStorage.removeItem('aerogym.usuario')
      sessionStorage.removeItem('aerogym.token')
      if (haviaToken) window.dispatchEvent(new Event(EVENTO_SESSAO_INVALIDA))
      throw new Error('Sua sessão não está mais ativa. Faça login novamente.')
    }
    throw new Error(dados?.mensagem || dados?.detail || 'Não foi possível processar a solicitação.')
  }
  return dados
}

function enviarJson(caminho, method, dados) {
  return requisitar(caminho, { method, body: JSON.stringify(dados) })
}

export function autenticar(login, senha) {
  return enviarJson('/usuarios/login', 'POST', { login, senha })
}

export function listarUsuarios() { return requisitar('/usuarios') }
export function buscarUsuario(id) { return requisitar('/usuarios/' + id) }
export function cadastrarUsuario(usuario) { return enviarJson('/usuarios', 'POST', usuario) }
export function cadastrarAluno(aluno) { return enviarJson('/usuarios/alunos', 'POST', aluno) }
export function atualizarUsuario(id, usuario) { return enviarJson('/usuarios/' + id, 'PUT', usuario) }
export function desativarUsuario(id) { return requisitar('/usuarios/' + id, { method: 'DELETE' }) }
export function desativarAluno(id) { return requisitar('/usuarios/' + id + '/aluno', { method: 'DELETE' }) }
export function encerrarSessao() { return requisitar('/usuarios/sessao', { method: 'DELETE' }) }

export function listarPessoas(nome = '') {
  const filtro = nome.trim() ? '?nome=' + encodeURIComponent(nome.trim()) : ''
  return requisitar('/pessoas' + filtro)
}
export function buscarPessoa(id) { return requisitar('/pessoas/' + id) }
export function cadastrarPessoa(pessoa) { return enviarJson('/pessoas', 'POST', pessoa) }
export function atualizarPessoa(id, pessoa) { return enviarJson('/pessoas/' + id, 'PUT', pessoa) }
export function desativarPessoa(id) { return requisitar('/pessoas/' + id, { method: 'DELETE' }) }

export function listarPlanos() { return requisitar('/planos') }
export function buscarPlano(id) { return requisitar('/planos/' + id) }
export function cadastrarPlano(plano) { return enviarJson('/planos', 'POST', plano) }
export function atualizarPlano(id, plano) { return enviarJson('/planos/' + id, 'PUT', plano) }
export function desativarPlano(id) { return requisitar('/planos/' + id, { method: 'DELETE' }) }

export function listarExercicios() { return requisitar('/exercicios') }
export function buscarExercicio(id) { return requisitar('/exercicios/' + id) }
export function cadastrarExercicio(exercicio) { return enviarJson('/exercicios', 'POST', exercicio) }
export function atualizarExercicio(id, exercicio) { return enviarJson('/exercicios/' + id, 'PUT', exercicio) }
export function desativarExercicio(id) { return requisitar('/exercicios/' + id, { method: 'DELETE' }) }

export function listarMatriculas() { return requisitar('/planos-alunos') }
export function listarMatriculasDoAluno(alunoId) { return requisitar('/planos-alunos/aluno/' + alunoId) }
export function buscarMatricula(id) { return requisitar('/planos-alunos/' + id) }
export function cadastrarMatricula(matricula) { return enviarJson('/planos-alunos', 'POST', matricula) }
export function atualizarMatricula(id, matricula) { return enviarJson('/planos-alunos/' + id, 'PUT', matricula) }
export function cancelarMatricula(id) { return requisitar('/planos-alunos/' + id, { method: 'DELETE' }) }

export function listarPagamentos(incluirInativos = false) {
  return requisitar('/pagamentos' + (incluirInativos ? '?incluirInativos=true' : ''))
}
export function listarPagamentosDoAluno(alunoId, incluirInativos = false) {
  return requisitar('/pagamentos/aluno/' + alunoId + (incluirInativos ? '?incluirInativos=true' : ''))
}
export function buscarPagamento(id) { return requisitar('/pagamentos/' + id) }
export function registrarPagamento(pagamento) { return enviarJson('/pagamentos', 'POST', pagamento) }
export function registrarPagamentoComPlano(pagamento) { return enviarJson('/pagamentos/com-plano', 'POST', pagamento) }
export function atualizarPagamento(id, pagamento) { return enviarJson('/pagamentos/' + id, 'PUT', pagamento) }
export function estornarPagamento(id) { return requisitar('/pagamentos/' + id, { method: 'DELETE' }) }

export function listarFichasTreino() { return requisitar('/fichas-treino') }
export function listarFichasDoAluno(alunoId) { return requisitar('/fichas-treino/aluno/' + alunoId) }
export function buscarFichaAtual(alunoId) { return requisitar('/fichas-treino/aluno/' + alunoId + '/atual') }
export function buscarFichaTreino(id) { return requisitar('/fichas-treino/' + id) }
export function cadastrarFichaTreino(ficha) { return enviarJson('/fichas-treino', 'POST', ficha) }
export function atualizarFichaTreino(id, ficha) { return enviarJson('/fichas-treino/' + id, 'PUT', ficha) }
export function desativarFichaTreino(id) { return requisitar('/fichas-treino/' + id, { method: 'DELETE' }) }

export function verificarAcesso(alunoId) { return requisitar('/controle-acesso/aluno/' + alunoId) }
