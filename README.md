# URL Redirect Service

Microsservico de leitura para redirecionamento de URLs, implementado como parte do TCC.

## Visao Geral

Este servico e otimizado para leitura de alta performance, responsavel por resolver URLs encurtadas e redirecionar usuarios para os destinos originais. Implementa cache em memoria com Redis e publica eventos de acesso para processamento assincrono.

## Arquitetura

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        URL Redirect Service (:3002)                        │
│                                                                            │
│   Requisicao                                                               │
│       │                                                                    │
│       ▼                                                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     RedirectController                               │   │
│  │   redirect(shortCode) ─────► getStats(shortCode)                    │   │
│  └────────────────────────────────┬────────────────────────────────────┘   │
│                                   │                                        │
│                                   ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                       RedirectService                                │   │
│  │                                                                      │   │
│  │   1. Verifica Cache Redis                                           │   │
│  │         │                                                           │   │
│  │         ├──► HIT ───► Retorna URL ───► Publica Evento              │   │
│  │         │                                                           │   │
│  │         └──► MISS ──► Consulta DB ──► Popula Cache                 │   │
│  │                              │                                      │   │
│  │                              └──► Publica Evento                   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                │                    │                     │                │
│                ▼                    ▼                     ▼                │
│         ┌───────────┐       ┌───────────┐         ┌───────────┐           │
│         │UrlRepository│       │ RedisCache │         │EventPublisher│           │
│         └─────┬─────┘       └─────┬─────┘         └─────┬─────┘           │
└───────────────┼───────────────────┼───────────────────────┼────────────────┘
                │                   │                       │
                ▼                   ▼                       ▼
        ┌───────────────┐   ┌───────────────┐   ┌───────────────────────┐
        │   Cassandra   │   │     Redis     │   │   Redis Streams       │
        │   (Storage)   │   │    (Cache)    │   │ (stream: url.events)  │
        └───────────────┘   └───────────────┘   └───────────────────────┘
                                                           │
                                                           ▼
                                               ┌───────────────────────┐
                                               │ URL Shortener Service │
                                               │  (Event Subscriber)   │
                                               └───────────────────────┘
