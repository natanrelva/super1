# Como Rodar o Projeto

## Pré-requisitos

- Docker e Docker Compose
- Node.js 18+
- Git

## Passo a Passo

### 1. Clonar o repositório (se aplicável)
```bash
git clone <url-do-repositorio>
cd mini-marketplace
```

### 2. Iniciar os serviços Docker
```bash
docker-compose up -d
```

Isso irá iniciar:
- PostgreSQL (porta 5432)
- Redis (porta 6379)
- Elasticsearch (porta 9200)

### 3. Configurar e rodar o Backend

```bash
cd backend

# Instalar dependências
npm install

# Rodar migrations (criar tabelas)
npm run migrate

# Rodar seed (popular com dados de teste)
npm run seed

# Iniciar servidor de desenvolvimento
npm run dev
```

O backend estará rodando em: **http://localhost:3001**

### 4. Configurar e rodar o Frontend

Em outro terminal:

```bash
cd frontend

# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev
```

O frontend estará rodando em: **http://localhost:5173**

## Credenciais de Teste

### Prestador
- **Email:** maria@example.com
- **Senha:** 123456

### Cliente
- **Email:** cliente@example.com
- **Senha:** 123456

## Testando o Sistema

### Como Cliente:
1. Acesse http://localhost:5173
2. Faça login com as credenciais do cliente
3. Navegue para "Serviços"
4. Escolha um serviço
5. Selecione variação, data e horário
6. Confirme o agendamento
7. Veja suas contratações em "Minhas Contratações"

### Como Prestador:
1. Acesse http://localhost:5173
2. Faça login com as credenciais do prestador
3. Acesse o Dashboard
4. Veja suas contratações em "Contratações"
5. Gerencie seus serviços em "Meus Serviços"

## Endpoints da API

### Autenticação
- `POST /auth/register` - Registrar usuário
- `POST /auth/login` - Login
- `GET /auth/me` - Dados do usuário logado

### Serviços
- `GET /service-types` - Listar tipos de serviço
- `GET /services` - Listar serviços (público)
- `GET /services/:id` - Detalhes do serviço
- `POST /services` - Criar serviço (prestador)
- `GET /provider/services` - Serviços do prestador

### Disponibilidades
- `GET /provider/availabilities` - Listar disponibilidades
- `POST /provider/availabilities` - Criar disponibilidade
- `DELETE /provider/availabilities/:id` - Remover disponibilidade

### Contratações
- `GET /services/:id/available-slots` - Slots disponíveis
- `POST /bookings` - Criar contratação
- `GET /client/bookings` - Contratações do cliente
- `GET /provider/bookings` - Contratações do prestador
- `PUT /bookings/:id/cancel` - Cancelar contratação

### Busca
- `GET /search?q=termo` - Buscar serviços com Elasticsearch

## Troubleshooting

### Docker não inicia
```bash
# Verificar se as portas estão livres
docker-compose down
docker-compose up -d
```

### Erro de conexão com banco
```bash
# Aguardar alguns segundos para o PostgreSQL iniciar
# Rodar migrations novamente
cd backend
npm run migrate
```

### Frontend não conecta com backend
- Verifique se o backend está rodando em http://localhost:3001
- Verifique o arquivo `frontend/.env` se existe `PUBLIC_API_URL=http://localhost:3001`

## Parar os Serviços

```bash
# Parar Docker
docker-compose down

# Parar backend (Ctrl+C no terminal)
# Parar frontend (Ctrl+C no terminal)
```
