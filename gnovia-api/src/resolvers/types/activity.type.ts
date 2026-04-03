import type { GraphQLContext } from '../../types/context';
import type { IActivity } from '../../models/Activity';

export const activityTypeResolvers = {
  Activity: {
    id: (parent: IActivity) => parent._id.toString(),

    destination: (parent: IActivity, _: unknown, context: GraphQLContext) => {
      return context.loaders.destinationLoader.load(parent.destination.toString());
    },

    categories: async (parent: IActivity, _: unknown, context: GraphQLContext) => {
      if (!parent.categories || parent.categories.length === 0) return [];
      const results = await Promise.all(
        parent.categories.map((catId) =>
          context.loaders.categoryLoader.load(catId.toString()),
        ),
      );
      // Filter out nulls (deleted categories)
      return results.filter(Boolean);
    },
  },
};