```

## Funcionalidades

### Cache Strategy

Implementa estrategia **Cache-Aside** (Lazy Loading):

1. Requisicao chega para um shortCode
2. Verifica se existe no cache Redis
3. **Cache HIT**: Retorna diretamente do cache
4. **Cache MISS**: Busca no Cassandra, popula cache, retorna

| Configuracao | Descricao              | Valor Padrao      |
| ------------ | ---------------------- | ----------------- |
| `CACHE_TTL`  | Tempo de vida do cache | 3600 segundos     |
| Prefixo      | Chave do cache         | `url:{shortCode}` |

### Event Publishing

Toda vez que uma URL e acessada, um evento `UrlAccessedEvent` e publicado via Redis Streams:

```json
{
  "eventType": "url.accessed",
  "shortCode": "abc123",
  "originalUrl": "https://example.com",
  "accessedAt": "2024-01-30T12:00:00.000Z",
  "userAgent": "Mozilla/5.0...",
  "ipAddress": "192.168.1.1"
}
```

O evento e usado pelo URL Shortener Service para atualizar contadores de cliques.

### Trust Proxy

O servico configura `trust proxy` para obter o IP real do cliente quando atras de load balancers ou proxies reversos.

## Endpoints

| Metodo | Rota                | Descricao                     | Response       |
| ------ | ------------------- | ----------------------------- | -------------- |
| `GET`  | `/:shortCode`       | Redireciona para URL original | `302 Redirect` |
| `GET`  | `/stats/:shortCode` | Obtem estatisticas da URL     | `200 JSON`     |
| `GET`  | `/health`           | Health check                  | `200 JSON`     |
| `GET`  | `/info`             | Informacoes do servico        | `200 JSON`     |

### Codigos de Resposta

| Codigo | Descricao                     | Error Code         |
| ------ | ----------------------------- | ------------------ |
| `302`  | Redirecionamento bem-sucedido | -                  |
| `400`  | Dados invalidos               | `VALIDATION_ERROR` |
| `404`  | URL nao encontrada            | `URL_NOT_FOUND`    |
| `410`  | URL expirada                  | `URL_EXPIRED`      |
| `500`  | Erro interno                  | `INTERNAL_ERROR`   |

## Estrutura do Projeto

O projeto segue a **Arquitetura Hexagonal (Ports & Adapters)** com **Clean Architecture**, separando claramente as responsabilidades em camadas:

```
src/
├── index.js                                           # Ponto de entrada (Bootstrap)
│
├── domain/                                            # NUCLEO - Regras de Negocio
│   ├── entities/
│   │   └── Url.js                                     # Entidade de dominio
│   ├── events/
│   │   └── UrlAccessedEvent.js                        # Evento de dominio
│   ├── errors/                                        # Erros de dominio tipados
│   │   ├── DomainError.js                             # Classe base de erros
│   │   ├── UrlNotFoundError.js                        # Erro 404
│   │   ├── UrlExpiredError.js                         # Erro 410
│   │   ├── ValidationError.js                         # Erro 400
│   │   └── index.js                                   # Exports centralizados
│   ├── config/
│   │   └── CacheConfig.js                             # Configuracoes de cache centralizadas
│   └── ports/
│       ├── input/                                     # Contratos de entrada
│       │   ├── GetOriginalUrlPort.js
│       │   └── GetUrlStatsPort.js
│       └── output/                                    # Contratos de saida
│           ├── CachePort.js
│           ├── EventPublisherPort.js
│           ├── LoggerPort.js                          # Abstracao de logging
│           └── UrlRepositoryPort.js
│
├── application/                                       # CASOS DE USO
│   ├── usecases/
│   │   ├── GetOriginalUrlUseCase.js                   # Implementa GetOriginalUrlPort
│   │   └── GetUrlStatsUseCase.js                      # Implementa GetUrlStatsPort
│   └── services/
│       └── RedirectService.js                         # Orquestrador de Use Cases
│
└── infrastructure/                                    # ADAPTERS
    ├── config/
    │   └── database/
    │       ├── Container.js                           # DI Container com Logger
    │       ├── Database.js                            # Conexao Cassandra (Singleton)
    │       └── RedisClient.js                         # Conexao Redis (Singleton)
    │
    ├── database/
    │   └── cassandra/
    │       ├── CassandraBaseRepository.js             # Repositorio base generico
    │       ├── QueryBuilder.js                        # Builder fluente para CQL
    │       ├── schemas/                               # Definicoes de schema
    │       │   ├── UrlSchema.js                       # Schema da tabela urls
    │       │   ├── UrlClickSchema.js                  # Schema da tabela url_clicks
    │       │   └── index.js                           # Exports centralizados
    │       └── mappers/                               # Data Mappers
    │           └── UrlDataMapper.js                   # Conversao DB <-> Domain
    │
    ├── repositories/
    │   └── CassandraUrlRepository.js                  # Implementa UrlRepositoryPort
    │
    └── adapters/
        ├── inbound/                                   # Adaptadores de entrada
        │   └── http/
        │       ├── controllers/
        │       │   └── RedirectController.js          # Controller HTTP
        │       └── routes/
        │           └── redirectRoutes.js              # Definicao de rotas
        └── outbound/                                  # Adaptadores de saida
            ├── cache/
            │   └── RedisCacheAdapter.js               # Implementa CachePort
            ├── messaging/
            │   └── RedisEventPublisher.js             # Implementa EventPublisherPort
            └── logging/
                └── ConsoleLoggerAdapter.js            # Implementa LoggerPort

tests/
└── unit/
    ├── application/
    │   ├── usecases/
    │   │   ├── GetOriginalUrlUseCase.test.js
    │   │   └── GetUrlStatsUseCase.test.js
    │   └── services/
    │       └── RedirectService.test.js
    ├── domain/
    │   └── errors/
    │       └── DomainErrors.test.js
    └── infrastructure/
        ├── database/
        │   ├── CassandraBaseRepository.test.js
        │   ├── QueryBuilder.test.js
        │   ├── UrlDataMapper.test.js
        │   └── UrlSchema.test.js
        ├── repositories/
        │   └── CassandraUrlRepository.test.js
        └── adapters/
            ├── ConsoleLoggerAdapter.test.js
            ├── RedisCacheAdapter.test.js
            └── RedisEventPublisher.test.js
```

## Configuracao

### Variaveis de Ambiente

```env
# Servidor
PORT=3002

# Cassandra
CASSANDRA_CONTACT_POINTS=localhost
CASSANDRA_DATACENTER=datacenter1
CASSANDRA_KEYSPACE=url_shortener

# Redis (Cache)
REDIS_HOST=localhost
REDIS_PORT=6379

# Cache
CACHE_TTL=3600

# Logging
LOG_LEVEL=info          # debug, info, warn, error
LOG_JSON=false          # true para formato JSON (producao)
```

## Instalacao e Execucao

```bash
# Instalar dependencias
npm install

# Desenvolvimento
npm run dev

# Producao
npm start
```

## Testes

O projeto possui **218 testes unitarios** distribuidos em **12 arquivos de teste**, cobrindo todas as camadas da arquitetura.

```bash
# Executar todos os testes
npm test

# Executar com watch mode
npm run test:watch

