import { pubsub, EVENTS } from '../../pubsub';

export const tripSubscriptions = {
  Subscription: {
    tripStatusChanged: {
      subscribe: () => pubsub.asyncIterableIterator(EVENTS.TRIP_STATUS_CHANGED),
      resolve: (payload: any) => payload.tripStatusChanged,
    },
  },
};
