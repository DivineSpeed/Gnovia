import { PubSub } from 'graphql-subscriptions';

// ── Event Channels ──
export const EVENTS = {
  WEATHER_UPDATED: 'WEATHER_UPDATED',
  TRAVEL_SCORE_UPDATED: 'TRAVEL_SCORE_UPDATED',
  RISK_ALERT_PUBLISHED: 'RISK_ALERT_PUBLISHED',
  TRIP_STATUS_CHANGED: 'TRIP_STATUS_CHANGED',
} as const;

// In-memory PubSub for single-server deployment
export const pubsub = new PubSub<Record<string, any>>();

