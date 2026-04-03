# 05 — Intelligence Layer

## Overview

The intelligence layer is Gnovia's core differentiator — it transforms raw data (weather, risk levels, seasonality, budget) into **actionable travel insights**. It consists of three interconnected services:

```
┌────────────────────────────────────────────────────┐
│               SMART SUGGESTIONS                     │
│  "Where should I go based on my preferences?"       │
│                                                    │
│  1. Filter destinations by user preferences         │
│  2. Compute travel score for each candidate         │
│  3. Rank by score, attach human-readable reasoning  │
│  4. Return top N results                            │
└──────────────────────┬─────────────────────────────┘
                       │ depends on
         ┌─────────────┴──────────────┐
         ▼                            ▼
┌──────────────────┐     ┌──────────────────────┐
│  TRAVEL SCORE    │     │  WEATHER SERVICE      │
│  (0–100 rating)  │     │  (OpenWeatherMap)     │
│                  │     │                       │
│  30% weather     │────>│  Fetch current weather│
│  25% safety      │     │  Cache 30 min in DB   │
│  25% season      │     │  Compute suitability  │
│  20% budget      │     │                       │
└──────────────────┘     └───────────────────────┘
```

---

## 1. Weather Service (`src/services/weatherService.ts`)

### Purpose
Provides real-time weather data for any destination using its GPS coordinates (lat/lng).

### Data Source
**OpenWeatherMap API** — Current Weather Data endpoint (`/data/2.5/weather`)

### Caching Strategy

```
Client requests weather for "Paris" (lat: 48.85, lng: 2.35)
  │
  ├─── Cache Hit? (MongoDB: fetchedAt < 30 minutes ago)
  │      └── YES → Return cached data immediately
  │
  └─── Cache Miss
         ├── Fetch from OpenWeatherMap API
         ├── Map OWM condition to internal enum (Clear → CLEAR, Rain → RAIN, etc.)
         ├── Compute suitability score (GREAT/GOOD/FAIR/POOR)
         ├── Upsert to WeatherData collection
         ├── Publish WEATHER_UPDATED event (subscriptions)
         └── Return fresh data
```

### Suitability Algorithm

The suitability rating starts at 100 and deducts points:

| Factor | Condition | Penalty |
|---|---|---|
| **Temperature** | < 5°C or > 40°C | −40 |
| | < 10°C or > 35°C | −20 |
| | < 15°C or > 30°C | −5 |
| **Weather** | Clear | 0 |
| | Clouds | −5 |
| | Mist | −15 |
| | Fog | −20 |
| | Drizzle | −25 |
| | Snow | −30 |
| | Rain | −35 |
| | Thunderstorm | −50 |
| **Wind** | > 15 m/s | −20 |
| | > 10 m/s | −10 |

**Final rating**: ≥80 → GREAT, ≥60 → GOOD, ≥40 → FAIR, <40 → POOR

---

## 2. Travel Score (`src/services/travelScoreService.ts`)

### Purpose
Computes a **0–100 travel score** that objectively ranks how good a destination is to visit *right now*.

### Algorithm — Weighted Composite

```
Overall Score = (Weather × 0.30) + (Safety × 0.25) + (Season × 0.25) + (Budget × 0.20)
```

#### Component Breakdown

**Weather Score (30% weight)**
| Suitability | Score |
|---|---|
| GREAT | 95 |
| GOOD | 75 |
| FAIR | 50 |
| POOR | 25 |

**Safety Score (25% weight)**
| Country Risk Level | Base Score |
|---|---|
| LOW | 95 |
| MODERATE | 65 |
| HIGH | 35 |
| CRITICAL | 10 |

*Active risk alerts* further reduce the safety score by 15 points each (minimum 10).

**Season Score (25% weight)**
| Condition | Score |
|---|---|
| Currently in best season | 95 |
| Year-round destination | 95 |
| Off-season | 40 |

Season detection maps current month to Spring/Summer/Fall/Winter and compares against the destination's `bestSeason` field.

**Budget Score (20% weight)**
| Daily Budget (USD) | Score | Label |
|---|---|---|
| ≤ $50 | 95 | Very budget-friendly |
| ≤ $100 | 80 | Moderately priced |
| ≤ $150 | 60 | Mid-range |
| ≤ $200 | 40 | Premium |
| > $200 | 25 | Luxury-priced |

### Reasoning Engine

Each component generates a human-readable explanation:

```json
"reasoning": [
  "Weather is good (light intensity shower rain, 12°C)",
  "Country risk level: LOW (safety: 95/100)",
  "1 active risk alert(s) affecting score",
  "Great timing! Best season: Spring, Fall",
  "Mid-range budget destination"
]
```

### Caching
Scores are cached in the `TravelScore` collection for **1 hour** to avoid redundant API calls and recomputation.

---

## 3. Smart Suggestions (`src/services/suggestionsService.ts`)

### Purpose
Generates **personalized destination recommendations** based on user preferences, ranked by travel score.

### Algorithm Flow

```
1. LOOKUP  → Find user's MongoDB document by auth0Id
2. MERGE   → Combine saved preferences with query overrides
3. FILTER  → Build destination query from preferences:
             • Climate preference (e.g., TROPICAL)
             • Budget range (BUDGET: ≤$60, MODERATE: ≤$150, LUXURY: any)
4. FETCH   → Get up to 30 candidate destinations (with populated country)
5. SCORE   → Compute travel score for each candidate
6. REASON  → Generate match explanations:
             • "Matches your TROPICAL climate preference"
             • "Fits your MODERATE budget range ($30/day)"
             • "Compatible with ADVENTURE travel style"
7. SORT    → Order by overall score descending
8. RANK    → Assign rank 1..N, return top N (default: 5)
```

### Input Parameters

```graphql
input SmartSuggestInput {
  startDate: DateTime      # (future use) Trip date range
  endDate: DateTime        # (future use) Trip date range
  travelStyle: TravelStyle # Override saved preference
  budgetRange: BudgetRange # Override saved preference
  preferredClimate: PreferredClimate # Override saved preference
  limit: Int               # Number of results (default: 5)
}
```

### Priority: Query overrides > Saved preferences > Defaults

If the user passes `travelStyle: RELAX` in the query, it overrides their saved ADVENTURE preference for this request only.

### Example Output

```json
{
  "suggestions": [
    {
      "rank": 1,
      "reasoning": [
        "Matches your TROPICAL climate preference",
        "Fits your MODERATE budget range ($30/day)",
        "Compatible with ADVENTURE travel style",
        "Weather is great (broken clouds, 27°C)",
        "Country risk level: LOW (safety: 95/100)",
        "Very budget-friendly destination"
      ],
      "destination": { "name": "Hanoi" },
      "score": { "overall": 95, "weatherScore": 95, "safetyScore": 95 }
    }
  ]
}
```
