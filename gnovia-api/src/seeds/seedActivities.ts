import { Activity, Destination, Category } from '../models';
import { logger } from '../utils/logger';
import activitiesData from './data/activities.json';

export async function seedActivities(): Promise<void> {
  logger.info('🎯 Seeding activities...');

  // Build lookup maps
  const destinations = await Destination.find({}, { name: 1 }).lean();
  const destNameToId = new Map(destinations.map((d) => [d.name, d._id]));

  const categories = await Category.find({}, { slug: 1 }).lean();
  const catSlugToId = new Map(categories.map((c) => [c.slug, c._id]));

  const activities = activitiesData.map((a) => {
    const destId = destNameToId.get(a.destinationName);
    if (!destId) {
      logger.warn(`   ⚠️  Destination "${a.destinationName}" not found for activity "${a.name}", skipping`);
      return null;
    }

    const categoryIds = (a.categories || [])
      .map((slug: string) => catSlugToId.get(slug))
      .filter(Boolean);

    return {
      name: a.name,
      destination: destId,
      categories: categoryIds,
      type: a.type,
      duration: a.duration,
      estimatedCost: a.estimatedCost,
      rating: a.rating,
      description: a.description,
      imageUrl: a.imageUrl || undefined,
    };
  }).filter(Boolean);

  await Activity.deleteMany({});
  await Activity.insertMany(activities);
  logger.info(`   ✅ Inserted ${activities.length} activities`);
}
