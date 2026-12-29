import { Country } from '../models';
import { logger } from '../utils/logger';
import countriesData from './data/countries.json';

export async function seedCountries(): Promise<void> {
  logger.info('🌍 Seeding countries...');

  const countries = countriesData.map((c) => ({ ...c, riskLevel: 'LOW' }));

  await Country.deleteMany({});
  await Country.insertMany(countries);
  logger.info(`   ✅ Inserted ${countries.length} countries`);
}
