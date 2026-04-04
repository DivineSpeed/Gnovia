# 10 — Presentation Guide (Teacher Demo)

> This guide maps every project requirement to the **exact code location** so you can quickly show and explain each part during the presentation.

---

## Phase 1 — Core Requirements

---

### 1. Theme: Travel Planning (Gnovia)

**What to say**: "I chose travel as my theme. Gnovia is a travel planning platform that lets users explore destinations worldwide, check live weather, get personalized recommendations, and plan complete trip itineraries."

---

### 2. Data Modeling — Multiple Related Entities

**What to say**: "I have 14 entities connected through relationships — from countries down to individual scheduled activities."

#### Where to show it:
- **All 14 models**: `src/models/` — one file per entity
- **Entity-relationship diagram**: `documentation/02-data-model.md` (lines 5–57)

#### Key relationships to highlight:

| Relationship | Type | Files |
|---|---|---|
| Country → Destinations | 1:N | `src/models/Country.ts` + `src/models/Destination.ts` |
| Destination → Activities | 1:N | `src/models/Destination.ts` + `src/models/Activity.ts` |
| Activity ↔ Categories | N:M | `src/models/Activity.ts` (categories array of ObjectId) |
| User → Trips | 1:N | `src/models/Trip.ts` (user field) |
| Trip → TripDestinations | 1:N | `src/models/TripDestination.ts` |
| TripDestination → ItineraryDays | 1:N | `src/models/ItineraryDay.ts` |
| ItineraryDay → ItineraryActivities | 1:N | `src/models/ItineraryActivity.ts` |
| User → FavoriteDestinations | 1:N | `src/models/FavoriteDestination.ts` |
| User → UserPreference | 1:1 | `src/models/UserPreference.ts` |

**What to say**: "The deepest nesting is User → Trip → TripDestination → ItineraryDay → ItineraryActivity — 5 levels of relationships, all linked by ObjectId references in MongoDB."

---

### 3. Data Collection — Real Data

**What to say**: "The database is seeded with real-world data: 250 countries from the REST Countries API, 30 curated destinations, 100+ activities, and risk alerts."

#### Where to show it:
- **Seed script entry**: `src/seeds/index.ts`
- **Country seeder** (fetches from REST Countries API): `src/seeds/seedCountries.ts`
- **Static seed data**: `src/seeds/data/` folder:
  - `destinations.json` — 30 real destinations with GPS coordinates, budgets, descriptions
  - `activities.json` — 100+ activities with durations, costs, types
  - `categories.json` — 8 categories (Adventure, Culture, Food, etc.)
  - `riskAlerts.json` — Sample risk alerts for various countries

**How to run**: `npm run seed`

---

### 4. GraphQL API

#### 4a. Schema & Types

**What to say**: "I used a schema-first approach. The schema is split across 12 `.graphql` files, with a custom `DateTime` scalar, 13 enums, and a custom `@auth` directive."

#### Where to show it:
- **All schema files**: `src/schema/typeDefs/`
- **Root types + scalars + enums + directive**: `src/schema/typeDefs/base.graphql`
  - Line 2: `scalar DateTime`
  - Line 18: `directive @auth(requires: UserRole = USER) on FIELD_DEFINITION`
  - Lines 21–119: All 13 enums
  - Lines 121–135: Pagination types (Relay spec)
- **Schema merging**: `src/schema/index.ts` — uses `@graphql-tools/load-files` + `@graphql-tools/merge`

**Key types to highlight**:
| Type | File | What it shows |
|---|---|---|
| `Country` | `country.graphql` | Basic entity with Connection type |
| `Destination` | `destination.graphql` | Computed fields (`weather`, `travelScore`) |
| `Activity` | `activity.graphql` | Filters, inputs, CRUD mutations |
| `Trip` | `trip.graphql` | Full CRUD + ownership cascade |

---

#### 4b. Queries

**What to say**: "I have 8 queries — 4 public and 4 protected. The public ones let anyone browse destinations and countries. The protected ones require authentication to access personal data."

