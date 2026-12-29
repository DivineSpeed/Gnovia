# 03 — GraphQL Schema Reference

## Schema Organization

The schema is split across 12 `.graphql` files using a **schema-first** approach:

```
src/schema/typeDefs/
├── base.graphql          # Root types, scalars, directives, shared enums
├── country.graphql       # Country type + queries
├── destination.graphql   # Destination type + CRUD + filters
├── activity.graphql      # Activity type + queries + mutations
├── category.graphql      # Category type
├── user.graphql          # User, UserPreference, favorites
├── trip.graphql          # Trip, TripDestination + CRUD
├── itinerary.graphql     # ItineraryDay, ItineraryActivity
├── risk.graphql          # RiskAlert type
├── weather.graphql       # (Internal cache only — WeatherInfo is in destination.graphql)
├── score.graphql         # TravelScore, SmartSuggest
└── subscription.graphql  # Subscription definitions
```

Files are merged at startup using `@graphql-tools/load-files` and `@graphql-tools/merge`.

---

## Custom Scalars

| Scalar | Description | Format |
|---|---|---|
| `DateTime` | ISO 8601 date-time string | `2026-04-01T08:30:00.000Z` |

---

## Directives

### `@auth(requires: UserRole = USER)`

Applied to field definitions. Enforced via a schema directive transformer that wraps resolvers with role verification.

```graphql
# Anyone can query destinations
destinations(...): DestinationConnection!

# Only authenticated users
me: User! @auth(requires: USER)

# Only admins
createDestination(...): Destination! @auth(requires: ADMIN)
```

---

## Enums

| Enum | Values |
|---|---|
| `UserRole` | `USER`, `ADMIN` |
| `Climate` | `TROPICAL`, `DRY`, `TEMPERATE`, `CONTINENTAL`, `POLAR` |
| `TripStatus` | `PLANNING`, `UPCOMING`, `ACTIVE`, `COMPLETED`, `CANCELLED` |
| `TransportMode` | `FLIGHT`, `TRAIN`, `BUS`, `CAR`, `FERRY`, `OTHER` |
| `ItineraryActivityStatus` | `PLANNED`, `CONFIRMED`, `SKIPPED` |
| `ActivityType` | `OUTDOOR`, `INDOOR`, `BOTH` |
| `WeatherCondition` | `CLEAR`, `CLOUDS`, `RAIN`, `DRIZZLE`, `THUNDERSTORM`, `SNOW`, `MIST`, `FOG` |
| `WeatherSuitability` | `GREAT`, `GOOD`, `FAIR`, `POOR` |
| `RiskLevel` | `LOW`, `MODERATE`, `HIGH`, `CRITICAL` |
| `TravelStyle` | `ADVENTURE`, `RELAX`, `CULTURE`, `MIXED` |
| `BudgetRange` | `BUDGET`, `MODERATE`, `LUXURY` |
| `PreferredClimate` | `TROPICAL`, `DRY`, `TEMPERATE`, `CONTINENTAL`, `POLAR`, `ANY` |
| `RiskAlertType` | `HEALTH`, `SAFETY`, `NATURAL` |
| `SortDirection` | `ASC`, `DESC` |
| `DestinationSortField` | `NAME`, `BUDGET` |
| `CountrySortField` | `NAME`, `POPULATION`, `RISK_LEVEL` |

---

## Queries

### Public (No Auth Required)

| Query | Arguments | Returns | Description |
|---|---|---|---|
| `countries` | `filter`, `pagination`, `sort` | `CountryConnection!` | List countries with pagination |
| `country(id)` | `id: ID!` | `Country` | Get country by ID |
| `destinations` | `filter`, `pagination`, `sort` | `DestinationConnection!` | List destinations with filtering |
| `destination(id)` | `id: ID!` | `Destination` | Get destination by ID |
| `activities` | `filter`, `pagination`, `sort` | `ActivityConnection!` | List activities |
| `activity(id)` | `id: ID!` | `Activity` | Get activity by ID |
| `categories` | none | `[Category!]!` | List all categories |

### Protected (`@auth(requires: USER)`)

| Query | Arguments | Returns | Description |
|---|---|---|---|
| `me` | none | `User!` | Current authenticated user |
| `myTrips` | `filter`, `pagination` | `TripConnection!` | User's trips |
| `trip(id)` | `id: ID!` | `Trip` | Get specific trip (ownership verified) |
| `smartSuggest` | `input: SmartSuggestInput` | `SmartSuggestResult!` | Personalized destination suggestions |

