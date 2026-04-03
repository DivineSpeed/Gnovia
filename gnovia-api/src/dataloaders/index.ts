import { createCountryLoader, createCountryByCodeLoader } from './countryLoader';
import { createDestinationLoader, createDestinationsByCountryLoader } from './destinationLoader';
import { createActivityLoader, createActivitiesByDestinationLoader } from './activityLoader';
import { createCategoryLoader } from './categoryLoader';
import { createUserLoader, createUserByAuth0IdLoader } from './userLoader';
import { createTripLoader, createTripsByUserLoader } from './tripLoader';
import { createTripDestinationLoader, createTripDestinationsByTripLoader } from './tripDestinationLoader';
import { createItineraryDaysByTripDestLoader, createItineraryActivitiesByDayLoader } from './itineraryLoader';

export interface DataLoaders {
  countryLoader: ReturnType<typeof createCountryLoader>;
  countryByCodeLoader: ReturnType<typeof createCountryByCodeLoader>;
  destinationLoader: ReturnType<typeof createDestinationLoader>;
  destinationsByCountryLoader: ReturnType<typeof createDestinationsByCountryLoader>;
  activityLoader: ReturnType<typeof createActivityLoader>;
  activitiesByDestinationLoader: ReturnType<typeof createActivitiesByDestinationLoader>;
  categoryLoader: ReturnType<typeof createCategoryLoader>;
  userLoader: ReturnType<typeof createUserLoader>;
  userByAuth0IdLoader: ReturnType<typeof createUserByAuth0IdLoader>;
  tripLoader: ReturnType<typeof createTripLoader>;
  tripsByUserLoader: ReturnType<typeof createTripsByUserLoader>;
  tripDestinationLoader: ReturnType<typeof createTripDestinationLoader>;
  tripDestinationsByTripLoader: ReturnType<typeof createTripDestinationsByTripLoader>;
  itineraryDaysByTripDestLoader: ReturnType<typeof createItineraryDaysByTripDestLoader>;
  itineraryActivitiesByDayLoader: ReturnType<typeof createItineraryActivitiesByDayLoader>;
}

/**
 * Creates a fresh set of DataLoaders for each request.
 * This ensures per-request batching and caching (no cross-request cache leaks).
 */
export function createDataLoaders(): DataLoaders {
  return {
    countryLoader: createCountryLoader(),
    countryByCodeLoader: createCountryByCodeLoader(),
    destinationLoader: createDestinationLoader(),
    destinationsByCountryLoader: createDestinationsByCountryLoader(),
    activityLoader: createActivityLoader(),
    activitiesByDestinationLoader: createActivitiesByDestinationLoader(),
    categoryLoader: createCategoryLoader(),
    userLoader: createUserLoader(),
    userByAuth0IdLoader: createUserByAuth0IdLoader(),
    tripLoader: createTripLoader(),
    tripsByUserLoader: createTripsByUserLoader(),
    tripDestinationLoader: createTripDestinationLoader(),
    tripDestinationsByTripLoader: createTripDestinationsByTripLoader(),
    itineraryDaysByTripDestLoader: createItineraryDaysByTripDestLoader(),
    itineraryActivitiesByDayLoader: createItineraryActivitiesByDayLoader(),
  };
}