#### Where to show it:

| Query | Schema File | Resolver File |
|---|---|---|
| `countries(filter, pagination, sort)` | `country.graphql` line 50 | `resolvers/queries/country.queries.ts` |
| `country(id, code)` | `country.graphql` line 57 | `resolvers/queries/country.queries.ts` |
| `destinations(filter, pagination, sort)` | `destination.graphql` line 96 | `resolvers/queries/destination.queries.ts` |
| `destination(id)` | `destination.graphql` line 103 | `resolvers/queries/destination.queries.ts` |
| `activities(filter, pagination)` | `activity.graphql` line 63 | `resolvers/queries/activity.queries.ts` |
| `activity(id)` | `activity.graphql` line 69 | `resolvers/queries/activity.queries.ts` |
| `categories` | `category.graphql` | `resolvers/queries/activity.queries.ts` |
| `me` | `user.graphql` | `resolvers/queries/user.queries.ts` |
| `myTrips(filter, pagination)` | `trip.graphql` | `resolvers/queries/trip.queries.ts` |
| `trip(id)` | `trip.graphql` | `resolvers/queries/trip.queries.ts` |
| `smartSuggest(input)` | `score.graphql` | `resolvers/queries/suggestions.queries.ts` |

**Demo in Apollo Sandbox** (`http://localhost:4000/graphql`):
```graphql
# Simple query to show
query {
  destinations(pagination: { first: 3 }) {
    edges {
      node {
        name
        country { name region }
        weather { temperature condition suitability }
        travelScore { overall reasoning }
      }
    }
    pageInfo { hasNextPage totalCount }
  }
}
```

---

#### 4c. Mutations

**What to say**: "I have 15 mutations — 6 admin-only for managing content, and 9 user-level for managing personal trips and itineraries. Each mutation validates ownership so users can only modify their own data."

#### Where to show it:

| Mutation | Auth | Resolver File |
|---|---|---|
| `createDestination` | ADMIN | `resolvers/mutations/destination.mutations.ts` |
| `updateDestination` | ADMIN | `resolvers/mutations/destination.mutations.ts` |
| `deleteDestination` | ADMIN | `resolvers/mutations/destination.mutations.ts` |
| `createActivity` | ADMIN | `resolvers/mutations/activity.mutations.ts` |
| `updateActivity` | ADMIN | `resolvers/mutations/activity.mutations.ts` |
| `deleteActivity` | ADMIN | `resolvers/mutations/activity.mutations.ts` |
| `updateProfile` | USER | `resolvers/mutations/user.mutations.ts` |
| `updatePreferences` | USER | `resolvers/mutations/user.mutations.ts` |
| `toggleFavorite` | USER | `resolvers/mutations/user.mutations.ts` |
| `createTrip` | USER | `resolvers/mutations/trip.mutations.ts` |
| `updateTrip` | USER | `resolvers/mutations/trip.mutations.ts` |
| `deleteTrip` | USER | `resolvers/mutations/trip.mutations.ts` |
| `addTripDestination` | USER | `resolvers/mutations/trip.mutations.ts` |
| `updateTripDestination` | USER | `resolvers/mutations/trip.mutations.ts` |
| `removeTripDestination` | USER | `resolvers/mutations/trip.mutations.ts` |

**Demo in Apollo Sandbox** (needs auth token):
```graphql
mutation {
  createTrip(input: {
    name: "Demo Trip"
    startDate: "2026-07-01"
    endDate: "2026-07-15"
    totalBudget: 2000
    currency: "EUR"
  }) {
    id
    name
    status
  }
}
```

---

#### 4d. Subscriptions

**What to say**: "I have 4 WebSocket subscriptions using the `graphql-ws` protocol. They let the server push real-time updates to connected clients — for weather changes, score updates, risk alerts, and trip status changes."

