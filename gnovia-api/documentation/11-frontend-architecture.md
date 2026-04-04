# Frontend Architecture — Gnovia Client

> **Tech Stack**: React 19 + Vite + TypeScript + Apollo Client 4 + Mantine v9 + Auth0 + Globe.gl

---

## 1. Project Structure

```
gnovia-client/src/
├── main.tsx              # ReactDOM entry — wraps App in StrictMode
├── App.tsx               # Provider tree: Mantine → Auth0 → Apollo → Router
├── routes.tsx            # Route definitions with lazy loading
├── theme.ts              # Mantine theme (colors, fonts, radii, shadows)
├── index.css             # Global styles, animations, glassmorphism
│
├── config/
│   └── auth0.ts          # Auth0 env variables (domain, clientId, audience)
│
├── lib/
│   └── apollo.tsx        # Apollo Client setup (HTTP + WebSocket split link)
│
├── layouts/
│   └── AppLayout.tsx     # Shell: header, sidebar (mobile), footer
│
├── graphql/
│   ├── queries.ts        # All GraphQL query operations (11 queries)
│   └── mutations.ts      # All GraphQL mutation operations (15 mutations)
│
├── components/
│   ├── Globe.tsx          # 3D interactive globe (globe.gl + Three.js)
│   ├── Footer.tsx         # Site footer
│   ├── AvatarPicker.tsx   # DiceBear avatar selector modal
│   ├── CoverPicker.tsx    # Unsplash cover image selector modal
│   ├── auth/
│   │   ├── AuthButtons.tsx     # Login/Signup buttons + user menu
│   │   ├── ProtectedRoute.tsx  # Auth guard (redirects to / if not logged in)
│   │   └── AdminRoute.tsx      # Role guard (checks role === 'ADMIN' via GET_ME)
│   ├── destinations/
│   │   └── DestinationCard.tsx # Reusable destination card with score badge
│   └── ui/
│       ├── EmptyState.tsx      # Empty list placeholder
│       ├── ErrorState.tsx      # Error display
│       └── LoadingSkeleton.tsx # Loading skeleton
│
└── pages/
    ├── Home.tsx           # Landing page with globe + hero + featured destinations
    ├── Explore.tsx        # Browse all destinations with filters + map
    ├── Destination.tsx    # Destination detail: weather, score, activities, map
    ├── Trips.tsx          # User's trip list + create trip modal
    ├── TripDetail.tsx     # Full trip management: destinations, itinerary builder
    ├── Suggest.tsx        # Smart suggestions with preference overrides
    ├── Profile.tsx        # User settings, preferences, favorites
    └── admin/
        ├── AdminDashboard.tsx     # Admin navigation
        ├── DestinationsAdmin.tsx   # CRUD table for destinations
        └── ActivitiesAdmin.tsx     # CRUD table for activities
```

---

## 2. Provider Tree (App.tsx)

The app wraps everything in 5 nested providers, each adding a layer of functionality:

```
<MantineProvider>          ← UI theme (dark mode, colors, fonts)
  <Notifications>         ← Toast notification system
    <BrowserRouter>        ← Client-side routing
      <Auth0Provider>      ← Authentication (login, tokens)
        <ApolloWrapper>    ← GraphQL client (HTTP + WebSocket)
          <AppLayout>      ← Header, navigation, footer
            <AppRoutes />  ← Page router
```

**File**: `src/App.tsx`

**Key details**:
- `defaultColorScheme="dark"` — app always starts in dark mode
- `cacheLocation="localstorage"` — Auth0 tokens persist across page refreshes
- `useRefreshTokens={true}` — silent token renewal without re-login

---

## 3. How the Globe Works

**File**: `src/components/Globe.tsx`  
**Library**: `globe.gl` (built on Three.js + WebGL)

### What it renders
A 3D Earth with pin markers for every destination. Pins show the destination name, and hovering shows a tooltip with climate, budget, and travel score.

### How it works step-by-step

1. **Data flow**: `Home.tsx` fetches all destinations via `GET_DESTINATIONS` query → maps them to `MarkerData[]` (lat, lng, name, score, budget, climate) → passes to `<Globe markers={...} />`

2. **Globe initialization** (lines 87–121):
   ```
   GlobeGL(container)
     .globeImageUrl('earth-night.jpg')   ← Night-time Earth texture from unpkg CDN
     .atmosphereColor('#9b59e5')         ← Purple atmosphere glow (brand color)
     .atmosphereAltitude(0.2)            ← Atmosphere thickness
     .htmlElementsData(markers)          ← Destination data array
     .htmlElement(createPin)             ← Custom pin renderer function
   ```

