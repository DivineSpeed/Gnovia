import { RiskAlert, Country, Destination } from '../models';
import { logger } from '../utils/logger';
import riskAlertsData from './data/riskAlerts.json';

export async function seedRiskAlerts(): Promise<void> {
  logger.info('⚠️  Seeding risk alerts...');

  const countries = await Country.find({}, { code: 1 }).lean();
  const codeToId = new Map(countries.map((c) => [c.code, c._id]));

  const destinations = await Destination.find({}, { name: 1 }).lean();
  const destNameToId = new Map(destinations.map((d) => [d.name, d._id]));

  const alerts = riskAlertsData.map((r) => {
    const countryId = r.countryCode ? codeToId.get(r.countryCode) : undefined;
    const destId = r.destinationName ? destNameToId.get(r.destinationName) : undefined;

    if (r.countryCode && !countryId) {
      logger.warn(`   ⚠️  Country code "${r.countryCode}" not found for alert "${r.title}", skipping`);
      return null;
    }

    return {
      country: countryId || undefined,
      destination: destId || undefined,
      type: r.type,
      severity: r.severity,
      title: r.title,
      description: r.description,
      source: r.source,
      isActive: r.isActive,
      validFrom: r.validFrom ? new Date(r.validFrom) : undefined,
      validUntil: r.validUntil ? new Date(r.validUntil) : undefined,
    };
  }).filter(Boolean);

  await RiskAlert.deleteMany({});
  await RiskAlert.insertMany(alerts);
  logger.info(`   ✅ Inserted ${alerts.length} risk alerts`);
}
