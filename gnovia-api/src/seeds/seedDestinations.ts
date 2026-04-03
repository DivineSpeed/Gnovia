import { Destination, Country } from '../models';
import { logger } from '../utils/logger';
import destinationsData from './data/destinations.json';

export async function seedDestinations(): Promise<void> {
  logger.info('🏙️  Seeding destinations...');

  // Build a country code → _id map
  const countries = await Country.find({}, { code: 1 }).lean();
  const codeToId = new Map(countries.map((c) => [c.code, c._id]));

  const destinations = destinationsData.map((d) => {
    const countryId = codeToId.get(d.countryCode);
    if (!countryId) {
      logger.warn(`   ⚠️  Country code "${d.countryCode}" not found for destination "${d.name}", skipping`);
      return null;
    }
    return {
      name: d.name,
      country: countryId,
      lat: d.lat,
      lng: d.lng,
      description: d.description,
      imageUrl: d.imageUrl,
      photos: d.photos || [],
      timezone: d.timezone,
      bestSeason: d.bestSeason,
      avgBudgetPerDay: d.avgBudgetPerDay,
      climate: d.climate,
    };
  }).filter(Boolean);

  await Destination.deleteMany({});
  await Destination.insertMany(destinations);
  logger.info(`   ✅ Inserted ${destinations.length} destinations`);
}