3. **Pin creation** (lines 38–85): Each marker gets a custom SVG pin with:
   - A purple gradient drop-shape (SVG)
   - A white inner circle
   - A label below with the destination name
   - `mouseenter`/`mouseleave` event listeners → shows/hides tooltip

4. **Auto-rotation** (lines 108–111):
   ```
   controls.autoRotate = true
   controls.autoRotateSpeed = 0.6
   controls.enableZoom = false
   ```

5. **Tooltip** (lines 140–205): A floating Mantine `<Paper>` card positioned at the top center, showing:
   - Destination name + country
   - Travel score (color-coded circle: green ≥80, cyan ≥60, yellow ≥40, red <40)
   - Climate and budget badges

6. **Glow effect**: CSS class `.globe-glow` in `index.css` (lines 346–360) creates a purple radial gradient blur behind the globe.

### Where it's used
Only on the **Home page** (`src/pages/Home.tsx` line 147), hidden on mobile (`visibleFrom="md"`).

---

## 5. Apollo Client + GraphQL Connection

**File**: `src/lib/apollo.tsx`

### Link Architecture

Apollo Client uses a **split link** to route traffic:

```
                    ┌───────────────────┐
                    │   Incoming Op     │
                    └───────┬───────────┘
                            │
                   Is it a subscription?
                      /         \
                    YES          NO
                    /              \
           ┌──────▼──────┐  ┌────▼──────────┐
           │  WebSocket  │  │  HTTP + Auth   │
           │  (graphql-  │  │  Link Chain    │
           │   ws)       │  │               │
           │             │  │  authLink →    │
           │  ws://...   │  │  httpLink      │
           │  /graphql   │  │  http://...    │
           └─────────────┘  └───────────────┘
```

- **httpLink**: Standard HTTP POST to `/graphql`
- **authLink**: Intercepts every HTTP request and injects `Authorization: Bearer <token>` from Auth0
- **wsLink**: WebSocket link for subscriptions, sends token via `connectionParams`
- **splitLink**: Routes subscriptions to WS, everything else to HTTP

### Cache Config (lines 82–101)

```typescript
cache: new InMemoryCache({
  typePolicies: {
    Query: {
      fields: {
        destinations: { keyArgs: ['filter', 'sort'], merge: replace },
        countries:    { keyArgs: ['filter', 'sort'], merge: replace },
      },
    },
  },
})
```

- `keyArgs: ['filter', 'sort']` — separate cache entries per filter combination
- `merge: replace` — new pages replace old data (no infinite scroll merge)

### Fetch Policy

```typescript
defaultOptions: {
  watchQuery: { fetchPolicy: 'cache-and-network' }
}
```

Shows cached data instantly, then silently refreshes from network in the background.

---

## 6. Authentication Flow (Frontend Side)

### Components involved:

| File | Role |
|---|---|
| `config/auth0.ts` | Reads `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE` from `.env` |
| `App.tsx` | Wraps app in `<Auth0Provider>` |
| `components/auth/AuthButtons.tsx` | Shows Login/Sign Up when anonymous, avatar menu when logged in |
| `components/auth/ProtectedRoute.tsx` | Redirects to `/` if `isAuthenticated === false` |
| `components/auth/AdminRoute.tsx` | Queries `GET_ME`, redirects if role ≠ `ADMIN` |
| `lib/apollo.tsx` | Injects Bearer token into all GraphQL requests |

### Flow:
1. User clicks **Sign Up** → `loginWithRedirect({ screen_hint: 'signup' })` → Auth0 hosted page
2. Auth0 handles registration/login, redirects back with authorization code
3. Auth0 SDK exchanges code for JWT, stores in `localStorage`
4. `ApolloWrapper` calls `getAccessTokenSilently()` → injects token into every request
5. First authenticated GraphQL request triggers `userSync` on the backend → creates MongoDB user
6. **ProtectedRoute** checks `useAuth0().isAuthenticated` — shows loader while Auth0 initializes
7. **AdminRoute** queries `GET_ME` to check `role === 'ADMIN'` via the backend

---

## 7. Routing + Code Splitting

**File**: `src/routes.tsx`

All pages are **lazy-loaded** with `React.lazy()` + `<Suspense>`:

```typescript
const HomePage = lazy(() => import('./pages/Home'));
const ExplorePage = lazy(() => import('./pages/Explore'));
// ...
```

This means each page's JavaScript is only downloaded when the user navigates to it, reducing initial bundle size.

### Route Map:

