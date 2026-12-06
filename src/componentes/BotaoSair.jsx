import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { encerrarSessao } from '../servicos/servicoRequisicoes.js'

export default function BotaoSair() {
  const navegar = useNavigate()
  const [saindo, atualizarSaindo] = useState(false)

  async function sair() {
    atualizarSaindo(true)
    try { await encerrarSessao() } catch { /* A sessão local sempre é encerrada. */ }
    sessionStorage.removeItem('aerogym.usuario')
    sessionStorage.removeItem('aerogym.token')
    navegar('/formulario')
  }

  return <button className="botao" type="button" disabled={saindo} onClick={sair}>
    {saindo ? 'Saindo...' : 'Sair'}
  </button>
}