#### Where to show it:
- **Schema**: `src/schema/typeDefs/subscription.graphql`
- **Resolvers**: `src/resolvers/subscriptions/`
  - `weather.subscriptions.ts` — filtered by `destinationId`
  - `score.subscriptions.ts` — filtered by `destinationId`
  - `risk.subscriptions.ts` — global broadcast
  - `trip.subscriptions.ts` — global broadcast
- **PubSub event bus**: `src/pubsub.ts` — defines 4 event channels
- **Where events are published**:
  - Weather: `src/services/weatherService.ts` line ~158 (`pubsub.publish(EVENTS.WEATHER_UPDATED, ...)`)
  - Score: `src/services/travelScoreService.ts` (publishes after computation)
- **WebSocket server setup**: `src/server.ts` lines 31–64

**Demo in Apollo Sandbox**:
1. Open the **Subscription** tab
2. Run:
```graphql
subscription {
  riskAlertPublished {
    title
    severity
    description
  }
}
```
3. It will show "Listening..." — the subscription is active and waiting for events.

---

## Phase 2 — Security & Extras

---

### 1. Security: Auth0 (Advanced Option)

**What to say**: "I chose the advanced option — Auth0 as an external identity server. Users authenticate via Auth0 (email/password or Google), receive a JWT, and send it with every request. The server verifies the JWT signature against Auth0's public keys, extracts the user's role, and enforces role-based access control with a custom `@auth` directive."

#### Where to show it:

| Component | File | What it does |
|---|---|---|
| **JWT verification** | `src/middleware/auth.ts` | Extracts token from `Authorization` header, fetches Auth0 JWKS keys, verifies RS256 signature |
| **`@auth` directive** | `src/middleware/authDirective.ts` | Schema directive transformer — wraps resolvers with role checks |
| **Directive definition** | `src/schema/typeDefs/base.graphql` line 18 | `directive @auth(requires: UserRole = USER)` |
| **User sync** | `src/services/userSync.ts` | Auto-creates/updates MongoDB user on first authenticated request |
| **Usage in schema** | Any `.graphql` file | `@auth(requires: USER)` or `@auth(requires: ADMIN)` on field definitions |
| **Context creation** | `src/server.ts` lines 106–121 | Attaches `user` and `dbUser` to GraphQL context per request |
| **Env config** | `src/config/env.ts` | `AUTH0_DOMAIN` and `AUTH0_AUDIENCE` |

**How to explain the flow**:
1. Client sends `Authorization: Bearer <jwt>` header
2. `auth.ts` verifies the token using Auth0's JWKS public keys (cached by `jwks-rsa`)
3. Extracts `{ sub, email, role }` from JWT claims
4. `userSync.ts` upserts the user into MongoDB
5. Both `user` (JWT claims) and `dbUser` (MongoDB document) are placed in GraphQL context
6. When a field has `@auth(requires: ADMIN)`, `authDirective.ts` checks `context.user.role` before allowing the resolver to run

---

### 2. Extra: Pagination ✅

**What to say**: "I implemented cursor-based pagination following the Relay Connection specification. It uses Base64-encoded MongoDB `_id` as cursors, which is more robust than offset-based pagination."

#### Where to show it:
- **Shared pagination types**: `src/schema/typeDefs/base.graphql` lines 121–135 (`PageInfo`, `PaginationInput`)
- **Pagination utility**: `src/utils/pagination.ts` — cursor encode/decode, `+1 trick` for `hasNextPage`
- **Used in every list query**: `country.queries.ts`, `destination.queries.ts`, `activity.queries.ts`, `trip.queries.ts`
- **Connection types**: Each entity has `XConnection` + `XEdge` types (e.g., `DestinationConnection`)

**Demo**:
```graphql
# Get first 2 results
query { destinations(pagination: { first: 2 }) {
  edges { cursor node { name } }
  pageInfo { hasNextPage endCursor totalCount }
}}

# Get next page using endCursor
query { destinations(pagination: { first: 2, after: "<endCursor>" }) {
  edges { node { name } }
  pageInfo { hasNextPage endCursor }
}}
```

---

### 3. Extra: Filtering ✅

