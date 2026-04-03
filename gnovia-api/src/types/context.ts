import type { DataLoaders } from '../dataloaders';
import type { IUser } from '../models/User';

export interface AuthUser {
  sub: string;        // Auth0 user ID
  email?: string;
  name?: string;
  picture?: string;
  roles: string[];    // ['user'] or ['user', 'admin']
}

export interface GraphQLContext {
  loaders: DataLoaders;
  user: AuthUser | null;    // JWT payload (null = unauthenticated)
  dbUser: IUser | null;     // MongoDB User document (null = unauthenticated)
}
