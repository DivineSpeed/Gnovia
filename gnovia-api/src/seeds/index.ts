import { connectDB, disconnectDB } from '../config/db';
import { logger } from '../utils/logger';
import { seedCountries } from './seedCountries';
import { seedCategories } from './seedCategories';
import { seedDestinations } from './seedDestinations';
import { seedActivities } from './seedActivities';
import { seedRiskAlerts } from './seedRiskAlerts';

async function seed() {
  logger.info('🌱 Starting Gnovia seed pipeline...\n');

  await connectDB();

  try {
    // Order matters: countries → destinations → activities (dependency chain)
    await seedCountries();
    await seedCategories();
    await seedDestinations();
    await seedActivities();
    await seedRiskAlerts();

    logger.info('\n🎉 Seed pipeline completed successfully!');
  } catch (error) {
    logger.error('Seed pipeline failed:', error);
    process.exit(1);
  } finally {
    await disconnectDB();
  }
}

seed();
