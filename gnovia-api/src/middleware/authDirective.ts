import { mapSchema, getDirective, MapperKind } from '@graphql-tools/utils';
import { defaultFieldResolver, GraphQLSchema } from 'graphql';
import { AuthenticationError, ForbiddenError } from '../utils/errors';
import type { GraphQLContext } from '../types/context';

/**
 * Transforms the schema to enforce @auth(requires: ROLE) directives.
 * Wraps field resolvers with authentication/authorization checks.
 */
export function authDirectiveTransformer(schema: GraphQLSchema): GraphQLSchema {
  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig) => {
      const authDirective = getDirective(schema, fieldConfig, 'auth')?.[0];

      if (authDirective) {
        const requiredRole: string = authDirective['requires'] || 'USER';
        const originalResolve = fieldConfig.resolve || defaultFieldResolver;

        fieldConfig.resolve = async (source, args, context: GraphQLContext, info) => {
          // Must be authenticated
          if (!context.user) {
            throw new AuthenticationError();
          }

          // Check role hierarchy: ADMIN can access everything
          if (requiredRole === 'ADMIN') {
            const isAdmin =
              context.user.roles.includes('admin') ||
              context.user.roles.includes('ADMIN') ||
              context.dbUser?.role === 'ADMIN';

            if (!isAdmin) {
              throw new ForbiddenError('Admin access required');
            }
          }

          return originalResolve(source, args, context, info);
        };
      }

      return fieldConfig;
    },
  });
}
