import { Destination } from '../../models';
import { buildConnection, type PaginationArgs } from '../../utils/pagination';
import type { GraphQLContext } from '../../types/context';
import type { FilterQuery, SortOrder } from 'mongoose';
import type { IDestination } from '../../models/Destination';

export const destinationQueries = {
  Query: {
    destinations: async (
      _: unknown,
      args: {
        filter?: {
          search?: string;
          countryId?: string;
          climate?: string;
          minBudget?: number;
          maxBudget?: number;
          bestSeason?: string;
        };
        pagination?: PaginationArgs;
        sort?: { field: string; direction: string };
      },
    ) => {
      const filter: FilterQuery<IDestination> = {};

      if (args.filter) {
        if (args.filter.search) {
          filter.$or = [
            { name: { $regex: args.filter.search, $options: 'i' } },
            { description: { $regex: args.filter.search, $options: 'i' } },
          ];
        }
        if (args.filter.countryId) filter.country = args.filter.countryId;
        if (args.filter.climate) filter.climate = args.filter.climate;
        if (args.filter.bestSeason) {
          filter.bestSeason = { $regex: args.filter.bestSeason, $options: 'i' };
        }
        if (args.filter.minBudget != null || args.filter.maxBudget != null) {
          filter.avgBudgetPerDay = {};
          if (args.filter.minBudget != null) filter.avgBudgetPerDay.$gte = args.filter.minBudget;
          if (args.filter.maxBudget != null) filter.avgBudgetPerDay.$lte = args.filter.maxBudget;
        }
      }

      const sortMap: Record<string, string> = {
        NAME: 'name',
        BUDGET: 'avgBudgetPerDay',
      };
      let sort: Record<string, SortOrder> = { _id: 1 };
      if (args.sort) {
        const field = sortMap[args.sort.field] || 'name';
        sort = { [field]: args.sort.direction === 'DESC' ? -1 : 1, _id: 1 };
      }

      return buildConnection({
        model: Destination,
        filter,
        sort,
        pagination: args.pagination || {},
      });
    },

    destination: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      return context.loaders.destinationLoader.load(args.id);
    },
  },
};
