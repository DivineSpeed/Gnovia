import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { auth0Config } from '../config/auth';
import { logger } from '../utils/logger';
import type { AuthUser } from '../types/context';

// JWKS client caches signing keys from Auth0
const client = jwksClient({
  jwksUri: auth0Config.jwksUri,
  cache: true,
  rateLimit: true,
  jwksRequestsPerMinute: 5,
});

function getSigningKey(header: jwt.JwtHeader): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!header.kid) return reject(new Error('JWT missing kid header'));
    client.getSigningKey(header.kid, (err, key) => {
      if (err) return reject(err);
      const signingKey = key?.getPublicKey();
      if (!signingKey) return reject(new Error('Unable to find signing key'));
      resolve(signingKey);
    });
  });
}

/**
 * Extracts and verifies the JWT from the Authorization header.
 * Returns AuthUser if valid, null if no token provided.
 * Throws if token is present but invalid.
 */
export async function authenticateRequest(
  authHeader?: string,
): Promise<AuthUser | null> {
  // No token → unauthenticated (allowed for public queries)
  if (!authHeader) return null;

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;

  const token = parts[1];

  try {
    // Decode header first to get the kid
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded || typeof decoded === 'string') {
      throw new Error('Invalid JWT format');
    }

    // Get signing key from Auth0 JWKS
    const signingKey = await getSigningKey(decoded.header);

    // Verify the token
    const payload = jwt.verify(token, signingKey, {
      audience: auth0Config.audience,
      issuer: auth0Config.issuer,
      algorithms: ['RS256'],
    }) as jwt.JwtPayload;

    // Extract user info from token claims
    // Auth0 namespaced claims for roles
    const namespace = `${auth0Config.audience}`;
    const roles: string[] = payload[`${namespace}/roles`]
      || payload['roles']
      || [];

    return {
      sub: payload.sub!,
      email: payload.email || payload[`${namespace}/email`],
      name: payload.name || payload[`${namespace}/name`],
      picture: payload.picture || payload[`${namespace}/picture`],
      roles,
    };
  } catch (error) {
    logger.warn('JWT verification failed:', (error as Error).message);
    throw new Error('Invalid or expired token');
  }
}
