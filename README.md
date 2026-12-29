<p align="center">
  <img src="gnovia-client/public/logo.png" alt="Gnovia" width="340">
</p>

<p align="center"><strong>A travel planner that tells you where to go right now, by combining live weather, safety, season and budget into one score.</strong></p>

<p align="center"><a href="https://gnovia-beta.vercel.app/"><strong>Open the live site</strong></a></p>

<p align="center">
  <img src="https://img.shields.io/badge/GraphQL-Apollo_Server_4-E10098?logo=graphql&logoColor=white" alt="GraphQL">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/Auth0-roles-EB5424?logo=auth0&logoColor=white" alt="Auth0">
  <img src="https://img.shields.io/badge/Mantine-9-339AF0?logo=mantine&logoColor=white" alt="Mantine">
</p>

![Gnovia home page with the destinations on a 3D globe](docs/images/home.jpg)

## Highlights

- **A score with its reasons:** each destination gets a mark out of 100, with a plain explanation such as "Off-season" or "2 active risk alerts".
- **Personal suggestions:** Gnovia ranks destinations that match your budget and preferred climate, and says why each one was chosen.
- **Trip planner:** build a trip with several destinations, then plan each day activity by activity.
- **3D globe:** explore the destinations on an interactive globe.
- **Admin area:** manage destinations and activities.

## The travel score

![How the travel score is calculated: weather 30%, safety 25%, season 25%, budget 20%](docs/images/travel-score.svg)

Each destination page shows the live weather and the detail behind the score:

![Bangkok page: 27 degrees, clear sky and a travel score of 95 out of 100](docs/images/destination.jpg)

| Explore all destinations | Featured on the home page |
|---|---|
| ![Explore page with Paris, Barcelona and Rome](docs/images/explore.jpg) | ![Featured destinations: Bangkok, Cairo and Queenstown](docs/images/featured.jpg) |

## Architecture

![Architecture: a React app talks to an Apollo GraphQL server connected to Auth0, MongoDB and OpenWeatherMap](docs/images/architecture.svg)

## What makes the API solid

| Feature | What it does |
|---|---|
| **DataLoaders** | groups database reads: 10 destinations with their countries take 2 queries instead of 11 |
| **`@auth` directive** | protects each field directly in the schema, for users or administrators |
| **Query limits** | refuses requests that are too deep or too expensive |
| **Cursor pagination** | keeps long lists stable, even when data changes |
| **Caching** | weather is kept for 30 minutes and scores for 1 hour, to limit calls to the weather service |
| **Subscriptions** | lets a client follow weather, score, alert and trip updates over WebSocket |
| **Generated types** | the TypeScript types come from the GraphQL schema |

One request returns everything a page needs:

```graphql
query {
  destination(id: "...") {
    name
    country { name riskLevel }
    weather { temperature suitability }
    travelScore { overall reasoning }
    activities { name estimatedCost }
  }
}
```

## Run it

Requires Node.js 20.19 or later, MongoDB, and free accounts on Auth0 and OpenWeatherMap.

**1. Start the API**

```bash
cd gnovia-api
npm install
cp .env.example .env         # fill in your own values
npm run seed                 # countries, destinations, activities and risk alerts
npm run dev                  # http://localhost:4000/graphql
```

**2. Start the web app**

```bash
cd gnovia-client
npm install
cp .env.example .env         # fill in your own values
npm run dev                  # http://localhost:5173
```

The [setup guide](gnovia-api/documentation/09-setup-guide.md) explains how to configure Auth0.

## Documentation

[Architecture](gnovia-api/documentation/01-architecture.md) · [Data model](gnovia-api/documentation/02-data-model.md) · [GraphQL schema](gnovia-api/documentation/03-graphql-schema.md) · [Authentication](gnovia-api/documentation/04-authentication.md) · [Scores and suggestions](gnovia-api/documentation/05-intelligence-layer.md) · [Live updates](gnovia-api/documentation/06-real-time.md) · [Performance](gnovia-api/documentation/07-performance.md) · [API examples](gnovia-api/documentation/08-api-reference.md) · [Web app](gnovia-api/documentation/11-frontend-architecture.md)

## Project structure

```
├── gnovia-api/        GraphQL server: schema, resolvers, models, services, demo data
└── gnovia-client/     React app: explore, trips, suggestions, profile, admin
```
