import { env } from './env';

export const auth0Config = {
  domain: env.AUTH0_DOMAIN,
  audience: env.AUTH0_AUDIENCE,
  issuer: `https://${env.AUTH0_DOMAIN}/`,
  jwksUri: `https://${env.AUTH0_DOMAIN}/.well-known/jwks.json`,
  algorithms: ['RS256'] as const,
};
