# 09 — Setup Guide

## Prerequisites

| Requirement | Version | Purpose |
|---|---|---|
| **Node.js** | v20+ | Runtime (ES Modules, native fetch) |
| **npm** | v9+ | Package management |
| **MongoDB** | v6+ (or Atlas M0) | Database |
| **Auth0 Account** | Free tier | Authentication |
| **OpenWeatherMap** | Free tier | Weather API |

---

## 1. Install Dependencies

```bash
cd gnovia-api
npm install
```

---

## 2. Environment Configuration

Copy the example file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Server
PORT=4000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/gnovia

# Auth0
AUTH0_DOMAIN=dev-xxxxx.us.auth0.com
AUTH0_AUDIENCE=https://gnovia-api

# OpenWeatherMap
OPENWEATHER_API_KEY=your_api_key_here
```

### Getting API Keys

#### MongoDB Atlas (Free M0 Cluster)
1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create free M0 cluster
3. Create database user with read/write access
4. Whitelist your IP (or `0.0.0.0/0` for development)
5. Copy connection string → `MONGODB_URI`

#### Auth0
1. Go to [auth0.com](https://auth0.com), create account
2. Create a new **API** (e.g., "Gnovia API")
   - Set identifier (audience): `https://gnovia-api`
3. Create a new **Application** (SPA or Machine-to-Machine for testing)
4. Copy domain → `AUTH0_DOMAIN`
5. Copy API audience → `AUTH0_AUDIENCE`
6. Enable RBAC in API settings, add `role` claim via Auth0 Action:
   ```javascript
   // Auth0 Post-Login Action
   exports.onExecutePostLogin = async (event, api) => {
     const namespace = 'https://gnovia-api/';
     const roles = event.authorization?.roles || [];
     api.accessToken.setCustomClaim(namespace + 'role',
       roles.includes('admin') ? 'ADMIN' : 'USER'
     );
   };
   ```

#### OpenWeatherMap
1. Go to [openweathermap.org/api](https://openweathermap.org/api)
2. Sign up (free)
3. Copy API key → `OPENWEATHER_API_KEY`
4. Free tier: 1,000 calls/day (sufficient for development)

---

## 3. Generate TypeScript Types

```bash
npm run codegen
```

This reads all `.graphql` files and generates `src/generated/graphql.ts` with TypeScript types for all resolvers, inputs, and outputs.

---

## 4. Seed the Database

```bash
npm run seed
```

This populates the database with:
- **250 countries** with flags, regions and codes (dataset from the REST Countries project)
- **29 curated destinations** with descriptions, photos, coordinates, budgets
- **68 activities** across all destinations
- **8 categories** (Adventure, Culture, Food, History, Nature, Nightlife, Shopping, Wellness)
- **Risk alerts** for select countries/destinations

---

## 5. Run the Development Server

```bash
npm run dev
```

Output:
```
[INFO] MongoDB connected: cluster.mongodb.net
[INFO] Gnovia API ready at http://localhost:4000/graphql
[INFO] Subscriptions at ws://localhost:4000/graphql
[INFO] Health check at http://localhost:4000/health
```

The dev server uses `tsx watch` — it automatically restarts on file changes.

---

## 6. Test with Apollo Sandbox

1. Open `http://localhost:4000/graphql` in your browser
2. Apollo Sandbox loads automatically
3. Run a test query:

```graphql
query {
  categories {
    name
    icon
  }
}
```

### Testing Authenticated Queries

1. Get a token from Auth0 (via your SPA app, or use Auth0 Dashboard → API → Test tab)
2. In Apollo Sandbox, go to **Headers** tab
3. Add: `Authorization: Bearer <your_token>`
4. Run:

```graphql
query {
  me {
    email
    role
  }
}
```

---

## Available Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Start development server with hot reload |
| `build` | `npm run build` | Compile TypeScript to JavaScript |
| `start` | `npm start` | Run compiled production build |
| `codegen` | `npm run codegen` | Generate TypeScript types from `.graphql` schema |
| `seed` | `npm run seed` | Seed database with sample data |

---

## Troubleshooting

### "Cannot find module" errors
```bash
npm install          # Reinstall dependencies
npm run codegen      # Regenerate types
```

### "Authentication required" on all queries
- Check `.env` has correct `AUTH0_DOMAIN` and `AUTH0_AUDIENCE`
- Ensure token hasn't expired (Auth0 tokens expire after ~24 hours)
- Verify the token audience matches your API audience

### Weather returns null
- Check `.env` has `OPENWEATHER_API_KEY` set
- Free API keys may take ~10 minutes to activate after creation
- Check the destination has valid `lat`/`lng` coordinates

### MongoDB connection fails
- Check `MONGODB_URI` format: `mongodb+srv://user:pass@host/dbname`
- Ensure your IP is whitelisted in Atlas
- Check network connectivity

### TypeScript compilation errors
```bash
npx tsc --noEmit     # Check for errors without building
```
