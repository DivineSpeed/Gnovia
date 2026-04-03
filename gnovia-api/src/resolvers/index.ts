import { GraphQLScalarType, Kind } from 'graphql';
import { countryQueries } from './queries/country.queries';
import { destinationQueries } from './queries/destination.queries';
import { activityQueries } from './queries/activity.queries';
import { userQueries } from './queries/user.queries';
import { tripQueries } from './queries/trip.queries';
import { suggestionsQueries } from './queries/suggestions.queries';
import { destinationMutations } from './mutations/destination.mutations';
import { activityMutations } from './mutations/activity.mutations';
import { userMutations } from './mutations/user.mutations';
import { tripMutations } from './mutations/trip.mutations';
import { itineraryMutations } from './mutations/itinerary.mutations';
import { countryTypeResolvers } from './types/country.type';
import { destinationTypeResolvers } from './types/destination.type';
import { activityTypeResolvers } from './types/activity.type';
import { userTypeResolvers } from './types/user.type';
import { tripTypeResolvers } from './types/trip.type';
import { itineraryTypeResolvers } from './types/itinerary.type';
import { weatherSubscriptions } from './subscriptions/weather.subscriptions';
import { scoreSubscriptions } from './subscriptions/score.subscriptions';
import { riskSubscriptions } from './subscriptions/risk.subscriptions';
import { tripSubscriptions } from './subscriptions/trip.subscriptions';

// ── Custom DateTime Scalar ──
const dateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'ISO 8601 date-time string',
  serialize(value: unknown): string {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string') return new Date(value).toISOString();
    throw new Error('DateTime scalar: invalid value for serialization');
  },
  parseValue(value: unknown): Date {
    if (typeof value === 'string') return new Date(value);
    if (typeof value === 'number') return new Date(value);
    throw new Error('DateTime scalar: invalid value for parsing');
  },
  parseLiteral(ast): Date {
    if (ast.kind === Kind.STRING) return new Date(ast.value);
    if (ast.kind === Kind.INT) return new Date(parseInt(ast.value, 10));
    throw new Error('DateTime scalar: invalid literal');
  },
});

// ── Category ID resolver ──
const categoryTypeResolvers = {
  Category: {
    id: (parent: any) => parent._id.toString(),
  },
};

// ── Merge all resolvers ──
export const resolvers = {
  DateTime: dateTimeScalar,

  // Queries
  Query: {
    ...countryQueries.Query,
    ...destinationQueries.Query,
    ...activityQueries.Query,
    ...userQueries.Query,
    ...tripQueries.Query,
    ...suggestionsQueries.Query,
  },

  // Mutations
  Mutation: {
    ...destinationMutations.Mutation,
    ...activityMutations.Mutation,
    ...userMutations.Mutation,
    ...tripMutations.Mutation,
    ...itineraryMutations.Mutation,
  },

  // Subscriptions
  Subscription: {
    ...weatherSubscriptions.Subscription,
    ...scoreSubscriptions.Subscription,
    ...riskSubscriptions.Subscription,
    ...tripSubscriptions.Subscription,
  },

  // Type resolvers (field-level)
  ...countryTypeResolvers,
  ...destinationTypeResolvers,
  ...activityTypeResolvers,
  ...categoryTypeResolvers,
  ...userTypeResolvers,
  ...tripTypeResolvers,
  ...itineraryTypeResolvers,
};
