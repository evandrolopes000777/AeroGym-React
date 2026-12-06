import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const CHAVE_TEMA = 'aerogym.tema'
const arquivosTema = ['Azul.jpg', 'Preto.jpg', 'Roxo.jpg', 'Verde.jpg', 'Vermelho.jpg']
const temas = arquivosTema.map((arquivo) => ({
  nome: arquivo.slice(0, arquivo.lastIndexOf('.')),
  imagem: `/assets/images/temas/${encodeURIComponent(arquivo)}`,
}))

function lerTemaSalvo() {
  try {
    const nomeSalvo = localStorage.getItem(CHAVE_TEMA)
    if (temas.some((tema) => tema.nome === nomeSalvo)) return nomeSalvo
  } catch {
    return temas[0].nome
  }
  return temas[0].nome
}

export default function SeletorTema() {
  const [aberto, atualizarAberto] = useState(false)
  const [temaSelecionado, atualizarTemaSelecionado] = useState(lerTemaSalvo)
  const seletorRef = useRef(null)

  useLayoutEffect(() => {
    const tema = temas.find((opcao) => opcao.nome === temaSelecionado)
    if (tema) document.body.style.backgroundImage = `url("${tema.imagem}")`
    else document.body.style.removeProperty('background-image')

    try {
      if (tema) localStorage.setItem(CHAVE_TEMA, tema.nome)
      else localStorage.removeItem(CHAVE_TEMA)
    } catch {
      // A troca de tema continua funcionando mesmo se o navegador bloquear o armazenamento local.
    }

    return () => document.body.style.removeProperty('background-image')
  }, [temaSelecionado])

  useEffect(() => {
    if (!aberto) return undefined

    function fecharAoClicarFora(evento) {
      if (!seletorRef.current?.contains(evento.target)) atualizarAberto(false)
    }
    function fecharComEscape(evento) {
      if (evento.key === 'Escape') atualizarAberto(false)
    }

    document.addEventListener('pointerdown', fecharAoClicarFora)
    document.addEventListener('keydown', fecharComEscape)
    return () => {
      document.removeEventListener('pointerdown', fecharAoClicarFora)
      document.removeEventListener('keydown', fecharComEscape)
    }
  }, [aberto])

  return <div className="seletor-tema" ref={seletorRef}>
    <button className="botao botao-seletor-tema" type="button" aria-haspopup="true"
      aria-expanded={aberto} aria-controls="opcoes-tema" onClick={() => atualizarAberto((atual) => !atual)}>
      {temaSelecionado ? `Tema: ${temaSelecionado}` : 'Escolher tema'}
      <span aria-hidden="true">⌄</span>
    </button>
    {aberto && <div id="opcoes-tema" className="opcoes-tema" aria-label="Temas disponíveis">
      {temas.map((tema) => <button key={tema.nome} className="opcao-tema" type="button"
        aria-pressed={temaSelecionado === tema.nome} onClick={() => {
          atualizarTemaSelecionado(tema.nome)
          atualizarAberto(false)
        }}>
        {tema.nome}
      </button>)}
    </div>}
  </div>
}
