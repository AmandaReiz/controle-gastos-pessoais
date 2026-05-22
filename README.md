# Controle de Gastos Pessoais

Aplicacao web simples para controle de gastos pessoais, criada com Node.js, React, JWT e suporte a PostgreSQL.

O projeto simula um painel financeiro moderno, inspirado em dashboards de fintech, com cards de resumo, grafico de fluxo de dinheiro, grafico por categoria, lista de gastos recentes e metas financeiras.

## Acesso

```text
usuario: admin
senha: admin
```

## Deploy

- Dashboard: https://controle-gastos-dashboard.vercel.app
- API/JWT: https://controle-gastos-jwt-api.vercel.app/api/health
- Login da API: `POST https://controle-gastos-jwt-api.vercel.app/api/auth/login`

## Funcionalidades

- Login com autenticacao JWT.
- Dashboard financeiro em portugues.
- Cards de saldo, entrada, gastos e valor guardado.
- Cadastro de novos gastos.
- Categorizacao de gastos.
- Listagem de gastos recentes.
- Exclusao de gastos.
- Grafico de fluxo mensal.
- Grafico de gastos por categoria.
- Cadastro e acompanhamento de metas financeiras.

## Stacks Utilizadas

### Frontend

- **React**: construcao da interface.
- **Vite**: ambiente de desenvolvimento rapido para o React.
- **CSS puro**: estilização do layout inspirado no design enviado.
- **Recharts**: criacao dos graficos de barras e grafico de categorias.
- **Lucide React**: icones usados no menu, cards e botoes.
- **Vercel**: deploy do dashboard em producao.

### Backend

- **Node.js**: ambiente JavaScript no servidor.
- **Express**: criacao da API REST.
- **JWT / jsonwebtoken**: autenticacao por token.
- **CORS**: liberacao de acesso do frontend para o backend.
- **dotenv**: configuracao por variaveis de ambiente.
- **Vercel Functions**: deploy da API Node.js/JWT em producao.

### Banco de Dados

- **PostgreSQL**: banco previsto para uso real via `DATABASE_URL`.
- **pg**: biblioteca Node.js para conexao com PostgreSQL.
- **JSON local**: fallback automatico usado quando PostgreSQL nao esta instalado.

> Nesta maquina, o projeto esta rodando com JSON local porque o PostgreSQL/psql nao esta instalado no terminal. O backend ja esta preparado para usar PostgreSQL quando a variavel `DATABASE_URL` for configurada.

## Arquitetura Simples

```text
frontend React
    |
    | HTTP + JWT
    v
backend Node.js / Express
    |
    | pg, se DATABASE_URL existir
    v
PostgreSQL

ou

JSON local, se DATABASE_URL nao existir
```

## Estrutura de Pastas

```text
controle-gastos-pessoais/
  backend/
    src/
      server.js
    data/
      store.json
    package.json
    .env.example

  frontend/
    src/
      main.jsx
      styles.css
    package.json
    index.html

  start-all.ps1
  stop-all.ps1
  README.md
```

## Endpoints Principais

### Autenticacao

```http
POST /api/auth/login
```

### Dashboard

```http
GET /api/dashboard
```

### Gastos

```http
GET /api/expenses
POST /api/expenses
DELETE /api/expenses/:id
```

### Metas

```http
GET /api/goals
POST /api/goals
PUT /api/goals/:id
DELETE /api/goals/:id
```

## Como Rodar Localmente

Entre na pasta do projeto:

```powershell
cd C:\Users\Usuário\OneDrive\Desktop\controle-gastos-pessoais
```

Instale as dependencias do backend:

```powershell
cd backend
npm install
```

Instale as dependencias do frontend:

```powershell
cd ..\frontend
npm install
```

Volte para a raiz e suba o projeto:

```powershell
cd ..
.\start-all.ps1
```

Depois acesse:

```text
Frontend: http://127.0.0.1:5173
Backend: http://localhost:4000
```

Para parar:

```powershell
.\stop-all.ps1
```

## Como Usar com PostgreSQL

1. Crie um banco PostgreSQL chamado, por exemplo:

```sql
CREATE DATABASE controle_gastos;
```

2. Crie um arquivo `.env` dentro da pasta `backend`:

```env
PORT=4000
JWT_SECRET=um-segredo-forte
DATABASE_URL=postgres://usuario:senha@localhost:5432/controle_gastos
```

3. Inicie o backend novamente.

As tabelas `expenses` e `goals` sao criadas automaticamente na primeira execucao.

## Objetivo do Projeto

Este projeto foi criado para demonstrar conhecimentos em desenvolvimento full stack JavaScript, incluindo frontend com React, backend com Node.js, autenticacao JWT, consumo de API, organizacao de dados, graficos e integracao preparada para PostgreSQL.