**What to say**: "Every list query supports filtering via input types. You can filter destinations by climate, budget range, country, or text search. Countries can be filtered by region and risk level."

#### Where to show it:
- **Filter input types**:
  - `destination.graphql` lines 47–54: `DestinationFilter` (search, countryId, climate, budget range, bestSeason)
  - `country.graphql` lines 31–36: `CountryFilter` (search, region, subregion, riskLevel)
  - `activity.graphql` lines 28–35: `ActivityFilter` (search, destinationId, categoryId, type, maxDuration, maxCost)
- **Filter logic in resolvers**: `resolvers/queries/destination.queries.ts` — builds MongoDB `$match` from filter input

**Demo**:
```graphql
query {
  destinations(filter: { climate: TROPICAL, maxBudget: 80 }, pagination: { first: 5 }) {
    edges { node { name avgBudgetPerDay climate country { name } } }
    pageInfo { totalCount }
  }
}
```

---

### 4. Extra: Sorting ✅

**What to say**: "Countries and destinations support sorting by specific fields — for example you can sort countries by population or risk level, and destinations by name or budget."

#### Where to show it:
- **Sort types**: `country.graphql` lines 38–47 (`CountrySortField`, `CountrySortInput`), `destination.graphql` lines 56–64
- **Sort logic**: handled in query resolvers, translated to MongoDB `.sort()`

**Demo**:
```graphql
query {
  countries(sort: { field: POPULATION, direction: DESC }, pagination: { first: 5 }) {
    edges { node { name population region } }
  }
}
```

---

### 5. Extra: Client Interface (React App) ✅

**What to say**: "I built a complete React frontend with Mantine UI framework, Apollo Client for GraphQL, and Auth0 for login."

#### Where to show it:
- **Project root**: `gnovia-client/`
- **Apollo Client + WebSocket setup**: `src/lib/apollo.tsx` — split link: HTTP for queries, WS for subscriptions
- **Auth0 integration**: `src/config/auth0.ts` + `src/main.tsx`
- **GraphQL operations**: `src/graphql/queries.ts` + `src/graphql/mutations.ts`
- **Pages**:

| Page | File | What it does |
|---|---|---|
| Home | `src/pages/Home.tsx` | Landing page with interactive globe |
| Explore | `src/pages/Explore.tsx` | Browse destinations with filters |
| Destination Detail | `src/pages/Destination.tsx` | Weather, score, activities, map |
| My Trips | `src/pages/Trips.tsx` | User's trips list, create trip |
| Trip Detail | `src/pages/TripDetail.tsx` | Full itinerary builder |
| Smart Suggest | `src/pages/Suggest.tsx` | AI-powered recommendations |
| Profile | `src/pages/Profile.tsx` | User settings, preferences |
| Admin Dashboard | `src/pages/admin/AdminDashboard.tsx` | CRUD for destinations/activities |

**Demo**: Run `npm run dev` in `gnovia-client/` and open `http://localhost:5173`

---

### 6. Extra: API Documentation ✅

**What to say**: "I wrote 9 detailed documentation files covering architecture, data model, schema, authentication, intelligence layer, real-time subscriptions, performance, API reference with examples, and the setup guide."

#### Where to show it:
- **Documentation folder**: `gnovia-api/documentation/`
  - `01-architecture.md` — System diagrams, tech stack, request lifecycle
  - `02-data-model.md` — ER diagram, all 14 entity tables
  - `03-graphql-schema.md` — Schema reference, enums, queries, mutations, subscriptions
  - `04-authentication.md` — Auth0 flow diagram, JWT, RBAC, ownership chain
  - `05-intelligence-layer.md` — Weather algorithm, travel score weights, suggestion engine
  - `06-real-time.md` — PubSub system, WebSocket setup, event channels
  - `07-performance.md` — DataLoaders, caching strategy, query security
  - `08-api-reference.md` — Copy-paste query examples for every operation
  - `09-setup-guide.md` — Installation, env vars, seeding, troubleshooting

