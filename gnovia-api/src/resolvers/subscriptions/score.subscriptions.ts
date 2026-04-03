import { pubsub, EVENTS } from '../../pubsub';
import { withFilter } from 'graphql-subscriptions';

export const scoreSubscriptions = {
  Subscription: {
    travelScoreUpdated: {
      subscribe: withFilter(
        () => pubsub.asyncIterableIterator(EVENTS.TRAVEL_SCORE_UPDATED),
        (payload, variables) => {
          return payload.travelScoreUpdated.destinationId === variables.destinationId;
        },
      ),
      resolve: (payload: any) => payload.travelScoreUpdated.data,
    },
  },
};
