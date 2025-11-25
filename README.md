# Mini Marketplace de Serviços

Sistema de marketplace para contratação de serviços de profissionais liberais (diarista, pintor, eletricista, manicure, etc).

## Tecnologias

- **Backend**: Node.js + Fastify
- **Frontend**: SvelteKit
- **Banco de Dados**: PostgreSQL
- **Cache**: Redis
- **Busca**: Elasticsearch
- **Containerização**: Docker

## Como Rodar

### Pré-requisitos
- Docker e Docker Compose instalados
- Node.js 18+ (para desenvolvimento local)

### Iniciar o projeto

```bash
# Subir serviços (PostgreSQL, Redis, Elasticsearch)
docker-compose up -d

# Backend
cd backend
npm install
npm run migrate
npm run seed
npm run dev

# Frontend (em outro terminal)
cd frontend
npm install
npm run dev
```

## Estrutura do Projeto

```
mini-marketplace/
├── backend/          # API Node.js + Fastify
├── frontend/         # SvelteKit
├── docker-compose.yml
└── README.md
```

## Funcionalidades

### Prestador
- ✅ Cadastro e autenticação
- ✅ Criar serviços com variações (preço, duração)
- ✅ Gerenciar agenda de disponibilidades
- ✅ Visualizar contratações
- ✅ Cancelar contratações

### Cliente
- ✅ Navegar serviços sem login
- ✅ Cadastro e autenticação
- ✅ Buscar e filtrar serviços
- ✅ Contratar serviços
- ✅ Escolher data/hora disponível

## Licença

MIT
