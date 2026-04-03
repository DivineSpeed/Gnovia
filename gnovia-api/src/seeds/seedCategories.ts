import { Category } from '../models';
import { logger } from '../utils/logger';
import categoriesData from './data/categories.json';

export async function seedCategories(): Promise<void> {
  logger.info('🏷️  Seeding categories...');
  await Category.deleteMany({});
  await Category.insertMany(categoriesData);
  logger.info(`   ✅ Inserted ${categoriesData.length} categories`);
}
