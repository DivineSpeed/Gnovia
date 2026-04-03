import type { GraphQLContext } from '../../types/context';
import type { IItineraryDay } from '../../models/ItineraryDay';
import type { IItineraryActivity } from '../../models/ItineraryActivity';

export const itineraryTypeResolvers = {
  ItineraryDay: {
    id: (parent: IItineraryDay) => parent._id.toString(),

    tripDestination: (parent: IItineraryDay, _: unknown, context: GraphQLContext) => {
      return context.loaders.tripDestinationLoader.load(parent.tripDestination.toString());
    },

    activities: (parent: IItineraryDay, _: unknown, context: GraphQLContext) => {
      return context.loaders.itineraryActivitiesByDayLoader.load(parent._id.toString());
    },
  },

  ItineraryActivity: {
    id: (parent: IItineraryActivity) => parent._id.toString(),

    activity: (parent: IItineraryActivity, _: unknown, context: GraphQLContext) => {
      return context.loaders.activityLoader.load(parent.activity.toString());
    },

    itineraryDay: (parent: IItineraryActivity, _: unknown, context: GraphQLContext) => {
      // Direct lookup since there's no dedicated loader for single day
      const { ItineraryDay } = require('../../models');
      return ItineraryDay.findById(parent.itineraryDay).lean();
    },
  },
};
