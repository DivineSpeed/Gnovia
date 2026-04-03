import { AuthenticationError } from '../../utils/errors';
import { getSuggestedDestinations } from '../../services/suggestionsService';
import type { GraphQLContext } from '../../types/context';

export const suggestionsQueries = {
  Query: {
    smartSuggest: async (
      _: unknown,
      args: {
        input?: {
          startDate?: string;
          endDate?: string;
          travelStyle?: string;
          budgetRange?: string;
          preferredClimate?: string;
          limit?: number;
        };
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const suggestions = await getSuggestedDestinations({
        userSub: context.user.sub,
        travelStyle: args.input?.travelStyle,
        budgetRange: args.input?.budgetRange,
        preferredClimate: args.input?.preferredClimate,
        limit: args.input?.limit,
      });

      return {
        suggestions,
        generatedAt: new Date(),
      };
    },
  },
};
