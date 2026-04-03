import { pubsub, EVENTS } from '../../pubsub';

export const riskSubscriptions = {
  Subscription: {
    riskAlertPublished: {
      subscribe: () => pubsub.asyncIterableIterator(EVENTS.RISK_ALERT_PUBLISHED),
      resolve: (payload: any) => payload.riskAlertPublished,
    },
  },
};