| Path | Page | Auth | Description |
|---|---|---|---|
| `/` | Home | Public | Landing page with globe + featured destinations |
| `/explore` | Explore | Public | Browse all destinations with filters + map |
| `/destination/:id` | Destination | Public | Single destination detail page |
| `/trips` | Trips | USER | User's trip list + create trip |
| `/trip/:id` | TripDetail | USER | Trip itinerary builder |
| `/suggest` | Suggest | USER | Smart AI suggestions |
| `/profile` | Profile | USER | User settings, preferences, favorites |
| `/admin` | AdminDashboard | ADMIN | Admin CRUD tables (double-guarded: ProtectedRoute + AdminRoute) |

---

## 8. Design System

**File**: `src/theme.ts` + `src/index.css`

### Color Palette

| Name | Hex Range | Usage |
|---|---|---|
| **Brand** (violet) | `#f3e8ff` → `#4a1d84` | Primary buttons, active states, navigation highlights |
| **Ocean** (cyan) | `#e0f7ff` → `#006185` | Secondary accents, gradient endpoints |
| **Accent** (amber) | `#fff8e1` → `#ff6f00` | Budget badges, attention-drawing elements |
| **Rose** (pink) | `#fff0f6` → `#8c1842` | Favorites / hearts |

### CSS Effects (index.css)

| Class | Effect | Used On |
|---|---|---|
| `.glass` | Glassmorphism: semi-transparent bg + blur + subtle border | Cards, panels |
| `.gradient-text` | Purple-to-cyan gradient text | Hero heading |
| `.card-hover` | Lifts card 4px + adds glow on hover | Destination cards |
| `.glow-pulse` | Pulsing glow around CTA buttons | "Explore" button |
| `.fade-in-up` | Slide up + fade in on load | Hero sections |
| `.globe-glow` | Radial purple/cyan glow behind the globe | Globe background |
| `.shimmer` | Animated loading placeholder | Skeleton loaders |
| `.section-divider` | Horizontal gradient line | Between page sections |

### Background Effect

`body::before` renders a fixed full-screen gradient with 3 subtle color orbs (violet, cyan, amber) that pulse slowly via `bgShift` animation. This creates a dynamic, non-static dark background.

---

## 9. Page-by-Page Breakdown

### Home (`pages/Home.tsx`)
- **Hero**: Title with gradient text + two CTA buttons (Explore, Smart Suggest)
- **Globe**: Interactive 3D earth with all 50 destination markers (desktop only)
- **Stats bar**: Total countries, destinations, and "24/7 Live Weather Data"
- **Feature cards**: 3 glass cards explaining Weather, Score Engine, Smart Suggest
- **Featured destinations**: Top 12 destinations sorted by travel score → `DestinationCard` grid

### Explore (`pages/Explore.tsx`)
- **Filters sidebar**: Climate, budget range, country, search text
- **Card grid**: Paginated `DestinationCard` list
- **Queries used**: `GET_DESTINATIONS` with filter + pagination variables

### Destination (`pages/Destination.tsx`)
- **Hero image** with gradient overlay
- **Country info**: Flag, name, region, population, risk badge
- **Weather card**: Current temp, feels-like, humidity, wind, suitability badge, weather icon
- **Travel score card**: Overall score ring + 4 sub-scores + reasoning list
- **Activity list**: All activities for this destination with duration, cost, type, categories
- **Queries used**: `GET_DESTINATION`
- **Mutations used**: `TOGGLE_FAVORITE`

### Trips (`pages/Trips.tsx`)
- **Trip cards grid**: Shows all user trips with status badges, dates, cover images
- **Create trip modal**: Form with name, dates, budget, currency, notes + cover picker
- **Status filter tabs**: All, Planning, Upcoming, Active, Completed
- **Queries used**: `GET_MY_TRIPS`
- **Mutations used**: `CREATE_TRIP`, `DELETE_TRIP`

### TripDetail (`pages/TripDetail.tsx`)
- **Trip header**: Name, dates, status badge, budget, cover image (editable)
- **Destinations timeline**: Add/remove trip destinations with arrival/departure dates + transport mode
- **Itinerary accordion**: Per-destination day-by-day planner
  - Add days with date and notes
  - Add activities to each day with start/end times
  - Remove days/activities
- **Queries used**: `GET_TRIP`, `GET_DESTINATIONS` (for destination picker), `GET_DESTINATION_ACTIVITIES` (for activity picker)
- **Mutations used**: `UPDATE_TRIP`, `ADD_TRIP_DESTINATION`, `REMOVE_TRIP_DESTINATION`, `ADD_ITINERARY_DAY`, `REMOVE_ITINERARY_DAY`, `ADD_ITINERARY_ACTIVITY`, `REMOVE_ITINERARY_ACTIVITY`

