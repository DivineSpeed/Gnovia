import type { GraphQLContext } from '../../types/context';
import type { ICountry } from '../../models/Country';

export const countryTypeResolvers = {
  Country: {
    id: (parent: ICountry) => parent._id.toString(),

    destinations: (parent: ICountry, _: unknown, context: GraphQLContext) => {
      return context.loaders.destinationsByCountryLoader.load(parent._id.toString());
    },
  },
};