# Executar com cobertura
npm run test:coverage

# Apenas testes unitarios
npm run test:unit
```

### Cobertura de Testes

| Camada         | Arquivos Testados                                            |
| -------------- | ------------------------------------------------------------ |
| Domain         | DomainErrors (UrlNotFoundError, UrlExpiredError, etc.)       |
| Application    | GetOriginalUrlUseCase, GetUrlStatsUseCase, RedirectService   |
| Infrastructure | CassandraBaseRepository, QueryBuilder, UrlDataMapper         |
|                | UrlSchema, CassandraUrlRepository                            |
|                | RedisCacheAdapter, RedisEventPublisher, ConsoleLoggerAdapter |

## Dependencias

| Pacote           | Versao  | Descricao             |
| ---------------- | ------- | --------------------- |
| express          | ^4.18.2 | Framework web         |
| cassandra-driver | ^4.7.2  | Driver Cassandra      |
| ioredis          | ^5.3.2  | Cliente Redis         |
| dotenv           | ^16.3.1 | Variaveis de ambiente |

## Padroes de Projeto Utilizados

| Padrao                        | Descricao                                                  |
| ----------------------------- | ---------------------------------------------------------- |
| **Hexagonal Architecture**    | Separacao clara entre dominio, aplicacao e infraestrutura  |
| **Clean Architecture**        | Dependencias apontam para o centro (dominio)               |
| **Dependency Injection**      | Container gerencia criacao e injecao de dependencias       |
| **Singleton**                 | Database, RedisClient, RedisEventPublisher, Container      |
| **Repository Pattern**        | Abstracao do acesso a dados com Ports/Adapters             |
| **Data Mapper Pattern**       | Conversao entre objetos de banco e entidades de dominio    |
| **Query Builder Pattern**     | Interface fluente para construcao de queries CQL           |
| **Cache-Aside Pattern**       | Estrategia de cache lazy loading                           |
| **Event-Driven Architecture** | Publicacao de eventos via Redis Streams                    |
| **Domain Errors**             | Erros tipados com codigo e status HTTP                     |
| **Ports & Adapters**          | Contratos (ports) e implementacoes (adapters) desacoplados |

## Fluxo de Dependencias

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                 DOMAIN                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │  Entities   │  │   Events    │  │   Errors    │  │   Ports (Interfaces)│ │
│  │   - Url     │  │-UrlAccessed │  │-DomainError │  │ - UrlRepositoryPort │ │
│  └─────────────┘  │   Event     │  │-UrlNotFound │  │ - CachePort         │ │
│                   └─────────────┘  │-UrlExpired  │  │ - EventPublisherPort│ │
│                                    │-Validation  │  │ - LoggerPort        │ │
│                                    └─────────────┘  └─────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                      ▲
                                      │ depende de
┌─────────────────────────────────────────────────────────────────────────────┐
│                              APPLICATION                                     │
│  ┌─────────────────────────┐      ┌─────────────────────────┐              │
│  │       Use Cases         │      │        Services         │              │
│  │  - GetOriginalUrlUseCase│◄─────│    - RedirectService    │              │
│  │  - GetUrlStatsUseCase   │      │   (orquestra use cases) │              │
│  └─────────────────────────┘      └─────────────────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
                                      ▲
                                      │ depende de
┌─────────────────────────────────────────────────────────────────────────────┐
│                            INFRASTRUCTURE                                    │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │   Inbound Adapters  │  │   Outbound Adapters │  │   Database Layer    │  │
│  │  - RedirectController│  │  - RedisCacheAdapter│  │  - QueryBuilder     │  │
│  │  - Routes           │  │  - RedisEventPublish│  │  - BaseRepository   │  │
│  │                     │  │  - CassandraUrlRepo │  │  - Schemas/Mappers  │  │
│  │                     │  │  - ConsoleLogger    │  │                     │  │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘  │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │                         Container (DI)                                   ││
│  │   Gerencia ciclo de vida e injecao de todas as dependencias             ││
│  └─────────────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────────────┘
```

## Boas Praticas Implementadas

- **Single Responsibility Principle (SRP)**: Cada classe tem uma unica responsabilidade
- **Open/Closed Principle (OCP)**: Aberto para extensao, fechado para modificacao
- **Dependency Inversion Principle (DIP)**: Dependencias apontam para abstracoes (Ports)
- **Separation of Concerns**: Queries SQL isoladas em QueryBuilder/Schemas
- **Immutability**: Schemas sao objetos frozen (imutaveis)
- **Centralized Configuration**: Configuracoes de cache em CacheConfig
- **Typed Errors**: Erros de dominio com codigo e status HTTP
- **Testability**: 100% do codigo e testavel com mocks injetados via Container
