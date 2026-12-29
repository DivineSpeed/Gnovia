# Gnovia API

> Intelligent Travel Planning GraphQL API

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment config
cp .env.example .env
# Edit .env with your MongoDB URI

# Seed the database
npm run seed

# Start development server
npm run dev
```

Server runs at `http://localhost:4000/graphql`

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Compile TypeScript |
| `npm run seed` | Seed database with sample data |
| `npm run codegen` | Generate TypeScript types from GraphQL schema |

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **GraphQL**: Apollo Server v4
- **Database**: MongoDB + Mongoose
- **Auth**: Auth0 (Phase 2)
- **Schema**: Schema-first (`.graphql` files) + GraphQL Code Generator

## Project Structure

```
src/
├── config/          # Environment, DB, Auth0 config
├── schema/typeDefs/ # GraphQL schema files (.graphql)
├── resolvers/       # Query, Mutation, Subscription, Type resolvers
├── models/          # Mongoose models (14 entities)
├── dataloaders/     # DataLoader instances for N+1 prevention
├── services/        # Business logic (weather, score, suggestions)
├── utils/           # Pagination, errors, logger
├── seeds/           # Database seeding pipeline
├── types/           # TypeScript type definitions
├── generated/       # Auto-generated types from codegen
└── server.ts        # Entry point
```

## Seed Data

The seed pipeline (`npm run seed`) populates:
- **250 countries** (dataset from the REST Countries project)
- **29 destinations** across all continents
- **8 categories** (Adventure, Culture, Food, etc.)
- **68 activities** with real costs and ratings
- **8 risk alerts** with varying severity levels
