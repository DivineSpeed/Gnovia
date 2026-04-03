import type { GraphQLContext } from '../../types/context';
import type { IDestination } from '../../models/Destination';
import type { ICountry } from '../../models/Country';
import { getWeatherForDestination } from '../../services/weatherService';
import { computeTravelScore } from '../../services/travelScoreService';

export const destinationTypeResolvers = {
  Destination: {
    id: (parent: IDestination) => parent._id.toString(),

    country: (parent: IDestination, _: unknown, context: GraphQLContext) => {
      // If already populated (e.g. from suggestions service), return directly
      const countryRef = parent.country as any;
      if (countryRef && typeof countryRef.name === 'string') return countryRef;
      return context.loaders.countryLoader.load(String(countryRef));
    },

    activities: (parent: IDestination, _: unknown, context: GraphQLContext) => {
      return context.loaders.activitiesByDestinationLoader.load(parent._id.toString());
    },

    weather: async (parent: IDestination) => {
      return getWeatherForDestination(
        parent._id.toString(),
        parent.lat,
        parent.lng,
      );
    },

    travelScore: async (parent: IDestination, _: unknown, context: GraphQLContext) => {
      const countryRef = parent.country as any;
      let country: ICountry;
      if (countryRef && typeof countryRef.name === 'string') {
        country = countryRef as ICountry;
      } else {
        const loaded = await context.loaders.countryLoader.load(String(countryRef));
        if (!loaded) return null;
        country = loaded as unknown as ICountry;
      }
      return computeTravelScore(parent, country);
    },
  },
};
