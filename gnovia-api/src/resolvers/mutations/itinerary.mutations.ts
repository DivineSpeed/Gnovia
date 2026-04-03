import { ItineraryDay, ItineraryActivity, TripDestination, Trip, Activity } from '../../models';
import { AuthenticationError, ForbiddenError, NotFoundError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';

/**
 * Helper: verify ownership through the chain TripDestination → Trip → user
 */
async function verifyTripDestOwnership(tripDestId: string, userSub: string) {
  const tripDest = await TripDestination.findById(tripDestId);
  if (!tripDest) throw new NotFoundError('TripDestination', tripDestId);

  const trip = await Trip.findById(tripDest.trip);
  if (!trip || trip.user !== userSub) throw new ForbiddenError('You do not own this trip');

  return tripDest;
}

async function verifyDayOwnership(dayId: string, userSub: string) {
  const day = await ItineraryDay.findById(dayId);
  if (!day) throw new NotFoundError('ItineraryDay', dayId);

  await verifyTripDestOwnership(day.tripDestination.toString(), userSub);
  return day;
}

export const itineraryMutations = {
  Mutation: {
    // ── ItineraryDay CRUD ──
    addItineraryDay: async (
      _: unknown,
      args: {
        tripDestinationId: string;
        input: { date: string; dayNumber: number; notes?: string };
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();
      await verifyTripDestOwnership(args.tripDestinationId, context.user.sub);

      const day = await ItineraryDay.create({
        tripDestination: args.tripDestinationId,
        ...args.input,
      });

      return day.toObject();
    },

    updateItineraryDay: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();
      const day = await verifyDayOwnership(args.id, context.user.sub);

      Object.assign(day, args.input);
      await day.save();

      return day.toObject();
    },

    removeItineraryDay: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();
      await verifyDayOwnership(args.id, context.user.sub);

      // Cascade: remove activities under this day
      await ItineraryActivity.deleteMany({ itineraryDay: args.id });
      await ItineraryDay.deleteOne({ _id: args.id });

      return true;
    },

    // ── ItineraryActivity CRUD ──
    addItineraryActivity: async (
      _: unknown,
      args: {
        itineraryDayId: string;
        input: {
          activityId: string;
          startTime?: string;
          endTime?: string;
          notes?: string;
        };
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();
      await verifyDayOwnership(args.itineraryDayId, context.user.sub);

      // Verify activity exists
      const activity = await Activity.findById(args.input.activityId);
      if (!activity) throw new NotFoundError('Activity', args.input.activityId);

      const itinActivity = await ItineraryActivity.create({
        itineraryDay: args.itineraryDayId,
        activity: args.input.activityId,
        startTime: args.input.startTime,
        endTime: args.input.endTime,
        notes: args.input.notes,
      });

      return itinActivity.toObject();
    },

    updateItineraryActivity: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const itinActivity = await ItineraryActivity.findById(args.id);
      if (!itinActivity) throw new NotFoundError('ItineraryActivity', args.id);

      // Ownership check via day → tripDest → trip
      await verifyDayOwnership(itinActivity.itineraryDay.toString(), context.user.sub);

      Object.assign(itinActivity, args.input);
      await itinActivity.save();

      return itinActivity.toObject();
    },

    removeItineraryActivity: async (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new AuthenticationError();

      const itinActivity = await ItineraryActivity.findById(args.id);
      if (!itinActivity) throw new NotFoundError('ItineraryActivity', args.id);

      await verifyDayOwnership(itinActivity.itineraryDay.toString(), context.user.sub);
      await ItineraryActivity.deleteOne({ _id: args.id });

      return true;
    },
  },
};