---

## Bonus Features (Beyond Requirements)

---

### A. Intelligence Layer — Travel Score Algorithm

**What to say**: "I built a travel scoring engine that computes a 0-100 score for every destination based on current weather (30%), country safety (25%), season timing (25%), and budget (20%)."

- **Score service**: `src/services/travelScoreService.ts` — weighted composite algorithm
- **Exposed via**: `Destination.travelScore` computed field → `src/resolvers/types/destination.type.ts`
- **Cached**: `src/models/TravelScore.ts` — 1 hour TTL in MongoDB

---

### B. Live Weather Integration (OpenWeatherMap)

**What to say**: "Each destination shows real-time weather fetched from the OpenWeatherMap API. Results are cached for 30 minutes to avoid redundant API calls."

- **Weather service**: `src/services/weatherService.ts` — fetch, cache, suitability computation
- **Cache model**: `src/models/WeatherData.ts` — MongoDB TTL index (6 hours)
- **Exposed via**: `Destination.weather` computed field → `src/resolvers/types/destination.type.ts`

---

### C. Smart Suggestions Engine

**What to say**: "I built a personalized recommendation engine. It takes user preferences (travel style, budget, climate), filters matching destinations, scores them, and ranks them — like a travel advisor."

- **Service**: `src/services/suggestionsService.ts`
- **Query**: `smartSuggest(input: SmartSuggestInput)` → `src/resolvers/queries/suggestions.queries.ts`
- **Schema**: `src/schema/typeDefs/score.graphql`

---

### D. N+1 Prevention with DataLoaders

**What to say**: "I solved the GraphQL N+1 problem using DataLoaders. Instead of running one database query per relationship per item, DataLoaders batch all lookups into a single query. For example, loading 10 destinations with their countries results in 2 queries instead of 11."

- **All loaders**: `src/dataloaders/` — 12 loaders total
- **Factory (per-request)**: `src/dataloaders/index.ts`
- **Usage example**: `src/resolvers/types/destination.type.ts` — `context.loaders.countryLoader.load(parent.country)`

---

### E. Query Security (Depth Limit + Complexity Limit)

**What to say**: "I protected the API against malicious queries with two validation rules: a depth limit of 10 (prevents infinitely nested queries) and a complexity limit of 20,000 (prevents absurdly expensive queries)."

- **Configured in**: `src/server.ts` lines 69–72
- **Libraries**: `graphql-depth-limit` + `graphql-validation-complexity`

---

### F. Serverless-Ready (Vercel)

**What to say**: "The API can deploy to Vercel as a serverless function. I have a separate entry point that handles cold starts and lazy initialization."

- **Vercel entry**: `api/index.ts`
- **Config**: `vercel.json`

---

### G. GraphQL Codegen

**What to say**: "I use GraphQL Code Generator to auto-generate TypeScript types from the `.graphql` schema files. This ensures type safety between schema and resolvers."

- **Config**: `codegen.ts`
- **Output**: `src/generated/graphql.ts`
- **Run**: `npm run codegen`

---

## Quick Demo Order (Suggested)

Here's a recommended order for a 15-minute demo:

1. **Show the schema** — Open `base.graphql` + `destination.graphql` → "schema-first approach, types, enums, directive"
2. **Run a query in Sandbox** — `destinations` with filter + pagination → shows queries, filtering, pagination, sorting all at once
3. **Show a computed field** — Click into a destination → `weather` and `travelScore` resolve dynamically
4. **Run a mutation** — Create a trip → shows mutations + auth requirement
5. **Show the subscription tab** — Open `riskAlertPublished` → shows real-time capability
6. **Show the auth flow** — Open `auth.ts` + `authDirective.ts` → "JWT verification + directive"
7. **Show the frontend** — Open the React app → Home, Explore, Trip builder
8. **Show documentation** — Flip through the 9 docs → "complete documentation"
9. **Mention bonuses** — "DataLoaders, weather API, travel score, smart suggestions, query security"
