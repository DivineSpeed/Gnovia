# 07 — Performance & Security

## DataLoaders (N+1 Prevention)

### The N+1 Problem

Without DataLoaders, querying 10 destinations with their countries would execute:

```
1 query:   SELECT * FROM destinations LIMIT 10       (1 query)
10 queries: SELECT * FROM countries WHERE _id = ?     (1 per destination)
───────────────────────────────────────────────────
Total: 11 database queries for 10 results
```

With **100 destinations**, this becomes **101 queries**. This is the **N+1 problem**.

### The Solution: DataLoader Batching

DataLoader collects all `load(id)` calls during a single event loop tick, then executes **one batched query**:

```
1 query: SELECT * FROM destinations LIMIT 10         (1 query)
1 query: SELECT * FROM countries WHERE _id IN [...]   (1 batched query)
───────────────────────────────────────────────────
Total: 2 database queries for 10 results
```

### Implementation (`src/dataloaders/index.ts`)

```typescript
export function createDataLoaders() {
  return {
    countryLoader: new DataLoader<string, ICountry>(async (ids) => {
      const countries = await Country.find({ _id: { $in: ids } });
      const map = new Map(countries.map(c => [c._id.toString(), c]));
      return ids.map(id => map.get(id) || null);  // Maintain order
    }),
    // ... more loaders
  };
}
```

**Critical detail**: DataLoaders are created **per-request** (in the context factory). This prevents data leaking between users and ensures consistent caching within a single GraphQL operation.

### All DataLoaders

| Loader | Batches | Used By |
|---|---|---|
| `countryLoader` | Country by `_id` | Destination.country |
| `countryByCodeLoader` | Country by `code` | Country queries |
| `destinationLoader` | Destination by `_id` | TripDestination.destination |
| `destinationsByCountryLoader` | Destinations by `country` | Country.destinations |
| `activitiesByDestinationLoader` | Activities by `destination` | Destination.activities |
| `categoryLoader` | Category by `_id` | Activity.categories |
| `preferenceByUserLoader` | UserPreference by `user` | User.preferences |
| `favoritesByUserLoader` | FavoriteDestinations by `user` | User.favorites |
| `tripLoader` | Trip by `_id` | Trip queries |
| `tripDestinationLoader` | TripDestination by `_id` | ItineraryDay.tripDestination |
| `tripDestinationsByTripLoader` | TripDestinations by `trip` | Trip.destinations |
| `itineraryDaysByTripDestLoader` | ItineraryDays by `tripDestination` | TripDestination.days |
| `itineraryActivitiesByDayLoader` | ItineraryActivities by `itineraryDay` | ItineraryDay.activities |

---

## Caching Strategy

### Multi-Layer Cache Architecture

```
┌──────────────────────────────────────────┐
│ Layer 1: DataLoader (per-request)        │
│ Duration: Single GraphQL operation       │
│ Scope: Same ID requested multiple times  │
│         in one query → 1 DB call         │
├──────────────────────────────────────────┤
│ Layer 2: MongoDB TTL Cache               │
│ Weather: 30 minutes                      │
│ Travel Score: 1 hour                     │
│ Scope: Cross-request, automatic expiry   │
├──────────────────────────────────────────┤
│ Layer 3: JWKS Key Cache                  │
│ Duration: ~10 minutes (jwks-rsa default) │
│ Scope: Auth0 public key caching          │
└──────────────────────────────────────────┘
```

### MongoDB TTL Indexes

WeatherData and TravelScore collections use TTL indexes for automatic cache invalidation:

```typescript
// WeatherData model
fetchedAt: { type: Date, default: Date.now }
// App-level cache: re-fetch if fetchedAt > 30 minutes ago
// MongoDB TTL index: auto-delete documents after 6 hours as cleanup backstop
```

---

## Cursor-Based Pagination

### Why Cursor-Based Over Offset-Based?

| Aspect | Offset (`SKIP/LIMIT`) | Cursor (Our Choice) |
|---|---|---|
| Performance | Degrades on deep pages (`SKIP 10000`) | Consistent — uses indexed `_id` |
| Consistency | Duplicates/gaps if data changes between pages | Stable — cursor marks exact position |
| Standard | No standard | Relay Connection Specification |

### Implementation (`src/utils/pagination.ts`)

```typescript
// Cursor = Base64(MongoDB _id)
const cursor = Buffer.from(document._id.toString()).toString('base64');

// Decode: get _id back
const id = Buffer.from(cursor, 'base64').toString('ascii');

// Query: "give me first 10 items AFTER this cursor"
const filter = after ? { _id: { $gt: decodedAfterId } } : {};
const results = await Model.find(filter).sort({ _id: 1 }).limit(first + 1);

// +1 trick: if we get 11 results for first=10, hasNextPage = true
const hasNextPage = results.length > first;
```

---

## Query Security

### Depth Limiting

Prevents deeply nested queries that could cause exponential resolver execution:

```typescript
import depthLimit from 'graphql-depth-limit';

validationRules: [
  depthLimit(10),  // Max 10 levels of nesting
]
```

**Example**: A query nesting `destination → country → destinations → country → ...` 11 levels deep is rejected with:

```json
{
  "message": "'' exceeds maximum operation depth of 10",
  "extensions": { "code": "GRAPHQL_VALIDATION_FAILED" }
}
```

### Complexity Limiting

Assigns a cost to each field and rejects queries that exceed the budget:

```typescript
import { createComplexityLimitRule } from 'graphql-validation-complexity';

validationRules: [
  createComplexityLimitRule(20000),  // Max complexity score
]
```

**Default field costs**: Scalar fields = 1, object fields = higher. List fields multiply by expected count.

### Combined Defense

```
┌─────────────────────────────────────────────┐
│ Incoming Query                               │
├──────────────────────────────────────────────┤
│ ✅ Step 1: Parse GraphQL syntax              │
│ ✅ Step 2: Validate against schema           │
│ ✅ Step 3: Check depth ≤ 10                  │
│ ✅ Step 4: Check complexity ≤ 20000          │
│ ✅ Step 5: Check @auth directive             │
│ ✅ Step 6: Execute resolvers                 │
└──────────────────────────────────────────────┘
```

---

## Error Handling

### Error Classification

| Error Type | Code | HTTP Status | When |
|---|---|---|---|
| `AuthenticationError` | `UNAUTHENTICATED` | 401 | No token or invalid token |
| `ForbiddenError` | `FORBIDDEN` | 403 | Insufficient role |
| `NotFoundError` | `NOT_FOUND` | 404 | Entity doesn't exist |
| `ValidationError` | `BAD_USER_INPUT` | 400 | Invalid input data |
| Internal errors | `INTERNAL_SERVER_ERROR` | 500 | Unhandled exceptions |

### Production Error Sanitization

In production, internal errors are stripped of stack traces:

```typescript
formatError: (formattedError) => {
  if (env.NODE_ENV === 'production' && !formattedError.extensions?.code) {
    return {
      message: 'Internal server error',
      extensions: { code: 'INTERNAL_SERVER_ERROR' }
    };
  }
  return formattedError;
},
```

This prevents leaking internal file paths, library versions, and database structure to external clients.
