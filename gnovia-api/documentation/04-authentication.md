# 04 — Authentication & Authorization

## Overview

Gnovia uses **Auth0** as a managed identity provider, combined with a custom `@auth` GraphQL directive for role-based access control (RBAC). The system follows a **zero-trust** model — every request is verified independently.

---

## Authentication Flow

```
┌──────────┐         ┌──────────┐         ┌──────────┐         ┌──────────┐
│  Client  │         │  Auth0   │         │  Gnovia  │         │ MongoDB  │
│ (Browser)│         │ Tenant   │         │   API    │         │          │
└────┬─────┘         └────┬─────┘         └────┬─────┘         └────┬─────┘
     │                    │                    │                    │
     │ 1. Login (email/pw)│                    │                    │
     │───────────────────>│                    │                    │
     │                    │                    │                    │
     │ 2. JWT (access_token)                   │                    │
     │<───────────────────│                    │                    │
     │                    │                    │                    │
     │ 3. GraphQL request with header:         │                    │
     │    Authorization: Bearer <token>        │                    │
     │────────────────────────────────────────>│                    │
     │                    │                    │                    │
     │                    │ 4. Fetch JWKS      │                    │
     │                    │    (public keys)   │                    │
     │                    │<───────────────────│                    │
     │                    │                    │                    │
     │                    │ 5. Return keys     │                    │
     │                    │───────────────────>│                    │
     │                    │                    │                    │
     │                    │    6. Verify JWT signature               │
     │                    │    7. Extract claims (sub, email, role)  │
     │                    │                    │                    │
     │                    │                    │ 8. Upsert user     │
     │                    │                    │───────────────────>│
     │                    │                    │                    │
     │                    │                    │ 9. User document   │
     │                    │                    │<───────────────────│
     │                    │                    │                    │
     │ 10. GraphQL response                    │                    │
     │<────────────────────────────────────────│                    │
     │                    │                    │                    │
```

---

## JWT Verification (`src/middleware/auth.ts`)

The auth middleware performs the following steps:

1. **Extract token**: Strips `Bearer ` prefix from the `Authorization` header
2. **Fetch public keys**: Uses `jwks-rsa` to fetch Auth0's JWKS (JSON Web Key Set) endpoint — keys are cached in memory
3. **Verify signature**: Uses `jsonwebtoken.verify()` with the RS256 algorithm
4. **Extract claims**: Returns `{ sub, email, role }` or `null` if verification fails

```typescript
// Simplified flow
const token = authorization?.replace('Bearer ', '');
const decodedHeader = jwt.decode(token, { complete: true });
const signingKey = await jwksClient.getSigningKey(decodedHeader.kid);
const payload = jwt.verify(token, signingKey.getPublicKey(), {
  algorithms: ['RS256'],
  audience: env.AUTH0_AUDIENCE,
  issuer: `https://${env.AUTH0_DOMAIN}/`,
});
```

**Key design choice**: Auth failures return `null` (not an error). This allows public queries to work without a token while protected queries use the `@auth` directive to enforce authentication.

---

## User Sync (`src/services/userSync.ts`)

On every authenticated request, the user is synced to MongoDB:

```typescript
await User.findOneAndUpdate(
  { auth0Id: user.sub },           // Find by Auth0 subject
  { $set: { email: user.email } }, // Update email
  { $setOnInsert: { role: 'USER' } }, // Default role on first visit
  { upsert: true, new: true }     // Create if doesn't exist
);
```

This ensures:
- First-time users are automatically created in MongoDB
- Email changes in Auth0 are reflected in the database
- No separate registration endpoint is needed

---

## `@auth` Directive (`src/middleware/authDirective.ts`)

The directive is implemented as a **schema directive transformer** using `@graphql-tools/utils`:

```graphql
directive @auth(requires: UserRole = USER) on FIELD_DEFINITION
```

### How it works:

1. At server startup, the schema is scanned for `@auth` annotations
2. Each annotated field's resolver is **wrapped** with an auth check
3. At runtime, the wrapper checks `context.user` before calling the original resolver

```typescript
// Pseudocode of the wrapper
function authWrapper(originalResolver) {
  return (parent, args, context) => {
    if (!context.user) throw new AuthenticationError();
    if (requiredRole === 'ADMIN' && context.user.role !== 'ADMIN') {
      throw new ForbiddenError();
    }
    return originalResolver(parent, args, context);
  };
}
```

### Access Matrix

| Resource | Public | USER | ADMIN |
|---|:---:|:---:|:---:|
| Browse destinations, countries, activities | ✅ | ✅ | ✅ |
| View weather & travel scores | ✅ | ✅ | ✅ |
| View own profile (`me`) | ❌ | ✅ | ✅ |
| Manage trips & itineraries | ❌ | ✅ | ✅ |
| Smart suggestions | ❌ | ✅ | ✅ |
| Toggle favorites | ❌ | ✅ | ✅ |
| Create/update/delete destinations | ❌ | ❌ | ✅ |
| Create/update/delete activities | ❌ | ❌ | ✅ |

---

## Ownership Verification

Beyond role checks, mutations verify **ownership** — a user can only modify their own resources:

```
User → Trip (checked: trip.user === context.dbUser._id)
  └→ TripDestination (checked via trip ownership)
    └→ ItineraryDay (checked via tripDestination → trip ownership)
      └→ ItineraryActivity (checked via day → tripDestination → trip ownership)
```

This prevents `User A` from deleting `User B`'s trip even if both have the `USER` role.

---

## WebSocket Authentication

Subscriptions use a different auth path since WebSocket connections don't have HTTP headers:

```typescript
// Client sends token in connectionParams
const wsLink = createClient({
  url: 'ws://localhost:4000/graphql',
  connectionParams: {
    Authorization: 'Bearer <token>'
  }
});

// Server extracts it in the WS context builder
context: async (ctx) => {
  const token = ctx.connectionParams?.Authorization || '';
  const user = await authenticateRequest(token);
  // ...
}
```

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `AUTH0_DOMAIN` | Auth0 tenant domain | `dev-xxxxx.us.auth0.com` |
| `AUTH0_AUDIENCE` | API audience identifier | `https://gnovia-api` |
