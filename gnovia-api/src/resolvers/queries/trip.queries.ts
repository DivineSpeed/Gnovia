import { Trip } from '../../models';
import { buildConnection, type PaginationArgs } from '../../utils/pagination';
import { AuthenticationError, ForbiddenError, NotFoundError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';
import type { FilterQuery, SortOrder } from 'mongoose';
import type { ITrip } from '../../models/Trip';

export const tripQueries = {
  Query: {
    myTrips: async (
      _: unknown,
      args: {
        filter?: { status?: string; upcoming?: boolean };
        pagination?: PaginationArgs;
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const filter: FilterQuery<ITrip> = { user: context.user.sub };

      if (args.filter) {
        if (args.filter.status) filter.status = args.filter.status;
        if (args.filter.upcoming) {
          filter.startDate = { $gte: new Date() };
          filter.status = { $in: ['PLANNING', 'UPCOMING'] };
        }
      }

      return buildConnection({
        model: Trip,
        filter,
        sort: { startDate: -1 as SortOrder, _id: 1 as SortOrder },
        pagination: args.pagination || {},
      });
    },

    trip: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const trip = await Trip.findById(args.id).lean();
      if (!trip) return null;

      // Ownership check
      if (trip.user !== context.user.sub) {
        throw new ForbiddenError('You do not own this trip');
      }

      return trip;
    },
  },
};
