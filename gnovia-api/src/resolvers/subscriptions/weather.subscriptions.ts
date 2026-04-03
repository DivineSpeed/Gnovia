import { pubsub, EVENTS } from '../../pubsub';
import { withFilter } from 'graphql-subscriptions';

export const weatherSubscriptions = {
  Subscription: {
    weatherUpdated: {
      subscribe: withFilter(
        () => pubsub.asyncIterableIterator(EVENTS.WEATHER_UPDATED),
        (payload, variables) => {
          return payload.weatherUpdated.destinationId === variables.destinationId;
        },
      ),
      resolve: (payload: any) => payload.weatherUpdated.data,
    },
  },
};
