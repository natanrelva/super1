# Mini Marketplace de Serviços

Sistema de marketplace para contratação de serviços de profissionais liberais (diarista, pintor, eletricista, manicure, etc).

## Stack

- **Backend**: Node.js + Fastify
- **Frontend**: SvelteKit + TailwindCSS
- **Banco**: PostgreSQL
- **Cache**: Redis
- **Busca**: Elasticsearch
- **Docker**: PostgreSQL, Redis e Elasticsearch

## Como Rodar

### Pré-requisitos
- Docker e Docker Compose
- Node.js 18+

### Passo 1: Subir os serviços Docker

```bash
docker-compose up -d
```

Aguarde ~30 segundos para os serviços iniciarem (PostgreSQL, Redis, Elasticsearch).

### Passo 2: Configurar Backend

```bash
cd backend
npm install
```

Crie o arquivo `.env` (copie de `.env.example`):
```bash
cp .env.example .env
```

Execute migrations e seed:
```bash
npm run migrate
npm run seed
```

Inicie o servidor:
```bash
npm run dev
```

Backend rodando em: **http://localhost:3001**

### Passo 3: Configurar Frontend

Em outro terminal:

```bash
cd frontend
npm install
```

Crie o arquivo `.env` (copie de `.env.example`):
```bash
cp .env.example .env
```

Inicie o servidor:
```bash
npm run dev
```

Frontend rodando em: **http://localhost:5173**

### Credenciais de Teste

**Prestador:**
- Email: `maria@example.com`
- Senha: `123456`

**Cliente:**
- Email: `cliente@example.com`
- Senha: `123456`

## Scripts Disponíveis

### Backend
- `npm run dev` - Servidor de desenvolvimento (hot reload)
- `npm run start` - Servidor de produção
- `npm run migrate` - Criar tabelas no banco
- `npm run seed` - Popular banco com dados de teste

### Frontend
- `npm run dev` - Servidor de desenvolvimento
- `npm run build` - Build de produção
- `npm run preview` - Preview do build

## Variáveis de Ambiente

### Backend (`backend/.env`)
```env
DATABASE_URL=postgresql://marketplace:marketplace123@localhost:5432/marketplace
REDIS_URL=redis://localhost:6379
ELASTICSEARCH_URL=http://localhost:9200
JWT_SECRET=super-secret-jwt-key-change-in-production-2024
PORT=3001
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
PUBLIC_API_URL=http://localhost:3001
```

## Estrutura do Projeto

```
mini-marketplace/
├── backend/
│   ├── src/
│   │   ├── database/      # Migrations e seeds
│   │   ├── routes/        # Rotas da API
│   │   └── server.js      # Servidor Fastify
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── lib/           # Componentes e stores
│   │   └── routes/        # Páginas SvelteKit
│   ├── .env.example
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Funcionalidades

### Prestador
- Cadastro e autenticação
- Criar serviços com variações (preço, duração)
- Gerenciar agenda de disponibilidades
- Visualizar e cancelar contratações

### Cliente
- Navegar serviços sem login
- Cadastro e autenticação
- Buscar e filtrar serviços
- Contratar serviços com escolha de data/hora
- Visualizar e cancelar contratações

## Dados de Seed

O comando `npm run seed` cria:
- 2 usuários (1 prestador, 1 cliente)
- 5 tipos de serviço (Limpeza, Pintura, Elétrica, Manicure, Jardinagem)
- 3 serviços do prestador com variações
- 5 disponibilidades para agendamento

## Troubleshooting

**Docker não inicia:**
```bash
docker-compose down
docker-compose up -d
```

**Erro de conexão com banco:**
Aguarde ~30s após `docker-compose up -d` e rode novamente:
```bash
npm run migrate
```

**Frontend não conecta:**
Verifique se o backend está rodando em `http://localhost:3001` e se o arquivo `frontend/.env` existe.

## Parar os Serviços

```bash
# Parar Docker
docker-compose down
```

