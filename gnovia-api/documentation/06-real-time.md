# 06 — Real-Time Subscriptions

## Overview

Gnovia implements **GraphQL Subscriptions** using WebSockets, enabling the server to push live updates to connected clients. This is the third operation type in GraphQL, alongside Queries and Mutations.

```
┌─────────────────────────────────────────────────┐
│                   SERVER                         │
│                                                 │
│  ┌──────────┐   publishes    ┌──────────────┐   │
│  │ Weather  │──────────────>│   PubSub      │   │
│  │ Service  │               │   (In-Memory) │   │
│  └──────────┘               │               │   │
│  ┌──────────┐   publishes   │  Event Bus    │   │
│  │ Score    │──────────────>│               │   │
│  │ Service  │               │  4 Channels:  │   │
│  └──────────┘               │  • WEATHER    │   │
│                             │  • SCORE      │   │
│                             │  • RISK       │   │
│                             │  • TRIP       │   │
│                             └──────┬────────┘   │
│                                    │ delivers   │
│                              ┌─────▼─────┐      │
│                              │ WebSocket │      │
│                              │ Server    │      │
│                              │ (graphql- │      │
│                              │  ws)      │      │
│                              └─────┬─────┘      │
└────────────────────────────────────┼─────────────┘
                                     │ ws://
                              ┌──────▼──────┐
                              │   CLIENT    │
                              │ (Listening) │
                              └─────────────┘
```

---

## Transport Setup

The server runs **dual transports** on the same port:

| Transport | Protocol | Path | Purpose |
|---|---|---|---|
| HTTP | `http://` | `/graphql` | Queries and Mutations |
| WebSocket | `ws://` | `/graphql` | Subscriptions |

Both are served on `localhost:4000/graphql`. Apollo Sandbox automatically detects the WebSocket endpoint.

---

## PubSub System (`src/pubsub.ts`)

The PubSub (Publish-Subscribe) pattern decouples event publishers from subscribers:

```typescript
import { PubSub } from 'graphql-subscriptions';

export const EVENTS = {
  WEATHER_UPDATED: 'WEATHER_UPDATED',
  TRAVEL_SCORE_UPDATED: 'TRAVEL_SCORE_UPDATED',
  RISK_ALERT_PUBLISHED: 'RISK_ALERT_PUBLISHED',
  TRIP_STATUS_CHANGED: 'TRIP_STATUS_CHANGED',
} as const;

export const pubsub = new PubSub<Record<string, any>>();
```

**Current implementation**: In-memory PubSub (suitable for a single-server deployment).  
**For horizontal scaling**: Replace with Redis PubSub (`graphql-redis-subscriptions`) so events propagate across multiple server instances.

---

## Event Channels

### 1. `WEATHER_UPDATED`

**Triggered when**: Fresh weather data is fetched from OpenWeatherMap (cache miss).

**Published by**: `src/services/weatherService.ts` after successful API call and cache upsert.

```typescript
pubsub.publish(EVENTS.WEATHER_UPDATED, {
  weatherUpdated: { destinationId, data: weatherResult },
});
```

**Subscription**: Filtered by `destinationId` — clients only receive updates for destinations they're watching.

```graphql
subscription {
  weatherUpdated(destinationId: "abc123") {
    temperature
    condition
    suitability
  }
}
```

### 2. `TRAVEL_SCORE_UPDATED`

**Triggered when**: A travel score is freshly computed (cache miss).

**Published by**: `src/services/travelScoreService.ts` after score computation and cache upsert.

**Subscription**: Filtered by `destinationId`.

```graphql
subscription {
  travelScoreUpdated(destinationId: "abc123") {
    overall
    weatherScore
    reasoning
  }
}
```

### 3. `RISK_ALERT_PUBLISHED`

**Triggered when**: A risk alert is created or updated by an admin.

**Subscription**: Global broadcast — all connected clients receive it.

```graphql
subscription {
  riskAlertPublished {
    title
    severity
    description
  }
}
```

### 4. `TRIP_STATUS_CHANGED`

**Triggered when**: A trip's status changes (e.g., PLANNING → UPCOMING).

**Subscription**: Global broadcast (client-side filtering by user).

```graphql
subscription {
  tripStatusChanged {
    id
    name
    status
  }
}
```

---

## Subscription Resolver Pattern

All subscription resolvers follow a consistent pattern using `graphql-subscriptions` v3:

```typescript
import { pubsub, EVENTS } from '../../pubsub';
import { withFilter } from 'graphql-subscriptions';

export const weatherSubscriptions = {
  Subscription: {
    weatherUpdated: {
      // Subscribe: return an async iterable that yields events
      subscribe: withFilter(
        () => pubsub.asyncIterableIterator(EVENTS.WEATHER_UPDATED),
        // Filter: only deliver to clients watching this destination
        (payload, variables) => {
          return payload.weatherUpdated.destinationId === variables.destinationId;
        },
      ),
      // Resolve: extract the data from the event payload
      resolve: (payload) => payload.weatherUpdated.data,
    },
  },
};
```

**Key**: `withFilter` prevents clients from receiving events they didn't subscribe to.

---

## WebSocket Authentication

WebSocket connections authenticate via `connectionParams` (not HTTP headers):

```typescript
// Server-side (server.ts)
const serverCleanup = useServer({
  schema,
  context: async (ctx) => {
    const token =
      ctx.connectionParams?.Authorization ||
      ctx.connectionParams?.authorization ||
      ctx.connectionParams?.token || '';
    
    const user = await authenticateRequest(token);
    const dbUser = user ? await syncUser(user) : null;
    return { loaders: createDataLoaders(), user, dbUser };
  },
}, wsServer);
```

```javascript
// Client-side
const client = createClient({
  url: 'ws://localhost:4000/graphql',
  connectionParams: {
    Authorization: 'Bearer eyJhbGci...'
  },
});
```

---

## Graceful Shutdown

Both HTTP and WebSocket servers are cleanly drained on shutdown:

```typescript
plugins: [
  ApolloServerPluginDrainHttpServer({ httpServer }),
  {
    async serverWillStart() {
      return {
        async drainServer() {
          await serverCleanup.dispose(); // Closes all WS connections
        },
      };
    },
  },
],
```
