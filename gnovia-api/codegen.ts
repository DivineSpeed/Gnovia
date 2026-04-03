import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'src/schema/typeDefs/**/*.graphql',
  generates: {
    'src/generated/graphql.ts': {
      plugins: [
        'typescript',
        'typescript-resolvers',
      ],
      config: {
        useIndexSignature: true,
        contextType: '../types/context#GraphQLContext',
        mapperTypeSuffix: 'Model',
        mappers: {
          Country: '../models/Country#ICountry',
          Destination: '../models/Destination#IDestination',
          Activity: '../models/Activity#IActivity',
          Category: '../models/Category#ICategory',
          Trip: '../models/Trip#ITrip',
          TripDestination: '../models/TripDestination#ITripDestination',
          ItineraryDay: '../models/ItineraryDay#IItineraryDay',
          ItineraryActivity: '../models/ItineraryActivity#IItineraryActivity',
          WeatherData: '../models/WeatherData#IWeatherData',
          RiskAlert: '../models/RiskAlert#IRiskAlert',
          TravelScore: '../models/TravelScore#ITravelScore',
          User: '../models/User#IUser',
          UserPreference: '../models/UserPreference#IUserPreference',
        },
        scalars: {
          DateTime: 'Date | string',
        },
        enumsAsTypes: false,
        avoidOptionals: false,
      },
    },
  },
};

export default config;
