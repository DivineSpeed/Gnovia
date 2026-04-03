import { Country } from '../../models';
import { buildConnection, type PaginationArgs } from '../../utils/pagination';
import { NotFoundError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';
import type { FilterQuery, SortOrder } from 'mongoose';
import type { ICountry } from '../../models/Country';

export const countryQueries = {
  Query: {
    countries: async (
      _: unknown,
      args: {
        filter?: { search?: string; region?: string; subregion?: string; riskLevel?: string };
        pagination?: PaginationArgs;
        sort?: { field: string; direction: string };
      },
    ) => {
      const filter: FilterQuery<ICountry> = {};

      if (args.filter) {
        if (args.filter.search) {
          filter.$or = [
            { name: { $regex: args.filter.search, $options: 'i' } },
            { capital: { $regex: args.filter.search, $options: 'i' } },
          ];
        }
        if (args.filter.region) filter.region = args.filter.region;
        if (args.filter.subregion) filter.subregion = args.filter.subregion;
        if (args.filter.riskLevel) filter.riskLevel = args.filter.riskLevel;
      }

      // Build sort
      const sortMap: Record<string, string> = {
        NAME: 'name',
        POPULATION: 'population',
        RISK_LEVEL: 'riskLevel',
      };
      let sort: Record<string, SortOrder> = { _id: 1 };
      if (args.sort) {
        const field = sortMap[args.sort.field] || 'name';
        sort = { [field]: args.sort.direction === 'DESC' ? -1 : 1, _id: 1 };
      }

      return buildConnection({
        model: Country,
        filter,
        sort,
        pagination: args.pagination || {},
      });
    },

    country: async (
      _: unknown,
      args: { id?: string; code?: string },
      context: GraphQLContext,
    ) => {
      if (args.id) {
        return context.loaders.countryLoader.load(args.id);
      }
      if (args.code) {
        return context.loaders.countryByCodeLoader.load(args.code.toUpperCase());
      }
      throw new NotFoundError('Country', 'No id or code provided');
    },
  },
};
