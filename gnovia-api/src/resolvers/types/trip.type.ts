import type { GraphQLContext } from '../../types/context';
import type { ITrip } from '../../models/Trip';
import type { ITripDestination } from '../../models/TripDestination';

export const tripTypeResolvers = {
  Trip: {
    id: (parent: ITrip) => parent._id.toString(),

    destinations: (parent: ITrip, _: unknown, context: GraphQLContext) => {
      return context.loaders.tripDestinationsByTripLoader.load(parent._id.toString());
    },
  },

  TripDestination: {
    id: (parent: ITripDestination) => parent._id.toString(),

    trip: (parent: ITripDestination, _: unknown, context: GraphQLContext) => {
      return context.loaders.tripLoader.load(parent.trip.toString());
    },

    destination: (parent: ITripDestination, _: unknown, context: GraphQLContext) => {
      return context.loaders.destinationLoader.load(parent.destination.toString());
    },

    days: (parent: ITripDestination, _: unknown, context: GraphQLContext) => {
      return context.loaders.itineraryDaysByTripDestLoader.load(parent._id.toString());
    },
  },
};
