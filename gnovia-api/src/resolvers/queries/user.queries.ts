import { User } from '../../models';
import { AuthenticationError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';

export const userQueries = {
  Query: {
    me: async (_: unknown, __: unknown, context: GraphQLContext) => {
      if (!context.dbUser) throw new AuthenticationError();
      return context.dbUser;
    },
  },
};
