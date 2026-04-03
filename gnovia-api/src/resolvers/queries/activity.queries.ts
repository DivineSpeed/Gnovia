import { Activity, Category } from '../../models';
import { buildConnection, type PaginationArgs } from '../../utils/pagination';
import type { GraphQLContext } from '../../types/context';
import type { FilterQuery, SortOrder } from 'mongoose';
import type { IActivity } from '../../models/Activity';

export const activityQueries = {
  Query: {
    activities: async (
      _: unknown,
      args: {
        filter?: {
          search?: string;
          destinationId?: string;
          categoryId?: string;
          type?: string;
          maxDuration?: number;
          maxCost?: number;
        };
        pagination?: PaginationArgs;
      },
    ) => {
      const filter: FilterQuery<IActivity> = {};

      if (args.filter) {
        if (args.filter.search) {
          filter.$or = [
            { name: { $regex: args.filter.search, $options: 'i' } },
            { description: { $regex: args.filter.search, $options: 'i' } },
          ];
        }
        if (args.filter.destinationId) filter.destination = args.filter.destinationId;
        if (args.filter.categoryId) filter.categories = args.filter.categoryId;
        if (args.filter.type) filter.type = args.filter.type;
        if (args.filter.maxDuration != null) filter.duration = { $lte: args.filter.maxDuration };
        if (args.filter.maxCost != null) filter.estimatedCost = { $lte: args.filter.maxCost };
      }

      return buildConnection({
        model: Activity,
        filter,
        sort: { _id: 1 },
        pagination: args.pagination || {},
      });
    },

    activity: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      return context.loaders.activityLoader.load(args.id);
    },

    categories: async () => {
      return Category.find().sort({ name: 1 }).lean();
    },
  },
};
