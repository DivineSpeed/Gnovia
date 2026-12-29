# Gnovia API — Backend Documentation

> **Gnovia** is an intelligent travel planning platform built as a GraphQL API. It integrates real-time weather data, risk assessment, and a weighted scoring algorithm to help travellers make data-driven decisions about their destinations.

---

## Documentation Index

| # | Document | Description |
|---|---|---|
| 1 | [01-architecture.md](./01-architecture.md) | System architecture, tech stack, and design decisions |
| 2 | [02-data-model.md](./02-data-model.md) | MongoDB data models, relationships, and entity diagram |
| 3 | [03-graphql-schema.md](./03-graphql-schema.md) | Complete GraphQL schema reference (types, queries, mutations, subscriptions) |
| 4 | [04-authentication.md](./04-authentication.md) | Auth0 integration, JWT flow, RBAC, and the `@auth` directive |
| 5 | [05-intelligence-layer.md](./05-intelligence-layer.md) | Weather service, travel score algorithm, and smart suggestions engine |
| 6 | [06-real-time.md](./06-real-time.md) | WebSocket subscriptions, PubSub system, and event channels |
| 7 | [07-performance.md](./07-performance.md) | DataLoaders, caching strategy, pagination, and query security |
| 8 | [08-api-reference.md](./08-api-reference.md) | Practical query/mutation examples for every endpoint |
| 9 | [09-setup-guide.md](./09-setup-guide.md) | How to install, configure, seed, and run the project |
| 11 | [11-frontend-architecture.md](./11-frontend-architecture.md) | Structure of the React web app |

---

## Quick Start

```bash
# Clone and install
cd gnovia-api
npm install

# Configure environment
cp .env.example .env
# Fill in: MONGODB_URI, AUTH0_DOMAIN, AUTH0_AUDIENCE, OPENWEATHER_API_KEY

# Seed the database
npm run seed

# Start development server
npm run dev
# → HTTP:  http://localhost:4000/graphql
# → WS:   ws://localhost:4000/graphql
# → Health: http://localhost:4000/health
```

---

## Project Structure

```
gnovia-api/
├── src/
│   ├── config/          # Environment validation (Zod), DB connection
│   ├── dataloaders/     # DataLoader factory (N+1 prevention)
│   ├── generated/       # Auto-generated TypeScript types (graphql-codegen)
│   ├── middleware/       # JWT authentication, @auth directive
│   ├── models/          # 14 Mongoose schemas
│   ├── resolvers/
│   │   ├── queries/     # 6 query resolvers
│   │   ├── mutations/   # 5 mutation resolvers
│   │   ├── subscriptions/ # 4 subscription resolvers
│   │   ├── types/       # 6 type (field-level) resolvers
│   │   └── index.ts     # Resolver barrel file
│   ├── schema/
│   │   └── typeDefs/    # 12 .graphql schema files
│   ├── seeds/           # Database seeding scripts
│   ├── services/        # Business logic (weather, score, suggestions, user sync)
│   ├── types/           # TypeScript context types
│   ├── utils/           # Logger, error classes, pagination helpers
│   ├── pubsub.ts        # PubSub singleton for subscriptions
│   └── server.ts        # Apollo Server + Express + WebSocket entry point
├── documentation/       # This documentation folder
├── codegen.ts           # GraphQL Codegen configuration
├── tsconfig.json        # TypeScript configuration
├── .env.example         # Environment template
└── package.json
```
