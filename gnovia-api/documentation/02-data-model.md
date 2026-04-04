# 02 — Data Model

## Entity-Relationship Diagram

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐
│  Country │─1:N─│ Destination  │─1:N─│  Activity    │
│          │     │              │     │              │
│ name     │     │ lat, lng     │     │ name         │
│ code     │     │ climate      │     │ duration     │
│ region   │     │ avgBudget    │     │ estimatedCost│
│ riskLevel│     │ bestSeason   │     │ type         │
└──────────┘     └──────┬───────┘     └──────┬───────┘
      │                 │                    │
      │1:N              │                    │N:M
      ▼                 │                    ▼
┌──────────┐            │             ┌──────────┐
│RiskAlert │            │             │ Category │
│          │            │             │          │
│ type     │            │             │ name     │
│ severity │            │             │ icon     │
│ validFrom│            │             └──────────┘
│ validUntil            │
└──────────┘            │
                        │
        ┌───────────────┼────────────────┐
        │               │                │
        ▼               ▼                ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ WeatherData  │ │ TravelScore  │ │  Favorite    │
│              │ │              │ │  Destination │
│ temp, wind   │ │ overall      │ │              │
│ condition    │ │ weatherScore │ │ user         │
│ suitability  │ │ safetyScore  │ │ destination  │
│ (6hr TTL)    │ │ seasonScore  │ └──────────────┘
└──────────────┘ │              │
                 └──────────────┘

┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   User   │─1:N─│    Trip      │─1:N─│TripDestina-  │─1:N─│ItineraryDay  │
│          │     │              │     │  tion        │     │              │
│ auth0Id  │     │ name         │     │ destination  │     │ dayNumber    │
│ email    │     │ startDate    │     │ arrivalDate  │     │ date         │
│ role     │     │ endDate      │     │ departureDate│     │ notes        │
│          │     │ status       │     │ order        │     │              │
│          │     │ totalBudget  │     │ transportMode│     └──────┬───────┘
│          │     │ currency     │     │              │            │1:N
│          │     └──────────────┘     └──────────────┘            ▼
│          │                                              ┌──────────────┐
│          │─1:1─┌──────────────┐                          │ Itinerary    │
│          │     │UserPreference│                          │  Activity    │
└──────────┘     │              │                          │              │
                 │ travelStyle  │                          │ activity     │
                 │ budgetRange  │                          │ startTime    │
                 │ prefClimate  │                          │ endTime      │
                 │ interests    │                          │ status       │
                 └──────────────┘                          │ notes        │
                                                          └──────────────┘
