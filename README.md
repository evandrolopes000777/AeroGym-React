# AeroGym — Frontend Web

Interface web em React para o AeroGym, sistema acadêmico de gestão de academia. O projeto concentra o acesso ao sistema e as ferramentas administrativas disponíveis pela API REST.

## Recursos da interface

- Página inicial de apresentação do AeroGym.
- Tela de autenticação por e-mail integrada à API, com navegação para painéis de administrador ou aluno.
- Painel administrativo protegido por sessão com gestão de usuários, alunos, administradores, planos, exercícios, matrículas, treinos, histórico de pagamentos e controle de acesso.
- Filtro de exercícios por grupo muscular e montagem de uma programação semanal por aluno, com visualização no painel do aluno.
- Painel do aluno com plano, vencimento, semana de treinos, histórico financeiro e situação de acesso.
- Navegação entre páginas com React Router e componentes reutilizáveis.
- Layout responsivo para telas de celular e desktop.

O cadastro de alunos e administradores cria primeiro a pessoa e depois a conta associada, seguindo os endpoints disponíveis no backend.

## Organização

As páginas ficam em `src/paginas`, os componentes reutilizáveis em `src/componentes` e as chamadas HTTP em `src/servicos/servicoRequisicoes.js`. O projeto usa React, React Router, Vite e CSS.

## Integração com a API

A API local é encaminhada pelo proxy do Vite para `http://localhost:8080`. Em produção, configure `VITE_API_URL` com a URL base pública do backend incluindo `/api`, por exemplo `https://seu-backend.example.com/api`. Sem essa variável, as chamadas falham com uma mensagem explícita em vez de serem enviadas ao próprio site. Configure também o CORS do backend para aceitar o domínio do frontend. As chamadas autenticadas enviam o token da sessão no cabeçalho `Authorization`.

As respostas administrativas de `/api/pessoas` incluem o CPF. O formulário de edição usa esse valor retornado pelo backend, e as tabelas administrativas o exibem formatado. No desenvolvimento, a tela de autenticação exibe dicas de acesso somente quando `VITE_TEST_EMAIL` e `VITE_TEST_PASSWORD` estão configuradas; builds de produção não incluem essas dicas.

O backend salva sessões persistentes com expiração configurável. Elas também são revogadas no logout, na alteração da conta ou na sua desativação.

A API REST está no repositório [Back-AeroGym](https://github.com/evandrolopes000777/prg03projetoEvandro). A coleção Postman está em `colecoes/Colecao_AeroGym.postman_collection.json`.