### Suggest (`pages/Suggest.tsx`)
- **Preference override form**: Travel style, budget range, climate preference, result limit
- **Suggestion cards**: Ranked results with score rings, reasoning tags, destination details
- **One-click "Add to Trip"** integration
- **Queries used**: `GET_SMART_SUGGEST`

### Profile (`pages/Profile.tsx`)
- **User info card**: Avatar (DiceBear picker), display name, email
- **Preferences form**: Travel style, budget range, climate, dietary restrictions
- **Favorites grid**: All favorited destinations with remove button
- **Mutations used**: `UPDATE_PROFILE`, `UPDATE_PREFERENCES`, `TOGGLE_FAVORITE`

### Admin Dashboard (`pages/admin/`)
- **Admin navigation**: Links to destinations and activities management
- **DestinationsAdmin**: Create/edit/delete destinations in a table (modal forms with all fields)
- **ActivitiesAdmin**: Create/edit/delete activities in a table
- **Mutations used**: `CREATE_DESTINATION`, `UPDATE_DESTINATION`, `DELETE_DESTINATION`, `CREATE_ACTIVITY`, `UPDATE_ACTIVITY`, `DELETE_ACTIVITY`

---

## 10. GraphQL Operations Summary

### Queries (11 total) — `src/graphql/queries.ts`

| Export Name | Backend Query | Used By |
|---|---|---|
| `GET_DESTINATIONS` | `destinations(filter, pagination, sort)` | Home, Explore, TripDetail |
| `GET_DESTINATION` | `destination(id)` | Destination page |
| `GET_COUNTRIES` | `countries(filter, pagination)` | Home (stats), Admin |
| `GET_DESTINATION_ACTIVITIES` | `activities(filter, pagination)` | TripDetail (activity picker) |
| `GET_CATEGORIES` | `categories` | Admin forms |
| `GET_ME` | `me` | AuthButtons, AdminRoute, Profile, AppLayout |
| `GET_MY_TRIPS` | `myTrips(filter, pagination)` | Trips page |
| `GET_TRIP` | `trip(id)` | TripDetail page |
| `GET_SMART_SUGGEST` | `smartSuggest(input)` | Suggest page |

### Mutations (15 total) — `src/graphql/mutations.ts`

| Export Name | Backend Mutation | Used By |
|---|---|---|
| `UPDATE_PROFILE` | `updateProfile` | Profile |
| `UPDATE_PREFERENCES` | `updatePreferences` | Profile |
| `TOGGLE_FAVORITE` | `toggleFavorite` | Destination, Profile |
| `CREATE_TRIP` | `createTrip` | Trips |
| `UPDATE_TRIP` | `updateTrip` | TripDetail |
| `DELETE_TRIP` | `deleteTrip` | Trips |
| `ADD_TRIP_DESTINATION` | `addTripDestination` | TripDetail |
| `REMOVE_TRIP_DESTINATION` | `removeTripDestination` | TripDetail |
| `ADD_ITINERARY_DAY` | `addItineraryDay` | TripDetail |
| `REMOVE_ITINERARY_DAY` | `removeItineraryDay` | TripDetail |
| `ADD_ITINERARY_ACTIVITY` | `addItineraryActivity` | TripDetail |
| `REMOVE_ITINERARY_ACTIVITY` | `removeItineraryActivity` | TripDetail |
| `CREATE_DESTINATION` | `createDestination` | DestinationsAdmin |
| `UPDATE_DESTINATION` | `updateDestination` | DestinationsAdmin |
| `DELETE_DESTINATION` | `deleteDestination` | DestinationsAdmin |
| `CREATE_ACTIVITY` | `createActivity` | ActivitiesAdmin |
| `UPDATE_ACTIVITY` | `updateActivity` | ActivitiesAdmin |
| `DELETE_ACTIVITY` | `deleteActivity` | ActivitiesAdmin |

---

## 11. Environment Variables

```env
VITE_API_URL=http://localhost:4000         # Backend API URL
VITE_WS_URL=ws://localhost:4000            # Backend WebSocket URL
VITE_AUTH0_DOMAIN=dev-xxxxx.us.auth0.com   # Auth0 tenant domain
VITE_AUTH0_CLIENT_ID=your_client_id        # Auth0 SPA application client ID
VITE_AUTH0_AUDIENCE=https://gnovia-api     # Auth0 API audience
```

**Run the frontend**: `npm run dev` → opens at `http://localhost:5173`