```

---

## Collection Details

### Core Entities

#### Country
| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String (required, unique) | Country name |
| `code` | String (required, unique) | ISO 3166-1 alpha-2 code |
| `region` | String | Geographic region (e.g., "Europe") |
| `subregion` | String | Subregion (e.g., "Western Europe") |
| `riskLevel` | Enum: LOW, MODERATE, HIGH, CRITICAL | Overall risk assessment |
| `flagUrl` | String | URL to country flag image |
| `capital` | String | Capital city name |
| `languages` | [String] | Spoken languages |
| `currencies` | [String] | Official currencies |
| `population` | Number | Country population |

**Indexes**: `{ name: 1 }`, `{ code: 1 }` (both unique)

#### Destination
| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String (required, unique) | Destination name |
| `country` | ObjectId → Country | Foreign key |
| `lat` | Number (required) | Latitude |
| `lng` | Number (required) | Longitude |
| `description` | String | Free-text description |
| `imageUrl` | String | Hero image URL |
| `photos` | [String] | Gallery image URLs |
| `timezone` | String | IANA timezone (e.g., "Asia/Tokyo") |
| `bestSeason` | String | Recommended travel season |
| `avgBudgetPerDay` | Number | Average daily cost (USD) |
| `climate` | Enum: TROPICAL, DRY, TEMPERATE, CONTINENTAL, POLAR | Climate classification |

**Indexes**: `{ name: 1 }` (unique), `{ country: 1 }`, `{ climate: 1 }`

#### Activity
| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String (required) | Activity name |
| `destination` | ObjectId → Destination | Where this activity is |
| `categories` | [ObjectId → Category] | Activity categories |
| `description` | String | What the activity involves |
| `duration` | Number | Duration in minutes |
| `estimatedCost` | Number | Estimated cost in USD |
| `rating` | Number (0–5) | Activity rating |
| `type` | Enum: OUTDOOR, INDOOR, BOTH | Activity type |
| `imageUrl` | String | Activity image |

**Indexes**: `{ destination: 1 }`, `{ categories: 1 }`

#### Category
| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String (required, unique) | Category name |
| `icon` | String | Emoji icon |

---

### User & Preferences

#### User
| Field | Type | Description |
|---|---|---|
| `auth0Id` | String (required, unique) | Auth0 `sub` claim |
| `email` | String (required) | User email from JWT |
| `displayName` | String | User-chosen display name |
| `avatarUrl` | String | Profile image URL |
| `role` | Enum: USER, ADMIN (default: USER) | RBAC role |

**Note**: Created automatically on first authenticated request via user sync.

#### UserPreference
| Field | Type | Description |
|---|---|---|
| `user` | ObjectId → User (unique) | One preference per user |
| `travelStyle` | Enum: ADVENTURE, RELAX, CULTURE, MIXED | Preferred travel style |
| `budgetRange` | Enum: BUDGET, MODERATE, LUXURY | Budget preference |
| `preferredClimate` | Enum: TROPICAL, DRY, TEMPERATE, CONTINENTAL, POLAR, ANY | Climate preference |
| `interests` | [ObjectId → Category] | Interested categories |
| `dietaryRestrictions` | [String] | Dietary notes |

#### FavoriteDestination
| Field | Type | Description |
|---|---|---|
| `user` | ObjectId → User | Who favorited |
| `destination` | ObjectId → Destination | What was favorited |

**Indexes**: `{ user: 1, destination: 1 }` (unique compound)

---

### Trip Management

#### Trip
| Field | Type | Description |
|---|---|---|
| `user` | String (Auth0 sub) | Trip owner (Auth0 subject claim) |
| `name` | String (required) | Trip title |
| `startDate` | Date (required) | Trip start |
| `endDate` | Date (required) | Trip end |
| `status` | Enum: PLANNING, UPCOMING, ACTIVE, COMPLETED, CANCELLED | Trip lifecycle stage |
| `totalBudget` | Number | Planned budget |
| `currency` | String (default: "USD") | Budget currency |
| `coverImageUrl` | String | Trip cover photo |
| `notes` | String | Trip notes |

#### TripDestination
| Field | Type | Description |
|---|---|---|
| `trip` | ObjectId → Trip | Parent trip |
| `destination` | ObjectId → Destination | Which destination |
| `arrivalDate` | Date | Arrival date |
| `departureDate` | Date | Departure date |
| `order` | Number | Ordering within trip |
| `transportMode` | Enum: FLIGHT, TRAIN, BUS, CAR, FERRY, OTHER | How you get there |

#### ItineraryDay
| Field | Type | Description |
|---|---|---|
| `tripDestination` | ObjectId → TripDestination | Parent destination |
| `date` | Date (required) | Calendar date for this day |
| `dayNumber` | Number (required) | Day ordering |
| `notes` | String | Day-level notes |

#### ItineraryActivity
| Field | Type | Description |
|---|---|---|
| `itineraryDay` | ObjectId → ItineraryDay | Parent day |
| `activity` | ObjectId → Activity | Which activity |
| `startTime` | String | Planned start time |
| `endTime` | String | Planned end time |
| `status` | Enum: PLANNED, CONFIRMED, SKIPPED | Activity status |
| `notes` | String | Activity-level notes |

---

### Intelligence Layer

#### WeatherData (Cache)
| Field | Type | Description |
|---|---|---|
| `destination` | ObjectId → Destination | Which destination |
| `date` | Date | Weather date |
| `temperature` | Number | Current temperature (°C) |
| `feelsLike` | Number | Feels-like temperature (°C) |
| `tempMin` | Number | Minimum temperature (°C) |
| `tempMax` | Number | Maximum temperature (°C) |
| `humidity` | Number | Humidity percentage |
| `condition` | Enum: CLEAR, CLOUDS, RAIN, etc. | Weather condition |
| `description` | String | Human-readable weather description |
| `windSpeed` | Number | Wind speed (m/s) |
| `icon` | String | Full OpenWeatherMap icon URL |
| `suitability` | Enum: GREAT, GOOD, FAIR, POOR | Computed suitability |
| `fetchedAt` | Date | When data was fetched |

**TTL**: App-level cache check expires after 30 minutes (`fetchedAt`). MongoDB TTL index auto-deletes documents after 6 hours as a cleanup backstop.

#### TravelScore (Cache)
| Field | Type | Description |
|---|---|---|
| `destination` | ObjectId → Destination | Which destination |
| `overall` | Number (0–100) | Weighted composite score |
| `weatherScore` | Number | Weather component (30%) |
| `safetyScore` | Number | Safety component (25%) |
| `seasonScore` | Number | Season component (25%) |
| `crowdScore` | Number | Budget component (20%) |
| `reasoning` | [String] | Human-readable explanations |
| `computedAt` | Date | When score was calculated |

**TTL**: Cached entries expire after 1 hour.

#### RiskAlert
| Field | Type | Description |
|---|---|---|
| `country` | ObjectId → Country | Affected country |
| `destination` | ObjectId → Destination (optional) | Affected destination |
| `type` | Enum: HEALTH, SAFETY, NATURAL | Alert category |
| `title` | String | Alert title |
| `description` | String | Alert details |
| `severity` | Enum: LOW, MODERATE, HIGH, CRITICAL | Alert severity |
| `isActive` | Boolean (default: true) | Active status |
| `validFrom` | Date | Start date |
| `validUntil` | Date | End date |
