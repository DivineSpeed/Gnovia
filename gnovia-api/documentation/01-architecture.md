# 01 — System Architecture

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Runtime** | Node.js (v20+) | Server-side JavaScript execution |
| **Language** | TypeScript 5.7 | Type safety, compile-time error prevention |
| **API Framework** | Apollo Server v4 | GraphQL server with plugin ecosystem |
| **HTTP Framework** | Express.js 4 | HTTP middleware, routing, health checks |
| **Database** | MongoDB (Mongoose 8) | Document-oriented NoSQL storage |
| **Authentication** | Auth0 + JWT | Managed identity provider with RBAC |
| **Weather API** | OpenWeatherMap | Real-time meteorological data |
| **Real-Time** | graphql-ws + WebSocket | Bi-directional live subscriptions |
| **Code Generation** | graphql-codegen | Auto-generate TypeScript types from schema |
| **Env Validation** | Zod | Runtime environment variable validation |

---

## Architecture Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                        CLIENT                                │
│           (Apollo Sandbox / React Frontend)                   │
└─────────────┬───────────────────────┬────────────────────────┘
              │ HTTP (Queries/Mutations)│ WS (Subscriptions)
              ▼                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    EXPRESS + APOLLO SERVER                    │
│  ┌─────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │  CORS   │  │  JWT Auth     │  │  Query Validation      │  │
│  │         │  │  Middleware    │  │  • Depth Limit (10)    │  │
│  │         │  │  (Auth0)      │  │  • Complexity (20000)  │  │
│  └─────────┘  └──────────────┘  └────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐│
│  │                    GRAPHQL SCHEMA                         ││
│  │  12 .graphql files → merged → executable schema           ││
│  │  with @auth directive transformer                         ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │                     RESOLVERS                             ││
│  │  Queries (6) │ Mutations (5) │ Subscriptions (4)          ││
│  │  Type Resolvers (6) │ Custom Scalars (DateTime)           ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │                     SERVICES                              ││
│  │  Weather │ Travel Score │ Suggestions │ User Sync          ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │                    DATA LAYER                             ││
│  │  DataLoaders (batching) │ Mongoose Models (14)            ││
│  └──────────────────────────────────────────────────────────┘│
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                    MONGODB (Atlas)                            │
│  Collections: users, countries, destinations, activities,    │
│  categories, trips, tripdestinations, itinerarydays,         │
│  itineraryactivities, weatherdata, travelscores,             │
│  riskalerts, userpreferences, favoritedestinations           │
└──────────────────────────────────────────────────────────────┘
```

---

## Design Decisions

### Why GraphQL over REST?

| Aspect | REST | GraphQL (Our Choice) |
|---|---|---|
| Data fetching | Multiple endpoints, over/under-fetching | Single endpoint, client specifies exact fields |
| Nested data | Multiple round-trips (destination → country → risk) | Single query resolves full hierarchy |
| Type safety | Manual documentation (Swagger) | Schema IS the documentation, auto-typed |
| Real-time | Requires separate WebSocket implementation | Subscriptions are a first-class citizen |
| API evolution | Versioning (/v1, /v2) | Deprecation at field level, no versioning needed |

### Why Apollo Server v4?

- **Production-proven**: Used by Netflix, Airbnb, The New York Times
- **Plugin ecosystem**: DrainHttpServer, query complexity, error formatting
- **Schema-first approach**: `.graphql` files as source of truth
- **Built-in playground**: Apollo Sandbox for testing

### Why MongoDB?

- **Flexible schema**: Travel data varies by destination (some have timezone, others don't)
- **Geographic queries**: Native geospatial indexes for map-based features
- **Nested documents**: Natural fit for trip → destinations → itinerary hierarchy
- **TTL indexes**: Automatic cache expiration for weather data

### Why Auth0?

- **Managed service**: No password hashing, token rotation, or session management code
- **Standards-based**: OIDC/OAuth2, JWKS key rotation
- **RBAC**: Built-in role management (USER, ADMIN)
- **Free tier**: 7,500 monthly active users

---

## Request Lifecycle

```
1. Client sends HTTP POST to /graphql with query + variables
2. Express parses JSON body
3. Auth middleware extracts Bearer token from Authorization header
4. JWT is verified against Auth0 JWKS endpoint (cached keys)
5. User claims (sub, email, role) extracted from token
6. User document synced to MongoDB (upsert on first request)
7. GraphQL context created: { user, dbUser, loaders }
8. Apollo Server validates query against schema
   - Depth limit check (max 10)
   - Complexity limit check (max 20000)
9. @auth directive checks user role against required role
10. Resolvers execute, using DataLoaders for batched DB queries
11. Response formatted and returned as JSON
```
