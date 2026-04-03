import { User, type IUser } from '../models/User';
import { logger } from '../utils/logger';
import type { AuthUser } from '../types/context';

/**
 * Finds or creates a MongoDB User from Auth0 JWT claims.
 * Called on every authenticated request.
 *
 * Lookup order:
 *   1. By auth0Id (exact match — fast path)
 *   2. By email (fallback — handles account linking / provider changes)
 *
 * If found by email with a different auth0Id, updates the auth0Id
 * so future lookups hit the fast path.
 */
export async function syncUser(authUser: AuthUser): Promise<IUser> {
  const isAuth0Admin =
    authUser.roles.includes('admin') ||
    authUser.roles.includes('ADMIN');

  // 1. Try exact auth0Id match (fast path)
  let user = await User.findOne({ auth0Id: authUser.sub });

  // 2. Fallback: find by email (handles provider changes)
  if (!user && authUser.email) {
    user = await User.findOne({ email: authUser.email });

    if (user) {
      // Same person, different provider — update auth0Id
      logger.info(`Account linked: ${user.auth0Id} → ${authUser.sub} (${authUser.email})`);
      user.auth0Id = authUser.sub;
      await user.save();
    }
  }

  // 3. Create new user if not found
  if (!user) {
    user = await User.create({
      auth0Id: authUser.sub,
      email: authUser.email || '',
      displayName: authUser.name || undefined,
      avatarUrl: authUser.picture || undefined,
      role: isAuth0Admin ? 'ADMIN' : 'USER',
    });
    logger.info(`New user created: ${user.auth0Id} (${user.email})`);
    return user;
  }

  // 4. Sync immutable fields on existing user
  let needsSave = false;

  if (authUser.email && user.email !== authUser.email) {
    user.email = authUser.email;
    needsSave = true;
  }

  if (isAuth0Admin && user.role !== 'ADMIN') {
    user.role = 'ADMIN';
    needsSave = true;
  }

  if (needsSave) {
    await user.save();
  }

  logger.debug(`User synced: ${user.auth0Id} (${user.email})`);
  return user;
}
