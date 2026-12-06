export default function CabecalhoGestao({ titulo, descricao, acao }) {
  return <div className="cabecalho-painel">
    <div><h1>{titulo}</h1>{descricao && <p>{descricao}</p>}</div>
    <div className="acoes-cabecalho">
      {acao}
    </div>
  </div>
}
