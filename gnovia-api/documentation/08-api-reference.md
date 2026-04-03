# 08 — API Reference (Query Examples)

> All examples can be run in **Apollo Sandbox** at `http://localhost:4000/graphql`.
> For protected queries, add the header: `Authorization: Bearer <your_auth0_token>`

---

## 1. Countries

### List all countries (paginated)

```graphql
query {
  countries(pagination: { first: 5 }) {
    edges {
      node {
        id
        name
        code
        region
        riskLevel
        safetyIndex
        flagUrl
      }
    }
    pageInfo {
      hasNextPage
      endCursor
      totalCount
    }
  }
}
```

### Get next page

```graphql
query {
  countries(pagination: { first: 5, after: "NjYx..." }) {
    edges {
      node { name }
    }
    pageInfo { hasNextPage endCursor }
  }
}
```

### Filter countries by region

```graphql
query {
  countries(filter: { region: "Europe" }, pagination: { first: 10 }) {
    edges {
      node { name code riskLevel }
    }
  }
}
```

---

## 2. Destinations

### Search destinations

```graphql
query {
  destinations(
    filter: { search: "Par" }
    pagination: { first: 5 }
  ) {
    edges {
      node {
        name
        description
        climate
        avgBudgetPerDay
        bestSeason
        imageUrl
        country { name flagUrl }
      }
    }
  }
}
```

### Filter by climate and budget

```graphql
query {
  destinations(
    filter: { climate: TROPICAL, maxBudget: 100 }
    pagination: { first: 10 }
    sort: { field: BUDGET, direction: ASC }
  ) {
    edges {
      node {
        name
        avgBudgetPerDay
        climate
        country { name }
      }
    }
  }
}
```

### Full destination with weather and score

```graphql
query {
  destination(id: "destination_id_here") {
    name
    lat
    lng
    description
    imageUrl
    photos
    bestSeason
    avgBudgetPerDay
    climate
    country {
      name
      riskLevel
      safetyIndex
    }
    activities {
      name
      duration
      price
      type
      categories { name icon }
    }
    weather {
      temperature
      feelsLike
      humidity
      condition
      description
      icon
      windSpeed
      suitability
      fetchedAt
    }
    travelScore {
      overall
      weatherScore
      safetyScore
      seasonScore
      crowdScore
      reasoning
      computedAt
    }
  }
}
```

---

## 3. Activities

### List activities with filters

```graphql
query {
  activities(
    filter: { type: OUTDOOR, destinationId: "dest_id" }
    pagination: { first: 10 }
  ) {
    edges {
      node {
        name
        description
        duration
        price
        currency
        type
        imageUrl
        destination { name }
        categories { name icon }
      }
    }
  }
}
```

---

## 4. User Profile (🔒 Requires Auth)

### Get current user

```graphql
query {
  me {
    id
    email
    displayName
    avatarUrl
    role
    preferences {
      travelStyle
      budgetRange
      preferredClimate
      interests { name icon }
      dietaryRestrictions
    }
    favorites {
      name
      imageUrl
      country { name }
    }
  }
}
```

### Update profile

```graphql
mutation {
  updateProfile(input: {
    displayName: "World Explorer"
    avatarUrl: "https://example.com/avatar.jpg"
  }) {
    displayName
    avatarUrl
  }
}
```

### Set travel preferences

```graphql
mutation {
  updatePreferences(input: {
    travelStyle: ADVENTURE
    budgetRange: MODERATE
    preferredClimate: TROPICAL
    interestIds: ["category_id_1", "category_id_2"]
    dietaryRestrictions: ["Vegetarian"]
  }) {
    travelStyle
    budgetRange
    preferredClimate
    interests { name }
  }
}
```

### Toggle favorite destination

```graphql
mutation {
  toggleFavorite(destinationId: "dest_id") {
    isFavorited
    destination { name }
  }
}
```

---

## 5. Trip Management (🔒 Requires Auth)

### Create a trip

```graphql
mutation {
  createTrip(input: {
    name: "Southeast Asia 2026"
    startDate: "2026-06-01"
    endDate: "2026-06-21"
    totalBudget: 3000
    currency: "USD"
    notes: "Three weeks in Southeast Asia"
  }) {
    id
    name
    status
    startDate
    endDate
  }
}
```

### Add destination to trip

```graphql
mutation {
  addTripDestination(
    tripId: "trip_id"
    input: {
      destinationId: "bali_id"
      arrivalDate: "2026-06-01"
      departureDate: "2026-06-07"
      order: 1
      transportMode: FLIGHT
    }
  ) {
    id
    destination { name }
    arrivalDate
    departureDate
    order
  }
}
```

### Build itinerary

```graphql
# Add a day
mutation {
  addItineraryDay(
    tripDestinationId: "trip_dest_id"
    input: { dayNumber: 1, title: "Arrival Day", notes: "Settle in, explore nearby" }
  ) {
    id
    dayNumber
    title
  }
}

# Schedule an activity
mutation {
  addItineraryActivity(
    itineraryDayId: "day_id"
    input: {
      activityId: "activity_id"
      startTime: "09:00"
      endTime: "12:00"
      status: PLANNED
      notes: "Book in advance"
    }
  ) {
    id
    activity { name }
    startTime
    endTime
    status
  }
}
```

### View full trip with nested itinerary

```graphql
query {
  trip(id: "trip_id") {
    name
    status
    startDate
    endDate
    totalBudget
    currency
    destinations {
      destination { name country { name } }
      arrivalDate
      departureDate
      transportMode
      days {
        dayNumber
        title
        notes
        activities {
          activity { name duration price }
          startTime
          endTime
          status
        }
      }
    }
  }
}
```

### Delete trip (cascading)

```graphql
mutation {
  deleteTrip(id: "trip_id")
}
```

> This cascades: Trip → TripDestinations → ItineraryDays → ItineraryActivities

---

## 6. Smart Suggestions (🔒 Requires Auth)

### Based on saved preferences

```graphql
query {
  smartSuggest(input: { limit: 5 }) {
    generatedAt
    suggestions {
      rank
      reasoning
      destination {
        name
        climate
        avgBudgetPerDay
        imageUrl
        country { name flagUrl }
      }
      score {
        overall
        weatherScore
        safetyScore
        seasonScore
        crowdScore
      }
    }
  }
}
```

### Override preferences for this query

```graphql
query {
  smartSuggest(input: {
    travelStyle: RELAX
    budgetRange: LUXURY
    preferredClimate: TEMPERATE
    limit: 3
  }) {
    suggestions {
      rank
      destination { name }
      score { overall }
      reasoning
    }
  }
}
```

---

## 7. Subscriptions (WebSocket)

### Listen for weather updates

```graphql
subscription {
  weatherUpdated(destinationId: "dest_id") {
    temperature
    condition
    suitability
    fetchedAt
  }
}
```

### Listen for risk alerts

```graphql
subscription {
  riskAlertPublished {
    title
    severity
    description
  }
}
```

---

## Error Response Examples

### Unauthenticated

```json
{
  "errors": [{
    "message": "Authentication required",
    "extensions": { "code": "UNAUTHENTICATED" }
  }]
}
```

### Depth limit exceeded

```json
{
  "errors": [{
    "message": "'' exceeds maximum operation depth of 10",
    "extensions": { "code": "GRAPHQL_VALIDATION_FAILED" }
  }]
}
```

### Not found

```json
{
  "errors": [{
    "message": "Trip not found",
    "extensions": { "code": "NOT_FOUND" }
  }]
}
```
