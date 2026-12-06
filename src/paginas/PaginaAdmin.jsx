import ContainerVidro from '../componentes/ContainerVidro.jsx'

export default function PaginaAdmin() {
  return <ContainerVidro tipo="pagina-admin pagina-modulos">
    <main>
      <div className="cabecalho-painel">
        <div><h1>Painel administrativo</h1><p>Escolha uma opção no menu lateral para gerenciar o Aero Gym.</p></div>
      </div>
    </main>
  </ContainerVidro>
}
