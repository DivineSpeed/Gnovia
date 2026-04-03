import { Trip, TripDestination, ItineraryDay, ItineraryActivity, Destination } from '../../models';
import { AuthenticationError, ForbiddenError, NotFoundError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';

export const tripMutations = {
  Mutation: {
    createTrip: async (
      _: unknown,
      args: {
        input: {
          name: string;
          startDate: string;
          endDate: string;
          totalBudget?: number;
          currency?: string;
          coverImageUrl?: string;
          notes?: string;
        };
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const trip = await Trip.create({
        user: context.user.sub,
        ...args.input,
      });

      return trip.toObject();
    },

    updateTrip: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const trip = await Trip.findById(args.id);
      if (!trip) throw new NotFoundError('Trip', args.id);
      if (trip.user !== context.user.sub) throw new ForbiddenError('You do not own this trip');

      Object.assign(trip, args.input);
      await trip.save();

      return trip.toObject();
    },

    deleteTrip: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const trip = await Trip.findById(args.id);
      if (!trip) throw new NotFoundError('Trip', args.id);
      if (trip.user !== context.user.sub) throw new ForbiddenError('You do not own this trip');

      // Cascading delete: TripDestinations → ItineraryDays → ItineraryActivities
      const tripDests = await TripDestination.find({ trip: trip._id }, { _id: 1 });
      const tripDestIds = tripDests.map((td) => td._id);

      const days = await ItineraryDay.find({ tripDestination: { $in: tripDestIds } }, { _id: 1 });
      const dayIds = days.map((d) => d._id);

      await ItineraryActivity.deleteMany({ itineraryDay: { $in: dayIds } });
      await ItineraryDay.deleteMany({ tripDestination: { $in: tripDestIds } });
      await TripDestination.deleteMany({ trip: trip._id });
      await Trip.deleteOne({ _id: trip._id });

      return true;
    },

    addTripDestination: async (
      _: unknown,
      args: {
        tripId: string;
        input: {
          destinationId: string;
          arrivalDate: string;
          departureDate: string;
          order: number;
          transportMode?: string;
        };
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const trip = await Trip.findById(args.tripId);
      if (!trip) throw new NotFoundError('Trip', args.tripId);
      if (trip.user !== context.user.sub) throw new ForbiddenError('You do not own this trip');

      // Verify destination exists
      const dest = await Destination.findById(args.input.destinationId);
      if (!dest) throw new NotFoundError('Destination', args.input.destinationId);

      const tripDest = await TripDestination.create({
        trip: args.tripId,
        destination: args.input.destinationId,
        arrivalDate: args.input.arrivalDate,
        departureDate: args.input.departureDate,
        order: args.input.order,
        transportMode: args.input.transportMode,
      });

      return tripDest.toObject();
    },

    updateTripDestination: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const tripDest = await TripDestination.findById(args.id);
      if (!tripDest) throw new NotFoundError('TripDestination', args.id);

      // Ownership check via parent trip
      const trip = await Trip.findById(tripDest.trip);
      if (!trip || trip.user !== context.user.sub) throw new ForbiddenError('You do not own this trip');

      Object.assign(tripDest, args.input);
      await tripDest.save();

      return tripDest.toObject();
    },

    removeTripDestination: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const tripDest = await TripDestination.findById(args.id);
      if (!tripDest) throw new NotFoundError('TripDestination', args.id);

      const trip = await Trip.findById(tripDest.trip);
      if (!trip || trip.user !== context.user.sub) throw new ForbiddenError('You do not own this trip');

      // Cascade: ItineraryDays → ItineraryActivities
      const days = await ItineraryDay.find({ tripDestination: tripDest._id }, { _id: 1 });
      const dayIds = days.map((d) => d._id);
      await ItineraryActivity.deleteMany({ itineraryDay: { $in: dayIds } });
      await ItineraryDay.deleteMany({ tripDestination: tripDest._id });
      await TripDestination.deleteOne({ _id: tripDest._id });

      return true;
    },
  },
};