---

## Mutations

### Admin Only (`@auth(requires: ADMIN)`)

| Mutation | Input | Returns | Description |
|---|---|---|---|
| `createDestination` | `CreateDestinationInput!` | `Destination!` | Add new destination |
| `updateDestination` | `id, UpdateDestinationInput!` | `Destination!` | Update destination |
| `deleteDestination` | `id: ID!` | `Boolean!` | Remove destination |
| `createActivity` | `CreateActivityInput!` | `Activity!` | Add new activity |
| `updateActivity` | `id, UpdateActivityInput!` | `Activity!` | Update activity |
| `deleteActivity` | `id: ID!` | `Boolean!` | Remove activity |

### User (`@auth(requires: USER)`)

| Mutation | Input | Returns | Description |
|---|---|---|---|
| `updateProfile` | `UpdateProfileInput!` | `User!` | Update display name, avatar |
| `updatePreferences` | `UpdatePreferencesInput!` | `UserPreference!` | Set travel preferences |
| `toggleFavorite` | `destinationId: ID!` | `FavoriteToggleResult!` | Toggle destination favorite |
| `createTrip` | `CreateTripInput!` | `Trip!` | Create new trip |
| `updateTrip` | `id, UpdateTripInput!` | `Trip!` | Update trip details |
| `deleteTrip` | `id: ID!` | `Boolean!` | Delete trip (cascading) |
| `addTripDestination` | `tripId, AddTripDestinationInput!` | `TripDestination!` | Add destination to trip |
| `updateTripDestination` | `id, UpdateTripDestinationInput!` | `TripDestination!` | Update trip destination |
| `removeTripDestination` | `id: ID!` | `Boolean!` | Remove destination from trip |
| `addItineraryDay` | `tripDestinationId, AddItineraryDayInput!` | `ItineraryDay!` | Add day to itinerary |
| `updateItineraryDay` | `id, UpdateItineraryDayInput!` | `ItineraryDay!` | Update day |
| `removeItineraryDay` | `id: ID!` | `Boolean!` | Remove day |
| `addItineraryActivity` | `itineraryDayId, AddItineraryActivityInput!` | `ItineraryActivity!` | Schedule activity |
| `updateItineraryActivity` | `id, UpdateItineraryActivityInput!` | `ItineraryActivity!` | Update activity |
| `removeItineraryActivity` | `id: ID!` | `Boolean!` | Remove activity |

---

## Subscriptions (WebSocket)

| Subscription | Arguments | Returns | Description |
|---|---|---|---|
| `weatherUpdated` | `destinationId: ID!` | `WeatherInfo!` | Live weather updates for a destination |
| `travelScoreUpdated` | `destinationId: ID!` | `TravelScore!` | Live score updates |
| `riskAlertPublished` | none | `RiskAlert!` | Global risk alert feed |
| `tripStatusChanged` | none | `Trip!` | User's trip status changes |

---

## Computed Fields (Type-Level Resolvers)

These fields are **not stored in the database** — they are computed on-the-fly by type resolvers:

| Parent Type | Field | Computed From |
|---|---|---|
| `Destination` | `country` | DataLoader → Country collection |
| `Destination` | `activities` | DataLoader → Activity collection |
| `Destination` | `weather` | WeatherService → OpenWeatherMap API (cached) |
| `Destination` | `travelScore` | TravelScoreService → weighted algorithm (cached) |
| `User` | `preferences` | DataLoader → UserPreference collection |
| `User` | `favorites` | DataLoader → FavoriteDestination + Destination |
| `Trip` | `destinations` | DataLoader → TripDestination collection |
| `TripDestination` | `days` | DataLoader → ItineraryDay collection |
| `ItineraryDay` | `activities` | DataLoader → ItineraryActivity collection |

---

## Pagination

All list queries use **cursor-based pagination** (Relay specification):

```graphql
type DestinationConnection {
  edges: [DestinationEdge!]!
  pageInfo: PageInfo!
}

type DestinationEdge {
  cursor: String!     # Base64-encoded MongoDB _id
  node: Destination!
}

type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
  totalCount: Int!
}

input PaginationInput {
  first: Int      # Forward pagination: get first N items
  after: String   # After this cursor
  last: Int       # Backward pagination: get last N items
  before: String  # Before this cursor
}
```
